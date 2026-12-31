from datetime import date

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, root_validator

from app.conflict_engine.models import WorkOrder
from app.optimization.solver import optimize_schedule

router = APIRouter()


class Dependency(BaseModel):
    before_work_order_id: str
    after_work_order_id: str


class BlockedDateRange(BaseModel):
    start_date: date
    end_date: date
    reason: str = "Blocked period"

    @root_validator(skip_on_failure=True)
    def dates_are_ordered(cls, values):
        if values["end_date"] < values["start_date"]:
            raise ValueError("blocked range end_date cannot be before start_date")
        return values


class ScheduleRequest(BaseModel):
    work_orders: list[WorkOrder] = Field(default_factory=list)
    dependencies: list[Dependency] = Field(default_factory=list)
    blocked_date_ranges: list[BlockedDateRange] = Field(default_factory=list)

    @root_validator(skip_on_failure=True)
    def work_order_ids_are_unique(cls, values):
        ids = [order.work_order_id for order in values["work_orders"]]
        if len(ids) != len(set(ids)):
            raise ValueError("work_order_id values must be unique")
        return values


@router.post("/schedule/optimize")
async def optimize(request: ScheduleRequest):
    ids = {order.work_order_id for order in request.work_orders}
    for dependency in request.dependencies:
        if (
            dependency.before_work_order_id not in ids
            or dependency.after_work_order_id not in ids
        ):
            raise HTTPException(
                status_code=422,
                detail="Every dependency must reference a work order in the request.",
            )
    return optimize_schedule(
        request.work_orders,
        [
            (item.before_work_order_id, item.after_work_order_id)
            for item in request.dependencies
        ],
        [item.dict() for item in request.blocked_date_ranges],
    )
