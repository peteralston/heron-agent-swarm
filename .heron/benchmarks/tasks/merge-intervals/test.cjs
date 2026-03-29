const assert = require("node:assert/strict");
const { mergeIntervals } = require("./solution.cjs");

assert.deepEqual(mergeIntervals([]), []);
assert.deepEqual(mergeIntervals([[1, 3]]), [[1, 3]]);
assert.deepEqual(
  mergeIntervals([[1, 3], [2, 6], [8, 10], [15, 18]]),
  [[1, 6], [8, 10], [15, 18]]
);
assert.deepEqual(
  mergeIntervals([[5, 7], [1, 2], [2, 4], [9, 11], [10, 12]]),
  [[1, 4], [5, 7], [9, 12]]
);
assert.deepEqual(
  mergeIntervals([[1, 4], [4, 5], [6, 8], [7, 9]]),
  [[1, 5], [6, 9]]
);

console.log("merge-intervals: pass");
