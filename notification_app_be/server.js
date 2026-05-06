const express = require("express");
const cors = require("cors");
const Log = require("../logging-middleware/logger");
const notificationRoutes = require("./routes/notificationRoutes");

const app = express();

app.use(cors());
app.use(express.json());

// Assessment expects notification APIs at root paths like POST /email, POST /sms, POST /push.
app.use("/", notificationRoutes);

app.get("/", async (_req, res) => {
  await Log("backend", "info", "route", "notification health check called");
  res.status(200).json({
    success: true,
    message: "Notification backend running",
  });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, async () => {
  await Log("backend", "info", "service", `notification service started on port ${PORT}`);
});
