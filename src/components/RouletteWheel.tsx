"use client";

import { useEffect, useRef, useState } from "react";

const COLORS = [
  "#E63946",
  "#F4A261",
  "#E9C46A",
  "#2A9D8F",
  "#3D5A80",
  "#8AB17D",
  "#BC6C25",
  "#6D597A",
  "#B5838D",
  "#457B9D",
  "#9D4EDD",
  "#D62828",
];

const SIZE = 300;
const CENTER = SIZE / 2;
const RADIUS = SIZE / 2 - 4;

const EMPTY_ITEMS: Item[] = [];

function point(angleDeg: number, radius: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: CENTER + radius * Math.sin(rad),
    y: CENTER - radius * Math.cos(rad),
  };
}

function truncate(title: string, max = 14) {
  return title.length > max ? `${title.slice(0, max - 1)}…` : title;
}

type Item = { id: string | number; title: string };

export default function RouletteWheel({
  items,
  onSpinEnd,
  isSpinning: externalSpinning,
  onSpinStart,
}: {
  items?: Item[];
  onSpinEnd: (selected: Item) => void;
  isSpinning: boolean;
  onSpinStart: () => void;
}) {
  const safeItems = items ?? EMPTY_ITEMS;
  const [rotation, setRotation] = useState(0);
  const [selected, setSelected] = useState<Item | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const slice = safeItems.length > 0 ? 360 / safeItems.length : 0;

  const spin = () => {
    if (safeItems.length === 0 || externalSpinning) return;

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    onSpinStart();

    const index = Math.floor(Math.random() * safeItems.length);
    const chosen = safeItems[index];

    const currentRotation = rotation % 360;
    const targetRotation =
      rotation + 360 * 5 + (360 - currentRotation) - index * slice - slice / 2;

    setRotation(targetRotation);
    setSelected(chosen);

    timeoutRef.current = setTimeout(() => {
      onSpinEnd(chosen);
    }, 3000);
  };

  useEffect(() => {
    setSelected(null);
  }, [safeItems]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  if (safeItems.length === 0) {
    return (
      <div className="flex h-[300px] items-center justify-center rounded-2xl border border-dashed border-[var(--border)] text-center text-sm text-[var(--text)]/50">
        Add shows to spin the wheel
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative" style={{ width: SIZE, height: SIZE }}>
        <div
          className="absolute -top-2 left-1/2 z-10 -translate-x-1/2"
          style={{ filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.4))" }}
        >
          <div
            className="h-0 w-0 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent"
            style={{ borderTopColor: "var(--accent)" }}
          />
        </div>

        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="rounded-full border-2 border-[var(--border)] shadow-2xl"
          style={{
            transform: `rotate(${rotation}deg)`,
            transformOrigin: `${CENTER}px ${CENTER}px`,
            transition: externalSpinning
              ? "transform 3000ms cubic-bezier(0.33, 1, 0.68, 1)"
              : "none",
            background: "#111",
          }}
        >
          <circle cx={CENTER} cy={CENTER} r={RADIUS} fill="#1a1a1a" />

          {safeItems.map((item, i) => {
            const a0 = i * slice;
            const a1 = (i + 1) * slice;
            const mid = a0 + slice / 2;

            const p0 = point(a0, RADIUS);
            const p1 = point(a1, RADIUS);
            const largeArc = a1 - a0 > 180 ? 1 : 0;

            const d = `M ${CENTER} ${CENTER} L ${p0.x} ${p0.y} A ${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${p1.x} ${p1.y} Z`;

            const textPoint = point(mid, RADIUS * 0.62);
            const upsideDown = mid > 90 && mid < 270;
            const textRotation = upsideDown ? mid + 180 : mid;

            return (
              <g key={item.id}>
                <path
                  d={d}
                  fill={COLORS[i % COLORS.length]}
                  stroke="#222"
                  strokeWidth={1.5}
                />
                <text
                  x={textPoint.x}
                  y={textPoint.y}
                  fill="#fff"
                  fontSize={12}
                  fontWeight={600}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  style={{
                    transform: `rotate(${textRotation}deg)`,
                    transformOrigin: `${textPoint.x}px ${textPoint.y}px`,
                    textShadow: "0 1px 3px rgba(0,0,0,0.5)",
                  }}
                >
                  {truncate(item.title)}
                </text>
              </g>
            );
          })}

          <circle
            cx={CENTER}
            cy={CENTER}
            r={16}
            fill="#000"
            stroke="#444"
            strokeWidth={2}
          />
        </svg>
      </div>

      <button
        type="button"
        onClick={spin}
        disabled={safeItems.length === 0 || externalSpinning}
        className="rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-medium text-[var(--text)] shadow-md transition-all hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 hover:shadow-lg"
      >
        {externalSpinning ? "Spinning..." : "🎰 Spin"}
      </button>

      {selected && !externalSpinning ? (
        <div className="mt-2 animate-fade-in text-sm font-display italic">
          Winner: <span className="text-[var(--accent)]">{selected.title}</span>
        </div>
      ) : null}
    </div>
  );
}
