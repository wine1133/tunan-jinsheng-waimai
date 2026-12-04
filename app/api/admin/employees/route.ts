import { env } from "cloudflare:workers";
import { and, count, desc, eq, like, or } from "drizzle-orm";
import { getDb } from "../../../../db";
import { employees } from "../../../../db/schema";
import { fail, nowText, ok, parsePagination, requireAdmin } from "../../../../lib/api";
import { hashPassword } from "../../../../lib/auth";
import { ensureSeeded } from "../../../../lib/seed";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await requireAdmin(request);
  if (!session) return fail("未登录", 401);
  await ensureSeeded(env.DB);
  const url = new URL(request.url);
  const { page, pageSize, offset } = parsePagination(url);
  const keyword = (url.searchParams.get("keyword") || "").trim();
  const db = getDb();
  const where = keyword ? or(like(employees.name, `%${keyword}%`), like(employees.username, `%${keyword}%`)) : undefined;
  const [items, totalRows] = await Promise.all([
    db.select({
      id: employees.id,
      name: employees.name,
      username: employees.username,
      phone: employees.phone,
      sex: employees.sex,
      idNumber: employees.idNumber,
      status: employees.status,
      createTime: employees.createTime,
      updateTime: employees.updateTime,
    }).from(employees).where(where).orderBy(desc(employees.id)).limit(pageSize).offset(offset),
    db.select({ value: count() }).from(employees).where(where),
  ]);
  return ok({ records: items, total: totalRows[0]?.value ?? 0, page, pageSize });
}

export async function POST(request: Request) {
  const session = await requireAdmin(request);
  if (!session) return fail("未登录", 401);
  await ensureSeeded(env.DB);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const name = String(body?.name || "").trim();
  const username = String(body?.username || "").trim();
  const password = String(body?.password || "");
  const phone = String(body?.phone || "").trim();
  if (!name || !username || !password) return fail("姓名、用户名和密码不能为空");
  if (username.length < 3) return fail("用户名至少 3 个字符");
  if (password.length < 6) return fail("密码至少 6 位");
  if (phone && !/^1\d{10}$/.test(phone)) return fail("手机号格式不正确");
  const db = getDb();
  const exists = await db.select({ id: employees.id }).from(employees).where(eq(employees.username, username)).get();
  if (exists) return fail("用户名已存在");
  const now = nowText();
  const result = await db.insert(employees).values({
    name,
    username,
    password: await hashPassword(password),
    phone,
    sex: String(body?.sex || "1"),
    idNumber: String(body?.idNumber || ""),
    status: Number(body?.status ?? 1),
    createTime: now,
    updateTime: now,
    createUser: session.id,
    updateUser: session.id,
  }).returning({ id: employees.id });
  return ok(result[0]);
}

export async function PATCH(request: Request) {
  const session = await requireAdmin(request);
  if (!session) return fail("未登录", 401);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const id = Number(body?.id);
  if (!id) return fail("缺少员工 ID");
  const db = getDb();
  const current = await db.select().from(employees).where(eq(employees.id, id)).get();
  if (!current) return fail("员工不存在", 404);
  const username = String(body?.username ?? current.username).trim();
  if (username !== current.username) {
    const exists = await db.select({ id: employees.id }).from(employees).where(eq(employees.username, username)).get();
    if (exists) return fail("用户名已存在");
  }
  const update: Partial<typeof employees.$inferInsert> = {
    name: String(body?.name ?? current.name).trim(),
    username,
    phone: String(body?.phone ?? current.phone).trim(),
    sex: String(body?.sex ?? current.sex),
    idNumber: String(body?.idNumber ?? current.idNumber),
    status: Number(body?.status ?? current.status),
    updateTime: nowText(),
    updateUser: session.id,
  };
  if (body?.password) {
    const password = String(body.password);
    if (password.length < 6) return fail("密码至少 6 位");
    update.password = await hashPassword(password);
  }
  if (!update.name) return fail("姓名不能为空");
  await db.update(employees).set(update).where(eq(employees.id, id));
  return ok({ id });
}

export async function DELETE(request: Request) {
  const session = await requireAdmin(request);
  if (!session) return fail("未登录", 401);
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!id) return fail("缺少员工 ID");
  if (id === session.id) return fail("不能删除当前登录账号");
  if (id === 1) return fail("演示店长账号不可删除");
  const db = getDb();
  await db.delete(employees).where(eq(employees.id, id));
  return ok({ id });
}
