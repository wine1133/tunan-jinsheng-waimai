export type Category = {
  id: number;
  type: number;
  name: string;
  sort: number;
  status: number;
};

export type Dish = {
  id: number;
  name: string;
  categoryId: number;
  price: number;
  image: string;
  description: string;
  status: number;
  sort: number;
  sales: number;
  tag: string;
};

export type Setmeal = {
  id: number;
  categoryId: number;
  name: string;
  price: number;
  image: string;
  description: string;
  status: number;
  sales: number;
};

export type MenuData = {
  categories: Category[];
  dishes: Dish[];
  setmeals: Setmeal[];
  shop: {
    name: string;
    notice: string;
    deliveryFee: number;
    minOrder: number;
    discountThreshold: number;
    discountAmount: number;
  };
};

export type CartLine = {
  key: string;
  type: "dish" | "setmeal";
  id: number;
  name: string;
  image: string;
  price: number;
  quantity: number;
  description: string;
};

export type ApiEnvelope<T> = { code: number; data: T; msg: string };

export type Employee = {
  id: number;
  name: string;
  username: string;
  phone: string;
  sex: string;
  idNumber: string;
  status: number;
  createTime: string;
  updateTime: string;
};

export type OrderItem = {
  id: number;
  orderId: number;
  name: string;
  image: string;
  number: number;
  amount: number;
};

export type Order = {
  id: number;
  number: string;
  status: number;
  orderTime: string;
  amount: number;
  phone: string;
  address: string;
  consignee: string;
  remark: string;
  items: OrderItem[];
};

export type AdminSession = { id: number; name: string; username: string };

export type DashboardStats = {
  dishes: number;
  setmeals: number;
  employees: number;
  orders: number;
  pending: number;
  categories: number;
  revenue: number;
  recent: Order[];
};

export const money = (fen: number) => (fen / 100).toFixed(fen % 100 === 0 ? 0 : 2);
export const orderStatusLabel: Record<number, string> = {
  1: "待接单",
  2: "制作中",
  3: "配送中",
  4: "已完成",
  5: "已取消",
};

export type AiOrderItem = {
  type: "dish" | "setmeal";
  id: number;
  name: string;
  image: string;
  price: number;
  description: string;
  reason: string;
  quantity: number;
};

export type AiOrderResult = {
  reply: string;
  items: AiOrderItem[];
  total: number;
  people: number;
  budget: number | null;
};
