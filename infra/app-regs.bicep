extension 'br:mcr.microsoft.com/bicep/extensions/microsoftgraph/v1.0:0.1.8-preview'

@description('Prefix used for naming Entra ID App Registrations')
param appNamePrefix string = 'spo-auth-poc'

@description('The URL for the frontend application once deployed to Azure Static Web Apps. Leave blank if only developing locally for now.')
param prodFrontendUrl string = ''

// --- Entra ID App Registrations ---

resource backendAppReg 'Microsoft.Graph/applications@v1.0' = {
  uniqueName: '${appNamePrefix}-backend'
  displayName: '${appNamePrefix}-backend-app'
  signInAudience: 'AzureADMyOrg'
  requiredResourceAccess: [
    {
      resourceAppId: '00000003-0000-0000-c000-000000000000' // Microsoft Graph
      resourceAccess: [
        {
          id: 'df021288-bdef-4463-88db-98f22de89214' // User.Read.All (App Role)
          type: 'Role'
        }
        {
          id: '332a536c-c7ef-4017-ab91-336970924f0d' // Sites.Read.All (App Role)
          type: 'Role'
        }
      ]
    }
  ]
}

resource frontendAppReg 'Microsoft.Graph/applications@v1.0' = {
  uniqueName: '${appNamePrefix}-frontend'
  displayName: '${appNamePrefix}-frontend-app'
  signInAudience: 'AzureADMyOrg'
  spa: {
    redirectUris: empty(prodFrontendUrl) ? [
      'http://localhost:5173/'
    ] : [
      'http://localhost:5173/'
      prodFrontendUrl
    ]
  }
  requiredResourceAccess: [
    {
      resourceAppId: '00000003-0000-0000-c000-000000000000' // Microsoft Graph
      resourceAccess: [
        {
          id: 'e1fe6dd8-ba39-40d6-84d2-316cb77960fa' // User.Read (Scope)
          type: 'Scope'
        }
        {
          id: 'c20b5711-2eb2-4303-ac8f-015baec138d6' // Sites.Read.All (Scope)
          type: 'Scope'
        }
      ]
    }
  ]
}

output backendAppId string = backendAppReg.appId
output frontendAppId string = frontendAppReg.appId
