import React from 'react';
import { useMsal, MsalAuthenticationTemplate } from '@azure/msal-react';
import { InteractionType } from '@azure/msal-browser';
import { loginRequest } from './authConfig';
import { Button, Title1, Text, Spinner } from '@fluentui/react-components';
import FileExplorer from './components/FileExplorer';
import './App.css';

const LoadingComponent = () => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center', justifyContent: 'center', height: '50vh' }}>
    <Spinner size="huge" label="Authenticating with Microsoft..." />
  </div>
);

const ErrorComponent = ({ error }: any) => (
  <div style={{ padding: '2rem', color: 'red' }}>
    <Text>An error occurred during authentication: {error ? error.message : 'Unknown error'}</Text>
  </div>
);

const MainContent: React.FC = () => {
  const { instance, accounts } = useMsal();
  
  const handleLogout = () => {
    instance.logoutRedirect({
      postLogoutRedirectUri: "/",
    });
  };

  return (
    <>
      <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text block>Welcome, {accounts[0]?.name || 'User'}!</Text>
        <Button appearance="secondary" onClick={handleLogout}>Sign Out</Button>
      </div>
      
      <FileExplorer />
    </>
  );
}

const App: React.FC = () => {
  return (
    <div className="App" style={{ padding: '2rem' }}>
      <header>
        <Title1>SPO Auth PoC Explorer</Title1>
      </header>

      <main style={{ marginTop: '2rem' }}>
        <MsalAuthenticationTemplate 
          interactionType={InteractionType.Redirect} 
          authenticationRequest={loginRequest}
          loadingComponent={LoadingComponent}
          errorComponent={ErrorComponent}
        >
          <MainContent />
        </MsalAuthenticationTemplate>
      </main>
    </div>
  );
}

export default App;
