const axios = require("axios");
const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, ".env") });

const LOG_URL = "http://20.207.122.201/evaluation-service/logs";

const Log = async (stack, level, packageName, message) => {
  try {
    const token = process.env.ACCESS_TOKEN;

    if (!token) {
      return {
        success: false,
        message: "ACCESS_TOKEN missing in logging-middleware/.env",
      };
    }

    const response = await axios.post(
      LOG_URL,
      {
        stack,
        level,
        package: packageName,
        message,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    return { success: true, data: response.data };
  } catch (error) {
    return {
      success: false,
      message: error.response?.data?.message || error.message,
    };
  }
};

module.exports = Log;
