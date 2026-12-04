/*
 * Integration Error Reporting Agent - core logic (v0.2, pod-safe)
 *
 * Single source for the workflow CODE nodes (see build_workflow.js). Written in the
 * conservative JavaScript the AI Studio CODE runtime is known to accept on this pod:
 * const/let + function callbacks only. No arrow functions, template literals, Map/Set,
 * spread, for...of, Array.includes, Object.values/entries, or locale formatting APIs.
 * Rule: every number shown to a user is computed here. The LLM only rewords.
 */

// ---------- helpers ----------
function tok(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
function sum(a) { let t = 0; for (let i = 0; i < a.length; i++) t += a[i]; return t; }
function wsum(recs) { let t = 0; for (let i = 0; i < recs.length; i++) t += recs[i].w; return t; }
function has(arr, v) { return arr.indexOf(v) >= 0; }
function keys(o) { return Object.keys(o || {}); }
function uniq(arr) { const seen = {}; const out = []; for (let i = 0; i < arr.length; i++) { const k = String(arr[i]); if (!seen[k]) { seen[k] = 1; out.push(arr[i]); } } return out; }
function assign(a, b) { const o = {}; keys(a).forEach(function (k) { o[k] = a[k]; }); keys(b).forEach(function (k) { o[k] = b[k]; }); return o; }
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function longDate(iso) { const p = String(iso).split('-'); return MONTHS[Number(p[1]) - 1] + ' ' + Number(p[2]); }
function lc(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
function fmt(n) {
  const r = Math.round(n); const neg = r < 0; let s = String(Math.abs(r)); let out = '';
  while (s.length > 3) { out = ',' + s.slice(-3) + out; s = s.slice(0, -3); }
  return (neg ? '-' : '') + s + out;
}
function pct(a, b) { return (b ? (100 * a / b) : 0).toFixed(1) + '%'; }
// "about" marks a count scaled from a sample (simulation only: logs cap at 1,000 rows)
function qty(n, approx) { return approx ? 'about ' + fmt(n >= 100 ? Math.round(n / 10) * 10 : n) : fmt(n); }
const FIELD_ALIASES = { ITEM_NAME: ['ITEM_NAME', 'ASSEMBLY_NAME', 'PRD_LVL_MEMBER_NAME'] };
function fieldOf(r, f) { const ks = FIELD_ALIASES[f] || [f]; for (let i = 0; i < ks.length; i++) if (r.fields[ks[i]]) return r.fields[ks[i]]; return ''; }
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

// ---------- normalize: label INTEGRATION_DATA_1..10 per data set ----------
function normalize(rows, labelMap) {
  return rows.map(function (r) {
    const labels = (labelMap[r.DATA_SET] || {}).labels || [];
    const fields = {};
    labels.forEach(function (l, i) { fields[l] = String(r['INTEGRATION_DATA_' + (i + 1)] || '').trim(); });
    return { night: r.CREATION_DATE, dataSet: r.DATA_SET, processId: r.ORACLE_PROCESS_ID, level: r.ERROR_CODE,
      text: r.ERROR_TEXT, t: tok(r.ERROR_TEXT), fields: fields,
      // _SIM_WEIGHT/_N/_GROUPED exist only in simulated input; the real error table has one row per record
      scale: Number(r._SIM_WEIGHT || 1), n: Number(r._N || 1), grouped: !!r._GROUPED,
      w: Number(r._SIM_WEIGHT || 1) * Number(r._N || 1) };
  });
}

// ---------- classify: message -> register cause (first matching rule) ----------
function classify(records, register) {
  records.forEach(function (r) {
    r.cause = null;
    for (let i = 0; i < register.rules.length; i++) {
      const rule = register.rules[i];
      if (rule.data_sets && !has(rule.data_sets, r.dataSet)) continue;
      if (rule.all && !rule.all.every(function (x) { return r.t.indexOf(x) >= 0; })) continue;
      if (rule.any && !rule.any.some(function (x) { return r.t.indexOf(x) >= 0; })) continue;
      r.cause = rule.cause; break;
    }
  });
  return records;
}

// ---------- evidence ----------
function groupTop(recs, fields, n) {
  const m = {}; const order = [];
  recs.forEach(function (r) {
    const vals = fields.map(function (f) { return fieldOf(r, f); });
    if (!vals[0] || vals[0] === '(other)') return;
    const k = vals.map(function (v) { return v || '(blank)'; }).join(' / ');
    if (!(k in m)) { m[k] = 0; order.push(k); }
    m[k] += r.w;
  });
  return order.map(function (k) { return { value: k, count: m[k] }; })
    .sort(function (a, b) { return b.count - a.count || (a.value < b.value ? -1 : 1); }).slice(0, n);
}

function evidence(spec, recsN, recsP) {
  const fN = spec.data_set ? recsN.filter(function (r) { return r.dataSet === spec.data_set; }) : recsN;
  const fP = spec.data_set ? recsP.filter(function (r) { return r.dataSet === spec.data_set; }) : recsP;
  if (!fN.length) return null;
  const base = { type: spec.type, label: spec.label, data_set: spec.data_set || null,
    approx: fN.some(function (r) { return r.approx; }), sampled: fN.some(function (r) { return r.scale !== 1 || r.grouped; }), total: wsum(fN) };
  if (spec.type === 'top') return assign(base, { items: groupTop(fN, spec.fields, spec.n) });
  if (spec.type === 'share') return assign(base, { items: groupTop(fN, [spec.field], spec.n).map(function (x) { return assign(x, { share: x.count / base.total }); }) });
  if (spec.type === 'distinct') {
    if (base.sampled) return null; // a distinct count from sampled rows would understate; omit it
    return assign(base, { count: uniq(fN.map(function (r) { return fieldOf(r, spec.field); }).filter(Boolean)).length });
  }
  if (spec.type === 'by_data_set') {
    const ds = uniq(fN.map(function (r) { return r.dataSet; }));
    return assign(base, { items: ds.map(function (d) {
      const a = fN.filter(function (r) { return r.dataSet === d; });
      return { value: d, count: wsum(a), prev: wsum(fP.filter(function (r) { return r.dataSet === d; })), approx: a.some(function (r) { return r.approx; }) };
    }).sort(function (a, b) { return b.count - a.count; }) });
  }
  return null;
}

function status(n, p) {
  if (p === 0 && n > 0) return 'new';
  if (n === 0 && p > 0) return 'resolved';
  if (Math.abs(n - p) <= Math.max(2, 0.02 * p)) return 'unchanged';
  return n > p ? 'up' : 'down';
}

function findBy(arr, k, v) { for (let i = 0; i < arr.length; i++) if (arr[i][k] === v) return arr[i]; return null; }

// ---------- buildFacts: everything the report and panel show ----------
function buildFacts(a) {
  const recsN = a.recsN, recsP = a.recsP, totalsN = a.totalsN, totalsP = a.totalsP, register = a.register;
  function exec(t) {
    const considered = sum(t.map(function (x) { return x.CONSIDERED; })), rejected = sum(t.map(function (x) { return x.ERROR; }));
    return { processes: t.length, withRejections: t.filter(function (x) { return x.ERROR > 0; }).length, considered: considered,
      loaded: considered - rejected, rejected: rejected, loadRate: pct(considered - rejected, considered) };
  }

  // job-level anomalies (job status / log), e.g. ORA- database errors
  const anomalies = [];
  totalsN.forEach(function (t) {
    let sig = null;
    register.job_signatures.forEach(function (s) { if (!sig && (t.JOB_MESSAGES || []).some(function (m) { return m.indexOf(s.match) >= 0; })) sig = s; });
    if (!sig) return;
    const prev = findBy(totalsP, 'DATA_SET', t.DATA_SET);
    const rows = recsN.filter(function (r) { return r.dataSet === t.DATA_SET; });
    const unit = rows.map(function (r) { return assign(r, { w: r.n, fields: assign(r.fields, { C: r.cause || 'undiagnosed' }) }); });
    const printed = sum(rows.map(function (r) { return r.n; }));
    anomalies.push({ dataSet: t.DATA_SET, processId: t.ORACLE_PROCESS_ID, considered: t.CONSIDERED, valid: t.VALID, rejected: t.ERROR,
      prevRejected: prev ? prev.ERROR : 0, warningsInLog: t.WARNINGS_IN_LOG, jobMessages: t.JOB_MESSAGES, signature: sig, printedRows: printed,
      byCause: groupTop(unit, ['C'], 10).map(function (x) {
        return { cause: x.value, title: x.value === 'undiagnosed' ? 'Not yet diagnosed' : register.causes[x.value].title, printedRows: x.count }; }),
      topResources: groupTop(unit.filter(function (r) { return r.fields.RESOURCE_CODE; }), ['RESOURCE_CODE'], 6) });
  });
  const anomalous = anomalies.map(function (x) { return x.dataSet; });
  const cN = recsN.filter(function (r) { return !has(anomalous, r.dataSet); }), cP = recsP.filter(function (r) { return !has(anomalous, r.dataSet); });
  // A scaled count is approximate only when its capped process is split across several causes.
  [cN, cP].forEach(function (recs) {
    const byDs = {};
    recs.forEach(function (r) { byDs[r.dataSet] = byDs[r.dataSet] || {}; byDs[r.dataSet][String(r.cause)] = 1; });
    recs.forEach(function (r) { r.approx = r.scale !== 1 && keys(byDs[r.dataSet]).length > 1; });
  });

  const causes = keys(register.causes).map(function (id) {
    const c = register.causes[id];
    const rn = cN.filter(function (r) { return r.cause === id; }), rp = cP.filter(function (r) { return r.cause === id; });
    const n = Math.round(wsum(rn) * 1000) / 1000, p = Math.round(wsum(rp) * 1000) / 1000;
    return { id: id, num: Number(id.slice(1)), title: c.title, n: n, p: p,
      approxN: rn.some(function (r) { return r.approx; }), approxP: rp.some(function (r) { return r.approx; }),
      status: status(n, p), where_fixed: c.where_fixed, owner: c.owner, priority: c.priority,
      dataSets: uniq(rn.map(function (r) { return r.dataSet; })),
      evidence: c.evidence.map(function (s) { return evidence(s, rn, rp); }).filter(Boolean),
      why: c.why, impact: c.impact, fix: c.fix, confirm: c.confirm };
  }).filter(function (c) { return c.n > 0 || c.p > 0; });

  // never guess: unmatched messages are listed, not explained
  const undiag = {}; const uorder = [];
  cN.concat(cP).filter(function (r) { return !r.cause; }).forEach(function (r) {
    const msg = r.text.replace(/\d{3,}/g, '{n}').slice(0, 160); const k = r.dataSet + '|' + msg;
    if (!undiag[k]) { undiag[k] = { dataSet: r.dataSet, message: msg, n: 0, p: 0 }; uorder.push(k); }
    if (r.night === a.nightN) undiag[k].n += r.w; else undiag[k].p += r.w;
  });

  const names = uniq(totalsN.map(function (t) { return t.DATA_SET; }).concat(totalsP.map(function (t) { return t.DATA_SET; })));
  const processes = names.map(function (ds) {
    const t = findBy(totalsN, 'DATA_SET', ds), tp = findBy(totalsP, 'DATA_SET', ds);
    const inDs = recsN.filter(function (r) { return r.dataSet === ds && r.cause; });
    const ids = uniq(inDs.map(function (r) { return r.cause; })).sort(function (x, y) {
      return wsum(inDs.filter(function (r) { return r.cause === y; })) - wsum(inDs.filter(function (r) { return r.cause === x; })); });
    return { dataSet: ds, ran: !!t, considered: t ? t.CONSIDERED : null, rejected: t ? t.ERROR : 0,
      pctRejected: t ? pct(t.ERROR, t.CONSIDERED) : null, prevRejected: tp ? tp.ERROR : 0,
      causes: has(anomalous, ds) ? ['new'] : ids.map(function (c) { return Number(c.slice(1)); }),
      anomaly: has(anomalous, ds), warningsOnly: !!t && t.ERROR === 0 && t.WARNINGS_IN_LOG > 0 };
  }).sort(function (x, y) { return y.rejected - x.rejected; });

  const benign = register.benign.map(function (b) {
    const p = processes.filter(function (x) { return x.dataSet === b.data_set && x.warningsOnly; })[0];
    return p ? { dataSet: b.data_set, considered: p.considered, text: b.text } : null;
  }).filter(Boolean);

  const order = anomalies.map(function (x) { return { when: 'Immediately', what: x.dataSet + ' (new): ' + x.signature.fix[0] }; })
    .concat(causes.filter(function (c) { return c.n > 0; }).sort(function (x, y) { return x.priority - y.priority; })
      .map(function (c) { return { cause: c.num, what: c.title + ' (cause ' + c.num + ')' }; }));

  const eN = exec(totalsN), eP = exec(totalsP);
  return { customer: register.customer, nightN: a.nightN, nightP: a.nightP, labelN: longDate(a.nightN), labelP: longDate(a.nightP),
    source: a.source || 'JDE integration error table',
    exec: { N: eN, P: eP, change: Math.abs(eN.rejected - eP.rejected), rejectedExcludingNew: eN.rejected - sum(anomalies.map(function (x) { return x.rejected; })) },
    anomalies: anomalies, causes: causes, undiagnosed: uorder.map(function (k) { return undiag[k]; }).filter(function (u) { return u.n > 0; }),
    processes: processes, benign: benign, order: order,
    changed: processes.filter(function (p) { return !p.anomaly && status(p.rejected, p.prevRejected) !== 'unchanged'; }) };
}

// ---------- templated prose (production fallback when the LLM output fails grounding) ----------
function fallbackNarrative(f) {
  const N = f.exec.N, P = f.exec.P;
  const dir = N.rejected > P.rejected ? 'rose' : N.rejected < P.rejected ? 'fell' : 'held';
  let s = 'Rejections ' + dir + ' from ' + fmt(P.rejected) + ' on ' + f.labelP + ' to ' + fmt(N.rejected) + ' on ' + f.labelN + '.';
  f.anomalies.forEach(function (x) {
    s += ' The main change is ' + x.dataSet.toLowerCase() + ', which reported ' + fmt(x.rejected) + ' rejections after an Oracle database error (' + x.jobMessages[x.jobMessages.length - 1].split(':')[0] + ').';
  });
  if (f.anomalies.length) s += ' Apart from that, this run rejected ' + fmt(f.exec.rejectedExcludingNew) + ' records.';
  const active = f.causes.filter(function (c) { return c.n > 0; });
  s += ' ' + active.filter(function (c) { return c.status === 'unchanged'; }).length + ' of the ' + active.length + ' standing causes are unchanged.';
  const moved = f.causes.filter(function (c) { return has(['up', 'down', 'new', 'resolved'], c.status); });
  if (moved.length) s += ' ' + moved.map(function (c) {
    return c.title + ' ' + (c.status === 'up' ? 'rose' : c.status === 'down' ? 'fell' : c.status === 'new' ? 'is new' : 'is resolved') + ' (' + fmt(c.p) + ' to ' + fmt(c.n) + ')'; }).join('; ') + '.';
  return { execParagraph: s, causeLeads: {} };
}

// What the LLM node receives: facts only, labelled so the two nights cannot be confused.
function buildLlmInput(f) {
  const N = f.exec.N, P = f.exec.P;
  const dir = N.rejected > P.rejected ? 'rose' : N.rejected < P.rejected ? 'fell' : 'did not change';
  return { instructions: [
      'Write for planners and application owners. Plain, non-technical words ("did not come across", not "failed to collect").',
      'lastNight is the run being reported; previousNight is the run before it. Never swap them.',
      'Lead with the claim, then the evidence. Use ONLY numbers that appear in FACTS, formatted exactly as given. Never round or abbreviate numbers.',
      'Do not say everything else is unchanged if any cause has a change other than "unchanged"; name the causes that changed.',
      'Return JSON: {"execParagraph": "...", "causeLeads": {"c1": "one sentence", ...}}. No tables, no bullets.'],
    FACTS: {
      lastNight: { date: f.labelN, rejected: fmt(N.rejected), considered: fmt(N.considered), loadRate: N.loadRate },
      previousNight: { date: f.labelP, rejected: fmt(P.rejected), considered: fmt(P.considered), loadRate: P.loadRate },
      rejectionsChange: { direction: dir, difference: fmt(f.exec.change) },
      lastNightRejectedExcludingNewProblems: fmt(f.exec.rejectedExcludingNew),
      newProblemsLastNight: f.anomalies.map(function (x) { return { process: x.dataSet, rejected: fmt(x.rejected), considered: fmt(x.considered), error: x.signature.title }; }),
      causes: f.causes.map(function (c) { return { id: c.id, title: c.title, lastNight: qty(c.n, c.approxN), previousNight: qty(c.p, c.approxP), change: c.status }; }) } };
}

// Direction check: prose about the overall total must not contradict the computed direction.
function directionCheck(text, f) {
  const up = f.exec.N.rejected > f.exec.P.rejected, down = f.exec.N.rejected < f.exec.P.rejected;
  const t = String(text || '').toLowerCase();
  const saysDown = /\b(fell|fall|dropped|drop|decreased|decrease|declined|lower|improved)\b/.test(t);
  const saysUp = /\b(rose|rise|increased|increase|grew|higher|worsened|jumped)\b/.test(t);
  if (up && saysDown && !saysUp) return false;
  if (down && saysUp && !saysDown) return false;
  // the earlier night's total must never be attributed to the later night's date
  if (t.indexOf(fmt(f.exec.P.rejected) + ' on ' + f.labelN.toLowerCase()) >= 0 || t.indexOf(fmt(f.exec.N.rejected) + ' on ' + f.labelP.toLowerCase()) >= 0) return false;
  if (t.indexOf(f.labelP.toLowerCase()) >= 0 && f.anomalies.some(function (x) { return t.indexOf(fmt(x.rejected)) >= 0 && t.indexOf(fmt(x.rejected)) > t.indexOf(f.labelP.toLowerCase()) - 200 && t.indexOf(f.labelN.toLowerCase()) < 0; })) return false;
  // "everything else unchanged" is false when any cause moved
  const moved = f.causes.filter(function (c) { return c.status !== 'unchanged'; }).length;
  if (moved && /\b(all|every|everything)\b[^.]*\b(unchanged|the same|stayed the same|steady)\b/.test(t)) return false;
  // rounded or abbreviated totals ("1.2 million") are not figures from the facts
  if (/\d\s*(million|thousand|billion)\b|\d+(\.\d+)?\s*k\b/.test(t.replace(/\u202f/g, ' '))) return false;
  return true;
}

// ---------- groundingCheck: every number in LLM prose must exist in the facts ----------
function groundingCheck(text, f) {
  const allowed = {};
  function add(v) { const s = String(v).replace(/,/g, ''); allowed[s] = 1; allowed[String(Math.round(Number(s)))] = 1; }
  (function walk(o) {
    if (o === null || o === undefined) return;
    if (typeof o === 'number') { add(o); add(Math.round(o / 10) * 10); return; }
    if (typeof o === 'string') { (o.match(/\d[\d,]*\.?\d*/g) || []).forEach(add); return; }
    if (typeof o === 'object') keys(o).forEach(function (k) { walk(o[k]); });
  })(f);
  const cleaned = String(text || '').replace(new RegExp('(' + MONTHS.join('|') + ')\\s+\\d{1,2}', 'g'), '').replace(/ORA-\d+/g, '');
  const used = (cleaned.match(/\d[\d,]*\.?\d*/g) || []).map(function (x) { return x.replace(/,/g, '').replace(/\.$/, ''); });
  const bad = used.filter(function (x) { return !allowed[x] && !(Number(x) <= 12 && x.indexOf('.') < 0); });
  return { ok: bad.length === 0, unsupported: bad };
}

// Pick LLM prose when it is present and grounded, otherwise the templated fallback.
function chooseNarrative(f, llm) {
  const fb = fallbackNarrative(f);
  if (!llm || typeof llm.execParagraph !== 'string' || !llm.execParagraph.trim()) return { nar: fb, used: 'fallback', reason: 'no LLM output' };
  const leads = {}; const rejected = [];
  const g = groundingCheck(llm.execParagraph, f);
  if (!g.ok) return { nar: fb, used: 'fallback', reason: 'unsupported numbers: ' + g.unsupported.join(', ') };
  if (!directionCheck(llm.execParagraph, f)) return { nar: fb, used: 'fallback', reason: 'contradicts the computed direction or swaps the nights' };
  keys(llm.causeLeads || {}).forEach(function (k) {
    const t = llm.causeLeads[k]; if (typeof t !== 'string') return;
    if (groundingCheck(t, f).ok) leads[k] = t; else rejected.push(k);
  });
  return { nar: { execParagraph: llm.execParagraph.replace(/\u202f|\u00a0/g, ' '), causeLeads: leads }, used: 'llm', reason: rejected.length ? 'dropped leads: ' + rejected.join(', ') : '' };
}

// ---------- renderReportHtml (email) ----------
function htmlTable(head, rows, foot) {
  let h = '<table><tr>' + head.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr>';
  rows.forEach(function (r) { h += '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; });
  if (foot) h += '<tr class="tot">' + foot.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>';
  return h + '</table>';
}

function renderReportHtml(f, nar) {
  const N = f.exec.N, P = f.exec.P;
  let h = '<!doctype html><html><head><meta charset="utf-8"><title>' + esc(f.customer) + ' collection error summary ' + f.nightN + '</title><style>' +
    'body{font-family:Calibri,Arial,sans-serif;color:#222;max-width:920px;margin:24px auto;padding:0 16px;line-height:1.45}' +
    'h1{color:#012461;font-size:22px;margin-bottom:2px}h2{color:#012461;border-bottom:2px solid #012461;padding-bottom:3px;margin-top:28px}h3{color:#02377D;margin-bottom:4px}' +
    '.sub{color:#666;margin-top:0}table{border-collapse:collapse;width:100%;margin:8px 0;font-size:13px}th{background:#012461;color:#fff;text-align:left;padding:5px 7px}' +
    'td{border-bottom:1px solid #ddd;padding:4px 7px;vertical-align:top}tr.tot td{font-weight:bold;background:#eef1f7}.note{font-size:12px;color:#666;font-style:italic}.lbl{font-weight:bold;margin:10px 0 2px}' +
    '</style></head><body>';
  h += '<p><b>' + esc(f.customer) + '</b></p><h1>Supply Planning Collections: Error Summary and Remediation</h1><p class="sub">Nightly JDE to Oracle Fusion Supply Chain Planning collection run of ' + f.labelN + ', with comparison to the ' + f.labelP + ' run</p>';

  h += '<h2>Executive summary</h2>' + htmlTable(['Measure', f.labelN, f.labelP], [
    ['Collection processes reviewed', N.processes + ' (' + N.withRejections + ' with rejections)', P.processes + ' (' + P.withRejections + ' with rejections)'],
    ['Records considered', fmt(N.considered), fmt(P.considered)], ['Records loaded', fmt(N.loaded), fmt(P.loaded)],
    ['Records rejected', fmt(N.rejected), fmt(P.rejected)], ['Load rate', N.loadRate, P.loadRate]]);
  h += '<p>' + esc(nar.execParagraph) + '</p><ul>';
  f.anomalies.forEach(function (x) { h += '<li>New this run: ' + esc(x.dataSet.toLowerCase()) + ' reported ' + fmt(x.rejected) + ' rejections, and the process hit an Oracle database error. See "New this run" below.</li>'; });
  const top = f.causes.filter(function (c) { return c.n > 0; }).sort(function (x, y) { return y.n - x.n; }).slice(0, 2);
  h += '<li>The largest standing causes: ' + top.map(function (c) { return esc(lc(c.title)) + ' (' + qty(c.n, c.approxN) + ')'; }).join(' and ') + '.</li>';
  f.causes.filter(function (c) { return has(['up', 'down', 'new', 'resolved'], c.status); }).forEach(function (c) {
    h += '<li>' + esc(c.title) + ': ' + c.status + (c.status === 'up' || c.status === 'down' ? ' from ' + qty(c.p, c.approxP) + ' to ' + qty(c.n, c.approxN) : '') + '.</li>'; });
  if (f.undiagnosed.length) h += '<li>' + f.undiagnosed.length + ' error message(s) are not yet in the root-cause register and are listed for the delivery team review.</li>';
  h += '</ul>';

  const rcRows = f.anomalies.map(function (x) { return ['New', esc(x.dataSet) + ': database error and rejections', fmt(x.rejected), fmt(x.prevRejected), 'Rerun / Oracle SR; JDE extract', 'Delivery team / JDE integration']; })
    .concat(f.causes.slice().sort(function (x, y) { return y.n - x.n; }).map(function (c) { return [c.num, esc(c.title), qty(c.n, c.approxN), qty(c.p, c.approxP), esc(c.where_fixed), esc(c.owner)]; }))
    .concat(f.undiagnosed.map(function (u) { return ['?', 'Not yet diagnosed: ' + esc(u.dataSet), fmt(u.n), fmt(u.p), 'Delivery team review', 'Delivery team']; }));
  h += '<h2>Summary by root cause</h2>' + htmlTable(['#', 'Root cause', f.labelN, f.labelP, 'Where it is fixed', 'Suggested owner'], rcRows);
  h += '<p class="note">Counts marked "about" are scaled from sampled rows. Suggested owners are a starting point to confirm.</p>';

  h += '<h2>Results by collection process</h2>' + htmlTable(['Collection process', 'Considered', 'Rejected', '% rejected', f.labelP + ' rejected', 'Cause(s)'],
    f.processes.filter(function (p) { return p.ran; }).map(function (p) {
      return [esc(p.dataSet) + (p.anomaly ? ' *' : ''), fmt(p.considered), fmt(p.rejected), p.pctRejected, fmt(p.prevRejected),
        p.anomaly ? 'New' : p.warningsOnly ? 'None (informational warnings only)' : (p.causes.join(', ') || (p.rejected ? '?' : 'None'))]; }),
    ['Total', fmt(N.considered), fmt(N.rejected), pct(N.rejected, N.considered), fmt(P.rejected), '']);
  if (f.anomalies.length) h += '<p class="note">* Process hit a database error; its counts may not reflect real data problems.</p>';

  f.anomalies.forEach(function (x) {
    h += '<h2>New this run: ' + esc(x.dataSet.toLowerCase()) + ' (' + fmt(x.rejected) + ')</h2><p class="lbl">What we found</p><ul>';
    h += '<li>The process reported ' + fmt(x.considered) + ' records considered, with ' + fmt(x.valid) + ' loaded and ' + fmt(x.rejected) + ' rejected. On ' + f.labelP + ' it had ' + fmt(x.prevRejected) + ' rejections.</li>';
    h += '<li>The job ended with: "' + esc(x.jobMessages[x.jobMessages.length - 1]) + '". ' + esc(x.signature.meaning) + '</li>';
    h += '<li>Of the ' + fmt(x.printedRows) + ' rejected records listed for this process, the causes break down as: ' + x.byCause.map(function (b) { return esc(lc(b.title)) + ' (' + fmt(b.printedRows) + ')'; }).join(', ') + '.</li>';
    if (x.topResources.length) h += '<li>Resources involved most often: ' + x.topResources.map(function (r) { return esc(r.value) + ' (' + fmt(r.count) + ')'; }).join(', ') + '.</li>';
    h += '</ul><p class="lbl">How to fix</p><ol>' + x.signature.fix.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '<li>Resolve the underlying causes listed above.</li></ol><p class="lbl">How to confirm it is fixed</p><p>' + esc(x.signature.confirm) + '</p>';
  });

  h += '<h2>Standing findings and how to fix them</h2>';
  f.causes.filter(function (c) { return c.n > 0; }).sort(function (x, y) { return x.num - y.num; }).forEach(function (c) {
    const st = c.status === 'unchanged' ? 'unchanged' : c.status === 'new' ? 'new' : (c.status + ' from ' + qty(c.p, c.approxP));
    h += '<h3>' + c.num + '. ' + esc(c.title) + ' (' + qty(c.n, c.approxN) + ', ' + st + ')</h3><p class="lbl">What we found</p>';
    if (nar.causeLeads && nar.causeLeads[c.id]) h += '<p>' + esc(nar.causeLeads[c.id]) + '</p>';
    h += '<ul>';
    c.evidence.forEach(function (e) {
      // sampled = counts scaled from a capped/grouped source: show shares or names, never scaled per-value counts
      if (e.type === 'distinct') h += '<li>' + esc(e.label) + ': ' + fmt(e.count) + '.</li>';
      else if (e.type === 'by_data_set') h += '<li>' + esc(e.label) + ': ' + e.items.map(function (i) { return esc(i.value) + ' ' + qty(i.count, i.approx) + (Math.round(i.prev) !== Math.round(i.count) ? ' (was ' + fmt(i.prev) + ')' : ''); }).join('; ') + '.</li>';
      else if (e.type === 'share') h += '<li>' + esc(e.label) + ': ' + e.items.map(function (i) { return esc(i.value) + ' ' + (100 * i.share).toFixed(0) + '%'; }).join(', ') + (e.sampled ? ' (share of the rows listed)' : '') + '.</li>';
      else if (e.sampled) h += '<li>' + esc(e.label) + ' (among the rows listed): ' + e.items.map(function (i) { return esc(i.value); }).join(', ') + '.</li>';
      else h += '<li>' + esc(e.label) + ': ' + e.items.map(function (i) { return esc(i.value) + ' (' + fmt(i.count) + ')'; }).join(', ') + '.</li>';
    });
    h += '</ul><p class="lbl">Why it happens</p><p>' + esc(c.why) + '</p><p class="lbl">Impact on planning</p><p><b>' + esc(c.impact.level) + '.</b> ' + esc(c.impact.text) + '</p>';
    h += '<p class="lbl">How to fix</p><ol>' + c.fix.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol><p class="lbl">How to confirm it is fixed</p><p>' + esc(c.confirm) + '</p>';
  });

  if (f.undiagnosed.length) {
    h += '<h2>Not yet diagnosed</h2><p>These messages are not in the root-cause register. The agent does not guess a cause; the delivery team reviews them and adds them to the register.</p>';
    h += htmlTable(['Process', 'Message', f.labelN, f.labelP], f.undiagnosed.map(function (u) { return [esc(u.dataSet), esc(u.message), fmt(u.n), fmt(u.p)]; }));
  }
  if (f.benign.length) h += '<h2>Informational warnings (no action needed)</h2>' + f.benign.map(function (b) { return '<p>The ' + esc(b.dataSet.toLowerCase()) + ' process loaded all ' + fmt(b.considered) + ' records but logged warnings. ' + esc(b.text) + '</p>'; }).join('');
  h += '<h2>Recommended order of work</h2><ol>' + f.order.map(function (o) { return '<li>' + (o.when ? '<b>' + o.when + ':</b> ' : '') + esc(o.what) + '</li>'; }).join('') + '</ol><p>After each change, let the next nightly run complete and compare its rejections with this one.</p>';
  h += '<p class="note">Generated by the Integration Error Reporting Agent from the ' + esc(f.source) + ' and process totals for ' + f.labelN + ' and ' + f.labelP + '. All figures are calculated, not written by the AI model.</p></body></html>';
  return h;
}

// ---------- renderPanel (chat, ~300px side panel: no tables) ----------
function renderPanel(f, nar) {
  const N = f.exec.N;
  const lines = ['**Collections: ' + f.labelN + ' run**', '', fmt(N.rejected) + ' of ' + fmt(N.considered) + ' records were rejected (load rate ' + N.loadRate + ').', '', nar.execParagraph, ''];
  f.anomalies.forEach(function (x) { lines.push('**New: ' + x.dataSet + '** - ' + fmt(x.rejected) + ' rejected after a database error. ' + x.signature.fix[0], ''); });
  lines.push('**Root causes, largest first**');
  f.causes.filter(function (c) { return c.n > 0; }).sort(function (x, y) { return y.n - x.n; }).forEach(function (c) {
    const st = c.status === 'unchanged' ? 'unchanged' : c.status + ', was ' + qty(c.p, c.approxP);
    lines.push('- **' + c.num + '. ' + c.title + '** - ' + qty(c.n, c.approxN) + ' (' + st + ')', '  Fix: ' + c.fix[0]);
  });
  if (f.undiagnosed.length) lines.push('', f.undiagnosed.length + ' message(s) not yet diagnosed - listed in the full report for the delivery team review.');
  lines.push('', 'The full report, with what we found, why it happens and how to confirm each fix, is in the emailed summary.');
  return lines.join('\n');
}

if (typeof module !== 'undefined') module.exports = { normalize: normalize, classify: classify, buildFacts: buildFacts, fallbackNarrative: fallbackNarrative,
  buildLlmInput: buildLlmInput, groundingCheck: groundingCheck, directionCheck: directionCheck, chooseNarrative: chooseNarrative, renderReportHtml: renderReportHtml, renderPanel: renderPanel, qty: qty, fmt: fmt };
