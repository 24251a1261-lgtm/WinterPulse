
from typing import Literal
from pathlib import Path

from pydantic import BaseModel, Field
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from services.s3_storage import upload_report

from services.impact_analyzer import (
    analyze_failure,
    analyze_multiple_failures,
    analyze_staggered_failures,
    load_infrastructure
)

from services.recovery_engine import (
    generate_recovery_plan,
    simulate_recovery
)

from services.incident_store import (
    initialize_database,
    get_all_incidents,
    get_incident,
    create_incident,
    update_incident_status,
    delete_incident
)


app = FastAPI(
    title="WinterPulse API",
    version="4.2",
    description=(
        "Winter infrastructure failure analysis, cascading "
        "impact simulation, recovery planning and persistent "
        "incident management."
    )
)


# --------------------------------------------------
# CORS CONFIGURATION
# --------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# --------------------------------------------------
# REQUEST MODELS
# --------------------------------------------------

class ReportUploadRequest(BaseModel):
    filename: str = Field(min_length=1, max_length=150)
    content_type: str
    content: str = Field(max_length=5_000_000)


class SimulationRequest(BaseModel):
    action_ids: list[str] = Field(min_length=1)


class MultiFailureRequest(BaseModel):
    failed_ids: list[str] = Field(min_length=2)


class FailureEvent(BaseModel):
    id: str
    hour: float = Field(ge=0, le=72)


class StaggeredFailureRequest(BaseModel):
    events: list[FailureEvent] = Field(min_length=1)


class IncidentCreateRequest(BaseModel):
    failed_id: str = Field(min_length=1)
    component: str = Field(min_length=1)
    affected_count: int = Field(ge=0)
    risk: float = Field(ge=0)
    risk_level: str = Field(min_length=1)
    status: Literal[
        "Detected",
        "Investigating",
        "Mitigating",
        "Resolved"
    ] = "Detected"
    recovery_actions: int = Field(default=0, ge=0)


class IncidentStatusRequest(BaseModel):
    status: Literal[
        "Detected",
        "Investigating",
        "Mitigating",
        "Resolved"
    ]


# --------------------------------------------------
# DATABASE INITIALIZATION
# --------------------------------------------------

initialize_database()


# --------------------------------------------------
# HOME
# --------------------------------------------------

@app.get("/")
def home():
    return {
        "message": "WinterPulse API is running",
        "version": "4.2"
    }


# --------------------------------------------------
# INFRASTRUCTURE
# --------------------------------------------------

@app.get("/infrastructure")
def get_infrastructure():
    data = load_infrastructure()

    edges = []

    for dependent_id, groups in data.get(
        "requirements", {}
    ).items():

        for group in groups:
            for provider_id in group:
                edges.append({
                    "from": provider_id,
                    "to": dependent_id
                })

    raw_options = data.get("recovery_options", [])

    if isinstance(raw_options, list):
        recovery_options = {
            item["id"]: {
                **item,
                "name": item.get("name") or item.get("action") or item["id"],
                "cost": item.get("cost", item.get("cost_units", 0))
            }
            for item in raw_options
            if isinstance(item, dict) and item.get("id")
        }

    elif isinstance(raw_options, dict):
        recovery_options = {
            action_id: {
                **item,
                "name": item.get("name") or item.get("action") or action_id,
                "cost": item.get("cost", item.get("cost_units", 0))
            }
            for action_id, item in raw_options.items()
            if isinstance(item, dict)
        }

    else:
        recovery_options = {}

    return {
        "nodes": data.get("nodes", []),
        "edges": edges,
        "requirements": data.get("requirements", {}),
        "recovery_options": recovery_options,
        "backup_rules": data.get("backup_rules", {})
    }


# --------------------------------------------------
# FAILURE ANALYSIS
# --------------------------------------------------

@app.get("/analyze/{failed_id}")
def failure_analysis(failed_id: str):
    try:
        return analyze_failure(failed_id)

    except ValueError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc)
        )


@app.post("/analyze/multiple")
def multiple_failure_analysis(
    request: MultiFailureRequest
):
    try:
        return analyze_multiple_failures(
            request.failed_ids
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc)
        )


@app.post("/analyze/staggered")
def staggered_failure_analysis(
    request: StaggeredFailureRequest
):
    try:
        events = [
            event.model_dump()
            for event in request.events
        ]

        return analyze_staggered_failures(events)

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc)
        )


# --------------------------------------------------
# RECOVERY PLANNING
# --------------------------------------------------

@app.get("/recover/{failed_id}")
def recovery_plan(failed_id: str):
    try:
        return generate_recovery_plan(failed_id)

    except ValueError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc)
        )


@app.post("/simulate/{failed_id}")
def recovery_simulation(
    failed_id: str,
    request: SimulationRequest
):
    try:
        return simulate_recovery(
            failed_id,
            request.action_ids
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc)
        )


# --------------------------------------------------
# INCIDENT MANAGEMENT
# --------------------------------------------------

@app.get("/incidents")
def list_incidents():
    return {
        "count": len(get_all_incidents()),
        "incidents": get_all_incidents()
    }


@app.post("/incidents", status_code=201)
def register_incident(
    request: IncidentCreateRequest
):
    incident = create_incident(
        request.model_dump()
    )

    return {
        "message": "Incident registered successfully.",
        "incident": incident
    }


@app.get("/incidents/{incident_id}")
def retrieve_incident(incident_id: str):
    incident = get_incident(incident_id)

    if incident is None:
        raise HTTPException(
            status_code=404,
            detail="Incident not found."
        )

    return incident


@app.patch("/incidents/{incident_id}")
def change_incident_status(
    incident_id: str,
    request: IncidentStatusRequest
):
    incident = update_incident_status(
        incident_id,
        request.status
    )

    if incident is None:
        raise HTTPException(
            status_code=404,
            detail="Incident not found."
        )

    return {
        "message": "Incident status updated successfully.",
        "incident": incident
    }


@app.delete("/incidents/{incident_id}")
def remove_incident(incident_id: str):
    deleted = delete_incident(incident_id)

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Incident not found."
        )

    return {
        "message": "Incident deleted successfully.",
        "incident_id": incident_id
    }


# --------------------------------------------------
# REPORT STORAGE
# --------------------------------------------------

@app.post("/reports/upload")
def upload_report_to_storage(
    request: ReportUploadRequest
):
    filename = Path(request.filename).name

    if not filename.lower().endswith((".json", ".csv")):
        raise HTTPException(
            status_code=400,
            detail="Only JSON and CSV reports are allowed"
        )

    allowed_types = {
        ".json": "application/json",
        ".csv": "text/csv"
    }

    extension = Path(filename).suffix.lower()

    if request.content_type.split(";")[0].strip() != allowed_types[extension]:
        raise HTTPException(
            status_code=400,
            detail="Content type does not match the file extension"
        )

    try:
        return upload_report(
            filename=filename,
            content=request.content,
            content_type=request.content_type
        )

    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Report storage upload failed: {str(exc)}"
        )
