
import { useEffect, useState } from "react";
import {
  LayoutDashboard, Building2, Users, Package, ShoppingCart, HandCoins,
  Truck, FileText, BarChart3, Settings, LogOut, Menu, X, Search,
  Bell, RefreshCw, ShieldCheck, Wallet, CircleDollarSign, Plus,
  Building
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
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState("Dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profile, setProfile] = useState(null);
  const [profileError, setProfileError] = useState("");

  const [companies, setCompanies] = useState([]);
  const [companyLoading, setCompanyLoading] = useState(false);
  const [companySaving, setCompanySaving] = useState(false);
  const [companyError, setCompanyError] = useState("");
  const [companyMessage, setCompanyMessage] = useState("");
  const [showCompanyForm, setShowCompanyForm] = useState(false);

  const [companyForm, setCompanyForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    address: "",
    baseCurrent: ""
  });

  const [stats, setStats] = useState({
    companies: "—",
    customers: "—",
    products: "—",
    sales: "—"
  });

  useEffect(() => {
    let mounted = true;

    async function checkSession() {
      const { data, error: sessionError } =
        await supabase.auth.getSession();

      if (!mounted) return;

      if (sessionError) {
        setError(sessionError.message);
      }

      setSession(data.session);
      setChecking(false);
    }

    checkSession();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, next) => {
        setSession(next);

        if (!next) {
          setProfile(null);
          setCompanies([]);
        }
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (session?.user) {
      loadDashboard();
    }
  }, [session]);

  useEffect(() => {
    if (page === "Companies" && profile?.role === "super_admin") {
      loadCompanies();
    }
  }, [page, profile]);

  async function loadDashboard() {
    if (!session?.user) return;

    setProfileError("");

    const { data: p, error: profileFetchError } = await supabase
      .from("profiles")
      .select("full_name, role, company_id, username")
      .eq("id", session.user.id)
      .maybeSingle();

    if (profileFetchError) {
      console.error("Profile error:", profileFetchError.message);
      setProfile(null);
      setProfileError(profileFetchError.message);
      return;
    }

    console.log("Logged-in ID:", session.user.id);
    console.log("Profile:", p);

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

  async function loadCompanies() {
    setCompanyLoading(true);
    setCompanyError("");

    const { data, error: e } = await supabase
      .from("companies")
      .select("id, name, email, phone, adress, base_currency")
      .order("name", { ascending: true });

    if (e) {
      setCompanyError(e.message);
      setCompanies([]);
    } else {
      setCompanies(data || []);
    }

    setCompanyLoading(false);
  }

  async function addCompany(e) {
    e.preventDefault();

    if (profile?.role !== "super_admin") {
      setCompanyError("Only Super Admin can register companies.");
      return;
    }

    if (
      !companyForm.name.trim() ||
      !companyForm.email.trim() ||
      !companyForm.password
    ) {
      setCompanyError("Company name, Gmail and password are required.");
      return;
    }

    if (companyForm.password.length < 8) {
      setCompanyError("Password must be at least 8 characters.");
      return;
    }

    setCompanySaving(true);
    setCompanyError("");
    setCompanyMessage("");

    try {
      const { data: result, error: registerError } =
        await supabase.functions.invoke("register-company", {
          body: {
            name: companyForm.name.trim(),
            email: companyForm.email.trim().toLowerCase(),
            password: companyForm.password,
            phone: companyForm.phone.trim(),
            address: companyForm.address.trim(),
            base_currency: companyForm.baseCurrent.trim()
          }
        });

      console.log("REGISTER ERROR:", registerError);
      console.log("FUNCTION RESPONSE:", result);

      if (registerError || result?.error || !result?.success) {
        let message =
          result?.details ||
          result?.error ||
          registerError?.message ||
          "Company registration failed.";

        if (registerError?.context) {
          try {
            const response = await registerError.context.json();

            message =
              response?.details ||
              response?.error ||
              message;
          } catch {
            // Keep the existing error message
          }
        }

        setCompanyError(message);
      } else {
        setCompanyMessage("Company registered successfully.");

        setCompanyForm({
          name: "",
          email: "",
          phone: "",
          password: "",
          address: "",
          baseCurrent: ""
        });

        setShowCompanyForm(false);

        await loadCompanies();
        await loadDashboard();
      }
    } catch (err) {
      console.error("COMPANY REGISTRATION ERROR:", err);
      setCompanyError(
        err?.message || "Company registration failed."
      );
    } finally {
      setCompanySaving(false);
    }
  }

  async function signIn(e) {
    e.preventDefault();
    setBusy(true);
    setError("");

    try {
      const { error: signInError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });

      if (signInError) throw signInError;
    } catch (err) {
      setError(err.message || "Email or password is incorrect");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    setProfile(null);
    setCompanies([]);
    setProfileError("");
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
            <label>Email address</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Enter your Gmail"
              autoComplete="email"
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

            <button className="primary full" disabled={busy}>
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
              className={page === label ? "nav-item active" : "nav-item"}
              onClick={() => {
                setPage(label);
                setMobileOpen(false);
                setCompanyMessage("");
                setCompanyError("");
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

          <button className="nav-item logout" onClick={signOut}>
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

            <button className="icon-btn" aria-label="Notifications">
              <Bell size={18} />
            </button>

            <div className="avatar">
              {(profile?.full_name || session.user.email || "D")
                .charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <div className="content">
          <div className="welcome-row">
            <div>
              <p className="eyebrow">OVERVIEW</p>

              <h1>
                {page === "Dashboard" ? "Business dashboard" : page}
              </h1>

              <p className="muted">
                Manage your operations from one simple workspace.
              </p>
            </div>

            <button className="outline" onClick={loadDashboard}>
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

                {profileError && (
                  <div className="error">
                    Profile could not be loaded: {profileError}
                  </div>
                )}

                <div className="profile-line">
                  <div className="profile-icon">
                    <Wallet />
                  </div>

                  <div>
                    <b>
                      {profile?.full_name || session.user.email || "DALXE"}
                    </b>

                    <small>
                      {profile?.role || "Account"}
                      {profile?.company_id
                        ? " · Company workspace"
                        : " · Platform workspace"}
                    </small>

                    <small>
                      User ID: {session.user.id}
                    </small>
                  </div>
                </div>
              </section>
            </>
          ) : page === "Companies" ? (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h3>Company Management</h3>

                  <p className="muted">
                    Register and manage business workspaces.
                  </p>
                </div>

                {profile?.role === "super_admin" && (
                  <button
                    className="primary"
                    onClick={() => {
                      setShowCompanyForm(!showCompanyForm);
                      setCompanyError("");
                      setCompanyMessage("");
                    }}
                  >
                    <Plus size={17} />
                    Add Company
                  </button>
                )}
              </div>

              {profileError && (
                <div className="error">
                  Profile error: {profileError}
                </div>
              )}

              {profile?.role !== "super_admin" ? (
                <div className="error">
                  Only Super Admin can manage companies.
                  <br />
                  Current role: {profile?.role || "Profile not loaded"}
                  <br />
                  Logged-in ID: {session.user.id}
                </div>
              ) : (
                <>
                  {companyMessage && (
                    <div className="status">{companyMessage}</div>
                  )}

                  {companyError && (
                    <div className="error">{companyError}</div>
                  )}

                  {showCompanyForm && (
                    <form className="company-form" onSubmit={addCompany}>
                      <h3>Register New Company</h3>

                      <p className="muted">
                        Create the company's login account and workspace.
                      </p>

                      <label>Company Name *</label>

                      <input
                        value={companyForm.name}
                        onChange={e => setCompanyForm({
                          ...companyForm,
                          name: e.target.value
                        })}
                        placeholder="Enter company name"
                        required
                      />

                      <label>Company Gmail *</label>

                      <input
                        type="email"
                        value={companyForm.email}
                        onChange={e => setCompanyForm({
                          ...companyForm,
                          email: e.target.value
                        })}
                        placeholder="company@gmail.com"
                        autoComplete="off"
                        required
                      />

                      <label>Company Login Password *</label>

                      <input
                        type="password"
                        value={companyForm.password}
                        onChange={e => setCompanyForm({
                          ...companyForm,
                          password: e.target.value
                        })}
                        placeholder="Minimum 8 characters"
                        autoComplete="new-password"
                        minLength={8}
                        required
                      />

                      <label>Phone Number</label>

                      <input
                        value={companyForm.phone}
                        onChange={e => setCompanyForm({
                          ...companyForm,
                          phone: e.target.value
                        })}
                        placeholder="Enter phone number"
                      />

                      <label>Address</label>

                      <input
                        value={companyForm.address}
                        onChange={e => setCompanyForm({
                          ...companyForm,
                          address: e.target.value
                        })}
                        placeholder="Enter company address"
                      />

                      <label>Base Currency</label>

                      <input
                        value={companyForm.baseCurrent}
                        onChange={e => setCompanyForm({
                          ...companyForm,
                          baseCurrent: e.target.value
                        })}
                        placeholder="Example: USD"
                      />

                      <div className="form-actions">
                        <button
                          type="submit"
                          className="primary"
                          disabled={companySaving}
                        >
                          {companySaving
                            ? "Creating account..."
                            : "Register Company"}
                        </button>

                        <button
                          type="button"
                          className="outline"
                          onClick={() => setShowCompanyForm(false)}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="companies-list">
                    <div className="panel-head">
                      <h3>Registered Companies</h3>

                      <button
                        className="outline"
                        onClick={loadCompanies}
                        disabled={companyLoading}
                      >
                        <RefreshCw size={15} />
                        Refresh
                      </button>
                    </div>

                    {companyLoading ? (
                      <p className="muted">Loading companies...</p>
                    ) : companies.length === 0 ? (
                      <p className="muted">
                        No companies registered yet.
                      </p>
                    ) : (
                      companies.map(company => (
                        <article className="profile-line" key={company.id}>
                          <div className="profile-icon">
                            <Building />
                          </div>

                          <div>
                            <b>{company.name}</b>

                            <small>
                              {company.email || "No email"}
                              {" · "}
                              {company.phone || "No phone"}
                            </small>

                            <small>
                              {company.adress || "No address"}
                              {" · "}
                              {company.base_currency || "No currency"}
                            </small>
                          </div>
                        </article>
                      ))
                    )}
                  </div>
                </>
              )}
            </section>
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
