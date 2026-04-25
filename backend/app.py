import json
import os
import time
import uuid
from datetime import datetime, timezone

from flask import Flask, jsonify, request


app = Flask(__name__)


def iso_now():
    return datetime.now(timezone.utc).isoformat()


def dummy_dashboard_data(source="dummy", notice=None):
    payload = {
        "metadata": {
            "source": source,
            "lastUpdated": iso_now(),
            "question": "Show top retail performance records for this month",
            "summary": "Revenue is strongest in the West region, with grocery and electronics leading category performance.",
        },
        "kpis": [
            {
                "label": "Total Revenue",
                "value": "$2.48M",
                "change": "+12.4% vs last month",
                "trend": "up",
                "accent": "blue",
            },
            {
                "label": "Orders",
                "value": "18,420",
                "change": "+8.1% vs last month",
                "trend": "up",
                "accent": "mint",
            },
            {
                "label": "Inventory Alerts",
                "value": "34",
                "change": "-6 vs last month",
                "trend": "down",
                "accent": "coral",
            },
            {
                "label": "Avg Basket Value",
                "value": "$134.70",
                "change": "+3.8% vs last month",
                "trend": "up",
                "accent": "violet",
            },
        ],
        "charts": {
            "revenueByCategory": [
                {"category": "Grocery", "revenue": 680000, "color": "#5b8def"},
                {"category": "Electronics", "revenue": 540000, "color": "#55cda7"},
                {"category": "Apparel", "revenue": 390000, "color": "#b36be2"},
                {"category": "Home", "revenue": 310000, "color": "#f2c84b"},
                {"category": "Beauty", "revenue": 225000, "color": "#ee6f8f"},
            ],
            "monthlySales": [
                {"month": "Jan", "revenue": 1520000, "orders": 11200},
                {"month": "Feb", "revenue": 1680000, "orders": 12450},
                {"month": "Mar", "revenue": 1810000, "orders": 13980},
                {"month": "Apr", "revenue": 1960000, "orders": 15120},
                {"month": "May", "revenue": 2170000, "orders": 16640},
                {"month": "Jun", "revenue": 2481000, "orders": 18420},
            ],
            "topStores": [
                {"store": "Seattle Downtown", "region": "West", "revenue": 312000},
                {"store": "Austin North", "region": "South", "revenue": 284000},
                {"store": "Chicago Loop", "region": "Midwest", "revenue": 263000},
                {"store": "Boston Back Bay", "region": "East", "revenue": 241000},
                {"store": "Denver Central", "region": "West", "revenue": 226000},
            ],
        },
        "records": [
            {
                "store": "Seattle Downtown",
                "region": "West",
                "category": "Grocery",
                "revenue": 312000,
                "unitsSold": 4260,
                "margin": "31.2%",
                "inventoryStatus": "Healthy",
            },
            {
                "store": "Austin North",
                "region": "South",
                "category": "Electronics",
                "revenue": 284000,
                "unitsSold": 1190,
                "margin": "27.6%",
                "inventoryStatus": "Watch",
            },
            {
                "store": "Chicago Loop",
                "region": "Midwest",
                "category": "Apparel",
                "revenue": 263000,
                "unitsSold": 2980,
                "margin": "34.8%",
                "inventoryStatus": "Healthy",
            },
            {
                "store": "Boston Back Bay",
                "region": "East",
                "category": "Home",
                "revenue": 241000,
                "unitsSold": 1825,
                "margin": "24.9%",
                "inventoryStatus": "Reorder",
            },
            {
                "store": "Denver Central",
                "region": "West",
                "category": "Beauty",
                "revenue": 226000,
                "unitsSold": 3510,
                "margin": "38.1%",
                "inventoryStatus": "Healthy",
            },
        ],
    }
    if notice:
        payload["metadata"]["notice"] = notice
    return payload


def fetch_blob_payload():
    connection_string = os.getenv("AZURE_STORAGE_CONNECTION_STRING")
    container_name = os.getenv("AZURE_BLOB_CONTAINER")
    blob_name = os.getenv("AZURE_BLOB_NAME")

    if not all([connection_string, container_name, blob_name]):
        raise RuntimeError("Azure Blob configuration is incomplete")

    try:
        from azure.storage.blob import BlobServiceClient
    except ImportError as exc:
        raise RuntimeError("azure-storage-blob is not installed") from exc

    blob_service = BlobServiceClient.from_connection_string(connection_string)
    blob_client = blob_service.get_blob_client(container=container_name, blob=blob_name)
    raw_payload = blob_client.download_blob().readall()
    payload = json.loads(raw_payload.decode("utf-8"))

    if "metadata" not in payload:
        payload["metadata"] = {}
    payload["metadata"]["source"] = "blob"
    payload["metadata"].setdefault("lastUpdated", iso_now())
    return payload


def build_query_response(question, data):
    question_text = (question or "").strip() or "Show top 5 stores by revenue this month"
    timestamp = iso_now()
    query_id = str(uuid.uuid4())[:8]
    stores = data.get("charts", {}).get("topStores", [])
    top_store = stores[0]["store"] if stores else "Seattle Downtown"
    top_revenue = stores[0]["revenue"] if stores else 312000

    sql = (
        "SELECT TOP 5 store_name, region, SUM(revenue) AS total_revenue "
        "FROM retail_sales WHERE sales_date >= DATEADD(month, DATEDIFF(month, 0, GETDATE()), 0) "
        "GROUP BY store_name, region ORDER BY total_revenue DESC;"
    )

    commentary = [
        "Reading your question...",
        "Looking up relevant retail metrics in the semantic layer...",
        "Generating SQL query...",
        "Executing query in read-only mode...",
        "Selecting chart and preparing explanation...",
        "Results delivered.",
    ]

    explanation = (
        f"The top-performing store is {top_store} at ${top_revenue:,.0f}. "
        "West region stores are leading this month, with grocery and electronics driving most revenue."
    )

    return {
        "id": query_id,
        "question": question_text,
        "createdAt": timestamp,
        "responseTimeMs": 1430,
        "sql": sql,
        "explanation": explanation,
        "chartDefault": "bar",
        "availableCharts": ["bar", "line", "scatter", "table"],
        "commentary": commentary,
        "result": data,
    }


@app.after_request
def add_cors_headers(response):
    response.headers["Access-Control-Allow-Origin"] = os.getenv("CORS_ORIGIN", "*")
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type"
    return response


@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "service": "conversational-bi-api", "time": iso_now()})


@app.get("/api/dashboard-data")
def dashboard_data():
    try:
        return jsonify(fetch_blob_payload())
    except Exception as exc:
        return jsonify(dummy_dashboard_data(notice=str(exc)))


@app.post("/api/query")
def query():
    payload = request.get_json(silent=True) or {}
    question = payload.get("question", "")

    start_time = time.perf_counter()
    try:
        data = fetch_blob_payload()
    except Exception as exc:
        data = dummy_dashboard_data(notice=str(exc))

    response_payload = build_query_response(question, data)
    response_payload["responseTimeMs"] = int((time.perf_counter() - start_time) * 1000)
    return jsonify(response_payload)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", "5000")), debug=True)
