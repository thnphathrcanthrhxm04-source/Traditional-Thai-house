import React from 'react';

interface NightFairSceneProps {
  compact?: boolean;
}

export const NightFairScene: React.FC<NightFairSceneProps> = ({ compact = false }) => {
  const flagColors = ['#DC2626', '#F59E0B', '#10B981', '#2563EB', '#EC4899', '#FBBF24'];

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden select-none z-0" aria-hidden="true">
      {/* Deep twilight indigo sky gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 90% 65% at 50% 15%, #1D2542 0%, #101526 52%, #090B12 100%)',
        }}
      />

      {/* Soft warm horizon glow from temple fair bulbs */}
      <div
        className="absolute inset-x-0 bottom-0 h-[55%]"
        style={{
          background:
            'radial-gradient(ellipse 75% 60% at 50% 85%, rgba(245, 158, 11, 0.14) 0%, rgba(180, 83, 9, 0.05) 48%, transparent 80%)',
        }}
      />

      {/* Night stars & sky lanterns */}
      <svg
        viewBox="0 0 1440 600"
        preserveAspectRatio="xMidYMin slice"
        className="absolute inset-x-0 top-0 w-full h-[580px] opacity-80"
      >
        <defs>
          <radialGradient id="lanternGlow" cx="50%" cy="55%" r="50%">
            <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#D97706" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="chediGold" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FCD34D" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#78350F" stopOpacity="0.12" />
          </linearGradient>
        </defs>

        {/* Subtle stars */}
        {[
          [110, 65, 1.5],
          [240, 42, 1.2],
          [380, 95, 1.6],
          [520, 48, 1.1],
          [690, 72, 1.8],
          [840, 38, 1.4],
          [990, 88, 1.3],
          [1160, 52, 1.7],
          [1310, 78, 1.3],
          [175, 130, 1.1],
          [1250, 140, 1.2],
        ].map(([cx, cy, r], i) => (
          <circle key={i} cx={cx} cy={cy} r={r} fill="#FDE68A" opacity={0.45 + (i % 3) * 0.15} />
        ))}

        {/* Crescent moon */}
        <path
          d="M 1220 90 A 26 26 0 1 1 1196 62 A 20 20 0 1 0 1220 90 Z"
          fill="#FDE68A"
          opacity="0.75"
        />

        {/* Floating sky lanterns (โคมลอย) */}
        {[
          { x: 220, y: 120, s: 0.85 },
          { x: 430, y: 78, s: 0.62 },
          { x: 910, y: 105, s: 0.78 },
          { x: 1070, y: 155, s: 0.55 },
        ].map((l, idx) => (
          <g key={idx} transform={`translate(${l.x}, ${l.y}) scale(${l.s})`} className="animate-float">
            <circle cx="0" cy="4" r="24" fill="url(#lanternGlow)" />
            <path d="M -9 -14 L 9 -14 L 12 8 L 6 14 L -6 14 L -12 8 Z" fill="#F59E0B" opacity="0.88" />
            <ellipse cx="0" cy="14" rx="5" ry="2" fill="#FEF3C7" />
          </g>
        ))}

        {/* Distant Temple Chedi & Ubosot Roof Silhouettes */}
        <g transform="translate(880, 290)" opacity="0.9">
          {/* Chedi spire */}
          <path
            d="M 120 -130 L 124 -85 L 136 -55 L 152 -20 L 166 20 L 178 48 L 62 48 L 74 20 L 88 -20 L 104 -55 L 116 -85 Z"
            fill="url(#chediGold)"
            stroke="#F59E0B"
            strokeOpacity="0.22"
          />
          {/* Ubosot multi-tier roof */}
          <path
            d="M -30 48 L 40 -12 L 105 48 Z"
            fill="#14182B"
            stroke="#F59E0B"
            strokeOpacity="0.15"
          />
          <path d="M 38 -24 L 40 -12 L 45 -18" stroke="#FBBF24" strokeOpacity="0.4" strokeWidth="2" fill="none" />
        </g>

        {/* Traditional Thai Teak House (เรือนไทยไม้สัก) Silhouette on Left */}
        {!compact && (
          <g transform="translate(70, 250)" opacity="0.92">
            {/* Steep Thai gable roof with Chofa & Bai Raka */}
            <path d="M 45 75 L 135 -18 L 225 75 Z" fill="#18120F" stroke="#D97706" strokeOpacity="0.25" />
            <path d="M 128 -28 L 135 -18 L 143 -26" stroke="#F59E0B" strokeOpacity="0.45" strokeWidth="2.5" fill="none" />
            <path d="M 185 82 L 265 10 L 345 82 Z" fill="#130E0C" stroke="#D97706" strokeOpacity="0.2" />
            {/* Wooden body & stilts */}
            <rect x="65" y="75" width="140" height="75" fill="#1B1410" stroke="#92400E" strokeOpacity="0.25" />
            <rect x="205" y="82" width="120" height="68" fill="#16100D" stroke="#92400E" strokeOpacity="0.2" />
            {/* Warm glowing Thai windows */}
            <rect x="92" y="95" width="22" height="32" rx="1" fill="#F59E0B" fillOpacity="0.42" />
            <rect x="156" y="95" width="22" height="32" rx="1" fill="#F59E0B" fillOpacity="0.38" />
            <rect x="248" y="100" width="26" height="30" rx="1" fill="#FBBF24" fillOpacity="0.3" />
            {/* Stilts */}
            <rect x="75" y="150" width="8" height="45" fill="#120D0A" />
            <rect x="132" y="150" width="8" height="45" fill="#120D0A" />
            <rect x="190" y="150" width="8" height="45" fill="#120D0A" />
            <rect x="308" y="150" width="8" height="45" fill="#120D0A" />
          </g>
        )}

        {/* String of Temple Fair Triangular Flags (ธงราว) & Warm Light Bulbs */}
        <path
          d="M 0 36 Q 360 112 720 48 T 1440 42"
          fill="none"
          stroke="#4B3B2B"
          strokeWidth="2"
        />
        {Array.from({ length: 24 }).map((_, i) => {
          const t = i / 23;
          const x = t * 1440;
          const y = 38 + Math.sin(t * Math.PI * 2) * 28 + Math.sin(t * Math.PI) * 16;
          const color = flagColors[i % flagColors.length];
          return (
            <g key={i} transform={`translate(${x}, ${y})`}>
              <polygon points="-10,0 10,0 0,20" fill={color} opacity="0.82" />
              {i % 2 === 0 && (
                <>
                  <circle cx="0" cy="-2" r="8" fill="#FDE68A" opacity="0.22" />
                  <circle cx="0" cy="-2" r="3" fill="#FEF3C7" opacity="0.95" />
                </>
              )}
            </g>
          );
        })}
      </svg>

      {/* Soft drifting night mist at ground level */}
      <div
        className="absolute inset-x-0 bottom-0 h-40"
        style={{
          background:
            'linear-gradient(to top, #090B12 0%, rgba(16, 20, 32, 0.72) 45%, transparent 100%)',
        }}
      />
    </div>
  );
};
