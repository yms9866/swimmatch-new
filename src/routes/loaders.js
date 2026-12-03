import {
  getAllInstructors, getAvailability, getBookings, getInstructors, getProvider,
  getProviders, getProviderSummaries, getServices,
} from "../services/providers.js";

export const FILTER_FIELDS = ["level", "type", "budget", "location", "day", "where", "gender"];
const SERVER_FIELDS = ["level", "type", "budget", "location", "day", "where"];

export function shouldRevalidateDirectory({ currentUrl, nextUrl, formMethod, defaultShouldRevalidate }) {
  if (formMethod || currentUrl.pathname !== nextUrl.pathname) return defaultShouldRevalidate;
  return false;
}

export async function homeLoader({ request }) {
  const [providers, instructors] = await Promise.all([
    getProviders(request.signal),
    getAllInstructors(request.signal).catch((error) => {
      if (error.name === "AbortError") throw error;
      return null;
    }),
  ]);
  return { providers, instructors };
}

export function searchLoader({ request }) {
  const params = new URL(request.url).searchParams;
  const filters = Object.fromEntries(SERVER_FIELDS.map((field) => [field, params.get(field) || ""]));
  return getProviders(request.signal, filters);
}

export function shouldRevalidateSearch({ currentUrl, nextUrl, formMethod, defaultShouldRevalidate }) {
  if (formMethod || currentUrl.pathname !== nextUrl.pathname) return defaultShouldRevalidate;
  return SERVER_FIELDS.some((field) => currentUrl.searchParams.get(field) !== nextUrl.searchParams.get(field));
}

async function loadServices(signal) {
  const [services, providers] = await Promise.all([getServices(signal), getProviderSummaries(signal)]);
  return { services, names: new Map(providers.map((provider) => [provider.id, provider.name])) };
}

export function servicesLoader({ request }) {
  return loadServices(request.signal);
}

async function loadInstructors(signal) {
  const [instructors, providers] = await Promise.all([getAllInstructors(signal), getProviderSummaries(signal)]);
  return {
    instructors,
    providers,
    names: new Map(providers.map((provider) => [provider.id, provider.name])),
  };
}

export function instructorsLoader({ request }) {
  return loadInstructors(request.signal);
}

export async function providerDetailsLoader({ request, params }) {
  let provider;
  try {
    provider = await getProvider(params.id, request.signal);
  } catch (error) {
    if (error.status === 404) throw new Response("Provider not found", { status: 404 });
    throw error;
  }
  const [availability, instructors] = await Promise.all([
    getAvailability(params.id, request.signal),
    getInstructors(params.id, request.signal),
  ]);
  return { ...provider, availability, instructors };
}

export function bookingsLoader({ request }) {
  return Promise.all([
    getBookings(request.signal),
    getProviders(request.signal),
    getAllInstructors(request.signal).catch(() => []),
  ]).then(([bookings, providers, instructors]) => {
    const byProvider = new Map();
    for (const inst of instructors) {
      const list = byProvider.get(inst.provider_id) || [];
      list.push(inst);
      byProvider.set(inst.provider_id, list);
    }
    return {
      bookings,
      providers: providers.map((p) => ({ ...p, instructors: byProvider.get(p.id) || [] })),
    };
  });
}

export function shouldRevalidateBookings(args) {
  return shouldRevalidateDirectory(args);
}

export function savedLoader({ request }) {
  return getProviders(request.signal);
}

export function loginLoader({ request }) {
  return getProviders(request.signal);
}

export function providerDashboardLoader({ request }) {
  return Promise.all([
    getProviders(request.signal),
    getBookings(request.signal),
    getAllInstructors(request.signal).catch(() => []),
  ]).then(([providers, bookings, instructors]) => ({ providers, bookings, instructors }));
}

export function adminLoader({ request }) {
  return Promise.all([
    getProviders(request.signal),
    getAllInstructors(request.signal).catch(() => []),
    getServices(request.signal).catch(() => []),
  ]).then(([providers, instructors, services]) => ({ providers, instructors, services }));
}