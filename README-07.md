# PlanTrace 07+ · English and Roman Urdu task tracking

[Start here](START_07.md) · [Executed notebook](notebooks/07_PlanTrace.ipynb) · [Colab inputs](notebooks/PlanTrace-07-Data.zip) · [Saved run](notebooks/PlanTrace-07-Run.zip)

PlanTrace reads a group chat and maintains a task board. It finds new assignments, tracks deadlines and owners, and asks the user to clarify ambiguous edits. The model lab compares five systems on the same examples and lets you replay both successes and mistakes.

Extract the entire folder. On Windows, double-click **Start PlanTrace 07.bat**. On macOS or Linux run `python3 serve.py` and visit http://127.0.0.1:8014/. The app uses Python 3.10 or newer and the standard library. Open **PlanTrace-07-Reader.html** to read the study without starting a server.

## Evidence

| Scripted test | 05 | 07 | 07+ | How to interpret it |
| --- | ---: | ---: | ---: | --- |
| Follow-up | 0/48 | 32/48 | 47/48 | Written after freezing 07+. Unfamiliar task names are difficult for 05. |
| Varied chats | 28/48 | 47/48 | 48/48 | The 07 failure informed 07+ |
| Spelling | 114/288 | 288/288 | 288/288 | Known regression cases |
| Earlier Roman Urdu | 141/144 | 141/144 | 144/144 | Familiar language checks |
| Earlier English | 130/144 | 132/144 | 144/144 | Matched to the Roman Urdu checks |

These are strict passes. Both the final board and the decision to ask for help must be correct. An edit on a message requiring review also fails. Manual interventions are excluded. The 48 follow-up conversations share 12 initial boards. The new model still confused an unrelated concert cancellation with a task on the same day. No independent human test has been completed.

The project contains all eight benchmark sets and the frozen model snapshots. Run `python -m unittest discover -s tests -v` for automated checks. The [walkthrough](START_07.md) explains training, evaluation and limitations. The original 05 results, offline replay and earlier demo are preserved for comparison.

## Notebooks

Each notebook includes saved outputs. To reproduce a stage, download its matching input ZIP, open the notebook in Colab, and supply the ZIP when prompted. Notebooks 01 and 02 share an archive. The notebooks describe their own dependencies.

| Stage | Notebook | Input data |
| --- | --- | --- |
| 01 | [Data preparation and exploration](notebooks/01_Data_Preprocessing_and_EDA.ipynb) | [Roman Urdu](notebooks/PlanTrace-Roman-Urdu.zip) |
| 02 | [Training and model comparison](notebooks/02_Machine_Learning_and_Model_Training.ipynb) | [Roman Urdu](notebooks/PlanTrace-Roman-Urdu.zip) |
| 03 | [End-to-end tracking](notebooks/03_End_to_End_PlanTrace.ipynb) · [Report](PlanTrace-Report.pdf) | [Extended data](notebooks/PlanTrace-Extended.zip) |
| 04 | [Model optimization](notebooks/04_PlanTrace_Model_Optimization.ipynb) | [Stage 04 data](notebooks/PlanTrace-04-Data.zip) |
| 05 | [Evaluation and independent review](notebooks/05_PlanTrace_Evaluation_and_Review.ipynb) | [Stage 05 data](notebooks/PlanTrace-05-Data.zip) |
| 06 | [Spelling and review](notebooks/06_PlanTrace.ipynb) | [Earlier lab](PlanTrace-06.html) |
| 07 | [Title learning and safer edits](notebooks/07_PlanTrace.ipynb) | [Stage 07 data](notebooks/PlanTrace-07-Data.zip) |

[Checksums](notebooks/SHA256SUMS.txt) identify the notebook files and input archives. Notebook 06 also has a copy at the top level for its original launcher. The **Presentation** folder preserves earlier slides and speaker notes. Use [the current walkthrough](START_07.md) for 07+.

## Credits

AIDC 3063 · Natural Language Processing semester project. Roman Urdu is the local language and English is the benchmark. The controlled PlanTrace conversations were AI-authored. [Data provenance and terms](docs/DATA_SOURCES.md) cover LORU-ED, MASSIVE, Dakshina and the external model resources. DM Sans is bundled under the [SIL Open Font License](live/OFL.txt).
