---
description: General architecture and coding guidelines for the project, to be followed by AI when generating code, answering questions, or reviewing changes.
applyTo: '**/*'
---

# spo-auth-poc Instructions

## Project Overview
This project is a Proof-of-Concept for Microsoft Authentication Library (MSAL) authentication using Microsoft Entra ID. It involves two separate App Registrations:
1. **App-Only Authentication**: Used by the backend for daemon/app-only flows.
2. **Delegated Authentication**: Used by the frontend client for user-driven flows.

Both app registrations require `User.Read.All` and `Sites.Read.All` permissions (for Microsoft Graph and SharePoint APIs).

## Architecture
- **Backend**: Python (FastAPI, Uvicorn) deployed to Azure App Service.
- **Frontend**: TypeScript + React deployed to Azure Static Web Apps.
- **Infrastructure**: Azure Bicep describing App Registrations and hosting resources.

## Features
- **File Explorer UI**: A client page displaying an explorer-like file management system showing selected file metadata and allowing users to expand folders/subfolders.
- **Authentication**: Users must sign in via Entra ID (MSAL). No database is required for user authorization.
- **Tokens**:
  - The client acquires bearer tokens for delegated permissions.
  - The backend acquires bearer tokens for App-Only operations.
- **Environment**: All secrets and configuration values (e.g., Client IDs, Tenant IDs, Secrets) are stored in `.env` (backend).
- **Local Dev**: App registrations must include `localhost` endpoints for local development.