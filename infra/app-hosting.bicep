@description('Location for all resources.')
param location string = resourceGroup().location

@description('Prefix used for naming Azure Web App and Static Web App')
param appNamePrefix string = 'spo-auth-poc'

// --- Backend Infrastructure ---

resource appServicePlan 'Microsoft.Web/serverfarms@2022-09-01' = {
  name: '${appNamePrefix}-plan'
  location: location
  sku: {
    name: 'B1'
    tier: 'Basic'
  }
  kind: 'linux'
  properties: {
    reserved: true
  }
}

resource backendApp 'Microsoft.Web/sites@2022-09-01' = {
  name: '${appNamePrefix}-backend'
  location: location
  properties: {
    serverFarmId: appServicePlan.id
    siteConfig: {
      linuxFxVersion: 'PYTHON|3.11'
      appSettings: [
        {
          name: 'SCM_DO_BUILD_DURING_DEPLOYMENT'
          value: 'true'
        }
      ]
    }
  }
}

// --- Frontend Infrastructure ---

resource frontendApp 'Microsoft.Web/staticSites@2022-09-01' = {
  name: '${appNamePrefix}-frontend'
  location: location
  sku: {
    name: 'Free'
    tier: 'Free'
  }
  properties: {
    repositoryUrl: '' // Provide the GitHub URL to enable CI/CD deployment
    branch: 'main'
  }
}

// Outputs
output backendUrl string = 'https://${backendApp.properties.defaultHostName}'
output frontendUrl string = 'https://${frontendApp.properties.defaultHostname}'
