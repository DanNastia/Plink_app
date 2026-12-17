"""Regression for M54-QA-03: errors must not strand later trials."""

import io
import json
import unittest
from contextlib import redirect_stdout
from unittest.mock import patch

import stale_snapshot as stale


class StaleSnapshotTests(unittest.IsolatedAsyncioTestCase):
    async def test_exception_does_not_skip_other_trials(self):
        output = io.StringIO()
        with (
            patch.object(stale.pay, "trial", side_effect=RuntimeError("setup failed")) as payment,
            patch.object(stale.pair, "trial", side_effect=[
                {"status": "FAIL", "error": "expense failed"},
                {"status": "FAIL", "error": "category failed"},
            ]) as forms,
            redirect_stdout(output),
        ):
            self.assertFalse(await stale.run_trials(None))
        payment.assert_awaited_once()
        self.assertEqual(forms.await_count, 2)
        results = [json.loads(line) for line in output.getvalue().splitlines()]
        self.assertEqual([r["kind"] for r in results], ["payment", "expense", "category"])
        self.assertEqual([r["status"] for r in results], ["FAIL"] * 3)
        self.assertIn("setup failed", results[0]["error"])
        self.assertEqual(results[1]["error"], "expense failed")
        self.assertEqual(results[2]["error"], "category failed")
