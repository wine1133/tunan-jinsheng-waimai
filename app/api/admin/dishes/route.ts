import { env } from "cloudflare:workers";
import { and, asc, count, desc, eq, like } from "drizzle-orm";
import { getDb } from "../../../../db";
import { categories, dishes } from "../../../../db/schema";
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
  const categoryId = Number(url.searchParams.get("categoryId") || 0);
  const db = getDb();
  const conditions = [];
  if (keyword) conditions.push(like(dishes.name, `%${keyword}%`));
  if (categoryId) conditions.push(eq(dishes.categoryId, categoryId));
  const where = conditions.length ? and(...conditions) : undefined;
  const [items, totalRows, categoryRows] = await Promise.all([
    db.select().from(dishes).where(where).orderBy(asc(dishes.sort), desc(dishes.id)).limit(pageSize).offset(offset),
    db.select({ value: count() }).from(dishes).where(where),
    db.select().from(categories).where(eq(categories.type, 1)).orderBy(asc(categories.sort)),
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
  if (!name) return fail("菜品名称不能为空");
  if (!categoryId) return fail("请选择分类");
  if (!Number.isFinite(price) || price <= 0) return fail("请输入正确的价格");
  const now = nowText();
  const db = getDb();
  const result = await db.insert(dishes).values({
    name,
    categoryId,
    price,
    image: String(body?.image || ""),
    description: String(body?.description || ""),
    status: Number(body?.status ?? 1),
    sort: Number(body?.sort ?? 0),
    sales: Number(body?.sales ?? 0),
    tag: String(body?.tag || ""),
    createTime: now,
    updateTime: now,
    createUser: session.id,
    updateUser: session.id,
  }).returning({ id: dishes.id });
  return ok(result[0]);
}

export async function PATCH(request: Request) {
  const session = await requireAdmin(request);
  if (!session) return fail("未登录", 401);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const id = Number(body?.id);
  if (!id) return fail("缺少菜品 ID");
  const db = getDb();
  const current = await db.select().from(dishes).where(eq(dishes.id, id)).get();
  if (!current) return fail("菜品不存在", 404);
  const price = body?.price !== undefined ? Math.round(Number(body.price)) : current.price;
  if (!Number.isFinite(price) || price <= 0) return fail("请输入正确的价格");
  await db.update(dishes).set({
    name: String(body?.name ?? current.name).trim(),
    categoryId: Number(body?.categoryId ?? current.categoryId),
    price,
    image: String(body?.image ?? current.image),
    description: String(body?.description ?? current.description),
    status: Number(body?.status ?? current.status),
    sort: Number(body?.sort ?? current.sort),
    tag: String(body?.tag ?? current.tag),
    updateTime: nowText(),
    updateUser: session.id,
  }).where(eq(dishes.id, id));
  return ok({ id });
}

export async function DELETE(request: Request) {
  const session = await requireAdmin(request);
  if (!session) return fail("未登录", 401);
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!id) return fail("缺少菜品 ID");
  const db = getDb();
  await db.update(dishes).set({ status: 0, updateTime: nowText(), updateUser: session.id }).where(eq(dishes.id, id));
  return ok({ id });
}
