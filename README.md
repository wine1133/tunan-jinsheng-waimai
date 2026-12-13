# 兔南今生外卖

一个完整可运行的外卖点餐与商家经营平台，包含顾客端、商家后台、数据库、种子数据和一件上线脚本。

## 当前公网入口

- 顾客端：https://raw.githack.com/wine1133/tunan-jinsheng-waimai/main/docs/index.html
- 商家端：https://raw.githack.com/wine1133/tunan-jinsheng-waimai/main/docs/index.html/admin
- 后台演示账号：`admin` / `123456`

> 当前地址通过 GitHub 静态演示（raw.githack CDN） HTTPS 发布。保持本机不休眠、不断网且相关进程运行，即可持续访问；免费隧道在重启或网络重连后可能更换域名，不提供付费 SLA。

## 已实现功能

### 顾客端
餐助手
- 首页、手机底部导航和悬浮按钮均可打开 AI 点餐
- 理解人数、预算、辣度、清淡、暖胃、饭/面、甜饮等需求
- 根据当日菜品和套餐自动评分、搭配并给出推荐理由
- 支持单份加入购物车或整套一键加入
- 本地智能推荐引擎，不依赖外部模型密钥

- 品牌首页、菜品搜索、菜品分类、套餐推荐
- 加入购物车、数量调整、满减与配送费计算
- 收货人、手机号、地址、备注、支付方式填写
- 服务端校验价格并创建订单、订单明细落库
- 手机号查询历史订单与订单状态

### 商家后台
- 员工登录、登录状态校验、退出登录
- 员工新增、编辑、禁用、删除
- 分类新增、编辑、分页、删除关联校验
- 菜品新增、编辑、停售、分页、搜索
- 套餐新增、编辑、停售、分页、搜索
- 订单查询、接单、配送、完成、取消
- 经营概览：营业额、待处理订单、在售商品、团队人数、最近订单

### 数据库
共 11 张业务表：

`employees`、`categories`、`dishes`、`dish_flavors`、`setmeals`、`setmeal_dishes`、`users`、`address_book`、`shopping_cart`、`orders`、`order_detail`

所有金额以“分”为单位存储，避免浮点误差。首次请求会自动写入演示员工、分类、菜品、套餐和口味数据。

## 技术栈

- 前端与服务端：React 19 + Next.js App Router（Vinext）
- 样式：Tailwind CSS + 自定义响应式设计
- 运行时：Cloudflare Workers 兼容运行时
- 数据库：Cloudflare D1（SQLite）+ Drizzle ORM
- 鉴权：PBKDF2-SHA256 密码哈希 + HttpOnly 签名会话 Cookie
- 公网演示：Cloudflare Quick Tunnel

## 一件上线

Windows 下双击：

```text
一键上线.cmd
```

脚本会自动完成：

1. 安装依赖（首次）
2. 构建应用
3. 初始化本地 D1 数据库（首次）
4. 启动 `http://127.0.0.1:3000`
5. 开通 HTTPS 公网隧道
6. 将公网地址写入 `PUBLIC_URL.txt`

也可以手动运行：

```powershell
node scripts/one-click.mjs
```

## 本地开发

```powershell
npm run dev
```

默认开发地址为 `http://127.0.0.1:5173`。

## 数据库迁移

```powershell
npm run db:generate
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_eager_starfox.sql
```

Schema 位于 `db/schema.ts`，迁移文件位于 `drizzle/`。

## 主要 API

| 方法 | 地址 | 说明 |
| --- | --- | --- |
| GET | `/api/menu` | 顾客菜单、分类和门店配置 |
| POST | `/api/orders` | 创建订单 |
| GET | `/api/orders?phone=` | 顾客订单查询 |
| POST | `/api/auth/login` | 商家登录 |
| POST | `/api/auth/logout` | 退出登录 |
| GET | `/api/auth/me` | 当前登录员工 |
| GET/POST | `/api/admin/employees` | 员工查询/新增 |
| PATCH/DELETE | `/api/admin/employees` | 员工修改/删除 |
| GET/POST | `/api/admin/categories` | 分类查询/新增 |
| PATCH/DELETE | `/api/admin/categories` | 分类修改/删除 |
| GET/POST | `/api/admin/dishes` | 菜品查询/新增 |
| PATCH/DELETE | `/api/admin/dishes` | 菜品修改/停售 |
| GET/POST | `/api/admin/setmeals` | 套餐查询/新增 |
| PATCH/DELETE | `/api/admin/setmeals` | 套餐修改/停售 |
| GET/PATCH | `/api/admin/orders` | 订单查询/状态流转 |
| GET | `/api/admin/stats` | 经营概览数据 |

## 验证结果

- `npm run build` 通过
- 顾客首页、订单页、商家登录页均返回 HTTP 200
- 商家登录成功，统计接口读取到 8 个菜品、3 个套餐、2 名员工
- 下单、订单明细落库、商家订单查询通过
- 分类新增和删除关联校验通过
- 公网域名首页与 `/api/menu` 实测返回 HTTP 200
- AI 点餐接口实测可按人数、预算和口味返回套餐推荐

## 上线到正式云环境前

当前版本是可直接演示的 MVP。正式营业前至少应完成：

1. 修改默认管理员密码和会话密钥
2. 接入微信支付/支付宝正式商户接口与回调验签
3. 接入短信验证码和真实顾客账号体系
4. 使用固定域名与正式托管（Cloudflare Workers/D1、云服务器等）
5. 增加支付回调、退款、配送轨迹、库存和打印小票
6. 做隐私政策、数据备份、日志与监控

## 手机 App 安装

这是一个可安装的 PWA 手机应用，不需要应用商店：

### Android / 微信内置浏览器
1. 用手机打开公网地址
2. 点击页面左下角“安装”
3. 或从浏览器菜单选择“添加到主屏幕”

### iPhone
1. 用 Safari 打开公网地址
2. 点击底部“分享”
3. 选择“添加到主屏幕”

安装后会以全屏 App 方式启动，带回底部点餐、订单、经营导航，并支持部分离线页面缓存。

## GitHub

- GitHub 源码：https://github.com/wine1133/tunan-jinsheng-waimai
- 公网体验：https://raw.githack.com/wine1133/tunan-jinsheng-waimai/main/docs/index.html
- GitHub 保存完整代码，公网网址由运行中的全栈服务与 HTTPS 隧道提供。
