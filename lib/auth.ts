import { env } from "cloudflare:workers";

export type AdminSession = {
  id: number;
  name: string;
  username: string;
  exp: number;
};

const encoder = new TextEncoder();
const DEFAULT_SECRET = "tunan-jinsheng-2026-demo-session-key";
const SESSION_COOKIE = "tunan_admin";

function b64url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromB64url(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function secret() {
  return (env as unknown as { SESSION_SECRET?: string }).SESSION_SECRET || DEFAULT_SECRET;
}

async function hmac(value: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(value))));
}

function constantTimeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let index = 0; index < a.length; index += 1) {
    result |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return result === 0;
}

export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iterations = 120000;
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    key,
    256,
  );
  return `pbkdf2$${iterations}$${b64url(salt)}$${b64url(new Uint8Array(bits))}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [algorithm, iterationText, saltText, hashText] = stored.split("$");
  if (algorithm !== "pbkdf2" || !iterationText || !saltText || !hashText) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: fromB64url(saltText),
      iterations: Number(iterationText),
    },
    key,
    256,
  );
  return constantTimeEqual(b64url(new Uint8Array(bits)), hashText);
}

export async function createSessionToken(user: { id: number; name: string; username: string }) {
  const payload: AdminSession = {
    id: user.id,
    name: user.name,
    username: user.username,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 12,
  };
  const encoded = b64url(encoder.encode(JSON.stringify(payload)));
  return `${encoded}.${await hmac(encoded)}`;
}

export async function verifySessionToken(token?: string | null) {
  if (!token) return null;
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;
  const expected = await hmac(encoded);
  if (!constantTimeEqual(expected, signature)) return null;
  try {
    const decoded = JSON.parse(new TextDecoder().decode(fromB64url(encoded))) as AdminSession;
    if (!decoded?.id || decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

export function getCookie(request: Request, name: string) {
  const raw = request.headers.get("cookie") || "";
  for (const part of raw.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

export async function getAdminSession(request: Request) {
  return verifySessionToken(getCookie(request, SESSION_COOKIE));
}

export const sessionCookie = {
  name: SESSION_COOKIE,
  maxAge: 60 * 60 * 12,
};
