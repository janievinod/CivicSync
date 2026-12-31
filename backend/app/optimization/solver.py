from datetime import date, timedelta

from ortools.sat.python import cp_model

from app.conflict_engine.models import WorkOrder
from app.optimization.graph import build_dependency_graph


def optimize_schedule(
    work_orders: list[WorkOrder],
    dependencies: list[tuple[str, str]],
    blocked_date_ranges: list[dict],
) -> dict:
    graph, cycles = build_dependency_graph(work_orders, dependencies)
    if cycles:
        return {
            "status": "cyclic",
            "cycles": cycles,
            "schedule": [],
            "reason": "Dependency cycles prevent a valid schedule.",
        }

    if not work_orders:
        return {"status": "optimal", "cycles": [], "schedule": [], "objective_days_moved": 0}

    base = min(order.schedule.start_date for order in work_orders)
    duration = {
        order.work_order_id:
            (order.schedule.end_date - order.schedule.start_date).days + 1
        for order in work_orders
    }
    all_dates = [order.schedule.end_date for order in work_orders]
    all_dates.extend(r["end_date"] for r in blocked_date_ranges)
    all_dates.extend(order.deadline for order in work_orders if order.deadline is not None)
    horizon_date = max(all_dates) + timedelta(days=sum(duration.values()) + 1)

    def day_number(value: date) -> int:
        return (value - base).days

    model = cp_model.CpModel()
    starts = {}
    objective_terms = []
    maximum_day = day_number(horizon_date)
    for order in work_orders:
        order_id = order.work_order_id
        original_start = day_number(order.schedule.start_date)
        start = model.NewIntVar(original_start, maximum_day, f"start_{order_id}")
        starts[order_id] = start
        model.Add(start >= original_start)
        if order.priority == "emergency":
            model.Add(start == original_start)
        if order.deadline is not None:
            model.Add(start + duration[order_id] <= day_number(order.deadline) + 1)
        moved = model.NewIntVar(0, maximum_day - original_start, f"moved_{order_id}")
        model.Add(moved == start - original_start)
        objective_terms.append(moved)

        for blocked_index, blocked in enumerate(blocked_date_ranges):
            blocked_start = day_number(blocked["start_date"])
            blocked_end_exclusive = day_number(blocked["end_date"]) + 1
            before = model.NewBoolVar(f"{order_id}_before_block_{blocked_index}")
            model.Add(start + duration[order_id] <= blocked_start).OnlyEnforceIf(before)
            model.Add(start >= blocked_end_exclusive).OnlyEnforceIf(before.Not())

    for before_id, after_id in graph.edges:
        model.Add(starts[after_id] >= starts[before_id] + duration[before_id])

    for index, first in enumerate(work_orders):
        first_segments = set(first.location.road_segment_ids)
        for second in work_orders[index + 1:]:
            if not first_segments.intersection(second.location.road_segment_ids):
                continue
            first_before_second = model.NewBoolVar(
                f"{first.work_order_id}_before_{second.work_order_id}"
            )
            model.Add(
                starts[first.work_order_id] + duration[first.work_order_id]
                <= starts[second.work_order_id]
            ).OnlyEnforceIf(first_before_second)
            model.Add(
                starts[second.work_order_id] + duration[second.work_order_id]
                <= starts[first.work_order_id]
            ).OnlyEnforceIf(first_before_second.Not())

    model.Minimize(sum(objective_terms))
    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = 10.0
    solver.parameters.num_search_workers = 1
    status = solver.Solve(model)
    if status not in (cp_model.OPTIMAL, cp_model.FEASIBLE):
        constraints = []
        if any(order.deadline for order in work_orders):
            constraints.append("deadlines")
        if blocked_date_ranges:
            constraints.append("blocked_date_ranges")
        if any(order.priority == "emergency" for order in work_orders):
            constraints.append("fixed emergency dates")
        if graph.number_of_edges():
            constraints.append("dependency sequencing")
        segment_counts = {}
        for order in work_orders:
            for segment_id in set(order.location.road_segment_ids):
                segment_counts[segment_id] = segment_counts.get(segment_id, 0) + 1
        if any(count > 1 for count in segment_counts.values()):
            constraints.append("one-job-at-a-time per shared road segment")
        if not constraints:
            constraints.append("the supplied scheduling constraints")
        return {
            "status": "infeasible",
            "cycles": [],
            "schedule": [],
            "constraints_involved": constraints,
        }

    result = []
    total_moved = 0
    for order in work_orders:
        new_start = base + timedelta(days=solver.Value(starts[order.work_order_id]))
        new_end = new_start + timedelta(days=duration[order.work_order_id] - 1)
        moved_days = (new_start - order.schedule.start_date).days
        total_moved += moved_days
        if moved_days:
            reason = (
                f"Moved {moved_days} day(s) later to satisfy the scheduling "
                "constraints for this plan."
            )
        else:
            reason = "Original dates retained; no constraint required a change."
        result.append({
            "work_order_id": order.work_order_id,
            "original_dates": {
                "start_date": order.schedule.start_date,
                "end_date": order.schedule.end_date,
            },
            "proposed_dates": {"start_date": new_start, "end_date": new_end},
            "reason": reason,
        })
    return {
        "status": "optimal" if status == cp_model.OPTIMAL else "feasible",
        "cycles": [],
        "schedule": result,
        "objective_days_moved": total_moved,
    }
