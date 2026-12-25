const Notification = require('../models/Notification');

let ioInstance = null;

function setSocketIO(io) {
  ioInstance = io;
}

function getSocketIO() {
  return ioInstance;
}

/**
 * Persist a notification in MongoDB and push via Socket.IO in real time.
 */
async function createNotification({ recipient, type = 'system', title, message, link = '/dashboard' }) {
  try {
    const notification = await Notification.create({
      recipient,
      type,
      title,
      message,
      link,
    });

    if (ioInstance) {
      ioInstance.to(`user:${recipient.toString()}`).emit('notification:new', notification);
    }

    return notification;
  } catch (err) {
    // Do not break primary business flow if notification emit fails
    return null;
  }
}

module.exports = { setSocketIO, getSocketIO, createNotification };
