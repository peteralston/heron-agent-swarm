function shortestPathLength(grid) {
  const rows = grid.length;
  const cols = grid[0].length;
  const start = [0, 0];
  const end = [rows - 1, cols - 1];

  if (grid[start[0]][start[1]] === 1 || grid[end[0]][end[1]] === 1) return -1;
  if (rows === 1 && cols === 1) return 0;

  const queue = [[start[0], start[1], 0]];
  const visited = new Set();
  visited.add(`${start[0]},${start[1]}`);
  const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]];

  while (queue.length > 0) {
    const [r, c, dist] = queue.shift();
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr === end[0] && nc === end[1]) return dist + 1;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === 0 && !visited.has(`${nr},${nc}`)) {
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
