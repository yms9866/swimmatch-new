import { useEffect, useMemo, useState } from "react";
import { useLoaderData, useNavigate } from "react-router";
import Icon from "../components/Icon.jsx";
import Logo from "../components/Logo.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useProfile } from "../context/ProfileContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { PHOTOS } from "../lib/media.js";

const ROLES = [
  {
    id: "customer",
    title: "Customer / Swimmer",
    tag: "Discovery & Booking",
    icon: "waves",
    accent: "var(--chlorine)",
    redirect: "/",
  },
  {
    id: "provider",
    title: "Swimming Provider",
    tag: "Management & Scheduling",
    icon: "whistle",
    accent: "var(--sun)",
    redirect: "/provider-dashboard",
  },
  {
    id: "admin",
    title: "Platform Admin",
    tag: "Oversight & Moderation",
    icon: "ring",
    accent: "var(--coral)",
    redirect: "/admin",
  },
];

const FALLBACK_PROVIDERS = [
  { id: "1", name: "Gulf Wave Aquatics", area: "Al Quoz", city: "Dubai", email: "academy@swimmatch.ae" },
  { id: "2", name: "Marina Swim Club", area: "Dubai Marina", city: "Dubai", email: "marina@swimmatch.ae" },
  { id: "3", name: "Capital Stroke Academy", area: "Al Reem Island", city: "Abu Dhabi", email: "capital@swimmatch.ae" },
];

function StatusNoticeModal({ notice, onClose }) {
  useEffect(() => {
    if (!notice) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [notice, onClose]);

  if (!notice) return null;

  const isPending = notice.type === "pending";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="status-modal-title"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        background: "rgba(4, 38, 58, 0.68)",
        backdropFilter: "blur(6px)",
        display: "grid",
        placeItems: "center",
        padding: "20px",
      }}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        style={{
          width: "min(480px, 100%)",
          borderRadius: "32px",
          overflow: "hidden",
          background: "var(--white)",
          color: "var(--deep)",
          boxShadow: "0 28px 70px rgba(4, 38, 58, 0.35)",
        }}
      >
        <div
          style={{
            background: "#04263A",
            color: "#FFFFFF",
            padding: "24px 28px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: "16px",
          }}
        >
          <div>
            <span
              className="chip chip-sm"
              style={{
                background: isPending ? "var(--sun)" : "var(--coral)",
                color: "#04263A",
                fontWeight: 800,
                textTransform: "uppercase",
                marginBottom: "10px",
              }}
            >
              {isPending ? "◔ Pending Admin Approval" : "⚠ Access Blocked"}
            </span>
            <h2 className="d" id="status-modal-title" style={{ fontSize: "28px", lineHeight: 1.08 }}>
              {notice.title}
            </h2>
          </div>

          <button
            type="button"
            aria-label="Close notice"
            onClick={onClose}
            style={{
              flex: "none",
              width: "38px",
              height: "38px",
              borderRadius: "50%",
              border: "1.5px solid rgba(255, 255, 255, 0.24)",
              background: "rgba(255, 255, 255, 0.08)",
              color: "#FFFFFF",
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
            }}
          >
            <Icon name="close" size={18} stroke={2.4} />
          </button>
        </div>

        <div className="rope" aria-hidden="true" />

        <div style={{ padding: "26px 28px 28px" }}>
          <p style={{ fontSize: "16px", lineHeight: 1.5, color: "var(--deep)" }}>
            {notice.body}
          </p>
          <p className="m" style={{ marginTop: "10px", fontSize: "12px", color: "var(--slate)" }}>
            {notice.sub}
          </p>
          <div style={{ marginTop: "24px", display: "flex", justifyContent: "flex-end" }}>
            <button type="button" className="btn btn-dark" onClick={onClose}>
              Okay
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Login() {
  const loaderData = useLoaderData();
  const providers = useMemo(() => {
    const base = Array.isArray(loaderData)
      ? loaderData
      : Array.isArray(loaderData?.providers)
        ? loaderData.providers
        : Array.isArray(loaderData?.items)
          ? loaderData.items
          : [];
    return base.length > 0 ? base : FALLBACK_PROVIDERS;
  }, [loaderData]);

  const { user, platform, login, logout } = useAuth();
  const { state: profileState, dispatch: dispatchProfile } = useProfile();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const initialCustomerName =
    profileState.profile.name && profileState.profile.name !== "Leen Al Mansoori"
      ? profileState.profile.name
      : "Leen";

  const [role, setRole] = useState(user?.role || "customer");
  const [name, setName] = useState(initialCustomerName);
  const [email, setEmail] = useState(profileState.profile.email || "leen@swimmatch.ae");
  const [providerId, setProviderId] = useState(String(providers[0]?.id || "1"));
  const [error, setError] = useState("");
  const [resetDone, setResetDone] = useState(false);
  const [statusNotice, setStatusNotice] = useState(null);

  useEffect(() => {
    if (providers.length > 0 && !providers.some((p) => String(p.id) === String(providerId))) {
      setProviderId(String(providers[0].id));
    }
  }, [providers, providerId]);

  const handleRoleSelect = (nextRole) => {
    setRole(nextRole);
    setError("");
    if (nextRole === "customer") {
      setName(initialCustomerName);
      setEmail(profileState.profile.email || "leen@swimmatch.ae");
    } else if (nextRole === "provider") {
      const selected = providers.find((p) => String(p.id) === String(providerId)) || providers[0];
      setProviderId(String(selected?.id || "1"));
      setName(selected?.name || "Gulf Wave Aquatics");
      setEmail(selected?.email || "academy@swimmatch.ae");
    } else {
      setName("SwimMatch Moderator");
      setEmail("admin@swimmatch.ae");
    }
  };

  const handleProviderChange = (id) => {
    setProviderId(id);
    setError("");
    const selected = providers.find((p) => String(p.id) === String(id));
    if (selected) {
      setName(selected.name);
      setEmail(selected.email || "academy@swimmatch.ae");
    }
  };

  const handleResetDemo = () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch {
      // Ignore storage errors
    }
    setResetDone(true);
    window.location.assign("/login");
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const selectedProvider =
      role === "provider"
        ? providers.find((p) => String(p.id) === String(providerId)) || providers[0]
        : null;

    const resolvedName =
      role === "provider"
        ? selectedProvider?.name || name.trim()
        : name.trim();

    if (!resolvedName || !email.trim()) {
      setError("Please enter your details to sign in.");
      return;
    }

    if (role === "provider") {
      const providerStatus = platform?.providerStatuses?.[String(providerId)] || "approved";
      if (providerStatus === "suspended") {
        setStatusNotice({
          type: "suspended",
          title: "Academy Suspended",
          body: `${resolvedName} has been suspended by SwimMatch platform moderation and cannot access the Provider Dashboard.`,
          sub: "Contact platform administration.",
        });
        return;
      }
      if (providerStatus === "pending") {
        setStatusNotice({
          type: "pending",
          title: "Awaiting Admin Approval",
          body: `${resolvedName} is currently pending approval from SwimMatch platform administration.`,
          sub: "Please wait for an admin to review and approve your academy before signing in.",
        });
        return;
      }
    }

    const activeRole = ROLES.find((r) => r.id === role);
    login({
      role,
      name: resolvedName,
      email: email.trim(),
      providerId: role === "provider" ? providerId : undefined,
    });

    if (role === "customer") {
      dispatchProfile({ type: "draft/changed", field: "name", value: resolvedName });
      dispatchProfile({ type: "draft/changed", field: "email", value: email.trim() });
    }

    navigate(activeRole?.redirect || "/");
  };

  return (
    <section className="wrap" style={{ paddingTop: "20px", paddingBottom: "96px" }}>
      {/* Top Bar with Logo + Light/Dark Theme Toggle */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "20px",
          gap: "16px",
        }}
      >
        <Logo size="lg" />
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          className="m"
          style={{
            background: "var(--white)",
            color: "var(--deep)",
            boxShadow: "var(--ring)",
            border: 0,
            borderRadius: "999px",
            padding: "10px 18px",
            fontSize: "12px",
            fontWeight: 700,
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            cursor: "pointer",
          }}
        >
          <Icon name={theme === "dark" ? "sun" : "moon"} size={18} />
          {theme === "dark" ? "Light mode" : "Dark mode"}
        </button>
      </div>

      <div className="dark-head" style={{ marginBottom: "36px" }}>
        <div className="caustic" aria-hidden="true" />
        <img className="corner" src={PHOTOS.aerial.src} alt="" />
        <div className="in">
          <p className="m" style={{ color: "var(--chlorine)", fontWeight: 700, marginBottom: "12px" }}>
            MULTI-ROLE ACCESS PORTAL
          </p>
          <h1 className="d title-xl rise">
            Sign in to<br /><span className="chl">SwimMatch.</span>
          </h1>
          <p className="m sub">Choose your workspace · Swimmer, Academy Provider, or Platform Admin</p>
        </div>
      </div>

      {user && (
        <div
          style={{
            marginBottom: "28px",
            padding: "18px 24px",
            borderRadius: "24px",
            background: "var(--white)",
            boxShadow: "var(--ring)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "16px",
          }}
        >
          <p>
            Currently signed in as <b>{user.name}</b>{" "}
            <span className="chip chip-sm chip-sun" style={{ marginLeft: "8px", textTransform: "uppercase" }}>
              {user.role}
            </span>
          </p>
          <button type="button" className="btn btn-dark" onClick={logout}>
            Sign out
          </button>
        </div>
      )}

      {/* Role Selector Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: "18px",
          marginBottom: "32px",
        }}
      >
        {ROLES.map((item) => {
          const selected = role === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleRoleSelect(item.id)}
              aria-pressed={selected}
              style={{
                textAlign: "left",
                border: 0,
                borderRadius: "28px",
                padding: "24px 26px",
                background: selected ? "var(--deep)" : "var(--white)",
                color: selected ? "var(--white)" : "var(--deep)",
                boxShadow: selected
                  ? "0 18px 40px -16px rgba(4, 38, 58, 0.45)"
                  : "var(--ring)",
                transition: "transform 0.25s var(--ease), background 0.25s",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span
                  style={{
                    width: "46px",
                    height: "46px",
                    borderRadius: "16px",
                    background: item.accent,
                    color: "#04263A",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <Icon name={item.icon} size={22} stroke={2.2} />
                </span>
                <span
                  className="m"
                  style={{
                    fontSize: "10px",
                    fontWeight: 700,
                    padding: "6px 10px",
                    borderRadius: "999px",
                    background: selected ? "rgba(255,255,255,0.12)" : "var(--sand)",
                    color: selected ? "var(--chlorine)" : "var(--teal)",
                  }}
                >
                  {selected ? "● SELECTED" : item.tag}
                </span>
              </div>
              <h2 className="d" style={{ fontSize: "28px", lineHeight: 1.05 }}>
                {item.title}
              </h2>
            </button>
          );
        })}
      </div>

      {/* Sign-in Form */}
      <form
        onSubmit={handleSubmit}
        style={{
          background: "var(--white)",
          borderRadius: "32px",
          padding: "36px",
          boxShadow: "var(--ring)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
            marginBottom: "22px",
          }}
        >
          <h2 className="d" style={{ fontSize: "32px" }}>
            Continue as {ROLES.find((r) => r.id === role)?.title}
          </h2>
        </div>

        <div className="fgrid">
          {role === "provider" && (
            <label className="field span2" htmlFor="login-provider">
              <span className="field-label">Select Academy / Provider Profile</span>
              <select
                id="login-provider"
                value={providerId}
                onChange={(e) => handleProviderChange(e.target.value)}
              >
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({[p.area, p.city].filter(Boolean).join(", ")})
                  </option>
                ))}
              </select>
            </label>
          )}

          {role !== "provider" && (
            <label className="field" htmlFor="login-name">
              <span className="field-label">Full Name</span>
              <input
                id="login-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
              />
            </label>
          )}

          <label className={role === "provider" ? "field span2" : "field"} htmlFor="login-email">
            <span className="field-label">Email Address</span>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
            />
          </label>
        </div>

        {error && <p className="field-error" style={{ marginTop: "14px" }}>{error}</p>}
        {resetDone && (
          <p className="m" style={{ marginTop: "12px", color: "var(--teal)", fontWeight: 700 }}>
            Demo state reset! Reloading fresh data…
          </p>
        )}

        <div
          className="form-actions"
          style={{
            marginTop: "24px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <button type="submit" className="btn">
            Enter {role === "customer" ? "Swimmer Hub" : role === "provider" ? "Provider Dashboard" : "Admin Console"}{" "}
            <Icon name="arrow" size={20} stroke={2.4} />
          </button>

          <button
            type="button"
            onClick={handleResetDemo}
            className="m"
            style={{
              background: "var(--sand)",
              color: "var(--deep)",
              border: "1.5px solid rgba(4, 38, 58, 0.16)",
              borderRadius: "999px",
              padding: "12px 18px",
              fontSize: "12px",
              fontWeight: 700,
              letterSpacing: "0.04em",
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Icon name="ring" size={15} stroke={2.2} />
            Reset Demo Data
          </button>
        </div>
      </form>

      <StatusNoticeModal
        notice={statusNotice}
        onClose={() => setStatusNotice(null)}
      />
    </section>
  );
}