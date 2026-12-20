
import heapq
import json
from functools import lru_cache
from pathlib import Path


DATA_FILE = (
    Path(__file__).resolve().parent.parent
    / "data"
    / "infrastructure.json"
)

HORIZON_HOURS = 72


def _validate(data):
    nodes = data.get("nodes", [])
    requirements = data.get("requirements", {})
    recovery_options = data.get("recovery_options", [])

    if not nodes:
        raise ValueError("Infrastructure contains no nodes.")

    node_ids = [node["id"] for node in nodes]

    if len(node_ids) != len(set(node_ids)):
        raise ValueError("Duplicate infrastructure node IDs found.")

    known_ids = set(node_ids)

    for node in nodes:
        if "criticality" not in node:
            raise ValueError(
                f"Missing criticality for {node['id']}."
            )

    for dependent_id, groups in requirements.items():
        if dependent_id not in known_ids:
            raise ValueError(
                f"Unknown dependent component: {dependent_id}"
            )

        for group in groups:
            if not group:
                raise ValueError(
                    f"Empty requirement group for {dependent_id}."
                )

            for provider_id in group:
                if provider_id not in known_ids:
                    raise ValueError(
                        f"Unknown provider component: {provider_id}"
                    )

    actions = (
        recovery_options.values()
        if isinstance(recovery_options, dict)
        else recovery_options
    )

    for action in actions:
        for covered_id in action.get("covers", []):
            if covered_id not in known_ids:
                raise ValueError(
                    f"Unknown recovery target: {covered_id}"
                )


@lru_cache(maxsize=1)
def load_infrastructure():
    if not DATA_FILE.exists():
        raise FileNotFoundError(
            f"Infrastructure file not found: {DATA_FILE}"
        )

    with open(DATA_FILE, "r", encoding="utf-8") as file:
        data = json.load(file)

    _validate(data)

    return data


def _risk_level(score):
    if score >= 40:
        return "critical"

    if score >= 25:
        return "high"

    if score >= 10:
        return "moderate"

    return "low"


def _build_dependants(requirements):
    dependants = {}

    for dependent_id, groups in requirements.items():
        for group in groups:
            for provider_id in group:
                dependants.setdefault(
                    provider_id, set()
                ).add(dependent_id)

    return dependants


def _propagate_failures(
    nodes,
    requirements,
    initial_failures,
    restored_ids=None
):
    restored_ids = set(restored_ids or [])

    dependants = _build_dependants(requirements)

    fail_time = dict(initial_failures)

    heap = [
        (hour, node_id)
        for node_id, hour in initial_failures.items()
    ]

    heapq.heapify(heap)

    processed = set()

    while heap:
        current_hour, provider_id = heapq.heappop(heap)

        if provider_id in processed:
            continue

        processed.add(provider_id)

        for dependent_id in sorted(
            dependants.get(provider_id, ())
        ):
            if dependent_id in fail_time:
                continue

            if dependent_id in restored_ids:
                continue

            group_failure_times = []

            for group in requirements.get(
                dependent_id, []
            ):
                # Providers within one group are alternatives.
                # The group fails only when every provider fails.
                if all(
                    item in fail_time
                    for item in group
                ):
                    group_failure_times.append(
                        max(
                            fail_time[item]
                            for item in group
                        )
                    )

            # Separate groups are all required.
            # Failure of any complete group causes dependency failure.
            if not group_failure_times:
                continue

            failure_hour = (
                min(group_failure_times)
                + nodes[dependent_id].get(
                    "buffer_hours", 0
                )
            )

            if failure_hour <= HORIZON_HOURS:
                fail_time[dependent_id] = failure_hour

                heapq.heappush(
                    heap,
                    (failure_hour, dependent_id)
                )

    return fail_time


def _build_affected_services(nodes, fail_time, excluded_ids=None):
    excluded_ids = set(excluded_ids or [])

    affected_ids = [
        node_id
        for node_id in fail_time
        if node_id not in excluded_ids
    ]

    affected_ids.sort(
        key=lambda node_id: (
            fail_time[node_id],
            node_id
        )
    )

    services = []

    for node_id in affected_ids:
        node = nodes[node_id]

        services.append({
            "id": node_id,
            "service": node["name"],
            "criticality": node["criticality"],
            "type": (
                "critical"
                if node["criticality"] >= 9
                else "essential"
            ),
            "fails_at_hours": round(
                fail_time[node_id], 1
            )
        })

    return services


def _build_protected_services(
    nodes,
    requirements,
    fail_time
):
    failed_ids = set(fail_time)
    protected = []

    for dependent_id, groups in requirements.items():
        if dependent_id in failed_ids:
            continue

        partially_exposed = False

        for group in groups:
            failed_providers = [
                provider_id
                for provider_id in group
                if provider_id in failed_ids
            ]

            surviving_providers = [
                provider_id
                for provider_id in group
                if provider_id not in failed_ids
            ]

            if failed_providers and surviving_providers:
                partially_exposed = True
                break

        if partially_exposed:
            node = nodes[dependent_id]

            protected.append({
                "id": dependent_id,
                "service": node["name"],
                "criticality": node["criticality"]
            })

    protected.sort(
        key=lambda item: (
            -item["criticality"],
            item["service"]
        )
    )

    return protected


def analyze_failure(failed_id: str, restored_ids=None):
    data = load_infrastructure()

    nodes = {
        node["id"]: node
        for node in data["nodes"]
    }

    if failed_id not in nodes:
        raise ValueError(
            f"Unknown infrastructure component: {failed_id}"
        )

    restored_ids = set(restored_ids or [])

    unknown_restored = restored_ids - set(nodes)

    if unknown_restored:
        raise ValueError(
            f"Unknown restored components: "
            f"{sorted(unknown_restored)}"
        )

    if failed_id in restored_ids:
        raise ValueError(
            "The initially failed component cannot also be restored."
        )

    requirements = data.get("requirements", {})

    initial_failures = {
        failed_id: 0.0
    }

    fail_time = _propagate_failures(
        nodes,
        requirements,
        initial_failures,
        restored_ids
    )

    affected_services = _build_affected_services(
        nodes,
        fail_time,
        excluded_ids={failed_id}
    )

    cascade_order = [
        item["id"]
        for item in affected_services
    ]

    risk_score = sum(
        item["criticality"]
        for item in affected_services
    )

    protected_services = _build_protected_services(
        nodes,
        requirements,
        fail_time
    )

    restored_services = [
        {
            "id": node_id,
            "service": nodes[node_id]["name"],
            "criticality": nodes[node_id]["criticality"]
        }
        for node_id in sorted(restored_ids)
    ]

    return {
        "failed_component": nodes[failed_id]["name"],
        "failed_id": failed_id,
        "affected_count": len(affected_services),
        "total_risk_score": risk_score,
        "risk_level": _risk_level(risk_score),
        "horizon_hours": HORIZON_HOURS,
        "affected_services": affected_services,
        "cascade_order": cascade_order,
        "protected_services": protected_services,
        "restored_services": restored_services,
        "assumptions": [
            "The initiating component fails at hour zero.",
            "Providers within a requirement group are alternatives.",
            "Separate requirement groups are all required.",
            "A dependent fails when any required group becomes completely unavailable.",
            "Configured buffer hours are applied after a required group becomes unavailable.",
            f"Failures after {HORIZON_HOURS} hours are outside the planning horizon.",
            "This is a simulated planning model, not a live infrastructure feed."
        ]
    }


def analyze_multiple_failures(failed_ids: list[str]):
    data = load_infrastructure()

    nodes = {
        node["id"]: node
        for node in data["nodes"]
    }

    failed_ids = list(dict.fromkeys(failed_ids))

    if len(failed_ids) < 2:
        raise ValueError(
            "Select at least two different components."
        )

    unknown = set(failed_ids) - set(nodes)

    if unknown:
        raise ValueError(
            f"Unknown infrastructure components: {sorted(unknown)}"
        )

    requirements = data.get("requirements", {})

    initial_failures = {
        node_id: 0.0
        for node_id in failed_ids
    }

    fail_time = _propagate_failures(
        nodes,
        requirements,
        initial_failures
    )

    affected_services = _build_affected_services(
        nodes,
        fail_time,
        excluded_ids=set(failed_ids)
    )

    cascade_order = [
        item["id"]
        for item in affected_services
    ]

    risk_score = sum(
        item["criticality"]
        for item in affected_services
    )

    protected_services = _build_protected_services(
        nodes,
        requirements,
        fail_time
    )

    return {
        "failed_components": [
            {
                "id": node_id,
                "name": nodes[node_id]["name"]
            }
            for node_id in failed_ids
        ],
        "failed_count": len(failed_ids),
        "affected_count": len(affected_services),
        "total_risk_score": risk_score,
        "risk_level": _risk_level(risk_score),
        "horizon_hours": HORIZON_HOURS,
        "affected_services": affected_services,
        "cascade_order": cascade_order,
        "protected_services": protected_services,
        "assumptions": [
            "All selected components fail simultaneously at hour zero.",
            "Providers within a requirement group are alternatives.",
            "Separate requirement groups are all required.",
            "A dependent fails when any required group becomes completely unavailable.",
            "Configured buffer hours are applied after a required group becomes unavailable.",
            f"Failures after {HORIZON_HOURS} hours are outside the planning horizon.",
            "This is a simulated planning model, not a live infrastructure feed."
        ]
    }


def analyze_staggered_failures(failure_events: list[dict]):
    data = load_infrastructure()

    nodes = {
        node["id"]: node
        for node in data["nodes"]
    }

    if not failure_events:
        raise ValueError(
            "Provide at least one failure event."
        )

    scheduled = {}

    for event in failure_events:
        node_id = event["id"]
        hour = float(event["hour"])

        if node_id not in nodes:
            raise ValueError(
                f"Unknown infrastructure component: {node_id}"
            )

        if hour < 0 or hour > HORIZON_HOURS:
            raise ValueError(
                f"Failure hour must be between 0 and {HORIZON_HOURS}."
            )

        if node_id in scheduled:
            raise ValueError(
                f"{nodes[node_id]['name']} has been scheduled more than once."
            )

        scheduled[node_id] = hour

    requirements = data.get("requirements", {})

    fail_time = _propagate_failures(
        nodes,
        requirements,
        scheduled
    )

    initial_ids = set(scheduled)

    affected_services = _build_affected_services(
        nodes,
        fail_time,
        excluded_ids=initial_ids
    )

    timeline = []

    ordered_ids = sorted(
        fail_time,
        key=lambda node_id: (
            fail_time[node_id],
            node_id
        )
    )

    for node_id in ordered_ids:
        node = nodes[node_id]

        timeline.append({
            "id": node_id,
            "service": node["name"],
            "failure_hour": round(
                fail_time[node_id], 2
            ),
            "criticality": node["criticality"],
            "failure_type": (
                "scheduled"
                if node_id in initial_ids
                else "cascading"
            )
        })

    risk_score = sum(
        item["criticality"]
        for item in affected_services
    )

    return {
        "horizon_hours": HORIZON_HOURS,
        "scheduled_failure_count": len(initial_ids),
        "cascade_failure_count": len(affected_services),
        "total_failure_count": len(fail_time),
        "total_risk_score": risk_score,
        "risk_level": _risk_level(risk_score),
        "timeline": timeline,
        "assumptions": [
            "Scheduled failures occur at their configured hour.",
            "Providers within a requirement group are alternatives.",
            "Separate requirement groups are all required.",
            "A dependent fails when any required group becomes completely unavailable.",
            "Configured buffer hours are applied after a required group becomes unavailable.",
            f"Failures after hour {HORIZON_HOURS} are outside this planning horizon.",
            "This is a simulated planning model, not a live infrastructure feed."
        ]
    }
