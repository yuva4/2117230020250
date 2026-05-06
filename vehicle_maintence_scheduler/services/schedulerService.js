const Log = require("../../logging-middleware/logger");

const solveKnapsack = async (tasks, maxHours) => {
  const n = tasks.length;
  const W = Number(maxHours);
  const dp = Array.from({ length: n + 1 }, () => Array(W + 1).fill(0));

  for (let i = 1; i <= n; i += 1) {
    const duration = Number(tasks[i - 1].Duration);
    const impact = Number(tasks[i - 1].Impact);

    for (let w = 0; w <= W; w += 1) {
      if (duration <= w) {
        dp[i][w] = Math.max(dp[i - 1][w], dp[i - 1][w - duration] + impact);
      } else {
        dp[i][w] = dp[i - 1][w];
      }
    }
  }

  const selectedTasks = [];
  let w = W;
  for (let i = n; i > 0; i -= 1) {
    if (dp[i][w] !== dp[i - 1][w]) {
      selectedTasks.push(tasks[i - 1]);
      w -= Number(tasks[i - 1].Duration);
    }
  }

  const orderedTasks = selectedTasks.reverse();
  const totalDuration = orderedTasks.reduce((sum, task) => sum + Number(task.Duration), 0);
  const totalImpact = orderedTasks.reduce((sum, task) => sum + Number(task.Impact), 0);

  await Log("backend", "info", "service", "knapsack optimization completed");

  return {
    mechanicHours: W,
    totalDuration,
    totalImpact,
    selectedCount: orderedTasks.length,
    tasks: orderedTasks,
  };
};

module.exports = { solveKnapsack };
