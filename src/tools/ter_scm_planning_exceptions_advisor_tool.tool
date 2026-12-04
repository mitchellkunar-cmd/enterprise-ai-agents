{
  "toolId": "300000349483279",
  "$context": {
    "etag": "3"
  },
  "createdBy": "SCM_IMPL",
  "toolCreatedDate": "2026-11-13",
  "toolCode": "TER_SCM_PLANNING_EXCEPTIONS_ADVISOR_TOOL",
  "name": "Planning Exceptions Advisor Tool",
  "description": "Looks up supply plans, the exceptions in a supply plan and planner notes. Use GetSupplyPlans to turn a plan name (from the user or the page context) into a PlanId, then call the exception functions with that PlanId: supply, demand, late demand, item, resource and supplier exceptions, filtered by exception type or item, or only those with notes. Use GetItemNotes to read note text. Read-only.",
  "family": "SCM",
  "product": "SUPPLY_CHAIN_PLANNING",
  "type": "BUSINESS_OBJECT",
  "status": "PUBLISHED",
  "version": 1,
  "userInputRequiredFlag": false,
  "userInputMessage": "",
  "subType": "",
  "namespace": "SCM.SUPPLY_CHAIN_PLANNING",
  "specification": {
    "customFlag": false,
    "jsonSchemaName": "Tool.spec",
    "jsonSchemaVersion": "1",
    "businessObjectMetadata": {
      "functions": [
        "GetSupplyPlans",
        "GetSupplyExceptions",
        "GetSupplyExceptionsByType",
        "GetSupplyExceptionsForItem",
        "GetSupplyExceptionsWithNotes",
        "GetDemandExceptions",
        "GetLateDemandExceptions",
        "GetDemandExceptionsByType",
        "GetDemandExceptionsForItem",
        "GetDemandExceptionsWithNotes",
        "GetItemExceptions",
        "GetItemExceptionsWithNotes",
        "GetResourceExceptions",
        "GetResourceExceptionsWithNotes",
        "GetSupplierExceptions",
        "GetSupplierExceptionsWithNotes",
        "GetItemNotes",
        "GetSupplyExceptionsNotActioned",
        "GetSupplyExceptionsActioned",
        "GetDemandExceptionsNotActioned",
        "GetDemandExceptionsActioned"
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
    "sourceObjectCode": "TER_SCM_PLANNING_EXCEPTIONS_ADVISOR",
    "uiInput": {
      "responseSpec": "",
      "uiPatternSpec": "",
      "uiPatternType": "",
      "userInputType": ""
    }
  },
  "restTool": [
    {
      "restToolId": "300000349483280",
      "toolCode": "TER_SCM_PLANNING_EXCEPTIONS_ADVISOR_TOOL",
      "toolId": "300000349483279",
      "payloadTemplate": "",
      "specification": "",
      "seededFlag": false,
      "supportedObject": {
        "supportedObjectId": "300000349483264"
      },
      "$context": {
        "etag": "1"
      }
    }
  ],
  "deepLinkTool": [],
  "retrievalDocuments": [],
  "messageDeliveryOptions": []
}
