import { env } from "cloudflare:workers";
import { and, asc, count, desc, eq, like, or } from "drizzle-orm";
import { getDb } from "../../../../db";
import { categories, dishes, setmeals } from "../../../../db/schema";
import { fail, nowText, ok, parsePagination, requireAdmin } from "../../../../lib/api";
import { ensureSeeded } from "../../../../lib/seed";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await requireAdmin(request);
  if (!session) return fail("未登录", 401);
  await ensureSeeded(env.DB);
  const url = new URL(request.url);
  const { page, pageSize, offset } = parsePagination(url);
  const keyword = (url.searchParams.get("keyword") || "").trim();
  const type = Number(url.searchParams.get("type") || 0);
  const db = getDb();
  const conditions = [];
  if (keyword) conditions.push(like(categories.name, `%${keyword}%`));
  if (type) conditions.push(eq(categories.type, type));
  const where = conditions.length ? and(...conditions) : undefined;
  const [items, totalRows] = await Promise.all([
    db.select().from(categories).where(where).orderBy(asc(categories.type), asc(categories.sort), desc(categories.id)).limit(pageSize).offset(offset),
    db.select({ value: count() }).from(categories).where(where),
  ]);
  return ok({ records: items, total: totalRows[0]?.value ?? 0, page, pageSize });
}

export async function POST(request: Request) {
  const session = await requireAdmin(request);
  if (!session) return fail("未登录", 401);
  await ensureSeeded(env.DB);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const name = String(body?.name || "").trim();
  const type = Number(body?.type || 1);
  if (!name) return fail("分类名称不能为空");
  if (![1, 2].includes(type)) return fail("分类类型不正确");
  const db = getDb();
  const exists = await db.select({ id: categories.id }).from(categories).where(eq(categories.name, name)).get();
  if (exists) return fail("分类名称已存在");
  const now = nowText();
  const result = await db.insert(categories).values({
    name,
    type,
    sort: Number(body?.sort ?? 0),
    status: Number(body?.status ?? 1),
    createTime: now,
    updateTime: now,
    createUser: session.id,
    updateUser: session.id,
  }).returning({ id: categories.id });
  return ok(result[0]);
}

export async function PATCH(request: Request) {
  const session = await requireAdmin(request);
  if (!session) return fail("未登录", 401);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const id = Number(body?.id);
  if (!id) return fail("缺少分类 ID");
  const db = getDb();
  const current = await db.select().from(categories).where(eq(categories.id, id)).get();
  if (!current) return fail("分类不存在", 404);
  const name = String(body?.name ?? current.name).trim();
  if (!name) return fail("分类名称不能为空");
  if (name !== current.name) {
    const exists = await db.select({ id: categories.id }).from(categories).where(eq(categories.name, name)).get();
    if (exists) return fail("分类名称已存在");
  }
  await db.update(categories).set({
    name,
    type: Number(body?.type ?? current.type),
    sort: Number(body?.sort ?? current.sort),
    status: Number(body?.status ?? current.status),
    updateTime: nowText(),
    updateUser: session.id,
  }).where(eq(categories.id, id));
  return ok({ id });
}

export async function DELETE(request: Request) {
  const session = await requireAdmin(request);
  if (!session) return fail("未登录", 401);
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!id) return fail("缺少分类 ID");
  const db = getDb();
  const [dishCount, setmealCount] = await Promise.all([
    db.select({ value: count() }).from(dishes).where(eq(dishes.categoryId, id)),
    db.select({ value: count() }).from(setmeals).where(eq(setmeals.categoryId, id)),
  ]);
  if ((dishCount[0]?.value ?? 0) > 0 || (setmealCount[0]?.value ?? 0) > 0) {
    return fail("当前分类关联了菜品或套餐，不能删除");
  }
  await db.delete(categories).where(eq(categories.id, id));
  return ok({ id });
}
