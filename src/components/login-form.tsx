"use client";
import { useActionState } from "react";
import { login, type LoginFormState } from "@/app/actions";

const initialState: LoginFormState = { error: null };

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, initialState);

  return (
    <form action={formAction} className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="space-y-2">
        <label htmlFor="password" className="block text-sm font-medium">
          Team password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoFocus
          autoComplete="current-password"
          className="w-full rounded-lg border border-slate-300 p-2.5 text-base focus:border-rose-500 focus:outline-none sm:text-sm"
        />
      </div>
      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-rose-600 px-4 py-3 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-60 sm:py-2.5"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
