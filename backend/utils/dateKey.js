const dayjs = require("dayjs");

function todayKey(date = new Date()) {
  return dayjs(date).format("YYYY-MM-DD");
}

module.exports = { todayKey };
