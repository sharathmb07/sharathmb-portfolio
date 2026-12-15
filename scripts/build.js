import { mkdirSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';
import { illustrations } from './art.js';
import { pages } from './pages.js';
import { poster } from './poster.js';

const base = 'public/fieldnotes/';
for (const dir of ['art', 'cases', 'lib']) mkdirSync(base + dir, { recursive: true });

const fonts = {
  inter: ['@fontsource-variable/inter', 'inter-latin-wght-normal'],
  serif: ['@fontsource/instrument-serif', 'instrument-serif-latin-400-italic'],
  mono: ['@fontsource/ibm-plex-mono', 'ibm-plex-mono-latin-500-normal'],
};
for (const [id, [pkg, file]] of Object.entries(fonts)) {
  copyFileSync(`node_modules/${pkg}/files/${file}.woff2`, base + 'lib/' + id + '.woff2');
}
const packages = [
  ...Object.values(fonts).map(([pkg]) => pkg),
  '@fontsource/noto-sans-kannada',
  'three',
  'animejs',
  'smooothy',
  'virtual-scroll',
  'tiny-emitter',
];
const notices = packages.map((pkg) => {
  const dir = 'node_modules/' + pkg + '/';
  const file = ['LICENSE', 'LICENSE.md', 'LICENSE.txt'].find((f) => {
    try {
      readFileSync(dir + f);
      return true;
    } catch {
      return false;
    }
  });
  return pkg + '\n' + readFileSync(dir + file, 'utf8').trim();
});
writeFileSync(base + 'lib/NOTICES.txt', notices.join('\n\n') + '\n');

const vendors = {
  three:
    'export {WebGLRenderer, Scene, Group, OrthographicCamera, Points, BufferGeometry, Float32BufferAttribute, ShaderMaterial, LineSegments, LineBasicMaterial} from "three"',
  smooothy: 'export {default} from "smooothy"',
  anime: 'export {animate, stagger} from "animejs"',
};
for (const [name, contents] of Object.entries(vendors)) {
  await build({
    stdin: { contents, resolveDir: process.cwd() },
    bundle: true,
    format: 'esm',
    target: 'es2022',
    // Keep bundled shader strings escaped in the generated JavaScript.
    supported: { 'template-literal': false },
    minify: true,
    legalComments: 'inline',
    outfile: base + 'lib/' + name + '.js',
  });
}

illustrations();
poster();
pages();
console.log('Built the portfolio and four static case studies in public/.');
