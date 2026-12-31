# Conflict detection and scheduling API contracts

The API base URL in local development is `http://localhost:8000`. Dates use
`YYYY-MM-DD`; schedule end dates and blocked-range end dates are inclusive.

## `POST /conflicts/detect`

### Request

```json
{
  "work_orders": [
    {
      "work_order_id": "WO-001",
      "department": "Water",
      "work_type": "pipeline_replacement",
      "location": {
        "street_name": "Velachery Main Road",
        "geometry": null,
        "road_segment_ids": ["RD001"]
      },
      "schedule": {"start_date": "2027-01-10", "end_date": "2027-01-20"},
      "status": "planned",
      "deadline": null,
      "priority": "normal"
    }
  ]
}
```

`work_type` values recognized by the rule engine are `pipeline_replacement`,
`cable_installation`, `fibre_installation`, and `road_resurfacing`. Unknown types
are listed in `needs_review` and excluded from conflict comparisons.

### Response

```json
{
  "conflicts": [
    {
      "id": "CF-001",
      "road": "Velachery Main Road",
      "work_order_ids": ["WO-001", "WO-002"],
      "classification": "potential_clash",
      "severity": "Medium",
      "original_dates": {
        "WO-001": {"start_date": "2027-01-10", "end_date": "2027-01-20"},
        "WO-002": {"start_date": "2027-01-15", "end_date": "2027-01-25"}
      },
      "reason": "The underground work dates overlap."
    }
  ],
  "needs_review": []
}
```

Classifications are `incompatible` (High) and `potential_clash` (Medium).
Street-name matches without shared segment IDs can only produce an unconfirmed
`potential_clash`.

## `POST /schedule/optimize`

### Request

Uses the same `work_orders` array, plus optional dependency edges and blocked
date ranges. A dependency means `before_work_order_id` must finish before
`after_work_order_id` begins.

```json
{
  "work_orders": [],
  "dependencies": [
    {"before_work_order_id": "WO-001", "after_work_order_id": "WO-002"}
  ],
  "blocked_date_ranges": [
    {
      "start_date": "2027-06-01",
      "end_date": "2027-06-30",
      "reason": "Monsoon"
    }
  ]
}
```

### Response

The response `status` is `optimal`, `feasible`, `cyclic`, or `infeasible`.
Successful schedules return each job's original and proposed inclusive dates and
a reason. Cycles include `cycles`; infeasible plans include
`constraints_involved`. Cyclic or infeasible results have an empty `schedule`.
Emergency jobs are fixed to their original dates.
