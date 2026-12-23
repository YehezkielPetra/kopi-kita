import React from "react";
import { Check, Coffee, Coins, Flame, QrCode, Sparkles } from "lucide-react";

export const SlushMarquee: React.FC = () => {
  const items = [
    "KOPI KITA KEMANG",
    "SINGLE ORIGIN GAYO & GARUT",
    "DINE IN & TAKE AWAY",
    "QRIS · GOPAY · OVO · DANA · SHOPEEPAY · BCA VA",
    "OPEN DAILY 07.00–22.00 WIB",
  ];

  return (
    <div
      className="w-full overflow-hidden border-y border-black bg-black py-2 text-white"
      aria-label="Shop announcements"
    >
      <div className="slush-marquee-track">
        {[0, 1].map((dup) => (
          <div key={dup} className="flex shrink-0 items-center">
            {items.map((text, idx) => (
              <span
                key={`${dup}-${idx}`}
                className="slush-label mx-6 inline-flex items-center gap-6 whitespace-nowrap text-[12px]"
              >
                <span>{text}</span>
                <span
                  className="inline-block h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: "#ffd731" }}
                  aria-hidden="true"
                />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

export const SlushRibbonHero: React.FC = () => {
  return (
    <svg
      viewBox="0 0 1440 460"
      fill="none"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <filter id="slush-grain-hero" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" result="noise" />
          <feColorMatrix type="saturate" values="0" in="noise" result="grayNoise" />
          <feBlend in="SourceGraphic" in2="grayNoise" mode="soft-light" />
        </filter>
      </defs>
      {/* Inflatable tubular 3D Electric Blue ribbon wrapping behind display type */}
      <g filter="url(#slush-grain-hero)">
        {/* Outer black contour */}
        <path
          d="M-80 350 C 160 110, 420 430, 720 220 C 980 40, 1220 340, 1520 120"
          stroke="#000000"
          strokeWidth="126"
          strokeLinecap="round"
        />
        {/* Electric Blue core tube */}
        <path
          d="M-80 350 C 160 110, 420 430, 720 220 C 980 40, 1220 340, 1520 120"
          stroke="#4da2ff"
          strokeWidth="122"
          strokeLinecap="round"
        />
        {/* Sculptural inflated rim highlight */}
        <path
          d="M-80 322 C 160 82, 420 402, 720 192 C 980 12, 1220 312, 1520 92"
          stroke="#7bc0ff"
          strokeWidth="22"
          strokeLinecap="round"
          opacity="0.7"
        />
        {/* Lower tubular shadow crease */}
        <path
          d="M-80 384 C 160 144, 420 464, 720 254 C 980 74, 1220 374, 1520 154"
          stroke="#2b7de0"
          strokeWidth="18"
          strokeLinecap="round"
          opacity="0.55"
        />
      </g>
    </svg>
  );
};

export const SlushRibbonBand: React.FC = () => {
  return (
    <svg
      viewBox="0 0 1440 260"
      fill="none"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-x-0 top-0 h-56 w-full"
      aria-hidden="true"
    >
      <path
        d="M-60 90 C 260 210, 620 -10, 980 120 C 1180 190, 1340 70, 1520 40"
        stroke="#000000"
        strokeWidth="86"
        strokeLinecap="round"
      />
      <path
        d="M-60 90 C 260 210, 620 -10, 980 120 C 1180 190, 1340 70, 1520 40"
        stroke="#4da2ff"
        strokeWidth="82"
        strokeLinecap="round"
      />
      <path
        d="M-60 72 C 260 192, 620 -28, 980 102 C 1180 172, 1340 52, 1520 22"
        stroke="#7bc0ff"
        strokeWidth="14"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
};

interface StickerProps {
  variant: "ember" | "sunburst" | "mint" | "violet" | "lavender";
  label: string;
  rotate?: string;
  className?: string;
}

export const SlushSticker: React.FC<StickerProps> = ({
  variant,
  label,
  rotate = "-6deg",
  className = "",
}) => {
  const styles: Record<
    StickerProps["variant"],
    { bg: string; text: string; icon: React.ReactNode }
  > = {
    ember: {
      bg: "#fb4903",
      text: "#ffffff",
      icon: <Flame size={18} strokeWidth={2} />,
    },
    sunburst: {
      bg: "#ffd731",
      text: "#000000",
      icon: <Coins size={18} strokeWidth={2} />,
    },
    mint: {
      bg: "#55db9c",
      text: "#000000",
      icon: <Check size={18} strokeWidth={2.2} />,
    },
    violet: {
      bg: "#5c4ade",
      text: "#ffffff",
      icon: <QrCode size={18} strokeWidth={2} />,
    },
    lavender: {
      bg: "#e9ccff",
      text: "#000000",
      icon: <Coffee size={18} strokeWidth={2} />,
    },
  };

  const s = styles[variant];
  return (
    <div className={`kk-sticker-arc inline-block ${className}`}>
      <div
        className="slush-sticker inline-flex items-center gap-2 px-3.5 py-2 select-none"
        style={{
          backgroundColor: s.bg,
          color: s.text,
          transform: `rotate(${rotate})`,
        }}
      >
        {s.icon}
        <span className="slush-label text-xs">{label}</span>
      </div>
    </div>
  );
};

export const StickerIconBadge: React.FC<{ bg: string; fg?: string }> = ({
  bg,
  fg = "#000000",
}) => (
  <span
    className="inline-flex h-8 w-8 items-center justify-center rounded-2xl border border-black"
    style={{ backgroundColor: bg, color: fg }}
  >
    <Sparkles size={15} strokeWidth={2} />
  </span>
);
