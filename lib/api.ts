import { NextResponse } from "next/server";
import { getAdminSession } from "./auth";

export function ok<T>(data: T, message = "success") {
  return NextResponse.json({ code: 1, data, msg: message });
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ code: 0, msg: message }, { status });
}

export async function requireAdmin(request: Request) {
  const session = await getAdminSession(request);
  if (!session) return null;
  return session;
}

export function parsePagination(url: URL) {
  const page = Math.max(1, Number(url.searchParams.get("page") || 1));
  const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get("pageSize") || 10)));
  return { page, pageSize, offset: (page - 1) * pageSize };
}

export function safeNumber(value: unknown, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function nowText() {
  return new Date().toISOString().slice(0, 19).replace("T", " ");
}
