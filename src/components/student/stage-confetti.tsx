"use client";

import * as React from "react";

const COLORS = ["#ff4500", "#18181b", "#f59e0b", "#14b8a6", "#8b5cf6", "#fb7185"];

type Piece = {
  id: number;
  left: number;
  delay: number;
  duration: number;
  dx: number;
  rot: number;
  w: number;
  h: number;
  color: string;
  radius: string;
};

function burst(): Piece[] {
  return Array.from({ length: 42 }, (_, id) => {
    const slim = id % 3 === 0;
    const dot = id % 5 === 0;
    return {
      id,
      left: 18 + Math.random() * 64,
      delay: Math.random() * 0.18,
      duration: 1.35 + Math.random() * 0.7,
      dx: (Math.random() - 0.5) * 180,
      rot: (Math.random() - 0.5) * 540,
      w: dot ? 6 : slim ? 4 : 7,
      h: dot ? 6 : slim ? 11 : 5,
      color: COLORS[id % COLORS.length],
      radius: dot ? "50%" : "1px",
    };
  });
}

export function StageConfetti() {
  const [pieces, setPieces] = React.useState<Piece[] | null>(null);

  React.useEffect(() => {
    let timer = 0;
    const onCelebrate = () => {
      setPieces(burst());
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setPieces(null), 2300);
    };
    window.addEventListener("aa-celebrate", onCelebrate);
    return () => {
      window.removeEventListener("aa-celebrate", onCelebrate);
      window.clearTimeout(timer);
    };
  }, []);

  if (!pieces) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden" aria-hidden>
      <style>{`
        @keyframes aa-confetti-fall {
          0% { transform: translate3d(0, -16px, 0) rotate(0deg); opacity: 0; }
          10% { opacity: 1; }
          100% { transform: translate3d(var(--dx), 72vh, 0) rotate(var(--rot)); opacity: 0; }
        }
      `}</style>
      {pieces.map((piece) => (
        <span
          key={piece.id}
          className="absolute top-8"
          style={{
            left: `${piece.left}%`,
            width: piece.w,
            height: piece.h,
            background: piece.color,
            borderRadius: piece.radius,
            animation: `aa-confetti-fall ${piece.duration}s cubic-bezier(.2,.7,.3,1) ${piece.delay}s both`,
            ["--dx" as string]: `${piece.dx}px`,
            ["--rot" as string]: `${piece.rot}deg`,
          }}
        />
      ))}
    </div>
  );
}

export function celebrateStage(stageName: string) {
  window.dispatchEvent(new CustomEvent("aa-celebrate", { detail: { stage: stageName } }));
}
