# PlanTrace

**Who owns the slides now, and when are they due?** PlanTrace reads Roman Urdu and English group chats, tracks changes to a shared task board, and shows which message supports each decision.

[One-minute demo](START_HERE.md) · [Explore 60 chats](PlanTrace-Scenarios.json) · [Open Notebook 05 in Colab](https://colab.research.google.com/github/SyedRazaZaidi/PlanTrace/blob/main/notebooks/05_PlanTrace_Evaluation_and_Review.ipynb) · [Data sources](docs/DATA_SOURCES.md)

![The PlanTrace guided demo highlights the task, owner and deadline beside a conversation.](docs/plantrace.png)

## Try it

With Python 3.10 or newer and Git installed, run

~~~sh
git clone https://github.com/SyedRazaZaidi/PlanTrace.git
cd PlanTrace
python serve.py
~~~

Open [localhost on port 8014](http://127.0.0.1:8014/) and select **Play demo**. Use the arrow keys to step through the chat. Choose **New chat** to try your own fictional conversation. On macOS or Linux, use `python3` if needed. The app includes the model files and uses only the Python standard library.

**Without Python**, download and open [PlanTrace-Replay.html](https://raw.githubusercontent.com/SyedRazaZaidi/PlanTrace/main/PlanTrace-Replay.html) in a browser. The offline replay includes all 60 examples, 617 messages and 540 saved runs. Start the Python app to analyze new text.

## One correction, two tasks

| Message | What changes |
| --- | --- |
| Hina &nbsp;·&nbsp; Ali slides Friday tak submit karega. | Ali takes the slides. They are due Friday. |
| Hina &nbsp;·&nbsp; Report bhi Friday ko due hai. | The report is also due Friday. Its owner is still open. |
| Ali &nbsp;·&nbsp; Slides Friday nahi, Monday. Ayesha submit karegi. | Ayesha takes the slides, now due Monday. The report stays on Friday. |

In **Examples**, open **Website refresh** in Roman Urdu. At message 3, “Jumma wla kaam Mangal tak krdo” asks to move Friday’s task to Tuesday. Two pages are due Friday, so the tracker asks for clarification. Step forward to message 5 to see which deadline changes.

## How it works

1. **Read the message.** A classifier and language rules identify actions such as creating, assigning, rescheduling or canceling a task.
2. **Find the intended task.** A learned ranking model compares the message with the current board. The interface also offers text matching and a recency baseline.
3. **Update the board.** The tracker records supporting text for each field. It can flag an unclear instruction for review. A later message can clarify the target.

The [presentation guide](START_HERE.md) covers the language comparison, live editor, class quiz, error analysis and review exercise.

## Evaluation

An exact board requires every task ID, title, owner, deadline and status to match the reference in creation order. The study also checks whether the tracker flags ambiguous requests.

| Method | Exact final boards | Ambiguous requests flagged |
| --- | ---: | ---: |
| Title or latest | 15 / 36 | 0 / 12 |
| Text matching | 21 / 36 | 11 / 12 |
| PlanTrace 04 | 32 / 36 | 11 / 12 |
| **PlanTrace 05** | **34 / 36** | **11 / 12** |

The 36 probes cover 12 scenario families and were written with AI assistance. The two additional successes form one related pair, so the gain remains uncertain. The tracker can still miss indirect handoffs such as “The Tuesday job is mine starting today.” The earlier 84-chat challenge informed development. The demo library is for teaching. Neither provides independent evidence of performance on real chats.

## Notebooks

Each notebook includes saved outputs. To reproduce a stage, download its matching input ZIP, open the notebook in Colab, and supply the ZIP when prompted. Notebooks 01 and 02 share an archive. The notebooks describe their own dependencies.

| Stage | Notebook | Input data |
| --- | --- | --- |
| 01 | [Data preparation and exploration](notebooks/01_Data_Preprocessing_and_EDA.ipynb) | [Roman Urdu](notebooks/PlanTrace-Roman-Urdu.zip) |
| 02 | [Training and model comparison](notebooks/02_Machine_Learning_and_Model_Training.ipynb) | [Roman Urdu](notebooks/PlanTrace-Roman-Urdu.zip) |
| 03 | [End-to-end tracking](notebooks/03_End_to_End_PlanTrace.ipynb) · [Report](PlanTrace-Report.pdf) | [Extended data](notebooks/PlanTrace-Extended.zip) |
| 04 | [Model optimization](notebooks/04_PlanTrace_Model_Optimization.ipynb) | [Stage 04 data](notebooks/PlanTrace-04-Data.zip) |
| 05 | [Evaluation and independent review](notebooks/05_PlanTrace_Evaluation_and_Review.ipynb) | [Stage 05 data](notebooks/PlanTrace-05-Data.zip) |

Start with Notebook 05 for the current results. It reruns the trackers on CPU and scores stored Qwen predictions. The [blank review form](PlanTrace-Review.html) contains 160 decisions. Human review is pending.

## Working together

- See [recent commits](https://github.com/SyedRazaZaidi/PlanTrace/commits/main/) to follow progress. Create a branch for changes and open a pull request with a short example of what changed.
- Edit `project/` for the tracker and `live/` for the interface. The offline replay and notebook inputs are saved snapshots. Changing the app does not regenerate them.
- Run `python -m unittest discover -s tests -v` from the project root. The tests cover corrections, clarification, input validation, app resources and all 540 demo combinations. [Checksums](notebooks/SHA256SUMS.txt) identify the exact notebook files and inputs.
- Keep the server local. Use fictional examples and keep private chats, reviewer answers and credentials out of commits.

## Credits

AIDC 3063 · Natural Language Processing semester project. Roman Urdu is the local language and English is the benchmark. The controlled PlanTrace conversations were AI-authored. [Data provenance and terms](docs/DATA_SOURCES.md) cover LORU-ED, MASSIVE, Dakshina and the external model resources. DM Sans is bundled under the [SIL Open Font License](live/OFL.txt).
