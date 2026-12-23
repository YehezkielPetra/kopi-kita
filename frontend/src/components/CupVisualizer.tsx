import React from "react";

interface CupVisualizerProps {
  drinkType: string;
  size?: string;
  temperature?: string | null;
  iceLevel?: string | null;
  sugarLevel?: string | null;
  milk?: string | null;
  hasSeaSaltCream?: boolean;
  hasExtraShot?: boolean;
  squashKey?: number;
  compact?: boolean;
}

const DRINK_PALETTES: Record<
  string,
  { body: string; top: string; syrup: string; crema: string }
> = {
  aren: {
    body: "#d7b899",
    top: "#6b3e26",
    syrup: "#7b3a17",
    crema: "#c78e59",
  },
  pandan: {
    body: "#c7d4b6",
    top: "#6e472b",
    syrup: "#4c6f46",
    crema: "#b88a5d",
  },
  latte: {
    body: "#dec7ad",
    top: "#8a5a3a",
    syrup: "#8b5228",
    crema: "#e8d7c3",
  },
  americano: {
    body: "#3d2518",
    top: "#26150d",
    syrup: "#5c2e14",
    crema: "#9b643b",
  },
  filter: {
    body: "#6a2e20",
    top: "#4a1e15",
    syrup: "#5c2e14",
    crema: "#8f4a32",
  },
  matcha: {
    body: "#d9dfd0",
    top: "#547647",
    syrup: "#3e5c34",
    crema: "#759665",
  },
  chocolate: {
    body: "#5b3725",
    top: "#3e2316",
    syrup: "#2d180e",
    crema: "#7f523a",
  },
};

export const CupVisualizer: React.FC<CupVisualizerProps> = ({
  drinkType,
  size = "regular",
  temperature = "iced",
  iceLevel = "normal",
  sugarLevel = "normal",
  milk = "fresh-milk",
  hasSeaSaltCream = false,
  hasExtraShot = false,
  squashKey = 0,
  compact = false,
}) => {
  if (drinkType === "pastry") {
    return (
      <div
        key={squashKey}
        className={`kk-cup-squash flex items-center justify-center ${
          compact ? "h-24 w-24" : "h-44 w-44"
        }`}
      >
        <svg viewBox="0 0 160 140" className="h-full w-full" aria-hidden="true">
          <ellipse cx="80" cy="112" rx="58" ry="14" fill="#e7dfd2" />
          <ellipse
            cx="80"
            cy="108"
            rx="54"
            ry="11"
            fill="#fdfbf7"
            stroke="rgba(31,27,22,0.12)"
            strokeWidth="1.2"
          />
          <path
            d="M36 96 C42 64, 62 52, 80 52 C98 52, 118 64, 124 96 C112 104, 48 104, 36 96 Z"
            fill="#b67d43"
          />
          <path
            d="M46 92 C54 68, 66 58, 80 58 C94 58, 106 68, 114 92"
            fill="none"
            stroke="#8a5724"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.55"
          />
          <path
            d="M58 89 C64 72, 72 64, 80 64 C88 64, 96 72, 102 89"
            fill="none"
            stroke="#d9a566"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.7"
          />
        </svg>
      </div>
    );
  }

  const palette = DRINK_PALETTES[drinkType] ?? DRINK_PALETTES.latte;
  const isHot = temperature === "hot";
  const isLarge = size === "large";

  // Milk tint adjustment for Secondary Action visual feedback
  let bodyColor = palette.body;
  if (milk === "oat-milk" && drinkType !== "americano" && drinkType !== "filter") {
    bodyColor = "#e1cfb8";
  } else if (milk === "almond-milk" && drinkType !== "americano" && drinkType !== "filter") {
    bodyColor = "#e7d9c6";
  } else if (milk === "soy-milk" && drinkType !== "americano" && drinkType !== "filter") {
    bodyColor = "#e5d7be";
  }

  // Sugar layer height (bottom caramel / palm sugar band)
  const sugarHeight =
    sugarLevel === "0"
      ? 0
      : sugarLevel === "25"
        ? 8
        : sugarLevel === "50"
          ? 14
          : 20;

  // Ice cubes count for Secondary Action
  const iceCount = isHot
    ? 0
    : iceLevel === "no-ice"
      ? 0
      : iceLevel === "less-ice"
        ? 2
        : iceLevel === "extra-ice"
          ? 5
          : 3;

  const cupScaleY = isLarge ? 1.07 : 0.96;
  const cupScaleX = isLarge ? 1.04 : 0.97;

  const iceCoords = [
    { x: 54, y: 60, rot: -12, delay: "0ms" },
    { x: 78, y: 56, rot: 9, delay: "55ms" },
    { x: 66, y: 74, rot: -5, delay: "110ms" },
    { x: 92, y: 72, rot: 14, delay: "150ms" },
    { x: 48, y: 78, rot: 7, delay: "190ms" },
  ].slice(0, iceCount);

  return (
    <div
      key={`${squashKey}-${size}-${temperature}`}
      className={`kk-cup-squash flex items-center justify-center ${
        compact ? "h-24 w-24" : "h-48 w-48"
      }`}
    >
      <svg
        viewBox="0 0 160 180"
        className="h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <clipPath id={`cup-clip-${drinkType}-${compact ? "s" : "l"}`}>
            <path d="M40 42 L120 42 L108 150 Q107 156 101 156 L59 156 Q53 156 52 150 Z" />
          </clipPath>
        </defs>

        {/* Ground contact shadow */}
        <ellipse cx="80" cy="162" rx={isLarge ? 38 : 33} ry="6" fill="rgba(31,27,22,0.11)" />

        <g
          style={{
            transform: `scale(${cupScaleX}, ${cupScaleY})`,
            transformOrigin: "80px 158px",
            transition: "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {/* Hot cup steam wisps (Secondary Action) */}
          {isHot && (
            <g key={`steam-${squashKey}`}>
              <path
                className="kk-steam-wisp"
                style={{ animationDelay: "40ms" }}
                d="M64 34 Q60 22 66 12"
                fill="none"
                stroke="#8b7e70"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                className="kk-steam-wisp"
                style={{ animationDelay: "120ms" }}
                d="M80 30 Q84 18 78 6"
                fill="none"
                stroke="#8b7e70"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                className="kk-steam-wisp"
                style={{ animationDelay: "200ms" }}
                d="M96 34 Q92 22 98 13"
                fill="none"
                stroke="#8b7e70"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* Cup interior fill */}
          {isHot ? (
            <>
              {/* Ceramic hot cup */}
              <path
                d="M40 42 L120 42 L108 150 Q107 156 101 156 L59 156 Q53 156 52 150 Z"
                fill="#fdfbf7"
                stroke="rgba(31,27,22,0.18)"
                strokeWidth="1.5"
              />
              {/* Kraft sleeve */}
              <path
                d="M44 74 L116 74 L111 124 L49 124 Z"
                fill="#d9c6ad"
                stroke="rgba(31,27,22,0.1)"
                strokeWidth="1"
              />
              {/* Minimal Kopi Kita wordmark stamp on sleeve */}
              <circle cx="80" cy="99" r="11" fill="none" stroke="#5e4938" strokeWidth="1.2" opacity="0.65" />
              <circle cx="80" cy="99" r="3" fill="#9a4822" />
              {/* Hot lid */}
              <rect
                x="35"
                y="34"
                width="90"
                height="9"
                rx="4"
                fill="#2b241d"
              />
              <path d="M44 34 L50 26 L110 26 L116 34 Z" fill="#3a3128" />
            </>
          ) : (
            <>
              {/* Clear iced cup layers */}
              <g clipPath={`url(#cup-clip-${drinkType}-${compact ? "s" : "l"})`}>
                {/* Base milk / coffee body */}
                <rect
                  x="36"
                  y="44"
                  width="88"
                  height="116"
                  fill={bodyColor}
                  style={{ transition: "fill 260ms cubic-bezier(0.22, 1, 0.36, 1)" }}
                />

                {/* Top espresso / matcha pour layer */}
                <rect
                  x="36"
                  y="44"
                  width="88"
                  height={hasExtraShot ? 44 : 30}
                  fill={palette.top}
                  opacity="0.88"
                  style={{ transition: "height 260ms cubic-bezier(0.22, 1, 0.36, 1)" }}
                />

                {/* Optional sea salt cream cap */}
                {hasSeaSaltCream && (
                  <rect
                    x="36"
                    y="42"
                    width="88"
                    height="14"
                    fill="#f8f4ec"
                    opacity="0.96"
                  />
                )}

                {/* Gula aren / sugar syrup layer at bottom */}
                {sugarHeight > 0 && (
                  <rect
                    x="36"
                    y={156 - sugarHeight}
                    width="88"
                    height={sugarHeight}
                    fill={palette.syrup}
                    opacity="0.85"
                    style={{
                      transition: "y 260ms cubic-bezier(0.22, 1, 0.36, 1), height 260ms cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                  />
                )}

                {/* Ice cubes with Secondary Action staggered drop */}
                {iceCoords.map((cube, idx) => (
                  <rect
                    key={`${iceLevel}-${idx}`}
                    className="kk-ice-drop"
                    style={{ animationDelay: cube.delay }}
                    x={cube.x}
                    y={cube.y}
                    width="18"
                    height="18"
                    rx="4"
                    fill="rgba(253, 251, 247, 0.62)"
                    stroke="rgba(255, 255, 255, 0.78)"
                    strokeWidth="1.2"
                    transform={`rotate(${cube.rot} ${cube.x + 9} ${cube.y + 9})`}
                  />
                ))}
              </g>

              {/* Clear cup glass outline & highlight */}
              <path
                d="M40 42 L120 42 L108 150 Q107 156 101 156 L59 156 Q53 156 52 150 Z"
                fill="none"
                stroke="rgba(31,27,22,0.22)"
                strokeWidth="1.6"
              />
              <line
                x1="48"
                y1="54"
                x2="56"
                y2="144"
                stroke="rgba(255,255,255,0.45)"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              {/* Flat straw & rim */}
              <rect x="37" y="39" width="86" height="5" rx="2.5" fill="#fdfbf7" stroke="rgba(31,27,22,0.2)" strokeWidth="1" />
              <line
                x1="96"
                y1="14"
                x2="86"
                y2="41"
                stroke="#9a4822"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </>
          )}
        </g>
      </svg>
    </div>
  );
};
