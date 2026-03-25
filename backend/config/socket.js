const jwt    = require('jsonwebtoken');
const logger = require('../utils/logger');

// Map of userId -> Set of socket ids
const onlineUsers = new Map();

const setupSocketIO = (io) => {

  // ── Authentication middleware ─────────────────────────────
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.userId;
    logger.info(`Socket connected: ${socket.id} (user: ${userId})`);

    // Track online status
    if (!onlineUsers.has(userId)) onlineUsers.set(userId, new Set());
    onlineUsers.get(userId).add(socket.id);
    io.emit('user:online', { userId });

    // ── Join personal notification room ────────────────────
    socket.join(`user:${userId}`);

    // ── Typing indicators ──────────────────────────────────
    socket.on('typing:start', ({ postId }) => {
      socket.to(`post:${postId}`).emit('typing:start', { userId, postId });
    });
    socket.on('typing:stop', ({ postId }) => {
      socket.to(`post:${postId}`).emit('typing:stop', { userId, postId });
    });

    // ── Join post room for live comment updates ─────────────
    socket.on('post:join', (postId) => {
      socket.join(`post:${postId}`);
    });
    socket.on('post:leave', (postId) => {
      socket.leave(`post:${postId}`);
    });

    // ── Disconnect ─────────────────────────────────────────
    socket.on('disconnect', () => {
      const sockets = onlineUsers.get(userId);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          onlineUsers.delete(userId);
          io.emit('user:offline', { userId });
        }
      }
      logger.info(`Socket disconnected: ${socket.id}`);
    });
  });
};

/**
 * Emit a real-time notification to a specific user.
 */
const emitToUser = (io, userId, event, data) => {
  io.to(`user:${userId}`).emit(event, data);
};

const isUserOnline = (userId) => onlineUsers.has(userId);

module.exports = { setupSocketIO, emitToUser, isUserOnline };
