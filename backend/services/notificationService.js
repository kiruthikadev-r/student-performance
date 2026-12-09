const Notification = require("../models/Notification");

async function notify(userId, type, message, link = "") {
  if (!userId) return null;
  return Notification.create({ user: userId, type, message, link });
}

module.exports = { notify };
