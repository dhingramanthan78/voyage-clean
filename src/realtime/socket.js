import { Server as SocketIOServer } from 'socket.io';
import { verifyToken } from '../lib/crypto.js';

const AUTH_COOKIE_NAME = process.env.AUTH_COOKIE_NAME || 'voyage_auth';

function parseCookieHeader(cookieHeader) {
  const raw = String(cookieHeader || '');
  return raw.split(';').reduce((acc, chunk) => {
    const [k, ...rest] = chunk.split('=');
    if (!k) return acc;
    acc[k.trim()] = decodeURIComponent(rest.join('=').trim());
    return acc;
  }, {});
}

function getSocketToken(socket) {
  const authToken = socket.handshake?.auth?.token;
  if (authToken) return authToken;
  const cookies = parseCookieHeader(socket.handshake?.headers?.cookie);
  return cookies[AUTH_COOKIE_NAME] || null;
}

export function createSocketServer(httpServer) {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true,
      credentials: true
    }
  });

  io.use((socket, next) => {
    const token = getSocketToken(socket);
    if (!token) {
      socket.user = null;
      return next();
    }
    try {
      socket.user = verifyToken(token);
      return next();
    } catch {
      return next(new Error('Unauthorized socket token'));
    }
  });

  io.on('connection', (socket) => {
    if (socket.user?.email) {
      socket.join(`user:${String(socket.user.email).toLowerCase()}`);
    }
    if (socket.user?.sub) {
      socket.join(`user-id:${String(socket.user.sub)}`);
    }
    socket.join('role:admin');

    socket.emit('server:welcome', {
      message: 'Connected to Voyage real-time server',
      socketId: socket.id,
      user: socket.user || null
    });

    socket.on('chat:join', (roomName) => {
      socket.join(roomName);
      io.to(roomName).emit('chat:event', { type: 'join', room: roomName, socketId: socket.id });
    });

    socket.on('chat:message', ({ room, text }) => {
      io.to(room).emit('chat:event', {
        type: 'message',
        room,
        text,
        socketId: socket.id,
        at: new Date().toISOString()
      });
    });
  });

  return io;
}

