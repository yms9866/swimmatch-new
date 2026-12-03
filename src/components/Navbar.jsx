import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { NavLink, Link, useLocation, useNavigate } from "react-router";
import { useProfile } from "../context/ProfileContext.jsx";
import { useSavedProviders } from "../context/SavedProvidersContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { getAllInstructors, getBookings, getProviderSummaries, getServices } from "../services/providers.js";
import Icon from "./Icon.jsx";
import Logo from "./Logo.jsx";

function getLinksForRole(role) {
  if (role === "provider") {
    return [
      { to: "/provider-dashboard", label: "Dashboard", icon: "whistle" },
      { to: "/", label: "Home", icon: "home" },
      { to: "/search", label: "Directory", icon: "search" },
      { to: "/services", label: "Lessons", icon: "waves" },
      { to: "/instructors", label: "Coaches", icon: "user" },
    ];
  }
  if (role === "admin") {
    return [
      { to: "/admin", label: "Moderation", icon: "ring" },
      { to: "/", label: "Home", icon: "home" },
      { to: "/search", label: "Directory", icon: "search" },
      { to: "/instructors", label: "Coaches", icon: "whistle" },
    ];
  }
  return [
    { to: "/", label: "Home", icon: "home" },
    { to: "/search", label: "Search", icon: "search" },
    { to: "/services", label: "Lessons", icon: "waves" },
    { to: "/instructors", label: "Coaches", icon: "whistle" },
    { to: "/bookings", label: "Bookings", icon: "calendar" },
  ];
}

let countsCache = null;
async function loadCounts() {
  if (countsCache) return countsCache;
  const settle = (promise) => promise.then((value) => value, () => null);
  const [providers, services, instructors, bookings] = await Promise.all([
    settle(getProviderSummaries()), settle(getServices()), settle(getAllInstructors()), settle(getBookings()),
  ]);
  countsCache = {
    "/search": providers ? `${providers.length} schools` : "",
    "/services": services ? String(services.length) : "",
    "/instructors": instructors ? String(instructors.length) : "",
    pending: bookings ? bookings.filter((booking) => String(booking.status).toLowerCase() === "pending").length : 0,
  };
  return countsCache;
}

function MenuSheet({ onClose, savedCount, profileLabel, theme, toggleTheme, links, role }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [counts, setCounts] = useState(countsCache);
  const closeButton = useRef(null);
  const sheet = useRef(null);

  useEffect(() => {
    closeButton.current?.focus();
    let live = true;
    loadCounts().then((value) => { if (live) setCounts(value); });
    return () => { live = false; };
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const trapFocus = (event) => {
    if (event.key !== "Tab") return;
    const focusable = sheet.current.querySelectorAll("a[href], button, input");
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };

  const search = (event) => {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("location")?.toString().trim();
    navigate(value ? `/search?location=${encodeURIComponent(value)}` : "/search");
    onClose();
  };

  const isActive = (to) => (to === "/" ? location.pathname === "/" : location.pathname.startsWith(to));

  return createPortal(
    <div
      className="sheet"
      id="mobile-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      ref={sheet}
      onKeyDown={trapFocus}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        overflowY: "auto",
      }}
    >
      <div className="caustic" />
      <div className="sheet-top">
        <Logo size="md" chip onClick={onClose} />
        <button ref={closeButton} type="button" className="sheet-close" aria-label="Close menu" onClick={onClose}>
          <Icon name="close" size={22} stroke={2.6} />
        </button>
      </div>

      <form className="sheet-search stagger" role="search" onSubmit={search} style={{ animationDelay: ".1s" }}>
        <Icon name="search" size={20} stroke={2.2} />
        <input name="location" type="search" placeholder="Emirate, school or coach" aria-label="Search by Emirate, school or coach" />
      </form>

      <nav className="sheet-links" aria-label="Primary navigation">
        {links.map((link, index) => {
          const active = isActive(link.to);
          const count = link.to === "/bookings"
            ? (counts?.pending ? <span className="m pending">{counts.pending} pending</span> : null)
            : counts?.[link.to] ? <span className="m">{counts[link.to]}</span> : null;
          return (
            <div key={link.to}>
              {index > 0 && <div className="rope soft" aria-hidden="true" />}
              <NavLink to={link.to} end={link.to === "/"} onClick={onClose} className={`sheet-link stagger${active ? " active" : ""}`} style={{ animationDelay: `${0.12 + index * 0.04}s` }}>
                <span className="ico"><Icon name={link.icon} size={22} /></span>
                <span className="d">{link.label}</span>
                {active ? <span className="m here">You’re here</span> : count}
              </NavLink>
            </div>
          );
        })}
      </nav>

      <div className="sheet-bottom stagger" style={{ animationDelay: ".32s" }}>
        {(!role || role === "customer") && (
          <NavLink to="/saved" onClick={onClose} className={({ isActive: on }) => `sheet-tile${on ? " active" : ""}`}>
            <Icon name="heart" size={20} filled style={{ color: "var(--coral)" }} />Saved · {savedCount}
          </NavLink>
        )}
        <button type="button" onClick={toggleTheme} className="sheet-tile" style={{ border: 0 }}>
          <Icon name={theme === "dark" ? "sun" : "moon"} size={20} style={{ color: "var(--chlorine)" }} />
          {theme === "dark" ? "Light mode" : "Dark mode"}
        </button>
        <NavLink to="/profile" onClick={onClose} className={({ isActive: on }) => `sheet-tile${on ? " active" : ""}`}>
          <Icon name="user" size={20} style={{ color: "var(--chlorine)" }} />{profileLabel}
        </NavLink>
        <button
          type="button"
          className="sheet-tile"
          style={{ border: 0 }}
          onClick={() => {
            onClose();
            logout();
          }}
        >
          <Icon name="back" size={20} style={{ color: "var(--coral)" }} />Switch role
        </button>
        {(!role || role === "customer") && (
          <Link to="/bookings?create=1" onClick={onClose} className="btn">Book a lesson <Icon name="arrow" size={20} stroke={2.4} /></Link>
        )}
      </div>
    </div>,
    document.body
  );
}

export default function Navbar() {
  const { state: profileState } = useProfile();
  const { profile } = profileState;
  const { savedProviders } = useSavedProviders();
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 768px)").matches : false
  );
  const menuButton = useRef(null);
  const location = useLocation();

  const links = getLinksForRole(user?.role);
  const displayName = user?.name || profile.name;
  const profileLabel = displayName ? displayName.split(" ")[0] : "Profile";

  useEffect(() => {
    setMenuOpen(false);
  }, [location]);

  useEffect(() => {
    const mobileQuery = window.matchMedia("(max-width: 768px)");
    const desktopQuery = window.matchMedia("(min-width: 1101px)");

    const handleMobileChange = (e) => setIsMobile(e.matches);
    const closeOnDesktop = () => {
      if (desktopQuery.matches) setMenuOpen(false);
    };

    setIsMobile(mobileQuery.matches);
    mobileQuery.addEventListener("change", handleMobileChange);
    desktopQuery.addEventListener("change", closeOnDesktop);
    return () => {
      mobileQuery.removeEventListener("change", handleMobileChange);
      desktopQuery.removeEventListener("change", closeOnDesktop);
    };
  }, []);

  useEffect(() => {
    document.body.classList.toggle("menu-open", menuOpen);
    return () => document.body.classList.remove("menu-open");
  }, [menuOpen]);

  const closeMenu = () => {
    setMenuOpen(false);
    menuButton.current?.focus();
  };

  const handleKeyDown = (event) => {
    if (event.key === "Escape" && menuOpen) closeMenu();
  };

  const savedLabel = savedProviders.length ? `Saved providers, ${savedProviders.length} saved` : "Saved providers";

  return (
    <>
      <header
        className="nav"
        onKeyDown={handleKeyDown}
        style={{
          position: "sticky",
          top: 0,
          zIndex: 50,
          width: "100%",
          maxWidth: "100%",
          boxSizing: "border-box",
          paddingTop: "10px",
          paddingBottom: "10px",
          paddingLeft: isMobile ? "14px" : undefined,
          paddingRight: isMobile ? "14px" : undefined,
          gap: isMobile ? "8px" : undefined,
          background: theme === "dark" ? "rgba(4, 24, 37, 0.92)" : "rgba(246, 241, 231, 0.94)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          borderBottom: theme === "dark" ? "1px solid rgba(255, 255, 255, 0.08)" : "1px solid rgba(4, 38, 58, 0.06)",
        }}
      >
        <div style={{ minWidth: 0, flexShrink: 1 }}>
          <Logo size={isMobile ? "md" : "lg"} />
        </div>

        <nav className="nav-pill" aria-label="Primary navigation">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.to === "/"} className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
              <span className="dot" aria-hidden="true" />
              <Icon name={link.icon} size={18} />
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="nav-actions" style={{ gap: isMobile ? "6px" : undefined, flexShrink: 0 }}>
          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            style={isMobile ? { width: "38px", height: "38px" } : undefined}
          >
            <Icon name={theme === "dark" ? "sun" : "moon"} size={isMobile ? 18 : 20} />
          </button>

          {(!user || user.role === "customer") && (
            <NavLink
              to="/saved"
              aria-label={savedLabel}
              className={({ isActive }) => `icon-btn${isActive ? " active" : ""}`}
              style={isMobile ? { width: "38px", height: "38px" } : undefined}
            >
              <Icon name="heart" size={isMobile ? 18 : 20} />
              {savedProviders.length > 0 && <span className="count-badge" aria-hidden="true">{savedProviders.length}</span>}
            </NavLink>
          )}

          <NavLink to="/profile" className={({ isActive }) => `profile-pill${isActive ? " active" : ""}`}>
            <span className="av"><Icon name="user" size={18} /></span>
            {profileLabel}
          </NavLink>

          {!isMobile && (
            <button
              type="button"
              className="icon-btn"
              onClick={logout}
              aria-label="Switch role or sign out"
              title="Switch role or sign out"
            >
              <Icon name="back" size={18} />
            </button>
          )}

          <button
            ref={menuButton}
            type="button"
            className="menu-btn"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen(true)}
            style={isMobile ? { padding: "0 14px", height: "38px", fontSize: "14px" } : undefined}
          >
            <Icon name="menu" size={17} stroke={2.4} />Menu
          </button>
        </div>
      </header>

      {menuOpen && (
        <MenuSheet
          onClose={closeMenu}
          savedCount={savedProviders.length}
          profileLabel={profileLabel}
          theme={theme}
          toggleTheme={toggleTheme}
          links={links}
          role={user?.role}
        />
      )}
    </>
  );
}