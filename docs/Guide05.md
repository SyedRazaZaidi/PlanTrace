# PlanTrace 05
### Roman Urdu–English task tracking  ·  AIDC 3063 Natural Language Processing

Clone the repository or extract the downloaded ZIP. Open **PlanTrace-Replay.html** in Chrome, Edge, Safari or Firefox for a presentation without Wi-Fi. The browser replays 540 saved runs across 60 examples, three tracker versions and three task selection methods. The charts use archived evaluation outputs. The form and Notebook 05 files are embedded in the replay.

### Present the project in one minute

1. Open **Guided demo**. Select **Present** for a cleaner screen. Choose **Play demo**, or use the left and right arrow keys to go at your own pace.
2. Say “PlanTrace reads a group chat and keeps a task list. Green shows the task, purple shows who is responsible, and amber shows the deadline.”
3. In message 2, pause and point out that both the slides and the report are due Friday. The report still needs a volunteer.
4. Continue to message 3. Say “Ayesha now has the slides until Monday. The report stays on Friday because the correction named the slides.” The crossed-out text shows the previous values.
5. For a follow-up question, select **How it works** and **Try that example**. Both pages are due Friday. Advance to message 5 to resolve the ambiguity. Press Esc to leave presentation mode.

The four guided examples use PlanTrace 05 with current-board selection. Explanations and English glosses are written for teaching. The task lists come from model decisions. The online app runs the predictor and the offline page replays the same saved outputs. **Open in chat lab** shows the current step with more controls, including source messages, editing and tracker comparisons.

### Pick a scenario for class

Open **Examples** from the navigation bar or use **Library** above the conversation. The 60 examples contain 617 messages. They include 17 Roman Urdu chats, 22 English chats and 21 mixed chats. Search names or phrases, choose a setting, or filter by length and action. Star an example to keep it under Saved in this browser. Surprise me draws from the current selection.

- **University innovation expo** has 42 messages and eight tasks. Use Key moments → Review to reach M16. Two tasks are due on Friday. Ask the class which task the organizer meant, then advance to M17. Next try M38 to see two cancellations in a single message.
- **Website refresh** has two aligned versions. Use Key moments to select M03, then Compare languages. “Jumma wla kaam Mangal tak krdo” could describe either page. M05 resolves the target. Eight pairs support this side-by-side view.
- **Hackathon control room** includes a request to transfer Eman’s task at M17. Look at the board first. She has two active tasks. Compare trackers to see whether a method acts or asks.
- **Class challenge** includes 12 questions. Ask the class to predict the intended change from the previous task board. Reveal the answer, read the actual PlanTrace 05 output and open the chat at that message. The displayed score belongs to the participant. The last question demonstrates a model limitation.
- **Export chats** saves the filtered collection as JSON or a CSV of messages. The live editor accepts the collection JSON and lets you choose a chat. PlanTrace-Scenarios.json contains all 60 chats and teaching notes. It can also be imported through New chat.

All examples are AI-authored illustrations. One missed handoff reuses a benchmark probe. The language pairs share scenarios. These examples are separate from model training and do not increase the evaluation sample. Task counts and action filters describe the default tracker's output. The scenario notes and quiz use intended outcomes, which can differ from those predictions.

### Analyze a new conversation

From a terminal in the repository root, run `python serve.py` with Python 3.10 or newer. On some systems use `python3 serve.py` or `py serve.py`. Visit **http://127.0.0.1:8014/** in your browser. The application uses the Python standard library and the included weights. No model downloads, API key or GPU are needed for this app. Stop the server with Ctrl+C.

Choose **New chat**. Include everyone mentioned in the participant list. Paste one message per line, or import a UTF-8 TXT file or an exported PlanTrace analysis JSON. Use fictional chats only. A short example follows.

    Hina: Ali slides Friday tak submit karega.
    Hina: Report bhi Friday ko due hai.
    Ali: Slides Friday nahi, Monday. Ayesha submit karegi.

Add Hina, Ali and Ayesha to the roster. Check that the slides move to Monday with Ayesha and the report stays on Friday. The local app does not save chats to disk. Export before refreshing. Keep the server local. The app has no accounts or access controls.

### Optional deeper discussion

1. **Project kickoff** · Open Chat lab and choose Project kickoff. Click Present and play the conversation. Ayesha takes over the slides. The final Roman Urdu instruction moves the Friday task to Wednesday. Click Slides for its source history and Details for the ranking. The score ranks candidate tasks and can be overridden by explicit rules.
2. **Proposal example** · Use the title menu to pick this example. Check the two updates from the last message. Compare 05 and 04. Switch to calendar view. Use the arrow keys to step through messages, then Esc to leave presentation mode.
3. **Results** · Use Detailed results for the full charts. Explain that a board matches only when every task ID, title, owner, date and status is correct in creation order. In the 36 new probes, version 05 matched 34 boards and version 04 matched 32. Both flagged 11 of 12 ambiguities. One extra solved pair in 12 families is a small, uncertain gain.
4. **Case explorer** · Select an owner change sent for review. The tracker misses a handoff phrased as “The Tuesday job is mine starting today.” Discuss what extra language examples could help. Use the slider on the original matched challenge to explain why more reviews have a cost.

### Reproduce the study

Open [Notebook 05](notebooks/05_PlanTrace_Evaluation_and_Review.ipynb) in Colab and run all cells on CPU. Supply [PlanTrace-05-Data.zip](notebooks/PlanTrace-05-Data.zip) when prompted. For a read-only walkthrough use **PlanTrace-05-Reader.html**. The notebook records references, versions and the evaluation method. It reruns the trackers and scores the archived Qwen outputs. It does not retrain Qwen or E5. The application uses a classifier and learned linker with rule-based parsing. Model 05 changes rules in model 04.

The small probes, benchmark messages and reference keys are AI-authored. The 84-chat challenge informed subsequent development. The English and Roman Urdu slices share scenarios. Do not pool them or present these figures as real-world performance. An exact board may still hide a missed review. The matrix measures actions at a focus turn, which explains why its errors can differ from the board count.

### Independent review

Open **Project files** and choose **Review guide**. **PlanTrace-Review.html** contains a blank audit of 160 decisions from distinct scenario families. Give reviewers only that file, separately. They should not see the answer keys, demo, charts or one another’s choices. Use aliases. Avoid personal data. Have each reviewer export JSON. Use reviewer_A.json and reviewer_B.json and select Two reviews in Notebook 05. A separate adjudicator can supply resolution.json. Keep the raw exports private. Report actual coverage and agreement. This package contains no completed human responses.

### Contents

- **serve.py**, **live/**, **project/**, **resources/** and **results/** run the local app. The DM Sans font is bundled with its SIL Open Font License in live/OFL.txt.
- **PlanTrace-Replay.html** is the portable browser demonstration. **PlanTrace-Review.html** is the standalone review instrument.
- **notebooks/PlanTrace-05-Data.zip** contains reproducibility code, model inputs, reference answers, split information and frozen outputs. See the notebook for provenance. See the [notebook guide](README.md#notebooks) to reproduce the earlier model fitting.
- **notebooks/SHA256SUMS.txt** records checksums for the notebooks and their inputs.
