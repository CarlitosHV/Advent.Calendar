import bcrypt from "bcryptjs";
import { customAlphabet } from "nanoid";

const generateCode = customAlphabet("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", 8);
const generateSlug = customAlphabet("abcdefghijklmnopqrstuvwxyz0123456789", 10);
const BCRYPT_ROUNDS = 12;

export function createAccessCode(): string {
  return generateCode();
}

export function createShareSlug(): string {
  return generateSlug();
}

export async function hashAccessCode(code: string): Promise<string> {
  return bcrypt.hash(code.toUpperCase(), BCRYPT_ROUNDS);
}

export async function verifyAccessCode(
  code: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(code.toUpperCase(), hash);
}
