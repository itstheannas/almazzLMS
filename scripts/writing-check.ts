import { countWords, overallBand, isValidBand } from "../src/lib/writing/engine";

let failures = 0;
function check(name: string, got: unknown, want: unknown) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) {
    failures += 1;
    console.error(`FAIL ${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  } else {
    console.log(`ok   ${name}`);
  }
}

check("words: empty", countWords(""), 0);
check("words: spaces only", countWords("   \n\t "), 0);
check("words: simple", countWords("one two three"), 3);
check("words: collapsed whitespace", countWords("  one\n\ntwo\tthree  "), 3);
check("words: hyphenated is one", countWords("state-of-the-art design"), 2);
check("words: punctuation attached", countWords("First, we argue; second, we conclude."), 6);
check(
  "words: realistic paragraph",
  countWords(
    "Some people believe that technology has made life easier, while others argue it has created new problems.",
  ),
  17,
);

check("band: nulls", overallBand(6, null, 7, 7), null);
check("band: exact", overallBand(7, 7, 7, 7), 7);
check("band: .125 down", overallBand(6, 6, 6, 6.5), 6);
check("band: .25 up to half", overallBand(6, 6, 6.5, 6.5), 6.5);
check("band: .5 holds", overallBand(6, 6.5, 7, 6.5), 6.5);
check("band: .625 to half", overallBand(6.5, 6.5, 6.5, 7), 6.5);
check("band: .75 up to whole", overallBand(6.5, 7, 7, 7), 7);
check("band: .875 up", overallBand(7, 7, 7, 7.5), 7);
check("band: low scores", overallBand(4, 4.5, 4, 4.5), 4.5);
check("band: nines", overallBand(9, 9, 9, 9), 9);

check("valid: 6.5", isValidBand(6.5), true);
check("valid: 6.25", isValidBand(6.25), false);
check("valid: 10", isValidBand(10), false);

if (failures > 0) {
  console.error(`\n${failures} CHECK(S) FAILED`);
  process.exit(1);
}
console.log("\nALL WRITING CHECKS PASSED (2026-06-11)");
