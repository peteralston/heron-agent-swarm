const assert = require("node:assert/strict");
const { advanceTicket } = require("./solution.cjs");

const assigned = advanceTicket(
  { status: "todo", assignee: null, history: [] },
  { type: "assign", assignee: "pete" }
);
assert.deepEqual(assigned, {
  status: "assigned",
  assignee: "pete",
  history: ["assigned:pete"],
});

const started = advanceTicket(assigned, { type: "start" });
assert.deepEqual(started, {
  status: "in_progress",
  assignee: "pete",
  history: ["assigned:pete", "started"],
});

const blocked = advanceTicket(started, { type: "block", reason: "waiting-on-api" });
assert.deepEqual(blocked, {
  status: "blocked",
  assignee: "pete",
  history: ["assigned:pete", "started", "blocked:waiting-on-api"],
});

const resumed = advanceTicket(blocked, { type: "resume" });
const completed = advanceTicket(resumed, { type: "complete" });
assert.equal(completed.status, "done");
assert.equal(completed.assignee, "pete");
assert.deepEqual(completed.history, [
  "assigned:pete",
  "started",
  "blocked:waiting-on-api",
  "resumed",
  "completed",
]);

const canceled = advanceTicket(
  { status: "assigned", assignee: "sue", history: ["assigned:sue"] },
  { type: "cancel" }
);
assert.equal(canceled.status, "canceled");
assert.deepEqual(canceled.history, ["assigned:sue", "canceled"]);

assert.throws(
  () => advanceTicket({ status: "todo", assignee: null, history: [] }, { type: "complete" }),
  /invalid transition: todo -> complete/
);

console.log("workflow-ticket-machine: pass");
