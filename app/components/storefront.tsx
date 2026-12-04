"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  Check,
  ChefHat,
  ChevronDown,
  ClipboardList,
  Home,
  Clock3,
  MapPin,
  Minus,
  Plus,
  Search,
  Send,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Trash2,
  X,
} from "lucide-react";
import { api } from "../lib/api";
import { AiOrderItem, AiOrderResult, CartLine, Dish, MenuData, Order, Setmeal, money, orderStatusLabel } from "../lib/types";

type StorefrontProps = { initialView?: "menu" | "orders" };
type AiChatMessage = { id: string; role: "user" | "assistant"; text: string; items?: AiOrderItem[] };

const aiQuickPrompts = ["一个人，30元以内，想吃辣", "两个人，想吃暖胃套餐", "清淡一点，有饭有汤", "想带点甜的收个尾"];

const fallbackImage = "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=82";

function ShopLogo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className={`shop-brand ${compact ? "shop-brand-compact" : ""}`} aria-label="兔南今生外卖首页">
      <span className="rabbit-mark" aria-hidden="true">
        <span className="rabbit-ear rabbit-ear-left" />
        <span className="rabbit-ear rabbit-ear-right" />
        <span className="rabbit-face">南</span>
      </span>
      <span className="shop-brand-copy">
        <strong>兔南今生</strong>
        <small>外卖 · 好好吃饭</small>
      </span>
    </Link>
  );
}

function QuantityControl({ quantity, onChange }: { quantity: number; onChange: (next: number) => void }) {
  return (
    <div className="quantity-control">
      <button type="button" onClick={() => onChange(Math.max(0, quantity - 1))} aria-label="减少数量">
        <Minus size={14} />
      </button>
      <span>{quantity}</span>
      <button type="button" onClick={() => onChange(quantity + 1)} aria-label="增加数量">
        <Plus size={14} />
      </button>
    </div>
  );
}

export default function Storefront({ initialView = "menu" }: StorefrontProps) {
  const isOrdersPage = initialView === "orders";
  const [menu, setMenu] = useState<MenuData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [activeCategory, setActiveCategory] = useState<number | "all">("all");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<{ number: string; amount: number; minutes: number } | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [orderLookup, setOrderLookup] = useState("");
  const [form, setForm] = useState({ consignee: "", phone: "", address: "", remark: "", payMethod: 1 });
  const [toast, setToast] = useState("");
  const [aiOpen, setAiOpen] = useState(false);
  const [aiInput, setAiInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessages, setAiMessages] = useState<AiChatMessage[]>([{ id: "welcome", role: "assistant", text: "我是兔南的点餐小助手。告诉我几个人、想吃什么口味、预算多少，我来帮你搭配。" }]);

  useEffect(() => {
    api<MenuData>("/api/menu")
      .then(setMenu)
      .catch((error) => setLoadError(error instanceof Error ? error.message : "菜单加载失败"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("tunan-cart");
      if (saved) setCart(JSON.parse(saved) as CartLine[]);
      const savedProfile = localStorage.getItem("tunan-profile");
      if (savedProfile) {
        const profile = JSON.parse(savedProfile) as typeof form;
        setForm((current) => ({ ...current, ...profile }));
        setOrderLookup(profile.phone || "");
      }
    } catch {
      // Ignore malformed local demo data.
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("tunan-cart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (isOrdersPage && orderLookup) void searchOrders(orderLookup);
    // The first lookup is intentionally triggered only for the saved phone.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOrdersPage]);

  const filtered = useMemo(() => {
    if (!menu) return [];
    const keyword = query.trim().toLowerCase();
    const dishItems = menu.dishes
      .filter((dish) => activeCategory === "all" || dish.categoryId === activeCategory)
      .filter((dish) => !keyword || `${dish.name}${dish.description}${dish.tag}`.toLowerCase().includes(keyword))
      .map((dish) => ({ type: "dish" as const, item: dish, categoryName: menu.categories.find((category) => category.id === dish.categoryId)?.name || "" }));
    const setmealItems = menu.setmeals
      .filter((setmeal) => activeCategory === "all" || setmeal.categoryId === activeCategory)
      .filter((setmeal) => !keyword || `${setmeal.name}${setmeal.description}`.toLowerCase().includes(keyword))
      .map((setmeal) => ({ type: "setmeal" as const, item: setmeal, categoryName: menu.categories.find((category) => category.id === setmeal.categoryId)?.name || "" }));
    return [...dishItems, ...setmealItems].sort((a, b) => (a.type === b.type ? 0 : a.type === "setmeal" ? -1 : 1));
  }, [menu, activeCategory, query]);

  const cartQuantity = cart.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = cart.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const deliveryFee = subtotal >= 4900 ? 0 : 300;
  const discount = subtotal >= 4900 ? 800 : 0;
  const payable = Math.max(0, subtotal + deliveryFee - discount);
  const categories = menu?.categories.filter((category) => category.type === 1) || [];

  function addItem(type: "dish" | "setmeal", item: Pick<Dish | Setmeal | AiOrderItem, "id" | "name" | "image" | "price" | "description">, announce = true) {
    const key = `${type}-${item.id}`;
    setCart((current) => {
      const existing = current.find((line) => line.key === key);
      if (existing) return current.map((line) => line.key === key ? { ...line, quantity: line.quantity + 1 } : line);
      return [...current, {
        key,
        type,
        id: item.id,
        name: item.name,
        image: item.image,
        price: item.price,
        quantity: 1,
        description: item.description,
      }];
    });
    if (announce) setToast(`已加入 ${item.name}`);
  }

  async function askAi(rawMessage: string) {
    const message = rawMessage.trim();
    if (!message || aiLoading) return;
    const userMessage: AiChatMessage = { id: `u-${Date.now()}`, role: "user", text: message };
    setAiMessages((current) => [...current, userMessage]);
    setAiInput("");
    setAiLoading(true);
    try {
      const result = await api<AiOrderResult>("/api/ai/order", { method: "POST", body: JSON.stringify({ message }) });
      setAiMessages((current) => [...current, { id: `a-${Date.now()}`, role: "assistant", text: result.reply, items: result.items }]);
    } catch (error) {
      setAiMessages((current) => [...current, { id: `e-${Date.now()}`, role: "assistant", text: error instanceof Error ? error.message : "我刚刚走神了，再说一次好吗？" }]);
    } finally {
      setAiLoading(false);
    }
  }

  function addAiItem(item: AiOrderItem) {
    addItem(item.type, item);
  }

  function addAllAiItems(items: AiOrderItem[]) {
    items.forEach((item) => addItem(item.type, item, false));
    setToast(`已把 ${items.length} 份推荐加入购物车`);
  }

  function setQuantity(key: string, quantity: number) {
    setCart((current) => quantity <= 0 ? current.filter((line) => line.key !== key) : current.map((line) => line.key === key ? { ...line, quantity } : line));
  }

  async function submitOrder() {
    if (!form.consignee.trim()) return setToast("请填写收货人");
    if (!/^1\d{10}$/.test(form.phone)) return setToast("请填写正确的手机号");
    if (form.address.trim().length < 5) return setToast("请填写完整地址");
    setSubmitting(true);
    try {
      const result = await api<{ number: string; amount: number; estimatedMinutes: number }>("/api/orders", {
        method: "POST",
        body: JSON.stringify({
          items: cart.map((line) => ({ type: line.type, id: line.id, quantity: line.quantity })),
          consignee: form.consignee,
          phone: form.phone,
          address: form.address,
          remark: form.remark,
          payMethod: form.payMethod,
        }),
      });
      localStorage.setItem("tunan-profile", JSON.stringify(form));
      setCart([]);
      setCheckoutOpen(false);
      setCartOpen(false);
      setSuccess(result);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "下单失败");
    } finally {
      setSubmitting(false);
    }
  }

  async function searchOrders(phone = orderLookup) {
    if (!/^1\d{10}$/.test(phone)) {
      setToast("请输入下单时使用的手机号");
      return;
    }
    setOrdersLoading(true);
    try {
      setOrders(await api<Order[]>(`/api/orders?phone=${encodeURIComponent(phone)}`));
    } catch (error) {
      setToast(error instanceof Error ? error.message : "订单查询失败");
    } finally {
      setOrdersLoading(false);
    }
  }

  return (
    <main className="store-page">
      <div className="top-ribbon">
        <span><Sparkles size={13} /> 南城今日限定：满 49 元减 8 元，再免配送费</span>
        <span className="ribbon-side"><Clock3 size={13} /> 10:30 - 22:30 现做供应</span>
      </div>

      <header className="store-header">
        <ShopLogo />
        <nav className="store-nav" aria-label="主导航">
          <Link className={!isOrdersPage ? "active" : ""} href="/">今日菜单</Link>
          <Link className={isOrdersPage ? "active" : ""} href="/orders">我的订单</Link>
          <Link href="/admin">商家后台</Link>
        </nav>
        <div className="header-actions">
          <button className="location-pill" type="button" onClick={() => setToast("当前配送范围：南城兔耳巷 3 公里内")}>
            <MapPin size={15} /> 南城 · 兔耳巷 <ChevronDown size={13} />
          </button>
          <button className="bag-button" type="button" onClick={() => setCartOpen(true)} aria-label="打开购物车">
            <ShoppingBag size={18} />
            {cartQuantity > 0 && <span>{cartQuantity}</span>}
          </button>
        </div>
      </header>

      {isOrdersPage ? (
        <section className="orders-page section-shell">
          <div className="orders-head">
            <div>
              <p className="eyebrow">TRACK YOUR MEAL</p>
              <h1>订单去哪儿了？</h1>
              <p>输入下单手机号，看看兔南正在为你准备哪一顿。</p>
            </div>
            <div className="orders-rabbit" aria-hidden="true">兔</div>
          </div>
          <div className="order-search-card">
            <label htmlFor="order-phone">下单手机号</label>
            <div className="order-search-row">
              <div className="search-field large"><Search size={18} /><input id="order-phone" value={orderLookup} onChange={(event) => setOrderLookup(event.target.value)} placeholder="例如 13800000001" inputMode="tel" /></div>
              <button className="primary-button" type="button" onClick={() => void searchOrders()} disabled={ordersLoading}>
                {ordersLoading ? "查询中…" : "查询订单"} <ArrowRight size={17} />
              </button>
            </div>
          </div>
          <div className="order-history">
            {orders.length === 0 ? (
              <div className="empty-orders">
                <span>🥕</span>
                <h2>还没有找到订单</h2>
                <p>如果你刚下单，可以用同一手机号再来看看。</p>
                <Link href="/" className="secondary-button">去点一份好吃的</Link>
              </div>
            ) : orders.map((order) => (
              <article className="order-history-card" key={order.id}>
                <div className="order-history-top">
                  <div><span className={`status-pill status-${order.status}`}>{orderStatusLabel[order.status] || "处理中"}</span><small>订单号 {order.number}</small></div>
                  <strong>¥{money(order.amount)}</strong>
                </div>
                <div className="order-history-items">
                  {order.items?.map((item) => <span key={item.id}>{item.name} × {item.number}</span>)}
                </div>
                <div className="order-history-bottom">
                  <span><MapPin size={14} /> {order.address}</span>
                  <span>{order.orderTime}</span>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <>
          <section className="hero section-shell">
            <div className="hero-copy">
              <div className="hero-kicker"><span className="pulse-dot" /> 南城小馆 · 今日现做</div>
              <h1>今晚这顿，<br /><em>交给兔南。</em></h1>
              <p className="hero-warmth"><span>因为你的出现，</span>让这里有了温暖。</p>
              <p className="hero-subtitle">一锅热汤、一碗好饭，还有一只认真催你按时吃饭的小兔子。</p>
              <div className="hero-proof">
                <div className="avatar-stack"><span>满</span><span>南</span><span>食</span></div>
                <div><strong>4.9</strong><span className="stars">★★★★★</span><small>来自 2,860 位南城食客</small></div>
              </div>
              <div className="hero-actions">
                <a className="primary-button" href="#menu">开始点餐 <ArrowDown size={17} /></a>
                <Link className="text-button" href="/orders">查看我的订单 <ArrowRight size={16} /></Link>
                <button className="ai-hero-button" type="button" onClick={() => setAiOpen(true)}><Sparkles size={16} /> AI 帮我点</button>
              </div>
              <div className="hero-metrics">
                <div><strong>28<small>分钟</small></strong><span>平均送达</span></div>
                <div><strong>100<small>%</small></strong><span>当日现做</span></div>
                <div><strong>0<small>元</small></strong><span>满 49 免配送</span></div>
              </div>
            </div>
            <div className="hero-visual">
              <div className="hero-image-frame">
                <img src="https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1200&q=88" alt="热腾腾的兔南招牌料理" />
                <div className="hero-stamp"><span>GOOD</span><strong> FOOD</strong><small>南城小馆</small></div>
              </div>
              <div className="floating-review">
                <div className="review-icon"><ChefHat size={20} /></div>
                <div><strong>“像被认真照顾了一顿”</strong><span>—— 小林，今天的第 3 次回购</span></div>
              </div>
              <div className="floating-delivery">
                <span className="delivery-dot" />
                <div><strong>骑手已取餐</strong><span>预计 8 分钟后到达</span></div>
              </div>
            </div>
          </section>

          <section className="marquee-strip" aria-label="本店特色">
            <div>当日熬汤 <span>✦</span> 现炒现做 <span>✦</span> 不好吃找店长 <span>✦</span> 南城 3 公里热送 <span>✦</span> 每日 10:30 开门</div>
          </section>

          <section className="menu-section section-shell" id="menu">
            <div className="section-heading">
              <div>
                <p className="eyebrow">TODAY&apos;S MENU</p>
                <h2>挑一份，<em>热乎的。</em></h2>
              </div>
              <div className="search-field"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜一搜鸡腿饭、鸡汤…" aria-label="搜索菜品" /></div>
            </div>

            <div className="menu-layout">
              <aside className="category-panel">
                <span className="category-title">菜单分类</span>
                <button type="button" className={activeCategory === "all" ? "active" : ""} onClick={() => setActiveCategory("all")}><span>全部好味</span><b>{menu ? menu.dishes.length + menu.setmeals.length : 0}</b></button>
                {categories.map((category) => (
                  <button type="button" key={category.id} className={activeCategory === category.id ? "active" : ""} onClick={() => setActiveCategory(category.id)}>
                    <span>{category.name}</span><b>{menu?.dishes.filter((dish) => dish.categoryId === category.id).length || 0}</b>
                  </button>
                ))}
                <div className="category-note"><span>🐰</span><p>不知道吃什么？<br />试试店长搭配的套餐。</p></div>
              </aside>

              <div className="menu-content">
                {loading ? (
                  <div className="menu-loading">{[1, 2, 3, 4].map((item) => <span key={item} />)}</div>
                ) : loadError ? (
                  <div className="menu-error"><h3>菜单暂时没端上来</h3><p>{loadError}</p><button className="secondary-button" onClick={() => location.reload()}>再试一次</button></div>
                ) : filtered.length === 0 ? (
                  <div className="menu-error"><h3>没搜到这份好味</h3><p>换个关键词，或者看看全部菜单。</p><button className="secondary-button" onClick={() => { setQuery(""); setActiveCategory("all"); }}>看看全部</button></div>
                ) : (
                  <div className="dish-grid">
                    {filtered.map(({ type, item, categoryName }) => {
                      const inCart = cart.find((line) => line.key === `${type}-${item.id}`);
                      return (
                        <article className="dish-card" key={`${type}-${item.id}`}>
                          <div className="dish-photo">
                            <img src={item.image || fallbackImage} alt={item.name} onError={(event) => { event.currentTarget.src = fallbackImage; }} />
                            {('tag' in item && item.tag) && <span className="dish-tag">{item.tag}</span>}
                            {type === "setmeal" && <span className="dish-tag setmeal-tag">套餐更划算</span>}
                            <span className="dish-category">{categoryName}</span>
                          </div>
                          <div className="dish-body">
                            <h3>{item.name}</h3>
                            <p>{item.description}</p>
                            <div className="dish-meta"><span><Star size={12} fill="currentColor" /> 4.9</span><span>月售 {item.sales >= 1000 ? `${(item.sales / 1000).toFixed(1)}k` : item.sales}</span></div>
                            <div className="dish-footer">
                              <div className="dish-price"><small>¥</small><strong>{money(item.price)}</strong></div>
                              {inCart ? <QuantityControl quantity={inCart.quantity} onChange={(next) => setQuantity(inCart.key, next)} /> : <button className="add-button" type="button" onClick={() => addItem(type, item)} aria-label={`加入 ${item.name}`}><Plus size={18} /></button>}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </section>

          <section className="story-section section-shell">
            <div className="story-image"><img src="https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1200&q=84" alt="兔南小馆的后厨" /></div>
            <div className="story-copy">
              <p className="eyebrow">A LITTLE STORE, A BIG MEAL</p>
              <h2>一只兔子的<br /><em>认真厨房。</em></h2>
              <p>兔南不追求做很多，只想把每一份饭认真做完。汤要当天熬，鸡腿要现烤，连配菜都要过一遍自己的嘴。</p>
              <div className="story-checks"><span><Check size={15} /> 每日新鲜采购</span><span><Check size={15} /> 不预制、不久放</span><span><Check size={15} /> 30 分钟热送</span></div>
              <Link href="/admin" className="text-button"><Store size={16} /> 进入商家后台 <ArrowRight size={15} /></Link>
            </div>
          </section>
        </>
      )}

      <nav className="mobile-app-nav" aria-label="手机 App 导航">
        <Link href="/" className={!isOrdersPage ? "active" : ""}><Home size={20} /><span>点餐</span></Link>
        <Link href="/orders" className={isOrdersPage ? "active" : ""}><ClipboardList size={20} /><span>订单</span></Link>
        <button type="button" onClick={() => setAiOpen(true)}><Sparkles size={20} /><span>AI点餐</span></button>
        <Link href="/admin"><Store size={20} /><span>经营</span></Link>
      </nav>

      <footer className="store-footer section-shell">
        <ShopLogo compact />
        <p>认真做饭，准时送到。兔南今生外卖 · 南城兔耳巷 17 号</p>
        <div><Link href="/admin">商家登录</Link><span>·</span><Link href="/orders">订单查询</Link><span>·</span><span>客服 400-888-0520</span></div>
      </footer>


      <button className="ai-floating-button" type="button" onClick={() => setAiOpen(true)} aria-label="打开 AI 点餐助手">
        <span><Sparkles size={19} /></span><b>AI 点餐</b>
      </button>

      {aiOpen && (
        <div className="ai-panel-backdrop" onMouseDown={() => setAiOpen(false)}>
          <aside className="ai-panel" onMouseDown={(event) => event.stopPropagation()} aria-label="AI 点餐助手">
            <div className="ai-panel-head">
              <div className="ai-avatar"><Sparkles size={19} /></div>
              <div><strong>兔南 AI 点餐顾问</strong><span><i /> 正在根据今天的菜单思考</span></div>
              <button type="button" className="icon-button" onClick={() => setAiOpen(false)} aria-label="关闭 AI 点餐"><X size={18} /></button>
            </div>
            <div className="ai-chat-body">
              <div className="ai-date-line">今天想吃什么？</div>
              {aiMessages.map((message) => (
                <div key={message.id} className={`ai-message ${message.role}`}>
                  {message.role === "assistant" && <span className="ai-message-mark">🐰</span>}
                  <div className="ai-message-content">
                    <p>{message.text}</p>
                    {message.items?.length ? (
                      <div className="ai-recommendations">
                        {message.items.map((item) => (
                          <div className="ai-recommend-card" key={`${item.type}-${item.id}`}>
                            <img src={item.image || fallbackImage} alt={item.name} />
                            <div><strong>{item.name}</strong><small>{item.reason}</small><span>¥{money(item.price)}</span></div>
                            <button type="button" onClick={() => addAiItem(item)} aria-label={`加入 ${item.name}`}><Plus size={16} /></button>
                          </div>
                        ))}
                        {message.items.length > 1 && <button className="ai-add-all" type="button" onClick={() => addAllAiItems(message.items!)}>全部加入购物车 · ¥{money(message.items.reduce((sum, item) => sum + item.price * item.quantity, 0))} <ArrowRight size={15} /></button>}
                      </div>
                    ) : null}
                  </div>
                </div>
              ))}
              {aiLoading && <div className="ai-message assistant"><span className="ai-message-mark">🐰</span><div className="ai-typing"><i /><i /><i /></div></div>}
            </div>
            <div className="ai-quick-prompts">
              {aiQuickPrompts.map((prompt) => <button key={prompt} type="button" onClick={() => void askAi(prompt)} disabled={aiLoading}>{prompt}</button>)}
            </div>
            <form className="ai-composer" onSubmit={(event) => { event.preventDefault(); void askAi(aiInput); }}>
              <input value={aiInput} onChange={(event) => setAiInput(event.target.value)} placeholder="例如：两个人，想吃暖胃的，预算80" aria-label="告诉 AI 你想吃什么" />
              <button type="submit" disabled={!aiInput.trim() || aiLoading} aria-label="发送"><Send size={18} /></button>
            </form>
          </aside>
        </div>
      )}

      {cartQuantity > 0 && !cartOpen && (
        <button className="mobile-cart-bar" type="button" onClick={() => setCartOpen(true)}>
          <span className="mobile-cart-icon"><ShoppingBag size={20} /><b>{cartQuantity}</b></span>
          <span><small>合计</small><strong>¥{money(payable)}</strong></span>
          <span className="mobile-cart-cta">去结算 <ArrowRight size={16} /></span>
        </button>
      )}

      {cartOpen && (
        <div className="drawer-backdrop" onMouseDown={() => setCartOpen(false)}>
          <aside className="cart-drawer" onMouseDown={(event) => event.stopPropagation()} aria-label="购物车">
            <div className="cart-head"><div><p className="eyebrow">YOUR BAG</p><h2>今晚吃这些</h2></div><button type="button" className="icon-button" onClick={() => setCartOpen(false)} aria-label="关闭购物车"><X size={19} /></button></div>
            {cart.length === 0 ? (
              <div className="empty-cart"><span>🥕</span><h3>购物车空空的</h3><p>去挑一份热乎的饭吧。</p><button className="secondary-button" type="button" onClick={() => { setCartOpen(false); document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" }); }}>去点餐</button></div>
            ) : (
              <>
                <div className="cart-lines">
                  {cart.map((line) => (
                    <div className="cart-line" key={line.key}>
                      <img src={line.image || fallbackImage} alt="" />
                      <div><strong>{line.name}</strong><span>¥{money(line.price)}</span><div><QuantityControl quantity={line.quantity} onChange={(next) => setQuantity(line.key, next)} /><button type="button" className="remove-line" onClick={() => setQuantity(line.key, 0)} aria-label="删除"><Trash2 size={14} /></button></div></div>
                    </div>
                  ))}
                </div>
                <div className="cart-summary">
                  <div><span>商品小计</span><strong>¥{money(subtotal)}</strong></div>
                  <div><span>配送费</span><strong>{deliveryFee ? `¥${money(deliveryFee)}` : "免配送费"}</strong></div>
                  {discount > 0 && <div className="discount-row"><span>满减优惠</span><strong>-¥{money(discount)}</strong></div>}
                  <div className="cart-total"><span>今晚合计</span><strong>¥{money(payable)}</strong></div>
                  <button className="primary-button full" type="button" onClick={() => { setCartOpen(false); setCheckoutOpen(true); }}>填写配送信息 <ArrowRight size={17} /></button>
                  <p className="cart-hint">满 ¥49 免配送费，再减 ¥8</p>
                </div>
              </>
            )}
          </aside>
        </div>
      )}

      {checkoutOpen && (
        <div className="modal-backdrop">
          <div className="checkout-modal" role="dialog" aria-modal="true" aria-labelledby="checkout-title">
            <button type="button" className="modal-close" onClick={() => setCheckoutOpen(false)} aria-label="关闭"><X size={19} /></button>
            <div className="checkout-title"><span>🐰</span><div><p className="eyebrow">ALMOST THERE</p><h2 id="checkout-title">把它送到你手里</h2></div></div>
            <div className="checkout-grid">
              <div className="checkout-form">
                <label>收货人<input value={form.consignee} onChange={(event) => setForm({ ...form, consignee: event.target.value })} placeholder="怎么称呼你？" /></label>
                <label>手机号<input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="11 位手机号" inputMode="tel" /></label>
                <label className="full-label">配送地址<input value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} placeholder="小区、楼栋、门牌号" /></label>
                <label className="full-label">备注<textarea value={form.remark} onChange={(event) => setForm({ ...form, remark: event.target.value })} placeholder="少辣、不要葱，或者给骑手的话" rows={2} /></label>
                <fieldset className="pay-choice">
                  <legend>支付方式</legend>
                  <label className={form.payMethod === 1 ? "selected" : ""}><input type="radio" checked={form.payMethod === 1} onChange={() => setForm({ ...form, payMethod: 1 })} /> 微信支付</label>
                  <label className={form.payMethod === 2 ? "selected" : ""}><input type="radio" checked={form.payMethod === 2} onChange={() => setForm({ ...form, payMethod: 2 })} /> 到店/到付</label>
                </fieldset>
              </div>
              <aside className="checkout-summary">
                <h3>订单小票</h3>
                <div className="checkout-lines">{cart.map((line) => <div key={line.key}><span>{line.name} × {line.quantity}</span><strong>¥{money(line.price * line.quantity)}</strong></div>)}</div>
                <div className="checkout-totals"><div><span>小计</span><span>¥{money(subtotal)}</span></div><div><span>配送费</span><span>{deliveryFee ? `¥${money(deliveryFee)}` : "¥0"}</span></div>{discount > 0 && <div className="discount-row"><span>优惠</span><span>-¥{money(discount)}</span></div>}<div className="checkout-final"><span>共需支付</span><strong>¥{money(payable)}</strong></div></div>
                <button className="primary-button full" type="button" disabled={submitting} onClick={() => void submitOrder()}>{submitting ? "正在通知后厨…" : "确认下单"} <ArrowRight size={17} /></button>
                <p className="checkout-note">下单即表示同意兔南的配送说明。</p>
              </aside>
            </div>
          </div>
        </div>
      )}

      {success && (
        <div className="modal-backdrop success-backdrop">
          <div className="success-modal" role="dialog" aria-modal="true">
            <div className="success-rabbit">🐰</div>
            <p className="eyebrow">ORDER PLACED</p>
            <h2>后厨已经收到啦！</h2>
            <p>兔南正在认真准备你的一餐。预计 <strong>{success.minutes} 分钟</strong>送到。</p>
            <div className="success-ticket"><span>订单号</span><strong>{success.number}</strong><span>实付</span><strong>¥{money(success.amount)}</strong></div>
            <div className="success-actions"><Link href="/orders" className="primary-button">查看订单 <ArrowRight size={16} /></Link><button className="secondary-button" type="button" onClick={() => setSuccess(null)}>继续逛逛</button></div>
          </div>
        </div>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  );
}

