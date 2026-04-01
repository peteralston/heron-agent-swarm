const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

function parseScheduleSpec(spec) {
  const entries = [];

  for (const segment of spec.split(",")) {
    const trimmed = segment.trim();
    const atIndex = trimmed.indexOf("@");

    if (atIndex === -1) {
      throw new Error(`invalid format: missing @ in "${trimmed}"`);
    }

    const dayPart = trimmed.slice(0, atIndex).trim();
    const timePart = trimmed.slice(atIndex + 1).trim();

    const [start, end] = timePart.split("-");
    if (!start || !end) {
      throw new Error(`invalid time range: "${timePart}"`);
    }

    if (start <= end) {
      // Valid time range
    } else {
      throw new Error("invalid time range");
    }

    const days = expandDays(dayPart);
    if (days.length === 0) {
      throw new Error("invalid day");
    }

    entries.push({ days, start, end });
  }

  return entries;
}

function expandDays(dayPart) {
  const result = [];
  const parts = dayPart.split("-").map(d => d.trim().toLowerCase());

  if (parts.length === 1) {
    const day = parts[0];
    if (DAYS.includes(day)) {
      result.push(day);
    }
  } else if (parts.length === 2) {
    const [startDay, endDay] = parts;
    const startIndex = DAYS.indexOf(startDay);
    const endIndex = DAYS.indexOf(endDay);

    if (startIndex === -1 || endIndex === -1) {
      return [];
    }

    for (let i = startIndex; i <= endIndex; i++) {
      result.push(DAYS[i]);
    }
  }

  return result;
}

module.exports = {
  parseScheduleSpec,
};
