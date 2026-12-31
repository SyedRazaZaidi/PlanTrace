# Optional general chat

Choose **Ask PlanTrace → General chat** to ask a free-form question. Try “What is overfitting?” followed by “Give me a simple example.” Choose **This board** for owners, deadlines and message references. Both modes work in the configured preview. The core app and board assistant run with standard Python in the download.

## Enable General chat on your own machine

1. Use Python 3.10 or newer. Open a terminal in the folder containing `plantrace.py`. Create a virtual environment if desired and install [llama-cpp-python](https://github.com/abetlen/llama-cpp-python#installation). The tested runtime is 0.3.35. Installation from source needs a C++ compiler and CMake.
2. Download [Qwen2.5 1.5B Instruct Q4_K_M](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/91cad51170dc346986eccefdc2dd33a9da36ead9/qwen2.5-1.5b-instruct-q4_k_m.gguf) from [the official model repository](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF) and place the file next to `plantrace.py`. This separate download is approximately 1.12 GB. Its SHA-256 digest is `6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e`. Check the publisher's license and only load trusted weights.
3. Close any previously running PlanTrace server and start this one. Use `python3` in place of `python` if required by your platform.

```sh
python -m pip install llama-cpp-python==0.3.35
python plantrace.py --model qwen2.5-1.5b-instruct-q4_k_m.gguf
```

The server loads the model into memory. Open [PlanTrace](http://127.0.0.1:8019/) after the terminal says it is ready. If the model is unavailable, the app still supports questions about the current board. Run `python plantrace.py` to start without a language model.

## What the assistant can see

- **This board** matches English and Roman Urdu questions against the displayed task evidence in the browser. Explicit edit requests use the server to prepare a proposed board. Only confirmation applies the change. Open the message buttons to check an answer.
- **General chat** uses the app server’s language model. The browser submits the new question and up to three prior general exchanges, subject to the model context limit. It sends no task board or imported conversation automatically. Each mode has its own clear button. Reloading discards both histories.
- The model cannot browse the web, open files, or update tasks. It may make factual errors. Check important answers and avoid sensitive information. General conversations are separate from the optional SQLite board snapshots. CPU inference can take time and handles one answer at a time. Select **Stop** to interrupt generation.

The dashboard reports the tracking studies. Its earlier Qwen 0.5B comparison uses a different model and evaluation task. Those scores do not measure the quality of answers from General chat.
