import React from 'react';

export const TitleLogoSvg: React.FC = () => (
  <svg
    viewBox="0 0 680 250"
    className="w-full max-w-[560px] h-auto drop-shadow-[0_10px_0_rgba(5,1,0,0.94)] select-none"
    aria-label="Bandicoot Island 96"
  >
    <defs>
      <path id="logoArchTop" d="M 76,126 Q 340,70 604,126" />
      <linearGradient id="plaqueWoodGrad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#380c03" />
        <stop offset="22%" stopColor="#7a240e" />
        <stop offset="50%" stopColor="#a63512" />
        <stop offset="78%" stopColor="#7a240e" />
        <stop offset="100%" stopColor="#380c03" />
      </linearGradient>
      <linearGradient id="stoneBracketGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#c8bca6" />
        <stop offset="55%" stopColor="#a89c86" />
        <stop offset="100%" stopColor="#7c705d" />
      </linearGradient>
      <linearGradient id="yellowFaceGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fff733" />
        <stop offset="60%" stopColor="#ffef00" />
        <stop offset="100%" stopColor="#e6cc00" />
      </linearGradient>
    </defs>

    {/* Scalloped Stone End Mounting Brackets (exact match to Loading Screen plaque!) */}
    <path
      d="M 52,32 L 16,38 Q 34,54 16,70 L 16,80 Q 34,96 16,112 L 16,124 Q 34,140 16,156 L 16,168 Q 34,184 16,200 L 58,214 Z"
      fill="url(#stoneBracketGrad)"
      stroke="#190802"
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path
      d="M 628,32 L 664,38 Q 646,54 664,70 L 664,80 Q 646,96 664,112 L 664,124 Q 646,140 664,156 L 664,168 Q 646,184 664,200 L 622,214 Z"
      fill="url(#stoneBracketGrad)"
      stroke="#190802"
      strokeWidth="5"
      strokeLinejoin="round"
    />

    {/* Curved arched mahogany signboard planks */}
    <path
      d="M 38,44 Q 340,8 642,44 L 626,134 Q 340,100 54,134 Z"
      fill="url(#plaqueWoodGrad)"
      stroke="#140401"
      strokeWidth="6"
      strokeLinejoin="round"
    />
    <path
      d="M 52,130 Q 340,96 628,130 L 614,214 Q 340,180 66,214 Z"
      fill="url(#plaqueWoodGrad)"
      stroke="#140401"
      strokeWidth="6"
      strokeLinejoin="round"
    />

    {/* Plank seams & mahogany wood highlights */}
    <path
      d="M 48,54 Q 340,20 632,54"
      fill="none"
      stroke="#c75228"
      strokeWidth="4.5"
      strokeLinecap="round"
      opacity="0.72"
    />
    <path d="M 54,88 Q 340,54 626,88" fill="none" stroke="#280702" strokeWidth="4" />
    <path d="M 62,170 Q 340,138 618,170" fill="none" stroke="#280702" strokeWidth="4" />
    <line x1="210" y1="30" x2="218" y2="195" stroke="#280702" strokeWidth="3" opacity="0.7" />
    <line x1="470" y1="30" x2="462" y2="195" stroke="#280702" strokeWidth="3" opacity="0.7" />

    {/* Multi-layer 3D extruded electric-yellow/olive-gold BANDICOOT matching LOADING! */}
    {[
      { dx: 6, dy: 12, fill: '#050100', stroke: '#050100', sw: 12 },
      { dx: 4.5, dy: 9, fill: '#473601', stroke: '#211800', sw: 10 },
      { dx: 3, dy: 6, fill: '#6c5202', stroke: '#2e2200', sw: 8 },
      { dx: 1.5, dy: 3, fill: '#9c7802', stroke: '#3a2b00', sw: 6 },
    ].map((layer, idx) => (
      <text
        key={idx}
        transform={`translate(${layer.dx}, ${layer.dy})`}
        fontFamily="'Bungee', Impact, sans-serif"
        fontSize="66"
        fontWeight="900"
        fill={layer.fill}
        stroke={layer.stroke}
        strokeWidth={layer.sw}
        strokeLinejoin="round"
        paintOrder="stroke fill"
      >
        <textPath href="#logoArchTop" startOffset="50%" textAnchor="middle">
          BANDICOOT
        </textPath>
      </text>
    ))}

    <text
      fontFamily="'Bungee', Impact, sans-serif"
      fontSize="66"
      fontWeight="900"
      fill="url(#yellowFaceGrad)"
      stroke="#241b00"
      strokeWidth="4.5"
      strokeLinejoin="round"
      paintOrder="stroke fill"
    >
      <textPath href="#logoArchTop" startOffset="50%" textAnchor="middle">
        BANDICOOT
      </textPath>
    </text>

    {/* Lower plank white bold condensed serif subtitle matching LOADING stage name */}
    <text
      x="343"
      y="181"
      textAnchor="middle"
      fontFamily="Georgia, 'Times New Roman', serif"
      fontSize="36"
      fontWeight="900"
      fill="#050100"
      letterSpacing="4"
    >
      ISLAND &apos;96
    </text>
    <text
      x="340"
      y="177"
      textAnchor="middle"
      fontFamily="Georgia, 'Times New Roman', serif"
      fontSize="36"
      fontWeight="900"
      fill="#ffffff"
      stroke="#000000"
      strokeWidth="5"
      paintOrder="stroke fill"
      letterSpacing="4"
    >
      ISLAND &apos;96
    </text>
  </svg>
);

export const WumpaIconSvg: React.FC<{ className?: string }> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="wumpaBodyGrad" x1="0.2" y1="0.1" x2="0.8" y2="0.95">
        <stop offset="0%" stopColor="#ff2e1a" />
        <stop offset="48%" stopColor="#ff7417" />
        <stop offset="100%" stopColor="#ffd426" />
      </linearGradient>
    </defs>
    {/* Woody stem */}
    <path
      d="M23,11 Q21,5 25,2"
      fill="none"
      stroke="#59280b"
      strokeWidth="4"
      strokeLinecap="round"
    />
    {/* Twin vibrant PS1 leaves */}
    <polygon
      points="24,11 38,4 34,15"
      fill="#3ee332"
      stroke="#10290c"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <polygon
      points="22,12 10,6 14,15"
      fill="#2dbd26"
      stroke="#10290c"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    {/* Iconic curved mango-apple silhouette with thick dark PS1 outline */}
    <path
      d="M24,10 C34,10 41,17 40,28 C39,37 32,44 23,44 C14,44 8,37 8,27 C8,17 15,10 24,10 Z"
      fill="url(#wumpaBodyGrad)"
      stroke="#180602"
      strokeWidth="3.2"
      strokeLinejoin="round"
    />
    {/* Golden bottom belly accent & crisp cartoon shine */}
    <path d="M13,29 Q24,42 35,28 Q31,41 23,41 Q15,41 13,29 Z" fill="#ffe138" opacity="0.85" />
    <ellipse cx="17.5" cy="19.5" rx="3.4" ry="5.6" transform="rotate(-18 17.5 19.5)" fill="#ffb88c" opacity="0.85" />
    <circle cx="16" cy="16" r="1.8" fill="#ffffff" />
  </svg>
);

export const BandicootHeadSvg: React.FC<{ className?: string }> = ({ className = 'w-12 h-11' }) => (
  <svg viewBox="0 0 40 36" className={className} aria-hidden="true">
    {/* Mohawk */}
    <polygon points="18,6 20,0 23,6" fill="#c92212" stroke="#180a04" strokeWidth="1.4" />
    {/* Ears */}
    <polygon points="7,14 2,2 14,9" fill="#eb4a10" stroke="#180a04" strokeWidth="2" />
    <polygon points="33,14 38,2 26,9" fill="#eb4a10" stroke="#180a04" strokeWidth="2" />
    {/* Head */}
    <polygon points="20,4 32,12 30,26 20,33 10,26 8,12" fill="#eb4a10" stroke="#180a04" strokeWidth="2.4" />
    {/* Pink Muzzle & Wide Grin */}
    <polygon points="11,20 29,20 25,31 15,31" fill="#eba9a5" stroke="#180a04" strokeWidth="1.5" />
    <polygon points="13,22 27,22 24,29 16,29" fill="#ffffff" stroke="#180a04" strokeWidth="1.2" />
    {/* Close-set Oval Eyes & Brows */}
    <polygon points="12,11 19,11 19,19 12,19" fill="#ffffff" stroke="#180a04" strokeWidth="1.4" />
    <polygon points="21,11 28,11 28,19 21,19" fill="#ffffff" stroke="#180a04" strokeWidth="1.4" />
    <rect x="15" y="13" width="3" height="4" fill="#140b08" />
    <rect x="22" y="13" width="3" height="4" fill="#140b08" />
    <polygon points="10,9 19,11 18,8" fill="#1b0d07" />
    <polygon points="30,9 21,11 22,8" fill="#1b0d07" />
    {/* Dark Blue Snout Nose */}
    <polygon points="17,20 23,20 20,25" fill="#121836" />
  </svg>
);

export const TikiMaskIconSvg: React.FC<{ active: boolean; gold?: boolean }> = ({
  active,
  gold = false,
}) => (
  <svg viewBox="0 0 28 32" className="w-7 h-8" aria-hidden="true">
    {/* Feathers */}
    <polygon
      points="8,7 5,1 11,5"
      fill={active ? '#ef233c' : '#3a2c24'}
      stroke="#140a05"
      strokeWidth="1.5"
    />
    <polygon
      points="14,6 14,0 17,5"
      fill={active ? '#ffd166' : '#3a2c24'}
      stroke="#140a05"
      strokeWidth="1.5"
    />
    <polygon
      points="20,7 23,1 17,5"
      fill={active ? '#2ec4b6' : '#3a2c24'}
      stroke="#140a05"
      strokeWidth="1.5"
    />
    {/* Wood face */}
    <polygon
      points="7,7 21,7 23,24 14,30 5,24"
      fill={active ? (gold ? '#f7b801' : '#a86026') : '#291b14'}
      stroke="#140a05"
      strokeWidth="2"
    />
    {/* Eyes */}
    <rect x="9" y="13" width="4" height="3" fill={active ? '#ffe94d' : '#4a382e'} />
    <rect x="15" y="13" width="4" height="3" fill={active ? '#ffe94d' : '#4a382e'} />
    <rect x="11" y="21" width="6" height="3" fill={active ? '#2b1306' : '#3a2a22'} />
  </svg>
);

export const CrateIconSvg: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" fill="#c47329" stroke="#180a04" strokeWidth="2" />
    <line x1="4" y1="4" x2="20" y2="20" stroke="#753d0e" strokeWidth="2.5" />
    <line x1="20" y1="4" x2="4" y2="20" stroke="#753d0e" strokeWidth="2.5" />
    <rect x="2" y="2" width="20" height="20" fill="none" stroke="#8b4b13" strokeWidth="2" />
  </svg>
);

export const QuestionCrateIconSvg: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
    <rect x="2" y="2" width="24" height="24" rx="2" fill="#c46b1d" stroke="#180a04" strokeWidth="2.5" />
    <rect x="4.5" y="4.5" width="19" height="19" fill="#d9822b" stroke="#6d350a" strokeWidth="1.8" />
    <line x1="4.5" y1="10.5" x2="23.5" y2="10.5" stroke="#8a440d" strokeWidth="1.2" />
    <line x1="4.5" y1="17.5" x2="23.5" y2="17.5" stroke="#8a440d" strokeWidth="1.2" />
    <text
      x="14"
      y="20.2"
      textAnchor="middle"
      fontFamily="'Bungee', Impact, sans-serif"
      fontSize="17"
      fontWeight="900"
      fill="#ffe629"
      stroke="#241100"
      strokeWidth="2.4"
      paintOrder="stroke fill"
    >
      ?
    </text>
  </svg>
);

export const VictoryChamberSvg: React.FC<{ gemEarned: boolean }> = ({ gemEarned }) => (
  <svg
    viewBox="0 0 640 380"
    className="w-full h-full object-cover select-none"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
    {/* Stone Chamber Back Wall */}
    <rect width="640" height="380" fill="#1e221b" />
    {/* Floor Perspective */}
    <polygon points="0,380 90,265 550,265 640,380" fill="#4f3319" stroke="#180d05" strokeWidth="4" />
    {/* Left & Right Carved Stone Pillars */}
    <polygon points="0,0 92,0 92,380 0,380" fill="#404637" stroke="#141812" strokeWidth="4" />
    <polygon points="548,0 640,0 640,380 548,380" fill="#404637" stroke="#141812" strokeWidth="4" />
    <rect x="14" y="34" width="60" height="82" fill="#59614c" stroke="#1c2118" strokeWidth="3" />
    <rect x="14" y="138" width="60" height="82" fill="#515845" stroke="#1c2118" strokeWidth="3" />
    <rect x="566" y="34" width="60" height="82" fill="#59614c" stroke="#1c2118" strokeWidth="3" />
    <rect x="566" y="138" width="60" height="82" fill="#515845" stroke="#1c2118" strokeWidth="3" />

    {/* Giant Circular Stone Crash Relief Medallion (matches image_324890a1.png!) */}
    <circle cx="320" cy="145" r="126" fill="#4f544a" stroke="#1a1d17" strokeWidth="6" />
    <circle cx="320" cy="145" r="110" fill="#3a3f37" stroke="#22261f" strokeWidth="4" />
    {/* Relief Ears */}
    <polygon points="240,86 172,30 264,58" fill="#6b5c50" stroke="#1b1512" strokeWidth="4" />
    <polygon points="400,86 468,30 376,58" fill="#6b5c50" stroke="#1b1512" strokeWidth="4" />
    {/* Relief Hair */}
    <polygon points="300,45 316,6 335,44" fill="#683526" stroke="#1b120e" strokeWidth="3" />
    {/* Relief Head */}
    <polygon points="248,96 320,56 392,96 382,196 320,224 258,196" fill="#7c5646" stroke="#1b1310" strokeWidth="4" />
    {/* Relief Eyes */}
    <ellipse cx="301" cy="112" rx="18" ry="26" fill="#ddd7ca" stroke="#1d1814" strokeWidth="3" />
    <ellipse cx="337" cy="112" rx="18" ry="26" fill="#ddd7ca" stroke="#1d1814" strokeWidth="3" />
    <circle cx="304" cy="116" r="5" fill="#181614" />
    <circle cx="334" cy="116" r="5" fill="#181614" />
    {/* Relief Snout & Big Stone Teeth */}
    <polygon points="268,144 374,144 360,210 280,210" fill="#9a7b72" stroke="#1b1310" strokeWidth="3" />
    <polygon points="282,174 358,174 348,202 292,202" fill="#e5dfd3" stroke="#1d1814" strokeWidth="3" />
    <ellipse cx="324" cy="154" rx="22" ry="13" fill="#23283d" stroke="#10121c" strokeWidth="3" />

    {/* Left Wooden/Stone Pedestal */}
    <ellipse cx="182" cy="316" rx="76" ry="24" fill="#8f6b3e" stroke="#1a0e05" strokeWidth="4" />
    <polygon points="106,316 258,316 246,380 118,380" fill="#624626" stroke="#1a0e05" strokeWidth="4" />

    {/* Right Wooden/Stone Pedestal with Cheering Bandicoot! */}
    <ellipse cx="478" cy="316" rx="76" ry="24" fill="#9c7544" stroke="#1a0e05" strokeWidth="4" />
    <polygon points="402,316 554,316 542,380 414,380" fill="#624626" stroke="#1a0e05" strokeWidth="4" />

    {/* Cheering Crash Bandicoot on Right Pedestal */}
    <g transform="translate(476, 236)">
      {/* Raised V-Arms + Dark Gloves */}
      <polygon points="-14,-16 -58,-64 -48,-72 -6,-26" fill="#eb4a10" stroke="#180a04" strokeWidth="2.5" />
      <polygon points="14,-16 58,-64 48,-72 6,-26" fill="#eb4a10" stroke="#180a04" strokeWidth="2.5" />
      <polygon points="-64,-64 -46,-82 -38,-68 -54,-56" fill="#5c170d" stroke="#180a04" strokeWidth="2" />
      <polygon points="64,-64 46,-82 38,-68 54,-56" fill="#5c170d" stroke="#180a04" strokeWidth="2" />
      {/* V Torso & Belly */}
      <polygon points="-22,-32 22,-32 13,22 -13,22" fill="#eb4a10" stroke="#180a04" strokeWidth="2.5" />
      <polygon points="-11,-24 11,-24 7,18 -7,18" fill="#f7a21b" />
      {/* Blue Shorts & Sneakers */}
      <polygon points="-15,20 15,20 22,48 5,48 0,34 -5,48 -22,48" fill="#153bb8" stroke="#180a04" strokeWidth="2.5" />
      <polygon points="-28,50 -8,50 -6,66 -34,66" fill="#6b1212" stroke="#180a04" strokeWidth="2" />
      <polygon points="8,50 28,50 36,66 6,66" fill="#6b1212" stroke="#180a04" strokeWidth="2" />
      {/* Head + Big Cheering Mouth */}
      <polygon points="-22,-66 0,-80 22,-66 20,-26 0,-18 -20,-26" fill="#eb4a10" stroke="#180a04" strokeWidth="2.5" />
      <polygon points="-14,-44 16,-44 10,-20 -8,-20" fill="#eba9a5" stroke="#180a04" strokeWidth="1.8" />
      <polygon points="-11,-42 13,-42 8,-24 -6,-24" fill="#120906" />
      <polygon points="-10,-42 12,-42 10,-36 -8,-36" fill="#ffffff" />
      <polygon points="-10,-62 -2,-62 -2,-50 -10,-50" fill="#ffffff" />
      <polygon points="2,-62 10,-62 10,-50 2,-50" fill="#ffffff" />
      <polygon points="4,-48 16,-48 10,-40" fill="#121836" />
      {/* Mohawk */}
      <polygon points="-4,-78 0,-94 6,-78" fill="#c92212" />
    </g>

    {/* Faceted White Clear Gem (glows bright if earned, faint outline if missed) */}
    <g transform="translate(242, 198)" opacity={gemEarned ? 1 : 0.28}>
      <polygon
        points="-24,-10 0,-22 24,-10 30,4 0,20 -30,4"
        fill={gemEarned ? '#f5fbff' : '#4a4f52'}
        stroke="#1b2429"
        strokeWidth="3"
      />
      <polygon points="-18,-8 0,-18 18,-8 12,4 -12,4" fill={gemEarned ? '#ffffff' : '#61686b'} />
      <polygon points="-30,4 -12,4 0,20" fill={gemEarned ? '#cfe8f7' : '#3a3f42'} />
      <polygon points="30,4 12,4 0,20" fill={gemEarned ? '#b7d7eb' : '#32373a'} />
    </g>
  </svg>
);

export const IslandMapSvg: React.FC = () => (
  <svg
    viewBox="0 0 640 340"
    className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
    {/* PS1 Ocean Horizon */}
    <rect width="640" height="340" fill="#1b5e87" />
    <rect y="190" width="640" height="150" fill="#164e70" />
    {/* Island 1: N. Sanity Beach (Bottom Left) */}
    <polygon points="24,292 84,216 238,218 262,298 62,324" fill="#d9b25f" stroke="#2a1909" strokeWidth="4" />
    <polygon points="62,226 146,192 224,224 196,262 84,258" fill="#3a8a3e" stroke="#173818" strokeWidth="3" />
    {/* Island 2: Jungle Ruins Temple (Center) */}
    <polygon points="228,176 312,118 424,132 436,226 306,242 232,216" fill="#2d6b3c" stroke="#132b19" strokeWidth="4" />
    <polygon points="304,132 372,132 362,172 314,172" fill="#70786c" stroke="#222620" strokeWidth="3" />
    {/* Island 3: Obsidian Volcano Citadel (Top Right) */}
    <polygon points="418,128 498,28 618,62 612,196 474,202 414,164" fill="#35202b" stroke="#180a10" strokeWidth="4" />
    <polygon points="502,30 554,30 568,72 488,72" fill="#e64815" stroke="#3b0c04" strokeWidth="3" />
    {/* Dotted Trail Connecting Nodes */}
    <path
      d="M 105,270 Q 175,255 215,220 T 330,180 T 465,135 T 555,90"
      fill="none"
      stroke="#ffdf1a"
      strokeWidth="5"
      strokeDasharray="10 9"
    />
  </svg>
);

