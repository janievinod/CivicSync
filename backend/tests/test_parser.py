import unittest
from pathlib import Path

from app.document_ai.parser import read_work_order

SAMPLES = Path(__file__).parent.parent / "samples"


def read(name):
    return read_work_order(name, (SAMPLES / name).read_bytes())


class ParserTests(unittest.TestCase):
    def test_pdf(self):
        self.assertEqual(read("road_order.pdf")["end_date"], "2027-01-30")

    def test_missing_date_stays_blank(self):
        self.assertEqual(read("water_order.csv")["end_date"], "")

    def test_unclear_date_stays_blank(self):
        result = read_work_order("a.csv", b"Department,Start Date\nwater,next week")
        self.assertEqual(result["start_date"], "")

    def test_unsupported_and_broken_files(self):
        for name in ("a.txt", "a.pdf", "a.xlsx", "a.csv"):
            with self.subTest(name), self.assertRaises(ValueError):
                read_work_order(name, b"bad")


if __name__ == "__main__":
    unittest.main()
