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
      <button type="submit" className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-600 hover:border-rose-300 hover:text-rose-600 sm:border-0 sm:px-2 sm:py-1 sm:text-xs sm:text-slate-500">
        Sign out
      </button>
    </form>
  );
}
