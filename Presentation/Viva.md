# PlanTrace viva guide

[Earlier lab](../PlanTrace-06.html)

Two tasks are due on Friday. A teammate writes, *“Slides Friday nahi, Monday. Ayesha submit karegi.”* Which deadline changes, and who is responsible now?

Play the three examples below. Each step shows a **saved tracker decision**. The examples run without the Python app and cannot analyze new messages.

# A 90-second walkthrough

**The correction.** “Ali owns the slides and the report has no named owner. Both are due Friday. The word *slides* tells us which task to update. The next sentence gives that task to Ayesha. The report stays due Friday.”

**The ambiguity.** “Now imagine a poster and a video. *Woh wala cancel kar do* means ‘Cancel that one.’ Both tasks are possible, so PlanTrace waits. Once the speaker says *I meant the poster*, only the poster is cancelled.”

**The failure.** “In *The Tuesday job is mine starting today*, the speaker claims an existing task. PlanTrace treated the message as a possible new assignment and asked for review. The board stayed unchanged, so the handoff was lost.”

# Questions to expect

**Why require both edits in a pair to be correct?** A system that always picks the latest task can get one member right by accident. Switching the reference while keeping the rest of the conversation fixed tests whether the system follows the clue. A wrong action or a deferral on either clear edit fails the pair.

**What improved?** On the 84-chat comparison, PlanTrace 04 solved 16 of 18 pairs, compared with 8 for text matching. Both used the same parser. The state-aware system also uses explicit safeguards, so this comparison measures their combined effect.

**Did the latest version improve?** On a separate 36-chat probe, PlanTrace 05 solved 11 of 12 pairs and rebuilt 34 boards exactly. Version 04 solved 10 pairs and rebuilt 32 boards. The 95% bootstrap interval for the change in paired accuracy ran from 0 to 25 percentage points. A one-pair gain leaves considerable uncertainty.

**Why did the small language model struggle?** Only 15 of 84 Qwen 2.5 0.5B outputs passed validation. The constrained output format required valid task numbers and message references. A model can generate fluent text and still break those rules. This finding applies to the specific model, prompt and decoding limits.

**What still needs human evidence?** AI helped write the benchmark and its answer keys. The planned audit selects one decision in each of 160 of the original 792 chats. Two reviewers should label those decisions separately. Measure agreement before discussing differences, then score new fictional conversations written independently by people.

[Open the 11-slide presentation with speaker notes](Slides.html)
