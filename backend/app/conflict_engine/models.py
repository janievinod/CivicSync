from datetime import date
from typing import Literal

from pydantic import BaseModel, Field, root_validator


class Location(BaseModel):
    street_name: str
    geometry: dict | None = None
    road_segment_ids: list[str] = Field(default_factory=list)


class Schedule(BaseModel):
    start_date: date
    end_date: date

    @root_validator(skip_on_failure=True)
    def dates_are_ordered(cls, values):
        if values["end_date"] < values["start_date"]:
            raise ValueError("end_date cannot be before start_date")
        return values


class WorkOrder(BaseModel):
    work_order_id: str
    department: str
    work_type: str
    location: Location
    schedule: Schedule
    status: str
    deadline: date | None = None
    priority: Literal["normal", "emergency"] = "normal"


class ConflictRequest(BaseModel):
    work_orders: list[WorkOrder] = Field(default_factory=list)

    @root_validator(skip_on_failure=True)
    def work_order_ids_are_unique(cls, values):
        ids = [order.work_order_id for order in values["work_orders"]]
        if len(ids) != len(set(ids)):
            raise ValueError("work_order_id values must be unique")
        return values


class ConflictDates(BaseModel):
    start_date: date
    end_date: date


class Conflict(BaseModel):
    id: str
    road: str
    work_order_ids: tuple[str, str]
    classification: Literal["incompatible", "potential_clash"]
    severity: Literal["High", "Medium"]
    original_dates: dict[str, ConflictDates]
    reason: str
