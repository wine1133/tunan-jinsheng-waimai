import { execFileSync, spawn } from "node:child_process";
import { existsSync, openSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const root = process.cwd();
const outLog = join(root, "preview.out.log");
const errLog = join(root, "preview.err.log");
let tunnelOut = join(root, "tunnel-current.out.log");
const tunnelErr = join(root, "tunnel-current.err.log");
const urlPattern = /https:\/\/[a-z0-9.-]+\.(?:trycloudflare\.com|serveousercontent\.com|app\.lhr\.life)/;

function log(message) { console.log(`\n[兔南上线] ${message}`); }
function run(command, args) {
  execFileSync(command, args, { cwd: root, stdio: "inherit", windowsHide: true });
}
async function healthy(url, timeout = 8000) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(timeout) });
    return response.ok;
  } catch { return false; }
}
function spawnHidden(command, args, stdoutPath, stderrPath) {
  const stdout = openSync(stdoutPath, "a");
  const stderr = openSync(stderrPath, "a");
  const child = spawn(command, args, {
    cwd: root,
    detached: true,
    windowsHide: true,
    stdio: ["ignore", stdout, stderr],
  });
  child.unref();
  return child;
}
function readUrl(path) {
  if (!existsSync(path)) return null;
  const matches = readFileSync(path, "utf8").match(new RegExp(urlPattern, "g"));
  return matches?.at(-1) || null;
}

console.log("========================================");
console.log("  兔南今生外卖 · 一键上线");
console.log("========================================");

if (!existsSync(join(root, "node_modules"))) {
  log("首次安装依赖");
  run(process.platform === "win32" ? "npm.cmd" : "npm", ["run", "install:ci"]);
}
if (!existsSync(join(root, "dist", "server", "wrangler.json"))) {
  log("构建应用");
  run(process.platform === "win32" ? "npm.cmd" : "npm", ["run", "build"]);
}
if (!existsSync(join(root, ".wrangler", "state"))) {
  log("初始化数据库");
  run(process.execPath, [
    "--import", "./scripts/sites-env.mjs",
    "./node_modules/wrangler/bin/wrangler.js", "d1", "execute", "DB", "--local",
    "--config", "dist/server/wrangler.json", "--persist-to", ".wrangler/state",
    "--file", "drizzle/0000_eager_starfox.sql",
  ]);
}

if (!(await healthy("http://127.0.0.1:3000/api/menu"))) {
  log("启动应用服务");
  spawnHidden(process.platform === "win32" ? "cmd.exe" : "npm", process.platform === "win32" ? ["/d", "/s", "/c", "npm.cmd start -- --port 3000"] : ["start", "--", "--port", "3000"], outLog, errLog);
  let ready = false;
  for (let i = 0; i < 30; i += 1) {
    await sleep(2000);
    if (await healthy("http://127.0.0.1:3000/api/menu")) { ready = true; break; }
  }
  if (!ready) throw new Error("本地服务启动超时，请查看 preview.err.log");
}

const savedUrl = existsSync(join(root, "PUBLIC_URL.txt")) ? readFileSync(join(root, "PUBLIC_URL.txt"), "utf8").trim() : "";
let publicUrl = savedUrl && (await healthy(savedUrl, 18000)) ? savedUrl : null;
if (!publicUrl) {
  tunnelOut = join(root, `tunnel-${Date.now()}.out.log`);
  const tunnelErrorPath = join(root, `tunnel-${Date.now()}.err.log`);
  log("开通公网 HTTPS");
  const cloudflaredPath = "C:\\Program Files (x86)\\cloudflared\\cloudflared.exe";
  if (existsSync(cloudflaredPath)) {
    spawnHidden(cloudflaredPath, ["tunnel", "--url", "http://127.0.0.1:3000", "--no-autoupdate"], tunnelOut, tunnelErrorPath);
  } else {
    spawnHidden("C:\\Windows\\System32\\OpenSSH\\ssh.exe", [
      "-T", "-o", "StrictHostKeyChecking=no", "-o", "ServerAliveInterval=30",
      "-o", "ServerAliveCountMax=3", "-R", "80:localhost:3000", "nokey@localhost.run",
    ], tunnelOut, tunnelErrorPath);
  }
  for (let i = 0; i < 12; i += 1) {
    await sleep(2000);
    publicUrl = readUrl(tunnelOut);
    if (publicUrl) break;
  }
  if (!publicUrl) {
    log("Cloudflare 暂时繁忙，切换到备用公网隧道");
    tunnelOut = join(root, `tunnel-${Date.now()}.out.log`);
    const fallbackError = join(root, `tunnel-${Date.now()}.err.log`);
    spawnHidden("C:\\Windows\\System32\\OpenSSH\\ssh.exe", [
      "-T", "-o", "StrictHostKeyChecking=no", "-o", "ServerAliveInterval=30",
      "-o", "ServerAliveCountMax=3", "-R", "80:localhost:3000", "serveo.net",
    ], tunnelOut, fallbackError);
    for (let i = 0; i < 20; i += 1) {
      await sleep(2000);
      publicUrl = readUrl(tunnelOut);
      if (publicUrl) break;
    }
  }
}
if (!publicUrl) throw new Error("公网隧道开通失败，请检查网络后重试");

writeFileSync(join(root, "PUBLIC_URL.txt"), `${publicUrl}\n`, "utf8");
console.log("\n上线成功！");
console.log(`顾客端：${publicUrl}`);
console.log(`商家端：${publicUrl}/admin`);
console.log("演示账号：admin / 123456");
console.log("保持电脑不休眠、不关机即可持续访问。\n");

