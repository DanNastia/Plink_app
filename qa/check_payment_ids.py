"""Check M-50.1 JSONL collected with PLINK_TRACE_IO=1, including all successful writes."""

import json
import sys


def check_payment(result):
    writes = []
    for tab in result["settled"]:
        for event in tab["trace"]:
            if event["event"] == "setItem":
                state = json.loads(event["raw"])
                expenses = [t for t in state["transactions"] if t["type"] == "expense"]
                assert len(expenses) == 1
                expense_id = expenses[0]["id"]
                assert state["obligations"][0]["paidTransactionId"] == expense_id
                writes.append(expense_id)
    assert len(writes) == 1, writes
    for stage in ("observed", "settled", "reload"):
        assert len(result[stage]) == 2
        for tab in result[stage]:
            state = json.loads(tab["raw"])
            assert [t["id"] for t in state["transactions"] if t["type"] == "expense"] == writes
            assert state["obligations"][0]["paidTransactionId"] == writes[0]
            assert tab["balance"] == "900 ₽"
    assert result["status"] == "PASS", result.get("error")


if __name__ == "__main__":
    with open(sys.argv[1]) as source:
        results = [json.loads(line) for line in source]
    assert len(results) >= 24
    for result in results:
        check_payment(result)
        print(result["run"], "PASS")
