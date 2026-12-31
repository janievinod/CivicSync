from datetime import timedelta
from itertools import combinations

from app.conflict_engine.models import Conflict, ConflictDates, WorkOrder


UNDERGROUND_TYPES = {
    "pipeline_replacement",
    "cable_installation",
    "fibre_installation",
}
SURFACE_TYPES = {"road_resurfacing"}


def work_category(work_type: str) -> str | None:
    if work_type in UNDERGROUND_TYPES:
        return "underground"
    if work_type in SURFACE_TYPES:
        return "surface"
    return None


def _matching_segments(first: WorkOrder, second: WorkOrder) -> set[str]:
    return set(first.location.road_segment_ids) & set(second.location.road_segment_ids)


def detect_conflicts(work_orders: list[WorkOrder]) -> dict:
    conflicts = []
    needs_review = []
    for order in work_orders:
        if work_category(order.work_type) is None:
            needs_review.append({
                "work_order_id": order.work_order_id,
                "work_type": order.work_type,
                "reason": "Unknown work type; review is required before conflict classification.",
            })

    for first, second in combinations(work_orders, 2):
        first_category = work_category(first.work_type)
        second_category = work_category(second.work_type)
        if first_category is None or second_category is None:
            continue

        shared_segments = _matching_segments(first, second)
        confirmed_location = bool(shared_segments)
        if not confirmed_location:
            if first.location.road_segment_ids and second.location.road_segment_ids:
                continue
            same_street = (
                first.location.street_name.strip().casefold()
                == second.location.street_name.strip().casefold()
            )
            if not same_street:
                continue

        classification = None
        if {first_category, second_category} == {"underground", "surface"}:
            underground = first if first_category == "underground" else second
            surface = first if first_category == "surface" else second
            within_resurfacing_window = (
                underground.schedule.start_date
                <= surface.schedule.end_date + timedelta(days=180)
                and surface.schedule.start_date <= underground.schedule.end_date
            )
            if within_resurfacing_window:
                classification = "incompatible" if confirmed_location else "potential_clash"
        elif first_category == second_category == "underground":
            overlaps = (
                first.schedule.start_date <= second.schedule.end_date
                and second.schedule.start_date <= first.schedule.end_date
            )
            if overlaps:
                classification = "potential_clash"

        if classification is None:
            continue

        severity = "High" if classification == "incompatible" else "Medium"
        road = first.location.street_name or second.location.street_name
        if confirmed_location:
            reason = (
                f"Both work orders affect road segment "
                f"{', '.join(sorted(shared_segments))}. "
            )
            if classification == "incompatible":
                reason += (
                    "Underground work overlaps the resurfacing window or starts "
                    "within 180 days after resurfacing."
                )
            else:
                reason += "The underground work dates overlap."
        else:
            reason = (
                f"The street name matches ({road}), but road segment IDs are missing; "
                "the location is unconfirmed. Review this potential clash."
            )

        index = len(conflicts) + 1
        conflicts.append(Conflict(
            id=f"CF-{index:03d}",
            road=road,
            work_order_ids=(first.work_order_id, second.work_order_id),
            classification=classification,
            severity=severity,
            original_dates={
                first.work_order_id: ConflictDates(
                    start_date=first.schedule.start_date,
                    end_date=first.schedule.end_date,
                ),
                second.work_order_id: ConflictDates(
                    start_date=second.schedule.start_date,
                    end_date=second.schedule.end_date,
                ),
            },
            reason=reason,
        ))

    return {
        "conflicts": [conflict.model_dump() for conflict in conflicts],
        "needs_review": needs_review,
    }
