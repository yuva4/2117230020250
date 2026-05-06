const express = require("express");
const {
  sendEmailNotification,
  sendSmsNotification,
  sendPushNotification,
  getPriorityTop10,
} = require("../controllers/notificationController");

const router = express.Router();

router.post("/email", sendEmailNotification);
router.post("/sms", sendSmsNotification);
router.post("/push", sendPushNotification);
router.get("/priority-top10", getPriorityTop10);

module.exports = router;
