const assert = require("node:assert/strict");
const { parseScheduleSpec } = require("./solution.cjs");

assert.deepEqual(parseScheduleSpec("mon@09:00-17:00"), [
  { days: ["mon"], start: "09:00", end: "17:00" },
]);

assert.deepEqual(parseScheduleSpec("mon-fri@09:00-17:00, sat@10:00-12:00"), [
  { days: ["mon", "tue", "wed", "thu", "fri"], start: "09:00", end: "17:00" },
  { days: ["sat"], start: "10:00", end: "12:00" },
]);

assert.deepEqual(parseScheduleSpec(" sun @ 08:30-09:15 "), [
  { days: ["sun"], start: "08:30", end: "09:15" },
]);

assert.throws(() => parseScheduleSpec("foo@09:00-10:00"), /invalid day/i);
assert.throws(() => parseScheduleSpec("mon@17:00-09:00"), /invalid time range/i);

console.log("schedule-spec-parser: pass");
