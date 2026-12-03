import { useState } from "react";
import { Link, useLoaderData } from "react-router";
import Icon from "../components/Icon.jsx";
import Segmented from "../components/Segmented.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const FORMATS = [["", "All"], ["private", "Private"], ["group", "Group"]];
const LEVELS = [["", "Any level"], ["beginner", "Beginner"], ["intermediate", "Intermediate"], ["advanced", "Advanced"]];

export default function Services() {
  const { services: loaderServices = [], names: rawNames = new Map() } = useLoaderData() || {};
  const { user, platform } = useAuth();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [level, setLevel] = useState("");

  const statuses = platform?.providerStatuses || {};
  const profiles = platform?.providerProfiles || {};
  const customServicesMap = platform?.customServices || {};

  const names = new Map(rawNames);
  Object.entries(profiles).forEach(([pid, override]) => {
    if (override?.name) {
      names.set(Number(pid), override.name);
      names.set(pid, override.name);
    }
  });

  const extraServices = Object.values(customServicesMap).flat();
  const allServices = [...loaderServices, ...extraServices].filter(
    (s) => statuses[String(s.provider_id)] !== "suspended"
  );

  const visible = allServices.filter((service) => {
    const provider = names.get(service.provider_id) || names.get(String(service.provider_id)) || "";
    const term = query.trim().toLowerCase();
    if (term && !`${service.name} ${provider} ${service.description || ""}`.toLowerCase().includes(term)) return false;
    if (type && service.type !== type) return false;
    if (level && service.level !== level) return false;
    return true;
  });

  const isCustomer = !user || user.role === "customer";

  return <>
    <section className="wrap dir-head">
      <div className="top">
        <div>
          <p className="m kicker">UAE directory · {allServices.length} lessons</p>
          <h1 className="d title-l rise">Swim<br />lessons<span className="coral">.</span></h1>
        </div>
        <label className="dir-search">
          <Icon name="search" size={20} stroke={2.2} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search lesson or school"
            aria-label="Search lessons"
          />
        </label>
      </div>

      <div className="dir-filters">
        <span className="m">Format</span>
        <Segmented label="Format" name="type" value={type} onChange={(_, value) => setType(value)} tone="seg-coral" options={FORMATS} />
        <span className="m">Level</span>
        <Segmented label="Level" name="level" value={level} onChange={(_, value) => setLevel(value)} options={LEVELS} />
        {(query || type || level) && (
          <button type="button" className="clear-btn" onClick={() => { setQuery(""); setType(""); setLevel(""); }}>
            Clear filters
          </button>
        )}
      </div>
    </section>

    <section className="wrap dir-body" aria-live="polite">
      <div className="results-bar">
        <p><b>{visible.length} {visible.length === 1 ? "session" : "sessions"}</b></p>
      </div>
      <div className="rope ink" aria-hidden="true" />
      {visible.length === 0 && <p className="empty-note">No lessons match those filters.</p>}

      <div className="lessons">
        {visible.map((service, index) => {
          const provider = names.get(service.provider_id) || names.get(String(service.provider_id));
          return (
            <div key={service.id}>
              {index > 0 && <div className="rope ink" aria-hidden="true" />}
              <article className="lesson">
                <div className={`ix ${service.type === "private" ? "private" : "group"}`}>
                  <Icon name={service.type === "private" ? "user" : "waves"} size={24} stroke={2.2} />
                </div>
                <div className="nm">
                  {provider && <span className="m">{provider}</span>}
                  <b><Link to={`/providers/${service.provider_id}`} className="stretch">{service.name}</Link></b>
                  {service.description && <span className="ds">{service.description}</span>}
                  <div className="meta">
                    <span className="chip chip-sm">{service.level}</span>
                    <span className="chip chip-sm chip-dark">{service.type}</span>
                    <span className="chip chip-sm">{service.duration_minutes} min</span>
                  </div>
                </div>
                <span className="leader" aria-hidden="true" />
                <div className="pr">
                  <span className="m">AED</span>
                  <div className="d">{service.price}</div>
                </div>
                {isCustomer ? (
                  <Link className="btn btn-dark btn-sm on-card" to={`/bookings?create=1&provider=${service.provider_id}&service=${service.id}`}>
                    Book <Icon name="arrow" size={16} stroke={2.4} />
                  </Link>
                ) : (
                  <span className="arr" aria-hidden="true"><Icon name="arrow" size={20} stroke={2.4} /></span>
                )}
              </article>
            </div>
          );
        })}
      </div>
    </section>
  </>;
}