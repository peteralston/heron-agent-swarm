function slugifyHeading(text) {
  return String(text)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function buildHeadingIndex(markdown) {
  const lines = String(markdown || "").split("\n");
  const headings = [];
  const seenSlugs = new Map();
  let inFence = false;
  const fenceMarker = "`".repeat(3);

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith(fenceMarker)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) {
      continue;
    }
    const match = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (!match) {
      continue;
    }

    const depth = match[1].length;
    const text = match[2].trim();
    const baseSlug = slugifyHeading(text);
    const currentCount = seenSlugs.get(baseSlug) || 0;
    seenSlugs.set(baseSlug, currentCount + 1);
    const slug = currentCount === 0 ? baseSlug : `${baseSlug}-${currentCount + 1}`;
    headings.push({ depth, text, slug });
  }

  return headings;
}

module.exports = {
  buildHeadingIndex,
};
