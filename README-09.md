# PlanTrace · Roman Urdu and English task tracking

PlanTrace turns group chats into a task board. It tracks who agreed to do what, which deadlines changed and when to ask for clarification. Select a task to see the messages behind it.

[Classroom walkthrough](START_09.md) · [Open Notebook 09 in Colab](https://colab.research.google.com/github/SyedRazaZaidi/PlanTrace/blob/main/notebooks/09_PlanTrace.ipynb) · [Colab input ZIP](notebooks/PlanTrace-09-Data.zip) · [Saved run](notebooks/PlanTrace-09-Run.zip)

![PlanTrace Studio 09 showing a bilingual conversation and the pitch deck deadline moving from Friday to Monday](docs/studio09.png)

## Run Studio 09

1. [Download the project](https://github.com/SyedRazaZaidi/PlanTrace/archive/refs/heads/main.zip) and extract it. The text tracker uses Python 3.10 or newer and runs offline with the standard library.
2. On Windows, double-click **Start PlanTrace 09.bat**. On macOS or Linux, run `python3 start09.py` in the extracted folder.
3. Open [the local studio](http://127.0.0.1:8019/) and keep the terminal open. Select **Replay** to follow the deadline change. In **Examples**, try **Two Friday deadlines** and answer `dono` to see how a short reply resolves an ambiguous request.

## What changed in 09

Studio 09 keeps the trained 08 models fixed and adds rules for short assignments, spelling variants, dates and follow-up answers. In **Experiments** you can compare the two versions on the same conversation. **Graph** traces a decision back to its source. **Minutes** collects the decisions for export.

| Scripted diagnostic | Studio 09 passes |
| --- | ---: |
| Spelling variants | 120 / 144 |
| Changes to a message | 71 / 72 |
| Follow-up dialogue | 144 / 144 |
| **Total** | **335 / 360** |

These examples target the new rules. They measure performance on constructed cases and cannot estimate accuracy in everyday chats. Spelling accounts for 24 of the 25 failures. See [test cases](results/09/cases.json), [errors](results/09/failures.json) and [comparison with individual rules disabled](results/09/metrics.json).

In a separate [Studio 08 pilot](README-08.md), the two sets of judgments agreed on the action and target for 8 of 12 chats. Both earlier trackers matched 7 of those 8 shared decisions. The public project includes aggregate counts and omits personal submissions.

## Project history

The [first Git commit](https://github.com/SyedRazaZaidi/PlanTrace/commit/2323ad39d373feef5651b1a5307bbe0c3864ca6d) contains stages 01–05. The [commit history](https://github.com/SyedRazaZaidi/PlanTrace/commits/main/) also includes saved snapshots from stages 06–09, with separate imports for the 12-chat pilot and its results. Dates on those imports record when the snapshots entered Git. The notebooks contain the saved experiment outputs.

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
| 08 | [External validation and human review](notebooks/08_PlanTrace.ipynb) | [Stage 08 data](notebooks/PlanTrace-08-Data.zip) |
| 09 | [Dialogue, spelling and controlled comparisons](notebooks/09_PlanTrace.ipynb) | [Stage 09 data](notebooks/PlanTrace-09-Data.zip) |

Run `python check09.py` for Studio 09 and `python -m unittest discover -s tests -v` for the standard-library tests. Run `python study08.py` in an environment with scikit-learn to regenerate the numerical study. Read [the first-run instructions](START_HERE.md) for the human study workflow and demo script.

## Credits

AIDC 3063 · Natural Language Processing semester project. Roman Urdu is the local language and English is the benchmark. The controlled PlanTrace conversations were AI-authored. [Data provenance and terms](docs/DATA_SOURCES.md) cover LORU-ED, MASSIVE, Dakshina and the external model resources. DM Sans is bundled under the [SIL Open Font License](live/OFL.txt).
