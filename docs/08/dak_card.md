---
language:
- bn
- gu
- hi
- kn
- ml
- mr
- pa
- sd
- si
- ta
- te
- ur
- en
license: cc-by-sa-4.0
multilinguality:
- multilingual
size_categories:
- 100K<n<1M
source_datasets:
- extended|other-dakshina
task_categories:
- translation
- text-generation
- token-classification
tags:
- transliteration
- romanization
- south-asian-languages
- indic
- dakshina
- parallel-corpus
- code-mixing
pretty_name: Dakshina Dataset (Processed, sentence-level with lexicon and alignment)
---

# Copy_Dakshina_Google_research_dataset

A Hugging Face–native copy of the **sentence-level romanization data** from the
[Dakshina dataset](https://github.com/google-research-datasets/dakshina) (Roark et al., 2020,
Google Research). Each row pairs a Wikipedia sentence in its **native script** with a
**human-written Latin-script (romanized) version**, and adds two word-level views taken from the
same release: the attested romanizations of each word (from the Dakshina lexicons) and a
token-by-token native↔romanized alignment.

12 South Asian languages · 119,758 sentence pairs · one split per language · CC BY-SA 4.0

> This repository redistributes and reorganizes data created by Google Research. All credit for
> the underlying data goes to the Dakshina authors; please cite their paper (see
> [Citation](#citation)).

---

## Why this copy exists

The original Dakshina release ships as a 2 GB tarball of loosely related TSV files (Wikipedia
dumps, lexicons, split/rejoined/aligned romanizations). To use the sentence-level parallel data
together with its lexicon and alignment information you have to download everything and join
the files yourself.

This copy was made to:

1. **Make the human romanizations loadable in one line** (`load_dataset(...)`) with one split per
   language.
2. **Put the three word-level resources next to each sentence** (word counts, lexicon
   romanizations, token alignment) so that filtering and analysis can be done row by row.
3. **Serve as the fixed, citable base** for derived datasets that study romanized and code-mixed
   South Asian text, in particular
   [`Filtered_Dakshina_Dataset`](https://huggingface.co/datasets/Anvesh-Lankala/Filtered_Dakshina_Dataset)
   and
   [`Constrained_Indic_Codemixing`](https://huggingface.co/datasets/Anvesh-Lankala/Constrained_Indic_Codemixing).

Dakshina was chosen as the base for that work because:

- **It is human-produced, not synthetic.** Native speakers romanized whole sentences "the way they
  would write them," so the Latin-script side reflects real, non-standard spelling (e.g. *km* for
  *kam*, *men* for *mein*).
- **It was filtered without language models.** Sentence selection used deterministic Unicode and
  segmentation rules, so the base text is not biased towards what an LLM finds likely.
- **It already contains natural English loanwords.** Wikipedia text in these languages often
  includes English borrowings, and annotators frequently wrote them in English spelling
  (*feet*, *ribosome*, *company*), which is the starting point for studying code-mixing.
- **Quality was measured.** The authors validated the romanizations by a round-trip
  (romanize → transcribe back to native script) with a mean character error rate of about 5.4%.

## Languages

| Language | Code | Script | Family | Rows |
| :--- | :---: | :--- | :--- | ---: |
| Bangla (Bengali) | `bn` | Bengali | Indo-Aryan | 10,000 |
| Gujarati | `gu` | Gujarati | Indo-Aryan | 10,000 |
| Hindi | `hi` | Devanagari | Indo-Aryan | 10,000 |
| Kannada | `kn` | Kannada | Dravidian | 10,000 |
| Malayalam | `ml` | Malayalam | Dravidian | 10,000 |
| Marathi | `mr` | Devanagari | Indo-Aryan | 10,000 |
| Punjabi | `pa` | Gurmukhi | Indo-Aryan | 10,000 |
| Sindhi | `sd` | Perso-Arabic | Indo-Aryan | 9,999 |
| Sinhala | `si` | Sinhala | Indo-Aryan | 10,000 |
| Tamil | `ta` | Tamil | Dravidian | 10,000 |
| Telugu | `te` | Telugu | Dravidian | 10,000 |
| Urdu | `ur` | Perso-Arabic | Indo-Aryan | 9,759 |
| **Total** | | | | **119,758** |

Urdu has fewer rows because the Dakshina authors removed sentences sampled from Urdu Wikipedia that
turned out to be in other languages (e.g. Arabic or Punjabi). Sindhi has one sentence fewer than
10,000 in the original release.

## Loading

```python
from datasets import load_dataset

ds = load_dataset("Anvesh-Lankala/Copy_Dakshina_Google_research_dataset")
hi = ds["hi"]                      # one split per language code
row = hi[0]

import json
lexicon = json.loads(row["lexicon_mapping"])   # stored as a JSON string
```

## Dataset structure

### Example (`hi`, row 0)

```json
{
  "native": "जबकि यह जैनों से कम है।",
  "romanized": "Jabki yah Jainon se km hai.",
  "native_word_count": 6,
  "romanized_word_count": 6,
  "lexicon_mapping": "{\"जबकि\": [\"jabaki\", \"jabke\", \"jabki\"], \"यह\": [\"yah\", \"yeh\"], \"से\": [\"say\", \"se\"], \"कम\": [\"come\", \"cum\", \"kam\"]}",
  "token_alignment": [
    {"native_token": "जबकि", "romanized_token": "jabki"},
    {"native_token": "यह",   "romanized_token": "yah"},
    {"native_token": "जैनों", "romanized_token": "jainon"},
    {"native_token": "से",   "romanized_token": "se"},
    {"native_token": "कम",   "romanized_token": "km"},
    {"native_token": "है",   "romanized_token": "hai"}
  ]
}
```

### Columns

| Column | Type | Source file in the Dakshina release | Description |
| :--- | :--- | :--- | :--- |
| `native` | string | `L/romanized/L.romanized.rejoined.tsv` (col 1) | Wikipedia sentence in the native script, exactly as released (NFC-normalized by the authors). Punctuation and native digits are kept. |
| `romanized` | string | `L/romanized/L.romanized.rejoined.tsv` (col 2) | The native speaker's Latin-script rendering of the same sentence. Original casing and punctuation are kept. Long sentences were split for annotation and rejoined by the authors. |
| `native_word_count` | int64 | computed | Number of whitespace-separated tokens in `native` (`len(native.split())`). Punctuation attached to a word does not create an extra token. |
| `romanized_word_count` | int64 | computed | Number of whitespace-separated tokens in `romanized`. It can differ from `native_word_count` because annotators sometimes split or merge words. |
| `lexicon_mapping` | string (JSON object) | `L/lexicons/L.translit.sampled.train.tsv` | For each whitespace token of `native` that appears **exactly** as an entry in the Dakshina training lexicon, the sorted list of all romanizations that annotators gave for that word. Keys appear in sentence order, without duplicates. Attestation counts from the lexicon are not kept. |
| `token_alignment` | list of `{native_token, romanized_token}` | `L/romanized/L.romanized.rejoined.aligned.cased_nopunct.tsv` | The authors' token-level alignment of the sentence. In this "cased_nopunct" version, punctuation is removed and romanized tokens are lower-cased; native digits may be aligned to Latin digits (e.g. `५०` → `50`). |

### How to read `lexicon_mapping`

- It is a **dictionary-style hint, not a gold alignment**. It tells you how annotators romanized a
  word *in isolation*; the sentence-level choice is in `token_alignment`.
- Coverage is **partial by design**: Dakshina's lexicon was sampled from words in the *training*
  Wikipedia text, while the romanized sentences come from the *validation* Wikipedia text, so
  many sentence words (and every token with attached punctuation such as `है।`) have no entry.
- Variant spellings are the point. Several romanizations per word show the lack of a standard
  orthography for romanized South Asian text (`वृक्ष` → `variksh, vriksh, vriksha, vruksh, vruksha`).
- English loanwords often appear with their English spelling among the variants
  (`कम` → `come, cum, kam`; `से` → `say, se`), which is useful for studying borrowing and
  cross-script ambiguity.

### Corpus statistics (native-script words per sentence)

| | bn | gu | hi | kn | ml | mr | pa | sd | si | ta | te | ur |
| :--- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| Mean | 12.1 | 15.4 | 17.7 | 11.1 | 8.6 | 9.8 | 17.8 | 18.5 | 14.3 | 9.5 | 9.4 | 17.4 |
| Median | 11 | 13 | 15 | 10 | 8 | 9 | 15 | 15 | 13 | 8 | 8 | 14 |
| Rows with 8–50 words | 7,235 | 7,967 | 7,826 | 6,483 | 5,203 | 5,946 | 8,161 | 8,006 | 7,746 | 5,777 | 5,324 | 6,907 |

Dravidian languages (kn, ml, ta, te) have fewer, longer words per sentence because they are
agglutinative: case markers and suffixes attach to the word instead of standing alone.

## How this version was generated

The script that produced this repository is in [`code/build_copy_dakshina.py`](code/build_copy_dakshina.py).
It was rebuilt from the documented procedure and checked against the published rows: `native`,
`romanized`, both word counts, `lexicon_mapping` and `token_alignment` match exactly on the rows
compared, and the per-language row counts match.

1. Download `dakshina_dataset_v1.0.tar` from Google Research and extract it.
2. For each language `L`, read the sentence pairs from `L.romanized.rejoined.tsv` (row order is
   kept as in the file).
3. Read the token alignments from `L.romanized.rejoined.aligned.cased_nopunct.tsv` (one token pair
   per line, sentences terminated by a `</s>` line) and attach them to the matching sentence.
4. Read `L.translit.sampled.train.tsv` (native word, romanization, attestation count), group the
   romanizations by native word, and for every whitespace token of the native sentence that is in
   the lexicon store the sorted list of its romanizations as a JSON string.
5. Compute `native_word_count` and `romanized_word_count` with Python's `str.split()`.
6. Push one split per language to the Hub as Parquet.

```bash
wget https://storage.googleapis.com/gresearch/dakshina/dakshina_dataset_v1.0.tar
tar -xf dakshina_dataset_v1.0.tar
python code/build_copy_dakshina.py --dakshina-dir dakshina_dataset_v1.0 --out-dir out
```

Nothing was translated, corrected or generated by a model. All text comes from the Dakshina release.

## About the original Dakshina data (summary of Roark et al., 2020)

- **Source text:** Wikipedia in each language, extracted in March 2019. Pages that were redirects,
  had settlement/jurisdiction infoboxes, certain templates, links to censusindia or
  en.wikipedia.org, or large lists/tables were excluded. Sections were dropped when more than 20%
  of their characters fell outside the native Unicode block.
- **Sentence filtering:** sentences were segmented with Wikipedia newlines and the ICU sentence
  segmenter, NFC-normalized, and kept only if at least 85% of characters were in the native script
  block, at most 10% were outside native-script and non-letter characters, and at least 85% of
  words contained a native-script character. Training and validation sets were split by Wikipedia
  page.
- **Romanized sentences:** 10,000 sentences per language were sampled from the validation set and
  romanized by native speakers, who were told to write naturally and to pass any existing Latin
  text through unchanged. Sentences longer than 30 tokens were split for annotation and rejoined.
- **Lexicons:** about 30,000 words per language (20,000 for Sindhi) with frequency above one were
  romanized, mostly by several annotators, with train/dev/test split by lemma.
- **Validation:** a separate group transcribed the romanized sentences back into native script;
  the mean character error rate against the originals was about 0.054.

## Intended uses

- Sentence-level and word-level **transliteration / back-transliteration** between native and
  Latin scripts.
- Studying **spelling variation** in romanized South Asian text.
- **Language identification** and tokenizer analysis for romanized Indic text.
- A clean, human-written **base corpus for code-mixing research**: the native and romanized
  sentences here are the monolingual controls used in
  [`Constrained_Indic_Codemixing`](https://huggingface.co/datasets/Anvesh-Lankala/Constrained_Indic_Codemixing),
  via the length-filtered sample in
  [`Filtered_Dakshina_Dataset`](https://huggingface.co/datasets/Anvesh-Lankala/Filtered_Dakshina_Dataset).

## Limitations

- Domain is **encyclopedic Wikipedia prose**, not conversation or social media.
- The romanized side is **one annotator's** spelling choice per sentence; other spellings are
  equally valid.
- The data is **not code-mixed by construction**. Some English loanwords are present, but the
  sentences are monolingual in grammar.
- `lexicon_mapping` is sparse (see above) and drops attestation counts.
- `token_alignment` comes from the authors' punctuation-free, lower-cased alignment, so it does
  not line up character-for-character with `romanized`.
- This copy only contains the **romanized sentence data**. The full native-script Wikipedia
  dumps and the dev/test lexicons are in the original release.

## Glossary

- **Native script:** the writing system normally used for the language (Devanagari, Tamil,
  Perso-Arabic, etc.).
- **Romanization:** writing a language in the Latin alphabet. In South Asia this is very common
  in informal digital text and has no fixed standard.
- **Transliteration:** converting text from one script to another while keeping the same language
  and pronunciation (here, native ↔ Latin). It is not translation.
- **Lexicon / attestation:** a word list where each native word is paired with the romanizations
  annotators produced; an attestation is one annotator producing that spelling.
- **Token alignment:** a one-to-one pairing of native tokens with romanized tokens for a
  sentence.
- **Loanword (borrowing):** a word taken from another language (often English here) and used
  within the grammar of the borrowing language.
- **Unicode block:** the range of code points assigned to a script; Dakshina used block
  membership to decide whether text was "native script."
- **NFC:** Unicode Normalization Form C, which makes visually identical strings byte-identical.

## Related datasets

| Dataset | Relation |
| :--- | :--- |
| [`Filtered_Dakshina_Dataset`](https://huggingface.co/datasets/Anvesh-Lankala/Filtered_Dakshina_Dataset) | 500 sentences per language with 8–50 native words, sampled from this dataset. |
| [`Constrained_Indic_Codemixing`](https://huggingface.co/datasets/Anvesh-Lankala/Constrained_Indic_Codemixing) | 200 sentences per language for hi, bn, mr, ta, te, kn, extended with English translations, grammatical code-mixing and controlled grammatical violations. |

## Citation

Please cite the original Dakshina paper:

```bibtex
@inproceedings{roark-etal-2020-processing,
    title = "Processing {South} {Asian} Languages Written in the {Latin} Script: the {Dakshina} Dataset",
    author = "Roark, Brian and Wolf-Sonkin, Lawrence and Kirov, Christo and Mielke, Sabrina J. and
              Johny, Cibu and Demir{\c{s}}ahin, I{\c{s}}in and Hall, Keith",
    booktitle = "Proceedings of the 12th Language Resources and Evaluation Conference (LREC)",
    year = "2020",
    address = "Marseille, France",
    publisher = "European Language Resources Association",
    url = "https://aclanthology.org/2020.lrec-1.294",
    pages = "2413--2423"
}
```

If this processed copy was useful, you can also reference it:

```bibtex
@misc{lankala2026copydakshina,
    title = {Copy\_Dakshina\_Google\_research\_dataset: a Hugging Face copy of the Dakshina romanized sentence data with lexicon and alignment fields},
    author = {Lankala, Anvesh},
    year = {2026},
    howpublished = {\url{https://huggingface.co/datasets/Anvesh-Lankala/Copy_Dakshina_Google_research_dataset}}
}
```

## License

The Dakshina dataset is released by Google under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). This copy is distributed under
the same license. If you share an adapted version, you must give credit and release it under
CC BY-SA 4.0 as well.
