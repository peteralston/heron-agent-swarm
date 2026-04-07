function parseScheduleSpec(spec) {
  if (typeof spec !== 'string') {
    throw new Error("Input must be a string");
  }

  const DAY_MAP = {
    sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6
  };
  const DAY_NAMES = Object.keys(DAY_MAP);

  const results = [];
  const entries = spec.split(',').map(s => s.trim()).filter(Boolean);

  for (const entry of entries) {
    const match = entry.match(/^(.+)@(.+)-(.+)$/);
    if (!match) {
      throw new Error(`Invalid entry format: ${entry}`);
    }

    const dayPart = match[1].trim();
    const startTime = match[2].trim();
    const endTime = match[3].trim();

    // Validate time format (HH:mm)
    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
    if (!timeRegex.test(startTime) || !timeRegex.test(endTime)) {
      throw new Error(`Invalid time format in entry: ${entry}`);
    }

    if (startTime >= endTime) {
      throw new Error(`Invalid time range in entry: ${entry}`);
    }

    const parsedDays = [];
    // Split dayPart by whitespace or comma to handle "mon, tue" or "mon tue"
    // But we also need to handle "mon-fri" as a single token
    const segments = dayPart.split(/[\s,]+/).filter(Boolean);
    
    for (const segment of segments) {
      const rangeMatch = segment.match(/^([a-z]{3})-([a-z]{3})$/i);
      if (rangeMatch) {
        const startDay = rangeMatch[1].toLowerCase();
        const endDay = rangeMatch[2].toLowerCase();
        if (DAY_MAP[startDay] === undefined || DAY_MAP[endDay] === undefined) {
          throw new Error(`Invalid day in range: ${segment}`);
        }
        const startIdx = DAY_MAP[startDay];
        const endIdx = DAY_MAP[endDay];
        
        // Assuming ranges don't wrap around (e.g., sat-mon)
        // If they do, it would be more complex. For now, follow simple range.
        // We check if startIdx <= endIdx to avoid infinite loops or weird behavior
        if (startIdx <= endIdx) {
          for (let i = startIdx; i <= endIdx; i++) {
            parsedDays.push(DAY_NAMES[i]);
          }
        } else {
          // If it wraps around, e.g., sat-mon, we could handle it, 
          // but the prompt doesn't explicitly require it.
          // Let's stick to simple for now.
          throw new Error(`Invalid day range: ${segment}`);
        }
      } else {
        const day = segment.toLowerCase();
        if (DAY_MAP[day] === undefined) {
          throw new Error(`Invalid day: ${day}`);
        }
        parsedDays.push(day);
      }
    }

    const uniqueDays = [];
    for (const d of parsedDays) {
      if (!uniqueDays.includes(d)) {
        uniqueDays.push(d);
      }
    }

    results.push({
      days: uniqueDays,
      start: startTime,
      end: endTime
    });
  }

  return results;
}

module.exports = {
  parseScheduleSpec,
};
