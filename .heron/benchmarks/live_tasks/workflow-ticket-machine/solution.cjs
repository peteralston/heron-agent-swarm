function advanceTicket(state, action) {
  const { status: currentStatus, assignee: currentAssignee, history: currentHistory } = state;

  if (!Array.isArray(currentHistory)) {
    throw new Error("history must be an array");
  }

  let nextStatus = currentStatus;
  let nextAssignee = currentAssignee;
  let newHistoryEntry = null;

  switch (action.type) {
    case "assign":
      if (!action.assignee || action.assignee.trim() === "") {
        throw new Error("assignee is required and cannot be empty");
      }
      if (currentStatus !== "todo") {
        throw new Error(`invalid transition: ${currentStatus} -> assigned`);
      }
      nextStatus = "assigned";
      nextAssignee = action.assignee;
      newHistoryEntry = `assigned:${action.assignee}`;
      break;

    case "start":
      if (currentStatus !== "assigned") {
        throw new Error(`invalid transition: ${currentStatus} -> start`);
      }
      nextStatus = "in_progress";
      newHistoryEntry = "started";
      break;

    case "block":
      if (currentStatus !== "in_progress") {
        throw new Error(`invalid transition: ${currentStatus} -> block`);
      }
      if (!action.reason || action.reason.trim() === "") {
        throw new Error("reason is required and cannot be empty");
      }
      nextStatus = "blocked";
      newHistoryEntry = `blocked:${action.reason}`;
      break;

    case "resume":
      if (currentStatus !== "blocked") {
        throw new Error(`invalid transition: ${currentStatus} -> resume`);
      }
      nextStatus = "in_progress";
      newHistoryEntry = "resumed";
      break;

    case "complete":
      if (currentStatus !== "in_progress") {
        throw new Error(`invalid transition: ${currentStatus} -> complete`);
      }
      nextStatus = "done";
      newHistoryEntry = "completed";
      break;

    case "cancel":
      if (currentStatus !== "assigned") {
        throw new Error(`invalid transition: ${currentStatus} -> cancel`);
      }
      nextStatus = "canceled";
      newHistoryEntry = "canceled";
      break;

    default:
      throw new Error(`unsupported action: ${action.type}`);
  }

  return {
    status: nextStatus,
    assignee: nextAssignee,
    history: [...currentHistory, newHistoryEntry],
  };
}

module.exports = {
  advanceTicket,
};
