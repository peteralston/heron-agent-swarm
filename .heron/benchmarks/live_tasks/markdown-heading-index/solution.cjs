function buildHeadingIndex(markdown) {
  const headings = [];
  const slugCounts = new Map();

  const lines = markdown.split(/\r?\n/);
  let inCodeBlock = false;
  let codeBlockDelimiter = null;

  for (let line of lines) {
    const fenceMatch = line.match(/^(\s*)(`{3}|~~~)(.*)$/);
    
    if (fenceMatch) {
      const [_, indent, delimiter, info] = fenceMatch;
      if (!inCodeBlock) {
        inCodeBlock = true;
        codeBlockDelimiter = delimiter;
      } else if (delimiter === codeBlockDelimiter) {
        inCodeBlock = false;
        codeBlockDelimiter = null;
      }
      continue;
    }

    if (inCodeBlock) {
      continue;
    }

    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      const depth = headingMatch[1].length;
      const text = headingMatch[2].trim();
      
      // Generate base slug: lowercase, replace non-alphanumeric with hyphens, trim hyphens
      const baseSlug = text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

      const count = slugCounts.get(baseSlug) || 0;
      const slug = count === 0 ? baseSlug : `${baseSlug}-${count + 1}`;
      
      // Increment the count for this baseSlug
      slugCounts.set(baseSlug, count + 1);

      headings.push({ depth, text, slug });
    }
  }

  return headings;
}

module.exports = {
  buildHeadingIndex,
};
