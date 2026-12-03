import { useEffect, useState } from "react";
import { Link, Navigate, useLoaderData, useSearchParams } from "react-router";
import BookingCard from "../components/BookingCard.jsx";
import BookingForm from "../components/BookingForm.jsx";
import Icon from "../components/Icon.jsx";
import { useBookings } from "../context/BookingContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";

function todayValue() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatFullDate(date) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || "");
  if (!match) return date || "Not specified";
  const value = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return value.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function BookingDetailsModal({ booking, isSuspended, onClose }) {
  useEffect(() => {
    if (!booking) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [booking, onClose]);

  if (!booking) return null;

  const tone = String(booking.status).toLowerCase();
  const statusText =
    tone === "confirmed" || tone === "accepted"
      ? "Accepted"
      : tone === "rejected"
        ? "Rejected"
        : booking.status
          ? booking.status.charAt(0).toUpperCase() + booking.status.slice(1)
          : "Pending";

  const pillColors =
    tone === "confirmed" || tone === "accepted"
      ? { background: "var(--chlorine)", color: "#04263A" }
      : tone === "rejected"
        ? { background: "var(--coral)", color: "#04263A" }
        : tone === "completed" || tone === "cancelled"
          ? { background: "rgba(255,255,255,0.14)", color: "#FFFFFF" }
          : { background: "var(--sun)", color: "#04263A" };

  const details = [
    { label: "Lesson", value: booking.service_name || "Swimming session", icon: "waves" },
    { label: "Instructor", value: booking.instructor_name || "Any available coach", icon: "whistle" },
    { label: "Date", value: formatFullDate(booking.date), icon: "calendar" },
    { label: "Time", value: booking.time || "To be confirmed", icon: "check" },
    { label: "Location", value: [booking.place, booking.area].filter(Boolean).join(" · ") || "Provider facility", icon: "pin", span2: true },
    ...(booking.price != null ? [{ label: "Price", value: `AED ${booking.price}`, icon: "ring" }] : []),
    ...(booking.swimmer_name ? [{ label: "Swimmer", value: booking.swimmer_name, icon: "user" }] : []),
    ...(booking.email ? [{ label: "Contact email", value: booking.email, icon: "mail", span2: !booking.swimmer_name }] : []),
    ...(booking.notes ? [{ label: "Your note", value: booking.notes, icon: "menu", span2: true }] : []),
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bmodal-title"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 999,
        background: "rgba(4, 38, 58, 0.62)",
        backdropFilter: "blur(6px)",
        display: "grid",
        placeItems: "center",
        padding: "20px",
        overflowY: "auto",
      }}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        style={{
          width: "min(560px, 100%)",
          borderRadius: "32px",
          overflow: "hidden",
          background: "var(--sand)",
          color: "var(--deep)",
          boxShadow: "0 28px 70px rgba(4, 38, 58, 0.35)",
        }}
      >
        <div
          style={{
            background: "#04263A",
            color: "#FFFFFF",
            padding: "28px 30px 26px",
            position: "relative",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "16px" }}>
            <div>
              <span
                className="m"
                style={{
                  display: "inline-block",
                  padding: "6px 12px",
                  borderRadius: "999px",
                  fontSize: "11px",
                  fontWeight: 700,
                  marginBottom: "14px",
                  ...(isSuspended
                    ? { background: "var(--coral)", color: "#04263A" }
                    : pillColors),
                }}
              >
                {isSuspended
                  ? "⚠ Academy Suspended"
                  : `${tone === "confirmed" || tone === "accepted" ? "✓ " : tone === "pending" ? "◔ " : ""}${statusText}`}
              </span>
              <p className="m" style={{ fontSize: "11px", color: "var(--chlorine)", fontWeight: 700 }}>
                {isSuspended ? "Moderation notice" : "Booking pass"}
              </p>
              <h2 className="d" id="bmodal-title" style={{ marginTop: "6px", fontSize: "clamp(26px, 3vw, 34px)", lineHeight: 1.08 }}>
                {booking.provider_name}
              </h2>
            </div>

            <button
              type="button"
              aria-label="Close booking details"
              onClick={onClose}
              style={{
                flex: "none",
                width: "40px",
                height: "40px",
                borderRadius: "50%",
                border: "1.5px solid rgba(255, 255, 255, 0.22)",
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
        </div>

        <div className="rope" aria-hidden="true" />

        {isSuspended ? (
          <div style={{ padding: "28px 30px 30px", display: "flex", flexDirection: "column", gap: "18px" }}>
            <div
              style={{
                background: "var(--white)",
                borderRadius: "22px",
                padding: "20px 22px",
                boxShadow: "inset 0 0 0 1.5px rgba(244, 108, 79, 0.45)",
              }}
            >
              <h3 className="d" style={{ fontSize: "22px", color: "var(--deep)" }}>
                This academy has been suspended.
              </h3>
              <p style={{ marginTop: "8px", fontSize: "15px", lineHeight: 1.5, color: "var(--slate)" }}>
                <b>{booking.provider_name}</b> is currently suspended by SwimMatch platform moderation, so booking details and the academy page are unavailable.
              </p>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
              <Link to="/search" className="btn">
                Find another pool <Icon name="arrow" size={18} stroke={2.4} />
              </Link>
              <button type="button" className="btn btn-dark" onClick={onClose}>
                Close
              </button>
            </div>
          </div>
        ) : (
          <div style={{ padding: "24px 30px 28px", display: "flex", flexDirection: "column", gap: "20px" }}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                gap: "12px",
              }}
            >
              {details.map((item) => (
                <div
                  key={item.label}
                  style={{
                    gridColumn: item.span2 ? "1 / -1" : "auto",
                    background: "var(--white)",
                    borderRadius: "20px",
                    padding: "14px 18px",
                    boxShadow: "inset 0 0 0 1px rgba(4, 38, 58, 0.07)",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "12px",
                  }}
                >
                  <span
                    style={{
                      flex: "none",
                      width: "34px",
                      height: "34px",
                      borderRadius: "12px",
                      background: "var(--sand)",
                      color: "var(--teal)",
                      display: "grid",
                      placeItems: "center",
                      marginTop: "2px",
                    }}
                  >
                    <Icon name={item.icon} size={17} stroke={2.1} />
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <p className="m" style={{ fontSize: "10px", fontWeight: 700, color: "var(--slate)" }}>
                      {item.label}
                    </p>
                    <p style={{ marginTop: "4px", fontSize: "15px", fontWeight: 600, color: "var(--deep)", lineHeight: 1.35 }}>
                      {item.value}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "16px",
                flexWrap: "wrap",
                paddingTop: "6px",
              }}
            >
              <Link to={`/providers/${booking.provider_id}`} className="link-line">
                Visit academy page <Icon name="diag" size={16} stroke={2.4} />
              </Link>
              <button type="button" className="btn btn-dark" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Bookings() {
  const { bookings: existingBookings, providers } = useLoaderData();
  const { bookings: requestedBookings } = useBookings();
  const { user, platform } = useAuth();
  const [params, setParams] = useSearchParams();
  const [selectedBooking, setSelectedBooking] = useState(null);

  if (user?.role === "provider") return <Navigate to="/provider-dashboard" replace />;
  if (user?.role === "admin") return <Navigate to="/admin" replace />;

  const formOpen = params.get("create") === "1";

  const prefill = {
    provider_id: params.get("provider_id") ?? params.get("provider"),
    service_id: params.get("service_id") ?? params.get("service"),
    instructor_id: params.get("instructor_id") ?? params.get("instructor"),
    date: params.get("date"),
    time: params.get("time"),
    place: params.get("place"),
  };

  const areas = new Map(
    providers.map((provider) => [String(provider.id), [provider.area, provider.city].filter(Boolean).join(", ")])
  );

  const all = [
    ...requestedBookings.map((booking) => ({ ...booking, key: `request-${booking.id}` })),
    ...existingBookings.map((booking) => ({ ...booking, key: `existing-${booking.id}` })),
  ].map((booking) => {
    const decision = platform?.bookingDecisions?.[String(booking.id)];
    return {
      ...booking,
      status: decision || booking.status,
      area: areas.get(String(booking.provider_id)),
    };
  });

  const today = todayValue();
  const isEarlier = (booking) =>
    ["completed", "cancelled", "rejected"].includes(String(booking.status).toLowerCase()) ||
    (booking.date && booking.date < today && String(booking.status).toLowerCase() !== "pending");
  const upcoming = all.filter((booking) => !isEarlier(booking));
  const earlier = all.filter(isEarlier);

  const toggleForm = () =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (formOpen) {
          ["create", "provider_id", "service_id", "instructor_id", "provider", "service", "instructor", "date", "time", "place"].forEach((key) =>
            next.delete(key)
          );
        } else {
          next.set("create", "1");
        }
        return next;
      },
      { replace: true }
    );

  const selectedBookingSuspended = selectedBooking
    ? platform?.providerStatuses?.[String(selectedBooking.provider_id)] === "suspended"
    : false;

  return (
    <section className="wrap acct">
      <div className="acct-main">
        <div className="acct-head">
          <h1 className="d title-l rise">Your lane<br />times.</h1>
          <button className="btn" type="button" aria-expanded={formOpen} aria-controls="booking-request-form" onClick={toggleForm}>
            <Icon name={formOpen ? "close" : "plus"} size={20} stroke={2.4} />{formOpen ? "Close form" : "New request"}
          </button>
          <p className="acct-sub">Request a lesson and keep track of it here. Click any booking to view its full details.</p>
        </div>

        {all.length ? (
          <div className="tickets" aria-live="polite">
            {upcoming.map(({ key, ...booking }) => (
              <BookingCard key={key} {...booking} onSelect={() => setSelectedBooking(booking)} />
            ))}
            {earlier.length > 0 && <p className="m">Earlier</p>}
            {earlier.map(({ key, ...booking }) => (
              <BookingCard key={key} {...booking} onSelect={() => setSelectedBooking(booking)} />
            ))}
          </div>
        ) : (
          <p className="empty-note" style={{ paddingLeft: 0 }}>No bookings yet.</p>
        )}
      </div>

      <div id="booking-request-form" className="form-panel" hidden={!formOpen}>
        <div className="rope" aria-hidden="true" />
        {formOpen && <BookingForm key={params.toString()} providers={providers} prefill={prefill} />}
      </div>

      <BookingDetailsModal
        booking={selectedBooking}
        isSuspended={selectedBookingSuspended}
        onClose={() => setSelectedBooking(null)}
      />
    </section>
  );
}