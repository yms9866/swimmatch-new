import { useEffect, useState } from "react";
import { Link, useLoaderData, useSearchParams } from "react-router";
import BookingForm from "../components/BookingForm.jsx";
import Icon from "../components/Icon.jsx";
import { SaveButton } from "../components/ProviderCard.jsx";
import { resolveCoachGender } from "../services/providers.js";
import { useAuth } from "../context/AuthContext.jsx";
import { initials, stars } from "../utils.js";
import { PHOTOS, providerGallery } from "../lib/media.js";

const COACH_PHOTOS = [
  PHOTOS.teach,
  PHOTOS.peace,
  PHOTOS.orangeCap,
  PHOTOS.goggles,
  PHOTOS.heroFly,
  PHOTOS.trio,
  PHOTOS.girlSwim,
];

function coachPhoto(instructor, index) {
  const n = Number(instructor.id);
  const pick = Number.isFinite(n) ? n : index;
  return COACH_PHOTOS[Math.abs(pick) % COACH_PHOTOS.length];
}

function normalizeSlotTimes(slot) {
  const raw = slot?.slots || slot?.times || slot?.hours || [];
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => (typeof item === "string" ? item : item?.time || item?.label || ""))
    .filter(Boolean);
}

function BookingRequestModal({ open, onClose, provider, prefill }) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="req-modal-title"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 999,
        background: "rgba(4, 38, 58, 0.68)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        padding: "32px 16px",
        overflowY: "auto",
      }}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        style={{
          width: "min(660px, 100%)",
          margin: "auto 0",
          borderRadius: "32px",
          overflow: "hidden",
          background: "#FFFFFF",
          color: "var(--deep)",
          border: "2px solid rgba(4, 38, 58, 0.14)",
          boxShadow: "0 28px 70px rgba(4, 38, 58, 0.35)",
        }}
      >
        <div
          style={{
            background: "#04263A",
            color: "#FFFFFF",
            padding: "22px 28px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div>
            <p
              className="m"
              style={{
                fontSize: "11px",
                color: "var(--chlorine)",
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              Request a lesson
            </p>
            <h2
              className="d"
              id="req-modal-title"
              style={{
                marginTop: "4px",
                fontSize: "clamp(22px, 3vw, 28px)",
                lineHeight: 1.1,
              }}
            >
              {provider.name}
            </h2>
          </div>

          <button
            type="button"
            aria-label="Close booking form"
            onClick={onClose}
            style={{
              flex: "none",
              width: "40px",
              height: "40px",
              borderRadius: "50%",
              border: "1.5px solid rgba(255, 255, 255, 0.28)",
              background: "rgba(255, 255, 255, 0.1)",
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

        <div
          className="form-panel"
          style={{
            margin: 0,
            borderRadius: 0,
            border: "none",
            boxShadow: "none",
            padding: "24px 28px 28px",
          }}
        >
          <BookingForm
            key={JSON.stringify(prefill)}
            providers={[provider]}
            prefill={prefill}
          />
        </div>
      </div>
    </div>
  );
}

export default function ProviderDetails() {
  const rawProvider = useLoaderData();
  const { user, platform } = useAuth();
  const [params] = useSearchParams();
  const genderFilter = (params.get("gender") || "").toLowerCase();

  const pid = String(rawProvider.id);
  const override = platform?.providerProfiles?.[pid] || {};
  const provider = {
    ...rawProvider,
    name: override.name || rawProvider.name,
    city: override.city || rawProvider.city,
    area: override.area || rawProvider.area,
    description: override.description || rawProvider.description,
    home_visit: override.home_visit ?? rawProvider.home_visit,
    services: [...(rawProvider.services || []), ...(platform?.customServices?.[pid] || [])],
  };

  const [tab, setTab] = useState("services");
  const [selectedServiceId, setSelectedServiceId] = useState(provider.services?.[0]?.id ?? null);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [modalPrefill, setModalPrefill] = useState(null);

  const isCustomer = !user || user.role === "customer";
  const isOwnAcademy = user?.role === "provider" && String(user.providerId) === pid;
  const isAdmin = user?.role === "admin";
  const status = platform?.providerStatuses?.[pid] || "approved";

  // Show suspended state to customers if an admin suspended this academy
  if (status === "suspended" && isCustomer) {
    return (
      <section className="wrap" style={{ paddingTop: "36px", paddingBottom: "96px" }}>
        <Link to="/bookings" className="back-link">
          <Icon name="back" size={16} stroke={2.4} /> Back to bookings
        </Link>

        <div
          style={{
            marginTop: "24px",
            background: "var(--white)",
            borderRadius: "32px",
            padding: "44px 36px",
            boxShadow: "var(--ring)",
            maxWidth: "680px",
          }}
        >
          <span
            className="chip chip-sm"
            style={{
              background: "var(--coral)",
              color: "#04263A",
              fontWeight: 800,
              textTransform: "uppercase",
              marginBottom: "16px",
            }}
          >
            ⚠ Academy Suspended
          </span>
          <h1 className="d" style={{ fontSize: "clamp(32px, 4vw, 44px)", lineHeight: 1.08 }}>
            {provider.name} is currently suspended.
          </h1>
          <p className="prov-desc" style={{ marginTop: "14px" }}>
            This swimming academy has been suspended by SwimMatch moderation and is temporarily unavailable for viewing details or booking new sessions.
          </p>
          <div style={{ marginTop: "28px", display: "flex", gap: "12px", flexWrap: "wrap" }}>
            <Link to="/search" className="btn">
              Browse active academies <Icon name="arrow" size={20} stroke={2.4} />
            </Link>
            <Link to="/bookings" className="btn btn-dark">
              Back to your bookings
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const gallery = providerGallery(provider);
  const area = [provider.area, provider.city].filter(Boolean).join(" · ");
  const hasGenderBadge = genderFilter === "female" || genderFilter === "male";
  const selectedService = provider.services.find((s) => s.id === selectedServiceId) || provider.services[0];

  const weeklySchedule =
    Array.isArray(provider.availability) && provider.availability.length > 0
      ? provider.availability
      : [
          { day: "Saturday", slots: ["08:00", "10:00", "16:00"] },
          { day: "Sunday", slots: ["09:00", "11:00", "17:00"] },
          { day: "Monday", slots: ["07:00", "16:00", "18:00"] },
          { day: "Wednesday", slots: ["07:00", "16:00", "18:00"] },
          { day: "Friday", slots: ["09:00", "15:00"] },
        ];

  const addressLabel =
    provider.location?.address || `${provider.area}, ${provider.city}, United Arab Emirates`;
  const mapQuery = encodeURIComponent(
    provider.location?.lat && provider.location?.lng
      ? `${provider.location.lat},${provider.location.lng}`
      : `${provider.name}, ${addressLabel}`
  );

  const openBookingModal = (extra = {}) => {
    setModalPrefill({
      provider_id: String(provider.id),
      service_id: selectedService ? String(selectedService.id) : null,
      ...extra,
    });
    setBookingModalOpen(true);
  };

  return <>
    <section className="wrap">
      <Link to="/search" className="back-link"><Icon name="back" size={16} stroke={2.4} /> Back to directory</Link>
      <div className="collage">
        {gallery.map((photo, idx) => (
          <div key={photo.src + idx}>
            <img src={photo.src} alt={photo.alt} style={{ objectPosition: photo.pos }} />
            {idx === 0 && <span className="m">{area}</span>}
          </div>
        ))}
      </div>
    </section>

    <section className="wrap prov">
      <div className="prov-main">
        <p className="m">{area}</p>
        <h1 className="d prov-title">{provider.name}</h1>

        <div className="prov-chips">
          <span className="chip chip-sun" style={{ color: "#04263A" }}>
            <span aria-hidden="true">{stars(provider.rating)}</span> {provider.rating} ({provider.reviews_count})
          </span>
          {provider.home_visit && <span className="chip chip-dark">Home visits</span>}
          {isAdmin && (
            <span className={status === "suspended" ? "chip chip-coral" : "chip chip-sun"}>
              {status}
            </span>
          )}
          {provider.location?.address && <span className="chip raw">{provider.location.address}</span>}
        </div>

        {provider.description && <p className="prov-desc">{provider.description}</p>}
        {override.qualifications && <p className="m" style={{ marginTop: "14px" }}>{override.qualifications}</p>}

        <div className="ptabs" role="tablist" aria-label="Academy details">
          {[
            ["services", `Services (${provider.services.length})`],
            ["hours", "Weekly hours"],
            ["location", "Location"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              className="ptab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
            >
              {label}
              <span className="rope" aria-hidden="true" />
            </button>
          ))}
        </div>

        <div className="tabpanel">
          {tab === "services" && (
            provider.services.length ? (
              provider.services.map((service) => {
                const active = selectedService?.id === service.id;
                return (
                  <label className={`svc${active ? " on" : ""}`} key={service.id}>
                    {isCustomer && (
                      <input
                        type="radio"
                        name="service"
                        checked={active}
                        onChange={() => setSelectedServiceId(service.id)}
                      />
                    )}
                    <span className="nm">
                      <b>{service.name}</b>
                      <span className="m">{service.level} · {service.type} · {service.duration_minutes} min</span>
                    </span>
                    <span className="leader" aria-hidden="true" />
                    <span className="pr">
                      <span className="m">AED</span>
                      <span className="d">{service.price}</span>
                    </span>
                  </label>
                );
              })
            ) : <p className="empty-tab">No services listed yet.</p>
          )}

          {tab === "hours" && (
            weeklySchedule.map((slot, idx) => {
              const times = normalizeSlotTimes(slot);
              return (
                <div key={slot.day || idx}>
                  {idx > 0 && <div className="rope ink" aria-hidden="true" />}
                  <div
                    className="trow"
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "12px",
                      padding: "14px 0",
                    }}
                  >
                    <b>{slot.day}</b>
                    <div
                      className="slots"
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "8px",
                      }}
                    >
                      {times.length > 0 ? (
                        times.map((time) =>
                          isCustomer ? (
                            <button
                              key={time}
                              type="button"
                              onClick={() => openBookingModal({ time })}
                              className="m"
                              style={{
                                cursor: "pointer",
                                padding: "7px 14px",
                                borderRadius: "999px",
                                border: "1.5px solid rgba(4, 38, 58, 0.16)",
                                background: "var(--white)",
                                color: "var(--deep)",
                                fontSize: "12px",
                                fontWeight: 700,
                              }}
                            >
                              {time}
                            </button>
                          ) : (
                            <span
                              key={time}
                              className="m"
                              style={{
                                padding: "7px 14px",
                                borderRadius: "999px",
                                background: "var(--white)",
                                color: "var(--deep)",
                                fontSize: "12px",
                                fontWeight: 700,
                              }}
                            >
                              {time}
                            </span>
                          )
                        )
                      ) : (
                        <span className="m" style={{ color: "var(--slate)", fontSize: "12px" }}>
                          By appointment
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {tab === "location" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <p className="prov-desc">{addressLabel}</p>
              {provider.home_visit && (
                <p className="m" style={{ color: "var(--teal)", fontWeight: 700 }}>
                  ✓ Coaches also travel to private residential pools
                </p>
              )}
              <div
                style={{
                  borderRadius: "24px",
                  overflow: "hidden",
                  border: "2px solid rgba(4, 38, 58, 0.12)",
                  background: "var(--white)",
                  height: "280px",
                }}
              >
                <iframe
                  title={`Map showing ${provider.name}`}
                  src={`https://maps.google.com/maps?q=${mapQuery}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
                  width="100%"
                  height="100%"
                  style={{ border: 0, display: "block" }}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
              <div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
                  target="_blank"
                  rel="noreferrer"
                  className="link-line"
                >
                  Open in Google Maps <Icon name="diag" size={16} stroke={2.4} />
                </a>
              </div>
            </div>
          )}
        </div>

        {provider.instructors?.length > 0 && <>
          <h2 className="d deck-title">Instructors.</h2>
          <div className="deck">
            {provider.instructors.map((instructor, index) => {
              const coachGender = resolveCoachGender(instructor);
              const matchesRequestedGender = hasGenderBadge && coachGender === genderFilter;
              const tone = index === 0 ? "deck-photo" : index % 2 === 1 ? "deck-teal" : "deck-white";
              const cPhoto = coachPhoto(instructor, index);
              return (
                <article className={tone} key={instructor.id}>
                  {index === 0 ? (
                    <img
                      src={cPhoto.src}
                      alt={cPhoto.alt}
                      style={{ objectPosition: cPhoto.pos }}
                    />
                  ) : (
                    <div className="av mask-soft"><span className="d">{initials(instructor.name)}</span></div>
                  )}
                  <div>
                    <div className="d yrs">{instructor.experience_years || 5}<small>yrs</small></div>
                    <h3>{instructor.name}</h3>
                    <p className="m">
                      {matchesRequestedGender ? `${coachGender} instructor` : coachGender}
                      {instructor.specialties?.length ? ` · ${instructor.specialties.slice(0, 2).join(", ")}` : ""}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </>}
      </div>

      <aside className="book">
        <div className="rope" aria-hidden="true" />
        <p className="m k">{isCustomer ? "Selected lesson" : "Academy summary"}</p>
        {selectedService && (
          <div className="sel">
            <div>
              <p>{selectedService.name}</p>
              <span className="m">{selectedService.level} · {selectedService.duration_minutes} min</span>
            </div>
            <div className="pr">
              <span className="m">AED</span>
              <span className="d">{selectedService.price}</span>
            </div>
          </div>
        )}

        {isCustomer && (
          <>
            <button
              type="button"
              className="btn"
              onClick={() => openBookingModal()}
            >
              Request booking <Icon name="arrow" size={20} stroke={2.4} />
            </button>
            <SaveButton provider={provider} className="btn btn-ghost btn-wide" />
          </>
        )}

        {isOwnAcademy && (
          <Link className="btn" to="/provider-dashboard">
            Manage Slots &amp; Services <Icon name="arrow" size={20} stroke={2.4} />
          </Link>
        )}

        {isAdmin && (
          <Link className="btn" to="/admin">
            Moderate Listing <Icon name="arrow" size={20} stroke={2.4} />
          </Link>
        )}

        <div className="contact">
          {provider.phone && <a href={`tel:${provider.phone}`}><Icon name="phone" size={18} /> {provider.phone}</a>}
          {provider.email && <a href={`mailto:${provider.email}`}><Icon name="mail" size={18} /> {provider.email}</a>}
          <span><Icon name="pin" size={18} /> {area}</span>
        </div>
      </aside>
    </section>

    <BookingRequestModal
      open={bookingModalOpen}
      onClose={() => setBookingModalOpen(false)}
      provider={provider}
      prefill={modalPrefill}
    />
  </>;
}