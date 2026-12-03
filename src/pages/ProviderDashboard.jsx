import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import Icon from "../components/Icon.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useBookings } from "../context/BookingContext.jsx";
import { getAllInstructors, getBookings, getProviders } from "../services/providers.js";
import { PHOTOS } from "../lib/media.js";

const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const EMIRATES = [
  "Dubai",
  "Abu Dhabi",
  "Sharjah",
  "Ajman",
  "Umm Al Quwain",
  "Ras Al Khaimah",
  "Fujairah",
];

const DEFAULT_PROVIDERS = [
  {
    id: 1,
    name: "Gulf Wave Aquatics",
    city: "Abu Dhabi",
    area: "Al Reem Island",
    services: [
      { id: 101, provider_id: 1, name: "Beginner Confidence 1-on-1", level: "beginner", type: "private", duration_minutes: 60, price: 180 },
      { id: 102, provider_id: 1, name: "Adult Stroke Refinement", level: "intermediate", type: "group", duration_minutes: 60, price: 120 },
    ],
  },
  {
    id: 2,
    name: "Zenith Swim School",
    city: "Dubai",
    area: "Jumeirah",
    services: [
      { id: 201, provider_id: 2, name: "Kids Water Safety", level: "beginner", type: "group", duration_minutes: 45, price: 110 },
    ],
  },
];

const DEFAULT_BOOKINGS = [
  {
    id: "bk-101",
    provider_id: 1,
    provider_name: "Gulf Wave Aquatics",
    service_name: "Beginner Confidence 1-on-1",
    instructor_name: "Sarah Al-Rashid",
    swimmer_name: "Leen",
    date: "2026-12-05",
    time: "09:00",
    place: "Al Reem Island Pool",
    status: "pending",
    price: 180,
  },
  {
    id: "bk-102",
    provider_id: 2,
    provider_name: "Zenith Swim School",
    service_name: "Kids Water Safety",
    instructor_name: "Omar Haddad",
    swimmer_name: "Zayd Al-Hashimi",
    date: "2026-12-06",
    time: "11:00",
    place: "Jumeirah Center",
    status: "pending",
    price: 110,
  },
];

const INITIAL_SLOTS = [
  { id: "default-1", date: "2026-12-05", time: "09:00", capacity: 1 },
  { id: "default-2", date: "2026-12-05", time: "11:00", capacity: 4 },
  { id: "default-3", date: "2026-12-06", time: "15:00", capacity: 2 },
];

function createDefaultSchedule() {
  return DAYS_OF_WEEK.map((day) => ({
    day,
    open: day !== "Sunday",
    start: "08:00",
    end: "20:00",
  }));
}

function AcademyOnboardingSetup({ academy, initialCity, initialArea, onComplete }) {
  const [city, setCity] = useState(initialCity || "Dubai");
  const [area, setArea] = useState(initialArea || "");
  const [address, setAddress] = useState("");
  const [schedule, setSchedule] = useState(createDefaultSchedule);

  const [coaches, setCoaches] = useState([]);
  const [coachName, setCoachName] = useState("");
  const [coachSpecialty, setCoachSpecialty] = useState("Beginner & Water Confidence");
  const [coachGender, setCoachGender] = useState("female");
  const [coachYears, setCoachYears] = useState("5");

  const [svcName, setSvcName] = useState("Beginner Swim Lesson");
  const [svcLevel, setSvcLevel] = useState("beginner");
  const [svcType, setSvcType] = useState("private");
  const [svcDuration, setSvcDuration] = useState("60");
  const [svcPrice, setSvcPrice] = useState("180");

  const [slotDate, setSlotDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slotTime, setSlotTime] = useState("09:00");
  const [slotCapacity, setSlotCapacity] = useState("2");
  const [error, setError] = useState("");

  const toggleDay = (index) => {
    setSchedule((prev) =>
      prev.map((item, i) => (i === index ? { ...item, open: !item.open } : item))
    );
  };

  const updateDayTime = (index, field, value) => {
    setSchedule((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const handleAddCoachToDraft = () => {
    if (!coachName.trim()) return;
    setCoaches((prev) => [
      ...prev,
      {
        id: `inst-${Date.now()}-${prev.length}`,
        provider_id: academy.id,
        name: coachName.trim(),
        specialty: coachSpecialty.trim() || "Swim Coach",
        gender: coachGender,
        experience_years: Math.max(1, Number(coachYears) || 3),
        bio: `${coachName.trim()} specializes in ${coachSpecialty.trim() || "swim coaching"} at ${academy.name}.`,
      },
    ]);
    setCoachName("");
  };

  const handleRemoveDraftCoach = (id) => {
    setCoaches((prev) => prev.filter((c) => c.id !== id));
  };

  const handleFinishSetup = (e) => {
    e.preventDefault();
    if (!area.trim() || !address.trim()) {
      setError("Please enter your area and pool street address.");
      return;
    }
    if (!schedule.some((d) => d.open)) {
      setError("Please enable at least one operating day of the week.");
      return;
    }
    if (!svcName.trim()) {
      setError("Please enter at least one lesson/service title.");
      return;
    }

    const finalCoaches = [...coaches];
    if (coachName.trim()) {
      finalCoaches.push({
        id: `inst-${Date.now()}-final`,
        provider_id: academy.id,
        name: coachName.trim(),
        specialty: coachSpecialty.trim() || "Swim Coach",
        gender: coachGender,
        experience_years: Math.max(1, Number(coachYears) || 3),
        bio: `${coachName.trim()} specializes in ${coachSpecialty.trim() || "swim coaching"} at ${academy.name}.`,
      });
    }

    const availability = schedule
      .filter((d) => d.open)
      .map((d) => ({
        day: d.day,
        slots: [`${d.start} - ${d.end}`],
        start: d.start,
        end: d.end,
      }));

    onComplete({
      location: {
        city,
        area: area.trim(),
        address: address.trim(),
      },
      availability,
      instructors: finalCoaches,
      service: {
        id: `svc-${Date.now()}`,
        provider_id: academy.id,
        name: svcName.trim(),
        level: svcLevel,
        type: svcType,
        duration_minutes: Number(svcDuration) || 60,
        price: Number(svcPrice) || 180,
        currency: "AED",
      },
      slot: {
        id: `slot-${Date.now()}`,
        date: slotDate,
        time: slotTime,
        capacity: Math.max(1, Number(slotCapacity) || 1),
      },
    });
  };

  return (
    <section className="wrap" style={{ paddingTop: "24px", paddingBottom: "96px" }}>
      <div className="dark-head" style={{ marginBottom: "32px" }}>
        <div className="caustic" aria-hidden="true" />
        {PHOTOS.aerial?.src && <img className="corner" src={PHOTOS.aerial.src} alt="" />}
        <div className="in">
          <span className="chip chip-sun" style={{ color: "#04263A", marginBottom: "14px" }}>
            ★ APPROVED · INITIAL ACADEMY SETUP
          </span>
          <h1 className="d title-xl rise">{academy.name}</h1>
          <p className="m sub">
            Complete your location, weekly timings, coaches, and first lesson slot to go live in customer search.
          </p>
        </div>
      </div>

      <form onSubmit={handleFinishSetup} style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
        {/* STEP 1: LOCATION */}
        <div style={{ background: "var(--white)", borderRadius: "28px", padding: "30px", boxShadow: "var(--ring)" }}>
          <p className="m" style={{ color: "var(--teal)", fontWeight: 700, fontSize: "11px" }}>STEP 1 OF 4</p>
          <h2 className="d" style={{ fontSize: "30px", marginTop: "6px", marginBottom: "18px" }}>
            Pool Location &amp; Address
          </h2>
          <div className="fgrid">
            <label className="field">
              <span className="field-label">Emirate / City *</span>
              <select value={city} onChange={(e) => setCity(e.target.value)}>
                {EMIRATES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span className="field-label">Area / District *</span>
              <input
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g. Jumeirah 1, Al Reem Island"
                required
              />
            </label>
            <label className="field span2">
              <span className="field-label">Full Pool Address / Facility Landmark *</span>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. Building 4, Marina Sports Complex, Street 12"
                required
              />
            </label>
          </div>
        </div>

        {/* STEP 2: WEEKLY TIMINGS */}
        <div style={{ background: "var(--white)", borderRadius: "28px", padding: "30px", boxShadow: "var(--ring)" }}>
          <p className="m" style={{ color: "var(--teal)", fontWeight: 700, fontSize: "11px" }}>STEP 2 OF 4</p>
          <h2 className="d" style={{ fontSize: "30px", marginTop: "6px", marginBottom: "18px" }}>
            Weekly Operating Timings
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {schedule.map((item, idx) => (
              <div
                key={item.day}
                style={{
                  padding: "14px 18px",
                  borderRadius: "18px",
                  background: "var(--sand)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "12px",
                }}
              >
                <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", minWidth: "150px" }}>
                  <input
                    type="checkbox"
                    checked={item.open}
                    onChange={() => toggleDay(idx)}
                  />
                  <b>{item.day}</b>
                </label>

                {item.open ? (
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <input
                      type="time"
                      value={item.start}
                      onChange={(e) => updateDayTime(idx, "start", e.target.value)}
                      style={{
                        border: 0,
                        borderRadius: "12px",
                        padding: "8px 12px",
                        background: "var(--white)",
                        fontWeight: 600,
                      }}
                    />
                    <span className="m" style={{ fontSize: "11px", color: "var(--slate)" }}>to</span>
                    <input
                      type="time"
                      value={item.end}
                      onChange={(e) => updateDayTime(idx, "end", e.target.value)}
                      style={{
                        border: 0,
                        borderRadius: "12px",
                        padding: "8px 12px",
                        background: "var(--white)",
                        fontWeight: 600,
                      }}
                    />
                  </div>
                ) : (
                  <span className="m" style={{ fontSize: "11px", color: "var(--slate)" }}>Closed</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* STEP 3: INSTRUCTORS / COACHES */}
        <div style={{ background: "var(--white)", borderRadius: "28px", padding: "30px", boxShadow: "var(--ring)" }}>
          <p className="m" style={{ color: "var(--teal)", fontWeight: 700, fontSize: "11px" }}>STEP 3 OF 4</p>
          <h2 className="d" style={{ fontSize: "30px", marginTop: "6px", marginBottom: "8px" }}>
            Academy Instructors &amp; Coaches
          </h2>
          <p style={{ color: "var(--slate)", fontSize: "15px", marginBottom: "18px" }}>
            Add the coaches swimmers can select when requesting a booking at your academy.
          </p>

          <div className="fgrid">
            <label className="field">
              <span className="field-label">Coach Full Name</span>
              <input
                value={coachName}
                onChange={(e) => setCoachName(e.target.value)}
                placeholder="e.g. Coach Tariq Al-Mansoori"
              />
            </label>
            <label className="field">
              <span className="field-label">Specialty</span>
              <input
                value={coachSpecialty}
                onChange={(e) => setCoachSpecialty(e.target.value)}
                placeholder="e.g. Kids Beginner, Stroke Technique"
              />
            </label>
            <label className="field">
              <span className="field-label">Gender</span>
              <select value={coachGender} onChange={(e) => setCoachGender(e.target.value)}>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
            </label>
            <label className="field">
              <span className="field-label">Experience (years)</span>
              <input
                type="number"
                min="1"
                max="40"
                value={coachYears}
                onChange={(e) => setCoachYears(e.target.value)}
              />
            </label>
            <div className="span2">
              <button
                type="button"
                className="btn btn-dark"
                style={{ minHeight: "46px", padding: "0 20px", fontSize: "15px" }}
                onClick={handleAddCoachToDraft}
              >
                + Add Coach to Roster
              </button>
            </div>
          </div>

          {coaches.length > 0 && (
            <div style={{ marginTop: "18px", display: "flex", flexDirection: "column", gap: "10px" }}>
              {coaches.map((c) => (
                <div
                  key={c.id}
                  style={{
                    padding: "12px 16px",
                    borderRadius: "16px",
                    background: "var(--sand)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                  }}
                >
                  <div>
                    <b>{c.name}</b>
                    <p className="m" style={{ fontSize: "11px", color: "var(--slate)" }}>
                      {c.specialty} · {c.gender} · {c.experience_years} yrs exp
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveDraftCoach(c.id)}
                    style={{
                      border: 0,
                      background: "var(--coral-soft)",
                      color: "var(--deep)",
                      borderRadius: "999px",
                      padding: "6px 12px",
                      fontSize: "12px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* STEP 4: FIRST SERVICE & INITIAL BOOKABLE SLOT */}
        <div style={{ background: "var(--white)", borderRadius: "28px", padding: "30px", boxShadow: "var(--ring)" }}>
          <p className="m" style={{ color: "var(--teal)", fontWeight: 700, fontSize: "11px" }}>STEP 4 OF 4</p>
          <h2 className="d" style={{ fontSize: "30px", marginTop: "6px", marginBottom: "18px" }}>
            First Service &amp; Initial Time Slot
          </h2>
          <div className="fgrid">
            <label className="field span2">
              <span className="field-label">Lesson / Service Title *</span>
              <input
                value={svcName}
                onChange={(e) => setSvcName(e.target.value)}
                placeholder="e.g. Beginner Swim Foundations"
                required
              />
            </label>
            <label className="field">
              <span className="field-label">Skill Level</span>
              <select value={svcLevel} onChange={(e) => setSvcLevel(e.target.value)}>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </label>
            <label className="field">
              <span className="field-label">Format</span>
              <select value={svcType} onChange={(e) => setSvcType(e.target.value)}>
                <option value="private">Private (1-on-1)</option>
                <option value="group">Group</option>
              </select>
            </label>
            <label className="field">
              <span className="field-label">Duration (minutes)</span>
              <input
                type="number"
                min="30"
                max="180"
                step="15"
                value={svcDuration}
                onChange={(e) => setSvcDuration(e.target.value)}
              />
            </label>
            <label className="field">
              <span className="field-label">Price (AED)</span>
              <input
                type="number"
                min="50"
                max="2000"
                value={svcPrice}
                onChange={(e) => setSvcPrice(e.target.value)}
              />
            </label>

            <label className="field">
              <span className="field-label">First Available Date</span>
              <input type="date" value={slotDate} onChange={(e) => setSlotDate(e.target.value)} required />
            </label>
            <label className="field">
              <span className="field-label">Time &amp; Capacity</span>
              <div style={{ display: "flex", gap: "8px" }}>
                <input
                  type="time"
                  value={slotTime}
                  onChange={(e) => setSlotTime(e.target.value)}
                  required
                />
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={slotCapacity}
                  onChange={(e) => setSlotCapacity(e.target.value)}
                  aria-label="Slot capacity"
                  style={{ maxWidth: "90px" }}
                />
              </div>
            </label>
          </div>

          {error && <p className="field-error" style={{ marginTop: "14px" }}>{error}</p>}

          <div style={{ marginTop: "24px", display: "flex", justifyContent: "flex-end" }}>
            <button type="submit" className="btn">
              Publish Academy to Customer Search <Icon name="arrow" size={20} stroke={2.4} />
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}

export default function ProviderDashboard() {
  const {
    user,
    logout,
    platform,
    completeAcademySetup,
    addProviderService,
    addProviderSlot,
    addProviderInstructor,
    decideBooking,
  } = useAuth();
  const { bookings: localBookings } = useBookings();
  const navigate = useNavigate();

  const [baseProviders, setBaseProviders] = useState(DEFAULT_PROVIDERS);
  const [apiBookings, setApiBookings] = useState(DEFAULT_BOOKINGS);
  const [instructors, setInstructors] = useState([]);

  const [selectedProviderId, setSelectedProviderId] = useState(
    String(user?.providerId || DEFAULT_PROVIDERS[0].id)
  );

  useEffect(() => {
    if (user?.providerId) {
      setSelectedProviderId(String(user.providerId));
    }
  }, [user?.providerId]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getProviders(controller.signal).catch(() => null),
      getBookings(controller.signal).catch(() => null),
      getAllInstructors(controller.signal).catch(() => null),
    ]).then(([liveProviders, liveBookings, liveInstructors]) => {
      if (Array.isArray(liveProviders) && liveProviders.length > 0) setBaseProviders(liveProviders);
      if (Array.isArray(liveBookings) && liveBookings.length > 0) setApiBookings(liveBookings);
      if (Array.isArray(liveInstructors)) setInstructors(liveInstructors);
    });
    return () => controller.abort();
  }, []);

  const providers = useMemo(
    () => [...baseProviders, ...(platform?.registeredProviders || [])],
    [baseProviders, platform?.registeredProviders]
  );

  const [svcName, setSvcName] = useState("");
  const [svcLevel, setSvcLevel] = useState("beginner");
  const [svcType, setSvcType] = useState("private");
  const [svcDuration, setSvcDuration] = useState("60");
  const [svcPrice, setSvcPrice] = useState("180");
  const [svcNotice, setSvcNotice] = useState("");

  const [slotDate, setSlotDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slotTime, setSlotTime] = useState("09:00");
  const [slotCapacity, setSlotCapacity] = useState("1");
  const [slotNotice, setSlotNotice] = useState("");
  const [conflictAlert, setConflictAlert] = useState("");

  const [newCoachName, setNewCoachName] = useState("");
  const [newCoachSpecialty, setNewCoachSpecialty] = useState("Stroke Technique");
  const [newCoachGender, setNewCoachGender] = useState("female");
  const [newCoachYears, setNewCoachYears] = useState("4");
  const [coachNotice, setCoachNotice] = useState("");

  const provider =
    providers.find((p) => String(p.id) === String(selectedProviderId)) ||
    providers.find((p) => String(p.id) === String(user?.providerId)) ||
    providers[0];

  const pid = String(provider.id);
  const override = platform?.providerProfiles?.[pid] || {};
  const academyName = override.name || provider.name;
  const academyArea = override.area || provider.area;
  const academyCity = override.city || provider.city;

  const status = platform?.providerStatuses?.[pid] || "approved";
  const ownAccountStatus = user?.providerId
    ? platform?.providerStatuses?.[String(user.providerId)] || "approved"
    : status;

  // Block suspended provider accounts from using the dashboard
  if (user?.role === "provider" && ownAccountStatus === "suspended") {
    return (
      <section className="wrap" style={{ paddingTop: "36px", paddingBottom: "96px" }}>
        <div
          style={{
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
            ⚠ Academy Account Suspended
          </span>
          <h1 className="d" style={{ fontSize: "clamp(32px, 4vw, 44px)", lineHeight: 1.08 }}>
            Dashboard access is disabled for {user.name}.
          </h1>
          <p className="prov-desc" style={{ marginTop: "14px" }}>
            Your academy listing has been suspended by SwimMatch platform moderation. You cannot manage slots, services, or booking requests while suspended.
          </p>
          <div style={{ marginTop: "28px", display: "flex", gap: "12px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-dark"
              onClick={() => {
                logout();
                navigate("/login", { replace: true });
              }}
            >
              Return to Sign In
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Show initial setup wizard for newly registered academies until completed
  const isRegisteredCustom =
    String(pid).startsWith("reg-") || provider.setupComplete === false;
  const setupDone = Boolean(override.setupComplete || provider.setupComplete);

  if (isRegisteredCustom && !setupDone) {
    return (
      <AcademyOnboardingSetup
        academy={{ ...provider, name: academyName }}
        initialCity={academyCity}
        initialArea={academyArea}
        onComplete={(setupData) => completeAcademySetup(pid, setupData)}
      />
    );
  }

  const providerServices = [...(provider.services || []), ...(platform?.customServices?.[pid] || [])];
  const customSlots = platform?.customSlots?.[pid] || [];
  const providerSlots = [...(String(pid).startsWith("reg-") ? [] : INITIAL_SLOTS), ...customSlots];
  const providerCoaches = [
    ...instructors.filter((inst) => String(inst.provider_id) === pid),
    ...(platform?.customInstructors?.[pid] || []),
  ];
  const weeklyAvailability = override.availability || provider.availability || [];

  const incomingBookings = [...localBookings, ...apiBookings]
    .filter((b) => String(b.provider_id) === pid)
    .map((b) => ({
      ...b,
      status: platform?.bookingDecisions?.[String(b.id)] || b.status || "pending",
    }));

  const handleAddService = (e) => {
    e.preventDefault();
    if (!svcName.trim()) return;
    addProviderService(pid, {
      id: `svc-${Date.now()}`,
      provider_id: provider.id,
      name: svcName.trim(),
      level: svcLevel,
      type: svcType,
      duration_minutes: Number(svcDuration) || 60,
      price: Number(svcPrice) || 150,
      currency: "AED",
    });
    setSvcName("");
    setSvcNotice("Service added to your academy listing.");
    setTimeout(() => setSvcNotice(""), 3500);
  };

  const handleAddSlot = (e) => {
    e.preventDefault();
    if (!slotDate || !slotTime) return;
    const duplicate = providerSlots.some((s) => s.date === slotDate && s.time === slotTime);
    if (duplicate) {
      setSlotNotice("A slot already exists at that date and time.");
      return;
    }
    addProviderSlot(pid, {
      id: `slot-${Date.now()}`,
      date: slotDate,
      time: slotTime,
      capacity: Math.max(1, Number(slotCapacity) || 1),
    });
    setSlotNotice("Dated time slot and capacity published.");
    setTimeout(() => setSlotNotice(""), 3500);
  };

  const handleAddCoach = (e) => {
    e.preventDefault();
    if (!newCoachName.trim()) return;
    addProviderInstructor(pid, {
      id: `inst-${Date.now()}`,
      provider_id: provider.id,
      name: newCoachName.trim(),
      specialty: newCoachSpecialty.trim() || "Swim Coach",
      gender: newCoachGender,
      experience_years: Math.max(1, Number(newCoachYears) || 3),
    });
    setNewCoachName("");
    setCoachNotice("Coach added to your academy roster.");
    setTimeout(() => setCoachNotice(""), 3500);
  };

  const handleAcceptBooking = (booking) => {
    setConflictAlert("");
    const confirmedSameSlot = incomingBookings.filter(
      (b) =>
        String(b.id) !== String(booking.id) &&
        ["confirmed", "accepted"].includes(String(b.status).toLowerCase()) &&
        b.date === booking.date &&
        b.time === booking.time
    );

    const matchingSlot = providerSlots.find((s) => s.date === booking.date && s.time === booking.time);
    const maxCap = matchingSlot ? matchingSlot.capacity : 1;

    if (confirmedSameSlot.length >= maxCap) {
      setConflictAlert(
        `Conflict detected: ${booking.date} at ${booking.time} is already at full capacity (${confirmedSameSlot.length}/${maxCap} booked). Reject or increase slot capacity first.`
      );
      return;
    }

    decideBooking(booking.id, "accepted");
  };

  return (
    <section className="wrap" style={{ paddingTop: "24px", paddingBottom: "96px" }}>
      <div className="dark-head" style={{ marginBottom: "32px" }}>
        <div className="caustic" aria-hidden="true" />
        {PHOTOS.aerial?.src && <img className="corner" src={PHOTOS.aerial.src} alt="" />}
        <div className="in">
          <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap", marginBottom: "12px" }}>
            <span className="chip chip-sun" style={{ color: "#04263A" }}>PROVIDER PORTAL</span>
            <span
              className="chip"
              style={{
                background: status === "suspended" ? "var(--coral)" : "var(--chlorine)",
                color: "#04263A",
                textTransform: "uppercase",
              }}
            >
              Listing: {status}
            </span>
          </div>
          <h1 className="d title-xl rise">{academyName}</h1>
          <p className="m sub">
            {[academyArea, academyCity].filter(Boolean).join(" · ")} · {providerServices.length} services · {providerCoaches.length} coaches
          </p>

          <div style={{ marginTop: "22px", display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" }}>
            <label className="fl-box" style={{ minHeight: "52px", maxWidth: "360px" }}>
              <span className="m">Active Academy</span>
              <select
                value={pid}
                onChange={(e) => {
                  setSelectedProviderId(e.target.value);
                  setConflictAlert("");
                }}
                aria-label="Switch academy"
              >
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {platform?.providerProfiles?.[String(p.id)]?.name || p.name}
                  </option>
                ))}
              </select>
            </label>
            <Link to="/profile" className="btn">
              Edit Academy Profile <Icon name="diag" size={18} stroke={2.4} />
            </Link>
          </div>
        </div>
      </div>

      {weeklyAvailability.length > 0 && (
        <div
          style={{
            marginBottom: "32px",
            background: "var(--white)",
            borderRadius: "24px",
            padding: "22px 26px",
            boxShadow: "var(--ring)",
          }}
        >
          <p className="m" style={{ color: "var(--teal)", fontWeight: 700, fontSize: "11px", marginBottom: "10px" }}>
            WEEKLY OPERATING HOURS
          </p>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            {weeklyAvailability.map((a) => (
              <span key={a.day} className="chip chip-sm">
                <b>{a.day}:</b> {Array.isArray(a.slots) ? a.slots.join(", ") : `${a.start} - ${a.end}`}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 1: INCOMING BOOKING REQUESTS & CONFLICT CHECKS */}
      <div style={{ marginBottom: "44px" }}>
        <div className="sec-head" style={{ marginBottom: "20px" }}>
          <div>
            <p className="m kicker">Conflict-checked queue</p>
            <h2 className="d" style={{ fontSize: "clamp(34px, 4vw, 48px)" }}>Incoming Booking Requests.</h2>
          </div>
          <span className="m">{incomingBookings.length} total requests</span>
        </div>

        {conflictAlert && (
          <div
            role="alert"
            style={{
              marginBottom: "18px",
              padding: "16px 20px",
              borderRadius: "20px",
              background: "var(--coral)",
              color: "#04263A",
              fontWeight: 700,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
            }}
          >
            <span>⚠ {conflictAlert}</span>
            <button
              type="button"
              onClick={() => setConflictAlert("")}
              style={{ border: 0, background: "rgba(4,38,58,0.12)", borderRadius: "999px", padding: "6px 12px", fontWeight: 700 }}
            >
              Dismiss
            </button>
          </div>
        )}

        {incomingBookings.length === 0 ? (
          <p className="empty-note" style={{ paddingLeft: 0 }}>No booking requests for this academy yet.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {incomingBookings.map((b) => {
              const st = String(b.status).toLowerCase();
              const isAccepted = st === "accepted" || st === "confirmed";
              const isRejected = st === "rejected";
              return (
                <article
                  key={b.id}
                  style={{
                    background: "var(--white)",
                    borderRadius: "24px",
                    padding: "22px 26px",
                    boxShadow: "var(--ring)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "16px",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                      <h3 className="d" style={{ fontSize: "24px" }}>{b.service_name}</h3>
                      <span
                        className="chip chip-sm"
                        style={{
                          background: isAccepted ? "var(--chlorine)" : isRejected ? "var(--coral-soft)" : "var(--sun)",
                          color: "#04263A",
                          textTransform: "uppercase",
                        }}
                      >
                        {isAccepted ? "✓ Accepted" : isRejected ? "✕ Rejected" : "◔ Pending"}
                      </span>
                    </div>
                    <p className="m" style={{ marginTop: "6px", color: "var(--slate)", fontSize: "12px" }}>
                      {b.date} · {b.time} · {b.place}
                      {b.instructor_name ? ` · Coach ${b.instructor_name}` : ""}
                      {b.swimmer_name ? ` · Swimmer: ${b.swimmer_name}` : ""}
                    </p>
                  </div>

                  <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                    <button
                      type="button"
                      className="btn"
                      style={{ minHeight: "44px", padding: "0 20px", fontSize: "15px" }}
                      disabled={isAccepted}
                      onClick={() => handleAcceptBooking(b)}
                    >
                      {isAccepted ? "Accepted" : "Accept"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-dark"
                      style={{ minHeight: "44px", padding: "0 20px", fontSize: "15px", opacity: isRejected ? 0.55 : 1 }}
                      disabled={isRejected}
                      onClick={() => {
                        setConflictAlert("");
                        decideBooking(b.id, "rejected");
                      }}
                    >
                      {isRejected ? "Rejected" : "Reject"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* SECTION 2: SLOT & CAPACITY CONTROL + LISTING MANAGEMENT + COACHES */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: "24px",
        }}
      >
        <div style={{ background: "var(--white)", borderRadius: "28px", padding: "28px", boxShadow: "var(--ring)" }}>
          <p className="m" style={{ color: "var(--teal)", fontWeight: 700, fontSize: "11px" }}>SCHEDULING</p>
          <h2 className="d" style={{ fontSize: "30px", marginTop: "6px", marginBottom: "18px" }}>
            Slot &amp; Capacity Control
          </h2>

          <form onSubmit={handleAddSlot} className="fgrid" style={{ marginBottom: "22px" }}>
            <label className="field">
              <span className="field-label">Date</span>
              <input type="date" value={slotDate} onChange={(e) => setSlotDate(e.target.value)} required />
            </label>
            <label className="field">
              <span className="field-label">Time</span>
              <input type="time" value={slotTime} onChange={(e) => setSlotTime(e.target.value)} required />
            </label>
            <label className="field span2">
              <span className="field-label">Max Swimmer Capacity</span>
              <input
                type="number"
                min="1"
                max="20"
                value={slotCapacity}
                onChange={(e) => setSlotCapacity(e.target.value)}
              />
            </label>
            <div className="span2">
              <button type="submit" className="btn btn-dark" style={{ width: "100%" }}>
                + Publish Time Slot
              </button>
              {slotNotice && <p className="success-message" style={{ marginTop: "10px" }}>{slotNotice}</p>}
            </div>
          </form>

          <div className="rope ink" aria-hidden="true" />
          <div style={{ marginTop: "16px", display: "flex", flexDirection: "column", gap: "10px" }}>
            {providerSlots.map((slot) => {
              const bookedCount = incomingBookings.filter(
                (b) =>
                  ["confirmed", "accepted"].includes(String(b.status).toLowerCase()) &&
                  b.date === slot.date &&
                  b.time === slot.time
              ).length;
              return (
                <div
                  key={slot.id}
                  style={{
                    padding: "12px 16px",
                    borderRadius: "16px",
                    background: "var(--sand)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <b>{slot.date} · {slot.time}</b>
                  <span className="m" style={{ fontSize: "12px", fontWeight: 700 }}>
                    {bookedCount}/{slot.capacity} spots filled
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ background: "var(--white)", borderRadius: "28px", padding: "28px", boxShadow: "var(--ring)" }}>
          <p className="m" style={{ color: "var(--teal)", fontWeight: 700, fontSize: "11px" }}>CATALOG</p>
          <h2 className="d" style={{ fontSize: "30px", marginTop: "6px", marginBottom: "18px" }}>
            Services &amp; Pricing
          </h2>

          <form onSubmit={handleAddService} className="fgrid" style={{ marginBottom: "22px" }}>
            <label className="field span2">
              <span className="field-label">Lesson Title</span>
              <input
                placeholder="e.g. Women-Only Stroke Clinic"
                value={svcName}
                onChange={(e) => setSvcName(e.target.value)}
                required
              />
            </label>
            <label className="field">
              <span className="field-label">Level</span>
              <select value={svcLevel} onChange={(e) => setSvcLevel(e.target.value)}>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </label>
            <label className="field">
              <span className="field-label">Type</span>
              <select value={svcType} onChange={(e) => setSvcType(e.target.value)}>
                <option value="private">Private</option>
                <option value="group">Group</option>
              </select>
            </label>
            <label className="field">
              <span className="field-label">Duration (min)</span>
              <input type="number" min="30" max="180" step="15" value={svcDuration} onChange={(e) => setSvcDuration(e.target.value)} />
            </label>
            <label className="field">
              <span className="field-label">Price (AED)</span>
              <input type="number" min="50" max="2000" value={svcPrice} onChange={(e) => setSvcPrice(e.target.value)} />
            </label>
            <div className="span2">
              <button type="submit" className="btn" style={{ width: "100%" }}>
                + Add Service Listing
              </button>
              {svcNotice && <p className="success-message" style={{ marginTop: "10px" }}>{svcNotice}</p>}
            </div>
          </form>

          <div className="rope ink" aria-hidden="true" />
          <div style={{ marginTop: "16px", display: "flex", flexDirection: "column", gap: "10px" }}>
            {providerServices.map((s) => (
              <div
                key={s.id}
                style={{
                  padding: "12px 16px",
                  borderRadius: "16px",
                  background: "var(--sand)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "12px",
                }}
              >
                <div>
                  <b>{s.name}</b>
                  <p className="m" style={{ fontSize: "11px", color: "var(--slate)" }}>
                    {s.level} · {s.type} · {s.duration_minutes} min
                  </p>
                </div>
                <span className="d" style={{ fontSize: "22px" }}>AED {s.price}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ background: "var(--white)", borderRadius: "28px", padding: "28px", boxShadow: "var(--ring)" }}>
          <p className="m" style={{ color: "var(--teal)", fontWeight: 700, fontSize: "11px" }}>TEAM</p>
          <h2 className="d" style={{ fontSize: "30px", marginTop: "6px", marginBottom: "18px" }}>
            Academy Coaches
          </h2>

          <form onSubmit={handleAddCoach} className="fgrid" style={{ marginBottom: "22px" }}>
            <label className="field span2">
              <span className="field-label">Coach Name</span>
              <input
                placeholder="e.g. Coach Nadia Al-Qasimi"
                value={newCoachName}
                onChange={(e) => setNewCoachName(e.target.value)}
                required
              />
            </label>
            <label className="field span2">
              <span className="field-label">Specialty</span>
              <input
                placeholder="e.g. Kids Water Confidence"
                value={newCoachSpecialty}
                onChange={(e) => setNewCoachSpecialty(e.target.value)}
              />
            </label>
            <label className="field">
              <span className="field-label">Gender</span>
              <select value={newCoachGender} onChange={(e) => setNewCoachGender(e.target.value)}>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
            </label>
            <label className="field">
              <span className="field-label">Experience (yrs)</span>
              <input
                type="number"
                min="1"
                max="40"
                value={newCoachYears}
                onChange={(e) => setNewCoachYears(e.target.value)}
              />
            </label>
            <div className="span2">
              <button type="submit" className="btn btn-dark" style={{ width: "100%" }}>
                + Add Coach
              </button>
              {coachNotice && <p className="success-message" style={{ marginTop: "10px" }}>{coachNotice}</p>}
            </div>
          </form>

          <div className="rope ink" aria-hidden="true" />
          <div style={{ marginTop: "16px", display: "flex", flexDirection: "column", gap: "10px" }}>
            {providerCoaches.length === 0 ? (
              <p className="m" style={{ fontSize: "12px", color: "var(--slate)" }}>
                No coaches listed yet. Add a coach above so swimmers can select them during booking.
              </p>
            ) : (
              providerCoaches.map((c) => (
                <div
                  key={c.id}
                  style={{
                    padding: "12px 16px",
                    borderRadius: "16px",
                    background: "var(--sand)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                  }}
                >
                  <div>
                    <b>{c.name}</b>
                    <p className="m" style={{ fontSize: "11px", color: "var(--slate)" }}>
                      {c.specialty || "Swim Coach"} · {c.experience_years} yrs exp
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}