// src/routes/call.routes.js
import express from 'express';
import { initiateCall, getCallHistory, endCall } from '../controllers/call.controller.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.use(auth);

router.post('/initiate', initiateCall);
router.get('/history', getCallHistory);
router.post('/end', endCall);

export default router;