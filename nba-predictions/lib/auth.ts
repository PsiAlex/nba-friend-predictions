import { SignJWT, jwtVerify } from "jose";
import { USERS, UserName } from "./teams";

const COOKIE_NAME = "nba_session";
const secretKey = () => {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET environment variable is not set.");
  }
  return new TextEncoder().encode(secret);
};

// Maps each user's name to the PIN environment variable that holds their PIN.
function pinEnvVar(name: UserName): string | undefined {
  const key = `PIN_${name.toUpperCase()}`;
  return process.env[key];
}

export function checkPin(name: string, pin: string): name is UserName {
  if (!USERS.includes(name as UserName)) return false;
  const expected = pinEnvVar(name as UserName);
  if (!expected) return false;
  return expected === pin;
}

export async function createSessionToken(name: UserName): Promise<string> {
  return new SignJWT({ name })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("180d")
    .sign(secretKey());
}

export async function verifySessionToken(
  token: string
): Promise<UserName | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey());
    const name = payload.name as string;
    if (USERS.includes(name as UserName)) return name as UserName;
    return null;
  } catch {
    return null;
  }
}

export const SESSION_COOKIE_NAME = COOKIE_NAME;
// Only this user is allowed to flag trades / reopen picks.
export const ADMIN_USER: UserName = "Alex";
