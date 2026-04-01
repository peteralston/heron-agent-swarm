function buildDependencyOrder(nodes, edges) {
  const nodeList = Array.isArray(nodes) ? [...nodes] : [];
  const edgeList = Array.isArray(edges) ? edges.map((edge) => [...edge]) : [];
  const known = new Set(nodeList);
  const adjacency = new Map();
  const indegree = new Map();

  for (const node of nodeList) {
    adjacency.set(node, []);
    indegree.set(node, 0);
  }

  for (const edge of edgeList) {
    if (!Array.isArray(edge) || edge.length !== 2) {
      throw new Error("edges must be [from, to] pairs");
    }
    const [from, to] = edge;
    if (!known.has(from) || !known.has(to)) {
      throw new Error(`unknown node in edge: ${from} -> ${to}`);
    }
    adjacency.get(from).push(to);
    indegree.set(to, indegree.get(to) + 1);
  }

  const queue = nodeList.filter((node) => indegree.get(node) === 0);
  const ordered = [];

  while (queue.length > 0) {
    const current = queue.shift();
    ordered.push(current);
    for (const neighbor of adjacency.get(current)) {
      indegree.set(neighbor, indegree.get(neighbor) - 1);
      if (indegree.get(neighbor) === 0) {
        queue.push(neighbor);
      }
    }
  }

  if (ordered.length !== nodeList.length) {
    throw new Error("cycle detected");
  }

  return ordered;
}

module.exports = {
  buildDependencyOrder,
};
