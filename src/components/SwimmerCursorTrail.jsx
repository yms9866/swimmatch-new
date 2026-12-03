import { useEffect, useRef } from "react";

export default function SwimmerCursorTrail() {
  const canvasRef = useRef(null);

  useEffect(() => {
    // Skip on touch-only devices or reduced-motion preference
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isCoarse = window.matchMedia("(pointer: coarse)").matches;
    if (prefersReduced || isCoarse) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    // Swimmer physics state
    const swimmer = {
      x: width / 2,
      y: height / 2,
      angle: 0,
      strokePhase: 0,
      speed: 0,
      active: false,
    };

    const mouse = { x: width / 2, y: height / 2 };
    const ripples = [];
    const bubbles = [];
    let lastBubbleTime = 0;

    const handleMouseMove = (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      swimmer.active = true;
    };
    window.addEventListener("mousemove", handleMouseMove, { passive: true });

    let animId;

    const drawSwimmer = (x, y, angle, phase, speed) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);

      // Subtle water wake glow under swimmer
      const wake = ctx.createRadialGradient(-6, 0, 2, -6, 0, 22);
      wake.addColorStop(0, "rgba(0, 194, 203, 0.28)");
      wake.addColorStop(1, "rgba(0, 194, 203, 0)");
      ctx.fillStyle = wake;
      ctx.beginPath();
      ctx.arc(-6, 0, 22, 0, Math.PI * 2);
      ctx.fill();

      // Kicking legs (alternating flutter kick)
      const kick1 = Math.sin(phase * 2) * 3.5;
      const kick2 = Math.cos(phase * 2) * 3.5;

      ctx.strokeStyle = "#04263A";
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";

      // Left & right legs
      ctx.beginPath();
      ctx.moveTo(-6, -2);
      ctx.lineTo(-17, -3 + kick1);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-6, 2);
      ctx.lineTo(-17, 3 + kick2);
      ctx.stroke();

      // Torso (swimsuit / rashguard in deep navy)
      ctx.fillStyle = "#04263A";
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Freestyle arms (alternating front crawl)
      const armLeft = Math.sin(phase);
      const armRight = Math.sin(phase + Math.PI);

      // Left arm
      ctx.strokeStyle = "#F4A261";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(4, -3.5);
      ctx.quadraticCurveTo(
        4 + armLeft * 6,
        -8 - Math.max(0, armLeft) * 3,
        6 + armLeft * 9,
        -4 + armLeft * 2
      );
      ctx.stroke();

      // Right arm
      ctx.beginPath();
      ctx.moveTo(4, 3.5);
      ctx.quadraticCurveTo(
        4 + armRight * 6,
        8 + Math.max(0, armRight) * 3,
        6 + armRight * 9,
        4 - armRight * 2
      );
      ctx.stroke();

      // Head + bright chlorine/sun swim cap
      ctx.fillStyle = "#E4FF5C";
      ctx.beginPath();
      ctx.arc(10, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#04263A";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Goggles
      ctx.fillStyle = "#00C2CB";
      ctx.fillRect(11.8, -2.5, 2, 5);

      ctx.restore();
    };

    const render = (now) => {
      ctx.clearRect(0, 0, width, height);

      if (swimmer.active) {
        const dx = mouse.x - swimmer.x;
        const dy = mouse.y - swimmer.y;
        const dist = Math.hypot(dx, dy);

        // Smoothly follow behind the cursor
        const ease = 0.11;
        swimmer.x += dx * ease;
        swimmer.y += dy * ease;
        swimmer.speed = dist * ease;

        // Smoothly turn toward cursor direction
        if (dist > 2) {
          const targetAngle = Math.atan2(dy, dx);
          let diff = targetAngle - swimmer.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          swimmer.angle += diff * 0.16;
        }

        // Advance stroke animation faster when moving, gentle idle float when stopped
        swimmer.strokePhase += 0.08 + Math.min(swimmer.speed * 0.035, 0.35);

        // Spawn bubbles & ripples while swimming
        if (swimmer.speed > 0.6 && now - lastBubbleTime > 45) {
          lastBubbleTime = now;
          const tailX = swimmer.x - Math.cos(swimmer.angle) * 16;
          const tailY = swimmer.y - Math.sin(swimmer.angle) * 16;

          bubbles.push({
            x: tailX + (Math.random() - 0.5) * 8,
            y: tailY + (Math.random() - 0.5) * 8,
            r: 1.5 + Math.random() * 2.5,
            vx: -Math.cos(swimmer.angle) * (0.4 + Math.random() * 0.6) + (Math.random() - 0.5) * 0.5,
            vy: -Math.sin(swimmer.angle) * (0.4 + Math.random() * 0.6) - 0.3,
            alpha: 0.75,
          });

          if (Math.random() > 0.55) {
            ripples.push({
              x: swimmer.x,
              y: swimmer.y,
              r: 4,
              maxR: 26 + Math.random() * 12,
              alpha: 0.45,
            });
          }
        }
      }

      // Draw & update water ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 0.75;
        rp.alpha -= 0.014;
        if (rp.alpha <= 0 || rp.r >= rp.maxR) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(0, 194, 203, ${rp.alpha})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw & update bubbles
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
        drawSwimmer(swimmer.x, swimmer.y, swimmer.angle, swimmer.strokePhase, swimmer.speed);
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  return (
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
  );
}