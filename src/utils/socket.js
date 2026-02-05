// src/utils/socket.js
import { Server } from 'socket.io';
import User from '../models/user.model.js';

let io;

export const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  global.io = io;

  io.on('connection', (socket) => {
    console.log('New client connected:', socket.id);

    socket.on('user-online', async (userId) => {
      try {
        await User.findByIdAndUpdate(userId, {
          isOnline: true,
          socketId: socket.id,
          lastSeen: new Date()
        });

        socket.broadcast.emit('user-status-changed', {
          userId,
          isOnline: true,
          socketId: socket.id
        });
      } catch (error) {
        console.error('Error updating user online status:', error);
      }
    });

    socket.on('user-offline', async (userId) => {
      try {
        await User.findByIdAndUpdate(userId, {
          isOnline: false,
          socketId: '',
          lastSeen: new Date()
        });

        socket.broadcast.emit('user-status-changed', {
          userId,
          isOnline: false,
          socketId: ''
        });
      } catch (error) {
        console.error('Error updating user offline status:', error);
      }
    });

    socket.on('call-initiate', (data) => {
      const { receiverSocketId, callData } = data;
      io.to(receiverSocketId).emit('incoming-call', callData);
    });

    socket.on('call-accepted', (data) => {
      const { callerSocketId, callData } = data;
      io.to(callerSocketId).emit('call-accepted', callData);
    });

    socket.on('call-rejected', (data) => {
      const { callerSocketId, callData } = data;
      io.to(callerSocketId).emit('call-rejected', callData);
    });

    socket.on('call-ended', (data) => {
      const { otherUserSocketId } = data;
      if (otherUserSocketId) {
        io.to(otherUserSocketId).emit('call-ended');
      }
    });

    socket.on('offer', (data) => {
      const { to, offer } = data;
      io.to(to).emit('offer', { from: socket.id, offer });
    });

    socket.on('answer', (data) => {
      const { to, answer } = data;
      io.to(to).emit('answer', { from: socket.id, answer });
    });

    socket.on('ice-candidate', (data) => {
      const { to, candidate } = data;
      io.to(to).emit('ice-candidate', { from: socket.id, candidate });
    });

    socket.on('disconnect', async () => {
      console.log('Client disconnected:', socket.id);

      try {
        await User.findOneAndUpdate(
          { socketId: socket.id },
          {
            isOnline: false,
            socketId: '',
            lastSeen: new Date()
          }
        );

        socket.broadcast.emit('user-disconnected', { socketId: socket.id });
      } catch (error) {
        console.error('Error handling disconnect:', error);
      }
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) {
    throw new Error('Socket.io not initialized');
  }
  return io;
};