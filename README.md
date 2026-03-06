# SPO Auth PoC

This project is a Proof-of-Concept (PoC) for Microsoft Authentication Library (MSAL) authentication using Microsoft Entra ID. It involves two separate applications working together to access SharePoint via the Microsoft Graph API.

* **Frontend**: A React (TypeScript/Vite) application utilizing **Delegated Authentication** to allow users to sign in and render a File Explorer UI.
* **Backend**: A Python (FastAPI) service utilizing **App-Only Authentication** (Daemon flow) to retrieve file metadata from SharePoint securely.

---

## Prerequisites

Ensure you have the following installed on your system:
* **Python 3.10+**
* **Node.js 18+**
* **Azure CLI** (for deploying the Bicep templates)
* An active **Microsoft Entra ID (Azure AD)** tenant with permission to create App Registrations.

---

## 1. Initial Setup & Infrastructure

First, deploy the Entra ID App Registrations to your Azure tenant so you can get the required Client IDs for local development.

1. Log in to Azure CLI:
   ```bash
   az login
   ```
2. Deploy the App Registrations into any Resource Group (the App Registrations themselves are tenant-wide):
   ```bash
   az deployment group create \
     --resource-group <Your-Resource-Group-Name> \
     --template-file infra/app-regs.bicep \
     --parameters appNamePrefix=spo-auth-poc
   ```
4. Note the output `backendAppId` and `frontendAppId`.
5. Go to the [Azure Portal](https://portal.azure.com/) -> **Microsoft Entra ID** -> **App registrations** -> `spo-auth-poc-backend-app`. 
   * Navigate to **Certificates & secrets** and create a new **Client Secret**. Copy the secret value.
   * Navigate to **API Permissions** and grant **Admin Consent** for the `User.Read.All` and `Sites.Read.All` application permissions.

### Environment Variables (Backend)

The primary `.env` file at the root directory configure the API.
1. Copy the `.env.example` file to `.env`:
   * **Linux/Windows**: `cp .env.example .env`
2. Update `.env` with the values acquired from Azure:
   * `ENTRA_TENANT_ID`: Your Entra Directory (tenant) ID.
   * `ENTRA_CLIENT_ID_BACKEND`: The Client ID for the Backend App Registration.
   * `ENTRA_CLIENT_SECRET_BACKEND`: The newly created client secret.
   * `ENTRA_CLIENT_ID_FRONTEND`: The Client ID for the Frontend App Registration.
   * `SHAREPOINT_SITE_URL`: The URL to your target SharePoint site (e.g., `https://tenant.sharepoint.com/sites/yoursite`).

### Environment Variables (Frontend)

The React frontend uses Vite, which requires its own `.env` file in the `frontend` folder.
1. Copy `frontend/.env.example` to `frontend/.env`:
   * **Linux/Windows**: `cp frontend/.env.example frontend/.env`
2. Update `frontend/.env` with your frontend values:
   * `VITE_ENTRA_CLIENT_ID_FRONTEND`: The Client ID for the **Frontend** App Registration.
   * `VITE_ENTRA_TENANT_ID`: Your Entra Directory (tenant) ID.
   * `VITE_BACKEND_URL`: Leave as `http://localhost:8000` for local development.

---

## 2. Backend Setup (FastAPI)

The backend runs on Python and uses Uvicorn.

### Linux / macOS

1. Open a terminal and navigate to the `backend` folder:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment:
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Run the API:
   ```bash
   uvicorn main:app --reload --port 8000
   ```

### Windows (PowerShell / CMD)

1. Open a terminal and navigate to the `backend` folder:
   ```cmd
   cd backend
   ```
2. Create and activate a virtual environment:
   ```cmd
   python -m venv venv
   venv\Scripts\activate
   ```
3. Install dependencies:
   ```cmd
   pip install -r requirements.txt
   ```
4. Run the API:
   ```cmd
   uvicorn main:app --reload --port 8000
   ```

*(The backend will be available at `http://localhost:8000`)*

---

## 3. Frontend Setup (React / Vite)

The frontend requires Node.js. The commands are identical across Linux and Windows.

1. Open a **new** terminal window and navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```
2. Install the Node packages:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

*(The frontend will be available at `http://localhost:5173`)*

---

## 4. Azure Hosting Deployment

When you are ready to deploy the actual hosting infrastructure (Azure App Service for the backend, Azure Static Web App for the frontend), you can use the `app-hosting.bicep` template.

```bash
az deployment group create \
  --resource-group <Your-Resource-Group-Name> \
  --template-file infra/app-hosting.bicep \
  --parameters appNamePrefix=spo-auth-poc
```

### Post-Deployment Configurations
1. **Frontend App Registration update**: Take the newly deployed Azure Static Web App URL and pass it into the `prodFrontendUrl` parameter of your `app-regs.bicep` deployment to update your Entra ID allowed Redirect URIs.
2. **Backend App Settings**: Configure the deployed Azure App Service with all your environmental variables (e.g., `ENTRA_CLIENT_SECRET_BACKEND`, `ENTRA_TENANT_ID`, etc.) via the Azure Portal or Azure CLI. 
3. **CI/CD Pipeline**: Setup a GitHub Action or Azure DevOps Pipeline to build and push the backend/frontend code into the newly created App Service and Static Web App.