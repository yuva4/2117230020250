const axios = require("axios");
const Log = require("../../logging-middleware/logger");

const BASE_URL = "http://20.207.122.201/evaluation-service";

const getAuthHeaders = () => ({
  Authorization: `Bearer ${process.env.ACCESS_TOKEN || ""}`,
});

exports.fetchDepots = async () => {
  await Log("backend", "info", "service", "fetching depots from evaluation api");
  const response = await axios.get(`${BASE_URL}/depots`, {
    headers: getAuthHeaders(),
  });
  return response.data.depots || [];
};

exports.fetchVehicles = async () => {
  await Log("backend", "info", "service", "fetching vehicles from evaluation api");
  const response = await axios.get(`${BASE_URL}/vehicles`, {
    headers: getAuthHeaders(),
  });
  return response.data.vehicles || [];
};
