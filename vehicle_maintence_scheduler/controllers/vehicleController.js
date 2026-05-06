const Log = require("../../logging-middleware/logger");

const vehicles = [];

exports.getVehicles = async (_req, res) => {
  try {
    await Log("backend", "info", "controller", "fetching all local vehicles");

    res.status(200).json({
      success: true,
      count: vehicles.length,
      data: vehicles,
    });
  } catch (error) {
    await Log("backend", "error", "handler", error.message);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

exports.createVehicle = async (req, res) => {
  try {
    const vehicle = req.body;

    if (!vehicle.name || !vehicle.number || !vehicle.serviceDate) {
      await Log("backend", "error", "handler", "invalid vehicle payload");
      return res.status(400).json({
        success: false,
        message: "name, number and serviceDate are required",
      });
    }

    vehicles.push(vehicle);

    await Log("backend", "info", "service", "vehicle added successfully");

    res.status(201).json({
      success: true,
      data: vehicle,
    });
  } catch (error) {
    await Log("backend", "error", "handler", error.message);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};
