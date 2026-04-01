const assert = require("node:assert/strict");
const { resolveEnvConfig } = require("./solution.cjs");

assert.deepEqual(
  resolveEnvConfig({
    service_name: " heron-api ",
    region: "US-WEST-2",
    port: "8080",
    debug: "true",
  }),
  {
    service_name: "heron-api",
    region: "us-west-2",
    port: 8080,
    debug: true,
  }
);

assert.deepEqual(
  resolveEnvConfig({
    service_name: "scheduler",
  }),
  {
    service_name: "scheduler",
    region: "us-east-1",
    port: 3000,
    debug: false,
  }
);

assert.throws(() => resolveEnvConfig({ service_name: "", port: 10 }), /service_name is required/);
assert.throws(() => resolveEnvConfig({ service_name: "a", port: 70000 }), /port must be between 1 and 65535/);
assert.throws(() => resolveEnvConfig({ service_name: "a", debug: "maybe" }), /debug must be boolean-like/);

console.log("env-config-resolver: pass");
