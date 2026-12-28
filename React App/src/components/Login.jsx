import React, { useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context-api/AuthContext";

const api = (import.meta.env.VITE_API_URL || "http://localhost:4001").replace(/\/$/, "");

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  async function handleLogin(event) {
    event.preventDefault();
    if (pending) return;
    setError("");
    setPending(true);
    try {
      const res = await axios.post(`${api}/user/login`, { email, password }, { timeout: 15000 });
      // Do not log the returned token or credentials.
      login(res.data.token);
      setPassword("");
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message ||
        (err.response ? "Login failed. Please try again." : "Could not sign in. Check that the backend is running."));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <form onSubmit={handleLogin} className="w-full max-w-xs rounded-xl bg-white p-6 shadow-lg">
        <h2 className="mb-5 text-center text-2xl font-bold">Login</h2>
        <input type="email" placeholder="Email" aria-label="Email" autoComplete="email"
          required className="mb-4 w-full rounded border p-2"
          value={email} onChange={e => setEmail(e.target.value)} />
        <input type="password" placeholder="Password" aria-label="Password" autoComplete="current-password"
          required className="mb-4 w-full rounded border p-2"
          value={password} onChange={e => setPassword(e.target.value)} />
        {error && <p role="alert" className="mb-3 rounded-md bg-red-50 p-2 text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={pending} className="w-full rounded-md bg-blue-600 px-4 py-2 text-white transition duration-300 hover:bg-blue-900 disabled:opacity-60">
          {pending ? "Signing in…" : "Login"}
        </button>
        <p className="mt-3 text-center">New Account? <Link className="text-blue-600 hover:underline" to="/signup">Signup</Link></p>
      </form>
    </div>
  );
}
export default Login;
