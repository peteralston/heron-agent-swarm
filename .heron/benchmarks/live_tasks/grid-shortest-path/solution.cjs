function shortestPathLength(grid) {
  const rows = grid.length;
  const cols = grid[0].length;

  if (grid[0][0] === 1) return -1;
  if (rows === 1 && cols === 1) return 0;

  const queue = [[0, 0, 0]];
  const visited = new Set();
  visited.add("0,0");

  const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]];

  while (queue.length > 0) {
    const [r, c, dist] = queue.shift();

    if (r === rows - 1 && c === cols - 1) return dist;

    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      const key = `${nr},${nc}`;

      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && 
          grid[nr][nc] === 0 && !visited.has(key)) {
        visited.add(key);
        queue.push([nr, nc, dist + 1]);
      }
    }
  }

  return -1;
}

module.exports = {
  shortestPathLength,
};
