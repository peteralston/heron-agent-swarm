const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

function parseScheduleSpec(spec) {
  const result = [];
  const parts = spec.split(",").map((p) => p.trim());

  for (const part of parts) {
    const match = part.match(/^(\S+)\s*@\s*(\d{2}:\d{2})-(\d{2}:\d{2})$/);
    if (!match) {
      throw new Error(`invalid format: ${part}`);
    }

    const [, daySpec, start, end] = match;

    let days;
    if (daySpec.includes("-")) {
      const [startDay, endDay] = daySpec.split("-").map((d) => d.trim().toLowerCase());
      const startIndex = DAYS.indexOf(startDay);
      const endIndex = DAYS.indexOf(endDay);

      if (startIndex === -1 || endIndex === -1 || startIndex > endIndex) {
        throw new Error(`invalid day range: ${daySpec}`);
      }

      days = DAYS.slice(startIndex, endIndex + 1);
    } else {
      const day = daySpec.trim().toLowerCase();
      if (!DAYS.includes(day)) {
        throw new Error(`invalid day: ${day}`);
      }
      days = [day];
    }

    if (start >= end) {
      throw new Error(`invalid time range: ${start}-${end}`);
    }

    result.push({ days, start, end });
  }

  return result;
}

module.exports = {
  parseScheduleSpec,
};
