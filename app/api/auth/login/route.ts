import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { getDb } from "../../../../db";
import { employees } from "../../../../db/schema";
import { fail, ok } from "../../../../lib/api";
import { createSessionToken, sessionCookie, verifyPassword } from "../../../../lib/auth";
import { ensureSeeded } from "../../../../lib/seed";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  await ensureSeeded(env.DB);
  const body = (await request.json().catch(() => null)) as { username?: string; password?: string } | null;
  const username = body?.username?.trim();
  const password = body?.password || "";
  if (!username || !password) return fail("请输入用户名和密码");
  const db = getDb();
  const user = await db.select().from(employees).where(eq(employees.username, username)).get();
  if (!user || !(await verifyPassword(password, user.password))) return fail("用户名或密码错误", 401);
  if (user.status !== 1) return fail("该员工账号已被禁用", 403);
  const response = ok({ id: user.id, name: user.name, username: user.username, phone: user.phone });
  const token = await createSessionToken(user);
  response.cookies.set(sessionCookie.name, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: new URL(request.url).protocol === "https:",
    path: "/",
    maxAge: sessionCookie.maxAge,
  });
  return response;
}
