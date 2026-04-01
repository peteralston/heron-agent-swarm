const assert = require("node:assert/strict");
const { buildRetryPlan } = require("./solution.cjs");

assert.deepEqual(
  buildRetryPlan({
    attempts: 4,
    initial_delay_ms: 100,
    multiplier: 2,
    max_delay_ms: 500,
  }),
  {
    attempts: 4,
    schedule_ms: [100, 200, 400, 500],
    total_wait_ms: 1200,
  }
);

assert.deepEqual(
  buildRetryPlan({
    attempts: 3,
    initial_delay_ms: 250,
    multiplier: 1,
    max_delay_ms: 300,
  }),
  {
    attempts: 3,
    schedule_ms: [250, 250, 250],
    total_wait_ms: 750,
  }
);

assert.throws(() => buildRetryPlan(null), /policy must be an object/);
assert.throws(() => buildRetryPlan({ attempts: 0, initial_delay_ms: 10, max_delay_ms: 100 }), /attempts/);
assert.throws(() => buildRetryPlan({ attempts: 2, initial_delay_ms: 10, multiplier: 0.5, max_delay_ms: 100 }), /multiplier/);

console.log("retry-plan-builder: pass");
