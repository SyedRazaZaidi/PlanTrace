"""Run from the repository root with python -m unittest discover -s tests -v."""
import json
import unittest
import zipfile

from serve import ROOT, analyze, files


SCENARIOS = json.loads((ROOT / "PlanTrace-Scenarios.json").read_text(encoding="utf-8"))["scenarios"]


class PlanTraceTests(unittest.TestCase):
    def test_correction_preserves_unrelated_tasks(self):
        example = {
            "roster": ["Hina", "Ali", "Ayesha"],
            "messages": [
                {"speaker": "Hina", "text": "Ali slides Friday tak submit karega."},
                {"speaker": "Hina", "text": "Report bhi Friday ko due hai."},
                {"speaker": "Ali", "text": "Slides Friday nahi, Monday. Ayesha submit karegi."},
            ],
        }
        tasks = analyze(example)["tasks"]
        self.assertEqual(
            [(t["title"].lower(), t["owner"], t["deadline"]) for t in tasks],
            [("slides", "Ayesha", "MON"), ("report", None, "FRI")],
        )
        self.assertEqual(tasks[0]["evidence"]["owner"]["turn_id"], "m03")
        self.assertEqual(tasks[1]["evidence"]["deadline"]["turn_id"], "m02")

    def test_ambiguous_request_waits_for_clarification(self):
        example = next(chat for chat in SCENARIOS if chat["id"] == "weburdu")

        def prefix(length):
            return analyze({**example, "messages": example["messages"][:length]})

        before = prefix(3)
        self.assertEqual(before["events"][-1]["resolution"], "UNRESOLVED")
        self.assertEqual([t["deadline"] for t in before["tasks"]], ["FRI", "FRI"])
        after = prefix(5)
        self.assertEqual(
            {t["title"]: t["deadline"] for t in after["tasks"]},
            {"Home Page": "TUE", "Help Page": "FRI"},
        )

    def test_library_runs_on_all_six_versions_and_selectors(self):
        self.assertEqual(len(SCENARIOS), 60)
        self.assertEqual(len({c["id"] for c in SCENARIOS}), 60)
        self.assertEqual(sum(len(c["messages"]) for c in SCENARIOS), 617)
        for chat in SCENARIOS:
            for version in ("first", "updated", "latest", "seven", "plus", "eight"):
                for method in ("Recency", "Text", "State"):
                    with self.subTest(chat=chat["id"], version=version, method=method):
                        output = analyze({**chat, "version": version, "method": method})
                        self.assertIsInstance(output["events"], list)
                        ids = [task["task_id"] for task in output["tasks"]]
                        self.assertEqual(len(ids), len(set(ids)))

    def test_invalid_inputs_are_rejected(self):
        line = {"speaker": "Hina", "text": "Slides due Friday."}
        for body in (
            {"messages": []},
            {"messages": [line] * 46},
            {"messages": [{"text": " "}]},
            {"messages": [{"text": "a" * 601}]},
            {"messages": [line], "method": "unknown"},
        ):
            with self.assertRaises(ValueError):
                analyze(body)

    def test_app_resources(self):
        lookup = files(ROOT)
        for route in ("/", "/01", "/02", "/04", "/05", "/review", "/PlanTrace-Replay.html"):
            self.assertTrue(lookup[route].is_file(), route)
        self.assertNotIn("/.git/config", lookup)
        self.assertNotIn("/serve.py", lookup)
        self.assertEqual(len([k for k in lookup if k.endswith(".ipynb")]), 8)
        for data in ("Roman-Urdu", "Extended", "04-Data", "05-Data"):
            with zipfile.ZipFile(lookup[f"/PlanTrace-{data}.zip"]) as archive:
                self.assertIsNone(archive.testzip())


if __name__ == "__main__":
    unittest.main()
