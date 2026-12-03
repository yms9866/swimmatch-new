import { useEffect, useMemo, useState } from "react";
import { Link, useLoaderData, useSearchParams } from "react-router";
import ProviderCard from "../components/ProviderCard.jsx";
import Icon from "../components/Icon.jsx";
import Segmented from "../components/Segmented.jsx";
import { filterProviders, getAllInstructors, getDistanceKm, getProviders, matchingPrice, scoreProviderMatch } from "../services/providers.js";
import { useProfile } from "../context/ProfileContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { PHOTOS } from "../lib/media.js";
import { FILTER_FIELDS } from "../routes/loaders.js";

const PAGE = 10;
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const EMIRATES = [
  "Dubai",
  "Abu Dhabi",
  "Sharjah",
  "Ajman",
  "Umm Al Quwain",
  "Ras Al Khaimah",
  "Fujairah",
];

function readFilters(params, profile = {}) {
  return {
    level: params.has("level") ? params.get("level") : profile.swimming_level || "",
    type: params.get("type") || "",
    budget: params.get("budget") || "",
    location: params.has("location") ? params.get("location") : profile.location || "",
    day: params.get("day") || "",
    where: params.get("where") || "",
    gender: params.get("gender") || "",
  };
}

export default function Search() {
  const loaderProviders = useLoaderData();
  const [fallbackProviders, setFallbackProviders] = useState([]);
  const { state } = useProfile();
  const { user, platform, setProviderStatus } = useAuth();
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params, state.profile);
  const query = params.get("q") || "";
  const sort = params.get("sort") || "match";
  const visible = Math.max(PAGE, Number(params.get("count")) || PAGE);

  useEffect(() => {
    if (Array.isArray(loaderProviders) && loaderProviders.length > 0) return;
    const controller = new AbortController();
    getProviders(controller.signal)
      .then((list) => {
        if (Array.isArray(list)) setFallbackProviders(list);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [loaderProviders]);

  const rawProviders = Array.isArray(loaderProviders) && loaderProviders.length > 0
    ? loaderProviders
    : fallbackProviders;

  const isAdmin = user?.role === "admin";
  const isProvider = user?.role === "provider";
  const statuses = platform?.providerStatuses || {};
  const profiles = platform?.providerProfiles || {};
  const customServices = platform?.customServices || {};

  const providers = useMemo(
    () =>
      rawProviders
        .filter((p) => isAdmin || statuses[String(p.id)] !== "suspended")
        .map((p) => {
          const override = profiles[String(p.id)] || {};
          return {
            ...p,
            name: override.name || p.name,
            city: override.city || p.city,
            area: override.area || p.area,
            description: override.description || p.description,
            home_visit: override.home_visit ?? p.home_visit,
            services: [...(p.services || []), ...(customServices[String(p.id)] || [])],
          };
        }),
    [rawProviders, isAdmin, statuses, profiles, customServices]
  );

  const [userCoords, setUserCoords] = useState(null);
  const [locating, setLocating] = useState(false);
  const [instructorsByProvider, setInstructorsByProvider] = useState(() => new Map());

  useEffect(() => {
    if (instructorsByProvider.size > 0) return;
    const controller = new AbortController();
    getAllInstructors(controller.signal)
      .then((list) => {
        const grouped = new Map();
        for (const inst of list) {
          const items = grouped.get(inst.provider_id) || [];
          items.push(inst);
          grouped.set(inst.provider_id, items);
        }
        setInstructorsByProvider(grouped);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [instructorsByProvider.size]);

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    const matches = filterProviders(providers, filters, instructorsByProvider).filter((provider) =>
      !term || `${provider.name} ${provider.description || ""} ${provider.city} ${provider.area} ${provider.services.map((service) => `${service.name} ${service.description || ""}`).join(" ")}`
        .toLowerCase().includes(term));

    return matches
      .map((provider) => ({
        ...provider,
        matchInfo: scoreProviderMatch(provider, filters, instructorsByProvider),
        distanceKm: userCoords
          ? getDistanceKm(userCoords.lat, userCoords.lng, provider.location?.latitude, provider.location?.longitude)
          : null,
      }))
      .sort((a, b) => {
        if (sort === "price") return matchingPrice(a, filters) - matchingPrice(b, filters);
        if (sort === "distance" && userCoords) return a.distanceKm - b.distanceKm;
        if (sort === "best") return b.rating - a.rating;
        return b.matchInfo.percent - a.matchInfo.percent || b.rating - a.rating;
      });
  }, [providers, filters.level, filters.type, filters.budget, filters.location, filters.day, filters.where, filters.gender, instructorsByProvider, sort, query, userCoords]);

  const updateParam = (key, value) => {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (FILTER_FIELDS.includes(key)) next.set(key, value);
      else if (value) next.set(key, value);
      else next.delete(key);
      if (key !== "count") next.delete("count");
      return next;
    }, { replace: true });
  };

  const handleSortChange = (key, value) => {
    if (value === "distance" && !userCoords && "geolocation" in navigator) {
      setLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setLocating(false);
          updateParam(key, value);
        },
        () => {
          setLocating(false);
          alert("Please allow location access to sort by closest distance.");
        }
      );
      return;
    }
    updateParam(key, value);
  };

  const changeFilter = (event) => updateParam(event.target.name, event.target.value);

  const clearAll = () => setParams(() => {
    const next = new URLSearchParams();
    FILTER_FIELDS.forEach((field) => next.set(field, ""));
    return next;
  }, { replace: true });

  const summary = [
    filters.level,
    filters.type,
    filters.gender === "female" ? "Female coach" : filters.gender === "male" ? "Male coach" : "",
    filters.day,
    filters.where === "home" ? "Home visit" : filters.where === "facility" ? "Facility" : "",
    filters.budget ? `up to AED ${filters.budget}` : "",
  ].filter(Boolean).join(" · ");
  const hasFilters = query.trim() || FILTER_FIELDS.some((field) => params.has(field) && params.get(field));
  const topRating = results.length ? Math.max(...results.map((provider) => provider.rating)) : null;

  return <>
    <section className="wrap">
      <div className="dark-head">
        <div className="caustic" aria-hidden="true" />
        <img className="corner" src={PHOTOS.aerial.src} alt="" />
        <div className="in">
          <h1 className="d title-xl rise"><span className="chl">{providers.length}</span> places<br />to swim.</h1>
          <p className="m sub">Across the UAE · ranked by {sort === "match" ? "best match %" : sort === "price" ? "price" : sort === "distance" ? "closest distance" : "rating"}</p>

          {(isAdmin || isProvider) && (
            <div style={{ marginTop: "18px", display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
              <Link to={isAdmin ? "/admin" : "/provider-dashboard"} className="btn">
                {isAdmin ? "Open Full Moderation Console" : "Manage Your Academy"} <Icon name="arrow" size={18} stroke={2.4} />
              </Link>
            </div>
          )}

          <div className="filter-lane" role="search" aria-label="Search filters">
            <div className="fl-row">
              <label className="fl-box grow">
                <Icon name="pin" size={22} stroke={2.2} />
                <select name="location" value={filters.location} onChange={changeFilter} aria-label="Emirate">
                  <option value="">All Emirates</option>
                  {EMIRATES.map((emirate) => (
                    <option key={emirate} value={emirate}>{emirate}</option>
                  ))}
                </select>
                <span className="m hide-sm" aria-hidden="true">Emirate</span>
              </label>
              <label className="fl-box fix">
                <Icon name="calendar" size={20} />
                <select name="day" value={filters.day} onChange={changeFilter} aria-label="Preferred day">
                  <option value="">Any day</option>
                  {DAYS.map((day) => <option key={day}>{day}</option>)}
                </select>
              </label>
              <label className="fl-box fix">
                <span className="m">Up to</span>
                <select name="budget" value={filters.budget} onChange={changeFilter} aria-label="Budget range">
                  <option value="">Any budget</option><option value="150">AED 150</option><option value="200">AED 200</option><option value="250">AED 250</option>
                </select>
              </label>
            </div>
            <div className="fl-segs">
              <span className="m">Level</span>
              <Segmented label="Swimming level" name="level" value={filters.level} onChange={updateParam}
                options={[["", "Any"], ["Beginner", "Beginner"], ["Intermediate", "Intermediate"], ["Advanced", "Advanced"]]} />
              <span className="m">Type</span>
              <Segmented label="Lesson type" name="type" value={filters.type} onChange={updateParam} tone="seg-coral"
                options={[["", "Any"], ["Private", "Private"], ["Group", "Group"]]} />
              <span className="m">Where</span>
              <Segmented label="Home visit or facility" name="where" value={filters.where} onChange={updateParam}
                options={[["", "Either"], ["home", "Home visit"], ["facility", "Facility"]]} />
              <span className="m">Gender</span>
              <Segmented label="Coach gender" name="gender" value={filters.gender} onChange={updateParam}
                options={[["", "Any"], ["female", "Female"], ["male", "Male"]]} />
              <button type="button" className="clear-btn" onClick={clearAll}>Clear all</button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section className="wrap results" aria-live="polite">
      <div className="results-bar">
        <p><b>{results.length} {results.length === 1 ? "match" : "matches"}</b>{summary ? ` for ${summary}` : ""}{filters.location ? ` in ${filters.location}` : ""}</p>
        <div className="results-tools">
          <label className="mini-search">
            <Icon name="search" size={18} />
            <input id="provider-search" type="search" value={query} onChange={(event) => updateParam("q", event.target.value)} placeholder="Search area, lessons or schools" aria-label="Search providers or lessons" />
          </label>
          <Segmented
            label="Sort"
            name="sort"
            value={sort}
            tone="seg-sun"
            onChange={handleSortChange}
            options={[
              ["match", "Best match"],
              ["best", "★ Rating"],
              ["price", "Lowest price"],
              ["distance", locating ? "Locating…" : "Closest"],
            ]}
          />
        </div>
      </div>
      <div className="rope ink" aria-hidden="true" />
      {results.length === 0 && <p className="empty-note">{hasFilters ? "No providers match your search. Try another Emirate, lesson, or filter." : "No providers are available right now."}</p>}
      {results.slice(0, visible).map((provider, index) => {
        const provStatus = statuses[String(provider.id)] || "approved";
        return (
          <div key={provider.id}>
            {isAdmin && (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "14px", gap: "10px", flexWrap: "wrap" }}>
                <span
                  className="chip chip-sm"
                  style={{
                    background: provStatus === "suspended" ? "var(--coral)" : "var(--chlorine)",
                    color: "#04263A",
                    textTransform: "uppercase",
                  }}
                >
                  Status: {provStatus}
                </span>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    type="button"
                    className="chip chip-sm"
                    style={{ border: 0, cursor: "pointer" }}
                    disabled={provStatus === "approved"}
                    onClick={() => setProviderStatus(provider.id, "approved")}
                  >
                    ✓ Approve
                  </button>
                  <button
                    type="button"
                    className="chip chip-sm chip-dark"
                    style={{ border: 0, cursor: "pointer" }}
                    disabled={provStatus === "suspended"}
                    onClick={() => setProviderStatus(provider.id, "suspended")}
                  >
                    Suspend
                  </button>
                </div>
              </div>
            )}
            <ProviderCard
              provider={provider}
              price={matchingPrice(provider, filters)}
              index={index}
              topRated={index === 0 && provider.rating === topRating}
              gender={filters.gender}
              matchInfo={provider.matchInfo}
            />
            <div className="rope ink" aria-hidden="true" />
          </div>
        );
      })}
      {visible < results.length && (
        <div className="more">
          <button className="btn" type="button" onClick={() => updateParam("count", String(visible + PAGE))}>
            Show {Math.min(PAGE, results.length - visible)} more <Icon name="down" size={20} stroke={2.4} />
          </button>
        </div>
      )}
    </section>
  </>;
}