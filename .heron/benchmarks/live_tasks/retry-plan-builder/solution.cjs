function buildRetryPlan(policy) {
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) {
    throw new Error("policy must be an object");
  }

  const {
    attempts,
    initial_delay_ms,
    multiplier = 1,
    max_delay_ms,
  } = policy;

  if (typeof attempts !== "number" || attempts <= 0) {
    throw new Error("attempts must be a positive number");
  }

  if (typeof initial_delay_ms !== "number" || initial_delay_ms < 0) {
    throw new Error("initial_delay_ms must be a non-negative number");
  }

  if (typeof multiplier !== "number" || multiplier < 1) {
    throw new Error("multiplier must be at least 1");
  }

  if (max_delay_ms !== undefined && (typeof max_delay_ms !== "number" || max_delay_ms < 0)) {
    throw new Error("max_delay_ms must be a non-negative number");
  }

  const schedule_ms = [];
  let current_delay = initial_delay_ms;

  for (let i = 0; i < attempts; i++) {
    let delay = current_delay;
    if (max_delay_ms !== undefined && delay > max_delay_ms) {
      delay = max_delay_ms;
    }
    schedule_ms.push(delay);
    current_delay *= multiplier;
  }

  const total_wait_ms = schedule_ms.reduce((acc, val) => acc + val, 0);

  return {
    attempts,
    schedule_ms,
    total_wait_ms,
  };
}

module.exports = {
  buildRetryPlan,
};
