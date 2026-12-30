# PlanTrace 08 · Validation studio

## Run the app

Extract the ZIP completely. Use Python 3.10 or newer. On Windows double-click **Start PlanTrace 08.bat**. On macOS or Linux open a terminal in this folder and run `python3 serve.py`. Visit http://127.0.0.1:8014/ and keep the terminal open. The app uses the standard library and runs offline.

For a presentation without Python, open **PlanTrace-08-Reader.html**. It includes the saved results and charts. The original **PlanTrace-Replay.html** shows the earlier stage 05 examples.

## Present the 12-chat pilot

Select **Studio 08 → Review results**. Select **One-page PDF** to download the overall pilot report. Use the language menu to separate English and Roman Urdu, expand the disputed chats, or choose **Print report**. **Notebook 08 → Section 06** reproduces the result from anonymous counts. The original responses remain private.

> Two submissions agreed on the action and target in 8 of 12 chats. Cohen’s κ was 0.616. Each tracker matched 7 of those 8 shared decisions. We excluded the four disagreements from model scoring. The pilot shows a tie.

For a classroom discussion, ask which task to remove when two tasks are due on Friday. Both reviewers chose the room map. Both trackers asked which one. This illustrates why an agreed judgment can still be ambiguous. The 12 chats are drawn from the 48 authored examples. Avoid generalizing to new users or real conversations.

## Optional fresh review

In **Studio 08 → Human review** select **Download review form**. Share that one file with both volunteers. If your messenger blocks HTML, **Human review → Form ZIP** contains just the form. Ask the reader to extract it before opening it. Use a full browser, not the messenger preview.

The pilot takes one example from each of the 12 original boards. Its 12 chats have 24 judgments when two people participate. The 48-chat scripted benchmark and the practice game remain unchanged. Do not combine earlier long-form responses with the short study. The new import checks the study ID and requires every answer.

1. Recruit two independent volunteers who read English and Roman Urdu. Give them **only Review-08-12.html**, unopened as a file attachment. Do this before showing the app, answer key, notebook or the classroom challenge.
2. Each reviewer opens the HTML file in a browser, chooses an anonymous alias and works independently through 12 short fictional chats (six English and six Roman Urdu, about 3–5 minutes). The order depends on the alias. Save draft and Resume draft work locally. Reviewers can stop at any time.
3. Each reviewer privately returns a completed JSON export. Keep names, private chats, individual files and any identifying information out of shared materials. A different alias is a basic file check. It cannot prove the reviews are independent.
4. Select **Studio 08 → Human review**. Select both files together. The browser calculates agreement on the action and target, action alone, Cohen’s kappa and the count of uncertain items. Select **Summary JSON**. To return to the saved results, choose **Restore saved pilot**. No upload to a third-party service is required.
5. Record these statistics before discussing disagreements. Compare each model with the labels on which both readers agreed. Report that denominator. Ask a third reader to settle unresolved items independently if a final key is required. The model never supplies the deciding vote.
6. To compute the same measures in Notebook 08, enable **use_review_files** in Section 06 and run that cell with the two completed exports, then export the new run. Sending private answers to Colab requires reviewer permission. For local analysis, put copies named review_A.json and review_B.json beside the notebook, run locally, then keep those files outside the submission.

Both submissions are complete. The files cannot establish independent completion. Store the original submissions privately. Keep any later decisions from a third reader separate from the original agreement score.

## Two-minute demo

- **0–25 seconds** · “A concert and a task share Sunday. A date match should not be enough to cancel a task.” Switch between News, Instruction and Ambiguous. Use Open live replay for the actual tracker.
- **25–45 seconds** · Open Chat lab. Demonstrate the ambiguous cancellation. Pick a task, then undo the choice. Use Compare to see the same conversation in 07+.
- **45–75 seconds** · Open Evidence and choose Roman Urdu event detection, then English action type. Pick one off-diagonal cell and explain the error. The classifiers answer different questions from the full tracker.
- **75–100 seconds** · Show the context comparison. “Both versions made nine edits on the 1,419 proxy checks. Review requests fell from 91 to 81.” Use Try preview mode and submit the prefilled draft. Show how a person can reject it before it changes the board.
- **100–120 seconds** · Open **Review results** and discuss the shared Friday deadline. Keep the 8/12 and 7/8 denominators visible.

## Defend the experiment

**Which parts were trained?** Version 08 adds a context check to 07+ while preserving its weights. Section 03 evaluates the existing event classifier and trains a separate three-class action probe. That probe never controls the live task board.

**Why are the external results separate?** LORU-ED labels events. MASSIVE labels assistant intents. CLINC150 provides information requests. None of these collections records the expected state of a PlanTrace task board.

**What remains difficult?** The context check still lets some unrelated messages through. Earlier examples and the new bilingual deck are scripted. Real-world end-to-end assessment needs consented, de-identified chats from unseen groups with independently verified labels.

## Reproduce the work

Open **notebooks/08_PlanTrace.ipynb** in a fresh Colab CPU runtime. Run all and supply **notebooks/PlanTrace-08-Data.zip** at the first prompt. Do not extract or rename that archive for Colab. The saved experiment used Python 3.12, scikit-learn 1.8, Matplotlib 3.10 and NumPy 2.3.5. The live app is independent of those training packages.

The archive **notebooks/PlanTrace-08-Run.zip** contains the result tables, predictions, environment and charts. **docs/08/SOURCES.md** records the data licenses, source details and exclusions. The earlier slides and notes in **Presentation/** are historical material. The current evidence is in Studio 08 and Notebook 08.
