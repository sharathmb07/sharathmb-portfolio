// One deterministic point cloud for both the printed plate and the WebGL scene.
// Coordinates are in a 720 by 570 design space, with positive y down.
export const W = 720,
  H = 570;
export function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

const { sin, cos, hypot, PI } = Math;
const tau = PI * 2;
function spine(t) {
  const a = 2 * t - 0.53,
    b = 3 * t + 0.83;
  const r = 164 + 93 * cos(b);
  return [r * cos(a) * 1.08, r * sin(a) * 0.8 - r * cos(a) * 0.19, 101 * sin(b)];
}

export function network() {
  const rand = random(6459),
    dots = [],
    nodes = [],
    edges = [];
  const jitter = () => rand() + rand() + rand() - 1.5;
  function surface(t, phi, r) {
    const p = spine(t),
      q = spine(t + 0.002);
    const dx = q[0] - p[0],
      dy = q[1] - p[1],
      dz = q[2] - p[2];
    const l = hypot(dx, dy),
      m = hypot(dx, dy, dz);
    const u = r * cos(phi),
      v = r * sin(phi);
    return [
      p[0] - (u * dy) / l - (v * dx * dz) / (l * m),
      p[1] + (u * dx) / l - (v * dy * dz) / (l * m),
      p[2] + (v * l) / m,
    ];
  }

  // Fine strands wrap around the curve. The near side carries the darkest ink.
  for (let i = 0; i < 74; i++) {
    const angle = (tau * i) / 74,
      n = 435;
    for (let j = 0; j < n; j++) {
      const t = ((j + rand() * 0.26) * tau) / n;
      const phi = angle + 2 * t + 0.65 * sin(3 * t);
      const w = 43 + 12 * sin(3 * t + 0.8) + 9 * sin(5 * t + 0.2);
      const d = rand(),
        noise = d < 0.075 ? 78 : d < 0.18 ? 16 : 1;
      const r = w * (1 + 0.13 * sin(4 * phi + 3 * t)) + noise * jitter();
      const [x, y, z] = surface(t, phi, r);
      const strength = (z + 182) / 360;
      const size = (0.98 + rand() * 1.68) * (d < 0.08 ? 0.84 : 1);
      dots.push({
        x: x + jitter() * noise * 0.24,
        y: y + jitter() * noise * 0.24,
        z,
        size,
        alpha: Math.min(0.98, (0.12 + 1.13 * strength) * (d < 0.08 ? 0.58 : 1)),
        tone: strength,
      });
    }
  }
  for (let i = 0; i < 1450; i++) {
    const t = rand() * tau,
      r = rand() ** 0.5;
    dots.push({
      x: 352 * cos(t) * r,
      y: 277 * sin(t) * r,
      z: rand() * 280 - 140,
      size: 0.6 + rand() * 1.65,
      alpha: 0.12 + rand() * 0.38,
      tone: rand(),
    });
  }

  // Build a connected scaffold, with satellites anchored to nearby vertices.
  function node(x, y, z, size) {
    nodes.push({ x, y, z, size });
    return nodes.length - 1;
  }
  const n = 29;
  for (let i = 0; i < n; i++) {
    const t = (tau * (i + rand() * 0.42)) / n;
    node(...surface(t, rand() * tau, 22 + rand() * 39), i % 5 === 0 ? 13 : 4 + rand() * 5);
    edges.push([i, (i + 1) % n]);
  }
  for (let i = 0; i < 21; i++) {
    const t = (tau * (i + rand() * 0.8)) / 21,
      r = 0.73 + rand() * 0.29;
    node(cos(t) * 331 * r, sin(t) * 262 * r, rand() * 172 - 86, i % 6 === 0 ? 11 : 3 + rand() * 5);
  }
  for (let i = 0; i < nodes.length; i++) {
    const p = nodes[i];
    const nearest = nodes
      .slice(0, i < n ? n : i)
      .map((q, j) => ({
        j,
        distance: hypot(p.x - q.x, p.y - q.y, 0.26 * (p.z - q.z)),
      }))
      .filter(
        (e) => e.j !== i && !edges.some(([a, b]) => (a === i && b === e.j) || (a === e.j && b === i))
      )
      .sort((a, b) => a.distance - b.distance);
    for (const { j } of nearest.slice(0, i < n ? 1 : 3)) edges.push([i, j]);
  }
  return { dots, nodes, edges };
}
