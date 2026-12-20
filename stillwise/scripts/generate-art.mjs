/**
 * Generates Timeless Wisdom Quotes' original editorial artwork.
 *
 * Every scene is a hand-composed SVG in the Timeless Wisdom Quotes palette:
 * warm white, soft ivory, soft sage, forest, charcoal and muted gold.
 * The output is committed to public/art so that images are stored with
 * the application and never regenerated at runtime.
 *
 *   node scripts/generate-art.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, '..', 'public', 'art');
mkdirSync(outDir, { recursive: true });

const C = {
  paper: '#FCFBF8',
  ivory: '#F3F0E8',
  sage: '#DCE6DA',
  sageDeep: '#C3D3C4',
  sageDark: '#9DB3A2',
  forest: '#496653',
  forestDeep: '#33493D',
  charcoal: '#28332E',
  gold: '#B39A70',
  goldLight: '#E2D2B2',
  stone: '#B9B4A8',
  stoneDark: '#8E8A7E',
  mist: '#EEF2EC',
  night: '#1F2A25',
  nightDeep: '#16201C'
};

const W = 1600;
const H = 900;

const defs = (extra = '') => `
  <defs>
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" result="n" />
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.16  0 0 0 0 0.20  0 0 0 0 0.18  0 0 0 0.05 0" />
    </filter>
    <radialGradient id="vignette" cx="50%" cy="50%" r="75%">
      <stop offset="55%" stop-color="${C.charcoal}" stop-opacity="0" />
      <stop offset="100%" stop-color="${C.charcoal}" stop-opacity="0.10" />
    </radialGradient>
    ${extra}
  </defs>`;

const frame = (body, extraDefs = '') => `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img">
  ${defs(extraDefs)}
  ${body}
  <rect width="${W}" height="${H}" fill="url(#vignette)" />
  <rect width="${W}" height="${H}" filter="url(#grain)" />
</svg>
`;

/** Deterministic pseudo-random generator so artwork never changes between builds. */
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A soft rolling hill silhouette. */
function hill(y, amp, color, seed, opacity = 1) {
  const r = rng(seed);
  const points = [];
  const steps = 8;
  for (let i = 0; i <= steps; i += 1) {
    const x = (W / steps) * i;
    const dy = (r() - 0.5) * amp;
    points.push([x, y + dy]);
  }
  let d = `M 0 ${H} L 0 ${points[0][1].toFixed(1)}`;
  for (let i = 1; i < points.length; i += 1) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const cx = (x0 + x1) / 2;
    d += ` C ${cx.toFixed(1)} ${y0.toFixed(1)}, ${cx.toFixed(1)} ${y1.toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  d += ` L ${W} ${H} Z`;
  return `<path d="${d}" fill="${color}" opacity="${opacity}" />`;
}

const scenes = {};

/* 1 — first light over a quiet horizon */
scenes['first-light'] = frame(
  `
  <rect width="${W}" height="${H}" fill="url(#sky)" />
  <circle cx="800" cy="560" r="230" fill="url(#glow)" />
  <circle cx="800" cy="560" r="92" fill="${C.goldLight}" opacity="0.95" />
  ${hill(600, 40, C.sageDeep, 11, 0.9)}
  ${hill(650, 50, C.sageDark, 23, 0.85)}
  ${hill(710, 46, C.forest, 37, 0.9)}
  ${hill(780, 40, C.forestDeep, 51, 1)}
  <rect x="0" y="560" width="${W}" height="240" fill="url(#haze)" opacity="0.55" />
  `,
  `
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#F7F1E6" />
    <stop offset="55%" stop-color="#F5E8D6" />
    <stop offset="100%" stop-color="#F1DFC8" />
  </linearGradient>
  <radialGradient id="glow" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stop-color="#F6E2BE" stop-opacity="0.95" />
    <stop offset="100%" stop-color="#F6E2BE" stop-opacity="0" />
  </radialGradient>
  <linearGradient id="haze" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="${C.paper}" stop-opacity="0.9" />
    <stop offset="100%" stop-color="${C.paper}" stop-opacity="0" />
  </linearGradient>`
);

/* 2 — a perfectly still lake in gentle morning light */
scenes['still-lake'] = frame(
  `
  <rect width="${W}" height="${H}" fill="url(#sky)" />
  <circle cx="1180" cy="250" r="150" fill="url(#glow)" />
  <path d="M 0 470 L 260 360 L 470 440 L 700 320 L 940 430 L 1180 340 L 1600 460 L 1600 520 L 0 520 Z" fill="${C.sageDeep}" opacity="0.75" />
  <path d="M 0 500 L 200 430 L 420 490 L 660 420 L 900 500 L 1240 430 L 1600 500 L 1600 540 L 0 540 Z" fill="${C.sageDark}" opacity="0.7" />
  <rect x="0" y="520" width="${W}" height="380" fill="url(#water)" />
  <rect x="0" y="470" width="${W}" height="120" fill="${C.paper}" opacity="0.55" />
  <g stroke="${C.paper}" stroke-width="2" opacity="0.7">
    <line x1="140" y1="600" x2="520" y2="600" />
    <line x1="700" y1="640" x2="1180" y2="640" />
    <line x1="360" y1="700" x2="760" y2="700" />
    <line x1="980" y1="760" x2="1420" y2="760" />
    <line x1="200" y1="820" x2="640" y2="820" />
  </g>
  <g stroke="${C.forestDeep}" stroke-width="2" opacity="0.55" fill="none">
    <path d="M 180 560 C 186 500, 196 460, 208 420" />
    <path d="M 214 560 C 222 510, 236 470, 250 440" />
    <path d="M 150 560 C 152 512, 158 470, 168 436" />
  </g>
  `,
  `
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#EFF3EE" />
    <stop offset="100%" stop-color="#F6F2E8" />
  </linearGradient>
  <radialGradient id="glow" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stop-color="#F3E6CC" stop-opacity="0.9" />
    <stop offset="100%" stop-color="#F3E6CC" stop-opacity="0" />
  </radialGradient>
  <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#E3EAE3" />
    <stop offset="100%" stop-color="#D2DDD3" />
  </linearGradient>`
);

/* 3 — one step: a long, simple path */
scenes['one-step'] = frame(
  `
  <rect width="${W}" height="${H}" fill="url(#sky)" />
  ${hill(430, 40, C.sage, 5, 0.9)}
  ${hill(520, 50, C.sageDeep, 9, 0.95)}
  ${hill(640, 60, C.sageDark, 15, 0.9)}
  <path d="M 690 900 C 720 760, 840 700, 800 600 C 770 520, 700 470, 760 430" fill="none" stroke="${C.ivory}" stroke-width="46" stroke-linecap="round" opacity="0.95" />
  <path d="M 690 900 C 720 760, 840 700, 800 600 C 770 520, 700 470, 760 430" fill="none" stroke="${C.paper}" stroke-width="34" stroke-linecap="round" />
  <g fill="${C.forestDeep}" opacity="0.55">
    <ellipse cx="706" cy="872" rx="13" ry="7" />
    <ellipse cx="742" cy="842" rx="12" ry="6.5" />
    <ellipse cx="734" cy="806" rx="11" ry="6" />
    <ellipse cx="770" cy="776" rx="10" ry="5.5" />
  </g>
  ${hill(700, 70, C.forest, 27, 0.92)}
  ${hill(790, 50, C.forestDeep, 33, 1)}
  `,
  `
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#F8F5EE" />
    <stop offset="100%" stop-color="#EFEADF" />
  </linearGradient>`
);

/* 4 — a single leaf floating on calm water */
scenes['leaf-on-water'] = frame(
  `
  <rect width="${W}" height="${H}" fill="url(#water)" />
  <g fill="none" stroke="${C.paper}" stroke-width="3" opacity="0.85">
    <ellipse cx="800" cy="520" rx="150" ry="52" />
    <ellipse cx="800" cy="520" rx="250" ry="86" opacity="0.7" />
    <ellipse cx="800" cy="520" rx="360" ry="122" opacity="0.5" />
    <ellipse cx="800" cy="520" rx="480" ry="160" opacity="0.32" />
  </g>
  <ellipse cx="806" cy="534" rx="150" ry="30" fill="${C.forestDeep}" opacity="0.10" />
  <path d="M 690 520 C 740 470, 830 468, 902 512 C 838 560, 748 562, 690 520 Z" fill="${C.forest}" />
  <path d="M 690 520 C 760 508, 836 506, 902 512" fill="none" stroke="${C.sage}" stroke-width="2.5" opacity="0.7" />
  <path d="M 690 520 C 672 516, 660 508, 652 498" fill="none" stroke="${C.forestDeep}" stroke-width="4" stroke-linecap="round" />
  `,
  `
  <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#EDF2EC" />
    <stop offset="100%" stop-color="#D7E1D8" />
  </linearGradient>`
);

/* 5 — a small tree growing between rocks */
scenes['tree-through-rock'] = frame(
  `
  <rect width="${W}" height="${H}" fill="url(#sky)" />
  <circle cx="820" cy="300" r="210" fill="url(#glow)" />
  <path d="M 0 720 C 240 700, 520 712, 800 706 C 1080 700, 1340 712, 1600 702 L 1600 900 L 0 900 Z" fill="${C.sageDeep}" />
  <path d="M 520 720 C 500 640, 560 570, 640 560 C 720 550, 770 610, 760 720 Z" fill="${C.stone}" />
  <path d="M 840 720 C 850 630, 920 566, 1010 574 C 1090 580, 1120 650, 1100 720 Z" fill="${C.stoneDark}" opacity="0.85" />
  <path d="M 796 720 C 792 600, 800 500, 806 400" fill="none" stroke="${C.forestDeep}" stroke-width="13" stroke-linecap="round" />
  <path d="M 803 520 C 770 470, 742 440, 706 420" fill="none" stroke="${C.forestDeep}" stroke-width="7" stroke-linecap="round" />
  <path d="M 805 470 C 838 430, 866 404, 900 388" fill="none" stroke="${C.forestDeep}" stroke-width="6" stroke-linecap="round" />
  <g fill="${C.forest}">
    <circle cx="806" cy="340" r="86" opacity="0.92" />
    <circle cx="706" cy="404" r="56" opacity="0.88" />
    <circle cx="904" cy="372" r="60" opacity="0.9" />
    <circle cx="812" cy="262" r="58" opacity="0.85" />
  </g>
  <g fill="${C.sage}" opacity="0.55">
    <circle cx="780" cy="320" r="34" />
    <circle cx="880" cy="350" r="28" />
  </g>
  <path d="M 0 760 C 300 742, 700 756, 1600 740 L 1600 900 L 0 900 Z" fill="${C.forest}" opacity="0.9" />
  `,
  `
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#F9F6EF" />
    <stop offset="100%" stop-color="#EEE9DD" />
  </linearGradient>
  <radialGradient id="glow" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stop-color="#F5E7CB" stop-opacity="0.9" />
    <stop offset="100%" stop-color="#F5E7CB" stop-opacity="0" />
  </radialGradient>`
);

/* 6 — an open doorway filled with natural light */
scenes['open-doorway'] = frame(
  `
  <rect width="${W}" height="${H}" fill="${C.ivory}" />
  <rect x="0" y="640" width="${W}" height="260" fill="#E7E1D4" />
  <rect x="560" y="170" width="480" height="470" fill="url(#door)" />
  <rect x="560" y="170" width="480" height="470" fill="none" stroke="${C.forestDeep}" stroke-width="10" opacity="0.5" />
  <path d="M 560 640 L 1040 640 L 1320 900 L 280 900 Z" fill="url(#spill)" opacity="0.75" />
  <rect x="548" y="160" width="504" height="490" fill="none" stroke="${C.charcoal}" stroke-width="3" opacity="0.25" />
  <line x1="0" y1="640" x2="${W}" y2="640" stroke="${C.charcoal}" stroke-width="2" opacity="0.12" />
  `,
  `
  <linearGradient id="door" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#FBF4E4" />
    <stop offset="100%" stop-color="#F2E1C1" />
  </linearGradient>
  <linearGradient id="spill" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#F6E6C6" stop-opacity="0.9" />
    <stop offset="100%" stop-color="#F6E6C6" stop-opacity="0" />
  </linearGradient>`
);

/* 7 — a single flower beginning to bloom */
scenes['single-flower'] = frame(
  `
  <rect width="${W}" height="${H}" fill="url(#sky)" />
  <circle cx="800" cy="380" r="260" fill="url(#glow)" />
  <path d="M 0 760 C 400 730, 1100 744, 1600 720 L 1600 900 L 0 900 Z" fill="${C.sageDeep}" />
  <path d="M 800 760 C 792 640, 786 520, 800 410" fill="none" stroke="${C.forest}" stroke-width="8" stroke-linecap="round" />
  <path d="M 792 600 C 742 578, 706 560, 668 556" fill="none" stroke="${C.forest}" stroke-width="6" stroke-linecap="round" />
  <path d="M 798 520 C 846 500, 884 486, 924 484" fill="none" stroke="${C.forest}" stroke-width="5" stroke-linecap="round" />
  <ellipse cx="668" cy="552" rx="40" ry="16" fill="${C.forest}" transform="rotate(-18 668 552)" />
  <ellipse cx="924" cy="480" rx="36" ry="14" fill="${C.forest}" transform="rotate(14 924 480)" />
  <g>
    <ellipse cx="800" cy="330" rx="44" ry="74" fill="${C.goldLight}" />
    <ellipse cx="760" cy="356" rx="40" ry="64" fill="${C.gold}" opacity="0.55" transform="rotate(-28 760 356)" />
    <ellipse cx="842" cy="356" rx="40" ry="64" fill="${C.gold}" opacity="0.55" transform="rotate(28 842 356)" />
    <circle cx="800" cy="366" r="20" fill="${C.forestDeep}" opacity="0.65" />
  </g>
  `,
  `
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#FAF7F0" />
    <stop offset="100%" stop-color="#EFEBE0" />
  </linearGradient>
  <radialGradient id="glow" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stop-color="#F6EAD2" stop-opacity="0.85" />
    <stop offset="100%" stop-color="#F6EAD2" stop-opacity="0" />
  </radialGradient>`
);

/* 8 — warm sunlight across a simple table */
scenes['sunlit-table'] = frame(
  `
  <rect width="${W}" height="${H}" fill="${C.ivory}" />
  <path d="M 380 0 L 980 0 L 1320 900 L 700 900 Z" fill="${C.goldLight}" opacity="0.45" />
  <rect x="0" y="560" width="${W}" height="340" fill="#E6DFD0" />
  <rect x="0" y="560" width="${W}" height="14" fill="${C.stone}" opacity="0.6" />
  <ellipse cx="620" cy="560" rx="120" ry="26" fill="${C.paper}" />
  <path d="M 500 560 C 500 500, 740 500, 740 560 Z" fill="${C.paper}" />
  <path d="M 500 560 C 520 588, 720 588, 740 560 Z" fill="${C.sageDeep}" opacity="0.6" />
  <rect x="880" y="470" width="320" height="90" rx="6" fill="${C.paper}" opacity="0.9" />
  <rect x="880" y="470" width="320" height="16" rx="6" fill="${C.sage}" />
  <line x1="880" y1="500" x2="1200" y2="500" stroke="${C.sageDark}" stroke-width="2" opacity="0.5" />
  `,
  ``
);

/* 9 — a mountain ridge rising into low cloud */
scenes['mountain-cloud'] = frame(
  `
  <rect width="${W}" height="${H}" fill="url(#sky)" />
  <path d="M 0 900 L 0 620 L 300 470 L 520 560 L 780 300 L 1010 500 L 1240 400 L 1600 620 L 1600 900 Z" fill="url(#rock)" />
  <path d="M 780 300 L 880 420 L 800 440 L 700 380 Z" fill="${C.paper}" opacity="0.5" />
  <g fill="${C.paper}" opacity="0.82">
    <ellipse cx="420" cy="250" rx="330" ry="64" />
    <ellipse cx="980" cy="200" rx="380" ry="72" />
    <ellipse cx="1340" cy="300" rx="300" ry="58" />
  </g>
  <g fill="${C.mist}" opacity="0.7">
    <ellipse cx="640" cy="330" rx="280" ry="46" />
    <ellipse cx="1180" cy="360" rx="260" ry="40" />
  </g>
  ${hill(700, 40, C.forest, 61, 0.9)}
  ${hill(790, 36, C.forestDeep, 67, 1)}
  `,
  `
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#F4F6F2" />
    <stop offset="100%" stop-color="#F7F2E8" />
  </linearGradient>
  <linearGradient id="rock" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#6E8074" />
    <stop offset="100%" stop-color="${C.forestDeep}" />
  </linearGradient>`
);

/* 10 — a deep night sky with quiet stars */
{
  const r = rng(101);
  const stars = [];
  for (let i = 0; i < 120; i += 1) {
    const x = r() * W;
    const y = r() * 620;
    const size = 1.2 + r() * 2.4;
    const opacity = 0.35 + r() * 0.6;
    stars.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${size.toFixed(1)}" fill="${C.paper}" opacity="${opacity.toFixed(2)}" />`);
  }
  scenes['night-stars'] = frame(
    `
    <rect width="${W}" height="${H}" fill="url(#sky)" />
    <circle cx="1140" cy="230" r="210" fill="url(#glow)" />
    ${stars.join('\n    ')}
    <circle cx="1140" cy="230" r="54" fill="${C.goldLight}" opacity="0.9" />
    <circle cx="1164" cy="216" r="54" fill="${C.night}" opacity="0.92" />
    ${hill(690, 30, C.forestDeep, 71, 0.95)}
    ${hill(760, 34, C.night, 73, 1)}
    `,
    `
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${C.nightDeep}" />
      <stop offset="100%" stop-color="#2E3B34" />
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#F3E6CB" stop-opacity="0.35" />
      <stop offset="100%" stop-color="#F3E6CB" stop-opacity="0" />
    </radialGradient>`
  );
}

/* 11 — tall trees standing in soft mist */
{
  const r = rng(211);
  const trunks = [];
  for (let i = 0; i < 16; i += 1) {
    const x = 60 + i * 100 + (r() - 0.5) * 40;
    const w = 14 + r() * 26;
    const opacity = 0.28 + r() * 0.5;
    const top = 60 + r() * 120;
    trunks.push(
      `<rect x="${x.toFixed(1)}" y="${top.toFixed(1)}" width="${w.toFixed(1)}" height="${(900 - top).toFixed(1)}" fill="${C.forestDeep}" opacity="${opacity.toFixed(2)}" rx="${(w / 2).toFixed(1)}" />`
    );
  }
  scenes['forest-mist'] = frame(
    `
    <rect width="${W}" height="${H}" fill="url(#sky)" />
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#light)" />
    ${trunks.join('\n    ')}
    <rect x="0" y="420" width="${W}" height="480" fill="url(#mist)" />
    ${hill(790, 30, C.forest, 83, 0.85)}
    `,
    `
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#F2F5F0" />
      <stop offset="100%" stop-color="#E6ECE5" />
    </linearGradient>
    <linearGradient id="light" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F6EAD2" stop-opacity="0.6" />
      <stop offset="60%" stop-color="#F6EAD2" stop-opacity="0" />
    </linearGradient>
    <linearGradient id="mist" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${C.paper}" stop-opacity="0" />
      <stop offset="70%" stop-color="${C.paper}" stop-opacity="0.8" />
      <stop offset="100%" stop-color="${C.paper}" stop-opacity="0.95" />
    </linearGradient>`
  );
}

/* 12 — a river moving around smooth stones */
scenes['river-stones'] = frame(
  `
  <rect width="${W}" height="${H}" fill="url(#water)" />
  <g fill="none" stroke="${C.paper}" stroke-width="5" opacity="0.75" stroke-linecap="round">
    <path d="M -20 240 C 260 200, 520 280, 800 240 C 1080 200, 1340 280, 1620 240" />
    <path d="M -20 340 C 300 300, 560 380, 860 340 C 1140 300, 1380 380, 1620 340" />
    <path d="M -20 460 C 280 420, 600 500, 900 460 C 1180 420, 1400 500, 1620 460" />
    <path d="M -20 600 C 320 560, 640 640, 940 600 C 1220 560, 1420 640, 1620 600" />
    <path d="M -20 760 C 300 720, 620 800, 920 760 C 1200 720, 1420 800, 1620 760" />
  </g>
  <g>
    <ellipse cx="380" cy="420" rx="120" ry="44" fill="${C.stone}" />
    <ellipse cx="372" cy="410" rx="96" ry="30" fill="${C.stoneDark}" opacity="0.35" />
    <ellipse cx="980" cy="540" rx="150" ry="54" fill="${C.stone}" />
    <ellipse cx="970" cy="528" rx="120" ry="38" fill="${C.stoneDark}" opacity="0.35" />
    <ellipse cx="620" cy="700" rx="104" ry="38" fill="${C.stone}" />
    <ellipse cx="1300" cy="380" rx="90" ry="34" fill="${C.stone}" />
    <ellipse cx="1400" cy="720" rx="120" ry="42" fill="${C.stone}" />
  </g>
  <g fill="none" stroke="${C.forestDeep}" stroke-width="2.5" opacity="0.25">
    <path d="M 250 430 C 300 400, 340 392, 380 388" />
    <path d="M 820 552 C 880 520, 930 510, 980 506" />
  </g>
  `,
  `
  <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#EAF0EA" />
    <stop offset="100%" stop-color="#D3DED4" />
  </linearGradient>`
);

/* 13 — an open window with a wide sky */
scenes['open-window'] = frame(
  `
  <rect width="${W}" height="${H}" fill="${C.ivory}" />
  <rect x="360" y="120" width="880" height="560" fill="url(#sky)" />
  <g fill="${C.paper}" opacity="0.9">
    <ellipse cx="620" cy="300" rx="190" ry="52" />
    <ellipse cx="1010" cy="250" rx="220" ry="58" />
  </g>
  <path d="M 360 680 L 1240 680 L 1240 520 L 360 620 Z" fill="${C.sageDeep}" opacity="0.55" />
  <rect x="360" y="120" width="880" height="560" fill="none" stroke="${C.forestDeep}" stroke-width="14" />
  <line x1="800" y1="120" x2="800" y2="680" stroke="${C.forestDeep}" stroke-width="10" />
  <rect x="320" y="680" width="960" height="28" fill="${C.stone}" />
  <path d="M 360 708 L 1240 708 L 1420 900 L 180 900 Z" fill="url(#spill)" opacity="0.6" />
  `,
  `
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#E4EDF0" />
    <stop offset="100%" stop-color="#F7F2E6" />
  </linearGradient>
  <linearGradient id="spill" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#F6E9CE" stop-opacity="0.8" />
    <stop offset="100%" stop-color="#F6E9CE" stop-opacity="0" />
  </linearGradient>`
);

/* 14 — a lantern lighting the next few steps */
scenes['lantern-path'] = frame(
  `
  <rect width="${W}" height="${H}" fill="url(#dusk)" />
  <circle cx="700" cy="520" r="320" fill="url(#glow)" />
  <path d="M 760 900 C 740 760, 700 680, 640 620 C 600 580, 560 560, 520 548" fill="none" stroke="${C.ivory}" stroke-width="70" stroke-linecap="round" opacity="0.22" />
  ${hill(700, 40, C.forestDeep, 91, 0.9)}
  ${hill(790, 34, C.night, 93, 1)}
  <g>
    <rect x="676" y="470" width="48" height="96" rx="8" fill="${C.goldLight}" />
    <rect x="676" y="470" width="48" height="96" rx="8" fill="none" stroke="${C.forestDeep}" stroke-width="5" />
    <path d="M 700 470 C 700 440, 700 430, 700 420" stroke="${C.forestDeep}" stroke-width="5" fill="none" />
    <rect x="668" y="566" width="64" height="12" rx="6" fill="${C.forestDeep}" />
  </g>
  <g fill="${C.stone}" opacity="0.5">
    <ellipse cx="560" cy="700" rx="34" ry="12" />
    <ellipse cx="840" cy="740" rx="42" ry="14" />
    <ellipse cx="660" cy="800" rx="30" ry="10" />
  </g>
  `,
  `
  <linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#2B3831" />
    <stop offset="100%" stop-color="#47584C" />
  </linearGradient>
  <radialGradient id="glow" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stop-color="#F4DDB2" stop-opacity="0.55" />
    <stop offset="100%" stop-color="#F4DDB2" stop-opacity="0" />
  </radialGradient>`
);

/* 15 — a quiet room with a single chair */
scenes['quiet-room'] = frame(
  `
  <rect width="${W}" height="${H}" fill="${C.ivory}" />
  <path d="M 0 0 L 620 0 L 380 900 L 0 900 Z" fill="${C.goldLight}" opacity="0.32" />
  <rect x="0" y="640" width="${W}" height="260" fill="#E4DDCE" />
  <line x1="0" y1="640" x2="${W}" y2="640" stroke="${C.charcoal}" stroke-width="2" opacity="0.12" />
  <g>
    <rect x="700" y="420" width="190" height="16" rx="6" fill="${C.forestDeep}" />
    <rect x="700" y="436" width="14" height="210" fill="${C.forestDeep}" />
    <rect x="876" y="436" width="14" height="210" fill="${C.forestDeep}" />
    <rect x="714" y="330" width="12" height="100" fill="${C.forestDeep}" />
    <rect x="864" y="330" width="12" height="100" fill="${C.forestDeep}" />
    <rect x="714" y="330" width="162" height="14" rx="6" fill="${C.forestDeep}" />
  </g>
  <g>
    <rect x="1080" y="520" width="240" height="14" rx="6" fill="${C.forest}" />
    <rect x="1100" y="534" width="12" height="112" fill="${C.forest}" />
    <rect x="1288" y="534" width="12" height="112" fill="${C.forest}" />
    <ellipse cx="1200" cy="506" rx="34" ry="12" fill="${C.paper}" />
    <path d="M 1166 506 C 1166 470, 1234 470, 1234 506 Z" fill="${C.paper}" />
  </g>
  `,
  ``
);

/* 16 — an open book held open by a small weight */
scenes['open-book'] = frame(
  `
  <rect width="${W}" height="${H}" fill="${C.ivory}" />
  <rect x="0" y="600" width="${W}" height="300" fill="#E6DFD1" />
  <path d="M 380 640 L 800 600 L 1220 640 L 1220 380 L 800 340 L 380 380 Z" fill="${C.paper}" />
  <path d="M 380 640 L 800 600 L 1220 640 L 1220 664 L 800 624 L 380 664 Z" fill="${C.sageDeep}" opacity="0.7" />
  <line x1="800" y1="340" x2="800" y2="624" stroke="${C.sageDark}" stroke-width="3" />
  <g stroke="${C.stone}" stroke-width="3" opacity="0.6">
    <line x1="440" y1="420" x2="760" y2="398" />
    <line x1="440" y1="456" x2="760" y2="434" />
    <line x1="440" y1="492" x2="760" y2="470" />
    <line x1="440" y1="528" x2="700" y2="510" />
    <line x1="840" y1="398" x2="1160" y2="420" />
    <line x1="840" y1="434" x2="1160" y2="456" />
    <line x1="840" y1="470" x2="1160" y2="492" />
    <line x1="840" y1="510" x2="1100" y2="528" />
  </g>
  <ellipse cx="800" cy="330" rx="46" ry="18" fill="${C.stone}" />
  <ellipse cx="800" cy="324" rx="36" ry="12" fill="${C.stoneDark}" opacity="0.4" />
  `,
  ``
);

/* 17 — a single bird in open sky */
scenes['bird-in-sky'] = frame(
  `
  <rect width="${W}" height="${H}" fill="url(#sky)" />
  <circle cx="900" cy="360" r="320" fill="url(#glow)" />
  <path d="M 700 420 C 760 330, 860 300, 920 360 C 980 300, 1080 330, 1140 420 C 1060 372, 980 372, 920 412 C 860 372, 780 372, 700 420 Z" fill="${C.charcoal}" opacity="0.9" />
  <path d="M 920 360 C 930 400, 936 430, 940 460" stroke="${C.charcoal}" stroke-width="6" fill="none" opacity="0.6" />
  ${hill(760, 30, C.sageDeep, 97, 0.75)}
  ${hill(820, 26, C.forest, 99, 0.9)}
  `,
  `
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#EEF3F1" />
    <stop offset="100%" stop-color="#F8F4EA" />
  </linearGradient>
  <radialGradient id="glow" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stop-color="#F5E9CF" stop-opacity="0.8" />
    <stop offset="100%" stop-color="#F5E9CF" stop-opacity="0" />
  </radialGradient>`
);

/* 18 — heavy cloud parting over a wide field */
scenes['storm-clearing'] = frame(
  `
  <rect width="${W}" height="${H}" fill="url(#sky)" />
  <g fill="${C.charcoal}" opacity="0.88">
    <ellipse cx="300" cy="150" rx="520" ry="150" />
    <ellipse cx="1000" cy="110" rx="560" ry="160" />
    <ellipse cx="1480" cy="190" rx="360" ry="120" />
  </g>
  <g fill="${C.forestDeep}" opacity="0.7">
    <ellipse cx="620" cy="250" rx="420" ry="90" />
    <ellipse cx="1240" cy="270" rx="380" ry="80" />
  </g>
  <rect x="0" y="300" width="${W}" height="180" fill="url(#band)" />
  <path d="M 0 640 C 300 600, 700 628, 1600 590 L 1600 900 L 0 900 Z" fill="${C.sageDeep}" />
  ${hill(720, 40, C.forest, 113, 0.9)}
  ${hill(800, 34, C.forestDeep, 117, 1)}
  <g stroke="${C.goldLight}" stroke-width="3" opacity="0.5">
    <line x1="700" y1="320" x2="620" y2="640" />
    <line x1="900" y1="320" x2="900" y2="640" />
    <line x1="1100" y1="320" x2="1180" y2="640" />
  </g>
  `,
  `
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#E9EEEA" />
    <stop offset="100%" stop-color="#F7F3E9" />
  </linearGradient>
  <linearGradient id="band" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#F7EBD0" stop-opacity="0" />
    <stop offset="50%" stop-color="#F7EBD0" stop-opacity="0.95" />
    <stop offset="100%" stop-color="#F7EBD0" stop-opacity="0" />
  </linearGradient>`
);

let count = 0;
for (const [id, svg] of Object.entries(scenes)) {
  writeFileSync(join(outDir, `${id}.svg`), svg, 'utf8');
  count += 1;
}

console.log(`Generated ${count} original illustrations in ${outDir}`);
