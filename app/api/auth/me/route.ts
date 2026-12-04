import { fail, ok } from "../../../../lib/api";
import { getAdminSession } from "../../../../lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getAdminSession(request);
  if (!session) return fail("未登录", 401);
  return ok({ id: session.id, name: session.name, username: session.username });
}
