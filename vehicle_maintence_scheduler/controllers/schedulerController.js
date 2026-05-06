const Log = require("../../logging-middleware/logger");
const { fetchDepots, fetchVehicles } = require("../services/evaluationApiService");
const { solveKnapsack } = require("../services/schedulerService");

exports.getScheduleForDepot = async (req, res) => {
  try {
    const depotId = Number(req.params.id);

    await Log("backend", "info", "controller", `schedule requested for depot ${depotId}`);

    const [depots, vehicles] = await Promise.all([fetchDepots(), fetchVehicles()]);
    const depot = depots.find((item) => Number(item.ID) === depotId);

    if (!depot) {
      await Log("backend", "error", "handler", `depot not found: ${depotId}`);
      return res.status(404).json({
        success: false,
        message: "Depot not found",
      });
    }

    const plan = await solveKnapsack(vehicles, depot.MechanicHours);

    return res.status(200).json({
      success: true,
      depot,
      plan,
    });
  } catch (error) {
    await Log("backend", "fatal", "handler", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to generate schedule",
    });
  }
};

exports.getScheduleForAllDepots = async (_req, res) => {
  try {
    await Log("backend", "info", "controller", "schedule requested for all depots");

    const [depots, vehicles] = await Promise.all([fetchDepots(), fetchVehicles()]);

    const schedules = [];
    for (const depot of depots) {
      const plan = await solveKnapsack(vehicles, depot.MechanicHours);
      schedules.push({
        depot,
        plan,
      });
    }

    return res.status(200).json({
      success: true,
      count: schedules.length,
      data: schedules,
    });
  } catch (error) {
    await Log("backend", "fatal", "handler", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to generate schedules",
    });
  }
};
