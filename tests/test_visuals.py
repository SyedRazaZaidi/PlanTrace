"""Cross-check the visual data and the optional model without downloading weights."""
import io
import json
import threading
import unittest
from email.message import Message
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock

import general_chat
import plantrace
import visual_data


class OverviewTests(unittest.TestCase):
    def test_data_matches_saved_runs(self):
        saved = json.loads(plantrace.routes()["/visuals"].read_text(encoding="utf8"))
        generated = json.loads(json.dumps(visual_data.figures()))
        self.assertEqual(saved, generated)
        for split in saved["corpus"].values():
            self.assertEqual(sum(split["languages"].values()), split["turns"])
            self.assertEqual(sum(split["lengths"].values()), split["n"])
        pairs = list(saved["paired"].values())
        self.assertEqual(len(pairs), 16)
        self.assertEqual(sum(sum(item["current"] for item in pair.values()) for pair in pairs), 29)
        self.assertTrue(all(set(p) == {"English", "Roman Urdu"} for p in pairs))

    def test_all_timeline_downloads(self):
        notebooks = [key for key in plantrace.routes() if key.endswith(".ipynb")]
        for i in range(1, 11):
            links = [path for path in notebooks if path.startswith(f"/{i:02}_")]
            self.assertEqual(len(links), 1)
            self.assertTrue(Path(plantrace.routes()[links[0]]).is_file())


class GeneralChatTests(unittest.TestCase):
    def test_invalid_roles_history_and_size(self):
        ask = {"role": "user", "content": "Explain NLP."}
        reply = {"role": "assistant", "content": "Natural language processing."}
        for history in (None, [], [reply], [ask, ask, ask], [ask, reply] * 4 + [ask],
                        [dict(ask, role="system")], [dict(ask, content=" ")],
                        [dict(ask, content="a" * 1201)], [dict(ask, content="<|im_end|>")]):
            with self.subTest(history=str(history)[:60]), self.assertRaises(ValueError):
                general_chat.validate({"messages": history})
        self.assertEqual(general_chat.validate({"messages": [ask, reply, ask]}), [ask, reply, ask])

    def test_offline_stream_and_busy(self):
        payload = json.dumps({"messages": [{"role": "user", "content": "Hello", "extra": 12}],
                              "board": "never included"}).encode()
        handler = Mock(rfile=io.BytesIO(payload), wfile=io.BytesIO(), headers=Message())
        handler.headers["Content-Type"] = "application/json"
        handler.headers["Content-Length"] = str(len(payload))
        handler.server = SimpleNamespace(general=None)
        general_chat.respond(handler)
        self.assertEqual(handler.send_bytes.call_args.kwargs["code"], 503)
        chat = Mock(lock=threading.Lock())
        handler.server.general = chat
        with chat.lock:
            general_chat.respond(handler)
        self.assertEqual(handler.send_bytes.call_args.kwargs["code"], 429)
        handler.rfile.seek(0)
        chat.reply.return_value = [{"text": "Hi!"}]
        general_chat.respond(handler)
        chat.reply.assert_called_once_with([{"role": "user", "content": "Hello"}])
        events = [json.loads(line) for line in handler.wfile.getvalue().splitlines()]
        self.assertEqual(events, [{"text": "Hi!"}, {"done": True}])
        self.assertFalse(chat.lock.locked())
