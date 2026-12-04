{
  "toolCode": "SCP_DEMAND_CONSTRAINTS",
  "name": "SCP Demand Constraints",
  "description": "Retrieves at-risk and late demand exceptions for a supply plan, including demand late or at risk specifically due to resource and supplier capacity constraints.",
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
        "getGeneralDemandatRisk",
        "getGeneralLateDemand",
        "getLateDemandDuetoResourceCapacityConstraints",
        "getLateDemandDuetoSupplierCapacityConstraints",
        "getDemandatRiskduetoResourceShortage",
        "getDemandatRiskduetoSupplierCapacityShortage"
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
    "sourceObjectCode": "ORA_SCM_SUPPLYCHAI_DEMANDEXCEPTION",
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
      "toolCode": "SCP_DEMAND_CONSTRAINTS",
      "toolId": "",
      "payloadTemplate": "",
      "specification": "",
      "seededFlag": false,
      "supportedObject": {
        "supportedObjectId": "100002143443706"
      }
    }
  ],
  "deepLinkTool": [],
  "retrievalDocuments": [],
  "messageDeliveryOptions": []
}
