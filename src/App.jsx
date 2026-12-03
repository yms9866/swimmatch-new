import { useEffect, useRef } from "react";
import { Link, Navigate, Outlet, useLocation, useNavigation } from "react-router";
import Navbar from "./components/Navbar.jsx";
import Logo from "./components/Logo.jsx";
import Icon from "./components/Icon.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import { useTheme } from "./context/ThemeContext.jsx";
import { BookingProvider } from "./context/BookingContext.jsx";

const year = new Date().getFullYear();

function isCustomer(role) {
  return !role || role === "customer";
}

function getHoverLabel(target) {
  if (!target || !(target instanceof Element)) return null;

  const custom = target.closest("[data-cursor]");
  if (custom) return custom.getAttribute("data-cursor");

  const btn = target.closest("button, .btn, a.btn");
  if (btn) {
    const txt = (btn.textContent || "").toLowerCase();
    if (txt.includes("book") || txt.includes("request") || txt.includes("enter")) return "DIVE IN";
    return null;
  }

  if (target.closest(".pcard, .card, article.deck-photo, article.deck-teal, article.deck-white")) {
    return "VIEW";
  }

  if (target.closest("label.svc, .scard")) {
    return "SELECT";
  }

  return null;
}

function SwimmerDiveInCursor() {
  const canvasRef = useRef(null);
  const pillRef = useRef(null);
  const { theme } = useTheme();
  const isDarkRef = useRef(theme === "dark");

  useEffect(() => {
    isDarkRef.current = theme === "dark";
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const pill = pillRef.current;
    if (!canvas || !pill) return;
    const ctx = canvas.getContext("2d");

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    const swimmer = {
      x: width / 2,
      y: height / 2,
      angle: 0,
      phase: 0,
      speed: 0,
      active: false,
    };

    const mouse = { x: width / 2, y: height / 2 };
    const pillPos = { x: width / 2, y: height / 2 };
    const bubbles = [];
    const wakeTrail = [];
    let lastBubbleTime = 0;
    let currentLabel = "";

    const handleMouseMove = (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      swimmer.active = true;

      const label = getHoverLabel(e.target);
      if (label !== currentLabel) {
        currentLabel = label || "";
        if (currentLabel) {
          pill.textContent = currentLabel;
          pill.style.opacity = "1";
          pill.style.transform = `translate3d(${pillPos.x + 16}px, ${pillPos.y - 18}px, 0) scale(1)`;
        } else {
          pill.style.opacity = "0";
          pill.style.transform = `translate3d(${pillPos.x + 16}px, ${pillPos.y - 18}px, 0) scale(0.75)`;
        }
      }
    };

    const handleMouseDown = () => {
      if (!swimmer.active) return;

      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
        const spd = 1.1 + Math.random() * 1.4;
        bubbles.push({
          x: mouse.x,
          y: mouse.y,
          r: 1.6 + Math.random() * 2.2,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 0.25,
          alpha: 0.85,
        });
      }
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("mousedown", handleMouseDown, { passive: true });

    let animId;

    const drawSleekSwimmer = (x, y, angle, phase, speed, hovering) => {
      const dark = isDarkRef.current;
      const bodyColor = dark ? "#FFFFFF" : "#04263A";

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);

      const speedFactor = Math.min(speed / 6, 1.4);
      const wakeLen = 30 + speedFactor * 20;
      const wakeSpread = 15 + speedFactor * 8;

      // 1. Velocity-scaled luminous V-wake cone
      const wakeGrad = ctx.createLinearGradient(8, 0, -wakeLen, 0);
      wakeGrad.addColorStop(0, hovering ? "rgba(228, 255, 92, 0.55)" : "rgba(0, 194, 203, 0.52)");
      wakeGrad.addColorStop(0.55, "rgba(0, 194, 203, 0.2)");
      wakeGrad.addColorStop(1, "rgba(0, 194, 203, 0)");

      ctx.fillStyle = wakeGrad;
      ctx.beginPath();
      ctx.moveTo(6, -4);
      ctx.quadraticCurveTo(-12, -wakeSpread * 0.65, -wakeLen, -wakeSpread);
      ctx.lineTo(-wakeLen * 0.72, 0);
      ctx.lineTo(-wakeLen, wakeSpread);
      ctx.quadraticCurveTo(-12, wakeSpread * 0.65, 6, 4);
      ctx.closePath();
      ctx.fill();

      // Subtle white foam edge lines along the V-wake
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.24 + speedFactor * 0.2})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(5, -4);
      ctx.quadraticCurveTo(-12, -wakeSpread * 0.6, -wakeLen * 0.85, -wakeSpread * 0.85);
      ctx.moveTo(5, 4);
      ctx.quadraticCurveTo(-12, wakeSpread * 0.6, -wakeLen * 0.85, wakeSpread * 0.85);
      ctx.stroke();

      // 2. Clean, borderless swimmer torso (white in dark mode, navy in light mode)
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.bezierCurveTo(6, -5.2, 1, -5.2, -4, -3.1);
      ctx.bezierCurveTo(-8, -2.1, -12, -3.1, -16, -2.2);
      ctx.lineTo(-16, 2.2);
      ctx.bezierCurveTo(-12, 3.1, -8, 2.1, -4, 3.1);
      ctx.bezierCurveTo(1, 5.2, 6, 5.2, 8, 0);
      ctx.closePath();
      ctx.fill();

      // 3. Natural top-down flutter kick
      const strokeCycle = phase * 1.4;
      const rightDepth = Math.sin(strokeCycle);
      const leftDepth = Math.sin(strokeCycle + Math.PI);

      const drawLeg = (hipY, depth) => {
        const legLen = 11.5 + depth * 2.2;
        const kneeY = hipY * 0.92 + depth * 0.35;
        const footY = hipY * 0.82 - depth * 0.55;
        const thickness = 2.5 + depth * 0.35;

        ctx.strokeStyle = bodyColor;
        ctx.lineWidth = thickness;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-14, hipY);
        ctx.quadraticCurveTo(-14 - legLen * 0.55, kneeY, -14 - legLen, footY);
        ctx.stroke();

        if (depth > 0.78 && speed > 0.6) {
          ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
          ctx.beginPath();
          ctx.arc(-14 - legLen, footY, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      drawLeg(-2.1, rightDepth);
      drawLeg(2.1, leftDepth);

      // 4. Fluid alternating streamline strokes
      const reachR = Math.sin(phase * 0.7) * 2.2;
      const reachL = Math.sin(phase * 0.7 + Math.PI) * 2.2;

      ctx.strokeStyle = bodyColor;
      ctx.lineWidth = 2.7;
      ctx.lineCap = "round";

      ctx.beginPath();
      ctx.moveTo(5, -4);
      ctx.quadraticCurveTo(12, -5.6 - Math.max(0, reachR) * 0.7, 19 + reachR, -2.2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(5, 4);
      ctx.quadraticCurveTo(12, 5.6 + Math.max(0, reachL) * 0.7, 19 + reachL, 2.2);
      ctx.stroke();

      // 5. Clean borderless chlorine-yellow swim cap (#E4FF5C)
      ctx.fillStyle = dark ? "#2CE5CE" : "#E4FF5C";
      ctx.beginPath();
      ctx.arc(9.5, 0, 3.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const render = (now) => {
      ctx.clearRect(0, 0, width, height);

      pillPos.x += (mouse.x - pillPos.x) * 0.24;
      pillPos.y += (mouse.y - pillPos.y) * 0.24;
      if (currentLabel) {
        pill.style.transform = `translate3d(${pillPos.x + 16}px, ${pillPos.y - 18}px, 0) scale(1)`;
      }

      if (swimmer.active) {
        const targetX = currentLabel ? mouse.x - 18 : mouse.x;
        const targetY = currentLabel ? mouse.y + 18 : mouse.y;

        const dx = targetX - swimmer.x;
        const dy = targetY - swimmer.y;
        const dist = Math.hypot(dx, dy);

        const ease = 0.11;
        swimmer.x += dx * ease;
        swimmer.y += dy * ease;
        swimmer.speed = dist * ease;

        if (dist > 2) {
          const targetAngle = Math.atan2(dy, dx);
          let diff = targetAngle - swimmer.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          swimmer.angle += diff * 0.16;
        }

        if (swimmer.speed > 0.25) {
          swimmer.phase += Math.min(swimmer.speed * 0.022, 0.18);
        }

        if (swimmer.speed > 0.45) {
          const tailX = swimmer.x - Math.cos(swimmer.angle) * 24;
          const tailY = swimmer.y - Math.sin(swimmer.angle) * 24;

          wakeTrail.push({
            x: tailX,
            y: tailY,
            nx: -Math.sin(swimmer.angle),
            ny: Math.cos(swimmer.angle),
            alpha: Math.min(0.42, 0.18 + swimmer.speed * 0.04),
            width: 12 + Math.min(swimmer.speed * 1.4, 10),
          });
          if (wakeTrail.length > 26) wakeTrail.shift();

          if (now - lastBubbleTime > 45) {
            lastBubbleTime = now;
            bubbles.push({
              x: tailX + (Math.random() - 0.5) * 8,
              y: tailY + (Math.random() - 0.5) * 8,
              r: 1.5 + Math.random() * 2.5,
              vx: -Math.cos(swimmer.angle) * (0.4 + Math.random() * 0.6) + (Math.random() - 0.5) * 0.5,
              vy: -Math.sin(swimmer.angle) * (0.4 + Math.random() * 0.6) - 0.3,
              alpha: 0.75,
            });
          }
        }
      }

      // Draw smooth tapering V-wake ribbon trail
      if (wakeTrail.length > 2) {
        for (let i = wakeTrail.length - 1; i >= 0; i--) {
          wakeTrail[i].alpha -= 0.013;
          if (wakeTrail[i].alpha <= 0) wakeTrail.splice(i, 1);
        }

        if (wakeTrail.length > 2) {
          for (let i = 1; i < wakeTrail.length; i++) {
            const p0 = wakeTrail[i - 1];
            const p1 = wakeTrail[i];
            const t = i / wakeTrail.length;
            const spread = (1 - t) * p1.width + 3;

            ctx.strokeStyle = `rgba(0, 194, 203, ${p1.alpha})`;
            ctx.lineWidth = 2.2 * t + 0.6;
            ctx.lineCap = "round";

            ctx.beginPath();
            ctx.moveTo(p0.x + p0.nx * spread, p0.y + p0.ny * spread);
            ctx.lineTo(p1.x + p1.nx * spread, p1.y + p1.ny * spread);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(p0.x - p0.nx * spread, p0.y - p0.ny * spread);
            ctx.lineTo(p1.x - p1.nx * spread, p1.y - p1.ny * spread);
            ctx.stroke();
          }
        }
      }

      // Draw & update bubble trace
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.x += b.vx;
        b.y += b.vy;
        b.alpha -= 0.018;
        if (b.alpha <= 0) {
          bubbles.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(255, 255, 255, ${b.alpha})`;
        ctx.strokeStyle = `rgba(0, 194, 203, ${b.alpha * 0.9})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      if (swimmer.active) {
        drawSleekSwimmer(
          swimmer.x,
          swimmer.y,
          swimmer.angle,
          swimmer.phase,
          swimmer.speed,
          Boolean(currentLabel)
        );
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mousedown", handleMouseDown);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          position: "fixed",
          inset: 0,
          pointerEvents: "none",
          zIndex: 9998,
        }}
      />
      <div
        ref={pillRef}
        aria-hidden="true"
        className="m"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          pointerEvents: "none",
          zIndex: 9999,
          opacity: 0,
          padding: "6px 13px",
          borderRadius: "999px",
          background: "#E4FF5C",
          color: "#04263A",
          border: "2px solid #04263A",
          fontSize: "11px",
          fontWeight: 800,
          letterSpacing: "0.08em",
          boxShadow: "0 8px 20px rgba(4, 38, 58, 0.22)",
          transition: "opacity 0.16s ease, transform 0.12s ease-out",
          willChange: "transform, opacity",
        }}
      >
        DIVE IN
      </div>
    </>
  );
}

function BigFooter({ role }) {
  const isProvider = role === "provider";
  const isAdmin = role === "admin";

  const ctaHref = isProvider ? "/provider-dashboard" : isAdmin ? "/admin" : "/search";
  const ctaLabel = isProvider
    ? "Manage your academy"
    : isAdmin
      ? "Open moderation console"
      : "Find a pool near you";

  return (
    <footer className="foot foot-big">
      <div className="rope" aria-hidden="true" />
      <div className="wrap inner">
        <div className="foot-top">
          <div>
            <p className="d foot-title" aria-hidden="true">Get in<span>.</span></p>
            <Link to={ctaHref} className="btn">{ctaLabel} <Icon name="arrow" size={20} stroke={2.4} /></Link>
          </div>
          <div className="foot-cols">
            <nav aria-label="Explore">
              <span className="m">Explore</span>
              <Link to="/search">{isCustomer(role) ? "Search" : "Directory"}</Link>
              <Link to="/services">Lessons</Link>
              <Link to="/instructors">Coaches</Link>
            </nav>
            <nav aria-label="Workspace">
              <span className="m">{isCustomer(role) ? "You" : "Workspace"}</span>
              {isProvider && <Link to="/provider-dashboard">Dashboard</Link>}
              {isAdmin && <Link to="/admin">Moderation</Link>}
              {isCustomer(role) && <Link to="/bookings">Bookings</Link>}
              {isCustomer(role) && <Link to="/saved">Saved</Link>}
              <Link to="/profile">Profile</Link>
            </nav>
          </div>
        </div>
        <div className="foot-base">
          <Logo size="md" chip />
          <p className="m">© {year} SwimMatch · Dubai · Abu Dhabi · Sharjah</p>
        </div>
      </div>
    </footer>
  );
}

function CompactFooter({ role }) {
  const isProvider = role === "provider";
  const isAdmin = role === "admin";

  return (
    <footer className="foot foot-compact">
      <div className="rope" aria-hidden="true" />
      <div className="wrap inner">
        <Logo size="sm" chip />
        <nav className="foot-links" aria-label="Footer navigation">
          <Link to="/">Home</Link>
          {isProvider && <Link to="/provider-dashboard">Dashboard</Link>}
          {isAdmin && <Link to="/admin">Moderation</Link>}
          <Link to="/search">{isCustomer(role) ? "Search" : "Directory"}</Link>
          <Link to="/services">Lessons</Link>
          <Link to="/instructors">Coaches</Link>
        </nav>
        <p className="m">© {year} SwimMatch · Dubai · Abu Dhabi · Sharjah</p>
      </div>
    </footer>
  );
}

function AppLayout() {
  const navigation = useNavigation();
  const loading = navigation.state === "loading";
  const { pathname } = useLocation();
  const { user } = useAuth();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  if (!user && pathname !== "/login") {
    return <Navigate to="/login" replace />;
  }

  if (pathname === "/login") {
    return (
      <>
        <SwimmerDiveInCursor />
        <main className="page">
          <Outlet />
        </main>
      </>
    );
  }

  return (
    <BookingProvider>
      <SwimmerDiveInCursor />
      {loading && <div className="rope loading-bar" role="progressbar" aria-label="Loading page" />}
      <Navbar />
      <main className="page" aria-busy={loading}>
        <Outlet />
      </main>
      {pathname === "/" ? <BigFooter role={user.role} /> : <CompactFooter role={user.role} />}
    </BookingProvider>
  );
}

export default AppLayout;