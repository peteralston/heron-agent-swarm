function buildRetryPlan(policy) {
  if (typeof policy !== "object" || policy === null) {
    throw new Error("policy must be an object");
  }

  const { attempts, initial_delay_ms, multiplier, max_delay_ms } = policy;

  if (typeof attempts !== "number" || attempts < 1 || !Number.isInteger(attempts)) {
    throw new Error("attempts must be a positive integer");
  }

  if (typeof initial_delay_ms !== "number" || initial_delay_ms <= 0) {
    throw new Error("initial_delay_ms must be a positive number");
  }

  if (typeof multiplier !== "number" || multiplier < 1) {
    throw new Error("multiplier must be at least 1");
  }

  if (typeof max_delay_ms !== "number" || max_delay_ms <= 0) {
    throw new Error("max_delay_ms must be a positive number");
  }

  const schedule_ms = [];
  let current_delay = initial_delay_ms;

  for (let i = 0; i < attempts; i++) {
    schedule_ms.push(current_delay);
    current_delay = Math.min(current_delay * multiplier, max_delay_ms);
  }

  const total_wait_ms = schedule_ms.reduce((sum, delay) => sum + delay, 0);

  return {
    attempts,
    schedule_ms,
    total_wait_ms,
  };
}

module.exports = {
  buildRetryPlan,
};
