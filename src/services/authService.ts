import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { signToken } from "../middleware/auth.js";
import { AppError } from "../utils/errors.js";

const BCRYPT_ROUNDS = 12;
const DUMMY_PASSWORD_HASH =
  "$2b$12$Ug9iq9S/9//uUBT8XFLNM.MB74X3mNiZWwviL6qPiddsGBxxLdfsS";

export async function registerUser(input: {
  email: string;
  password: string;
  name: string;
}) {
  const email = input.email.toLowerCase().trim();
  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw new AppError(409, "Email already registered", "EMAIL_TAKEN");
  }
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const user = await User.create({
    email,
    passwordHash,
    name: input.name.trim(),
  });
  const token = signToken({ userId: user._id.toString(), email: user.email });
  return {
    token,
    user: { id: user._id.toString(), email: user.email, name: user.name },
  };
}

export async function loginUser(input: { email: string; password: string }) {
  const email = input.email.toLowerCase().trim();
  const user = await User.findOne({ email });
  const passwordHash = user?.passwordHash ?? DUMMY_PASSWORD_HASH;
  const ok = await bcrypt.compare(input.password, passwordHash);
  if (!user || !ok) {
    throw new AppError(401, "Invalid credentials", "INVALID_CREDENTIALS");
  }
  const token = signToken({ userId: user._id.toString(), email: user.email });
  return {
    token,
    user: { id: user._id.toString(), email: user.email, name: user.name },
  };
}
