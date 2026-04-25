# Conversational BI Virtual Desktop MVP

Fresh React + Flask MVP for the Centific conversational BI flow.

## What is included

- Linux-style virtual desktop with no desktop icons.
- Small centered bottom dock with My System & App, Outlook, and Teams.
- BI dashboard opens from My System & App.
- Flask REST API with health and dashboard-data endpoints.
- Azure Blob placeholders with dummy retail BI fallback data.
- Frontend fallback data if the backend is unavailable.

## Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py
```

The API runs on `http://localhost:5000`.

Optional future blob environment variables:

```powershell
$env:AZURE_STORAGE_CONNECTION_STRING="UseDevelopmentStorage=true"
$env:AZURE_BLOB_CONTAINER="dashboard-results"
$env:AZURE_BLOB_NAME="latest-dashboard.json"
```

If any blob value is missing, invalid, or unavailable, the API returns dummy retail BI data.

## Frontend

```powershell
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173`.

To point the frontend at a different backend:

```powershell
$env:VITE_API_BASE_URL="http://localhost:5000"
```

