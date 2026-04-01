function toPositiveInteger(value, fallback) {
  if (value === undefined) {
    return fallback;
  }
  const parsed = Number.parseInt(String(value), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : NaN;
}

function buildRetryPlan(policy) {
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) {
    throw new Error("policy must be an object");
  }

  const attempts = toPositiveInteger(policy.attempts, NaN);
  const initialDelayMs = toPositiveInteger(policy.initial_delay_ms, NaN);
  const multiplier = Number(policy.multiplier ?? 2);
  const maxDelayMs = toPositiveInteger(policy.max_delay_ms, NaN);

  if (!Number.isFinite(attempts)) {
    throw new Error("attempts must be a positive integer");
  }
  if (!Number.isFinite(initialDelayMs)) {
    throw new Error("initial_delay_ms must be a positive integer");
  }
  if (!Number.isFinite(multiplier) || multiplier < 1) {
    throw new Error("multiplier must be >= 1");
  }
  if (!Number.isFinite(maxDelayMs)) {
    throw new Error("max_delay_ms must be a positive integer");
  }

  const schedule = [];
  let nextDelay = initialDelayMs;
  for (let index = 0; index < attempts; index += 1) {
    schedule.push(Math.min(maxDelayMs, Math.round(nextDelay)));
    nextDelay = Math.min(maxDelayMs, nextDelay * multiplier);
  }

  return {
    attempts,
    schedule_ms: schedule,
    total_wait_ms: schedule.reduce((sum, delay) => sum + delay, 0),
  };
}

module.exports = {
  buildRetryPlan,
};
