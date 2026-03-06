from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import msal
import requests
import os

# Load environment variables from the parent .env file
from dotenv import load_dotenv
load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))

app = FastAPI(title="spo-auth-poc Backend")

# Allow requests from the frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("FRONTEND_URL", "http://localhost:5173")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MSAL / Entra ID configuration
TENANT_ID = os.getenv("ENTRA_TENANT_ID")
CLIENT_ID = os.getenv("ENTRA_CLIENT_ID_BACKEND")
CLIENT_SECRET = os.getenv("ENTRA_CLIENT_SECRET_BACKEND")
AUTHORITY = f"https://login.microsoftonline.com/{TENANT_ID}"
GRAPH_ENDPOINT = "https://graph.microsoft.com/v1.0"

# Sharepoint site specified in ENV
SHAREPOINT_SITE_URL = os.getenv("SHAREPOINT_SITE_URL")

# MSAL Confidential Client Application 
msal_app = msal.ConfidentialClientApplication(
    CLIENT_ID,
    authority=AUTHORITY,
    client_credential=CLIENT_SECRET,
)

def get_app_only_token():
    """Acquires an app-only token for Microsoft Graph."""
    print("Attempting to get backend app-only token...", flush=True)
    scopes = ["https://graph.microsoft.com/.default"]
    result = msal_app.acquire_token_silent(scopes, account=None)
    if not result:
        print("Silent token failed, acquiring new token from Entra ID...", flush=True)
        result = msal_app.acquire_token_for_client(scopes=scopes)
    
    if "access_token" in result:
        print("Successfully acquired backend app-only token!", flush=True)
        return result["access_token"]
    
    print(f"Failed to acquire token. Error: {result}", flush=True)
    raise HTTPException(status_code=500, detail=f"Could not acquire token: {result.get('error_description')}")

@app.get("/")
def read_root():
    return {"message": "spo-auth-poc API is running"}

def _get_site_id(headers):
    print(f"Original SHAREPOINT_SITE_URL: {SHAREPOINT_SITE_URL}", flush=True)
    try:
        url_parts = SHAREPOINT_SITE_URL.replace("https://", "").split("/")
        hostname = url_parts[0]
        site_path = "/" + "/".join(url_parts[1:])
    except Exception as e:
        print(f"Error parsing SHAREPOINT_SITE_URL: {e}", flush=True)
        raise HTTPException(status_code=500, detail=f"SHAREPOINT_SITE_URL format is invalid in .env: {e}")

    # Resolve SharePoint site to Graph API site_id
    # Format: GET https://graph.microsoft.com/v1.0/sites/{hostname}:/{server-relative-path}
    site_resolver_url = f"{GRAPH_ENDPOINT}/sites/{hostname}:{site_path}"
    print(f"Resolving site with URL: {site_resolver_url}, hostname: {hostname}, site_path: {site_path}", flush=True)
    site_resp = requests.get(site_resolver_url, headers=headers)
    if site_resp.status_code != 200:
        raise HTTPException(status_code=site_resp.status_code, detail=f"Could not resolve Sharepoint site: {site_resp.text}")
    
    return site_resp.json().get("id")

@app.get("/api/drives")
def get_drives(authorization: str = Header(None), x_auth_mode: str = Header("app-only")):
    """Get all document libraries (drives) for the configured SharePoint site."""
    if not authorization:
        raise HTTPException(status_code=401, detail="Authentication header missing")
    
    headers = {
        "Accept": "application/json"
    }

    if x_auth_mode == "delegated":
        print("Using Delegated Flow (Frontend Token)", flush=True)
        headers["Authorization"] = authorization
    else:
        print("Using App-Only Flow", flush=True)
        app_token = get_app_only_token()
        headers["Authorization"] = f"Bearer {app_token}"
    site_id = _get_site_id(headers)
    
    drives_resp = requests.get(f"{GRAPH_ENDPOINT}/sites/{site_id}/drives", headers=headers)
    print(f"Fetching drives with URL: {GRAPH_ENDPOINT}/sites/{site_id}/drives", flush=True)
    print(f"Response status code: {drives_resp.status_code}", flush=True)
    if drives_resp.status_code != 200:
        raise HTTPException(status_code=drives_resp.status_code, detail=f"Could not fetch drives: {drives_resp.text}")
        
    return drives_resp.json()

@app.get("/api/drives/{drive_id}/contents")
def get_drive_contents(drive_id: str, path: str = "/", authorization: str = Header(None), x_auth_mode: str = Header("app-only")):
    """Get the contents of a specific drive, optionally at a specific folder path."""
    if not authorization:
        raise HTTPException(status_code=401, detail="Authentication header missing")
    
    headers = {
        "Accept": "application/json"
    }

    if x_auth_mode == "delegated":
        print(f"Using Delegated Flow (Frontend Token) for drive {drive_id}", flush=True)
        headers["Authorization"] = authorization
    else:
        print(f"Using App-Only Flow for drive {drive_id}", flush=True)
        app_token = get_app_only_token()
        headers["Authorization"] = f"Bearer {app_token}"

    # Fetch folder contents
    graph_url = f"{GRAPH_ENDPOINT}/drives/{drive_id}/root/children"
    if path and path != "/":
        clean_path = path.strip("/")
        graph_url = f"{GRAPH_ENDPOINT}/drives/{drive_id}/root:/{clean_path}:/children"

    contents_resp = requests.get(graph_url, headers=headers)
    if contents_resp.status_code != 200:
        raise HTTPException(status_code=contents_resp.status_code, detail=f"Failed to fetch path contents: {contents_resp.text}")

    return contents_resp.json()
