import { ok } from "../../../../lib/api";
import { sessionCookie } from "../../../../lib/auth";

export const dynamic = "force-dynamic";

export async function POST() {
  const response = ok(null, "已退出登录");
  response.cookies.set(sessionCookie.name, "", { path: "/", maxAge: 0 });
  return response;
}
