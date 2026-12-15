
import { useEffect, useState } from "react";
import {
  LayoutDashboard, Building2, Users, Package, ShoppingCart, HandCoins,
  Truck, FileText, BarChart3, Settings, LogOut, Menu, X, Search,
  Bell, RefreshCw, ShieldCheck, Wallet, CircleDollarSign
} from "lucide-react";
import { supabase } from "./lib/Supabase.js";

const nav = [
  ["Dashboard", LayoutDashboard],
  ["Companies", Building2],
  ["Customers", Users],
  ["Inventory", Package],
  ["Sales", ShoppingCart],
  ["Debts", HandCoins],
  ["Suppliers", Truck],
  ["Invoices", FileText],
  ["Reports", BarChart3],
  ["Settings", Settings]
];

export default function App() {
  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState("Dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState({
    companies: "—",
    customers: "—",
    products: "—",
    sales: "—"
  });

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setChecking(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, next) => setSession(next)
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session?.user) loadDashboard();
  }, [session]);

  async function loadDashboard() {
    if (!session?.user) return;

    const { data: p } = await supabase
      .from("profiles")
      .select("full_name, role, company_id, username")
      .eq("id", session.user.id)
      .maybeSingle();

    setProfile(p || null);

    const tables = ["companies", "customers", "products", "sales"];

    const values = await Promise.all(
      tables.map(async (table) => {
        const { count, error: e } = await supabase
          .from(table)
          .select("*", { count: "exact", head: true });

        return e ? "—" : (count ?? 0).toLocaleString();
      })
    );

    setStats({
      companies: values[0],
      customers: values[1],
      products: values[2],
      sales: values[3]
    });
  }

  async function signIn(e) {
    e.preventDefault();
    setBusy(true);
    setError("");

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/username-login`,
        {
          method: "POST",
          headers: {
  "Content-Type": "application/json",
  apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`
},
          body: JSON.stringify({
            username: username.trim(),
            password
          })
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Username or password is incorrect"
        );
      }

      const { error: sessionError } = await supabase.auth.setSession({
        access_token: result.access_token,
        refresh_token: result.refresh_token
      });

      if (sessionError) throw sessionError;

    } catch (err) {
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    setProfile(null);
  }

  if (checking) {
    return (
      <div className="loading">
        DALXE CREATIVE <span>Loading...</span>
      </div>
    );
  }

  if (!session) {
    return (
      <main className="login-wrap">
        <section className="login-card">
          <div className="brand-mark">D</div>

          <p className="eyebrow">
            BUSINESS MANAGEMENT PLATFORM
          </p>

          <h1>
            Welcome to <span>DALXE</span>
          </h1>

          <p className="muted">
            Sign in to manage your business workspace.
          </p>

          <form onSubmit={signIn}>
            <label>Username</label>

            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="Enter your username"
              autoComplete="username"
              required
            />

            <label>Password</label>

            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />

            {error && <div className="error">{error}</div>}

            <button
              className="primary full"
              disabled={busy}
            >
              {busy ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="login-foot">
            <ShieldCheck size={15} />
            Secure access powered by Supabase
          </p>
        </section>
      </main>
    );
  }

  const statsCards = [
    ["Companies", stats.companies, Building2, "Registered workspaces"],
    ["Customers", stats.customers, Users, "Customer records"],
    ["Products", stats.products, Package, "Inventory items"],
    ["Sales", stats.sales, ShoppingCart, "Sales records"]
  ];

  return (
    <div className="app-shell">
      {mobileOpen && (
        <div
          className="scrim"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-mark small">D</div>

          <div>
            <b>DALXE</b>
            <small>CREATIVE</small>
          </div>

          <button
            className="close-menu"
            onClick={() => setMobileOpen(false)}
          >
            <X />
          </button>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav>
          {nav.map(([label, Icon]) => (
            <button
              key={label}
              className={
                page === label
                  ? "nav-item active"
                  : "nav-item"
              }
              onClick={() => {
                setPage(label);
                setMobileOpen(false);
              }}
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="secure">
            <ShieldCheck size={17} />
            <span>Protected workspace</span>
          </div>

          <button
            className="nav-item logout"
            onClick={signOut}
          >
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button
            className="menu-button"
            onClick={() => setMobileOpen(true)}
          >
            <Menu />
          </button>

          <div className="crumb">
            DALXE CREATIVE <span>/</span> {page}
          </div>

          <div className="top-actions">
            <button className="icon-btn" aria-label="Search">
              <Search size={18} />
            </button>

            <button
              className="icon-btn"
              aria-label="Notifications"
            >
              <Bell size={18} />
            </button>

            <div className="avatar">
              {(profile?.full_name || profile?.username || "D")
                .charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <div className="content">
          <div className="welcome-row">
            <div>
              <p className="eyebrow">OVERVIEW</p>

              <h1>
                {page === "Dashboard"
                  ? "Business dashboard"
                  : page}
              </h1>

              <p className="muted">
                Manage your operations from one simple workspace.
              </p>
            </div>

            <button
              className="outline"
              onClick={loadDashboard}
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          {page === "Dashboard" ? (
            <>
              <div className="welcome-banner">
                <div>
                  <p>YOUR BUSINESS, ORGANIZED</p>
                  <h2>Everything in one place.</h2>
                  <span>
                    Track companies, customers, stock and sales
                    with DALXE CREATIVE.
                  </span>
                </div>

                <div className="banner-icon">
                  <CircleDollarSign size={48} />
                </div>
              </div>

              <div className="stats-grid">
                {statsCards.map(([name, value, Icon, desc]) => (
                  <article className="stat-card" key={name}>
                    <div className="stat-top">
                      <span>{name}</span>

                      <div className="stat-icon">
                        <Icon size={19} />
                      </div>
                    </div>

                    <strong>{value}</strong>
                    <small>{desc}</small>
                  </article>
                ))}
              </div>

              <section className="panel">
                <div className="panel-head">
                  <div>
                    <h3>Welcome back</h3>
                    <p className="muted">
                      Your DALXE CREATIVE account is connected.
                    </p>
                  </div>

                  <span className="status">
                    <i /> Connected
                  </span>
                </div>

                <div className="profile-line">
                  <div className="profile-icon">
                    <Wallet />
                  </div>

                  <div>
                    <b>
                      {profile?.full_name ||
                        profile?.username ||
                        "DALXE"}
                    </b>

                    <small>
                      {profile?.role || "Account"}
                      {profile?.company_id
                        ? " · Company workspace"
                        : " · Platform workspace"}
                    </small>
                  </div>
                </div>
              </section>
            </>
          ) : (
            <section className="panel empty-panel">
              <div className="empty-icon">
                <Settings size={26} />
              </div>

              <h3>{page} module</h3>

              <p className="muted">
                This module is prepared in the navigation.
                Its full data-entry workflow will be connected
                in the next development stage.
              </p>

              <button
                className="primary"
                onClick={() => setPage("Dashboard")}
              >
                Back to dashboard
              </button>
            </section>
          )}

          <footer>
            © {new Date().getFullYear()} DALXE CREATIVE
            <span> · </span>
            Business Management Platform
          </footer>
        </div>
      </main>
    </div>
  );
}
