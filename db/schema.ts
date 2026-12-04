import { sql } from "drizzle-orm";
import { integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

const audit = {
  createTime: text("create_time").notNull().default(sql`CURRENT_TIMESTAMP`),
  updateTime: text("update_time").notNull().default(sql`CURRENT_TIMESTAMP`),
  createUser: integer("create_user").notNull().default(1),
  updateUser: integer("update_user").notNull().default(1),
};

export const employees = sqliteTable("employees", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  username: text("username").notNull(),
  password: text("password").notNull(),
  phone: text("phone").notNull().default(""),
  sex: text("sex").notNull().default("1"),
  idNumber: text("id_number").notNull().default(""),
  status: integer("status").notNull().default(1),
  ...audit,
}, (table) => [uniqueIndex("employees_username_uq").on(table.username)]);

export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  type: integer("type").notNull().default(1),
  name: text("name").notNull(),
  sort: integer("sort").notNull().default(0),
  status: integer("status").notNull().default(1),
  ...audit,
}, (table) => [uniqueIndex("categories_name_uq").on(table.name)]);

export const dishes = sqliteTable("dishes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  categoryId: integer("category_id").notNull(),
  price: integer("price").notNull(),
  image: text("image").notNull().default(""),
  description: text("description").notNull().default(""),
  status: integer("status").notNull().default(1),
  sort: integer("sort").notNull().default(0),
  sales: integer("sales").notNull().default(0),
  tag: text("tag").notNull().default(""),
  ...audit,
});

export const dishFlavors = sqliteTable("dish_flavors", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  dishId: integer("dish_id").notNull(),
  name: text("name").notNull(),
  value: text("value").notNull(),
});

export const setmeals = sqliteTable("setmeals", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  categoryId: integer("category_id").notNull(),
  name: text("name").notNull(),
  price: integer("price").notNull(),
  image: text("image").notNull().default(""),
  description: text("description").notNull().default(""),
  status: integer("status").notNull().default(1),
  sort: integer("sort").notNull().default(0),
  sales: integer("sales").notNull().default(0),
  ...audit,
});

export const setmealDishes = sqliteTable("setmeal_dishes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  setmealId: integer("setmeal_id").notNull(),
  dishId: integer("dish_id").notNull(),
  copies: integer("copies").notNull().default(1),
});

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  openid: text("openid").notNull().default(""),
  name: text("name").notNull().default("兔南食客"),
  phone: text("phone").notNull().default(""),
  avatar: text("avatar").notNull().default(""),
  createTime: text("create_time").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const addresses = sqliteTable("address_book", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull(),
  consignee: text("consignee").notNull(),
  phone: text("phone").notNull(),
  sex: text("sex").notNull().default("1"),
  province: text("province").notNull().default(""),
  city: text("city").notNull().default(""),
  district: text("district").notNull().default(""),
  detail: text("detail").notNull(),
  label: text("label").notNull().default("家"),
  isDefault: integer("is_default").notNull().default(0),
});

export const carts = sqliteTable("shopping_cart", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull(),
  dishId: integer("dish_id"),
  setmealId: integer("setmeal_id"),
  name: text("name").notNull(),
  image: text("image").notNull().default(""),
  number: integer("number").notNull().default(1),
  amount: integer("amount").notNull(),
  createTime: text("create_time").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const orders = sqliteTable("orders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  number: text("number").notNull(),
  status: integer("status").notNull().default(1),
  userId: integer("user_id"),
  addressBookId: integer("address_book_id"),
  orderTime: text("order_time").notNull().default(sql`CURRENT_TIMESTAMP`),
  checkoutTime: text("checkout_time"),
  payMethod: integer("pay_method").notNull().default(1),
  payStatus: integer("pay_status").notNull().default(0),
  amount: integer("amount").notNull(),
  remark: text("remark").notNull().default(""),
  phone: text("phone").notNull(),
  address: text("address").notNull(),
  consignee: text("consignee").notNull(),
  estimatedDeliveryTime: text("estimated_delivery_time"),
  deliveryStatus: integer("delivery_status").notNull().default(1),
  cancelReason: text("cancel_reason"),
  rejectionReason: text("rejection_reason"),
});

export const orderItems = sqliteTable("order_detail", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  orderId: integer("order_id").notNull(),
  name: text("name").notNull(),
  image: text("image").notNull().default(""),
  dishId: integer("dish_id"),
  setmealId: integer("setmeal_id"),
  number: integer("number").notNull(),
  amount: integer("amount").notNull(),
});
