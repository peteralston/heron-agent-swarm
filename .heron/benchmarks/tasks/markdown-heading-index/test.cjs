const assert = require("node:assert/strict");
const { buildHeadingIndex } = require("./solution.cjs");

const markdown = [
  "# Heron",
  "",
  "## Overview",
  "### Goals",
  "## Overview",
  "```md",
  "# ignored heading",
  "```",
  "### API & CLI",
].join("\n");

assert.deepEqual(buildHeadingIndex(markdown), [
  { depth: 1, text: "Heron", slug: "heron" },
  { depth: 2, text: "Overview", slug: "overview" },
  { depth: 3, text: "Goals", slug: "goals" },
  { depth: 2, text: "Overview", slug: "overview-2" },
  { depth: 3, text: "API & CLI", slug: "api-cli" },
]);

const tildeFenceMarkdown = [
  "## Intro",
  "~~~js",
  "### hidden heading",
  "~~~",
  "## Intro",
].join("\n");

assert.deepEqual(buildHeadingIndex(tildeFenceMarkdown), [
  { depth: 2, text: "Intro", slug: "intro" },
  { depth: 2, text: "Intro", slug: "intro-2" },
]);

assert.deepEqual(buildHeadingIndex(""), []);

console.log("markdown-heading-index: pass");
