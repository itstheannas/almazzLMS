import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parsePaper } from "../src/lib/import/paper-parser";
import { extractPaperText } from "../src/lib/import/html-extract";
import { isAlmazzFormat, parseAlmazzFormat } from "../src/lib/import/format-parser";

let failures = 0;
function check(label: string, actual: unknown, expected: unknown) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) {
    failures += 1;
    console.log(`FAIL ${label}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`);
  } else {
    console.log(`ok   ${label}`);
  }
}

const readingRaw = readFileSync(
  join(__dirname, "fixtures", "sample-reading.txt"),
  "utf8",
);
const reading = parsePaper(readingRaw);
check("reading: title", reading.title, "The Secret Life of Urban Foxes");
check("reading: suggested type", reading.suggested_type, "reading_set");
check("reading: sections", reading.sections.length, 1);
check(
  "reading: passage captured",
  reading.sections[0].passage_text.startsWith("Foxes have lived"),
  true,
);
check("reading: question count", reading.sections[0].questions.length, 10);
const rq = reading.sections[0].questions;
check(
  "reading: types in order",
  rq.map((q) => q.question_type),
  [
    ...Array(4).fill("true_false_ng"),
    ...Array(3).fill("multiple_choice"),
    ...Array(3).fill("sentence_completion"),
  ],
);
check("reading: q1 key", rq[0].key_value, "TRUE");
check("reading: q3 key", rq[2].key_value, "NOT GIVEN");
check("reading: q5 key", rq[4].key_value, "B");
check("reading: q5 options", rq[4].options.length, 4);
check(
  "reading: q6 prompt joined",
  rq[5].prompt,
  "The Bristol studies showed that a suburban territory",
);
check("reading: q8 accept", rq[7].key_accept, ["invertebrates"]);
check("reading: zero warnings", reading.warnings, []);

const htmlRaw = readFileSync(
  join(__dirname, "fixtures", "sample-listening.html"),
  "utf8",
);
const extracted = extractPaperText(htmlRaw);
check(
  "html: title from <title>",
  extracted.title,
  "IELTS Listening Mock — Campus Services",
);
check("html: scripts stripped", extracted.text.includes("legacy mock"), false);
check("html: css stripped", extracted.text.includes("font-family"), false);

const listening = parsePaper(extracted.text);
check("listening: suggested type", listening.suggested_type, "listening_set");
check("listening: question count", listening.sections[0].questions.length, 6);
const lq = listening.sections[0].questions;
check(
  "listening: types",
  lq.map((q) => q.question_type),
  [...Array(3).fill("multiple_choice"), ...Array(3).fill("fill_blank")],
);
check("listening: q1 options", lq[0].options, [
  "September.",
  "October.",
  "November.",
]);
check("listening: q4 accept", lq[3].key_accept, ["95"]);
check("listening: q6 accept", lq[5].key_accept, ["Carter"]);

const apfRaw = readFileSync(
  join(__dirname, "fixtures", "sample-format.txt"),
  "utf8",
);
const apfDetect = isAlmazzFormat(apfRaw);
check("apf: detected", apfDetect, true);
check("apf: heuristic text not detected", isAlmazzFormat(readingRaw), false);
const apfResult = parseAlmazzFormat(apfRaw);
check("apf: no errors", "errors" in apfResult, false);
if ("paper" in apfResult) {
  const paper = apfResult.paper;
  check("apf: title", paper.title, "Reading Mini Mock — City Wildlife");
  check("apf: type", paper.suggested_type, "reading_set");
  check("apf: sections", paper.sections.length, 2);
  check(
    "apf: passage captured",
    paper.sections[0].passage_text.startsWith("Foxes have lived"),
    true,
  );
  check("apf: audio captured", paper.sections[1].audio_url?.includes("drive.google"), true);
  const flat = paper.sections.flatMap((s) => s.questions);
  check(
    "apf: types",
    flat.map((q) => q.question_type),
    ["true_false_ng", "true_false_ng", "multiple_choice", "fill_blank", "fill_blank"],
  );
  check("apf: tfng shorthand expanded", flat[1].key_value, "NOT GIVEN");
  check("apf: starred mcq key", flat[2].key_value, "B");
  check("apf: mcq options", flat[2].options.length, 3);
  check("apf: accept list", flat[4].key_accept, ["Carter", "Mrs Carter"]);
  check("apf: multiline prompt joined", flat[0].prompt.includes("Second World War"), true);
  check("apf: zero warnings", paper.warnings, []);
}

const bad = parseAlmazzFormat(
  [
    "#paper Broken",
    "#section S1",
    "#group mcq",
    "1) Pick one",
    "A) first",
    "B) second",
    "#group tfng",
    "2) A statement",
    "= MAYBE",
    "A) stray option",
    "1) duplicate number",
    "= TRUE",
    "#group nonsense",
    "#mystery marker",
  ].join("\n"),
);
check("apf errors: detected", "errors" in bad, true);
if ("errors" in bad) {
  const text = bad.errors.join("\n");
  check("apf errors: missing star line 4", text.includes("line 4: question 1 has no correct option"), true);
  check("apf errors: bad tfng key line 9", text.includes("line 9: key must be TRUE / FALSE / NOT GIVEN"), true);
  check("apf errors: stray option line 10", text.includes("line 10: lettered options are only for #group mcq"), true);
  check("apf errors: duplicate line 11", text.includes("line 11: question 1 already used on line 4"), true);
  check("apf errors: bad group line 13", text.includes("line 13: #group must be one of"), true);
  check("apf errors: unknown marker line 14", text.includes("line 14: unknown marker #mystery"), true);
}

const noKey = parsePaper("Questions 1-2\nChoose the correct letter, A, B or C.\n1 First?\nA x\nB y\n2 Second?\nA p\nB q");
check(
  "warnings: missing key flagged",
  noKey.warnings.some((w) => w.includes("No answer key")),
  true,
);

console.log(
  failures === 0
    ? `\nALL PARSER CHECKS PASSED (${new Date().toISOString().slice(0, 10)})`
    : `\n${failures} CHECK(S) FAILED`,
);
process.exit(failures === 0 ? 0 : 1);
