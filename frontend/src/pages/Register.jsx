import { useState } from "react";
import API from "../api/axios";
import { Link, useNavigate } from "react-router-dom";
import toErrorMessage from "../utils/toErrorMessage";

export default function Register(){

const [name,setName]=useState("");
const [email,setEmail]=useState("");
const [password,setPassword]=useState("");
const [error, setError] = useState("");
const [loading, setLoading] = useState(false);

const navigate = useNavigate();

const registerUser = async () => {

setError("");
setLoading(true);
try {
  await API.post("/auth/register",{
   name,
   email,
   password
  });

  navigate("/login", { replace: true });
} catch (e) {
  setError(toErrorMessage(e));
} finally {
  setLoading(false);
}

};

return(
<main className="mx-auto grid max-w-6xl place-items-center px-4 py-12">
  <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/5 p-6 shadow-2xl shadow-black/40 backdrop-blur">
    <div className="mb-5">
      <h1 className="text-2xl font-semibold text-white">Create your account</h1>
      <p className="mt-1 text-sm text-slate-300">Save analyses and track improvements over time.</p>
    </div>

    {error ? (
      <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
        {String(error)}
      </div>
    ) : null}

    <div className="space-y-3">
      <label className="block">
        <div className="mb-1 text-xs font-medium text-slate-300">Name</div>
        <input
          className="w-full rounded-xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-white outline-none ring-indigo-500/30 transition focus:ring-4"
          placeholder="Your name"
          value={name}
          onChange={(e)=>setName(e.target.value)}
        />
      </label>

      <label className="block">
        <div className="mb-1 text-xs font-medium text-slate-300">Email</div>
        <input
          className="w-full rounded-xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-white outline-none ring-indigo-500/30 transition focus:ring-4"
          placeholder="you@example.com"
          value={email}
          onChange={(e)=>setEmail(e.target.value)}
        />
      </label>

      <label className="block">
        <div className="mb-1 text-xs font-medium text-slate-300">Password</div>
        <input
          className="w-full rounded-xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-white outline-none ring-indigo-500/30 transition focus:ring-4"
          type="password"
          placeholder="Min 6 characters"
          value={password}
          onChange={(e)=>setPassword(e.target.value)}
        />
      </label>

      <button
        disabled={loading || !email || !password}
        onClick={registerUser}
        className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-400 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Creating…" : "Register"}
      </button>
    </div>

    <div className="mt-5 text-sm text-slate-300">
      Already have an account?{" "}
      <Link to="/login" className="font-semibold text-white hover:underline">
        Login
      </Link>
    </div>
  </div>
</main>

);
}
