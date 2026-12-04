import { env } from "cloudflare:workers";
import { and, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "../../../db";
import { dishes, orderItems, orders, setmeals } from "../../../db/schema";
import { fail, nowText, ok } from "../../../lib/api";
import { ensureSeeded } from "../../../lib/seed";

export const dynamic = "force-dynamic";

type IncomingItem = { type: "dish" | "setmeal"; id: number; quantity: number };

export async function GET(request: Request) {
  await ensureSeeded(env.DB);
  const url = new URL(request.url);
  const phone = (url.searchParams.get("phone") || "").trim();
  if (!phone) return ok([]);
  const db = getDb();
  const rows = await db.select().from(orders).where(eq(orders.phone, phone)).orderBy(desc(orders.id)).limit(12);
  if (!rows.length) return ok([]);
  const details = await db.select().from(orderItems).where(inArray(orderItems.orderId, rows.map((row) => row.id)));
  return ok(rows.map((row) => ({ ...row, items: details.filter((item) => item.orderId === row.id) })));
}

export async function POST(request: Request) {
  await ensureSeeded(env.DB);
  const body = (await request.json().catch(() => null)) as {
    items?: IncomingItem[];
    consignee?: string;
    phone?: string;
    address?: string;
    remark?: string;
    payMethod?: number;
  } | null;
  if (!body?.items?.length) return fail("购物车还是空的，先挑点好吃的吧");
  const consignee = body.consignee?.trim();
  const phone = body.phone?.trim();
  const address = body.address?.trim();
  if (!consignee || consignee.length > 30) return fail("请填写正确的收货人姓名");
  if (!phone || !/^1\d{10}$/.test(phone)) return fail("请填写正确的 11 位手机号");
  if (!address || address.length < 5) return fail("请填写完整的配送地址");

  const normalized = body.items
    .map((item) => ({ ...item, quantity: Math.min(99, Math.max(1, Number(item.quantity) || 1)) }))
    .filter((item) => (item.type === "dish" || item.type === "setmeal") && Number.isFinite(Number(item.id)));
  if (!normalized.length) return fail("请选择有效商品");

  const db = getDb();
  const dishIds = normalized.filter((item) => item.type === "dish").map((item) => Number(item.id));
  const setmealIds = normalized.filter((item) => item.type === "setmeal").map((item) => Number(item.id));
  const [dishRows, setmealRows] = await Promise.all([
    dishIds.length ? db.select().from(dishes).where(inArray(dishes.id, dishIds)) : [],
    setmealIds.length ? db.select().from(setmeals).where(inArray(setmeals.id, setmealIds)) : [],
  ]);

  const lines = normalized.map((item) => {
    const record = item.type === "dish"
      ? dishRows.find((row) => row.id === Number(item.id))
      : setmealRows.find((row) => row.id === Number(item.id));
    if (!record || record.status !== 1) return null;
    return {
      name: record.name,
      image: record.image,
      dishId: item.type === "dish" ? record.id : null,
      setmealId: item.type === "setmeal" ? record.id : null,
      number: item.quantity,
      amount: record.price * item.quantity,
    };
  }).filter(Boolean) as Array<{ name: string; image: string; dishId: number | null; setmealId: number | null; number: number; amount: number }>;

  if (!lines.length) return fail("商品已下架，请刷新菜单");
  const subtotal = lines.reduce((sum, line) => sum + line.amount, 0);
  const deliveryFee = subtotal >= 4900 ? 0 : 300;
  const discount = subtotal >= 4900 ? 800 : 0;
  const amount = Math.max(0, subtotal + deliveryFee - discount);
  const orderNumber = `TN${Date.now()}${Math.floor(Math.random() * 900 + 100)}`;
  const createdAt = nowText();

  const statement = db.$client.prepare(
    "INSERT INTO orders (number,status,order_time,pay_method,pay_status,amount,remark,phone,address,consignee,estimated_delivery_time,delivery_status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
  ).bind(orderNumber, 1, createdAt, Number(body.payMethod) || 1, 1, amount, (body.remark || "").slice(0, 120), phone, address, consignee, new Date(Date.now() + 35 * 60 * 1000).toISOString(), 1);

  const result = await statement.run();
  const orderId = Number(result.meta.last_row_id);
  const inserts = lines.map((line) => db.$client.prepare(
    "INSERT INTO order_detail (order_id,name,image,dish_id,setmeal_id,number,amount) VALUES (?,?,?,?,?,?,?)",
  ).bind(orderId, line.name, line.image, line.dishId, line.setmealId, line.number, line.amount));
  await db.$client.batch(inserts);

  return ok({ id: orderId, number: orderNumber, amount, subtotal, deliveryFee, discount, estimatedMinutes: 28 }, "下单成功");
}
