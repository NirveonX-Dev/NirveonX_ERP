import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);

  const blocked = params.get("blocked");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    // The free server sleeps when idle and takes a while to wake up.
    const timer = setTimeout(() => setSlow(true), 4000);
    try {
      await login(username.trim(), password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || (err.response ? "Login failed" : "Can't reach the server. Check your internet and try again."));
    } finally {
      clearTimeout(timer);
      setSlow(false);
      setBusy(false);
    }
  }

  return (
    <div className="h-screen h-dvh overflow-y-auto bg-ink flex p-5">
      <div className="w-full max-w-sm m-auto">
        <div className="text-center mb-6">
          <img src="/icon-192.png" alt="" className="w-16 h-16 mx-auto mb-3 rounded-2xl" />
          <div className="text-2xl font-bold text-white tracking-tight">NirveonX</div>
          <div className="text-sm text-white/50">Internal ERP</div>
        </div>
        <form onSubmit={handleSubmit} className="card p-6 space-y-4">
          {blocked && (
            <div className="rounded-xl bg-red-50 text-red-700 text-sm px-3 py-2">
              Your access was blocked by an admin. Contact HR.
            </div>
          )}
          {error && <div className="rounded-xl bg-red-50 text-red-700 text-sm px-3 py-2">{error}</div>}
          <div>
            <label className="label" htmlFor="username">Username</label>
            <input id="username" className="input" autoCapitalize="none" autoCorrect="off" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <div className="relative">
              <input id="password" type={show ? "text" : "password"} autoComplete="current-password" autoCapitalize="none" className="input pr-16" value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-0 inset-y-0 px-3 text-xs font-medium text-brand-600">
                {show ? "Hide" : "Show"}
              </button>
            </div>
          </div>
          <button type="submit" disabled={busy || !username.trim() || !password} className="btn-primary w-full">
            {busy ? "Signing in..." : "Sign in"}
          </button>
          {slow && <p className="text-xs text-slate-500 text-center">Waking up the server, this can take up to a minute.</p>}
        </form>
      </div>
    </div>
  );
}
