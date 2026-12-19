"use client";

import { useActionState } from "react";
import { loginWithCredentialsAction } from "@/app/actions";
import { LogIn } from "lucide-react";

export function LoginFormClient() {
  const [state, formAction, pending] = useActionState(
    loginWithCredentialsAction,
    null
  );

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
          {state.error}
        </div>
      )}

      <div>
        <label className="block text-sm font-semibold text-brand-text mb-1">
          Telefon raqam yoki Email
        </label>
        <input
          name="identifier"
          required
          defaultValue="+998901112233"
          placeholder="+998901112233"
          className="w-full px-4 py-3 rounded-xl border border-brand-primary/20 bg-brand-bg/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-brand-text mb-1">
          Parol
        </label>
        <input
          type="password"
          name="password"
          required
          defaultValue="demo1234"
          placeholder="••••••••"
          className="w-full px-4 py-3 rounded-xl border border-brand-primary/20 bg-brand-bg/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary"
        />
        <p className="text-xs text-brand-text/60 mt-1">
          Barcha demo akkauntlar uchun parol: <code className="font-bold">demo1234</code>
        </p>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="w-full py-3.5 px-6 rounded-xl bg-brand-primary hover:bg-brand-primaryDark text-white font-bold shadow-md transition flex items-center justify-center gap-2"
      >
        <LogIn className="w-4 h-4" />
        <span>{pending ? "Tekshirilmoqda..." : "Tizimga kirish"}</span>
      </button>
    </form>
  );
}
