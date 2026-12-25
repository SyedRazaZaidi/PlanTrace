# PlanTrace expanded research data

The source files and rebuild script described below are inside notebooks/PlanTrace-Extended.zip. Extract the archive before using them. Retain its credits and license whenever redistributing individual files. Do not add together conversations, translations, sentences, word mappings and predicted scores as if they were one type of example.

## Core conversations

PlanTrace-Chat v1.0.0 is a controlled, AI-authored educational benchmark. See PLANTRACE_DATA.md and ANNOTATION_GUIDE.md. It contains 456 training, 156 development and 180 original test conversations. The 144 English and 144 Roman Urdu versions render the same 48 test families. Original data, authorship notes, licensing and a review protocol are in PlanTrace-Roman-Urdu.zip in the notebooks directory. The post-freeze challenge adds 66 scripted chats across 18 new families with new task titles. Twelve are no-change controls with shared introductions. The challenge and its answer key were authored with AI assistance after freezing the revised rules. No independent verification or human agreement study is claimed.

## Public training resources

- Adeel Shehbaz, [LORU-ED](https://huggingface.co/datasets/Adeel1percentdotcom/LORU-ED_Roman-Urdu-Event-Detection), CC BY 4.0. The earlier dataset filtered the official train partition by the roman_urdu language tag, preserving 6,145 records. These are event labels only. See LORU_SOURCE.md.
- FitzGerald et al., [MASSIVE](https://huggingface.co/datasets/AmazonScience/massive), Amazon Science, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Using the official English US and Urdu Pakistan training partitions and original intent annotations, this adaptation selects three actions in three domains, omits worker metadata and keeps source IDs. English text and original Urdu text retain their source credit and license. See mass_card.md for the source license, SLURP attribution, citation and limitations.
- Roark et al. (2020), [Dakshina](https://github.com/google-research-datasets/dakshina), Google Research and contributors. [Processed copy by Anvesh Lankala](https://huggingface.co/datasets/Anvesh-Lankala/Copy_Dakshina_Google_research_dataset). The source includes material derived from Wikipedia. See dak.md and dak_card.md. The dictionary and derived Roman Urdu texts are offered under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The license also applies to the collected adaptation in massive_train.csv. The rest of the project remains separate.

## Changes and limitations

The 11,514 training records in each MASSIVE locale yielded 2,617 selected records apiece for calendar, alarm and list intents. We group their native labels into set, remove and query. We drop short items and address-like or long numeric patterns. For Urdu, we require at least two positive intent judgments, a total grammar score of 9 and two target-language votes. A dictionary maps spelling pairs from 9,759 Dakshina sentence alignments. It selects the most frequent Latin spelling for a word with at least two observations, breaking ties alphabetically. The AI-assisted editorial dictionary spellings.tsv handles frequent domain words and known ambiguities. We exclude incomplete conversions and normalized duplicates. The 2,083 new Roman Urdu requests are machine romanizations of native Urdu, with potential phonetic or lexical errors. They are not organic Roman Urdu chats.

Rebuild with Python 3.12 and DuckDB 2.0.1 using python build_data.py from the extracted directory. It downloads only the three pinned public parquet files in data/sources.json and verifies their digests. No source preparation or network access is needed for normal use. The optional whole-chat comparison requires separate weights. The frozen prompt, decoding settings, revision and checksum are in project/whole_chat.py. Earlier frozen E5 features are documented in Notebook 02.

## Model resources

Notebook 04 uses [multilingual-e5-small](https://huggingface.co/intfloat/multilingual-e5-small/tree/614241f622f53c4eeff9890bdc4f31cfecc418b3) by Liang Wang and colleagues, released under the [MIT license](https://opensource.org/license/mit). The 04 archive includes the model card, cached activations, a transformer block and the code for rebuilding the experiment. The [technical report](https://arxiv.org/abs/2402.05672) describes pretraining.

Notebook 05 uses saved Qwen predictions for the earlier comparison. The model identifier, source revision and prompt are recorded in project/whole_chat.py inside the 05 archive. The interactive application runs locally without calling a hosted model.
