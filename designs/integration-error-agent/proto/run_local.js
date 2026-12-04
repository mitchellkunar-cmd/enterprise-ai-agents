// Local harness: simulates the workflow end to end on the simulated error table.
// usage: node run_local.js [nightN] [nightP]
const fs = require('fs'), path = require('path');
const core = require('./agent_core');
const rd = p => JSON.parse(fs.readFileSync(path.join(__dirname, p), 'utf8'));

const nightN = process.argv[2] || '2026-11-16', nightP = process.argv[3] || '2026-11-13';
const table = rd('sim/error_table.json'), totals = rd('sim/process_totals.json');
const labelMap = rd('sim/label_map.json'), register = rd('knowledge/register.json');

// FETCH (stands in for EXTERNAL REST jde_error_* and fetch_process_totals)
const rowsN = table.filter(r => r.CREATION_DATE === nightN), rowsP = table.filter(r => r.CREATION_DATE === nightP);
const totalsN = totals.filter(t => t.NIGHT === nightN), totalsP = totals.filter(t => t.NIGHT === nightP);

// ANALYZE
const recsN = core.classify(core.normalize(rowsN, labelMap), register);
const recsP = core.classify(core.normalize(rowsP, labelMap), register);
const facts = core.buildFacts({ recsN, recsP, totalsN, totalsP, register, nightN, nightP });

// WRITE (LLM node not available locally -> templated prose, which is also the production fallback)
const nar = core.fallbackNarrative(facts);
const g = core.groundingCheck(nar.execParagraph, facts);
const planted = core.groundingCheck('Rejections rose to 41,200, an increase of 14,400.', facts);

const out = path.join(__dirname, 'out'); fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'facts.json'), JSON.stringify(facts, null, 1));
fs.writeFileSync(path.join(out, 'llm_input.json'), JSON.stringify(core.buildLlmInput(facts), null, 1));
fs.writeFileSync(path.join(out, `report_${nightN}.html`), core.renderReportHtml(facts, nar));
fs.writeFileSync(path.join(out, 'panel.md'), core.renderPanel(facts, nar));

console.log(`rows N=${rowsN.length} P=${rowsP.length}; unclassified N=${recsN.filter(r => !r.cause).length} P=${recsP.filter(r => !r.cause).length}`);
console.log('grounding (fallback prose):', g.ok ? 'PASS' : 'FAIL ' + g.unsupported);
console.log('grounding (planted wrong numbers):', planted.ok ? 'PASS (BAD)' : 'caught ' + planted.unsupported.join(', '));
console.log('\nexec', JSON.stringify(facts.exec));
console.log('\ncause                                              N          P   status');
for (const c of facts.causes) console.log(String(c.num).padEnd(3), c.title.slice(0, 44).padEnd(45), core.qty(c.n, c.approxN).padStart(12), core.qty(c.p, c.approxP).padStart(12), ' ', c.status.padEnd(9), 'raw', c.n.toFixed(1));
for (const a of facts.anomalies) console.log('NEW', a.dataSet, a.rejected, a.jobMessages.at(-1));
console.log('undiagnosed', facts.undiagnosed.length);
