const assert = require("node:assert/strict");
const { LRUCache } = require("./solution.cjs");

const cache = new LRUCache(2);
cache.put("a", 1);
cache.put("b", 2);
assert.equal(cache.get("a"), 1);
cache.put("c", 3);
assert.equal(cache.get("b"), -1);
cache.put("d", 4);
assert.equal(cache.get("a"), -1);
assert.equal(cache.get("c"), 3);
assert.equal(cache.get("d"), 4);

const cache2 = new LRUCache(1);
cache2.put("x", 9);
assert.equal(cache2.get("x"), 9);
cache2.put("y", 10);
assert.equal(cache2.get("x"), -1);
assert.equal(cache2.get("y"), 10);

console.log("lru-cache: pass");
