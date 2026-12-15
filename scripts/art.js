import { writeFileSync } from 'node:fs';
import opentype from 'opentype.js';
import { random } from '../public/fieldnotes/geometry.js';

const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
function plate(name, fill, art) {
  writeFileSync(
    `public/fieldnotes/art/${name}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 460">
    <rect width="720" height="460" fill="${fill}"/>${art}</svg>`.replace(/[ \t]+$/gm, '')
  );
}

export function illustrations() {
  // The project's path runs across clusters of smaller connections.
  const rand = random(53);
  const planets = [
    [97, 295, 14],
    [174, 160, 23],
    [327, 242, 46],
    [436, 107, 17],
    [554, 172, 30],
    [488, 337, 20],
    [605, 261, 10],
    [217, 345, 16],
    [384, 393, 11],
    [288, 65, 9],
    [59, 104, 9],
    [654, 61, 8],
    [671, 384, 16],
    [39, 404, 5],
  ];
  plate(
    'graphrag',
    '#1937cc',
    `
    <defs>
      <radialGradient id="glow" cx=".4" cy=".25" r=".8"><stop stop-color="#335efe"/><stop offset="1" stop-color="#07196d"/></radialGradient>
      <radialGradient id="ball" cx=".31" cy=".21" r=".85"><stop stop-color="white"/><stop offset=".34" stop-color="#dae8ff"/><stop offset=".69" stop-color="#95b2ff"/><stop offset=".9" stop-color="#5674f5"/><stop offset="1" stop-color="#d0dbff"/></radialGradient>
      <pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="14" cy="14" r="1.05" fill="#d9e8ff" opacity=".45"/></pattern>
    </defs>
    <path d="M0 0H720V460H0Z" fill="url(#glow)"/><path d="M0 0H720V460H0Z" fill="url(#grid)"/>
    <g fill="none" stroke="#9cc2ff">
      ${repeat(15, (i) => `<ellipse cx="330" cy="244" rx="${265 + i * 11}" ry="${128 + i * 5}" transform="rotate(${-37 + i * 1.9} 330 244)" opacity=".34"/>`)}
      ${planets
        .map(([x, y], i) =>
          planets
            .slice(i + 1)
            .map(([a, b]) =>
              Math.hypot(x - a, y - b) < 261
                ? `<path d="M${x} ${y}L${a} ${b}" opacity=".8" stroke-width="1.3"/>`
                : ''
            )
            .join('')
        )
        .join('')}
      <path stroke="white" stroke-width="4" d="M-8 412L174 160L327 242L554 172L740 292"/>
    </g>
    ${repeat(60, () => `<circle cx="${Math.round(rand() * 720)}" cy="${Math.round(rand() * 460)}" r="${(rand() * 2.5).toFixed(1)}" fill="#cadfff"/>`)}
    ${planets
      .map(
        ([x, y, r]) => `<g transform="translate(${x} ${y})">
      ${r > 16 ? `<circle r="${r + 11}" fill="none" stroke="#d2e2ff"/><circle r="${r + 20}" fill="none" stroke="#b0cdff" stroke-dasharray="1 6" stroke-width="3"/>` : ''}
      <circle r="${r}" fill="url(#ball)" stroke="#e4eeff"/></g>`
      )
      .join('')}`
  );

  // Real Kannada outlines with baseline, control points and interpolation studies.
  const glyph = (weight) =>
    opentype
      .loadSync(
        `node_modules/@fontsource/noto-sans-kannada/files/noto-sans-kannada-kannada-${weight}-normal.woff`
      )
      .charToGlyph('ಕ')
      .getPath(232, 384, 400);
  const path = glyph(700);
  plate(
    'kannada',
    '#ffdfbc',
    `
    <defs><path id="letter" d="${path.toPathData(1)}"/></defs>
    <g stroke="#ce682e" fill="none" opacity=".56">
      <path d="M0 69H720M0 384H720M246 0V460M474 0V460"/>
      <path d="M0 225H720M360 0V460" stroke-dasharray="5 7"/>
      ${repeat(8, (i) => `<use href="#letter" x="${(i - 3.5) * 96}" stroke-width="1.5" opacity="${0.25 + 0.6 * (1 - Math.abs(i - 3.5) / 4)}"/>`)}
    </g>
    <use href="#letter" fill="#a6350e" stroke="#ffdfbc" stroke-width="8" paint-order="stroke"/>
    <g fill="#ffdfbc" stroke="#b33d0c" stroke-width="2">
      ${path.commands
        .filter((p, i) => p.x && i % 2 === 0)
        .map(
          (p) => `<rect x="${Math.round(p.x) - 4}" y="${Math.round(p.y) - 4}" width="8" height="8"/>`
        )
        .join('')}
    </g>
    ${repeat(39, (i) => `<path d="M${i * 19} 430v${i % 4 === 0 ? 13 : 6}M${i * 19} 30v-${i % 4 === 0 ? 13 : 6}" stroke="#b35127"/>`)}`
  );

  // Three filtering layers in an isometric projection.
  plate(
    'guardrails',
    '#c8e6dc',
    `
    <defs>
      <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle r="1" cx="12" cy="12" fill="#285c57" opacity=".4"/></pattern>
      <linearGradient id="glass" x2="1" y2="1"><stop stop-color="#f8fffa"/><stop offset=".38" stop-color="#a5e6cd"/><stop offset="1" stop-color="#249784"/></linearGradient>
      <pattern id="mesh" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#116a5d"/></pattern>
    </defs>
    <rect width="720" height="460" fill="url(#dots)"/>
    <g fill="none" stroke="#177c70" opacity=".52" stroke-dasharray="6 7">
      <path d="M130 0v460M590 0v460M360 0v460 M0 30l720 400M0 430L720 30"/>
    </g>
    ${repeat(
      3,
      (i) => `<g transform="translate(360 ${321 - 91 * i}) scale(1 .52) rotate(45)">
      <rect x="-160" y="-150" width="320" height="320" rx="21" fill="#075449" stroke="#014d3f" stroke-width="2"/>
      <rect x="-170" y="-160" width="320" height="320" rx="21" fill="url(#glass)" stroke="#faffe5" stroke-width="3"/>
      ${
        i < 2
          ? `<rect x="-160" y="-150" width="300" height="300" fill="url(#mesh)"/>`
          : `<circle cx="-10" r="121" stroke="#187966" stroke-dasharray="2 6" stroke-width="3" fill="none"/>
         <circle cx="-10" r="92" fill="#054c42"/><path transform="rotate(-45 -10 0)" d="M-60 4l34 34 60-74" stroke="#c3ffe4" stroke-width="20" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
      }
      <g fill="#116252">${repeat(4, (j) => `<circle cx="${j % 2 ? 124 : -144}" cy="${j < 2 ? 134 : -134}" r="6"/>`)}</g></g>`
    )}`
  );
  plate(
    'n8n-rag',
    '#e3deff',
    `
    <defs>
      <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="#b7b0e1"/></pattern>
      <linearGradient id="paper" x2=".5" y2="1"><stop stop-color="white"/><stop offset="1" stop-color="#cec5fc"/></linearGradient>
    </defs>
    <rect width="720" height="460" fill="url(#grid)"/>
    <g stroke="#432797" stroke-width="4" fill="none"><path d="M-10 230H217M344 230H489Q520 230 520 199V133Q520 100 553 100H725M344 230H733M489 230Q520 230 520 261V327Q520 360 553 360H733"/></g>
    ${repeat(
      3,
      (i) => `<g transform="translate(${143 + 37 * i} ${146 - 31 * i}) rotate(${-12 + 10 * i} 106 132)">
      <path d="M0 0H160L212 52V264H0Z" stroke="#4a3794" stroke-width="2" fill="url(#paper)"/>
      <path d="M160 0v52h52" fill="#9f92e4" stroke="#4a3794" stroke-width="2"/>
      <path d="M26 66h95M26 109h153M26 135h153M26 161h110M26 210h134" stroke="#725dcd" stroke-width="10"/></g>`
    )}
    ${[
      [68, 230],
      [520, 230],
      [630, 100],
      [630, 230],
      [630, 360],
    ]
      .map(
        ([x, y]) =>
          `<circle cx="${x}" cy="${y}" r="24" fill="#eeeaff" stroke="#4528a4" stroke-width="6"/><circle cx="${x}" cy="${y}" r="11" fill="#5736c7"/>`
      )
      .join('')}`
  );
}
