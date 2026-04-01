function mergeIntervals(intervals) {
  if (!intervals || intervals.length === 0) return [];
  
  const sorted = [];
  for (const [start, end] of intervals) {
    const entry = [start, end];
    let insertAt = sorted.length;
    while (insertAt > 0 && sorted[insertAt - 1][0] > start) {
      insertAt -= 1;
    }
    sorted.splice(insertAt, 0, entry);
  }
  const merged = [[sorted[0][0], sorted[0][1]]];
  
  for (let i = 1; i < sorted.length; i++) {
    const last = merged[merged.length - 1];
    const current = sorted[i];
    
    if (current[0] <= last[1]) {
      last[1] = Math.max(last[1], current[1]);
    } else {
      merged.push([current[0], current[1]]);
    }
  }
  
  return merged;
}

module.exports = {
  mergeIntervals,
};
