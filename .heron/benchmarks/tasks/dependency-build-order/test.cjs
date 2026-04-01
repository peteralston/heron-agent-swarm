const assert = require("node:assert/strict");
const { buildDependencyOrder } = require("./solution.cjs");

const ordered = buildDependencyOrder(
  ["lint", "typecheck", "build", "deploy"],
  [
    ["lint", "typecheck"],
    ["typecheck", "build"],
    ["build", "deploy"],
  ]
);

assert.deepEqual(ordered, ["lint", "typecheck", "build", "deploy"]);

const parallel = buildDependencyOrder(
  ["schema", "api", "ui", "release"],
  [
    ["schema", "api"],
    ["schema", "ui"],
    ["api", "release"],
    ["ui", "release"],
  ]
);

assert.equal(parallel[0], "schema");
assert.equal(parallel[parallel.length - 1], "release");
assert.ok(parallel.indexOf("api") < parallel.indexOf("release"));
assert.ok(parallel.indexOf("ui") < parallel.indexOf("release"));

assert.throws(
  () => buildDependencyOrder(["a", "b"], [["a", "c"]]),
  /unknown node/
);

assert.throws(
  () => buildDependencyOrder(["a", "b"], [["a", "b"], ["b", "a"]]),
  /cycle detected/
);

console.log("dependency-build-order: pass");
