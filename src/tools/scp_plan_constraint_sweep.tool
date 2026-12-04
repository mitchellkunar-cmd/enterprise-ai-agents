{
  "toolCode": "SCP_PLAN_CONSTRAINT_SWEEP",
  "name": "SCP Plan Constraint Sweep",
  "description": "Plan-wide retrieval of every constraint collection on a supply plan: item, resource, supplier, supply and demand exceptions plus at-risk demands.",
  "family": "SCM",
  "product": "SUPPLY_CHAIN_PLANNING",
  "type": "BUSINESS_OBJECT",
  "status": "DRAFT",
  "version": 1,
  "userInputRequiredFlag": false,
  "userInputMessage": "",
  "subType": "",
  "specification": {
    "customFlag": false,
    "jsonSchemaName": "Tool.spec",
    "jsonSchemaVersion": "1",
    "businessObjectMetadata": {
      "functions": [
        "GetItemExceptions",
        "GetResourceExceptions",
        "GetSupplierExceptions",
        "GetSupplyExceptions",
        "GetDemandExceptions",
        "GetAtRiskDemands"
      ]
    },
    "externalRestMetadata": {
      "endpoints": [],
      "instanceURL": "",
      "extensionId": "",
      "serviceConnectionId": "",
      "authInfo": {}
    },
    "mcpConfig": {
      "credentialId": "",
      "credentialType": "none",
      "instanceURL": "",
      "tools": [],
      "type": "sse"
    },
    "kmConnectorConfig": {
      "connectorReferenceKey": "",
      "externalDocId": "",
      "externalDocVersionId": "",
      "type": "",
      "filters": [],
      "tools": []
    },
    "ragDocumentMetadata": {
      "authorization": {},
      "content": {},
      "contentArray": []
    },
    "sourceObjectCode": "ORA_SCM_SUPPLYCHAI_SUPPLYPLANCONSTRAINTSWEEP",
    "uiInput": {
      "responseSpec": "",
      "uiPatternSpec": "",
      "uiPatternType": "",
      "userInputType": ""
    }
  },
  "restTool": [
    {
      "restToolId": "local-rest-tool-1",
      "toolCode": "SCP_PLAN_CONSTRAINT_SWEEP",
      "toolId": "",
      "payloadTemplate": "",
      "specification": "",
      "seededFlag": false,
      "supportedObject": {
        "supportedObjectId": "300000330555042"
      }
    }
  ],
  "deepLinkTool": [],
  "retrievalDocuments": [],
  "messageDeliveryOptions": []
}
