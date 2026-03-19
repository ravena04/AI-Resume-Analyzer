import { Link, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import API from "../api/axios";

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();

  const [user, setUser] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const token = localStorage.getItem("token");

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
    setMenuOpen(false);
    navigate("/login");
  };

  useEffect(() => {
    let mounted = true;
    if (!token) return;

    API.get("/auth/me")
      .then((res) => {
        if (!mounted) return;
        setUser(res.data?.user || null);
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, [token]);

  useEffect(() => {
    const onMouseDown = (e) => {
      if (!menuRef.current) return;
      if (menuRef.current.contains(e.target)) return;
      setMenuOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const avatarText = useMemo(() => {
    const name = user?.name?.trim();
    if (name) return name.slice(0, 1).toUpperCase();
    const email = user?.email?.trim();
    if (email) return email.slice(0, 1).toUpperCase();
    return "U";
  }, [user?.email, user?.name]);

  const navLink = (to, label) => {
    const active = location.pathname === to;
    return (
      <Link
        to={to}
        className={[
          "rounded-xl px-3 py-2 text-sm font-semibold transition",
          active
            ? "bg-white/10 text-white"
            : "text-slate-300 hover:bg-white/5 hover:text-white"
        ].join(" ")}
      >
        {label}
      </Link>
    );
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/70 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4">
        <Link to={token ? "/dashboard" : "/"} className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 via-sky-500 to-emerald-400 text-sm font-black ring-1 ring-white/10">
            AI
          </div>
          <div className="text-base font-semibold tracking-tight text-white">AI Resume Analyzer</div>
        </Link>

        <nav className="flex items-center gap-1.5">
          {token ? (
            <>
              {navLink("/dashboard", "Dashboard")}
              {navLink("/analyzer", "Analyze")}

              <div className="mx-1 hidden h-6 w-px bg-white/10 md:block" />

              <div ref={menuRef} className="relative ml-1">
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/5 text-sm font-bold text-white ring-1 ring-white/10 transition hover:bg-white/10"
                  title="Profile"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-indigo-500 via-sky-500 to-emerald-400">
                    {avatarText}
                  </span>
                </button>

                {menuOpen ? (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-72 overflow-hidden rounded-2xl border border-white/10 bg-slate-950/90 shadow-2xl backdrop-blur"
                  >
                    <div className="px-4 py-3">
                      <div className="text-sm font-semibold text-white">{user?.name || "Profile"}</div>
                      <div className="mt-0.5 text-sm text-slate-300">{user?.email || "—"}</div>
                    </div>
                    <div className="border-t border-white/10 p-2">
                      <button
                        role="menuitem"
                        onClick={logout}
                        className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
                      >
                        Logout
                        <span className="text-slate-400">→</span>
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </>
          ) : (
            <>
              {navLink("/", "Home")}
              {navLink("/login", "Login")}
              <Link
                to="/register"
                className="ml-1 rounded-xl bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-400 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:brightness-110"
              >
                Get started
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
