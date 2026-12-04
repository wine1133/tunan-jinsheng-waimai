import { env } from "cloudflare:workers";
import { asc, eq } from "drizzle-orm";
import { getDb } from "../../../../db";
import { categories, dishes, setmeals } from "../../../../db/schema";
import { fail, ok } from "../../../../lib/api";
import { ensureSeeded } from "../../../../lib/seed";

export const dynamic = "force-dynamic";

type AiItem = {
  type: "dish" | "setmeal";
  id: number;
  name: string;
  image: string;
  price: number;
  description: string;
  reason: string;
  quantity: number;
};

function includesAny(text: string, words: string[]) {
  return words.some((word) => text.includes(word));
}

function partySize(text: string) {
  if (includesAny(text, ["两个人", "二人", "双人", "情侣", "2人", "两人"])) return 2;
  if (includesAny(text, ["三个人", "三人", "三份", "3人", "三人食"])) return 3;
  if (includesAny(text, ["四个人", "四人", "4人"])) return 4;
  return 1;
}

function parseBudget(text: string) {
  const matches = [...text.matchAll(/(\d{2,4})\s*(?:元|块|以内|以下)?/g)];
  if (!matches.length) return null;
  const values = matches.map((match) => Number(match[1]) * 100).filter((value) => value >= 800 && value <= 50000);
  return values.length ? Math.min(...values) : null;
}

export async function POST(request: Request) {
  await ensureSeeded(env.DB);
  const body = (await request.json().catch(() => null)) as { message?: string } | null;
  const message = body?.message?.trim() || "";
  if (!message) return fail("告诉我你的口味、人数和预算，我来帮你点");
  if (message.length > 240) return fail("描述缩短一点，我会更快懂你");

  const db = getDb();
  const [dishRows, setmealRows, categoryRows] = await Promise.all([
    db.select().from(dishes).where(eq(dishes.status, 1)).orderBy(asc(dishes.sort)),
    db.select().from(setmeals).where(eq(setmeals.status, 1)).orderBy(asc(setmeals.sort)),
    db.select().from(categories).where(eq(categories.status, 1)),
  ]);
  const text = message.toLowerCase();
  const people = partySize(text);
  const budget = parseBudget(text);
  const wantsSpicy = includesAny(text, ["辣", "重口", "黑椒", "够味", "下饭"]);
  const wantsLight = includesAny(text, ["清淡", "不辣", "养生", "少油", "胃不舒服"]);
  const wantsSoup = includesAny(text, ["汤", "暖胃", "热乎", "舒服", "冷"]);
  const wantsRice = includesAny(text, ["饭", "米饭", "主食", "扛饿", "吃得饱"]);
  const wantsNoodle = includesAny(text, ["面", "粉", "乌冬"]);
  const wantsSweet = includesAny(text, ["甜", "饮品", "奶茶", "下午茶", "解腻"]);
  const wantsCombo = includesAny(text, ["套餐", "搭配", "组合", "配一份", "帮我点", "不知道吃什么"]);

  const categoryName = (id: number) => categoryRows.find((category) => category.id === id)?.name || "";
  const all = [
    ...dishRows.map((dish) => ({ type: "dish" as const, id: dish.id, name: dish.name, image: dish.image, price: dish.price, description: dish.description, tag: dish.tag, categoryId: dish.categoryId, categoryName: categoryName(dish.categoryId), isSetmeal: false })),
    ...setmealRows.map((setmeal) => ({ type: "setmeal" as const, id: setmeal.id, name: setmeal.name, image: setmeal.image, price: setmeal.price, description: setmeal.description, tag: "", categoryId: setmeal.categoryId, categoryName: categoryName(setmeal.categoryId), isSetmeal: true })),
  ];

  const scored = all.map((item) => {
    let score = 40;
    const blob = `${item.name}${item.description}${item.tag}${item.categoryName}`;
    if (text.includes(item.name)) score += 120;
    if (item.isSetmeal) score += people > 1 ? 46 : 12;
    if (people > 1 && item.categoryName.includes("双人")) score += 45;
    if (people === 1 && item.categoryName.includes("一人")) score += 24;
    if (wantsSpicy && includesAny(blob, ["辣", "黑椒", "椒", "葱油"])) score += 28;
    if (wantsLight && includesAny(blob, ["汤", "鸡汤", "馄饨", "清淡", "茉莉", "圆子"])) score += 30;
    if (wantsSoup && includesAny(blob, ["汤", "乌冬", "馄饨", "暖胃"])) score += 36;
    if (wantsRice && includesAny(blob, ["饭", "鸡腿", "牛柳"])) score += 32;
    if (wantsNoodle && includesAny(blob, ["面", "乌冬"])) score += 38;
    if (wantsSweet && includesAny(blob, ["甜", "酒酿", "茉莉", "茶", "圆子"])) score += 45;
    if (wantsCombo && item.isSetmeal) score += 25;
    if (budget && item.price <= budget) score += 12;
    if (budget && item.price > budget) score -= 80;
    return { ...item, score };
  }).sort((a, b) => b.score - a.score);

  const selected: typeof scored = [];
  const add = (item: (typeof scored)[number] | undefined) => {
    if (!item) return;
    if (selected.some((picked) => picked.type === item.type && picked.id === item.id)) return;
    const current = selected.reduce((sum, picked) => sum + picked.price, 0);
    if (budget && current + item.price > budget && selected.length) return;
    selected.push(item);
  };

  const top = scored[0];
  add(top);
  if (people > 1 && top && !top.isSetmeal) add(scored.find((item) => item.isSetmeal && item.price <= (budget || 99999) - top.price));
  if (!wantsSweet) add(scored.find((item) => item.categoryId === 3 && !selected.some((picked) => picked.id === item.id)));
  if (wantsSweet || selected.length < 2) add(scored.find((item) => item.categoryId === 4 && !selected.some((picked) => picked.id === item.id)));

  const chosen = (selected.length ? selected : scored.slice(0, 1)).map((item) => ({
    type: item.type, id: item.id, name: item.name, image: item.image, price: item.price, description: item.description, quantity: 1,
    reason: item.isSetmeal ? "一份直接搭配好，省心也更容易凑齐主食和小食" : wantsSoup ? "热乎、舒服，适合你现在想要的暖胃感" : wantsSweet ? "带一点甜和清爽，给这一餐收个尾" : wantsSpicy ? "味道更足，拌开以后很下饭" : "口味稳妥，是兔南今天很受欢迎的一份",
  })) satisfies AiItem[];

  const total = chosen.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const budgetText = budget ? `，合计约 ¥${(total / 100).toFixed(0)}，没有超过你的 ¥${(budget / 100).toFixed(0)} 预算` : `，合计约 ¥${(total / 100).toFixed(0)}`;
  const peopleText = people > 1 ? `${people} 人吃` : "一个人吃";
  const preference = wantsSpicy ? "口味足一点" : wantsLight || wantsSoup ? "清淡暖胃一点" : wantsSweet ? "想带点甜的收尾" : "想吃得舒服一点";
  const reply = `我按“${peopleText}、${preference}”挑好了${budgetText}。${chosen.length > 1 ? "主餐和小食都配上了，点击下面就能一起加入购物车。" : "这份最贴近你刚才说的感觉，点击下面就能加入购物车。"}`;

  return ok({ reply, items: chosen, total, people, budget });
}
