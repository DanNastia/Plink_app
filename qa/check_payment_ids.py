"""Validate the full payment diagnostic, including the first successful write."""

import json
import sys

STAGES = ("initial", "observed", "settled", "reload")
REQUIRED = {"run", "width", "status", "queued", "submit", "waits", "original_reads",
            "page_errors", *STAGES}
MESSAGES = {"Платёж оплачен.", "Этот платёж уже обработан."}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def invalid_constant(value):
    raise ValueError(f"invalid JSON constant: {value}")


def check_payment(result):
    require(isinstance(result, dict), "expected a JSON object")
    missing = sorted(REQUIRED - result.keys())
    if missing or result.get("status") != "PASS" or result.get("error"):
        raise ValueError(f"run {result.get('run', '?')}: status={result.get('status')}, "
                         f"error={result.get('error')}, missing={missing}")
    require(type(result["run"]) is int and result["run"] > 0, "invalid run")
    require(type(result["width"]) is int and result["width"] > 0, "invalid viewport width")
    require(result["queued"] is True and not result.get("queue_error"), "lock queue")
    require(result["submit"] == ["click returned"] * 2, "submissions")
    require(result["page_errors"] == [[], []], "page errors")
    require(result["waits"] == ["PASS"] * 2, "payment waits")
    require(isinstance(result["original_reads"], list) and len(result["original_reads"]) == 2
            and set(result["original_reads"]) == MESSAGES,
            "payment feedback")

    for stage in STAGES:
        tabs = result[stage]
        require(isinstance(tabs, list) and len(tabs) == 2, f"{stage}: expected two tabs")
        for tab in tabs:
            require(isinstance(tab, dict), f"{stage}: invalid tab")
            missing = {"raw", "balance", "plan", "notice", "trace"} - tab.keys()
            require(not missing, f"{stage}: incomplete snapshot, missing={sorted(missing)}")
            require(all(isinstance(tab[key], str) for key in ("raw", "balance", "plan", "notice")),
                    f"{stage}: invalid snapshot")
            require(isinstance(tab["trace"], list) and all(
                isinstance(event, dict) and isinstance(event.get("event"), str)
                for event in tab["trace"]
            ), f"{stage}: invalid trace")

    initial = result["initial"][0]["raw"]
    for tab in result["initial"]:
        require(tab["raw"] == initial and tab["balance"] == "1 000 ₽" and tab["notice"] == "",
                "initial state")
    budget = json.loads(initial, parse_constant=invalid_constant)
    income, = budget["transactions"]
    plan, = budget["obligations"]
    require(isinstance(income["id"], str) and income["id"], "income ID")
    require(income["type"] == "income" and income["amountKop"] == 100000, "initial income")
    require(plan["amountKop"] == 10000 and plan["paidTransactionId"] is None, "initial plan")

    writes = []
    changes = []
    for tab in result["settled"]:
        trace = tab["trace"]
        require(sum(event["event"] == "click" for event in trace) == 1, "click count")
        require(any(event["event"] == "getItem" for event in trace), "missing read trace")
        changes.extend((event["oldValue"], event["newValue"]) for event in trace
                       if event["event"] == "storage")
        writes.extend(event["raw"] for event in trace if event["event"] == "setItem")
    require(len(writes) == 1, f"expected one write, got {len(writes)}")
    require(changes == [(initial, writes[0])], "storage event differs from payment write")
    final = json.loads(writes[0], parse_constant=invalid_constant)
    original, expense = final["transactions"]
    require(original == income, "income changed")
    expense_id = expense["id"]
    require(isinstance(expense_id, str) and expense_id and income["id"] != expense_id, "expense ID")
    require(expense["type"] == "expense" and expense["amountKop"] == 10000, "expense")
    require(final["obligations"] == [{**plan, "paidTransactionId": expense_id}], "paidTransactionId")
    for stage in STAGES[1:]:
        for tab in result[stage]:
            require(tab["raw"] == writes[0], f"{stage}: state differs from first write")
            require(tab["balance"] == "900 ₽" and "Оплачено" in tab["plan"], f"{stage}: paid state")
    require({tab["notice"] for tab in result["settled"]} == MESSAGES, "settled feedback")
    require(all(tab["notice"] == "" for tab in result["reload"]), "feedback after reload")


def validate(source):
    seen = set()
    failed = False
    for line_no, line in enumerate(source, 1):
        run = "?"
        try:
            result = json.loads(line, parse_constant=invalid_constant)
            if isinstance(result, dict):
                run = result.get("run", "?")
            check_payment(result)
            require(run not in seen, "duplicate run")
            seen.add(run)
            print(run, "PASS")
        except (ValueError, KeyError, TypeError, IndexError) as error:
            failed = True
            print(f"line {line_no}, run {run}: FAIL: {error}", file=sys.stderr)
    if len(seen) < 24:
        print(f"expected at least 24 successful runs, got {len(seen)}", file=sys.stderr)
        failed = True
    return not failed


if __name__ == "__main__":
    try:
        with open(sys.argv[1], encoding="utf-8") as source:
            sys.exit(0 if validate(source) else 1)
    except (OSError, UnicodeError) as error:
        sys.exit(str(error))
