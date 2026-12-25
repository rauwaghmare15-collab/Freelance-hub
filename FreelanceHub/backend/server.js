require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

const connectDB = require('./config/db');
const app = require('./app');
const logger = require('./utils/logger');
const { setSocketIO } = require('./services/notificationService');

const PORT = process.env.PORT || 5000;

async function startServer() {
  await connectDB();

  const server = http.createServer(app);

  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Authenticate Socket.IO connections with JWT
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Authentication token required'));
    }
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      socket.userRole = decoded.role;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    // Join personal notification room
    socket.join(`user:${socket.userId}`);

    socket.on('chat:join', (chatId) => {
      if (chatId) socket.join(`chat:${chatId}`);
    });

    socket.on('chat:leave', (chatId) => {
      if (chatId) socket.leave(`chat:${chatId}`);
    });

    socket.on('chat:typing', ({ chatId, isTyping }) => {
      if (chatId) {
        socket.to(`chat:${chatId}`).emit('chat:typing', {
          chatId,
          userId: socket.userId,
          isTyping,
        });
      }
    });
  });

  setSocketIO(io);

  server.listen(PORT, () => {
    logger.info(`FreelanceHub (SB Works) server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  logger.error(`Failed to start server: ${err.message}`, { stack: err.stack });
  process.exit(1);
});
