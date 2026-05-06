const express = require("express");
const cors = require("cors");
const Log = require("../logging-middleware/logger");
const vehicleRoutes = require("./routes/vehicleRoutes");
const schedulerRoutes = require("./routes/schedulerRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/vehicles", vehicleRoutes);
app.use("/api/schedule", schedulerRoutes);

app.get("/", async (_req, res) => {
  await Log("backend", "info", "route", "health check called");
  res.status(200).json({
    success: true,
    message: "Vehicle Maintenance Scheduler Running",
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, async () => {
  await Log("backend", "info", "service", `vehicle service started on port ${PORT}`);
});
