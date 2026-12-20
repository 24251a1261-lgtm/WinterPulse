
from services.impact_analyzer import (
    analyze_failure,
    load_infrastructure
)


def _service_id(service):
    if isinstance(service, dict):
        return service.get("id")
    return service


def _service_name(service):
    if isinstance(service, dict):
        return (
            service.get("service")
            or service.get("name")
            or service.get("id")
            or "Unknown service"
        )
    return str(service)


def _affected_ids(analysis):
    return {
        service_id
        for service_id in (
            _service_id(item)
            for item in analysis.get("affected_services", [])
        )
        if service_id
    }


def _risk_score(analysis):
    return float(analysis.get("total_risk_score", 0))


def _risk_level(analysis):
    return analysis.get("risk_level", "Unknown")


def _evaluate(failed_id, restored_ids):
    # Never allow the initially failed component to be restored.
    safe_restored_ids = set(restored_ids) - {failed_id}

    return analyze_failure(
        failed_id,
        restored_ids=sorted(safe_restored_ids)
    )


def _get_recovery_options():
    """Return recovery options keyed by ID; JSON supports list or mapping."""
    raw_options = load_infrastructure().get("recovery_options", [])

    if isinstance(raw_options, dict):
        return raw_options

    if isinstance(raw_options, list):
        return {
            item["id"]: item
            for item in raw_options
            if isinstance(item, dict) and item.get("id")
        }

    raise ValueError("Recovery options must be a list or object.")


def _validate_failure(failed_id):
    data = load_infrastructure()
    node_ids = {node["id"] for node in data.get("nodes", [])}

    if failed_id not in node_ids:
        raise ValueError(f"Unknown infrastructure component: {failed_id}")

    return data


def _node_lookup(data):
    return {node["id"]: node for node in data.get("nodes", [])}


def _describe_service(service_id, node_lookup, analysis=None):
    node = node_lookup.get(service_id, {})
    analysis_items = (analysis or {}).get("affected_services", [])
    matched = next(
        (
            item for item in analysis_items
            if isinstance(item, dict) and item.get("id") == service_id
        ),
        {}
    )

    return {
        "id": service_id,
        "name": node.get("name", service_id),
        "service": node.get("name", service_id),
        "criticality": node.get(
            "criticality",
            matched.get("criticality", 0)
        ),
        "fails_at_hours": matched.get("fails_at_hours", 0)
    }


def _action_details(action_id, action, node_lookup=None):
    covers = action.get("covers", [])
    names = [
        node_lookup.get(item, {}).get("name", item)
        for item in covers
    ] if node_lookup else covers

    minutes = int(
        action.get("minutes", action.get("estimated_minutes", 0))
    )
    cost = float(
        action.get("cost_units", action.get("cost", 0))
    )
    name = action.get("action", action.get("name", action_id))
    reason = action.get("reason", action.get("description", ""))

    return {
        "id": action_id,
        "name": name,
        "action": name,
        "reason": reason,
        "covers": covers,
        "services_recovered": names,
        "cost": cost,
        "minutes": minutes,
        "estimated_minutes": minutes,
        "estimated_cost_units": cost
    }


def _evaluate_action(
    failed_id,
    current_restored,
    current_analysis,
    action_id,
    action,
    valid_node_ids,
    node_lookup
):
    proposed_restored = (
        set(current_restored)
        | {
            service_id
            for service_id in action.get("covers", [])
            if service_id in valid_node_ids
            and service_id != failed_id
        }
    )

    if proposed_restored == set(current_restored):
        return None

    after_analysis = _evaluate(failed_id, proposed_restored)

    before_risk = _risk_score(current_analysis)
    after_risk = _risk_score(after_analysis)
    risk_reduction = max(0, before_risk - after_risk)

    cost = float(
        action.get("cost_units", action.get("cost", 0))
    )

    if cost <= 0 or risk_reduction <= 0:
        return None

    before_ids = _affected_ids(current_analysis)
    after_ids = _affected_ids(after_analysis)
    recovered_ids = before_ids - after_ids

    details = _action_details(action_id, action, node_lookup)

    return {
        **details,
        "restored_ids": sorted(proposed_restored),
        "risk_before": before_risk,
        "risk_after": after_risk,
        "risk_reduction": risk_reduction,
        "efficiency": risk_reduction / cost,
        "recovered_ids": sorted(recovered_ids),
        "recovered_count": len(recovered_ids),
        "after_analysis": after_analysis
    }


def generate_recovery_plan(failed_id):
    data = _validate_failure(failed_id)
    node_lookup = _node_lookup(data)
    valid_node_ids = set(node_lookup)
    options = _get_recovery_options()

    initial_analysis = _evaluate(failed_id, [])
    current_analysis = initial_analysis
    current_restored = set()
    selected_actions = []
    initial_risk = _risk_score(initial_analysis)

    while True:
        best_candidate = None

        for action_id, action in options.items():
            if any(
                item["id"] == action_id
                for item in selected_actions
            ):
                continue

            candidate = _evaluate_action(
                failed_id,
                current_restored,
                current_analysis,
                action_id,
                action,
                valid_node_ids,
                node_lookup
            )

            if candidate is None:
                continue

            if (
                best_candidate is None
                or candidate["efficiency"] > best_candidate["efficiency"]
            ):
                best_candidate = candidate

        if best_candidate is None:
            break

        current_restored = set(best_candidate["restored_ids"])
        current_analysis = best_candidate["after_analysis"]

        selected_actions.append({
            key: value
            for key, value in best_candidate.items()
            if key != "after_analysis"
        })

        if _risk_score(current_analysis) <= 0:
            break

    total_cost = sum(
        item["cost"] for item in selected_actions
    )

    initial_affected = _affected_ids(initial_analysis)
    final_affected = _affected_ids(current_analysis)
    recovered_ids = initial_affected - final_affected

    recovered_services = [
        _describe_service(item, node_lookup, initial_analysis)
        for item in sorted(recovered_ids)
    ]

    remaining_affected = [
        _describe_service(item, node_lookup, current_analysis)
        for item in sorted(final_affected)
    ]

    final_risk = _risk_score(current_analysis)
    reduction = max(0, initial_risk - final_risk)
    reduction_percent = (
        reduction / initial_risk * 100
        if initial_risk else 0
    )

    return {
        "failed_id": failed_id,
        "failed_component": initial_analysis.get(
            "failed_component",
            failed_id
        ),
        "initial_analysis": initial_analysis,
        "actions": selected_actions,
        "recommended_actions": selected_actions,
        "total_cost": total_cost,
        "before_risk": initial_risk,
        "after_risk": final_risk,
        "risk_before": initial_risk,
        "risk_after": final_risk,
        "risk_reduction": reduction,
        "risk_reduction_percent": round(reduction_percent, 1),
        "risk_level": _risk_level(current_analysis),
        "recovered_services": recovered_services,
        "remaining_affected": remaining_affected,
        "remaining_affected_services": remaining_affected,
        "recovered_count": len(recovered_ids),
        "remaining_count": len(final_affected),
        "affected_count_before": len(initial_affected),
        "affected_count_after": len(final_affected)
    }


def simulate_recovery(failed_id, action_ids):
    data = _validate_failure(failed_id)
    options = _get_recovery_options()

    if not action_ids:
        raise ValueError("Select at least one recovery action.")

    if len(action_ids) != len(set(action_ids)):
        raise ValueError("Duplicate recovery actions are not allowed.")

    for action_id in action_ids:
        if action_id not in options:
            raise ValueError(f"Unknown recovery action: {action_id}")

    node_lookup = _node_lookup(data)
    valid_node_ids = set(node_lookup)

    before_analysis = _evaluate(failed_id, [])
    before_ids = _affected_ids(before_analysis)

    restored_ids = set()

    for action_id in action_ids:
        restored_ids.update(
            service_id
            for service_id in options[action_id].get("covers", [])
            if service_id in valid_node_ids
            and service_id != failed_id
        )

    after_analysis = _evaluate(failed_id, restored_ids)
    after_ids = _affected_ids(after_analysis)
    recovered_ids = before_ids - after_ids

    selected_actions = [
        _action_details(
            action_id,
            options[action_id],
            node_lookup
        )
        for action_id in action_ids
    ]

    total_cost = sum(
        item["cost"] for item in selected_actions
    )

    before_risk = _risk_score(before_analysis)
    after_risk = _risk_score(after_analysis)
    reduction = max(0, before_risk - after_risk)

    reduction_percent = (
        reduction / before_risk * 100
        if before_risk else 0
    )

    recovered_services = [
        _describe_service(item, node_lookup, before_analysis)
        for item in sorted(recovered_ids)
    ]

    remaining_services = [
        _describe_service(item, node_lookup, after_analysis)
        for item in sorted(after_ids)
    ]

    return {
        "failed_id": failed_id,
        "selected_actions": selected_actions,
        "actions": selected_actions,
        "restored_ids": sorted(restored_ids),
        "total_cost": total_cost,
        "before_risk": before_risk,
        "after_risk": after_risk,
        "risk_before": before_risk,
        "risk_after": after_risk,
        "risk_reduction": reduction,
        "risk_reduction_percent": round(reduction_percent, 1),
        "risk_level": _risk_level(after_analysis),
        "risk_level_before": _risk_level(before_analysis),
        "risk_level_after": _risk_level(after_analysis),
        "recovered_services": recovered_services,
        "remaining_affected": remaining_services,
        "remaining_affected_services": remaining_services,
        "recovered_count": len(recovered_ids),
        "remaining_count": len(after_ids),
        "affected_count_before": len(before_ids),
        "affected_count_after": len(after_ids),
        "recovered_criticality": sum(
            item["criticality"] for item in recovered_services
        ),
        "recovery_complete": len(after_ids) == 0,
        "before_analysis": before_analysis,
        "after_analysis": after_analysis,
        "simulation_note": (
            "Recovery outcomes are simulated from the configured dependency "
            "graph and intervention coverage. They are not live dispatch "
            "confirmations or guaranteed restoration results."
        )
    }
