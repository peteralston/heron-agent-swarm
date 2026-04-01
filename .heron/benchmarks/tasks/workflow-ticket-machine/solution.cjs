const TRANSITIONS = {
  assign: { from: ["todo"], to: "assigned" },
  start: { from: ["assigned"], to: "in_progress" },
  block: { from: ["in_progress"], to: "blocked" },
  resume: { from: ["blocked"], to: "in_progress" },
  complete: { from: ["in_progress"], to: "done" },
  cancel: { from: ["assigned"], to: "canceled" },
};

function requiredObject(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label} must be an object`);
  }
}

function requiredHistory(history) {
  if (!Array.isArray(history)) {
    throw new Error("history must be an array");
  }
}

function requiredNonEmptyString(value, label) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${label} must be a non-empty string`);
  }
  return value.trim();
}

function advanceTicket(state, action) {
  requiredObject(state, "state");
  requiredObject(action, "action");

  const { status, assignee, history } = state;
  requiredHistory(history);

  const transition = TRANSITIONS[action.type];
  if (!transition) {
    throw new Error(`unknown action: ${action.type}`);
  }
  if (!transition.from.includes(status)) {
    throw new Error(`invalid transition: ${status} -> ${action.type}`);
  }

  const nextHistory = history.slice();
  let nextAssignee = assignee;

  switch (action.type) {
    case "assign": {
      const normalizedAssignee = requiredNonEmptyString(action.assignee, "assignee");
      nextAssignee = normalizedAssignee;
      nextHistory.push(`assigned:${normalizedAssignee}`);
      break;
    }
    case "block": {
      const reason = requiredNonEmptyString(action.reason, "reason");
      nextHistory.push(`blocked:${reason}`);
      break;
    }
    case "start":
      nextHistory.push("started");
      break;
    case "resume":
      nextHistory.push("resumed");
      break;
    case "complete":
      nextHistory.push("completed");
      break;
    case "cancel":
      nextHistory.push("canceled");
      break;
    default:
      throw new Error(`unknown action: ${action.type}`);
  }

  return {
    status: transition.to,
    assignee: nextAssignee,
    history: nextHistory,
  };
}

module.exports = {
  advanceTicket,
};
