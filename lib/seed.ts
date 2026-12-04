import { sql } from "drizzle-orm";
import { env } from "cloudflare:workers";

const DISH_IMAGES = {
  rice: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=900&q=82",
  chicken: "https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?auto=format&fit=crop&w=900&q=82",
  beef: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=82",
  noodles: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=900&q=82",
  dumpling: "https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=900&q=82",
  soup: "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=900&q=82",
  dessert: "https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=900&q=82",
  tea: "https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=900&q=82",
};

// PBKDF2-SHA256 hash of "123456" with the demo salt below.
export const DEMO_PASSWORD_HASH = "pbkdf2$120000$dHVuYW4tcmFiYml0LTIwMjY$ltx9OaAoCG42Hwx-jf43mFbWf7LFzCN-cu50DwGtEbM";

let seedPromise;

async function needsSeed(db) {
  const row = await db.prepare("SELECT COUNT(*) AS total FROM categories").first();
  return Number(row?.total ?? 0) === 0;
}

export async function ensureSeeded(db = env.DB) {
  if (!db) return;
  if (!seedPromise) {
    seedPromise = (async () => {
      if (!(await needsSeed(db))) return;
      const now = new Date().toISOString().slice(0, 19).replace("T", " ");
      const stmt = (query, ...params) => db.prepare(query).bind(...params);
      const timestamp = "2026-12-04 10:00:00";
      await db.batch([
        stmt("INSERT OR IGNORE INTO employees (id,name,username,password,phone,sex,id_number,status,create_time,update_time,create_user,update_user) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)", 1, "兔南店长", "admin", DEMO_PASSWORD_HASH, "13800000001", "1", "", 1, timestamp, now, 1, 1),
        stmt("INSERT OR IGNORE INTO employees (id,name,username,password,phone,sex,id_number,status,create_time,update_time,create_user,update_user) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)", 2, "后厨小满", "xiaoman", DEMO_PASSWORD_HASH, "13800000002", "1", "", 1, timestamp, now, 1, 1),
        stmt("INSERT OR IGNORE INTO categories (id,type,name,sort,status,create_time,update_time,create_user,update_user) VALUES (?,?,?,?,?,?,?,?,?)", 1, 1, "兔南招牌", 1, 1, timestamp, now, 1, 1),
        stmt("INSERT OR IGNORE INTO categories (id,type,name,sort,status,create_time,update_time,create_user,update_user) VALUES (?,?,?,?,?,?,?,?,?)", 2, 1, "暖心主食", 2, 1, timestamp, now, 1, 1),
        stmt("INSERT OR IGNORE INTO categories (id,type,name,sort,status,create_time,update_time,create_user,update_user) VALUES (?,?,?,?,?,?,?,?,?)", 3, 1, "清爽小食", 3, 1, timestamp, now, 1, 1),
        stmt("INSERT OR IGNORE INTO categories (id,type,name,sort,status,create_time,update_time,create_user,update_user) VALUES (?,?,?,?,?,?,?,?,?)", 4, 1, "甜饮时刻", 4, 1, timestamp, now, 1, 1),
        stmt("INSERT OR IGNORE INTO categories (id,type,name,sort,status,create_time,update_time,create_user,update_user) VALUES (?,?,?,?,?,?,?,?,?)", 5, 2, "一人食套餐", 1, 1, timestamp, now, 1, 1),
        stmt("INSERT OR IGNORE INTO categories (id,type,name,sort,status,create_time,update_time,create_user,update_user) VALUES (?,?,?,?,?,?,?,?,?)", 6, 2, "双人分享餐", 2, 1, timestamp, now, 1, 1),
        stmt("INSERT OR IGNORE INTO dishes (id,name,category_id,price,image,description,status,sort,sales,tag,create_time,update_time,create_user,update_user) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)", 101, "兔南秘制鸡腿饭", 1, 3200, DISH_IMAGES.chicken, "整只去骨鸡腿，慢烤出脆皮，配一勺灵魂葱油。", 1, 1, 2380, "店长推荐", timestamp, now, 1, 1),
        stmt("INSERT OR IGNORE INTO dishes (id,name,category_id,price,image,description,status,sort,sales,tag,create_time,update_time,create_user,update_user) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)", 102, "黑椒牛柳饭", 1, 3600, DISH_IMAGES.beef, "现炒牛柳裹满黑椒汁，配溏心蛋和时蔬。", 1, 2, 1864, "人气", timestamp, now, 1, 1),
        stmt("INSERT OR IGNORE INTO dishes (id,name,category_id,price,image,description,status,sort,sales,tag,create_time,update_time,create_user,update_user) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)", 103, "番茄肥牛乌冬", 2, 3380, DISH_IMAGES.noodles, "酸甜番茄汤底，肥牛与乌冬吸饱汤汁。", 1, 1, 1429, "暖胃", timestamp, now, 1, 1),
        stmt("INSERT OR IGNORE INTO dishes (id,name,category_id,price,image,description,status,sort,sales,tag,create_time,update_time,create_user,update_user) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)", 104, "葱油拌面", 2, 2200, DISH_IMAGES.rice, "细面弹牙，葱香焦脆，拌开就是小时候的味道。", 1, 2, 968, "", timestamp, now, 1, 1),
        stmt("INSERT OR IGNORE INTO dishes (id,name,category_id,price,image,description,status,sort,sales,tag,create_time,update_time,create_user,update_user) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)", 105, "鲜肉小馄饨", 3, 1800, DISH_IMAGES.dumpling, "薄皮鲜肉，紫菜虾皮清汤，一口一个。", 1, 1, 1222, "现包", timestamp, now, 1, 1),
        stmt("INSERT OR IGNORE INTO dishes (id,name,category_id,price,image,description,status,sort,sales,tag,create_time,update_time,create_user,update_user) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)", 106, "菌菇鸡汤", 3, 1600, DISH_IMAGES.soup, "六小时慢炖，汤清味浓，暖到胃里。", 1, 2, 741, "", timestamp, now, 1, 1),
        stmt("INSERT OR IGNORE INTO dishes (id,name,category_id,price,image,description,status,sort,sales,tag,create_time,update_time,create_user,update_user) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)", 107, "桂花酒酿圆子", 4, 1200, DISH_IMAGES.dessert, "桂花蜜与酒酿的香气，软糯小圆子。", 1, 1, 688, "甜度刚好", timestamp, now, 1, 1),
        stmt("INSERT OR IGNORE INTO dishes (id,name,category_id,price,image,description,status,sort,sales,tag,create_time,update_time,create_user,update_user) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)", 108, "兔耳茉莉冻", 4, 1400, DISH_IMAGES.tea, "茉莉冷萃茶配奶冻，清爽不腻。", 1, 2, 535, "新品", timestamp, now, 1, 1),
        stmt("INSERT OR IGNORE INTO dish_flavors (id,dish_id,name,value) VALUES (?,?,?,?)", 1, 101, "辣度", "微辣,中辣,特辣"),
        stmt("INSERT OR IGNORE INTO dish_flavors (id,dish_id,name,value) VALUES (?,?,?,?)", 2, 103, "加料", "肥牛加量,溏心蛋,芝士"),
        stmt("INSERT OR IGNORE INTO dish_flavors (id,dish_id,name,value) VALUES (?,?,?,?)", 3, 104, "口味", "少葱,多葱,加辣"),
        stmt("INSERT OR IGNORE INTO setmeals (id,category_id,name,price,image,description,status,sort,sales,create_time,update_time,create_user,update_user) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)", 201, 5, "兔南招牌一人食", 3980, DISH_IMAGES.chicken, "鸡腿饭 + 菌菇鸡汤 + 兔耳茉莉冻", 1, 1, 1224, timestamp, now, 1, 1),
        stmt("INSERT OR IGNORE INTO setmeals (id,category_id,name,price,image,description,status,sort,sales,create_time,update_time,create_user,update_user) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)", 202, 5, "番茄肥牛暖心餐", 3880, DISH_IMAGES.noodles, "番茄肥牛乌冬 + 鲜肉小馄饨 + 桂花圆子", 1, 2, 865, timestamp, now, 1, 1),
        stmt("INSERT OR IGNORE INTO setmeals (id,category_id,name,price,image,description,status,sort,sales,create_time,update_time,create_user,update_user) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)", 203, 6, "今晚好好吃饭双人餐", 6980, DISH_IMAGES.beef, "黑椒牛柳饭 + 鸡腿饭 + 小馄饨 + 2杯饮品", 1, 1, 671, timestamp, now, 1, 1),
        stmt("INSERT OR IGNORE INTO setmeal_dishes (id,setmeal_id,dish_id,copies) VALUES (?,?,?,?)", 1, 201, 101, 1),
        stmt("INSERT OR IGNORE INTO setmeal_dishes (id,setmeal_id,dish_id,copies) VALUES (?,?,?,?)", 2, 201, 106, 1),
        stmt("INSERT OR IGNORE INTO setmeal_dishes (id,setmeal_id,dish_id,copies) VALUES (?,?,?,?)", 3, 201, 108, 1),
        stmt("INSERT OR IGNORE INTO setmeal_dishes (id,setmeal_id,dish_id,copies) VALUES (?,?,?,?)", 4, 202, 103, 1),
        stmt("INSERT OR IGNORE INTO setmeal_dishes (id,setmeal_id,dish_id,copies) VALUES (?,?,?,?)", 5, 202, 105, 1),
        stmt("INSERT OR IGNORE INTO setmeal_dishes (id,setmeal_id,dish_id,copies) VALUES (?,?,?,?)", 6, 202, 107, 1),
      ]);
    })().catch((error) => {
      seedPromise = undefined;
      throw error;
    });
  }
  await seedPromise;
}

export function resetSeedState() {
  seedPromise = undefined;
}

