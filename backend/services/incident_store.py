
import sqlite3
import uuid

from datetime import datetime, timezone
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
DB_FILE = DATA_DIR / "incidents.db"


def get_connection():
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    connection = sqlite3.connect(DB_FILE)
    connection.row_factory = sqlite3.Row

    return connection


def initialize_database():
    with get_connection() as connection:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS incidents (
                id TEXT PRIMARY KEY,
                failed_id TEXT NOT NULL,
                component TEXT NOT NULL,
                affected_count INTEGER NOT NULL,
                risk REAL NOT NULL,
                risk_level TEXT NOT NULL,
                status TEXT NOT NULL,
                created_at TEXT NOT NULL,
                recovery_actions INTEGER NOT NULL DEFAULT 0
            )
        """)

        connection.commit()


def row_to_dict(row):
    if row is None:
        return None

    return dict(row)


def get_all_incidents():
    with get_connection() as connection:
        rows = connection.execute("""
            SELECT *
            FROM incidents
            ORDER BY created_at DESC
        """).fetchall()

    return [row_to_dict(row) for row in rows]


def get_incident(incident_id):
    with get_connection() as connection:
        row = connection.execute(
            """
            SELECT *
            FROM incidents
            WHERE id = ?
            """,
            (incident_id,)
        ).fetchone()

    return row_to_dict(row)


def create_incident(data):
    incident_id = str(uuid.uuid4())

    created_at = datetime.now(
        timezone.utc
    ).isoformat()

    incident = {
        "id": incident_id,
        "failed_id": data["failed_id"],
        "component": data["component"],
        "affected_count": data["affected_count"],
        "risk": data["risk"],
        "risk_level": data["risk_level"],
        "status": data.get("status", "Detected"),
        "created_at": created_at,
        "recovery_actions": data.get("recovery_actions", 0)
    }

    with get_connection() as connection:
        connection.execute(
            """
            INSERT INTO incidents (
                id,
                failed_id,
                component,
                affected_count,
                risk,
                risk_level,
                status,
                created_at,
                recovery_actions
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                incident["id"],
                incident["failed_id"],
                incident["component"],
                incident["affected_count"],
                incident["risk"],
                incident["risk_level"],
                incident["status"],
                incident["created_at"],
                incident["recovery_actions"]
            )
        )

        connection.commit()

    return incident


def update_incident_status(incident_id, status):
    with get_connection() as connection:
        cursor = connection.execute(
            """
            UPDATE incidents
            SET status = ?
            WHERE id = ?
            """,
            (status, incident_id)
        )

        connection.commit()

        if cursor.rowcount == 0:
            return None

        row = connection.execute(
            """
            SELECT *
            FROM incidents
            WHERE id = ?
            """,
            (incident_id,)
        ).fetchone()

    return row_to_dict(row)


def delete_incident(incident_id):
    with get_connection() as connection:
        cursor = connection.execute(
            """
            DELETE FROM incidents
            WHERE id = ?
            """,
            (incident_id,)
        )

        connection.commit()

        return cursor.rowcount > 0
