function mergeIntervals(intervals) {
  // Create a deep copy of the intervals to avoid mutating the caller input
  // We only need a shallow copy of the outer array and the inner arrays since they are small pairs
  const sortedIntervals = intervals
    .map((interval) => [...interval])
    .sort((a, b) => a[0] - b[0]);

  if (sortedIntervals.length === 0) {
    return [];
  }

  const merged = [];
  let currentInterval = sortedIntervals[0];

  for (let i = 1; i < sortedIntervals.length; i++) {
    const nextInterval = sortedIntervals[i];

    // If the intervals overlap or touch, merge them
    if (nextInterval[0] <= currentInterval[1]) {
      currentInterval[1] = Math.max(currentInterval[1], nextInterval[1]);
    } else {
      merged.push(currentInterval);
      currentInterval = nextInterval;
    }
  }

  merged.push(currentInterval);
  return merged;
}

module.exports = {
  mergeIntervals,
};
