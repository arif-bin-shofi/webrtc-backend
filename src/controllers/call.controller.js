// src/controllers/call.controller.js
import Call from '../models/call.model.js';
import User from '../models/user.model.js';
import { v4 as uuidv4 } from 'uuid';

// Initiate a call
export const initiateCall = async (req, res) => {
  try {
    const { receiverId, callType } = req.body;
    const callerId = req.user._id;

    const receiver = await User.findById(receiverId);
    if (!receiver) {
      return res.status(404).json({
        success: false,
        message: 'Receiver not found'
      });
    }

    const callId = uuidv4();

    const call = new Call({
      caller: callerId,
      receiver: receiverId,
      type: callType || 'audio',
      status: 'initiated',
      callId
    });

    await call.save();

    res.json({
      success: true,
      message: 'Call initiated',
      data: {
        callId,
        callType: call.type,
        receiver: {
          _id: receiver._id,
          name: receiver.name,
          profileImage: receiver.profileImage,
          isOnline: receiver.isOnline,
          socketId: receiver.socketId
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

export const getCallHistory = async (req, res) => {
  try {
    const userId = req.user._id;

    const calls = await Call.find({
      $or: [
        { caller: userId },
        { receiver: userId }
      ]
    })
      .populate('caller', 'name profileImage')
      .populate('receiver', 'name profileImage')
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({
      success: true,
      data: calls
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

export const endCall = async (req, res) => {
  try {
    const { callId, duration } = req.body;

    const call = await Call.findOne({ callId });

    if (!call) {
      return res.status(404).json({
        success: false,
        message: 'Call not found'
      });
    }

    call.status = 'completed';
    call.endTime = new Date();
    call.duration = duration || 0;

    await call.save();

    res.json({
      success: true,
      message: 'Call ended successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};