import { useEffect, useState } from "react";
import { Link } from "react-router";
import Icon from "../components/Icon.jsx";
import { useProfile } from "../context/ProfileContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { LESSON_PREFERENCES, SWIMMING_LEVELS } from "../state/profileReducer.js";
import { getProviderSummaries } from "../services/providers.js";
import { initials } from "../utils.js";

const EMIRATES = [
  "Dubai",
  "Abu Dhabi",
  "Sharjah",
  "Ajman",
  "Umm Al Quwain",
  "Ras Al Khaimah",
  "Fujairah",
];

function CustomerProfile() {
  const { state, dispatch } = useProfile();
  const { user, logout } = useAuth();
  const { profile, profileDraft, profileErrors, profileSaved } = state;
  const change = (event) => dispatch({ type: "draft/changed", field: event.target.name, value: event.target.value });
  const set = (field, value) => dispatch({ type: "draft/changed", field, value });
  const error = (field) => profileErrors[field];
  const invalid = (field, id) => ({ "aria-invalid": Boolean(error(field)), "aria-describedby": error(field) ? id : undefined });

  const displayName = profile.name || user?.name || "";

  return (
    <section className="wrap pwrap">
      <div className="pcard">
        <div className="intro">
          <span className="badge" aria-hidden="true">
            {displayName ? <span className="d">{initials(displayName)}</span> : <Icon name="user" size={48} stroke={1.8} />}
          </span>
          <p className="m">{displayName ? `Hello, ${displayName.split(" ")[0]}` : "Your SwimMatch profile"}</p>
          <h1 className="d">Swimmer<br />profile.</h1>
          <p className="s">Your level and lesson types pre-fill every search. All fields are needed to save.</p>
          <div style={{ marginTop: "20px" }}>
            <button type="button" className="btn" onClick={logout}>
              <Icon name="back" size={18} stroke={2.4} /> Switch Role / Sign out
            </button>
          </div>
        </div>

        <form onSubmit={(event) => { event.preventDefault(); dispatch({ type: "form/submitted" }); }} noValidate>
          <div className="fgrid">
            <label className="field" htmlFor="profile-name"><span className="field-label">Full name</span><input id="profile-name" name="name" autoComplete="name" placeholder="Your name" value={profileDraft.name} onChange={change} {...invalid("name", "error-name")} />{error("name") && <span className="field-error" id="error-name">{error("name")}</span>}</label>
            <label className="field" htmlFor="profile-email"><span className="field-label">Email address</span><input id="profile-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={profileDraft.email} onChange={change} {...invalid("email", "error-email")} />{error("email") && <span className="field-error" id="error-email">{error("email")}</span>}</label>
            <label className="field span2" htmlFor="profile-location"><span className="field-label">City or area</span><input id="profile-location" name="location" autoComplete="address-level2" placeholder="e.g. Al Reem Island" value={profileDraft.location} onChange={change} {...invalid("location", "error-location")} />{error("location") && <span className="field-error" id="error-location">{error("location")}</span>}</label>

            <div className="field span2">
              <span className="field-label" id="level-label">Swimming level</span>
              <div className={`seg3${error("swimming_level") ? " invalid" : ""}`} role="group" aria-labelledby="level-label" aria-describedby={error("swimming_level") ? "error-level" : undefined}>
                {SWIMMING_LEVELS.map((level) => (
                  <button key={level} type="button" aria-pressed={profileDraft.swimming_level === level} onClick={() => set("swimming_level", profileDraft.swimming_level === level ? "" : level)}>{level}</button>
                ))}
              </div>
              {error("swimming_level") && <span className="field-error" id="error-level">{error("swimming_level")}</span>}
            </div>

            <div className="field span2">
              <span className="field-label" id="lessons-label">Preferred lesson types · pick any</span>
              <div className="toggles" role="group" aria-labelledby="lessons-label" aria-describedby={error("preferred_lessons") ? "error-lessons" : undefined}>
                {LESSON_PREFERENCES.map((lesson) => {
                  const on = profileDraft.preferred_lessons.includes(lesson);
                  return (
                    <button key={lesson} type="button" aria-pressed={on} onClick={() => set("preferred_lessons", on
                      ? profileDraft.preferred_lessons.filter((item) => item !== lesson)
                      : [...profileDraft.preferred_lessons, lesson])}>
                      {on && <Icon name="check" size={18} stroke={2.6} />}{lesson}
                    </button>
                  );
                })}
              </div>
              {error("preferred_lessons") && <span className="field-error" id="error-lessons">{error("preferred_lessons")}</span>}
            </div>
          </div>
          <div className="form-actions">
            {profileSaved && <span className="success-message" role="status"><Icon name="check" size={18} stroke={2.6} />Profile saved. Your details are ready across SwimMatch.</span>}
            <button className="btn btn-dark" type="submit">Save profile</button>
          </div>
        </form>
      </div>
    </section>
  );
}

function ProviderProfile() {
  const { user, logout, updateUser, platform, updateProviderProfile } = useAuth();
  const pid = String(user?.providerId || "1");
  const savedOverride = platform.providerProfiles?.[pid] || {};

  const [academyName, setAcademyName] = useState(savedOverride.name || user?.name || "Gulf Wave Aquatics");
  const [contactEmail, setContactEmail] = useState(savedOverride.email || user?.email || "info@gulfwave.example");
  const [city, setCity] = useState(savedOverride.city || "Abu Dhabi");
  const [area, setArea] = useState(savedOverride.area || "Al Reem Island");
  const [homeVisit, setHomeVisit] = useState(savedOverride.home_visit ?? true);
  const [qualifications, setQualifications] = useState(
    savedOverride.qualifications || "ASCA Level 3 Certified · STA Lifeguard · Pediatric Water Safety"
  );
  const [description, setDescription] = useState(
    savedOverride.description || "Temperature-controlled indoor lanes and certified private coaching across the UAE."
  );
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getProviderSummaries(controller.signal)
      .then((list) => {
        const match = list.find((p) => String(p.id) === pid);
        if (match && !savedOverride.name) {
          setAcademyName(match.name);
          if (match.location?.city) setCity(match.location.city);
          if (match.location?.area) setArea(match.location.area);
          if (match.description) setDescription(match.description);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [pid, savedOverride.name]);

  const handleSave = (e) => {
    e.preventDefault();
    updateProviderProfile(pid, {
      name: academyName.trim(),
      email: contactEmail.trim(),
      city,
      area: area.trim(),
      home_visit: homeVisit,
      qualifications: qualifications.trim(),
      description: description.trim(),
    });
    updateUser({ name: academyName.trim(), email: contactEmail.trim() });
    setSaved(true);
    setTimeout(() => setSaved(false), 3500);
  };

  return (
    <section className="wrap pwrap">
      <div className="pcard">
        <div className="intro">
          <span className="badge" aria-hidden="true" style={{ background: "var(--sun)", color: "#04263A" }}>
            <Icon name="whistle" size={44} stroke={1.9} />
          </span>
          <p className="m">Provider Account</p>
          <h1 className="d">Academy<br />profile.</h1>
          <p className="s">Update your facility details, service coverage, and instructor certifications shown to swimmers.</p>
          <div style={{ marginTop: "20px", display: "flex", flexDirection: "column", gap: "10px" }}>
            <Link to="/provider-dashboard" className="btn btn-dark">
              Open Slot &amp; Service Dashboard <Icon name="arrow" size={18} stroke={2.4} />
            </Link>
            <button type="button" className="btn" onClick={logout}>
              <Icon name="back" size={18} stroke={2.4} /> Switch Role / Sign out
            </button>
          </div>
        </div>

        <form onSubmit={handleSave}>
          <div className="fgrid">
            <label className="field" htmlFor="prov-name">
              <span className="field-label">Academy / Center Name</span>
              <input id="prov-name" value={academyName} onChange={(e) => setAcademyName(e.target.value)} required />
            </label>
            <label className="field" htmlFor="prov-email">
              <span className="field-label">Booking Contact Email</span>
              <input id="prov-email" type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} required />
            </label>
            <label className="field" htmlFor="prov-city">
              <span className="field-label">Emirate</span>
              <select id="prov-city" value={city} onChange={(e) => setCity(e.target.value)}>
                {EMIRATES.map((em) => (
                  <option key={em} value={em}>{em}</option>
                ))}
              </select>
            </label>
            <label className="field" htmlFor="prov-area">
              <span className="field-label">Pool Area / Neighborhood</span>
              <input id="prov-area" value={area} onChange={(e) => setArea(e.target.value)} placeholder="e.g. Jumeirah 1" />
            </label>
            <label className="field span2" htmlFor="prov-quals">
              <span className="field-label">Instructor Qualifications &amp; Certifications</span>
              <input id="prov-quals" value={qualifications} onChange={(e) => setQualifications(e.target.value)} />
            </label>
            <label className="field span2" htmlFor="prov-desc">
              <span className="field-label">Academy Overview</span>
              <textarea id="prov-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
            </label>
            <div className="field span2">
              <span className="field-label">Home Pool Visits</span>
              <div className="toggles">
                <button type="button" aria-pressed={homeVisit} onClick={() => setHomeVisit(!homeVisit)}>
                  {homeVisit && <Icon name="check" size={18} stroke={2.6} />}
                  {homeVisit ? "Offers home pool visits" : "Facility-only lessons"}
                </button>
              </div>
            </div>
          </div>

          <div className="form-actions">
            {saved && <span className="success-message" role="status"><Icon name="check" size={18} stroke={2.6} />Academy profile updated.</span>}
            <button className="btn btn-dark" type="submit">Save academy profile</button>
          </div>
        </form>
      </div>
    </section>
  );
}

function AdminProfile() {
  const { user, logout, updateUser, platform } = useAuth();
  const [adminName, setAdminName] = useState(user?.name || "SwimMatch Admin");
  const [adminEmail, setAdminEmail] = useState(user?.email || "admin@swimmatch.ae");
  const [saved, setSaved] = useState(false);

  const suspendedProviders = Object.values(platform.providerStatuses || {}).filter((s) => s === "suspended").length;
  const activeUsers = (platform.userAccounts || []).filter((u) => u.status === "active").length;

  const handleSave = (e) => {
    e.preventDefault();
    updateUser({ name: adminName.trim(), email: adminEmail.trim() });
    setSaved(true);
    setTimeout(() => setSaved(false), 3500);
  };

  return (
    <section className="wrap pwrap">
      <div className="pcard">
        <div className="intro">
          <span className="badge" aria-hidden="true" style={{ background: "var(--coral)", color: "#04263A" }}>
            <Icon name="ring" size={44} stroke={1.9} />
          </span>
          <p className="m">Platform Administrator</p>
          <h1 className="d">Admin<br />profile.</h1>
          <p className="s">Oversee directory quality control, academy approvals, and user account safety across the UAE.</p>
          <div style={{ marginTop: "20px", display: "flex", flexDirection: "column", gap: "10px" }}>
            <Link to="/admin" className="btn btn-dark">
              Open Moderation Console <Icon name="arrow" size={18} stroke={2.4} />
            </Link>
            <button type="button" className="btn" onClick={logout}>
              <Icon name="back" size={18} stroke={2.4} /> Switch Role / Sign out
            </button>
          </div>
        </div>

        <form onSubmit={handleSave}>
          <div className="fgrid">
            <label className="field" htmlFor="adm-name">
              <span className="field-label">Moderator Name</span>
              <input id="adm-name" value={adminName} onChange={(e) => setAdminName(e.target.value)} required />
            </label>
            <label className="field" htmlFor="adm-email">
              <span className="field-label">Admin Email</span>
              <input id="adm-email" type="email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} required />
            </label>
            <div className="field span2">
              <span className="field-label">Live Platform Oversight Summary</span>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px", marginTop: "6px" }}>
                <div style={{ padding: "16px", borderRadius: "18px", background: "var(--sand)" }}>
                  <span className="m" style={{ fontSize: "11px", color: "var(--teal)" }}>ACTIVE ACCOUNTS</span>
                  <p className="d" style={{ fontSize: "32px", marginTop: "4px" }}>{activeUsers}</p>
                </div>
                <div style={{ padding: "16px", borderRadius: "18px", background: "var(--sand)" }}>
                  <span className="m" style={{ fontSize: "11px", color: "var(--teal)" }}>SUSPENDED LISTINGS</span>
                  <p className="d" style={{ fontSize: "32px", marginTop: "4px" }}>{suspendedProviders}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="form-actions">
            {saved && <span className="success-message" role="status"><Icon name="check" size={18} stroke={2.6} />Admin details saved.</span>}
            <button className="btn btn-dark" type="submit">Save admin profile</button>
          </div>
        </form>
      </div>
    </section>
  );
}

export default function Profile() {
  const { user } = useAuth();
  if (user?.role === "provider") return <ProviderProfile />;
  if (user?.role === "admin") return <AdminProfile />;
  return <CustomerProfile />;
}