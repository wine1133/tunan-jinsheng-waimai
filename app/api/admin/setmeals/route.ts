import { env } from "cloudflare:workers";
import { and, asc, count, desc, eq, like } from "drizzle-orm";
import { getDb } from "../../../../db";
import { categories, setmeals } from "../../../../db/schema";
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
  const db = getDb();
  const where = keyword ? and(like(setmeals.name, `%${keyword}%`)) : undefined;
  const [items, totalRows, categoryRows] = await Promise.all([
    db.select().from(setmeals).where(where).orderBy(asc(setmeals.sort), desc(setmeals.id)).limit(pageSize).offset(offset),
    db.select({ value: count() }).from(setmeals).where(where),
    db.select().from(categories).where(eq(categories.type, 2)).orderBy(asc(categories.sort)),
  ]);
  return ok({ records: items, total: totalRows[0]?.value ?? 0, page, pageSize, categories: categoryRows });
}

export async function POST(request: Request) {
  const session = await requireAdmin(request);
  if (!session) return fail("未登录", 401);
  await ensureSeeded(env.DB);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const name = String(body?.name || "").trim();
  const categoryId = Number(body?.categoryId);
  const price = Math.round(Number(body?.price));
  if (!name || !categoryId || !Number.isFinite(price) || price <= 0) return fail("请完整填写套餐信息");
  const now = nowText();
  const db = getDb();
  const result = await db.insert(setmeals).values({
    name, categoryId, price,
    image: String(body?.image || ""),
    description: String(body?.description || ""),
    status: Number(body?.status ?? 1),
    sort: Number(body?.sort ?? 0),
    createTime: now, updateTime: now, createUser: session.id, updateUser: session.id,
  }).returning({ id: setmeals.id });
  return ok(result[0]);
}

export async function PATCH(request: Request) {
  const session = await requireAdmin(request);
  if (!session) return fail("未登录", 401);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const id = Number(body?.id);
  if (!id) return fail("缺少套餐 ID");
  const db = getDb();
  const current = await db.select().from(setmeals).where(eq(setmeals.id, id)).get();
  if (!current) return fail("套餐不存在", 404);
  const price = body?.price !== undefined ? Math.round(Number(body.price)) : current.price;
  await db.update(setmeals).set({
    name: String(body?.name ?? current.name).trim(),
    categoryId: Number(body?.categoryId ?? current.categoryId),
    price,
    image: String(body?.image ?? current.image),
    description: String(body?.description ?? current.description),
    status: Number(body?.status ?? current.status),
    sort: Number(body?.sort ?? current.sort),
    updateTime: nowText(),
    updateUser: session.id,
  }).where(eq(setmeals.id, id));
  return ok({ id });
}

export async function DELETE(request: Request) {
  const session = await requireAdmin(request);
  if (!session) return fail("未登录", 401);
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!id) return fail("缺少套餐 ID");
  const db = getDb();
  await db.update(setmeals).set({ status: 0, updateTime: nowText(), updateUser: session.id }).where(eq(setmeals.id, id));
  return ok({ id });
}
