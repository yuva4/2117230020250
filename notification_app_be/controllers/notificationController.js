const Log = require("../../logging-middleware/logger");
const {
  processEmail,
  processSms,
  processPush,
} = require("../services/notificationService");
const { getTopPriorityNotifications } = require("../services/priorityInbox");

const validatePayload = (payload) => payload?.studentId && payload?.message;

exports.sendEmailNotification = async (req, res) => {
  try {
    if (!validatePayload(req.body)) {
      await Log("backend", "error", "handler", "invalid email payload");
      return res.status(400).json({
        success: false,
        message: "studentId and message are required",
      });
    }

    const result = await processEmail(req.body);
    return res.status(200).json(result);
  } catch (error) {
    await Log("backend", "fatal", "handler", error.message);
    return res.status(500).json({ success: false, message: "Email notification failed" });
  }
};

exports.sendSmsNotification = async (req, res) => {
  try {
    if (!validatePayload(req.body)) {
      await Log("backend", "error", "handler", "invalid sms payload");
      return res.status(400).json({
        success: false,
        message: "studentId and message are required",
      });
    }

    const result = await processSms(req.body);
    return res.status(200).json(result);
  } catch (error) {
    await Log("backend", "fatal", "handler", error.message);
    return res.status(500).json({ success: false, message: "SMS notification failed" });
  }
};

exports.sendPushNotification = async (req, res) => {
  try {
    if (!validatePayload(req.body)) {
      await Log("backend", "error", "handler", "invalid push payload");
      return res.status(400).json({
        success: false,
        message: "studentId and message are required",
      });
    }

    const result = await processPush(req.body);
    return res.status(200).json(result);
  } catch (error) {
    await Log("backend", "fatal", "handler", error.message);
    return res.status(500).json({ success: false, message: "Push notification failed" });
  }
};

exports.getPriorityTop10 = async (_req, res) => {
  try {
    const top10 = await getTopPriorityNotifications(10);
    return res.status(200).json({
      success: true,
      notifications: top10,
    });
  } catch (error) {
    await Log("backend", "fatal", "handler", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to compute priority inbox",
    });
  }
};
