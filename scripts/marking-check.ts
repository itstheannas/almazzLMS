import { markPaper, markQuestion, normalizeAnswer, keyDisplay } from "../src/lib/marking/engine";

let failures = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) {
    console.log(`ok   ${name}`);
  } else {
    failures += 1;
    console.error(`FAIL ${name}\n  expected ${e}\n  got      ${a}`);
  }
}

check("normalize: case + spaces", normalizeAnswer("  Mrs   CARTER "), "mrs carter");
check("normalize: trailing period", normalizeAnswer("September."), "september");
check("normalize: curly apostrophe", normalizeAnswer("o\u2018zbek"), "o'zbek");
check("normalize: surrounding quotes", normalizeAnswer('"library"'), "library");

const mcq = { id: "q1", question_type: "multiple_choice", marks: 1 };
check("mcq: letter matches case-insensitively", markQuestion(mcq, { value: "B" }, "b").correct, true);
check("mcq: wrong letter", markQuestion(mcq, { value: "B" }, "C").correct, false);

const tfng = { id: "q2", question_type: "true_false_ng", marks: 1 };
check("tfng: NOT GIVEN matches", markQuestion(tfng, { value: "NOT GIVEN" }, "not given").correct, true);
check("tfng: TRUE vs FALSE", markQuestion(tfng, { value: "TRUE" }, "FALSE").correct, false);

const blank = { id: "q3", question_type: "fill_blank", marks: 2 };
check("text: accept list alternate", markQuestion(blank, { accept: ["Carter", "Mrs Carter"] }, "mrs   carter").correct, true);
check("text: value counts as accepted", markQuestion(blank, { value: "95" }, "95.").correct, true);
check("text: unlisted variant fails", markQuestion(blank, { accept: ["95"] }, "£95").correct, false);
check("text: weighted marks earned", markQuestion(blank, { accept: ["95"] }, "95").earned, 2);

check("empty answer: never correct", markQuestion(blank, { accept: ["95"] }, "   ").correct, false);
check("empty answer: given recorded null", markQuestion(blank, { accept: ["95"] }, undefined).given, null);
check("missing key: never correct", markQuestion(blank, undefined, "95").correct, false);

const paper = markPaper(
  [
    { id: "a", question_type: "multiple_choice", marks: 1 },
    { id: "b", question_type: "true_false_ng", marks: 1 },
    { id: "c", question_type: "short_answer", marks: 2 },
    { id: "d", question_type: "fill_blank", marks: 1 },
  ],
  new Map([
    ["a", { value: "C" }],
    ["b", { value: "TRUE" }],
    ["c", { accept: ["urban foxes", "foxes"] }],
    ["d", { accept: ["95"] }],
  ]),
  { a: "C", b: "FALSE", c: "Foxes", d: "" },
);
check("paper: score sums earned marks", paper.score, 3);
check("paper: max sums all marks", paper.maxScore, 5);
check("paper: correct count", paper.correctCount, 2);
check("paper: total questions", paper.total, 4);
check("paper: unanswered stays wrong", paper.items[3].correct, false);

check("display: value preferred", keyDisplay({ value: "B", accept: ["x"] }), "B");
check("display: accept joined", keyDisplay({ accept: ["Carter", "Mrs Carter"] }), "Carter / Mrs Carter");
check("display: missing key dash", keyDisplay(undefined), "—");

if (failures > 0) {
  console.error(`\n${failures} MARKING CHECK(S) FAILED`);
  process.exit(1);
}
console.log("\nALL MARKING CHECKS PASSED (2026-06-11)");
