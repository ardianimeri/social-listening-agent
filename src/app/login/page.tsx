import { LoginForm } from "@/components/login-form";

export default function LoginPage() {
  return (
    <div className="mx-auto w-full max-w-sm space-y-4 pt-6 sm:pt-12">
      <div>
        <h1 className="text-xl font-semibold">Sign in</h1>
        <p className="mt-1 text-sm text-slate-600">This tool is for the outreach team only.</p>
      </div>
      <LoginForm />
    </div>
  );
}
