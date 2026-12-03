import { useMemo, useState } from "react";
import { Link, useLoaderData } from "react-router";
import Icon from "../components/Icon.jsx";
import Segmented from "../components/Segmented.jsx";
import { resolveCoachGender } from "../services/providers.js";
import { useAuth } from "../context/AuthContext.jsx";
import { initials } from "../utils.js";
import { PHOTOS } from "../lib/media.js";

const GENDER_OPTIONS = [["", "All"], ["female", "Female"], ["male", "Male"]];

function tileTone(specialties = []) {
  const joined = specialties.join(" ").toLowerCase();
  if (joined.includes("competitive") || joined.includes("triathlon")) return "ct-competitive";
  if (joined.includes("kid") || joined.includes("child")) return "ct-children";
  if (joined.includes("beginner") || joined.includes("phobia")) return "ct-beginner";
  if (joined.includes("adult")) return "ct-adult";
  if (joined.includes("technique") || joined.includes("stroke")) return "ct-technique";
  return "ct-other";
}

export default function Instructors() {
  const { instructors: loaderInstructors = [], names: rawNames = new Map() } = useLoaderData() || {};
  const { user, platform } = useAuth();
  const [query, setQuery] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [gender, setGender] = useState("");

  const statuses = platform?.providerStatuses || {};
  const profiles = platform?.providerProfiles || {};

  const names = new Map(rawNames);
  Object.entries(profiles).forEach(([pid, override]) => {
    if (override?.name) {
      names.set(Number(pid), override.name);
      names.set(pid, override.name);
    }
  });

  const instructors = loaderInstructors.filter(
    (inst) => statuses[String(inst.provider_id)] !== "suspended"
  );

  const specialties = useMemo(() => {
    const counts = new Map();
    for (const inst of instructors) {
      for (const s of inst.specialties || []) {
        counts.set(s, (counts.get(s) || 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name]) => name);
  }, [instructors]);

  const visible = instructors.filter((instructor) => {
    const provider = names.get(instructor.provider_id) || names.get(String(instructor.provider_id)) || "";
    const term = query.trim().toLowerCase();
    if (term && !`${instructor.name} ${provider} ${(instructor.specialties || []).join(" ")}`.toLowerCase().includes(term)) return false;
    if (specialty && !(instructor.specialties || []).includes(specialty)) return false;
    if (gender && resolveCoachGender(instructor) !== gender) return false;
    return true;
  });

  const isCustomer = !user || user.role === "customer";

  return <>
    <section className="wrap dir-head">
      <div className="top">
        <div>
          <p className="m kicker">UAE directory · {instructors.length} coaches</p>
          <h1 className="d title-l rise">Swim<br />coaches<span className="coral">.</span></h1>
        </div>
        <label className="dir-search">
          <Icon name="search" size={20} stroke={2.2} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search coach, school or specialty"
            aria-label="Search coaches"
          />
        </label>
      </div>

      {specialties.length > 0 && (
        <div className="spec" role="group" aria-label="Filter by specialty">
          <button type="button" aria-pressed={!specialty} onClick={() => setSpecialty("")}>
            <span className="sw" /> All specialties
          </button>
          {specialties.map((item) => (
            <button key={item} type="button" aria-pressed={specialty === item} onClick={() => setSpecialty(specialty === item ? "" : item)}>
              {item}
            </button>
          ))}
        </div>
      )}

      <div className="dir-filters">
        <span className="m">Gender</span>
        <Segmented
          label="Instructor gender"
          name="gender"
          value={gender}
          onChange={(_, value) => setGender(value)}
          options={GENDER_OPTIONS}
        />
        {(query || specialty || gender) && (
          <button type="button" className="clear-btn" onClick={() => { setQuery(""); setSpecialty(""); setGender(""); }}>
            Clear filters
          </button>
        )}
      </div>
    </section>

    <section className="wrap dir-body" aria-live="polite">
      <div className="results-bar">
        <p>
          <b>{visible.length} {visible.length === 1 ? "coach" : "coaches"}</b>
          {gender ? ` · ${gender}` : ""}
          {specialty ? ` · ${specialty}` : ""}
        </p>
      </div>

      {visible.length === 0 ? (
        <p className="empty-note">No coaches match those filters.</p>
      ) : (
        <div className="cgrid">
          {visible.map((instructor, index) => {
            const provider = names.get(instructor.provider_id) || names.get(String(instructor.provider_id));
            const coachGender = resolveCoachGender(instructor);
            const isHeroTile = index === 0;

            if (isHeroTile) {
              return (
                <article className="ct ct-big" key={instructor.id}>
                  <div className="rope big-rope" aria-hidden="true" />
                  <div className="av big-av"><span className="d">{initials(instructor.name)}</span></div>
                  <div className="row">
                    <div>
                      <p className="m">{coachGender} · {provider || "SwimMatch Academy"}</p>
                      <h2 className="d">
                        <Link to={`/providers/${instructor.provider_id}`} className="stretch">{instructor.name}</Link>
                      </h2>
                      {instructor.specialties?.length > 0 && (
                        <div className="chips">
                          {instructor.specialties.slice(0, 3).map((item) => <span key={item}>{item}</span>)}
                        </div>
                      )}
                      {isCustomer && (
                        <Link className="ct-book on-card" to={`/bookings?create=1&provider=${instructor.provider_id}&instructor=${instructor.id}`}>
                          Book with {instructor.name.split(" ")[0]} <Icon name="arrow" size={14} stroke={2.4} />
                        </Link>
                      )}
                    </div>
                    <div className="d yr">{instructor.experience_years || 5}<small>yrs</small></div>
                  </div>
                </article>
              );
            }

            if (index === 3 && PHOTOS.coachInset?.src) {
              return (
                <article className="ct ct-photo" key={instructor.id}>
                  <img src={PHOTOS.coachInset.src} alt="" />
                  <div className="card">
                    <div>
                      <h3><Link to={`/providers/${instructor.provider_id}`} className="stretch">{instructor.name}</Link></h3>
                      <p className="m">{coachGender} · {provider || "SwimMatch"}</p>
                    </div>
                    <span className="d yr">{instructor.experience_years || 4}y</span>
                  </div>
                </article>
              );
            }

            return (
              <article className={`ct ${tileTone(instructor.specialties)}`} key={instructor.id}>
                <div className="top">
                  <div className="av mask-soft"><span className="d">{initials(instructor.name)}</span></div>
                  <span className="d yr">{instructor.experience_years || 4}</span>
                </div>
                <div>
                  <h3><Link to={`/providers/${instructor.provider_id}`} className="stretch">{instructor.name}</Link></h3>
                  <p className="m">{coachGender}{provider ? ` · ${provider}` : ""}</p>
                  {isCustomer && (
                    <Link className="ct-book on-card" to={`/bookings?create=1&provider=${instructor.provider_id}&instructor=${instructor.id}`}>
                      Book <Icon name="arrow" size={14} stroke={2.4} />
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  </>;
}