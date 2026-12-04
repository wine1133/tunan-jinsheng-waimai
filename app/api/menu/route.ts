import { getDb } from "../../../db";
import { and, asc, eq } from "drizzle-orm";
import { categories, dishes, setmeals } from "../../../db/schema";
import { ensureSeeded } from "../../../lib/seed";
import { ok } from "../../../lib/api";
import { env } from "cloudflare:workers";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeeded(env.DB);
  const db = getDb();
  const [categoryRows, dishRows, setmealRows] = await Promise.all([
    db.select().from(categories).where(eq(categories.status, 1)).orderBy(asc(categories.type), asc(categories.sort)),
    db.select().from(dishes).where(and(eq(dishes.status, 1))).orderBy(asc(dishes.sort), asc(dishes.id)),
    db.select().from(setmeals).where(eq(setmeals.status, 1)).orderBy(asc(setmeals.sort), asc(setmeals.id)),
  ]);

  return ok({
    categories: categoryRows,
    dishes: dishRows,
    setmeals: setmealRows,
    shop: {
      name: "兔南今生外卖",
      notice: "今日现做 · 预计 28 分钟送达",
      deliveryFee: 300,
      minOrder: 0,
      discountThreshold: 4900,
      discountAmount: 800,
    },
  });
}
