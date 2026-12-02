import { Router } from "express";
import { z } from "zod";
import { loginUser, registerUser } from "../services/authService.js";
import { passwordSchema } from "../utils/validators.js";

const registerSchema = z.object({
  email: z.email().max(254),
  password: passwordSchema,
  name: z.string().min(1).max(80),
});

const loginSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(128),
});

export const authRouter = Router();

authRouter.post("/register", async (req, res, next) => {
  try {
    const body = registerSchema.parse(req.body);
    const result = await registerUser(body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

authRouter.post("/login", async (req, res, next) => {
  try {
    const body = loginSchema.parse(req.body);
    const result = await loginUser(body);
    res.json(result);
  } catch (error) {
    next(error);
  }
});
