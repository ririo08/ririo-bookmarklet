import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { marked } from "marked";

const sections = [];
for (const item of readdirSync("src").sort()) {
  const result = await Bun.build({
    entrypoints: [`src/${item}/src.js`],
    target: "browser",
    format: "iife",
    minify: true,
    write: false,
  });
  if (!result.success || result.outputs.length !== 1) {
    throw new Error(`Could not bundle ${item}`);
  }

  // Use a void completion value so executing the URL cannot replace the page.
  const code = (await result.outputs[0].text()).trim();
  const url = `javascript:${encodeURIComponent(`void ${code}`)}`;
  const readme = readFileSync(`src/${item}/README.md`, "utf8");
  const doc = marked.parse(readme);
  const placeholder = 'href="TARGET"';
  if (!doc.includes(placeholder)) throw new Error(`Missing bookmarklet link in ${item}`);
  sections.push(`<div class="wrapper">${doc.replace(
    placeholder,
    () => `class="bookmarklet" href="${url}"`,
  )}</div>`);
}

const html = readFileSync("docs/index.html", "utf8");
mkdirSync("dist", { recursive: true });
cpSync("docs/css", "dist/css", { recursive: true });
cpSync("docs/img", "dist/img", { recursive: true });
writeFileSync("dist/index.html", html.replace("<!-- TARGET -->", () => sections.join("\n")));
