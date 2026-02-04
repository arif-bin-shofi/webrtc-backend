// src/routes/auth.routes.js
import express from "express";
import { register, login, logout } from "../controllers/auth.controller.js";
import auth from "../middleware/auth.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", auth, logout);

export default router;
