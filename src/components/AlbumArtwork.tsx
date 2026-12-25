import React, { useId, useState } from 'react';

interface AlbumArtworkProps {
  variant: 'el-bueno' | 'eternamente';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showVinyl?: boolean;
  className?: string;
}

const COVER_IMAGES: Record<AlbumArtworkProps['variant'], { src: string; alt: string }> = {
  'el-bueno': {
    src: '/covers/el-bueno-y-el-malo.jpg',
    alt: 'Hermanos Gutiérrez — El Bueno Y El Malo (Official Album Cover)',
  },
  eternamente: {
    src: '/covers/eternamente.jpg',
    alt: 'Hermanos Gutiérrez — Eternamente (Official Album Cover)',
  },
};

const SIZE_CLASSES: Record<NonNullable<AlbumArtworkProps['size']>, string> = {
  xs: 'w-11 h-11',
  sm: 'w-16 h-16',
  md: 'w-32 h-32',
  lg: 'w-48 h-48 sm:w-56 sm:h-56',
  xl: 'w-56 h-56 sm:w-64 sm:h-64',
};

export const AlbumArtwork: React.FC<AlbumArtworkProps> = ({
  variant,
  size = 'lg',
  showVinyl = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const [imgFailed, setImgFailed] = useState(false);
  const isElBueno = variant === 'el-bueno';
  const cover = COVER_IMAGES[variant];

  return (
    <div
      className={`relative inline-flex items-center select-none ${
        showVinyl ? 'pr-[18%]' : ''
      } ${className}`}
    >
      {/* Protruding Grooved 12-inch Vinyl Disc */}
      {showVinyl && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-[4%] bottom-[4%] right-0 aspect-square rounded-full transition-all duration-700 ease-out transform translate-x-0 group-hover:translate-x-[18%] group-hover:rotate-[28deg] shadow-[0_14px_34px_rgba(0,0,0,0.75)]`}
        >
          <svg viewBox="0 0 200 200" className="w-full h-full">
            <defs>
              <radialGradient id={`${uid}-vinyl-sheen`} cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#302723" />
                <stop offset="35%" stopColor="#120e0d" />
                <stop offset="68%" stopColor="#1e1714" />
                <stop offset="100%" stopColor="#090706" />
              </radialGradient>
              <linearGradient id={`${uid}-vinyl-spec`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
                <stop offset="35%" stopColor="#ffffff" stopOpacity="0" />
                <stop offset="65%" stopColor="#f2be6b" stopOpacity="0" />
                <stop offset="100%" stopColor="#f2be6b" stopOpacity="0.14" />
              </linearGradient>
            </defs>
            <circle cx="100" cy="100" r="98" fill={`url(#${uid}-vinyl-sheen)`} stroke="#2a201b" strokeWidth="1.5" />
            {/* Concentric Grooves */}
            {[88, 82, 76, 70, 64, 58, 52, 46].map((r) => (
              <circle
                key={r}
                cx="100"
                cy="100"
                r={r}
                fill="none"
                stroke={r % 12 === 0 ? 'rgba(242,190,107,0.12)' : 'rgba(255,255,255,0.055)'}
                strokeWidth={r === 64 ? '1.2' : '0.65'}
              />
            ))}
            {/* Specular Light Reflection */}
            <circle cx="100" cy="100" r="95" fill={`url(#${uid}-vinyl-spec)`} />
            {/* Center Record Label */}
            <circle
              cx="100"
              cy="100"
              r="34"
              fill={isElBueno ? '#c85a2b' : '#2d7d72'}
              stroke="#f2be6b"
              strokeWidth="1.2"
            />
            <circle cx="100" cy="100" r="28" fill="none" stroke="#f4eadc" strokeOpacity="0.35" strokeWidth="0.6" />
            <text
              x="100"
              y="88"
              textAnchor="middle"
              fill="#f4eadc"
              fontSize="5.6"
              letterSpacing="1.6"
              fontFamily="serif"
              fontWeight="600"
            >
              SONIDO
            </text>
            <text
              x="100"
              y="115"
              textAnchor="middle"
              fill="#f2be6b"
              fontSize="4.8"
              letterSpacing="1.2"
              fontFamily="sans-serif"
            >
              33⅓ RPM
            </text>
            {/* Spindle Hole */}
            <circle cx="100" cy="100" r="5" fill="#0d0907" stroke="#f2be6b" strokeOpacity="0.5" strokeWidth="0.8" />
          </svg>
        </div>
      )}

      {/* Tactile Cardstock Sleeve */}
      <div
        className={`relative z-10 shrink-0 rounded-lg overflow-hidden shadow-[0_18px_40px_rgba(0,0,0,0.65)] ring-1 ring-[#f2be6b]/20 bg-[#120d0a] ${SIZE_CLASSES[size]}`}
      >
        {!imgFailed ? (
          <img
            src={cover.src}
            alt={cover.alt}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover select-none"
            draggable={false}
          />
        ) : isElBueno ? (
          <ElBuenoCoverSvg uid={uid} compact={size === 'xs' || size === 'sm'} />
        ) : (
          <EternamenteCoverSvg uid={uid} compact={size === 'xs' || size === 'sm'} />
        )}

        {/* Subtle tactile sleeve edge sheen & wear highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-lg"
          style={{
            background:
              'linear-gradient(135deg, rgba(255,244,225,0.14) 0%, rgba(255,255,255,0) 28%, rgba(0,0,0,0.22) 100%)',
            boxShadow: 'inset 2px 0 6px rgba(255,235,205,0.12), inset -2px 0 8px rgba(0,0,0,0.45)',
          }}
        />
      </div>
    </div>
  );
};

const ElBuenoCoverSvg: React.FC<{ uid: string; compact: boolean }> = ({ uid, compact }) => (
  <svg viewBox="0 0 400 400" className="w-full h-full block">
    <defs>
      <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1b0e0b" />
        <stop offset="28%" stopColor="#4f1e14" />
        <stop offset="56%" stopColor="#b54420" />
        <stop offset="76%" stopColor="#e3873f" />
        <stop offset="100%" stopColor="#f2be6b" />
      </linearGradient>
      <radialGradient id={`${uid}-sun`} cx="50%" cy="56%" r="34%">
        <stop offset="0%" stopColor="#fff3d1" />
        <stop offset="32%" stopColor="#f6c46d" />
        <stop offset="68%" stopColor="#e37c34" stopOpacity="0.88" />
        <stop offset="100%" stopColor="#b54420" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${uid}-gold`} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#e7b66a" />
        <stop offset="50%" stopColor="#fff0cc" />
        <stop offset="100%" stopColor="#d98a44" />
      </linearGradient>
    </defs>

    {/* Sonoran Sunset Sky */}
    <rect width="400" height="400" fill={`url(#${uid}-sky)`} />

    {/* Heat Haze Rings & Scorching Sun */}
    <circle cx="200" cy="222" r="128" fill={`url(#${uid}-sun)`} />
    <circle cx="200" cy="222" r="64" fill="#fbe09e" opacity="0.92" />
    <circle cx="200" cy="222" r="82" fill="none" stroke="#fce2a6" strokeOpacity="0.22" strokeWidth="1" />
    <circle cx="200" cy="222" r="102" fill="none" stroke="#f2be6b" strokeOpacity="0.14" strokeWidth="0.8" />

    {/* Subtle Horizon Dust Streaks */}
    <line x1="28" y1="212" x2="112" y2="212" stroke="#ffe5b4" strokeOpacity="0.24" strokeWidth="1" />
    <line x1="292" y1="204" x2="372" y2="204" stroke="#ffe5b4" strokeOpacity="0.2" strokeWidth="1" />

    {/* Distant Desert Mesas (Plane 1) */}
    <path
      d="M0 245 L42 245 L58 216 L112 216 L128 240 L176 240 L194 228 L236 228 L254 244 L290 244 L310 208 L364 208 L382 240 L400 240 L400 400 L0 400 Z"
      fill="#5e2316"
      opacity="0.85"
    />

    {/* Midground Canyon Ridges (Plane 2) */}
    <path
      d="M0 272 L56 260 L96 276 L158 264 L218 282 L274 260 L338 274 L400 258 L400 400 L0 400 Z"
      fill="#31130d"
    />

    {/* Twin Angled Guitar Neck Silhouettes Crossing at Twilight Horizon */}
    <g opacity="0.9">
      {/* Left Brother Guitar Neck */}
      <path d="M126 324 L170 166 L179 169 L144 328 Z" fill="#170a07" />
      <path d="M167 167 L173 140 L187 144 L179 170 Z" fill="#170a07" />
      <circle cx="171" cy="148" r="2.2" fill="#f2be6b" opacity="0.7" />
      <circle cx="169" cy="156" r="2.2" fill="#f2be6b" opacity="0.7" />
      <circle cx="185" cy="152" r="2.2" fill="#f2be6b" opacity="0.7" />
      <circle cx="183" cy="160" r="2.2" fill="#f2be6b" opacity="0.7" />

      {/* Right Brother Guitar Neck */}
      <path d="M274 324 L230 166 L221 169 L256 328 Z" fill="#170a07" />
      <path d="M233 167 L227 140 L213 144 L221 170 Z" fill="#170a07" />
      <circle cx="229" cy="148" r="2.2" fill="#f2be6b" opacity="0.7" />
      <circle cx="231" cy="156" r="2.2" fill="#f2be6b" opacity="0.7" />
      <circle cx="215" cy="152" r="2.2" fill="#f2be6b" opacity="0.7" />
      <circle cx="217" cy="160" r="2.2" fill="#f2be6b" opacity="0.7" />
    </g>

    {/* Foreground Desert Floor & Saguaro Silhouettes */}
    <path d="M0 306 Q110 292 200 308 Q305 322 400 296 L400 400 L0 400 Z" fill="#130906" />
    {/* Left Saguaro */}
    <path
      d="M52 325 L52 248 Q52 242 58 242 Q64 242 64 248 L64 276 L74 276 Q80 276 80 268 L80 256 Q80 251 85 251 Q90 251 90 256 L90 272 Q90 286 76 286 L64 286 L64 325 Z M52 294 L42 294 Q32 294 32 281 L32 268 Q32 263 37 263 Q42 263 42 268 L42 281 Q42 284 46 284 L52 284 Z"
      fill="#120806"
    />
    {/* Right Saguaro */}
    <path
      d="M342 322 L342 256 Q342 250 347 250 Q352 250 352 256 L352 282 L361 282 Q366 282 366 276 L366 266 Q366 262 370 262 Q374 262 374 266 L374 279 Q374 290 362 290 L352 290 L352 322 Z"
      fill="#120806"
    />

    {/* Vintage Double Gold Border */}
    <rect x="14" y="14" width="372" height="372" fill="none" stroke="#f2be6b" strokeOpacity="0.4" strokeWidth="1.2" />
    <rect x="20" y="20" width="360" height="360" fill="none" stroke="#f2be6b" strokeOpacity="0.18" strokeWidth="0.7" />

    {/* Typography (hidden on tiny xs/sm icons for clarity) */}
    {!compact && (
      <>
        <text
          x="200"
          y="58"
          textAnchor="middle"
          fill="#f4eadc"
          fontSize="13.5"
          letterSpacing="5.5"
          fontFamily="Plus Jakarta Sans, sans-serif"
          fontWeight="600"
          opacity="0.92"
        >
          HERMANOS GUTIÉRREZ
        </text>
        <line x1="126" y1="70" x2="274" y2="70" stroke="#f2be6b" strokeOpacity="0.45" strokeWidth="0.8" />
        <text
          x="200"
          y="108"
          textAnchor="middle"
          fill={`url(#${uid}-gold)`}
          fontSize="31"
          letterSpacing="2.2"
          fontFamily="Cormorant Garamond, Georgia, serif"
          fontWeight="700"
        >
          EL BUENO Y EL MALO
        </text>
        <text
          x="200"
          y="366"
          textAnchor="middle"
          fill="#c9b396"
          fontSize="9.5"
          letterSpacing="3.8"
          fontFamily="Plus Jakarta Sans, sans-serif"
          opacity="0.78"
        >
          EASY EYE SOUND · MMXXII
        </text>
      </>
    )}
  </svg>
);

const EternamenteCoverSvg: React.FC<{ uid: string; compact: boolean }> = ({ uid, compact }) => (
  <svg viewBox="0 0 400 400" className="w-full h-full block">
    <defs>
      <linearGradient id={`${uid}-night`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#071113" />
        <stop offset="38%" stopColor="#10292b" />
        <stop offset="68%" stopColor="#215552" />
        <stop offset="88%" stopColor="#7a5738" />
        <stop offset="100%" stopColor="#d9a156" />
      </linearGradient>
      <radialGradient id={`${uid}-rosette-glow`} cx="50%" cy="54%" r="36%">
        <stop offset="0%" stopColor="#f8d88d" stopOpacity="0.65" />
        <stop offset="45%" stopColor="#3aa193" stopOpacity="0.3" />
        <stop offset="100%" stopColor="#10292b" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${uid}-title`} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#f2be6b" />
        <stop offset="50%" stopColor="#fff3d6" />
        <stop offset="100%" stopColor="#8ed8cc" />
      </linearGradient>
    </defs>

    {/* Moonlit Turquoise Desert Sky */}
    <rect width="400" height="400" fill={`url(#${uid}-night)`} />

    {/* Starfield Constellations */}
    {[
      [54, 48, 1.3],
      [96, 84, 1],
      [142, 42, 1.4],
      [268, 46, 1.2],
      [318, 76, 1.5],
      [348, 128, 1],
      [70, 146, 1.2],
      [126, 168, 0.9],
      [294, 154, 1.1],
      [234, 118, 0.9],
    ].map(([cx, cy, r], i) => (
      <circle key={i} cx={cx} cy={cy} r={r} fill="#fff3d6" opacity={0.45 + (i % 3) * 0.2} />
    ))}

    {/* Crescent Desert Moon */}
    <g transform="translate(314 114)">
      <circle cx="0" cy="0" r="18" fill="#f7deb0" opacity="0.92" />
      <circle cx="7" cy="-5" r="16" fill="#10292b" />
    </g>

    {/* Glowing Acoustic Soundhole Rosette Emblem */}
    <circle cx="200" cy="214" r="132" fill={`url(#${uid}-rosette-glow)`} />
    <circle cx="200" cy="214" r="76" fill="none" stroke="#f2be6b" strokeOpacity="0.35" strokeWidth="1.4" />
    <circle
      cx="200"
      cy="214"
      r="68"
      fill="none"
      stroke="#8ed8cc"
      strokeOpacity="0.45"
      strokeWidth="2.5"
      strokeDasharray="4 4"
    />
    <circle cx="200" cy="214" r="59" fill="none" stroke="#f2be6b" strokeOpacity="0.6" strokeWidth="1.2" />
    <circle cx="200" cy="214" r="52" fill="#0d1c1d" fillOpacity="0.62" stroke="#f2be6b" strokeOpacity="0.3" strokeWidth="1" />
    {/* Six subtle gold guitar strings crossing the rosette */}
    {[-15, -9, -3, 3, 9, 15].map((dx, idx) => (
      <line
        key={idx}
        x1={200 + dx}
        y1="142"
        x2={200 + dx}
        y2="292"
        stroke="#f2be6b"
        strokeOpacity={0.22 + idx * 0.04}
        strokeWidth={idx < 3 ? '1.1' : '0.7'}
      />
    ))}

    {/* Layered Moonlit Canyon Ridges */}
    <path
      d="M0 264 L54 242 L116 266 L172 248 L228 262 L292 238 L352 258 L400 246 L400 400 L0 400 Z"
      fill="#102526"
      opacity="0.92"
    />
    <path
      d="M0 296 Q95 272 200 294 Q305 316 400 282 L400 400 L0 400 Z"
      fill="#0a1617"
    />
    {/* Desert Agave Silhouette Left */}
    <path
      d="M66 322 Q50 294 34 282 Q52 288 64 304 Q60 280 56 266 Q66 282 70 302 Q76 280 86 268 Q80 288 74 306 Q90 292 104 286 Q88 302 74 322 Z"
      fill="#071011"
    />
    {/* Desert Agave Silhouette Right */}
    <path
      d="M332 324 Q316 300 302 292 Q318 296 330 308 Q326 286 324 274 Q334 288 336 306 Q344 288 354 278 Q346 296 340 310 Q354 298 368 294 Q352 308 338 324 Z"
      fill="#071011"
    />

    {/* Gold & Turquoise Frame */}
    <rect x="14" y="14" width="372" height="372" fill="none" stroke="#8ed8cc" strokeOpacity="0.34" strokeWidth="1.2" />
    <rect x="20" y="20" width="360" height="360" fill="none" stroke="#f2be6b" strokeOpacity="0.24" strokeWidth="0.7" />

    {!compact && (
      <>
        <text
          x="200"
          y="58"
          textAnchor="middle"
          fill="#d9efe9"
          fontSize="13.5"
          letterSpacing="5.5"
          fontFamily="Plus Jakarta Sans, sans-serif"
          fontWeight="600"
          opacity="0.92"
        >
          HERMANOS GUTIÉRREZ
        </text>
        <line x1="126" y1="70" x2="274" y2="70" stroke="#3aa193" strokeOpacity="0.6" strokeWidth="0.9" />
        <text
          x="200"
          y="108"
          textAnchor="middle"
          fill={`url(#${uid}-title)`}
          fontSize="35"
          letterSpacing="4.5"
          fontFamily="Cormorant Garamond, Georgia, serif"
          fontWeight="700"
        >
          ETERNAMENTE
        </text>
        <text
          x="200"
          y="366"
          textAnchor="middle"
          fill="#f2be6b"
          fontSize="9.5"
          letterSpacing="3.4"
          fontFamily="Plus Jakarta Sans, sans-serif"
          opacity="0.82"
        >
          FEAT. ESPERANZA · MMXXI
        </text>
      </>
    )}
  </svg>
);
