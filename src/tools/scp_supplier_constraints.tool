{
  "toolCode": "SCP_SUPPLIER_CONSTRAINTS",
  "name": "SCP Supplier Constraints",
  "description": "Retrieves supplier capacity constraint and supplier overload exceptions for a supply plan.",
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
        "getSupplierCapacityConstraintExceptions",
        "getSupplierCapacityOverloaded",
        "getGeneralSupplierExceptions"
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
    "sourceObjectCode": "ORA_SCM_SUPPLYCHAI_SUPPLIEREXCEPTI",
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
      "toolCode": "SCP_SUPPLIER_CONSTRAINTS",
      "toolId": "",
      "payloadTemplate": "",
      "specification": "",
      "seededFlag": false,
      "supportedObject": {
        "supportedObjectId": "100002143443886"
      }
    }
  ],
  "deepLinkTool": [],
  "retrievalDocuments": [],
  "messageDeliveryOptions": []
}
