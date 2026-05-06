const Log = require("../../logging-middleware/logger");

const buildResponse = (channel, payload) => ({
  success: true,
  channel,
  message: `${channel} notification queued`,
  payload,
  timestamp: new Date().toISOString(),
});

exports.processEmail = async (payload) => {
  await Log("backend", "info", "service", "processing email notification request");
  return buildResponse("email", payload);
};

exports.processSms = async (payload) => {
  await Log("backend", "info", "service", "processing sms notification request");
  return buildResponse("sms", payload);
};

exports.processPush = async (payload) => {
  await Log("backend", "info", "service", "processing push notification request");
  return buildResponse("push", payload);
};
