"""Optional general-purpose chat on a user-selected local GGUF model.

No task board, tools, URLs, files or server-side conversation store are provided
to the model. Each request includes a bounded history from the General chat tab.
"""
import json
from pathlib import Path
from threading import Lock

SYSTEM = (
    "You are PlanTrace's general assistant. Answer the question directly in clear, "
    "concise language. Use the language of the question. When uncertain, say so. "
    "You have no access to current news, the internet, files or task boards. "
    "For questions about the user's tasks, suggest the This board tab."
)


def validate(payload):
    messages = payload.get("messages") if isinstance(payload, dict) else None
    if not isinstance(messages, list) or len(messages) not in (1, 3, 5, 7):
        raise ValueError
    clean = []
    for i, message in enumerate(messages):
        role = "assistant" if i % 2 else "user"
        if not isinstance(message, dict) or message.get("role") != role:
            raise ValueError
        text = message.get("content")
        if not isinstance(text, str) or not 0 < len(text.strip()) <= (1800 if i % 2 else 1200):
            raise ValueError
        if "<|" in text or "\x00" in text:
            raise ValueError
        text.encode("utf-8")
        clean.append({"role": role, "content": text.strip()})
    return clean


class GeneralChat:
    def __init__(self, path):
        from llama_cpp import Llama

        self.lock = Lock()
        self.model = Llama(model_path=str(Path(path).resolve()), n_ctx=4096,
                           n_threads=4, n_batch=384, verbose=False)
        self.name = self.model.metadata.get("general.name", "Local model")[:80]

    def reply(self, history):
        system = {"role": "system", "content": SYSTEM}
        # Leave space for template delimiters and the generated answer.
        def tokens(item):
            return len(self.model.tokenize(item["content"].encode("utf-8"))) + 18

        budget = self.model.n_ctx() - tokens(system) - 400
        while len(history) > 1 and sum(map(tokens, history)) > budget:
            history = history[2:]
        if tokens(history[-1]) > budget:
            raise ValueError
        for event in self.model.create_chat_completion(
            messages=[system] + history, max_tokens=320, temperature=0.35,
            repeat_penalty=1.1, stream=True,
        ):
            choice = event["choices"][0]
            text = choice["delta"].get("content")
            if text:
                yield {"text": text}
            if choice.get("finish_reason") == "length":
                yield {"truncated": True}


def respond(handler):
    chat = getattr(handler.server, "general", None)

    def reject(status, message):
        handler.send_bytes(json.dumps({"error": message}).encode(), "application/json", code=status)

    if not chat:
        return reject(503, "General chat needs a local model. This board is still available.")
    try:
        size = int(handler.headers.get("Content-Length", "0"))
        if handler.headers.get_content_type() != "application/json" or not 0 < size <= 48000:
            raise ValueError
        history = validate(json.loads(handler.rfile.read(size)))
    except (ValueError, RecursionError):
        return reject(400, "Use a shorter, plain-text question.")
    if not chat.lock.acquire(blocking=False):
        return reject(429, "The model is answering another question. Try again shortly.")

    def send(item):
        handler.wfile.write((json.dumps(item) + "\n").encode())
        handler.wfile.flush()

    try:
        handler.close_connection = True
        handler.send_response(200)
        handler.send_header("Content-Type", "application/x-ndjson")
        handler.send_header("Cache-Control", "no-store, private")
        handler.send_header("X-Content-Type-Options", "nosniff")
        handler.send_header("X-Accel-Buffering", "no")
        handler.end_headers()
        try:
            for event in chat.reply(history):
                send(event)
            send({"done": True})
        except (RuntimeError, ValueError, IndexError, KeyError):
            send({"error": "Could not generate a reply. Try a shorter question."})
    except (ConnectionError, TimeoutError):
        pass  # The user stopped generation or closed this tab.
    finally:
        chat.lock.release()
