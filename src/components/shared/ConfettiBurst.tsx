import React, { useEffect, useRef } from 'react';
import { PartyPopper } from 'lucide-react';

interface ConfettiBurstProps {
  triggerId: number | null;
  message: string;
  onComplete?: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vr: number;
  tilt: number;
  shape: 'rect' | 'circle' | 'ribbon';
  alpha: number;
}

const COLORS = [
  '#ec4899',
  '#a855f7',
  '#38bdf8',
  '#10b981',
  '#f59e0b',
  '#fb7185',
  '#facc15',
  '#6366f1',
  '#2dd4bf',
];

export const ConfettiBurst: React.FC<ConfettiBurstProps> = ({
  triggerId,
  message,
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!triggerId) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: Particle[] = [];
    const w = window.innerWidth;
    const h = window.innerHeight;

    const spawnBurst = (originX: number, originY: number, angleBase: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = angleBase + (Math.random() - 0.5) * 1.15;
        const speed = 7 + Math.random() * 11;
        const r = Math.random();
        particles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (2 + Math.random() * 3),
          size: 6 + Math.random() * 6,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          rotation: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.25,
          tilt: Math.random() * Math.PI,
          shape: r < 0.5 ? 'rect' : r < 0.8 ? 'ribbon' : 'circle',
          alpha: 1,
        });
      }
    };

    // Celebratory cannons from bottom-left, bottom-right, and top-center
    spawnBurst(w * 0.12, h * 0.72, -Math.PI * 0.32, 65);
    spawnBurst(w * 0.88, h * 0.72, -Math.PI * 0.68, 65);
    spawnBurst(w * 0.5, h * 0.15, Math.PI * 0.5, 45);

    let frameId = 0;
    const startTime = performance.now();
    const duration = 3600;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, w, h);

      let alive = 0;
      for (const p of particles) {
        p.vy += 0.24; // gravity
        p.vx *= 0.992; // gentle air drag
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vr;
        p.tilt += 0.08;

        if (elapsed > duration * 0.65) {
          p.alpha = Math.max(0, 1 - (elapsed - duration * 0.65) / (duration * 0.35));
        }

        if (p.alpha > 0.02 && p.y < h + 40) {
          alive++;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;

          if (p.shape === 'circle') {
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.shape === 'ribbon') {
            ctx.scale(1, Math.cos(p.tilt));
            ctx.fillRect(-p.size * 0.8, -p.size * 0.28, p.size * 1.6, p.size * 0.56);
          } else {
            ctx.scale(1, Math.max(0.25, Math.abs(Math.cos(p.tilt))));
            ctx.fillRect(-p.size * 0.5, -p.size * 0.4, p.size, p.size * 0.8);
          }
          ctx.restore();
        }
      }

      if (elapsed < duration && alive > 0) {
        frameId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, w, h);
        onComplete?.();
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
    };
  }, [triggerId, onComplete]);

  if (!triggerId) return null;

  return (
    <div
      className="fixed inset-0 z-[100] pointer-events-none flex items-start justify-center pt-6 px-4"
      aria-live="polite"
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div className="relative z-10 inline-flex items-center gap-2.5 rounded-2xl bg-white/95 backdrop-blur-md border border-[#f5d0fe] px-4 py-2.5 shadow-[0_12px_32px_-8px_rgba(168,85,247,0.35)] text-sm font-bold text-[#4a1d6b] animate-bounce">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#ec4899] to-[#a855f7] text-white">
          <PartyPopper className="w-4 h-4" />
        </span>
        <span>{message}</span>
      </div>
    </div>
  );
};
