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

assert.deepEqual(buildHeadingIndex(""), []);

console.log("markdown-heading-index: pass");
