import { createCanvas } from '@napi-rs/canvas';
import { writeFileSync } from 'node:fs';
import { W, H, network } from '../public/fieldnotes/geometry.js';

export function poster() {
  const canvas = createCanvas(W * 2, H * 2),
    c = canvas.getContext('2d');
  const { dots, nodes, edges } = network();
  c.fillStyle = '#fafaf8';
  c.fillRect(0, 0, W * 2, H * 2);
  c.scale(2, 2);
  c.translate(W / 2, H / 2);
  function circle(p, d) {
    c.beginPath();
    c.arc(p.x, p.y, d / 2, 0, Math.PI * 2);
    c.fill();
  }
  for (const p of dots) {
    c.globalAlpha = p.alpha;
    c.fillStyle = p.tone < 0.42 ? '#557bff' : '#103ff3';
    circle(p, p.size);
  }
  c.globalAlpha = 0.45;
  c.lineWidth = 0.74;
  c.strokeStyle = '#143be8';
  for (const [i, j] of edges) {
    c.beginPath();
    c.moveTo(nodes[i].x, nodes[i].y);
    c.lineTo(nodes[j].x, nodes[j].y);
    c.stroke();
  }
  c.globalAlpha = 1;
  for (const p of nodes) {
    if (p.size > 10) {
      c.fillStyle = '#ffffff';
      circle(p, p.size + 3);
      c.lineWidth = 0.8;
      c.beginPath();
      c.arc(p.x, p.y, p.size * 0.86, 0, Math.PI * 2);
      c.stroke();
    }
    c.fillStyle = '#153bf0';
    circle(p, p.size);
  }
  writeFileSync('public/fieldnotes/art/network.webp', canvas.toBuffer('image/webp', 87));
}
