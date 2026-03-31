function advanceTicket(state, action) {
  const { status, assignee, history } = state;
  
  const transitions = {
    assign: { from: ["todo"], to: "assigned" },
    start: { from: ["assigned"], to: "in_progress" },
    block: { from: ["in_progress"], to: "blocked" },
    resume: { from: ["blocked"], to: "in_progress" },
    complete: { from: ["in_progress"], to: "done" },
    cancel: { from: ["todo", "assigned", "in_progress", "blocked"], to: "canceled" },
  };
  
  const transition = transitions[action.type];
  if (!transition) {
    throw new Error(`unknown action: ${action.type}`);
  }
  
  if (!transition.from.includes(status)) {
    throw new Error(`invalid transition: ${status} -> ${action.type}`);
  }
  
  const newHistory = [...history];
  
  if (action.type === "assign") {
    newHistory.push(`assigned:${action.assignee}`);
  } else if (action.type === "block") {
    newHistory.push(`blocked:${action.reason}`);
  } else {
    const historyEntry = action.type === "start" ? "started" :
                         action.type === "complete" ? "completed" :
                         action.type === "cancel" ? "canceled" :
                         action.type === "resume" ? "resumed" : action.type;
    newHistory.push(historyEntry);
  }
  
  return {
    status: transition.to,
    assignee: action.assignee ?? assignee,
    history: newHistory,
  };
}

module.exports = {
  advanceTicket,
};
