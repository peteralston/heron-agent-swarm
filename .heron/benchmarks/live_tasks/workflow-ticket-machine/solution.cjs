function advanceTicket(state, action) {
  if (state.history === null) {
    throw new Error("invalid state: history must be an array");
  }

  const { status } = state;
  const { type } = action;

  const history = [...state.history];

  switch (type) {
    case "assign": {
      if (status !== "todo") {
        throw new Error(`invalid transition: ${status} -> assigned`);
      }
      if (!action.assignee || action.assignee.trim() === "") {
        throw new Error("assignee is required and must be non-empty");
      }
      history.push(`assigned:${action.assignee}`);
      return {
        status: "assigned",
        assignee: action.assignee,
        history,
      };
    }

    case "start": {
      if (status !== "assigned") {
        throw new Error(`invalid transition: ${status} -> in_progress`);
      }
      history.push("started");
      return {
        ...state,
        status: "in_progress",
        history,
      };
    }

    case "block": {
      if (status !== "in_progress") {
        throw new Error(`invalid transition: ${status} -> blocked`);
      }
      if (!action.reason || action.reason === "") {
        throw new Error("reason is required and must be non-empty");
      }
      history.push(`blocked:${action.reason}`);
      return {
        ...state,
        status: "blocked",
        history,
      };
    }

    case "resume": {
      if (status !== "blocked") {
        throw new Error(`invalid transition: ${status} -> in_progress`);
      }
      history.push("resumed");
      return {
        ...state,
        status: "in_progress",
        history,
      };
    }

    case "complete": {
      if (status !== "in_progress") {
        throw new Error(`invalid transition: ${status} -> complete`);
      }
      history.push("completed");
      return {
        ...state,
        status: "done",
        history,
      };
    }

    case "cancel": {
      if (status !== "assigned") {
        throw new Error(`invalid transition: ${status} -> canceled`);
      }
      history.push("canceled");
      return {
        ...state,
        status: "canceled",
        history,
      };
    }

    default:
      throw new Error(`unknown action type: ${type}`);
  }
}

module.exports = {
  advanceTicket,
};
