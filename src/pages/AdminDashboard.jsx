import { useEffect, useState } from "react";
import { Link } from "react-router";
import Icon from "../components/Icon.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { getAllInstructors, getProviders, getServices } from "../services/providers.js";
import { PHOTOS } from "../lib/media.js";

const DEFAULT_PROVIDERS = [
  { id: 1, name: "Gulf Wave Aquatics", city: "Abu Dhabi", area: "Al Reem Island", rating: 4.9, services: [{ id: 101 }, { id: 102 }] },
  { id: 2, name: "Zenith Swim School", city: "Dubai", area: "Jumeirah", rating: 4.8, services: [{ id: 201 }, { id: 202 }] },
  { id: 3, name: "Oasis Swim Academy", city: "Sharjah", area: "Al Majaz", rating: 4.7, services: [{ id: 301 }] },
];

export default function AdminDashboard() {
  const { platform, setProviderStatus, toggleAccountStatus } = useAuth();
  const [baseProviders, setBaseProviders] = useState(DEFAULT_PROVIDERS);
  const [coachCount, setCoachCount] = useState(6);
  const [serviceCount, setServiceCount] = useState(12);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getProviders(controller.signal).catch(() => null),
      getAllInstructors(controller.signal).catch(() => null),
      getServices(controller.signal).catch(() => null),
    ]).then(([liveProviders, liveInstructors, liveServices]) => {
      if (Array.isArray(liveProviders) && liveProviders.length > 0) setBaseProviders(liveProviders);
      if (Array.isArray(liveInstructors)) setCoachCount(liveInstructors.length);
      if (Array.isArray(liveServices)) setServiceCount(liveServices.length);
    });
    return () => controller.abort();
  }, []);

  const statuses = platform?.providerStatuses || {};
  const profiles = platform?.providerProfiles || {};
  const customServices = platform?.customServices || {};
  const registeredProviders = platform?.registeredProviders || [];
  const userAccounts = platform?.userAccounts || [];

  // Show newly registered academies first, followed by existing directory providers
  const providers = [...registeredProviders, ...baseProviders];

  const approvedCount = providers.filter(
    (p) => (statuses[String(p.id)] || "approved") === "approved"
  ).length;
  const pendingCount = providers.filter(
    (p) => statuses[String(p.id)] === "pending"
  ).length;
  const suspendedCount = providers.filter(
    (p) => statuses[String(p.id)] === "suspended"
  ).length;

  return (
    <section className="wrap" style={{ paddingTop: "24px", paddingBottom: "96px" }}>
      <div className="dark-head" style={{ marginBottom: "36px" }}>
        <div className="caustic" aria-hidden="true" />
        {PHOTOS.aerial?.src && <img className="corner" src={PHOTOS.aerial.src} alt="" />}
        <div className="in">
          <span className="chip chip-sun" style={{ color: "#04263A", marginBottom: "14px" }}>
            ADMIN MODERATION CONSOLE
          </span>
          <h1 className="d title-xl rise">
            Platform<br /><span className="chl">oversight.</span>
          </h1>
          <p className="m sub">
            {approvedCount} active academies{pendingCount > 0 ? ` · ${pendingCount} pending approval` : ""} · {suspendedCount} suspended · {coachCount} coaches · {serviceCount} services
          </p>
        </div>
      </div>

      {/* PROVIDER QUALITY CONTROL */}
      <div style={{ marginBottom: "48px" }}>
        <div className="sec-head" style={{ marginBottom: "20px" }}>
          <div>
            <p className="m kicker">Directory Moderation</p>
            <h2 className="d" style={{ fontSize: "clamp(34px, 4vw, 48px)" }}>Provider Listings.</h2>
          </div>
          <p className="m" style={{ color: "var(--slate)" }}>
            Approve new academy registrations or suspend listings from customer search.
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {providers.map((provider) => {
            const override = profiles[String(provider.id)] || {};
            const displayName = override.name || provider.name;
            const displayCity = override.city || provider.city;
            const displayArea = override.area || provider.area;
            const currentStatus = statuses[String(provider.id)] || "approved";
            const isApproved = currentStatus === "approved";
            const isPending = currentStatus === "pending";
            const isSuspended = currentStatus === "suspended";

            return (
              <article
                key={provider.id}
                style={{
                  background: "var(--white)",
                  borderRadius: "24px",
                  padding: "20px 26px",
                  boxShadow: isPending
                    ? "inset 0 0 0 2px var(--sun), 0 12px 28px -14px rgba(4, 38, 58, 0.2)"
                    : "var(--ring)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "16px",
                  opacity: isSuspended ? 0.78 : 1,
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                    <h3 className="d" style={{ fontSize: "24px" }}>
                      {String(provider.id).startsWith("reg-") ? (
                        displayName
                      ) : (
                        <Link to={`/providers/${provider.id}`}>{displayName}</Link>
                      )}
                    </h3>
                    <span
                      className="chip chip-sm"
                      style={{
                        background: isApproved ? "var(--chlorine)" : isSuspended ? "var(--coral)" : "var(--sun)",
                        color: "#04263A",
                        textTransform: "uppercase",
                      }}
                    >
                      {isPending ? "◔ Pending Review" : currentStatus}
                    </span>
                  </div>
                  <p className="m" style={{ marginTop: "6px", color: "var(--slate)", fontSize: "12px" }}>
                    {[displayArea, displayCity].filter(Boolean).join(" · ")}
                    {provider.email ? ` · ${provider.email}` : ""}
                    {!String(provider.id).startsWith("reg-")
                      ? ` · ★ ${provider.rating} · ${(provider.services?.length || 0) + (customServices[String(provider.id)]?.length || 0)} lessons`
                      : " · New registration"}
                  </p>
                </div>

                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="btn"
                    style={{ minHeight: "42px", padding: "0 18px", fontSize: "14px" }}
                    disabled={isApproved}
                    onClick={() => setProviderStatus(provider.id, "approved")}
                  >
                    <Icon name="check" size={16} stroke={2.6} /> Approve
                  </button>
                  <button
                    type="button"
                    className="btn btn-dark"
                    style={{ minHeight: "42px", padding: "0 18px", fontSize: "14px" }}
                    disabled={isSuspended}
                    onClick={() => setProviderStatus(provider.id, "suspended")}
                  >
                    {isPending ? "Reject / Suspend" : "Suspend"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* USER ACCOUNT MANAGEMENT */}
      <div>
        <div className="sec-head" style={{ marginBottom: "20px" }}>
          <div>
            <p className="m kicker">Access &amp; Safety</p>
            <h2 className="d" style={{ fontSize: "clamp(34px, 4vw, 48px)" }}>User Accounts.</h2>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
          {userAccounts.map((acc) => {
            const active = acc.status === "active";
            return (
              <div
                key={acc.id}
                style={{
                  background: "var(--white)",
                  borderRadius: "24px",
                  padding: "22px",
                  boxShadow: "var(--ring)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "16px",
                }}
              >
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                    <span className="chip chip-sm" style={{ textTransform: "uppercase" }}>{acc.role}</span>
                    <span
                      className="chip chip-sm"
                      style={{
                        background: active ? "var(--chlorine)" : acc.status === "pending" ? "var(--sun)" : "var(--coral-soft)",
                        color: "#04263A",
                        textTransform: "uppercase",
                      }}
                    >
                      {acc.status}
                    </span>
                  </div>
                  <h3 className="d" style={{ fontSize: "22px", marginTop: "12px" }}>{acc.name}</h3>
                  <p className="m" style={{ fontSize: "12px", color: "var(--slate)", marginTop: "4px" }}>{acc.email}</p>
                </div>

                <button
                  type="button"
                  className={active ? "btn btn-dark" : "btn"}
                  style={{ minHeight: "42px", width: "100%", fontSize: "14px" }}
                  onClick={() => toggleAccountStatus(acc.id)}
                >
                  {active ? "Suspend Account" : "Activate Account"}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}