const axios = require("axios");
const Log = require("../../logging-middleware/logger");

const BASE_URL = "http://20.207.122.201/evaluation-service";
const typeWeight = {
  Placement: 3,
  Result: 2,
  Event: 1,
};

const parseTimestamp = (ts) => {
  
  if (!ts) return new Date(NaN);
  return new Date(String(ts).replace(" ", "T"));
};

const computeScore = (notification, now) => {
  const weight = typeWeight[notification.Type] || 0;
  const ts = parseTimestamp(notification.Timestamp);
  const tsMs = ts.getTime();

  // If timestamp parsing fails, fall back to "very old" so it ranks below valid timestamps.
  if (Number.isNaN(tsMs)) return weight * 100000 - 1e12;

  const ageInMinutes = Math.max(
    1,
    Math.floor((now.getTime() - tsMs) / 60000)
  );
  return weight * 100000 - ageInMinutes;
};

const getAuthHeaders = () => ({
  Authorization: `Bearer ${process.env.ACCESS_TOKEN || ""}`,
});

const fetchNotifications = async () => {
  await Log("backend", "info", "service", "fetching notifications from evaluation api");
  const response = await axios.get(`${BASE_URL}/notifications`, {
    headers: getAuthHeaders(),
  });
  return response.data.notifications || [];
};

const getTopPriorityNotifications = async (topN = 10) => {
  const notifications = await fetchNotifications();
  const now = new Date();

  const ranked = notifications
    .map((notification) => ({
      ...notification,
      score: computeScore(notification, now),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topN);

  await Log("backend", "info", "service", `computed top ${topN} priority notifications`);

  // Return ranked notifications in the same shape as the evaluation API.
  return ranked.map(({ score: _score, ...rest }) => rest);
};

module.exports = { getTopPriorityNotifications };
