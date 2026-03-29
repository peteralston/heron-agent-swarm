const assert = require("node:assert/strict");
const { shortestPathLength } = require("./solution.cjs");

assert.equal(shortestPathLength([[0]]), 0);
assert.equal(
  shortestPathLength([
    [0, 0, 0],
    [1, 1, 0],
    [0, 0, 0],
  ]),
  4
);
assert.equal(
  shortestPathLength([
    [0, 1, 0],
    [0, 1, 0],
    [0, 0, 0],
  ]),
  4
);
assert.equal(
  shortestPathLength([
    [0, 1],
    [1, 0],
  ]),
  -1
);

console.log("grid-shortest-path: pass");
