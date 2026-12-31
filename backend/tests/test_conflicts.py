import unittest

from pydantic import ValidationError

from app.conflict_engine.models import WorkOrder
from app.conflict_engine.rules import detect_conflicts


def order(order_id, department, work_type, start, end, segments=None, street="Velachery Main Road"):
    return WorkOrder(
        work_order_id=order_id,
        department=department,
        work_type=work_type,
        location={
            "street_name": street,
            "geometry": None,
            "road_segment_ids": ["RD001"] if segments is None else segments,
        },
        schedule={"start_date": start, "end_date": end},
        status="planned",
    )


class ConflictTests(unittest.TestCase):
    def setUp(self):
        self.orders = [
            order("water", "Water", "pipeline_replacement", "2027-01-10", "2027-01-20"),
            order("electricity", "Electricity", "cable_installation", "2027-01-15", "2027-01-25"),
            order("roads", "Roads", "road_resurfacing", "2027-01-18", "2027-01-30"),
            order("telecom", "Telecom", "fibre_installation", "2027-02-02", "2027-02-08"),
        ]

    def test_synthetic_conflicts(self):
        result = detect_conflicts(self.orders)
        pairs = {
            frozenset(conflict["work_order_ids"]): conflict
            for conflict in result["conflicts"]
        }
        self.assertEqual(len(result["conflicts"]), 4)
        self.assertEqual(pairs[frozenset(("water", "electricity"))]["classification"], "potential_clash")
        for underground in ("water", "electricity", "telecom"):
            self.assertEqual(pairs[frozenset(("roads", underground))]["classification"], "incompatible")
            self.assertEqual(pairs[frozenset(("roads", underground))]["severity"], "High")

    def test_unrelated_segments_do_not_conflict(self):
        orders = [
            self.orders[0],
            order("other", "Water", "pipeline_replacement", "2027-01-10", "2027-01-20", ["RD002"]),
        ]
        self.assertEqual(detect_conflicts(orders)["conflicts"], [])

    def test_work_starting_on_underground_end_date_conflicts(self):
        orders = [
            order("water", "Water", "pipeline_replacement", "2027-01-10", "2027-01-20"),
            order("roads", "Roads", "road_resurfacing", "2027-01-20", "2027-01-30"),
        ]
        conflicts = detect_conflicts(orders)["conflicts"]
        self.assertEqual(len(conflicts), 1)
        self.assertEqual(conflicts[0]["classification"], "incompatible")

    def test_missing_segments_only_yields_unconfirmed_potential_clash(self):
        orders = [
            order("a", "Water", "pipeline_replacement", "2027-01-10", "2027-01-20", []),
            order("b", "Roads", "road_resurfacing", "2027-01-15", "2027-01-30", []),
        ]
        result = detect_conflicts(orders)["conflicts"]
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["classification"], "potential_clash")
        self.assertIn("unconfirmed", result[0]["reason"])

    def test_unknown_type_needs_review(self):
        result = detect_conflicts([
            order("unknown", "Other", "unknown_work", "2027-01-10", "2027-01-20"),
        ])
        self.assertEqual(result["conflicts"], [])
        self.assertEqual(result["needs_review"][0]["work_order_id"], "unknown")

    def test_end_date_before_start_date_is_rejected(self):
        with self.assertRaises(ValidationError):
            order("bad", "Water", "pipeline_replacement", "2027-01-20", "2027-01-10")


if __name__ == "__main__":
    unittest.main()
