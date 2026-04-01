function buildDependencyOrder(nodes, edges) {
  const nodeSet = new Set(nodes);

  for (const [from, to] of edges) {
    if (!nodeSet.has(from)) {
      throw new Error(`unknown node: ${from}`);
    }
    if (!nodeSet.has(to)) {
      throw new Error(`unknown node: ${to}`);
    }
  }

  const graph = new Map();
  const inDegree = new Map();

  for (const node of nodes) {
    graph.set(node, []);
    inDegree.set(node, 0);
  }

  for (const [from, to] of edges) {
    graph.get(from).push(to);
    inDegree.set(to, inDegree.get(to) + 1);
  }

  const queue = [];
  for (const node of nodes) {
    if (inDegree.get(node) === 0) {
      queue.push(node);
    }
  }

  const result = [];
  while (queue.length > 0) {
    const node = queue.shift();
    result.push(node);

    for (const neighbor of graph.get(node)) {
      inDegree.set(neighbor, inDegree.get(neighbor) - 1);
      if (inDegree.get(neighbor) === 0) {
        queue.push(neighbor);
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
