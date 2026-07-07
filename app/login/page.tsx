import LoginForm from "./login-form";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <div className="w-full max-w-sm rounded-lg bg-white p-8 shadow">
        <h1 className="mb-1 text-xl font-semibold text-slate-900">InvTrack</h1>
        <p className="mb-6 text-sm text-slate-500">Foodhub inventory scan tracker</p>
        <LoginForm />
      </div>
    </div>
  );
}
