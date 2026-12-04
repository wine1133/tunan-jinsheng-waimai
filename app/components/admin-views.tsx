"use client";

import { FormEvent, ReactNode } from "react";
import { BarChart3, ChefHat, ChevronLeft, ChevronRight, CircleDollarSign, ClipboardList, PackageOpen, Pencil, Plus, RefreshCw, Search, ShoppingBag, TrendingUp, Trash2, Users } from "lucide-react";
import { Category, DashboardStats, Dish, Employee, money, Order, orderStatusLabel, Setmeal } from "../lib/types";

export function Dashboard({ stats, loading, onRefresh, onGoOrders }: { stats: DashboardStats | null; loading: boolean; onRefresh: () => void; onGoOrders: () => void }) {
  const cards = [
    { label: "累计营业额", value: `¥${money(stats?.revenue || 0)}`, hint: "按累计订单统计", icon: CircleDollarSign, tone: "orange" },
    { label: "待处理订单", value: String(stats?.pending || 0), hint: "需要尽快接单", icon: ClipboardList, tone: "rose" },
    { label: "在售菜品", value: String(stats?.dishes || 0), hint: `${stats?.setmeals || 0} 个套餐`, icon: ChefHat, tone: "green" },
    { label: "团队成员", value: String(stats?.employees || 0), hint: "一起认真做饭", icon: Users, tone: "blue" },
  ];
  return (
    <>
      <div className="dashboard-greeting"><div><p className="eyebrow">TODAY AT TUNAN</p><h2>今天也要好好吃饭，<em>好好做生意。</em></h2></div><button className="admin-secondary" type="button" onClick={onRefresh} disabled={loading}><RefreshCw size={15} className={loading ? "spin" : ""} /> 刷新数据</button></div>
      <div className="metric-grid">{cards.map((card) => <article className={`metric-card ${card.tone}`} key={card.label}><span className="metric-icon"><card.icon size={20} /></span><div><p>{card.label}</p><strong>{card.value}</strong><small>{card.hint}</small></div></article>)}</div>
      <div className="dashboard-grid">
        <section className="admin-card recent-card"><div className="card-head"><div><h3>最近订单</h3><p>刚出炉的每一单</p></div><button type="button" className="link-button" onClick={onGoOrders}>全部订单 <ChevronRight size={15} /></button></div>{!stats?.recent?.length ? <div className="table-empty">还没有订单，等待第一位食客。</div> : <div className="recent-list">{stats.recent.map((order) => <div key={order.id}><span className={`order-dot status-${order.status}`} /><div><strong>{order.consignee}</strong><small>{order.items?.map((item) => `${item.name}×${item.number}`).join("、") || `订单 ${order.number}`}</small></div><div className="recent-right"><strong>¥{money(order.amount)}</strong><span>{orderStatusLabel[order.status]}</span></div></div>)}</div>}</section>
        <section className="admin-card quick-card"><div className="card-head"><div><h3>小店状态</h3><p>今天的兔南</p></div><span className="open-badge"><i /> 营业中</span></div><div className="quick-stat"><BarChart3 size={18} /><div><span>菜品分类</span><strong>{stats?.categories || 0} 个</strong></div></div><div className="quick-stat"><TrendingUp size={18} /><div><span>累计订单</span><strong>{stats?.orders || 0} 单</strong></div></div><div className="quick-stat"><ShoppingBag size={18} /><div><span>配送范围</span><strong>南城 3 公里</strong></div></div><div className="quick-tip"><span>🐰</span><p>“菜单不用很多，<br />把每一道做好就够了。”</p></div></section>
      </div>
    </>
  );
}

export function TableToolbar({ search, setSearch, onSearch, onRefresh, addLabel, onAdd, extra }: { search: string; setSearch: (value: string) => void; onSearch: (event: FormEvent) => void; onRefresh: () => void; addLabel?: string; onAdd?: () => void; extra?: ReactNode }) {
  return <div className="table-toolbar"><form onSubmit={onSearch} className="admin-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="搜索名称或订单号" /><button type="submit">搜索</button></form><div className="toolbar-right">{extra}<button className="admin-secondary icon-only" type="button" onClick={onRefresh} aria-label="刷新"><RefreshCw size={16} /></button>{onAdd && <button className="admin-primary" type="button" onClick={onAdd}><Plus size={16} /> {addLabel}</button>}</div></div>;
}

export function OrdersTable({ records, loading, onStatus }: { records: Order[]; loading: boolean; onStatus: (order: Order, status: number) => void }) {
  if (loading) return <div className="table-loading">正在翻开今天的订单…</div>;
  if (!records.length) return <div className="table-empty">暂时没有符合条件的订单。</div>;
  return <div className="table-scroll"><table className="admin-table"><thead><tr><th>订单信息</th><th>顾客 / 地址</th><th>商品</th><th>金额</th><th>状态</th><th>操作</th></tr></thead><tbody>{records.map((order) => <tr key={order.id}><td><strong>{order.number}</strong><small>{order.orderTime}</small></td><td><strong>{order.consignee} · {order.phone}</strong><small>{order.address}</small></td><td><div className="order-items-cell">{order.items?.map((item) => <span key={item.id}>{item.name} × {item.number}</span>)}</div></td><td><strong>¥{money(order.amount)}</strong></td><td><span className={`status-pill status-${order.status}`}>{orderStatusLabel[order.status]}</span></td><td><div className="row-actions">{order.status === 1 && <button type="button" className="small-action primary" onClick={() => onStatus(order, 2)}>接单</button>}{order.status === 2 && <button type="button" className="small-action primary" onClick={() => onStatus(order, 3)}>出餐配送</button>}{order.status === 3 && <button type="button" className="small-action" onClick={() => onStatus(order, 4)}>完成</button>}{[1, 2].includes(order.status) && <button type="button" className="small-action danger" onClick={() => onStatus(order, 5)}>取消</button>}</div></td></tr>)}</tbody></table></div>;
}

export function DishesTable({ records, loading, onEdit, onDelete }: { records: Dish[]; loading: boolean; onEdit: (record: Dish) => void; onDelete: (record: Dish) => void }) {
  if (loading) return <div className="table-loading">正在端上菜品…</div>;
  if (!records.length) return <div className="table-empty">还没有菜品，先新增一道招牌吧。</div>;
  return <div className="table-scroll"><table className="admin-table"><thead><tr><th>菜品</th><th>价格</th><th>月售</th><th>标签</th><th>状态</th><th>操作</th></tr></thead><tbody>{records.map((record) => <tr key={record.id}><td><div className="product-cell"><img src={record.image} alt="" /><div><strong>{record.name}</strong><small>{record.description}</small></div></div></td><td><strong>¥{money(record.price)}</strong></td><td>{record.sales}</td><td>{record.tag ? <span className="mini-tag">{record.tag}</span> : "—"}</td><td><span className={`online-pill ${record.status ? "" : "off"}`}>{record.status ? "在售" : "停售"}</span></td><td><div className="row-actions"><button type="button" className="icon-action" onClick={() => onEdit(record)}><Pencil size={15} /></button><button type="button" className="icon-action danger" onClick={() => onDelete(record)}><Trash2 size={15} /></button></div></td></tr>)}</tbody></table></div>;
}

export function SetmealsTable({ records, loading, onEdit, onDelete }: { records: Setmeal[]; loading: boolean; onEdit: (record: Setmeal) => void; onDelete: (record: Setmeal) => void }) {
  if (loading) return <div className="table-loading">正在打开套餐清单…</div>;
  if (!records.length) return <div className="table-empty">还没有套餐，搭配一份省心组合吧。</div>;
  return <div className="table-scroll"><table className="admin-table"><thead><tr><th>套餐</th><th>价格</th><th>月售</th><th>状态</th><th>操作</th></tr></thead><tbody>{records.map((record) => <tr key={record.id}><td><div className="product-cell"><img src={record.image} alt="" /><div><strong>{record.name}</strong><small>{record.description}</small></div></div></td><td><strong>¥{money(record.price)}</strong></td><td>{record.sales}</td><td><span className={`online-pill ${record.status ? "" : "off"}`}>{record.status ? "在售" : "停售"}</span></td><td><div className="row-actions"><button type="button" className="icon-action" onClick={() => onEdit(record)}><Pencil size={15} /></button><button type="button" className="icon-action danger" onClick={() => onDelete(record)}><Trash2 size={15} /></button></div></td></tr>)}</tbody></table></div>;
}

export function CategoriesTable({ records, loading, onEdit, onDelete }: { records: Category[]; loading: boolean; onEdit: (record: Category) => void; onDelete: (record: Category) => void }) {
  if (loading) return <div className="table-loading">正在整理分类…</div>;
  if (!records.length) return <div className="table-empty">还没有分类。</div>;
  return <div className="table-scroll"><table className="admin-table"><thead><tr><th>分类名称</th><th>类型</th><th>排序</th><th>状态</th><th>操作</th></tr></thead><tbody>{records.map((record) => <tr key={record.id}><td><strong>{record.name}</strong></td><td><span className="type-pill">{record.type === 1 ? "菜品分类" : "套餐分类"}</span></td><td>{record.sort}</td><td><span className={`online-pill ${record.status ? "" : "off"}`}>{record.status ? "启用" : "停用"}</span></td><td><div className="row-actions"><button type="button" className="icon-action" onClick={() => onEdit(record)}><Pencil size={15} /></button><button type="button" className="icon-action danger" onClick={() => onDelete(record)}><Trash2 size={15} /></button></div></td></tr>)}</tbody></table></div>;
}

export function EmployeesTable({ records, loading, currentId, onEdit, onDelete }: { records: Employee[]; loading: boolean; currentId: number; onEdit: (record: Employee) => void; onDelete: (record: Employee) => void }) {
  if (loading) return <div className="table-loading">正在召集小伙伴…</div>;
  if (!records.length) return <div className="table-empty">还没有员工。</div>;
  return <div className="table-scroll"><table className="admin-table"><thead><tr><th>员工</th><th>用户名</th><th>手机号</th><th>状态</th><th>更新时间</th><th>操作</th></tr></thead><tbody>{records.map((record) => <tr key={record.id}><td><div className="employee-cell"><span>{record.name.slice(0, 1)}</span><div><strong>{record.name}</strong><small>{record.id === currentId ? "当前登录账号" : record.sex === "1" ? "男" : "女"}</small></div></div></td><td>{record.username}</td><td>{record.phone || "—"}</td><td><span className={`online-pill ${record.status ? "" : "off"}`}>{record.status ? "启用" : "禁用"}</span></td><td>{record.updateTime}</td><td><div className="row-actions"><button type="button" className="icon-action" onClick={() => onEdit(record)}><Pencil size={15} /></button>{record.id !== currentId && <button type="button" className="icon-action danger" onClick={() => onDelete(record)}><Trash2 size={15} /></button>}</div></td></tr>)}</tbody></table></div>;
}

export function Pagination({ page, totalPages, total, onChange }: { page: number; totalPages: number; total: number; onChange: (page: number) => void }) {
  return <div className="pagination"><span>共 {total} 条记录</span><div><button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)}><ChevronLeft size={15} /></button><strong>{page} / {totalPages}</strong><button type="button" disabled={page >= totalPages} onClick={() => onChange(page + 1)}><ChevronRight size={15} /></button></div></div>;
}
