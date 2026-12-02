import { Router } from "express";
import { z } from "zod";
import { loginUser, registerUser } from "../services/authService.js";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  name: z.string().min(1).max(80).optional(),
});

export const authRouter = Router();

authRouter.post("/register", async (req, res, next) => {
  try {
    const body = credentialsSchema
      .extend({ name: z.string().min(1).max(80) })
      .parse(req.body);
    const result = await registerUser(body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

authRouter.post("/login", async (req, res, next) => {
  try {
    const body = credentialsSchema
      .pick({ email: true, password: true })
      .parse(req.body);
    const result = await loginUser(body);
    res.json(result);
  } catch (error) {
    next(error);
  }
});
