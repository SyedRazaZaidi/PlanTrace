# PlanTrace 07+  ·  Classroom walkthrough

Use Python 3.10 or newer. Extract the whole ZIP to one folder. On Windows double-click **Start PlanTrace 07.bat**. On macOS or Linux open a terminal in this folder, run `python3 serve.py` and open http://127.0.0.1:8014/. Keep that terminal open during the demo. No network connection or extra packages are needed to run the local app.

If Python is unavailable, open **PlanTrace-07-Reader.html** to show the executed study, or **PlanTrace-Replay.html** to present the earlier version 05 walkthrough. The two files work offline. A live 07+ prediction needs the Python server.

## A two-minute presentation

1. **Model lab** · “PlanTrace turns a group chat into a task list. It tracks the task, the owner and the deadline, even when the conversation changes languages.”
2. **Try a live chat** · Point out the two task names, survey and budget. Show that Fri and Mon have been expanded without changing the original evidence. Read “Woh wala kaam hata do” aloud. It means “Remove that task.” Two tasks fit, so the tracker asks. Select Budget, then Undo all choices.
3. **Compare** · The left side shows 07+. Compare with 05 using the same messages. Explain how a classifier learned which words name the deliverable. Open Details to see the supporting phrase. A model score is a ranking signal, not a calibrated probability of correctness.
4. **Model lab → Follow-up** · “We compared the two versions on the same 48 scripted conversations. Version 07 passed 32 and 07+ passed 47. We checked both the final board and whether it should have asked for help.”
5. **Case explorer → 07+ errors** · Replay “Sunday concert cancelled.” The tracker cancels the wrong item because it shares the date. Reject this edit and show both tasks active. “My correction fixes the example in this session. Our reported score still counts the error.”
6. **Notebook 07** · Show the title F1 heatmap, paired comparison and error analysis. Explain that the new chats cover only 12 starting boards. Independent evaluation on consented real chats is still pending.

## Questions to prepare for

**Is it machine learning?** Yes. The pipeline uses the earlier operation classifier and task linker, then a new logistic model for title candidates. Normalization, negation and reference rules support the learned models. Report the parts separately.

**What prevents leakage?** Training and development chats have disjoint family IDs. The fit checks overlapping positive training and development examples. We froze 07 before the varied tests, then used the errors to develop 07+. The last 48 chats came after 07+ was frozen. They use similar templates and the same authorship process, which limits generalization.

**Why does 05 score zero on the follow-up?** This test begins with unfamiliar lowercase titles. Missing an initial task makes the whole board fail, even when a later decision is correct. Show Varied chats to give context.

**What should happen next?** Evaluate the frozen tracker with two independent reviewers on new, consented and anonymized chats. Include paraphrases, time expressions and unrelated cancellations. Measure agreement before resolving disagreements.

## Reproduce the results

- Open **notebooks/07_PlanTrace.ipynb** in a fresh Colab CPU runtime. Choose Run all and upload **notebooks/PlanTrace-07-Data.zip** unchanged at the first prompt. The notebook scores the frozen release after checking a new fit. Its contents can be inspected by extracting the data archive separately.
- The release was tested with Python 3.12, scikit-learn 1.8.0, NumPy 2.3.5 and Matplotlib 3.10.8. Colab package versions may differ. The initial cell verifies the input ZIP before loading code.
- **notebooks/PlanTrace-07-Run.zip** contains saved figures, predictions and the run record. **results/final07/** contains the web comparison. Timing varies across runs.
- To re-score locally with Python only, run `python final07.py`. This refreshes **results/final07/**. To validate the app, run `python -m unittest discover -s tests -v`.
- **Guided demo**, the quiz and **Earlier results** preserve the earlier teaching material. **Model lab** and the default **Chat lab** use 07+. The historical stage 06 demo remains available under **Project files**.
- Source data, labels and controlled benchmark chats were packaged for academic use. See **docs/DATA_SOURCES.md**. Never share private chats or reviewer answers.
