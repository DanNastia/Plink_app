"""Run from the repository root with python -m unittest discover -s qa."""

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from check_payment_ids import check_payment

QA = Path(__file__).resolve().parent
EVIDENCE = QA.parent / "docs/fin01-concurrency/published/payment.jsonl"


class PaymentEvidenceTests(unittest.TestCase):
    def setUp(self):
        # Use the original, versioned evidence as a read-only compatibility fixture.
        self.lines = EVIDENCE.read_text(encoding="utf-8").splitlines()
        self.result = json.loads(self.lines[0])

    def run_checker(self, lines):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "payment.jsonl"
            path.write_text("\n".join(lines), encoding="utf-8")
            return subprocess.run(
                [sys.executable, QA / "check_payment_ids.py", path],
                capture_output=True, text=True, encoding="utf-8"
            )

    def test_complete(self):
        process = self.run_checker(self.lines)
        self.assertEqual(process.returncode, 0, process.stderr)
        self.assertEqual(process.stdout.count("PASS"), 24)

    def test_empty_short_and_duplicate(self):
        for lines in ([], self.lines[:23], self.lines + self.lines[:1]):
            with self.subTest(count=len(lines)):
                self.assertNotEqual(self.run_checker(lines).returncode, 0)

    def test_incomplete_failure_preserves_cause(self):
        failure = {"run": 25, "status": "FAIL", "error": "Locator.click: Timeout"}
        process = self.run_checker(self.lines + [json.dumps(failure)])
        self.assertNotEqual(process.returncode, 0)
        for text in ("run 25", "Locator.click: Timeout", "settled", "reload"):
            self.assertIn(text, process.stderr)
        self.assertNotIn("Traceback", process.stderr)

    def test_malformed_lines_do_not_hide_other_results(self):
        process = self.run_checker(["{", "null", ""] + self.lines)
        self.assertNotEqual(process.returncode, 0)
        for number in (1, 2, 3):
            self.assertIn(f"line {number},", process.stderr)
        self.assertIn("24 PASS", process.stdout)

    def test_complete_but_failed(self):
        self.result.update(run=25, status="FAIL", error="failed wait")
        process = self.run_checker(self.lines + [json.dumps(self.result)])
        self.assertNotEqual(process.returncode, 0)
        self.assertIn("failed wait", process.stderr)

    def test_missing_stage_or_status(self):
        for key in ("settled", "status", "initial", "observed", "reload"):
            with self.subTest(key=key), self.assertRaisesRegex(ValueError, key):
                check_payment({k: v for k, v in self.result.items() if k != key})

    def test_duplicate_write(self):
        for tab in self.result["settled"]:
            tab["trace"] += [event for event in tab["trace"] if event["event"] == "setItem"]
        with self.assertRaisesRegex(ValueError, "one write"):
            check_payment(self.result)

    def test_replaced_id_after_reload(self):
        tab = self.result["reload"][1]
        data = json.loads(tab["raw"])
        data["transactions"][1]["id"] = data["obligations"][0]["paidTransactionId"] = "new"
        tab["raw"] = json.dumps(data)
        with self.assertRaisesRegex(ValueError, "reload"):
            check_payment(self.result)

    def test_bad_balance_and_missing_trace(self):
        self.result["observed"][0]["balance"] = "800 ₽"
        with self.assertRaisesRegex(ValueError, "balance|paid state"):
            check_payment(self.result)
        del self.result["settled"][0]["trace"]
        with self.assertRaisesRegex(ValueError, "incomplete"):
            check_payment(self.result)

    def test_invalid_snapshot_and_width(self):
        for width in (None, False, -1):
            with self.subTest(width=width), self.assertRaisesRegex(ValueError, "width"):
                check_payment({**self.result, "width": width})
        self.result["reload"][0]["plan"] = ["Оплачено"]
        with self.assertRaisesRegex(ValueError, "invalid snapshot"):
            check_payment(self.result)

    def test_missing_storage_event(self):
        for tab in self.result["settled"]:
            tab["trace"] = [event for event in tab["trace"] if event["event"] != "storage"]
        with self.assertRaisesRegex(ValueError, "storage event"):
            check_payment(self.result)

    def test_non_json_constant(self):
        process = self.run_checker(self.lines + ['{"run": 25, "status": NaN}'])
        self.assertNotEqual(process.returncode, 0)
        self.assertIn("invalid JSON constant", process.stderr)
