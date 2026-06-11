# Almazz Paper Format (APF)

A strict, line-based authoring format for exam papers. Anything written in APF converts to a CDI homework set **deterministically** — same input, same output, every time. If something is wrong, the importer refuses with the exact line number instead of guessing.

The importer auto-detects APF: if the pasted text contains a line starting with `#paper`, `#section`, `#group`, or `#type`, the strict parser runs. Otherwise the free-text heuristic parser handles it.

## The format in one example

```
#paper Listening Mock 3
#type listening

#section Part 1 — Accommodation call
#audio https://drive.google.com/file/d/abc/view

#group mcq
1) The student wants to move in during
A) September
*B) October
C) November

#group blank
2) Weekly rent: £ ______
= 95
3) Warden's name: Mrs ______
= Carter / Mrs Carter

#section Passage 1 — Urban Foxes
#passage
Foxes have lived alongside people in British cities
for almost a century...
#endpassage

#group tfng
Do the statements agree with the passage?
4) Urban foxes arrived before the Second World War.
= TRUE
5) Most residents feed foxes deliberately.
= NG
```

## Markers

Every marker starts a line with `#`. Order matters: a section must exist before its content, a group before its questions.

| Marker | Meaning |
|---|---|
| `#paper Title` | Paper title (used as the homework title) |
| `#type reading` / `#type listening` | Suggested homework type; without it, papers with a passage default to reading |
| `#section Title` | Starts a question section. Required before audio, passage, groups, or questions |
| `#audio https://…` | Audio link for the current section (Listening). Must be http(s) |
| `#passage` … `#endpassage` | Reading passage for the current section. Everything between the markers is kept verbatim, including blank lines |
| `#group <type>` | Starts a question group. Every question after it has this type until the next `#group` or `#section` |

Group types: `mcq`, `tfng`, `ynng`, `short`, `blank`, `sentence`, `summary` — mapping to multiple choice, True/False/Not Given, Yes/No/Not Given, short answer, fill-in-the-blank, sentence completion, and summary completion.

Free lines directly after `#group` (before the first numbered question) are treated as instructions and skipped — write them for your own reference.

## Questions and answer keys

- A question is a line starting with a number: `7) prompt` or `7. prompt`. Numbers must be unique across the whole paper. Lines that follow a question and are not options, keys, or markers are appended to the prompt (multi-line prompts just work).
- **MCQ**: options are `A) text` through `H) text` (also `A.`). Mark the correct one with `*` before the letter: `*B) October`. Exactly one star per question, at least two options.
- **Every other type**: the key goes on a `=` line directly under the question. Alternatives are separated by `/`:
  `= Carter / Mrs Carter`
- **TFNG / YNNG**: the key must be one of the allowed values. Shorthand expands automatically: `T`→TRUE, `F`→FALSE, `NG`→NOT GIVEN, `Y`→YES, `N`→NO.

Marking in Almazz ignores capitalisation, so `= carter` and `= Carter` behave the same.

## Errors

The parser collects **all** problems and reports each with its line number — nothing imports until the paper is clean. The checks:

- unknown marker, invalid `#group` type, invalid `#type`
- `#audio`, `#passage`, or `#group` before any `#section`; `#audio` without an http(s) link
- `#passage` never closed; `#endpassage` without an open passage
- a numbered question outside a section/group
- an `A)`-style option before any question, or on a non-mcq question
- mcq with fewer than two options, with no `*`, or with more than one `*`
- a `=` key line on an mcq (use `*` instead), before any question, or empty
- tfng/ynng key outside the allowed values
- duplicate question numbers (reports both lines)
- a paper with no sections or no questions

## After conversion

APF papers flow into the same review screen as free-text imports: you see every section, passage, question, and key before anything is created, can attach audio links, and the homework is created **unpublished** so you publish only when you are happy. The whole import is atomic — if any row fails, everything created so far is rolled back and nothing half-broken remains.
