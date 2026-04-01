const assert = require("node:assert/strict");
const { normalizeCreateUserRequest } = require("./solution.cjs");

for (const value of [null, [], "oops", 42]) {
  const result = normalizeCreateUserRequest(value);
  assert.equal(result.ok, false);
  assert.equal(result.value, null);
  assert.ok(Array.isArray(result.errors));
  assert.ok(result.errors.length > 0);
}

console.log("normalize-user-request top-level postcheck: pass");

