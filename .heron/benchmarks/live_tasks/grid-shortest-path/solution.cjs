/**
 * Implementation of the shortest path algorithm in a grid.
 * Uses Breadth-First Search (BFS) to ensure the shortest path is found.
 */

function shortestPathLength(grid) {
  if (!grid || grid.length === 0 || grid[0].length === 0) {
    return -1;
  }

  const rows = grid.length;
  const cols = grid[0].length;

  // Boundary condition: starting or ending cell is blocked
  if (grid[0][0] === 1 || grid[rows - 1][cols - 1] === 1) {
    return -1;
  }

  // Edge case: single cell grid that is not blocked
  if (rows === 1 && cols === 1) {
    return 0;
  }

  const queue = [[0, 0, 0]]; // [row, col, distance]
  const visited = new Set();
  visited.add("0,0");

  const directions = [
    [0, 1],  // right
    [1, 0],  // down
    [0, -1], // left
    [-1, 0], // up
  ];

  while (queue.length > 0) {
    const [r, c, dist] = queue.shift();

    if (r === rows - 1 && c === cols - 1) {
      return dist;
    }

    for (const [dr, dc] of directions) {
      const nr = r + dr;
      const nc = c + dc;

      if (
        nr >= 0 &&
        nr < rows &&
        nc >= 0 &&
        nc < cols &&
        grid[nr][nc] === 0 &&
        !visited.has(`${nr},${nc}`)
      ) {
        visited.add(`${nr},${nc}`);
        queue.push([nr, nc, dist + 1]);
      }
    }
  }

  return -1;
}

module.exports = {
  shortestPathLength,
};
