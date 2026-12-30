# PlanTrace

**Track tasks, owners and deadlines in English and Roman Urdu conversations.**

[Run the classroom demo](START_HERE_PLANTRACE.md) · [Executed notebook](notebooks/10_PlanTrace.ipynb) · [Colab inputs](notebooks/PlanTrace-10-Data.zip) · [Saved run](notebooks/PlanTrace-10-Run.zip)

![PlanTrace overview with a deadline change, test coverage and model comparison](docs/overview.png)

## Explore the project

Start on **Overview**. Step through the animated message trace, select a model bar, then open a missed English or Roman Urdu case to inspect what happened. Scroll down to the notebook timeline to explore all ten stages. **Export** offers a printable report and the underlying predictions.

**Workspace** shows the source conversation, a task board, a graph and meeting minutes. **Insights** follows deadlines and workload. **AI Lab**, **Challenge** and **Research** let you try variations, predict outcomes and inspect the recorded evidence.

![PlanTrace showing a bilingual conversation, the pitch deck deadline change and three tasks](docs/workspace.png)

## One conversation, one board

Run **Start PlanTrace.bat** on Windows or `python3 plantrace.py` on macOS and Linux. Open [PlanTrace on your computer](http://127.0.0.1:8019/). Python 3.10+ is the only runtime dependency for the text app. Earlier launchers and reports are preserved for reproducibility.

Select **Present → Class demo** to replay the original project example. Use **Ask PlanTrace** to ask about the current board and open the messages behind an answer. **This board** runs in the browser using patterns and task evidence. For other topics, enable [General chat with a local language model](GENERAL_CHAT.md). The two modes keep separate histories. Use anonymized practice chats. Import and export details are in the [guide](START_HERE_PLANTRACE.md).

## What the evidence supports

The animated trace and task history follow the current chat. The other charts use saved experiments. Regenerate the chart data from the saved runs with `python3 visual_data.py`. The human review covers an earlier pilot of twelve chats.

| Collection | Earlier tracker | Frozen candidate | After reviewing errors |
| --- | ---: | ---: | ---: |
| New scripted conversations | 20 / 32 | 29 / 32 | 32 / 32 |
| Development checks | 335 / 360 | 360 / 360 | 360 / 360 |
| Earlier challenge | 48 / 48 | 48 / 48 | 48 / 48 |
| Earlier regression checks | 888 / 888 | 888 / 888 | 888 / 888 |

The frozen candidate passed 15/16 English and 14/16 Roman Urdu conversations. These are 16 matched, AI-authored scenarios. The last column checks fixes on familiar examples. No general accuracy guarantee follows from these results.

The operation classifier, title ranker and task linker retain their trained parameters. Notebook 10 evaluates language rules for spelling, word order, references, deadlines and repeated assignments. It compares the candidate with archived predictions for three baselines on the same 84 chats. It keeps the earlier [human pilot](README-08.md) separate. See [per-chat predictions](results/10/predictions.csv), [unseen wording errors](results/10/errors.json), [frozen inputs](data10/lock.json) and [data credits](docs/DATA_SOURCES.md).

Run `python3 study10.py` to regenerate results and `python3 -m unittest discover -s tests -v` to test the app. The input ZIP for Colab includes the exact Python sources and data. Earlier project snapshots and their import history are documented in [the prior study](README-09.md).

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
| 10 | [Bilingual robustness and transfer](notebooks/10_PlanTrace.ipynb) | [Stage 10 data](notebooks/PlanTrace-10-Data.zip) |

## Credits

AIDC 3063 · Natural Language Processing semester project. Roman Urdu is the local language and English is the benchmark. The controlled PlanTrace conversations were AI-authored. [Data provenance and terms](docs/DATA_SOURCES.md) cover LORU-ED, MASSIVE, Dakshina and the external model resources. DM Sans is bundled under the [SIL Open Font License](live/OFL.txt).
