# PlanTrace

**A bilingual task tracker for English and Roman Urdu group chats**

## Open the app

Extract the entire ZIP. Install Python 3.10 or newer if it is missing. On Windows, double-click **Start PlanTrace.bat** in the main folder. Keep the terminal open. On macOS or Linux, open a terminal in the folder containing plantrace.py and run `python3 plantrace.py`. Visit http://127.0.0.1:8019/ if the browser does not open automatically. The local text app works offline with the Python standard library.

In the download, **source** contains the repository files, including all thirteen notebooks, their input archives, test suites and earlier studies. Only the main launcher is needed. Open **Presentation/Final.html** in the source folder for the offline slide deck. The submission ZIP also puts the final report, PowerPoint, offline slides and viva guide in the top folder. Use the arrow keys to move between slides. Press N for notes and F for full screen.

## Before presenting

Use the **Faculty showcase** example first. Open **Saved** to keep a snapshot. Try **Ask PlanTrace → This board** and type “Move the slides to Wednesday.” Review, discard and repeat. Confirm the edit on the second try. The core demonstration works offline. Speech input requires a supported browser and may need an online service. General chat requires separate model installation. The original ten notebooks remain available alongside the three final experiments.

## Start with the visual overview

Choose a message with the arrows in the top graphic, then select its result to see the evidence. Try a model bar or an orange cell in **Bilingual transfer**. Switch from **Frozen** to **After fixes** to explain how debugging changed the result. **Export** offers a printable summary. Select **Open workspace** to try your own chat.

**Ask PlanTrace** has two modes. **This board** cites messages. **General chat** accepts other questions and follow-ups using an optional language model on the app server. Its answers can be wrong. The download includes setup instructions in **GENERAL_CHAT.md** inside the source folder. The model weights are a separate download.

## A three-minute classroom demonstration

1. Open **Present → Class demo**. Two tasks share a Friday deadline. The correction moves only the slides to Monday and gives them to Ayesha. Drag the replay slider back to see the earlier state. Finish the replay and select **See reasoning** to inspect both operations and their evidence.
2. Select **Ask PlanTrace → This board**. Type “Who owns the slides?” and then “When is it due?” Select a message reference to see the source. Use **Return** and **Exit** to restore the previous workspace.
3. Choose **Workspace → Examples → Two Friday deadlines**. Read “Jumma wala kaam hata do.” Both tasks fit. Type **room map** to cancel just that task, **dono** for both or **rehne do** to keep both. Open Graph to trace a task. Open Minutes for responsibilities, changes and deadlines.
4. Try **Insights**. Choose the meeting date, select a calendar cell, and inspect a person's workload. Task counts do not measure time or effort.
5. Try **AI Lab → Model comparison**. The same chat goes through the earlier baseline and current app. In **Challenge → Teacher’s chat**, invite a new example and a prediction. A classroom vote stays separate from the research.
6. In **Research**, explain why the frozen 29/32 result is the fresh scripted test and the 32/32 result checks repairs on known cases. Earlier reviewer counts concern a different study.

## Useful examples

- **Double booking** shows repeat detection and asks how to handle conflicting assignments.
- **Free word order** shows “Kal tak exhibition guide share karna, Hira.” The last message changes the deadline to the day after tomorrow.
- **Design sprint** includes completed and cancelled tasks.
- **Import chat** accepts a WhatsApp text export or a plain speaker-labelled text file. Try the built-in sample. Check participants and revise the selection before running it. The app accepts at most 45 turns, 600 characters per turn and 40 people. Change the starting message to select a different window. Add missing participants under the conversation menu.

## Boundaries

The board assistant previews edit requests before confirmation. For questions, it searches the displayed plan and cites messages. It uses a small set of English and Roman Urdu question patterns and does not search the internet. Use full task titles and the listed participant names. The cue highlights and evidence labels are explanations, not calibrated probabilities. Review a date before importing a calendar file. For commitments, kal means tomorrow, parson means the day after tomorrow and “next Thursday” is Thursday in the following Monday–Sunday week. The meeting date applies to all turns, including imported chats.

Use fictional or anonymized examples with permission. The browser parses imports and sends the confirmed selection to the running Python server. The cloud preview processes that text in the workspace. Use the downloaded app locally for sensitive data. Optional speech recognition may use a browser provider. Saved snapshots use a private SQLite file in the source directory. The browser holds the key. Anyone with access to the database file can read it. Do not share private data or that file. Export work before replacing a conversation or reloading the page.

## Reproduce the final experiments

Use a fresh Google Colab CPU session for each of **11_PlanTrace.ipynb**, **12_PlanTrace.ipynb** and **13_PlanTrace.ipynb**. Run all cells and upload **PlanTrace-Final-Data.zip** when prompted. You can use the same ZIP for each notebook. The executed notebooks include results even if you have no internet. All four files are in the source/notebooks folder. PlanTrace-Final-Run.zip contains the final CSV and JSON outputs.

## Reproduce the earlier transfer study

Use the notebook and matching input ZIP from **Project files** or the **notebooks** folder. In a new Google Colab CPU session upload **10_PlanTrace.ipynb**, run all cells and provide **PlanTrace-10-Data.zip** when requested. The saved run contains predictions, errors, metrics and a blank sheet for future review. Python users can run `python3 study10.py` from the source directory and `python3 -m unittest discover -s tests -v` for the automated checks.

The same authorship process produced the scripted cases and the system. For an independent test, freeze the app, collect fresh fictional conversations from other writers and have reviewers label them before seeing model outputs. No independent review of the new app is claimed.
