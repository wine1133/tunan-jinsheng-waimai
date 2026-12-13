const app = document.getElementById("app");
const money = (fen) => (fen / 100).toFixed(fen % 100 === 0 ? 0 : 2);
const read = (key, fallback) => { try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; } catch { return fallback; } };
const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

const categories = [
  { id: 1, type: 1, name: "兔南招牌", sort: 1 }, { id: 2, type: 1, name: "暖心主食", sort: 2 },
  { id: 3, type: 1, name: "清爽小食", sort: 3 }, { id: 4, type: 1, name: "甜饮时刻", sort: 4 },
  { id: 5, type: 2, name: "一人食套餐", sort: 1 }, { id: 6, type: 2, name: "双人分享餐", sort: 2 },
];
const seedDishes = [
  { id: 101, name: "兔南秘制鸡腿饭", categoryId: 1, type: "dish", price: 3200, image: "https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?auto=format&fit=crop&w=900&q=82", description: "整只去骨鸡腿，慢烤出脆皮，配一勺灵魂葱油。", status: 1, sales: 2380, tag: "店长推荐" },
  { id: 102, name: "黑椒牛柳饭", categoryId: 1, type: "dish", price: 3600, image: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=82", description: "现炒牛柳裹满黑椒汁，配溏心蛋和时蔬。", status: 1, sales: 1864, tag: "人气" },
  { id: 103, name: "番茄肥牛乌冬", categoryId: 2, type: "dish", price: 3380, image: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=900&q=82", description: "酸甜番茄汤底，肥牛与乌冬吸饱汤汁。", status: 1, sales: 1429, tag: "暖胃" },
  { id: 104, name: "葱油拌面", categoryId: 2, type: "dish", price: 2200, image: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=900&q=82", description: "细面弹牙，葱香焦脆，拌开就是小时候的味道。", status: 1, sales: 968, tag: "" },
  { id: 105, name: "鲜肉小馄饨", categoryId: 3, type: "dish", price: 1800, image: "https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=900&q=82", description: "薄皮鲜肉，紫菜虾皮清汤，一口一个。", status: 1, sales: 1222, tag: "现包" },
  { id: 106, name: "菌菇鸡汤", categoryId: 3, type: "dish", price: 1600, image: "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=900&q=82", description: "六小时慢炖，汤清味浓，暖到胃里。", status: 1, sales: 741, tag: "" },
  { id: 107, name: "桂花酒酿圆子", categoryId: 4, type: "dish", price: 1200, image: "https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=900&q=82", description: "桂花蜜与酒酿的香气，软糯小圆子。", status: 1, sales: 688, tag: "甜度刚好" },
  { id: 108, name: "兔耳茉莉冻", categoryId: 4, type: "dish", price: 1400, image: "https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=900&q=82", description: "茉莉冷萃茶配奶冻，清爽不腻。", status: 1, sales: 535, tag: "新品" },
];
const seedSetmeals = [
  { id: 201, name: "兔南招牌一人食", categoryId: 5, type: "setmeal", price: 3980, image: "https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?auto=format&fit=crop&w=900&q=82", description: "鸡腿饭 + 菌菇鸡汤 + 兔耳茉莉冻", status: 1, sales: 1224, tag: "" },
  { id: 202, name: "番茄肥牛暖心餐", categoryId: 5, type: "setmeal", price: 3880, image: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=900&q=82", description: "番茄肥牛乌冬 + 鲜肉小馄饨 + 桂花圆子", status: 1, sales: 865, tag: "" },
  { id: 203, name: "今晚好好吃饭双人餐", categoryId: 6, type: "setmeal", price: 6980, image: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=82", description: "黑椒牛柳饭 + 鸡腿饭 + 小馄饨 + 2杯饮品", status: 1, sales: 671, tag: "" },
];
let menu = read("tunan-static-menu", [...seedDishes, ...seedSetmeals]);
let orders = read("tunan-static-orders", [{ id: 1, number: "TN20261213001", status: 1, amount: 5600, phone: "13800000001", consignee: "南城食客", address: "兔耳巷 17 号", orderTime: "2026-12-13 12:10:00", items: [{ name: "兔南秘制鸡腿饭", number: 2 }] }]);
const state = {
  category: "all", query: "", cart: read("tunan-static-cart", []), cartOpen: false, checkoutOpen: false, success: null,
  aiOpen: false, aiInput: "", aiTyping: false,
  aiMessages: [{ id: "welcome", role: "assistant", text: "我是兔南的点餐小助手。告诉我几个人、想吃什么口味、预算多少，我来帮你搭配。" }],
  adminTab: "overview", adminSession: sessionStorage.getItem("tunan-static-admin") === "1",
  lookupPhone: localStorage.getItem("tunan-static-phone") || "", lookupResults: null, toast: "",
};
function totals() {
  const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const deliveryFee = subtotal >= 4900 ? 0 : 300;
  const discount = subtotal >= 4900 ? 800 : 0;
  return { subtotal, deliveryFee, discount, payable: Math.max(0, subtotal + deliveryFee - discount) };
}
function toast(message) { state.toast = message; render(); clearTimeout(toast.timer); toast.timer = setTimeout(() => { state.toast = ""; render(); }, 2200); }
function cartCount() { return state.cart.reduce((sum, item) => sum + item.quantity, 0); }
function itemKey(item) { return `${item.type}-${item.id}`; }
function addCart(item, announce = true) {
  const key = itemKey(item);
  const existing = state.cart.find((line) => line.key === key);
  if (existing) existing.quantity += 1; else state.cart.push({ ...item, key, quantity: 1 });
  save("tunan-static-cart", state.cart);
  if (announce) toast(`已加入 ${item.name}`); else render();
}
function setQuantity(key, quantity) {
  state.cart = quantity <= 0 ? state.cart.filter((line) => line.key !== key) : state.cart.map((line) => line.key === key ? { ...line, quantity } : line);
  save("tunan-static-cart", state.cart); render();
}
function categoryName(id) { return categories.find((item) => item.id === id)?.name || ""; }
function filteredMenu() {
  const query = state.query.trim().toLowerCase();
  return menu.filter((item) => item.status === 1).filter((item) => state.category === "all" || item.categoryId === state.category)
    .filter((item) => !query || `${item.name}${item.description}${item.tag || ""}`.toLowerCase().includes(query))
    .sort((a, b) => a.type === b.type ? a.categoryId - b.categoryId : a.type === "setmeal" ? -1 : 1);
}
function parseBudget(text) {
  const matches = [...text.matchAll(/(\d{2,4})\s*(?:元|块|以内|以下)?/g)].map((match) => Number(match[1]) * 100).filter((value) => value >= 800);
  return matches.length ? Math.min(...matches) : null;
}
function aiRecommend(message) {
  const text = message.toLowerCase();
  const people = /两个人|二人|双人|情侣|两人|2人/.test(text) ? 2 : /三个人|三人|3人/.test(text) ? 3 : 1;
  const budget = parseBudget(text), spicy = /辣|重口|黑椒|够味|下饭/.test(text), light = /清淡|不辣|养生|少油|舒服/.test(text);
  const soup = /汤|暖胃|热乎|冷/.test(text), rice = /饭|主食|扛饿|吃得饱/.test(text), noodle = /面|粉|乌冬/.test(text), sweet = /甜|饮品|奶茶|下午茶|解腻/.test(text), combo = /套餐|搭配|组合|帮我点|不知道吃什么/.test(text);
  const scored = menu.filter((item) => item.status === 1).map((item) => {
    const blob = `${item.name}${item.description}${item.tag || ""}${categoryName(item.categoryId)}`; let score = 40;
    if (text.includes(item.name)) score += 120; if (item.type === "setmeal") score += people > 1 ? 46 : 12;
    if (people > 1 && categoryName(item.categoryId).includes("双人")) score += 45; if (people === 1 && categoryName(item.categoryId).includes("一人")) score += 24;
    if (spicy && /辣|黑椒|椒|葱油/.test(blob)) score += 28; if (light && /汤|鸡汤|馄饨|清淡|茉莉|圆子/.test(blob)) score += 30;
    if (soup && /汤|乌冬|馄饨|暖胃/.test(blob)) score += 36; if (rice && /饭|鸡腿|牛柳/.test(blob)) score += 32;
    if (noodle && /面|乌冬/.test(blob)) score += 38; if (sweet && /甜|酒酿|茉莉|茶|圆子/.test(blob)) score += 45;
    if (combo && item.type === "setmeal") score += 25; if (budget && item.price <= budget) score += 12; if (budget && item.price > budget) score -= 80;
    return { ...item, score };
  }).sort((a, b) => b.score - a.score);
  const chosen = []; const add = (item) => { if (item && !chosen.some((x) => itemKey(x) === itemKey(item)) && (!budget || !chosen.length || chosen.reduce((s, x) => s + x.price, 0) + item.price <= budget)) chosen.push(item); };
  add(scored[0]); if (people > 1 && chosen[0]?.type !== "setmeal") add(scored.find((item) => item.type === "setmeal" && (!budget || item.price + chosen[0].price <= budget)));
  if (!sweet) add(scored.find((item) => item.categoryId === 3)); if (sweet || chosen.length < 2) add(scored.find((item) => item.categoryId === 4));
  const items = (chosen.length ? chosen : scored.slice(0, 1)).map((item) => ({ ...item, quantity: 1, reason: item.type === "setmeal" ? "一份直接搭配好，省心也更容易凑齐主食和小食" : soup ? "热乎、舒服，适合你现在想要的暖胃感" : sweet ? "带一点甜和清爽，给这一餐收个尾" : spicy ? "味道更足，拌开以后很下饭" : "口味稳妥，是兔南今天很受欢迎的一份" }));
  const total = items.reduce((sum, item) => sum + item.price, 0); const preference = spicy ? "口味足一点" : light || soup ? "清淡暖胃一点" : sweet ? "想带点甜的收尾" : "想吃得舒服一点";
  return { reply: `我按“${people > 1 ? `${people} 人吃` : "一个人吃"}、${preference}”挑好了，合计约 ¥${money(total)}${budget ? `，没有超过你的 ¥${money(budget)} 预算` : ""}。${items.length > 1 ? "主餐和小食都配上了，点击下面就能一起加入购物车。" : "这份最贴近你刚才说的感觉，点击下面就能加入购物车。"}`, items, total };
}

function brand(compact = false) {
  return `<a href="#/" class="shop-brand ${compact ? "shop-brand-compact" : ""}"><span class="rabbit-mark ${compact ? "small" : ""}"><span class="rabbit-ear rabbit-ear-left"></span><span class="rabbit-ear rabbit-ear-right"></span><span class="rabbit-face">南</span></span><span class="shop-brand-copy"><strong>兔南今生</strong><small>外卖 · 好好吃饭</small></span></a>`;
}
function header() {
  return `<div class="top-ribbon"><span>✦ 南城今日限定：满 49 元减 8 元，再免配送费</span><span class="ribbon-side">◷ 10:30 - 22:30 现做供应</span></div>
  <header class="store-header">${brand()}<nav class="store-nav"><a class="active" href="#/">今日菜单</a><a href="#/orders">我的订单</a><a href="#/admin">商家后台</a></nav><div class="header-actions"><button class="location-pill" data-action="toast" data-message="当前配送范围：南城兔耳巷 3 公里内">📍 南城 · 兔耳巷⌄</button><button class="bag-button" data-action="open-cart" aria-label="打开购物车">🛍${cartCount() ? `<span>${cartCount()}</span>` : ""}</button></div></header>`;
}
function mobileNav() {
  return `<nav class="mobile-app-nav"><a class="active" href="#/">⌂<span>点餐</span></a><a href="#/orders">▤<span>订单</span></a><button data-action="open-ai">✦<span>AI点餐</span></button><a href="#/admin">⌂<span>经营</span></a></nav>`;
}
function cards(items) {
  if (!items.length) return `<div class="menu-error"><h3>没搜到这份好味</h3><p>换个关键词，或者看看全部菜单。</p><button class="secondary-button" data-action="clear-filter">看看全部</button></div>`;
  return `<div class="dish-grid">${items.map((item) => {
    const inCart = state.cart.find((line) => line.key === itemKey(item));
    return `<article class="dish-card"><div class="dish-photo"><img src="${item.image}" alt="${esc(item.name)}"><span class="dish-tag ${item.type === "setmeal" ? "setmeal-tag" : ""}">${item.type === "setmeal" ? "套餐更划算" : esc(item.tag || "今日好味")}</span><span class="dish-category">${esc(categoryName(item.categoryId))}</span></div><div class="dish-body"><h3>${esc(item.name)}</h3><p>${esc(item.description)}</p><div class="dish-meta"><span>★ 4.9</span><span>月售 ${item.sales >= 1000 ? `${(item.sales / 1000).toFixed(1)}k` : item.sales}</span></div><div class="dish-footer"><div class="dish-price"><small>¥</small><strong>${money(item.price)}</strong></div>${inCart ? `<div class="quantity-control"><button data-action="dec" data-key="${inCart.key}">−</button><span>${inCart.quantity}</span><button data-action="add" data-type="${item.type}" data-id="${item.id}">+</button></div>` : `<button class="add-button" data-action="add" data-type="${item.type}" data-id="${item.id}">+</button>`}</div></div></article>`;
  }).join("")}</div>`;
}
function aiPanel() {
  if (!state.aiOpen) return "";
  return `<div class="ai-panel-backdrop" data-action="close-ai"><aside class="ai-panel" data-stop="true"><div class="ai-panel-head"><div class="ai-avatar">✦</div><div><strong>兔南 AI 点餐顾问</strong><span><i></i> 正在根据今天的菜单思考</span></div><button class="icon-button" data-action="close-ai">×</button></div><div class="ai-chat-body"><div class="ai-date-line">今天想吃什么？</div>${state.aiMessages.map((message) => `<div class="ai-message ${message.role}">${message.role === "assistant" ? `<span class="ai-message-mark">🐰</span>` : ""}<div class="ai-message-content"><p>${esc(message.text)}</p>${message.items?.length ? `<div class="ai-recommendations">${message.items.map((item) => `<div class="ai-recommend-card"><img src="${item.image}" alt=""><div><strong>${esc(item.name)}</strong><small>${esc(item.reason)}</small><span>¥${money(item.price)}</span></div><button data-action="add-ai" data-type="${item.type}" data-id="${item.id}">+</button></div>`).join("")}${message.items.length > 1 ? `<button class="ai-add-all" data-action="add-all-ai" data-keys="${message.items.map(itemKey).join(",")}">全部加入购物车 · ¥${money(message.items.reduce((sum, item) => sum + item.price, 0))} →</button>` : ""}</div>` : ""}</div></div>`).join("")}${state.aiTyping ? `<div class="ai-message assistant"><span class="ai-message-mark">🐰</span><div class="ai-typing"><i></i><i></i><i></i></div></div>` : ""}</div><div class="ai-quick-prompts">${["一个人，30元以内，想吃辣", "两个人，想吃暖胃套餐", "清淡一点，有饭有汤", "想带点甜的收个尾"].map((prompt) => `<button data-action="quick-ai" data-message="${esc(prompt)}">${prompt}</button>`).join("")}</div><form class="ai-composer" data-form="ai"><input name="message" value="${esc(state.aiInput)}" placeholder="例如：两个人，想吃暖胃的，预算80"><button type="submit" ${state.aiTyping ? "disabled" : ""}>➤</button></form></aside></div>`;
}
function cartDrawer() {
  if (!state.cartOpen) return "";
  const t = totals();
  return `<div class="drawer-backdrop" data-action="close-cart"><aside class="cart-drawer" data-stop="true"><div class="cart-head"><div><p class="eyebrow">YOUR BAG</p><h2>今晚吃这些</h2></div><button class="icon-button" data-action="close-cart">×</button></div>${state.cart.length ? `<div class="cart-lines">${state.cart.map((line) => `<div class="cart-line"><img src="${line.image}" alt=""><div><strong>${esc(line.name)}</strong><span>¥${money(line.price)}</span><div><div class="quantity-control"><button data-action="dec" data-key="${line.key}">−</button><span>${line.quantity}</span><button data-action="add" data-type="${line.type}" data-id="${line.id}">+</button></div><button class="remove-line" data-action="remove" data-key="${line.key}">🗑</button></div></div></div>`).join("")}</div><div class="cart-summary"><div><span>商品小计</span><strong>¥${money(t.subtotal)}</strong></div><div><span>配送费</span><strong>${t.deliveryFee ? `¥${money(t.deliveryFee)}` : "免配送费"}</strong></div>${t.discount ? `<div class="discount-row"><span>满减优惠</span><strong>-¥${money(t.discount)}</strong></div>` : ""}<div class="cart-total"><span>今晚合计</span><strong>¥${money(t.payable)}</strong></div><button class="primary-button full" data-action="checkout">填写配送信息 →</button><p class="cart-hint">满 ¥49 免配送费，再减 ¥8</p></div>` : `<div class="empty-cart"><span>🥕</span><h3>购物车空空的</h3><p>去挑一份热乎的饭吧。</p><button class="secondary-button" data-action="close-cart">去点餐</button></div>`}</aside></div>`;
}
function checkoutModal() {
  if (!state.checkoutOpen) return "";
  const t = totals();
  return `<div class="modal-backdrop"><div class="checkout-modal"><button class="modal-close" data-action="close-checkout">×</button><div class="checkout-title"><span>🐰</span><div><p class="eyebrow">ALMOST THERE</p><h2>把它送到你手里</h2></div></div><form data-form="checkout"><div class="checkout-grid"><div class="checkout-form"><label>收货人<input name="consignee" required placeholder="怎么称呼你？"></label><label>手机号<input name="phone" required inputmode="tel" placeholder="11 位手机号"></label><label class="full-label">配送地址<input name="address" required placeholder="小区、楼栋、门牌号"></label><label class="full-label">备注<textarea name="remark" rows="2" placeholder="少辣、不要葱，或者给骑手的话"></textarea></label><fieldset class="pay-choice"><legend>支付方式</legend><label class="selected"><input type="radio" name="pay" value="1" checked> 微信支付</label><label><input type="radio" name="pay" value="2"> 到店/到付</label></fieldset></div><aside class="checkout-summary"><h3>订单小票</h3><div class="checkout-lines">${state.cart.map((line) => `<div><span>${esc(line.name)} × ${line.quantity}</span><strong>¥${money(line.price * line.quantity)}</strong></div>`).join("")}</div><div class="checkout-totals"><div><span>小计</span><span>¥${money(t.subtotal)}</span></div><div><span>配送费</span><span>${t.deliveryFee ? `¥${money(t.deliveryFee)}` : "¥0"}</span></div>${t.discount ? `<div class="discount-row"><span>优惠</span><span>-¥${money(t.discount)}</span></div>` : ""}<div class="checkout-final"><span>共需支付</span><strong>¥${money(t.payable)}</strong></div></div><button class="primary-button full" type="submit">确认下单 →</button><p class="checkout-note">静态演示版：订单保存在本机浏览器中</p></aside></div></form></div>${state.success ? `<div class="success-modal"><div class="success-rabbit">🐰</div><p class="eyebrow">ORDER PLACED</p><h2>后厨已经收到啦！</h2><p>预计 <strong>28 分钟</strong>送到。</p><div class="success-ticket"><span>订单号</span><strong>${state.success.number}</strong><span>实付</span><strong>¥${money(state.success.amount)}</strong></div><div class="success-actions"><button class="primary-button" data-action="close-success">继续逛逛</button></div></div>` : ""}</div>`;
}
function homeView() {
  const items = filteredMenu();
  const dishCats = categories.filter((category) => category.type === 1);
  return `<main class="store-page">${header()}<section class="hero section-shell"><div class="hero-copy"><div class="hero-kicker"><span class="pulse-dot"></span>南城小馆 · 今日现做</div><h1>今晚这顿，<br><em>交给兔南。</em></h1><p class="hero-warmth"><span>因为你的出现，</span>让这里有了温暖。</p><p class="hero-subtitle">一锅热汤、一碗好饭，还有一只认真催你按时吃饭的小兔子。</p><div class="hero-proof"><div class="avatar-stack"><span>满</span><span>南</span><span>食</span></div><div><strong>4.9</strong><span class="stars">★★★★★</span><small>来自 2,860 位南城食客</small></div></div><div class="hero-actions"><a class="primary-button" href="#menu">开始点餐 ↓</a><a class="text-button" href="#/orders">查看我的订单 →</a><button class="ai-hero-button" data-action="open-ai">✦ AI 帮我点</button></div><div class="hero-metrics"><div><strong>28<small>分钟</small></strong><span>平均送达</span></div><div><strong>100<small>%</small></strong><span>当日现做</span></div><div><strong>0<small>元</small></strong><span>满 49 免配送</span></div></div></div><div class="hero-visual"><div class="hero-image-frame"><img src="https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1200&q=88" alt="热腾腾的兔南招牌料理"><div class="hero-stamp"><span>GOOD</span><strong> FOOD</strong><small>南城小馆</small></div></div><div class="floating-review"><div class="review-icon">♨</div><div><strong>“像被认真照顾了一顿”</strong><span>—— 小林，今天的第 3 次回购</span></div></div><div class="floating-delivery"><span class="delivery-dot"></span><div><strong>骑手已取餐</strong><span>预计 8 分钟后到达</span></div></div></div></section><section class="marquee-strip"><div>当日熬汤 ✦ 现炒现做 ✦ 不好吃找店长 ✦ 南城 3 公里热送 ✦ 每日 10:30 开门</div></section><section class="menu-section section-shell" id="menu"><div class="section-heading"><div><p class="eyebrow">TODAY'S MENU</p><h2>挑一份，<em>热乎的。</em></h2></div><form class="search-field" data-form="search"><span>⌕</span><input name="query" value="${esc(state.query)}" placeholder="搜一搜鸡腿饭、鸡汤…"><button type="submit" style="border:0;background:transparent">搜索</button></form></div><div class="menu-layout"><aside class="category-panel"><span class="category-title">菜单分类</span><button class="${state.category === "all" ? "active" : ""}" data-action="category" data-category="all"><span>全部好味</span><b>${menu.filter((item) => item.status === 1).length}</b></button>${dishCats.map((category) => `<button class="${state.category === category.id ? "active" : ""}" data-action="category" data-category="${category.id}"><span>${category.name}</span><b>${menu.filter((item) => item.categoryId === category.id && item.status === 1).length}</b></button>`).join("")}<div class="category-note"><span>🐰</span><p>不知道吃什么？<br>试试店长搭配的套餐。</p></div></aside><div class="menu-content">${cards(items)}</div></div></section><section class="story-section section-shell"><div class="story-image"><img src="https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1200&q=84" alt="兔南小馆的后厨"></div><div class="story-copy"><p class="eyebrow">A LITTLE STORE, A BIG MEAL</p><h2>一只兔子的<br><em>认真厨房。</em></h2><p>兔南不追求做很多，只想把每一份饭认真做完。汤要当天熬，鸡腿要现烤，连配菜都要过一遍自己的嘴。</p><div class="story-checks"><span>✓ 每日新鲜采购</span><span>✓ 不预制、不久放</span><span>✓ 30 分钟热送</span></div><a class="text-button" href="#/admin">进入商家后台 →</a></div></section><footer class="store-footer section-shell">${brand(true)}<p>认真做饭，准时送到。兔南今生外卖 · 南城兔耳巷 17 号</p><div><a href="#/admin">商家登录</a><span>·</span><a href="#/orders">订单查询</a><span>·</span><span>客服 400-888-0520</span></div></footer>${mobileNav()}${cartCount() ? `<button class="mobile-cart-bar" data-action="open-cart"><span class="mobile-cart-icon">🛍<b>${cartCount()}</b></span><span><small>合计</small><strong>¥${money(totals().payable)}</strong></span><span class="mobile-cart-cta">去结算 →</span></button>` : ""}<button class="ai-floating-button" data-action="open-ai"><span>✦</span><b>AI 点餐</b></button>${cartDrawer()}${checkoutModal()}${aiPanel()}${state.toast ? `<div class="toast">${esc(state.toast)}</div>` : ""}</main>`;
}

function ordersView() {
  const results = state.lookupResults || [];
  return `<main class="store-page">${header()}<section class="orders-page section-shell"><div class="orders-head"><div><p class="eyebrow">TRACK YOUR MEAL</p><h1>订单去哪儿了？</h1><p>输入下单手机号，看看兔南正在为你准备哪一顿。</p></div><div class="orders-rabbit">兔</div></div><div class="order-search-card"><label>下单手机号</label><form class="order-search-row" data-form="lookup"><div class="search-field large">⌕<input name="phone" value="${esc(state.lookupPhone)}" placeholder="例如 13800000001"></div><button class="primary-button" type="submit">查询订单 →</button></form></div><div class="order-history">${state.lookupResults === null ? `<div class="empty-orders"><span>🥕</span><h2>输入手机号查订单</h2><p>演示手机号：13800000001</p></div>` : results.length ? results.map((order) => `<article class="order-history-card"><div class="order-history-top"><div><span class="status-pill status-${order.status}">${orderStatus(order.status)}</span><small>订单号 ${order.number}</small></div><strong>¥${money(order.amount)}</strong></div><div class="order-history-items">${order.items.map((item) => `<span>${esc(item.name)} × ${item.number}</span>`).join("")}</div><div class="order-history-bottom"><span>📍 ${esc(order.address)}</span><span>${order.orderTime}</span></div></article>`).join("") : `<div class="empty-orders"><span>🥕</span><h2>还没有找到订单</h2><p>换一个下单时使用的手机号试试。</p><a class="secondary-button" href="#/">去点一份好吃的</a></div>`}</div></section>${mobileNav()}${state.toast ? `<div class="toast">${esc(state.toast)}</div>` : ""}</main>`;
}
function orderStatus(status) { return ({ 1: "待接单", 2: "制作中", 3: "配送中", 4: "已完成", 5: "已取消" })[status] || "处理中"; }
function adminView() {
  if (!state.adminSession) return `<main class="admin-login-page"><section class="admin-login-visual"><div class="login-brand">${brand()}</div><div class="login-quote"><span class="quote-rabbit">🐰</span><p>“认真做饭的人，<br>值得被好好看见。”</p><small>兔南今生 · 商家经营台</small></div><div class="login-photo-stack"><img src="https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=1000&q=85" alt="兔南后厨"><span>南城兔耳巷 17 号<br>今日也在认真营业</span></div></section><section class="admin-login-panel"><div class="login-panel-inner"><p class="eyebrow">MERCHANT SIGN IN</p><h1>欢迎回来，<br><em>兔南店长。</em></h1><p class="login-subtitle">登录后管理今日订单、菜品和一起工作的伙伴。</p><form class="login-form" data-form="admin-login"><label>用户名<div class="admin-input">👤<input name="username" value="admin"></div></label><label>密码<div class="admin-input">⌁<input name="password" type="password" value="123456"></div></label><button class="admin-primary full" type="submit">登录经营台 →</button><p class="login-demo-hint">演示账号：admin / 123456</p></form><a href="#/" class="back-store">← 返回顾客点餐页</a></div></section></main>`;
  const revenue = orders.filter((order) => order.status !== 5).reduce((sum, order) => sum + order.amount, 0);
  const tabs = [["overview", "经营概览"], ["orders", "订单中心"], ["dishes", "菜品菜单"], ["employees", "员工管理"]];
  let content = "";
  if (state.adminTab === "overview") content = `<div class="dashboard-greeting"><div><p class="eyebrow">TODAY AT TUNAN</p><h2>今天也要好好吃饭，<em>好好做生意。</em></h2></div><button class="admin-secondary" data-action="toast" data-message="数据已刷新">↻ 刷新数据</button></div><div class="metric-grid"><article class="metric-card orange"><span class="metric-icon">¥</span><div><p>累计营业额</p><strong>¥${money(revenue)}</strong><small>本机演示订单</small></div></article><article class="metric-card rose"><span class="metric-icon">▤</span><div><p>待处理订单</p><strong>${orders.filter((order) => order.status === 1).length}</strong><small>需要尽快接单</small></div></article><article class="metric-card green"><span class="metric-icon">♨</span><div><p>在售菜品</p><strong>${menu.filter((item) => item.status === 1 && item.type === "dish").length}</strong><small>${menu.filter((item) => item.status === 1 && item.type === "setmeal").length} 个套餐</small></div></article><article class="metric-card blue"><span class="metric-icon">♙</span><div><p>团队成员</p><strong>2</strong><small>一起认真做饭</small></div></article></div><section class="admin-card"><div class="card-head"><div><h3>最近订单</h3><p>刚出炉的每一单</p></div></div><div class="recent-list">${orders.slice(0, 5).map((order) => `<div><span class="order-dot status-${order.status}"></span><div><strong>${esc(order.consignee)}</strong><small>${order.items.map((item) => `${item.name}×${item.number}`).join("、")}</small></div><div class="recent-right"><strong>¥${money(order.amount)}</strong><span>${orderStatus(order.status)}</span></div></div>`).join("") || `<div class="table-empty">还没有订单</div>`}</div></section>`;
  else if (state.adminTab === "orders") content = `<section class="admin-card"><div class="card-head"><div><h3>订单中心</h3><p>点击按钮更新订单状态</p></div></div><div class="table-scroll"><table class="admin-table"><thead><tr><th>订单</th><th>顾客</th><th>商品</th><th>金额</th><th>状态</th><th>操作</th></tr></thead><tbody>${orders.map((order) => `<tr><td><strong>${order.number}</strong><small>${order.orderTime}</small></td><td><strong>${esc(order.consignee)} · ${esc(order.phone)}</strong><small>${esc(order.address)}</small></td><td><div class="order-items-cell">${order.items.map((item) => `<span>${esc(item.name)} × ${item.number}</span>`).join("")}</div></td><td><strong>¥${money(order.amount)}</strong></td><td><span class="status-pill status-${order.status}">${orderStatus(order.status)}</span></td><td><div class="row-actions">${order.status < 4 ? `<button class="small-action primary" data-action="order-status" data-id="${order.id}" data-status="${order.status + 1}">${order.status === 1 ? "接单" : order.status === 2 ? "出餐" : "完成"}</button>` : ""}</div></td></tr>`).join("") || `<tr><td colspan="6"><div class="table-empty">暂无订单</div></td></tr>`}</tbody></table></div></section>`;
  else if (state.adminTab === "dishes") content = `<section class="admin-card"><div class="card-head"><div><h3>菜品与套餐</h3><p>静态演示版支持上下架</p></div></div><div class="admin-tab-content"><div class="admin-simple-list">${menu.map((item) => `<div><div><strong>${esc(item.name)}</strong><small>${item.type === "setmeal" ? "套餐" : "菜品"} · ¥${money(item.price)} · ${item.status ? "在售" : "停售"}</small></div><button data-action="toggle-dish" data-id="${item.id}">${item.status ? "下架" : "上架"}</button></div>`).join("")}</div></div></section>`;
  else content = `<section class="admin-card"><div class="card-head"><div><h3>团队成员</h3><p>演示账号与后厨伙伴</p></div></div><div class="admin-tab-content"><div class="admin-simple-list"><div><div><strong>兔南店长</strong><small>管理员 · admin · 启用</small></div><span class="online-pill">启用</span></div><div><div><strong>后厨小满</strong><small>员工 · xiaoman · 启用</small></div><span class="online-pill">启用</span></div></div></div></section>`;
  return `<main class="admin-page"><aside class="admin-sidebar"><a href="#/" class="admin-logo"><span class="rabbit-mark small"><span class="rabbit-ear rabbit-ear-left"></span><span class="rabbit-ear rabbit-ear-right"></span><span class="rabbit-face">南</span></span><span><strong>兔南今生</strong><small>商家经营台</small></span></a><nav class="admin-nav"><span class="nav-label">经营管理</span>${tabs.map(([id, label]) => `<button class="${state.adminTab === id ? "active" : ""}" data-action="admin-tab" data-tab="${id}">${label}</button>`).join("")}</nav><div class="sidebar-bottom"><a href="#/">↗ 查看店铺</a><button data-action="admin-logout">⇥ 退出登录</button></div></aside><section class="admin-main"><header class="admin-topbar"><div><h1>${tabs.find(([id]) => id === state.adminTab)?.[1] || "经营概览"}</h1><p>今天的兔南，也在认真做饭。</p></div><div class="admin-user"><span class="admin-avatar">兔</span><div><strong>兔南店长</strong><small>管理员 · admin</small></div></div></header><div class="admin-content">${content}</div><nav class="mobile-admin-tabs">${tabs.map(([id, label]) => `<button class="${state.adminTab === id ? "active" : ""}" data-action="admin-tab" data-tab="${id}">${label.replace("管理", "")}</button>`).join("")}</nav></section></main>`;
}
function render() {
  const hash = location.hash || "#/";
  if (hash.startsWith("#/admin")) app.innerHTML = adminView(); else if (hash.startsWith("#/orders")) app.innerHTML = ordersView(); else app.innerHTML = homeView();
  if (state.toast && !app.querySelector(".toast")) app.insertAdjacentHTML("beforeend", `<div class="toast">${esc(state.toast)}</div>`);
}
document.addEventListener("click", (event) => {
  const control = event.target.closest("[data-action]"); if (!control) return;
  const action = control.dataset.action;
  if (control.closest("[data-stop]") && ["close-ai", "close-cart"].includes(action)) event.stopPropagation();
  if (action === "toast") toast(control.dataset.message || "");
  if (action === "open-cart") state.cartOpen = true;
  if (action === "close-cart") state.cartOpen = false;
  if (action === "checkout") { state.cartOpen = false; state.checkoutOpen = true; }
  if (action === "close-checkout") state.checkoutOpen = false;
  if (action === "close-success") { state.success = null; state.checkoutOpen = false; }
  if (action === "add") { const item = menu.find((entry) => String(entry.id) === control.dataset.id && entry.type === control.dataset.type); if (item) addCart(item); }
  if (action === "dec") { const line = state.cart.find((entry) => entry.key === control.dataset.key); if (line) setQuantity(line.key, line.quantity - 1); }
  if (action === "remove") setQuantity(control.dataset.key, 0);
  if (action === "category") state.category = control.dataset.category === "all" ? "all" : Number(control.dataset.category);
  if (action === "clear-filter") { state.category = "all"; state.query = ""; }
  if (action === "open-ai") state.aiOpen = true;
  if (action === "close-ai") state.aiOpen = false;
  if (action === "quick-ai") askAi(control.dataset.message || "");
  if (action === "add-ai") { const item = menu.find((entry) => String(entry.id) === control.dataset.id && entry.type === control.dataset.type); if (item) addCart(item); }
  if (action === "add-all-ai") { const keys = (control.dataset.keys || "").split(","); keys.forEach((key) => { const item = menu.find((entry) => itemKey(entry) === key); if (item) addCart(item, false); }); toast(`已把 ${keys.length} 份推荐加入购物车`); return; }
  if (action === "admin-tab") state.adminTab = control.dataset.tab;
  if (action === "admin-logout") { state.adminSession = false; sessionStorage.removeItem("tunan-static-admin"); }
  if (action === "order-status") { const order = orders.find((entry) => entry.id === Number(control.dataset.id)); if (order) { order.status = Number(control.dataset.status); save("tunan-static-orders", orders); } }
  if (action === "toggle-dish") { const item = menu.find((entry) => entry.id === Number(control.dataset.id)); if (item) { item.status = item.status ? 0 : 1; save("tunan-static-menu", menu); toast(item.status ? "已上架" : "已下架"); return; } }
  render();
});
document.addEventListener("keydown", (event) => { if (event.key === "Escape") { state.aiOpen = false; state.cartOpen = false; state.checkoutOpen = false; render(); } });
document.addEventListener("input", (event) => { if (event.target.closest("[data-form='ai']")) state.aiInput = event.target.value; });
document.addEventListener("submit", (event) => {
  event.preventDefault(); const form = event.target;
  if (form.dataset.form === "search") { state.query = new FormData(form).get("query") || ""; render(); }
  if (form.dataset.form === "ai") askAi(new FormData(form).get("message") || state.aiInput);
  if (form.dataset.form === "lookup") { const phone = String(new FormData(form).get("phone") || ""); state.lookupPhone = phone; state.lookupResults = orders.filter((order) => order.phone === phone); render(); }
  if (form.dataset.form === "checkout") {
    const data = new FormData(form), customer = String(data.get("consignee") || ""), phone = String(data.get("phone") || ""), address = String(data.get("address") || "");
    if (!customer || !/^1\d{10}$/.test(phone) || address.length < 5) { toast("请完整填写收货人、手机号和地址"); return; }
    const t = totals(), order = { id: Date.now(), number: `TN${Date.now()}`, status: 1, amount: t.payable, phone, consignee: customer, address, orderTime: new Date().toLocaleString("zh-CN", { hour12: false }), items: state.cart.map((line) => ({ name: line.name, number: line.quantity })) };
    orders.unshift(order); save("tunan-static-orders", orders); localStorage.setItem("tunan-static-phone", phone); state.lookupPhone = phone; state.success = order; state.cart = []; save("tunan-static-cart", state.cart); render();
  }
  if (form.dataset.form === "admin-login") { const data = new FormData(form); if (data.get("username") === "admin" && data.get("password") === "123456") { state.adminSession = true; sessionStorage.setItem("tunan-static-admin", "1"); render(); } else toast("用户名或密码错误"); }
});
function askAi(message) {
  const content = String(message || "").trim(); if (!content || state.aiTyping) return;
  state.aiMessages.push({ id: `u-${Date.now()}`, role: "user", text: content }); state.aiInput = ""; state.aiTyping = true; render();
  setTimeout(() => { const result = aiRecommend(content); state.aiTyping = false; state.aiMessages.push({ id: `a-${Date.now()}`, role: "assistant", text: result.reply, items: result.items }); render(); }, 450);
}
window.addEventListener("hashchange", () => { state.adminTab = "overview"; state.cartOpen = false; state.aiOpen = false; render(); window.scrollTo(0, 0); });
render();
