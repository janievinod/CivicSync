import unittest

from pydantic import ValidationError

from app.conflict_engine.models import WorkOrder
from app.conflict_engine.rules import detect_conflicts
from app.optimization.solver import optimize_schedule


def order(order_id, department, work_type, start, end, deadline=None, priority="normal"):
    return WorkOrder(
        work_order_id=order_id,
        department=department,
        work_type=work_type,
        location={
            "street_name": "Velachery Main Road",
            "geometry": None,
            "road_segment_ids": ["RD001"],
        },
        schedule={"start_date": start, "end_date": end},
        status="planned",
        deadline=deadline,
        priority=priority,
    )


class ScheduleTests(unittest.TestCase):
    def test_roads_listed_before_water_are_sequenced_after_water(self):
        roads = order("roads", "Roads", "road_resurfacing", "2027-01-18", "2027-01-30")
        water = order("water", "Water", "pipeline_replacement", "2027-01-10", "2027-01-20")

        result = optimize_schedule([roads, water], [], [])
        proposed = {
            row["work_order_id"]: row["proposed_dates"]
            for row in result["schedule"]
        }
        self.assertEqual(proposed["water"]["start_date"].isoformat(), "2027-01-10")
        self.assertEqual(proposed["roads"]["start_date"].isoformat(), "2027-01-21")

    def test_underground_work_two_years_after_resurfacing_does_not_move_roads(self):
        roads = order("roads", "Roads", "road_resurfacing", "2027-01-01", "2027-01-10")
        water = order("water", "Water", "pipeline_replacement", "2029-01-01", "2029-01-10")

        self.assertEqual(detect_conflicts([roads, water])["conflicts"], [])

        result = optimize_schedule([roads, water], [], [])
        proposed = {
            row["work_order_id"]: row["proposed_dates"]
            for row in result["schedule"]
        }
        self.assertEqual(proposed["roads"]["start_date"].isoformat(), "2027-01-01")

    def test_expected_synthetic_schedule(self):
        orders = [
            order("water", "Water", "pipeline_replacement", "2027-01-10", "2027-01-20"),
            order("electricity", "Electricity", "cable_installation", "2027-01-15", "2027-01-25"),
            order("roads", "Roads", "road_resurfacing", "2027-01-18", "2027-01-30"),
            order("telecom", "Telecom", "fibre_installation", "2027-02-02", "2027-02-08"),
        ]
        result = optimize_schedule(orders, [], [])
        self.assertEqual(result["status"], "optimal")
        proposed = {
            row["work_order_id"]: row["proposed_dates"]
            for row in result["schedule"]
        }
        self.assertEqual(proposed["water"]["start_date"].isoformat(), "2027-01-10")
        self.assertEqual(proposed["electricity"]["start_date"].isoformat(), "2027-01-21")
        self.assertEqual(proposed["electricity"]["end_date"].isoformat(), "2027-01-31")
        self.assertEqual(proposed["telecom"]["start_date"].isoformat(), "2027-02-02")
        self.assertEqual(proposed["roads"]["start_date"].isoformat(), "2027-02-09")
        self.assertEqual(proposed["roads"]["end_date"].isoformat(), "2027-02-21")

    def test_dependency_cycle_is_reported(self):
        first = order("first", "Water", "pipeline_replacement", "2027-01-10", "2027-01-11")
        second = order("second", "Roads", "road_resurfacing", "2027-01-12", "2027-01-13")
        result = optimize_schedule([first, second], [("second", "first")], [])
        self.assertEqual(result["status"], "cyclic")
        self.assertTrue(result["cycles"])

    def test_impossible_deadline_is_infeasible(self):
        first = order(
            "first", "Water", "pipeline_replacement", "2027-01-10", "2027-01-20",
            deadline="2027-01-19",
        )
        result = optimize_schedule([first], [], [])
        self.assertEqual(result["status"], "infeasible")
        self.assertIn("deadlines", result["constraints_involved"])

    def test_bad_dates_are_rejected(self):
        with self.assertRaises(ValidationError):
            order("bad", "Water", "pipeline_replacement", "2027-01-20", "2027-01-10")


if __name__ == "__main__":
    unittest.main()
