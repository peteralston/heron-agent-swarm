function buildHeadingIndex(markdown) {
  const lines = markdown.split("\n");
  const headings = [];
  const slugCounts = new Map();
  let inCodeBlock = false;

  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      inCodeBlock = !inCodeBlock;
      continue;
    }

    if (inCodeBlock) continue;

    const match = line.match(/^(#{1,6})\s+(.+)$/);
    if (!match) continue;

    const depth = match[1].length;
    const text = match[2].trim();
    const baseSlug = text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

    const count = (slugCounts.get(baseSlug) || 0) + 1;
    slugCounts.set(baseSlug, count);
    const slug = count === 1 ? baseSlug : `${baseSlug}-${count}`;

    headings.push({ depth, text, slug });
  }

  return headings;
}

module.exports = {
  buildHeadingIndex,
};
