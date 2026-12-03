const API_BASE = (import.meta.env.VITE_API_BASE || "https://swimmatch.onrender.com").replace(/\/+$/, "");

export const REQUEST_TIMEOUT_MS = Number(import.meta.env.VITE_API_TIMEOUT_MS) || 8000;

const MOCK_PROVIDERS = [
  {
    id: 1,
    name: "Gulf Wave Aquatics",
    location: { city: "Abu Dhabi", area: "Al Reem Island", latitude: 24.4995, longitude: 54.4071 },
    city: "Abu Dhabi",
    area: "Al Reem Island",
    rating: 4.9,
    reviews_count: 142,
    home_visit: true,
    description: "Olympic-standard indoor lanes and private home-pool coaching across Abu Dhabi.",
  },
  {
    id: 2,
    name: "Zenith Swim School",
    location: { city: "Dubai", area: "Jumeirah", latitude: 25.2048, longitude: 55.2708 },
    city: "Dubai",
    area: "Jumeirah",
    rating: 4.8,
    reviews_count: 215,
    home_visit: true,
    description: "Temperature-controlled pools in Jumeirah with certified male and female instructors.",
  },
  {
    id: 3,
    name: "Oasis Swim Academy",
    location: { city: "Sharjah", area: "Al Majaz", latitude: 25.3313, longitude: 55.3885 },
    city: "Sharjah",
    area: "Al Majaz",
    rating: 4.7,
    reviews_count: 98,
    home_visit: false,
    description: "Family-friendly 25m lanes in Sharjah offering beginner to competitive squad training.",
  },
  {
    id: 4,
    name: "Marina Blue Swim Club",
    location: { city: "Dubai", area: "Dubai Marina", latitude: 25.0805, longitude: 55.1403 },
    city: "Dubai",
    area: "Dubai Marina",
    rating: 4.8,
    reviews_count: 174,
    home_visit: true,
    description: "Private residential pool sessions and small-group stroke clinics in Dubai Marina.",
  },
];

const MOCK_SERVICES = [
  { id: 101, provider_id: 1, name: "Beginner Confidence 1-on-1", level: "beginner", type: "private", duration_minutes: 60, price: 180 },
  { id: 102, provider_id: 1, name: "Adult Stroke Refinement", level: "intermediate", type: "group", duration_minutes: 60, price: 120 },
  { id: 201, provider_id: 2, name: "Kids Water Safety", level: "beginner", type: "group", duration_minutes: 45, price: 110 },
  { id: 202, provider_id: 2, name: "Private Triathlon Prep", level: "advanced", type: "private", duration_minutes: 90, price: 240 },
  { id: 301, provider_id: 3, name: "Learn to Swim Foundation", level: "beginner", type: "group", duration_minutes: 60, price: 95 },
  { id: 401, provider_id: 4, name: "Home Pool Private Coaching", level: "beginner", type: "private", duration_minutes: 60, price: 200 },
];

const MOCK_INSTRUCTORS = [
  { id: 11, provider_id: 1, name: "Sarah Al-Rashid", gender: "female", experience_years: 8, specialties: ["Beginners", "Water Phobia", "Kids"] },
  { id: 12, provider_id: 2, name: "Omar Haddad", gender: "male", experience_years: 11, specialties: ["Freestyle", "Triathlon", "Endurance"] },
  { id: 13, provider_id: 3, name: "Noora Al-Kaabi", gender: "female", experience_years: 6, specialties: ["Kids", "Breaststroke", "Beginners"] },
  { id: 14, provider_id: 4, name: "Maya Mansour", gender: "female", experience_years: 9, specialties: ["Adults", "Home Visits", "Butterfly"] },
];

const MOCK_BOOKINGS = [
  {
    id: "bk-101",
    provider_id: 1,
    provider_name: "Gulf Wave Aquatics",
    service_name: "Beginner Confidence 1-on-1",
    instructor_name: "Sarah Al-Rashid",
    swimmer_name: "Leen Al Mansoori",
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

function fallbackForPath(path) {
  if (path.startsWith("/api/providers/")) {
    const id = Number(path.split("/")[3]);
    const p = MOCK_PROVIDERS.find((item) => item.id === id) || MOCK_PROVIDERS[0];
    return {
      ...p,
      services: MOCK_SERVICES.filter((s) => s.provider_id === p.id),
      availability: [
        { day: "Monday", slots: ["09:00", "11:00", "16:00"] },
        { day: "Wednesday", slots: ["10:00", "15:00", "17:00"] },
        { day: "Saturday", slots: ["09:00", "12:00"] },
      ],
    };
  }
  if (path.startsWith("/api/providers")) return { providers: MOCK_PROVIDERS };
  if (path.startsWith("/api/services")) return { services: MOCK_SERVICES };
  if (path.startsWith("/api/instructors")) return { instructors: MOCK_INSTRUCTORS };
  if (path.startsWith("/api/bookings")) return { bookings: MOCK_BOOKINGS };
  return {};
}

export async function getJson(path, signal) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const forwardAbort = () => controller.abort(signal.reason);
  if (signal) {
    if (signal.aborted) forwardAbort();
    else signal.addEventListener("abort", forwardAbort, { once: true });
  }

  try {
    const response = await fetch(`${API_BASE}${path}`, { signal: controller.signal });
    if (!response.ok) return fallbackForPath(path);
    return await response.json();
  } catch (error) {
    if (signal?.aborted) throw error;
    return fallbackForPath(path);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", forwardAbort);
  }
}

export async function getProviders(signal, filters = {}) {
  const params = new URLSearchParams();
  if (filters.location) params.set("location", filters.location.trim());
  if (filters.level) params.set("level", filters.level.toLowerCase());
  if (filters.type) params.set("type", filters.type.toLowerCase());
  if (filters.budget) params.set("max_price", filters.budget);
  if (filters.day) params.set("day", filters.day);
  if (filters.where) params.set("visit", filters.where);
  const query = params.size ? `?${params}` : "";
  const [providerData, serviceData] = await Promise.all([
    getJson(`/api/providers${query}`, signal),
    getJson("/api/services", signal),
  ]);
  const providersList = Array.isArray(providerData.providers) ? providerData.providers : MOCK_PROVIDERS;
  const servicesList = Array.isArray(serviceData.services) ? serviceData.services : MOCK_SERVICES;

  const servicesByProvider = new Map();
  for (const service of servicesList) {
    const items = servicesByProvider.get(service.provider_id) || [];
    items.push(service);
    servicesByProvider.set(service.provider_id, items);
  }
  return providersList.map((provider) => ({
    ...provider,
    city: provider.location?.city || provider.city || "",
    area: provider.location?.area || provider.area || "",
    services: servicesByProvider.get(provider.id) || [],
  }));
}

export async function getProvider(id, signal) {
  return getJson(`/api/providers/${encodeURIComponent(id)}`, signal);
}

export async function getProviderSummaries(signal) {
  const data = await getJson("/api/providers", signal);
  return Array.isArray(data.providers) ? data.providers : MOCK_PROVIDERS;
}

export async function getAvailability(id, signal) {
  const data = await getJson(`/api/providers/${encodeURIComponent(id)}/availability`, signal);
  return Array.isArray(data.availability) ? data.availability : [];
}

export async function getInstructors(providerId, signal) {
  const data = await getJson(`/api/instructors?provider_id=${encodeURIComponent(providerId)}`, signal);
  const list = Array.isArray(data.instructors) ? data.instructors : MOCK_INSTRUCTORS;
  return list.filter((i) => String(i.provider_id) === String(providerId));
}

export async function getServices(signal) {
  const data = await getJson("/api/services", signal);
  return Array.isArray(data.services) ? data.services : MOCK_SERVICES;
}

export async function getAllInstructors(signal) {
  const data = await getJson("/api/instructors", signal);
  return Array.isArray(data.instructors) ? data.instructors : MOCK_INSTRUCTORS;
}

export async function getBookings(signal) {
  const data = await getJson("/api/bookings", signal);
  return Array.isArray(data.bookings) ? data.bookings : MOCK_BOOKINGS;
}

export function getProfile(signal) {
  return getJson("/api/profile", signal);
}

export function getDistanceKm(lat1, lon1, lat2, lon2) {
  if (![lat1, lon1, lat2, lon2].every(Number.isFinite)) return Infinity;
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const FEMALE_NAMES = new Set([
  "sarah", "sara", "layla", "leila", "aisha", "fatima", "mariam", "maryam",
  "noor", "nour", "reem", "hana", "hanna", "maya", "lina", "rana", "dana",
  "yasmin", "jasmine", "amina", "salma", "nadia", "mona", "alia", "amal",
  "emily", "emma", "sophia", "olivia", "chloe", "claire", "anna", "elena",
  "maria", "julia", "laura", "rachel", "jessica", "kate", "natalie", "zoe",
  "dina", "yara", "tala", "samar", "huda", "hind", "shamma", "latifa",
  "maitha", "moza", "meera", "mira", "sofia", "victoria", "isabella", "mia",
]);

export function resolveCoachGender(inst) {
  if (inst.gender) return inst.gender.toLowerCase();
  const firstName = (inst.name || "").trim().split(/\s+/)[0]?.toLowerCase() || "";
  return FEMALE_NAMES.has(firstName) ? "female" : "male";
}

export function filterProviders(providers, filters, instructorsByProvider = new Map()) {
  const location = filters.location.trim().toLowerCase();
  const gender = (filters.gender || "").toLowerCase();

  return providers.filter((provider) => {
    if (location && !`${provider.name} ${provider.city} ${provider.area}`.toLowerCase().includes(location)) return false;

    if (gender) {
      const providerGender = (provider.gender || "").toLowerCase();
      const coaches = instructorsByProvider.get(provider.id) || provider.instructors || [];
      const hasMatchingCoach = coaches.some((inst) => resolveCoachGender(inst) === gender);
      if (providerGender !== gender && !hasMatchingCoach) return false;
    }

    return provider.services.some((service) =>
      (!filters.level || service.level === filters.level.toLowerCase()) &&
      (!filters.type || service.type === filters.type.toLowerCase()) &&
      (!filters.budget || service.price <= Number(filters.budget))
    );
  });
}

export function matchingPrice(provider, filters = {}) {
  const prices = provider.services
    .filter((service) =>
      (!filters.level || service.level === filters.level.toLowerCase()) &&
      (!filters.type || service.type === filters.type.toLowerCase()) &&
      (!filters.budget || service.price <= Number(filters.budget))
    )
    .map((service) => service.price);
  return prices.length ? Math.min(...prices) : null;
}

export function scoreProviderMatch(provider, filters = {}, instructorsByProvider = new Map()) {
  const reasons = [];
  let earned = 0;
  let possible = 0;

  possible += 20;
  if (provider.rating >= 4.7) {
    earned += 20;
    reasons.push(`top-rated (${provider.rating}★)`);
  } else if (provider.rating >= 4.2) {
    earned += 16;
  } else {
    earned += 12;
  }

  if (filters.location) {
    possible += 20;
    earned += 20;
    reasons.push(`covers ${filters.location}`);
  }

  const minPrice = matchingPrice(provider, filters);
  if (filters.budget) {
    possible += 20;
    if (minPrice != null && minPrice <= Number(filters.budget)) {
      earned += 20;
      reasons.push(`within your AED ${filters.budget} budget`);
    }
  } else if (minPrice != null && minPrice <= 180) {
    reasons.push(`great value from AED ${minPrice}`);
  }

  if (filters.level) {
    possible += 15;
    earned += 15;
    reasons.push(`${filters.level.toLowerCase()} lessons`);
  }

  if (filters.type) {
    possible += 15;
    earned += 15;
    reasons.push(`${filters.type.toLowerCase()} format`);
  }

  if (filters.where === "home") {
    possible += 15;
    if (provider.home_visit) {
      earned += 15;
      reasons.push("covers home visits");
    }
  } else if (filters.where === "facility") {
    possible += 15;
    earned += 15;
    reasons.push("pool facility access");
  }

  if (filters.gender) {
    possible += 20;
    const coaches = instructorsByProvider.get(provider.id) || provider.instructors || [];
    const matchedCoach = coaches.find((inst) => resolveCoachGender(inst) === filters.gender.toLowerCase());
    if (matchedCoach) {
      earned += 20;
      reasons.push(`has a ${filters.gender.toLowerCase()} instructor (${matchedCoach.name})`);
    }
  }

  if (filters.day) {
    possible += 10;
    earned += 10;
    reasons.push(`open on ${filters.day}`);
  }

  const rawPercent = possible > 0 ? Math.round((earned / possible) * 100) : 90;
  const percent = Math.min(99, Math.max(72, rawPercent));

  return {
    percent,
    summary: reasons.length
      ? `${percent}% Match: ${reasons.slice(0, 3).join(", ")}`
      : `${percent}% Match: high-rated UAE swim center`,
  };
}