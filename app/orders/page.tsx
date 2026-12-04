import Storefront from "../components/storefront";

export const metadata = { title: "我的订单 · 兔南今生外卖" };

export default function OrdersPage() {
  return <Storefront initialView="orders" />;
}
