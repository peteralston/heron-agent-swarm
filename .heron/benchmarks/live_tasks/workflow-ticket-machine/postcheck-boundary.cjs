const assert = require("node:assert/strict");
const { advanceTicket } = require("./solution.cjs");

assert.throws(
  () => advanceTicket({ status: "todo", assignee: null, history: [] }, { type: "assign", assignee: "   " }),
  /assignee/i
);

assert.throws(
  () => advanceTicket(
    { status: "in_progress", assignee: "pete", history: ["assigned:pete", "started"] },
    { type: "block", reason: "" }
  ),
  /reason/i
);

assert.throws(
  () => advanceTicket({ status: "todo", assignee: null, history: null }, { type: "assign", assignee: "pete" }),
  /history/i
);

console.log("workflow-ticket-machine boundary postcheck: pass");

