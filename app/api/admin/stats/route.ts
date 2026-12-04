import { env } from "cloudflare:workers";
import { count, desc, eq, inArray, sum } from "drizzle-orm";
import { getDb } from "../../../../db";
import { categories, dishes, employees, orderItems, orders, setmeals } from "../../../../db/schema";
import { fail, ok, requireAdmin } from "../../../../lib/api";
import { ensureSeeded } from "../../../../lib/seed";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await requireAdmin(request);
  if (!session) return fail("未登录", 401);
  await ensureSeeded(env.DB);
  const db = getDb();
  const [dishCount, setmealCount, employeeCount, orderCount, pendingCount, categoryCount, revenueRows, recent] = await Promise.all([
    db.select({ value: count() }).from(dishes).where(eq(dishes.status, 1)),
    db.select({ value: count() }).from(setmeals).where(eq(setmeals.status, 1)),
    db.select({ value: count() }).from(employees),
    db.select({ value: count() }).from(orders),
    db.select({ value: count() }).from(orders).where(eq(orders.status, 2)),
    db.select({ value: count() }).from(categories),
    db.select({ value: sum(orders.amount) }).from(orders),
    db.select().from(orders).orderBy(desc(orders.id)).limit(6),
  ]);
  const recentItems = recent.length
    ? await db.select().from(orderItems).where(inArray(orderItems.orderId, recent.map((row) => row.id)))
    : [];
  return ok({
    dishes: dishCount[0]?.value ?? 0,
    setmeals: setmealCount[0]?.value ?? 0,
    employees: employeeCount[0]?.value ?? 0,
    orders: orderCount[0]?.value ?? 0,
    pending: pendingCount[0]?.value ?? 0,
    categories: categoryCount[0]?.value ?? 0,
    revenue: Number(revenueRows[0]?.value ?? 0),
    recent: recent.map((row) => ({ ...row, items: recentItems.filter((item) => item.orderId === row.id) })),
  });
}
