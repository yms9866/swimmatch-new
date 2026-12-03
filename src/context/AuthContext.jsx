import { createContext, useContext, useEffect, useState } from "react";

const AUTH_KEY = "swimmatch.auth";
const PLATFORM_KEY = "swimmatch.platform";

const AuthContext = createContext(null);

const DEFAULT_PLATFORM = {
  providerStatuses: {},
  providerProfiles: {},
  registeredProviders: [],
  customServices: {},
  customSlots: {},
  bookingDecisions: {},
  userAccounts: [
    { id: "u-1", name: "Leen", email: "leen@swimmatch.ae", role: "customer", status: "active" },
    { id: "u-2", name: "Gulf Wave Aquatics", email: "info@gulfwave.example", role: "provider", status: "active" },
    { id: "u-3", name: "Zenith Swim School", email: "hello@zenithswim.example", role: "provider", status: "active" },
    { id: "u-4", name: "Sarah Al-Rashid", email: "sarah.coach@swimmatch.ae", role: "provider", status: "active" },
  ],
};

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => loadJson(AUTH_KEY, null));

  const [platform, setPlatform] = useState(() => {
    const saved = loadJson(PLATFORM_KEY, null);
    if (!saved || typeof saved !== "object") return DEFAULT_PLATFORM;
    return {
      ...DEFAULT_PLATFORM,
      ...saved,
      providerStatuses: saved.providerStatuses || {},
      providerProfiles: saved.providerProfiles || {},
      registeredProviders: Array.isArray(saved.registeredProviders) ? saved.registeredProviders : [],
      customServices: saved.customServices || {},
      customSlots: saved.customSlots || {},
      bookingDecisions: saved.bookingDecisions || {},
      userAccounts: Array.isArray(saved.userAccounts) ? saved.userAccounts : DEFAULT_PLATFORM.userAccounts,
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem(AUTH_KEY, JSON.stringify(user));
    } catch {}
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem(PLATFORM_KEY, JSON.stringify(platform));
    } catch {}
  }, [platform]);

  const login = (account) => setUser(account);
  const logout = () => setUser(null);

  const updateUser = (patch) =>
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));

  const updateProviderProfile = (providerId, patch) =>
    setPlatform((prev) => {
      const key = String(providerId);
      const existing = prev.providerProfiles?.[key] || {};
      return {
        ...prev,
        providerProfiles: {
          ...(prev.providerProfiles || {}),
          [key]: { ...existing, ...patch },
        },
      };
    });

  const setProviderStatus = (providerId, status) =>
    setPlatform((prev) => ({
      ...prev,
      providerStatuses: { ...(prev.providerStatuses || {}), [String(providerId)]: status },
    }));

  const addProviderService = (providerId, service) =>
    setPlatform((prev) => {
      const key = String(providerId);
      const list = prev.customServices?.[key] || [];
      return {
        ...prev,
        customServices: { ...(prev.customServices || {}), [key]: [...list, service] },
      };
    });

  const addProviderSlot = (providerId, slot) =>
    setPlatform((prev) => {
      const key = String(providerId);
      const list = prev.customSlots?.[key] || [];
      return {
        ...prev,
        customSlots: { ...(prev.customSlots || {}), [key]: [...list, slot] },
      };
    });

  const decideBooking = (bookingId, decision) =>
    setPlatform((prev) => ({
      ...prev,
      bookingDecisions: { ...(prev.bookingDecisions || {}), [String(bookingId)]: decision },
    }));

  const toggleAccountStatus = (accountId) =>
    setPlatform((prev) => ({
      ...prev,
      userAccounts: (prev.userAccounts || []).map((acc) =>
        acc.id === accountId ? { ...acc, status: acc.status === "active" ? "suspended" : "active" } : acc
      ),
    }));

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        updateUser,
        platform,
        updateProviderProfile,
        setProviderStatus,
        addProviderService,
        addProviderSlot,
        decideBooking,
        toggleAccountStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}