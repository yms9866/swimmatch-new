import Icon from "./Icon.jsx";

function parts(date) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || "");
  if (!match) return null;
  const value = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return {
    weekday: value.toLocaleString("en-GB", { weekday: "short" }),
    month: value.toLocaleString("en-GB", { month: "short" }),
    day: match[3],
  };
}

const titleBtnStyle = {
  appearance: "none",
  WebkitAppearance: "none",
  border: "none",
  outline: "none",
  background: "none",
  padding: 0,
  margin: 0,
  font: "inherit",
  color: "inherit",
  textAlign: "left",
  cursor: "pointer",
  display: "inline",
};

/** Ticket-style booking: tear-off date stub, perforation, details. */
export default function BookingCard({
  provider_name,
  service_name,
  instructor_name,
  date,
  time,
  place,
  status,
  area,
  onSelect,
}) {
  const state = String(status || "pending").toLowerCase();
  const isAccepted = state === "confirmed" || state === "accepted";
  const isRejected = state === "rejected";
  const isDone = isRejected || state === "completed" || state === "cancelled";

  const tone = isAccepted ? "confirmed" : isDone ? "done" : "pending";
  const when = parts(date);

  const label = isAccepted
    ? "Accepted"
    : isRejected
      ? "Rejected"
      : status
        ? status.charAt(0).toUpperCase() + status.slice(1)
        : "Pending";

  const placeLine = [instructor_name ? `Coach ${instructor_name}` : "", place, area]
    .filter(Boolean)
    .join(" · ");

  if (tone === "done") {
    return (
      <article className="ticket done">
        <div className="stub">
          {when ? (
            <>
              <span className="d">{when.day}</span>
              <span className="m">{when.weekday} · {when.month}</span>
            </>
          ) : (
            <span className="m">{date}</span>
          )}
        </div>
        <div className="main">
          <div>
            <h2>
              <button type="button" className="stretch" style={titleBtnStyle} onClick={onSelect}>
                {provider_name}
              </button>
            </h2>
            <p className="m">
              {[service_name, instructor_name ? `Coach ${instructor_name}` : "", time, place]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap" }}>
            <span
              className="m status"
              style={
                isRejected
                  ? { background: "var(--coral)", color: "#04263A" }
                  : undefined
              }
            >
              {isRejected ? "✕ " : ""}
              {label}
            </span>
            <span className="go-l" aria-hidden="true">
              View details <Icon name="arrow" size={18} stroke={2.4} />
            </span>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className={`ticket ${tone}`}>
      <div className="stub">
        <span className="m">{when ? `${when.weekday} · ${when.month}` : ""}</span>
        <span className="d">{when ? when.day : "—"}</span>
        <span className="m">{time}</span>
      </div>
      <div className="perf" aria-hidden="true" />
      <div className="main">
        <div className="top">
          <div>
            <h2 className="d">
              <button type="button" className="stretch" style={titleBtnStyle} onClick={onSelect}>
                {provider_name}
              </button>
            </h2>
            <p>{service_name}</p>
          </div>
          <span className="m status">
            {tone === "confirmed" ? "✓ " : "◔ "}
            {label}
          </span>
        </div>
        <div className="foot-row">
          <span className="m">{placeLine}</span>
          <span className="go-l" aria-hidden="true">
            View details <Icon name="arrow" size={18} stroke={2.4} />
          </span>
        </div>
      </div>
    </article>
  );
}