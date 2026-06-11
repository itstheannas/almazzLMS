import { parse } from "node-html-parser";

const BLOCK_TAGS = new Set([
  "p",
  "div",
  "li",
  "tr",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "section",
  "article",
  "blockquote",
  "pre",
  "table",
  "ul",
  "ol",
]);

export const HTML_INPUT_LIMIT = 2 * 1024 * 1024;
export const TEXT_OUTPUT_LIMIT = 400 * 1024;

export function extractPaperText(html: string): {
  text: string;
  title: string;
} {
  const root = parse(html.slice(0, HTML_INPUT_LIMIT), {
    blockTextElements: { script: false, style: false, noscript: false },
  });

  const title = root.querySelector("title")?.text.trim() ?? "";

  for (const tag of ["script", "style", "noscript", "iframe", "svg", "head"]) {
    for (const node of root.querySelectorAll(tag)) node.remove();
  }

  let html2 = root.toString();
  html2 = html2.replace(/<br\s*\/?>/gi, "\n");
  for (const tag of BLOCK_TAGS) {
    html2 = html2
      .replace(new RegExp(`<${tag}(\\s[^>]*)?>`, "gi"), "\n")
      .replace(new RegExp(`</${tag}>`, "gi"), "\n");
  }
  html2 = html2.replace(/<td(\s[^>]*)?>/gi, "  ").replace(/<\/td>/gi, "  ");

  const text = parse(html2)
    .text.replace(/\u00a0/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, TEXT_OUTPUT_LIMIT);

  return { text, title };
}
