const express = require("express");
const {
  getScheduleForDepot,
  getScheduleForAllDepots,
} = require("../controllers/schedulerController");

const router = express.Router();

router.get("/depot/:id", getScheduleForDepot);
router.get("/all", getScheduleForAllDepots);

module.exports = router;
