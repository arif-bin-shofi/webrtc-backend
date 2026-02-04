// src/routes/user.routes.js
import express from 'express';
import { getUsers, getProfile, updateProfile } from '../controllers/user.controller.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.use(auth);

router.get('/', getUsers);
router.get('/profile', getProfile);
router.put('/profile', updateProfile);

export default router;