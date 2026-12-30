# PlanTrace 09 · Intelligence Studio

[Start here](START_09.md) · [Executed notebook](notebooks/09_PlanTrace.ipynb) · [Read offline](PlanTrace-09-Reader.html)

# PlanTrace 08 · Bilingual task tracking

[Start the demo](START_HERE.md) · [One-page PDF](results/08/PlanTrace-08-Review.pdf) · [Notebook 08](notebooks/08_PlanTrace.ipynb) · [Colab inputs](notebooks/PlanTrace-08-Data.zip) · [Saved experiment](notebooks/PlanTrace-08-Run.zip) · [Review form](Review-08-12.html)

PlanTrace turns a Roman Urdu and English group chat into a live task board. Studio 08 shows what happens when a news update and a task share a date. Explore mistakes, compare tracker decisions and judge a six-message practice round. Select **Review results** to explore the [12-chat pilot](results/08/review-summary.csv) in English and Roman Urdu. The automated challenge still scores all 48 examples.

On Windows, extract the ZIP and launch **Start PlanTrace 08.bat**. On other systems run `python3 serve.py` and visit http://127.0.0.1:8014/. The live app requires Python 3.10 or newer. Open [the saved study](PlanTrace-08-Reader.html) to read it offline.

## Evidence and limits

| Evaluation | Outcome | Scope |
| --- | ---: | --- |
| LORU-ED | 1,476 / 1,526 | Original Roman Urdu event labels |
| MASSIVE English | 594 / 634 | Three action types |
| MASSIVE automatically romanized Urdu | 386 / 414 | Three action types on covered vocabulary |
| Background probes | 9 edits in 1,419 messages | Two scripted boards, proxy labels only |
| Earlier regression chats | 887 → 888 of 888 | Includes the concert error used for development |
| New authored challenge | 43 → 48 of 48 | 12 starting boards, 24 chats per language |
| Reviewer agreement | 8 / 12 (66.7%) | Same action and target, Cohen’s κ = 0.616 |
| Match with shared decisions | 7 / 8 (87.5%) for each tracker | 07+ and 08 both matched 4 of 4 in English and 3 of 4 in Roman Urdu |

**How to read the pilot.** The two submissions contain 24 judgments on 12 scripted chats. Four disputed chats had no shared reference and were left out of the tracker comparison. The shared Friday deadline prompted both trackers to ask for clarification while both submissions chose to cancel the room map. The pilot is too small to establish a difference between versions. Section 06 of Notebook 08 reproduces the figures from [anonymized counts](data08/review_counts.json). The two files cannot establish whether the responses were completed independently.

Never pool these different measures into one score. The external classifications do not measure final task board accuracy. [Study notes and source credits](docs/08/SOURCES.md) cover filtering, licensing and limitations. [Notebook 07](README-07.md) records the earlier milestone.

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

Run `python -m unittest discover -s tests -v` for the standard-library tests. Run `python study08.py` in an environment with scikit-learn to regenerate the numerical study. Read [the first-run instructions](START_HERE.md) for the human study workflow and demo script.

## Credits

AIDC 3063 · Natural Language Processing semester project. Roman Urdu is the local language and English is the benchmark. The controlled PlanTrace conversations were AI-authored. [Data provenance and terms](docs/DATA_SOURCES.md) cover LORU-ED, MASSIVE, Dakshina and the external model resources. DM Sans is bundled under the [SIL Open Font License](live/OFL.txt).
