import { cookies } from "next/headers";
import { connection } from "next/server";
import { logout } from "@/app/actions";
import { SESSION_COOKIE, isValidSessionToken } from "@/lib/auth";

export async function SignOutButton() {
  await connection();
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!isValidSessionToken(token)) return null;

  return (
    <form action={logout}>
      <button type="submit" className="text-xs text-slate-500 hover:text-rose-600">
        Sign out
      </button>
    </form>
  );
}
