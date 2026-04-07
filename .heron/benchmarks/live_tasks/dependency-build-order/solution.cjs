function buildDependencyOrder(nodes, edges) {
  const nodeSet = new Set(nodes);
  const adj = new Map();
  const inDegree = new Map();

  for (const node of nodes) {
    adj.set(node, []);
    inDegree.set(node, 0);
  }

  for (const [u, v] of edges) {
    if (!nodeSet.has(u) || !nodeSet.has(v)) {
      throw new Error("unknown node reference");
    }
    adj.get(u).push(v);
    inDegree.set(v, inDegree.get(v) + 1);
  }

  const queue = [];
  for (const node of nodes) {
    if (inDegree.get(node) === 0) {
      queue.push(node);
    }
  }

  const result = [];
  let head = 0;
  while (head < queue.length) {
    const u = queue[head++];
    result.push(u);

    for (const v of adj.get(u)) {
      inDegree.set(v, inDegree.get(v) - 1);
      if (inDegree.get(v) === 0) {
        queue.push(v);
      }
    }
  }

  if (result.length !== nodes.length) {
    throw new Error("cycle detected");
  }

  return result;
}

module.exports = {
  buildDependencyOrder,
};
