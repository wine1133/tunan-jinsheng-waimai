export async function api<T>(url: string, init?: RequestInit) {
  const response = await fetch(url, {
    ...init,
    headers: init?.body ? { "content-type": "application/json", ...(init.headers || {}) } : init?.headers,
  });
  const payload = (await response.json().catch(() => ({ code: 0, msg: "网络开小差了，请稍后重试" }))) as {
    code: number;
    data: T;
    msg: string;
  };
  if (!response.ok || payload.code !== 1) throw new Error(payload.msg || "请求失败");
  return payload.data;
}
