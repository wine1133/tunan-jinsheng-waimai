"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageOpen,
  Settings2,
  UserRound,
  Users,
  Utensils,
} from "lucide-react";
import { api } from "../lib/api";
import { AdminSession, Category, DashboardStats, Dish, Employee, Order, Setmeal } from "../lib/types";
import { Dashboard, OrdersTable, DishesTable, SetmealsTable, CategoriesTable, EmployeesTable, TableToolbar, Pagination } from "./admin-views";
import { EditorModal } from "./admin-editor";

type Tab = "dashboard" | "orders" | "dishes" | "setmeals" | "categories" | "employees";
type EditorKind = "employee" | "category" | "dish" | "setmeal";
type EditorState = { kind: EditorKind; mode: "create" | "edit"; record?: Record<string, unknown> } | null;

const navItems: Array<{ id: Tab; label: string; icon: typeof LayoutDashboard }> = [
  { id: "dashboard", label: "经营概览", icon: LayoutDashboard },
  { id: "orders", label: "订单中心", icon: ClipboardList },
  { id: "dishes", label: "菜品管理", icon: Utensils },
  { id: "setmeals", label: "套餐管理", icon: PackageOpen },
  { id: "categories", label: "分类管理", icon: Settings2 },
  { id: "employees", label: "员工管理", icon: Users },
];

const tabTitles: Record<Tab, { title: string; subtitle: string }> = {
  dashboard: { title: "经营概览", subtitle: "今天的兔南，也在认真做饭。" },
  orders: { title: "订单中心", subtitle: "从下单到送达，每一单都看得见。" },
  dishes: { title: "菜品管理", subtitle: "菜单上的每一道，都要好吃。" },
  setmeals: { title: "套餐管理", subtitle: "把搭配交给兔南，省心又划算。" },
  categories: { title: "分类管理", subtitle: "让食客更快找到想吃的那一口。" },
  employees: { title: "员工管理", subtitle: "一起把每一顿饭做好。" },
};

function AdminLogo() {
  return (
    <Link href="/admin" className="admin-logo">
      <span className="rabbit-mark small"><span className="rabbit-ear rabbit-ear-left" /><span className="rabbit-ear rabbit-ear-right" /><span className="rabbit-face">南</span></span>
      <span><strong>兔南今生</strong><small>商家经营台</small></span>
    </Link>
  );
}

export default function AdminApp() {
  const [session, setSession] = useState<AdminSession | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("123456");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [tab, setTab] = useState<Tab>("dashboard");
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [records, setRecords] = useState<Array<Record<string, unknown>>>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(0);
  const [categoryOptions, setCategoryOptions] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [editor, setEditor] = useState<EditorState>(null);
  const [form, setForm] = useState<Record<string, string | number>>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    api<AdminSession>("/api/auth/me").then(setSession).catch(() => setSession(null)).finally(() => setCheckingAuth(false));
  }, []);

  useEffect(() => {
    if (!session) return;
    if (tab === "dashboard") void loadStats();
    else void loadRecords();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, tab, page, statusFilter]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function login(event: FormEvent) {
    event.preventDefault();
    setLoggingIn(true);
    setLoginError("");
    try {
      const user = await api<AdminSession>("/api/auth/login", { method: "POST", body: JSON.stringify({ username, password }) });
      setSession(user);
      setTab("dashboard");
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "登录失败");
    } finally {
      setLoggingIn(false);
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    setSession(null);
    setStats(null);
  }

  async function loadStats() {
    setLoading(true);
    try {
      setStats(await api<DashboardStats>("/api/admin/stats"));
    } catch (error) {
      if (String(error).includes("未登录")) setSession(null);
      else setToast(error instanceof Error ? error.message : "数据加载失败");
    } finally {
      setLoading(false);
    }
  }

  async function loadRecords() {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: "10" });
    if (search) params.set("keyword", search);
    if (tab === "orders" && statusFilter) params.set("status", String(statusFilter));
    const endpoint = tab === "dishes" ? "dishes" : tab === "setmeals" ? "setmeals" : tab;
    try {
      const data = await api<{ records: Array<Record<string, unknown>>; total: number; categories?: Category[] }>(`/api/admin/${endpoint}?${params}`);
      setRecords(data.records);
      setTotal(data.total);
      if (data.categories) setCategoryOptions(data.categories);
      if (tab === "dishes" || tab === "setmeals") {
        const cats = await api<{ records: Category[] }>(`/api/admin/categories?page=1&pageSize=100&type=${tab === "dishes" ? 1 : 2}`);
        setCategoryOptions(cats.records);
      }
    } catch (error) {
      if (String(error).includes("未登录")) setSession(null);
      else setToast(error instanceof Error ? error.message : "数据加载失败");
    } finally {
      setLoading(false);
    }
  }

  function openCreate(kind: EditorKind) {
    const defaults: Record<EditorKind, Record<string, string | number>> = {
      employee: { name: "", username: "", password: "123456", phone: "", sex: "1", status: 1 },
      category: { name: "", type: 1, sort: 0, status: 1 },
      dish: { name: "", categoryId: categoryOptions[0]?.id || 0, price: "", image: "", description: "", tag: "", sort: 0, status: 1 },
      setmeal: { name: "", categoryId: categoryOptions[0]?.id || 0, price: "", image: "", description: "", sort: 0, status: 1 },
    };
    setForm(defaults[kind]);
    setEditor({ kind, mode: "create" });
  }

  function openEdit(kind: EditorKind, record: Record<string, unknown>) {
    const priceInYuan = typeof record.price === "number" ? (record.price / 100).toFixed(2) : "0";
    setForm(kind === "dish" || kind === "setmeal" ? { ...record, price: priceInYuan } as Record<string, string | number> : { ...record } as Record<string, string | number>);
    setEditor({ kind, mode: "edit", record });
  }

  async function saveEditor(event: FormEvent) {
    event.preventDefault();
    if (!editor) return;
    const endpoint = editor.kind === "employee" ? "employees" : editor.kind === "category" ? "categories" : editor.kind === "dish" ? "dishes" : "setmeals";
    const body: Record<string, unknown> = { ...form };
    if (editor.kind === "dish" || editor.kind === "setmeal") body.price = Math.round(Number(form.price || 0) * 100);
    if (editor.mode === "edit") body.id = editor.record?.id;
    setSaving(true);
    try {
      await api(`/api/admin/${endpoint}`, { method: editor.mode === "create" ? "POST" : "PATCH", body: JSON.stringify(body) });
      setEditor(null);
      setToast(editor.mode === "create" ? "已新增" : "已保存");
      if (tab === "dashboard") await loadStats(); else await loadRecords();
      const cats = await api<{ records: Category[] }>("/api/admin/categories?page=1&pageSize=100");
      setCategoryOptions(cats.records);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "保存失败");
    } finally {
      setSaving(false);
    }
  }

  async function removeRecord(endpoint: string, id: number, label: string) {
    if (!window.confirm(`确定删除${label}吗？`)) return;
    try {
      await api(`/api/admin/${endpoint}?id=${id}`, { method: "DELETE" });
      setToast("已删除");
      await loadRecords();
    } catch (error) {
      setToast(error instanceof Error ? error.message : "删除失败");
    }
  }

  async function changeOrderStatus(order: Order, status: number) {
    try {
      await api("/api/admin/orders", { method: "PATCH", body: JSON.stringify({ id: order.id, status }) });
      setToast(status === 2 ? "已接单，后厨开始制作" : status === 3 ? "已交给骑手" : status === 4 ? "订单已完成" : "订单已取消");
      await loadRecords();
    } catch (error) {
      setToast(error instanceof Error ? error.message : "操作失败");
    }
  }

  function runSearch(event: FormEvent) {
    event.preventDefault();
    setPage(1);
    void loadRecords();
  }

  if (checkingAuth) return <div className="admin-loading"><span className="rabbit-mark"><span className="rabbit-ear rabbit-ear-left" /><span className="rabbit-ear rabbit-ear-right" /><span className="rabbit-face">南</span></span><p>正在打开兔南经营台…</p></div>;

  if (!session) {
    return (
      <main className="admin-login-page">
        <section className="admin-login-visual">
          <div className="login-brand"><AdminLogo /></div>
          <div className="login-quote"><span className="quote-rabbit">🐰</span><p>“认真做饭的人，<br />值得被好好看见。”</p><small>兔南今生 · 商家经营台</small></div>
          <div className="login-photo-stack"><img src="https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1000&q=85" alt="兔南后厨" /><span>南城兔耳巷 17 号<br />今日也在认真营业</span></div>
        </section>
        <section className="admin-login-panel">
          <div className="login-panel-inner">
            <p className="eyebrow">MERCHANT SIGN IN</p>
            <h1>欢迎回来，<br /><em>兔南店长。</em></h1>
            <p className="login-subtitle">登录后管理今日订单、菜品和一起工作的伙伴。</p>
            <form onSubmit={login} className="login-form">
              <label>用户名<div className="admin-input"><UserRound size={17} /><input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" placeholder="请输入用户名" /></div></label>
              <label>密码<div className="admin-input"><span className="lock-mark">··</span><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" placeholder="请输入密码" /></div></label>
              {loginError && <p className="form-error">{loginError}</p>}
              <button className="admin-primary full" type="submit" disabled={loggingIn}>{loggingIn ? "登录中…" : "登录经营台"} <ChevronRight size={17} /></button>
            </form>
            <div className="demo-account"><span>演示账号</span><code>admin / 123456</code><button type="button" onClick={() => { setUsername("admin"); setPassword("123456"); }}>一键填入</button></div>
            <Link href="/" className="back-store"><ChevronLeft size={15} /> 返回顾客点餐页</Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="admin-page">
      <aside className={`admin-sidebar ${sidebarOpen ? "open" : ""}`}>
        <AdminLogo />
        <nav className="admin-nav">
          <span className="nav-label">经营管理</span>
          {navItems.slice(0, 2).map((item) => <button key={item.id} type="button" className={tab === item.id ? "active" : ""} onClick={() => { setTab(item.id); setPage(1); setSearch(""); setSidebarOpen(false); }}><item.icon size={18} /><span>{item.label}</span>{item.id === "orders" && stats?.pending ? <b>{stats.pending}</b> : null}</button>)}
          <span className="nav-label">菜单管理</span>
          {navItems.slice(2, 5).map((item) => <button key={item.id} type="button" className={tab === item.id ? "active" : ""} onClick={() => { setTab(item.id); setPage(1); setSearch(""); setSidebarOpen(false); }}><item.icon size={18} /><span>{item.label}</span></button>)}
          <span className="nav-label">团队</span>
          {navItems.slice(5).map((item) => <button key={item.id} type="button" className={tab === item.id ? "active" : ""} onClick={() => { setTab(item.id); setPage(1); setSearch(""); setSidebarOpen(false); }}><item.icon size={18} /><span>{item.label}</span></button>)}
        </nav>
        <div className="sidebar-bottom"><Link href="/" target="_blank"><ExternalLink size={16} /> 查看店铺</Link><button type="button" onClick={() => void logout()}><LogOut size={16} /> 退出登录</button></div>
      </aside>
      <section className="admin-main">
        <header className="admin-topbar">
          <button className="mobile-menu-button" type="button" onClick={() => setSidebarOpen(!sidebarOpen)}><Menu size={20} /></button>
          <div><h1>{tabTitles[tab].title}</h1><p>{tabTitles[tab].subtitle}</p></div>
          <div className="admin-user"><span className="admin-avatar">{session.name.slice(0, 1)}</span><div><strong>{session.name}</strong><small>管理员 · {session.username}</small></div></div>
        </header>
        <div className="admin-content">
          {tab === "dashboard" && <Dashboard stats={stats} loading={loading} onRefresh={loadStats} onGoOrders={() => setTab("orders")} />}
          {tab === "orders" && <section className="admin-card"><TableToolbar search={search} setSearch={setSearch} onSearch={runSearch} onRefresh={loadRecords} extra={<select value={statusFilter} onChange={(event) => { setStatusFilter(Number(event.target.value)); setPage(1); }}><option value={0}>全部订单</option>{[1, 2, 3, 4, 5].map((status) => <option key={status} value={status}>{["待接单", "制作中", "配送中", "已完成", "已取消"][status - 1]}</option>)}</select>} /><OrdersTable records={records as unknown as Order[]} loading={loading} onStatus={changeOrderStatus} /><Pagination page={page} total={total} totalPages={Math.max(1, Math.ceil(total / 10))} onChange={setPage} /></section>}
          {tab === "dishes" && <section className="admin-card"><TableToolbar search={search} setSearch={setSearch} onSearch={runSearch} onRefresh={loadRecords} addLabel="新增菜品" onAdd={() => openCreate("dish")} /><DishesTable records={records as unknown as Dish[]} loading={loading} onEdit={(record) => openEdit("dish", record as unknown as Record<string, unknown>)} onDelete={(record) => removeRecord("dishes", record.id, `菜品「${record.name}」`)} /><Pagination page={page} total={total} totalPages={Math.max(1, Math.ceil(total / 10))} onChange={setPage} /></section>}
          {tab === "setmeals" && <section className="admin-card"><TableToolbar search={search} setSearch={setSearch} onSearch={runSearch} onRefresh={loadRecords} addLabel="新增套餐" onAdd={() => openCreate("setmeal")} /><SetmealsTable records={records as unknown as Setmeal[]} loading={loading} onEdit={(record) => openEdit("setmeal", record as unknown as Record<string, unknown>)} onDelete={(record) => removeRecord("setmeals", record.id, `套餐「${record.name}」`)} /><Pagination page={page} total={total} totalPages={Math.max(1, Math.ceil(total / 10))} onChange={setPage} /></section>}
          {tab === "categories" && <section className="admin-card"><TableToolbar search={search} setSearch={setSearch} onSearch={runSearch} onRefresh={loadRecords} addLabel="新增分类" onAdd={() => openCreate("category")} /><CategoriesTable records={records as unknown as Category[]} loading={loading} onEdit={(record) => openEdit("category", record as unknown as Record<string, unknown>)} onDelete={(record) => removeRecord("categories", record.id, `分类「${record.name}」`)} /><Pagination page={page} total={total} totalPages={Math.max(1, Math.ceil(total / 10))} onChange={setPage} /></section>}
          {tab === "employees" && <section className="admin-card"><TableToolbar search={search} setSearch={setSearch} onSearch={runSearch} onRefresh={loadRecords} addLabel="新增员工" onAdd={() => openCreate("employee")} /><EmployeesTable records={records as unknown as Employee[]} loading={loading} currentId={session.id} onEdit={(record) => openEdit("employee", record as unknown as Record<string, unknown>)} onDelete={(record) => removeRecord("employees", record.id, `员工「${record.name}」`)} /><Pagination page={page} total={total} totalPages={Math.max(1, Math.ceil(total / 10))} onChange={setPage} /></section>}
        </div>
        <nav className="mobile-admin-tabs" aria-label="手机管理导航">
          {navItems.filter((item) => ["dashboard", "orders", "dishes", "categories", "employees"].includes(item.id)).map((item) => <button key={item.id} type="button" className={tab === item.id ? "active" : ""} onClick={() => { setTab(item.id); setPage(1); setSearch(""); }}><item.icon size={19} /><span>{item.label.replace("管理", "")}</span></button>)}
        </nav>
      </section>
      {editor && <EditorModal editor={editor} form={form} setForm={setForm} categories={categoryOptions} saving={saving} onClose={() => setEditor(null)} onSubmit={saveEditor} />}
      {toast && <div className="toast">{toast}</div>}
    </main>
  );
}

