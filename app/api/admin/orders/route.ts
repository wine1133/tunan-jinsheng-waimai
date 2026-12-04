import { env } from "cloudflare:workers";
import { and, count, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "../../../../db";
import { orderItems, orders } from "../../../../db/schema";
import { fail, ok, parsePagination, requireAdmin } from "../../../../lib/api";
import { ensureSeeded } from "../../../../lib/seed";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await requireAdmin(request);
  if (!session) return fail("未登录", 401);
  await ensureSeeded(env.DB);
  const url = new URL(request.url);
  const { page, pageSize, offset } = parsePagination(url);
  const status = Number(url.searchParams.get("status") || 0);
  const keyword = (url.searchParams.get("keyword") || "").trim();
  const db = getDb();
  const conditions = [];
  if (status) conditions.push(eq(orders.status, status));
  if (keyword) conditions.push(eq(orders.number, keyword));
  const where = conditions.length ? and(...conditions) : undefined;
  const [rows, totalRows] = await Promise.all([
    db.select().from(orders).where(where).orderBy(desc(orders.id)).limit(pageSize).offset(offset),
    db.select({ value: count() }).from(orders).where(where),
  ]);
  const details = rows.length
    ? await db.select().from(orderItems).where(inArray(orderItems.orderId, rows.map((row) => row.id)))
    : [];
  return ok({
    records: rows.map((row) => ({ ...row, items: details.filter((item) => item.orderId === row.id) })),
    total: totalRows[0]?.value ?? 0,
    page,
    pageSize,
  });
}

export async function PATCH(request: Request) {
  const session = await requireAdmin(request);
  if (!session) return fail("未登录", 401);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const id = Number(body?.id);
  const status = Number(body?.status);
  if (!id || ![2, 3, 4, 5].includes(status)) return fail("订单状态不正确");
  const db = getDb();
  const current = await db.select().from(orders).where(eq(orders.id, id)).get();
  if (!current) return fail("订单不存在", 404);
  const update: Partial<typeof orders.$inferInsert> = { status };
  if (status === 5) update.cancelReason = String(body?.reason || "商家取消");
  if (status !== 1) update.checkoutTime = current.checkoutTime || new Date().toISOString();
  await db.update(orders).set(update).where(eq(orders.id, id));
  return ok({ id, status });
}
