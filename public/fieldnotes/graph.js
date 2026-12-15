import * as T from './lib/three.js';
import { network, random, W, H } from './geometry.js';

export function createGraph(figure, onLoss) {
  const field = figure.querySelector('.field');
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });
  if (!context) return;
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const camera = new T.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 1, 2000);
  camera.position.z = 800;
  const scene = new T.Scene(),
    group = new T.Group();
  scene.add(group);
  const { dots, nodes, edges } = network();
  const rand = random(894);
  const ink = { value: 0 },
    pixels = { value: 1 };
  const coord = ({ x, y, z }) => [x, -y, z];
  const attribute = (data, n) => new T.Float32BufferAttribute(data, n);

  // Scatter once on the CPU, then interpolate entirely in the vertex shader.
  // Large graph nodes use the same coordinates as the ends of the line segments.
  function points(items, hubs) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', attribute(items.flatMap(coord), 3));
    geometry.setAttribute(
      'start',
      attribute(
        items.flatMap((p) => [
          p.x * 0.46 + (rand() - 0.5) * 580,
          -p.y * 0.46 + (rand() - 0.5) * 445,
          (rand() - 0.5) * 390,
        ]),
        3
      )
    );
    geometry.setAttribute(
      'params',
      attribute(
        items.flatMap((p) => [p.size, p.alpha ?? 1, p.tone ?? 1, rand() * 0.32]),
        4
      )
    );
    const material = new T.ShaderMaterial({
      uniforms: { ink, pixels },
      defines: { HUB: hubs ? 1 : 0 },
      vertexShader: `
        attribute vec3 start;
        attribute vec4 params;
        uniform float pixels,ink;
        varying vec3 point;
        void main(){
          float f=smoothstep(params.w,1.,ink);
          // Leave a faint outline in place while the other strands converge.
          #if HUB == 0
            if(params.w<.085)f=1.;
          #endif
          vec3 p=mix(start,position,f);
          p.x+=sin(3.14159*f)*position.y*.28;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          float size=params.x*pixels;
          #if HUB == 1
            point=vec3(params.x, smoothstep(.44,1.,ink),1.);
            gl_PointSize=max(2.,params.x>10.?size*1.92:size);
          #else
            point=vec3(size, params.y*(.34+.66*f), params.z);
            gl_PointSize=max(1.25,size+.5);
          #endif
        }`,
      fragmentShader: `
        varying vec3 point;
        void main(){
          float d=length(gl_PointCoord-.5)*2.;
          vec3 blue=vec3(.064,.225,.945);
          float alpha=1.-smoothstep(.78,1.,d);
          #if HUB == 1
            if(point.x>10.){
              blue=mix(blue,vec3(1.),smoothstep(.47,.55,d));
              alpha=(1.-smoothstep(.58,.68,d));
              if(d>.73) {
                blue=vec3(.09,.26,.96);
                alpha=.86*(1.-smoothstep(.018,.096,abs(d-.86)));
              }
            }
          #else
            blue=mix(vec3(.33,.48,1.),blue,smoothstep(.28,.55,point.z));
            alpha=(1.-smoothstep(.42,1.,d))*min(1.,point.x);
          #endif
          gl_FragColor=vec4(blue,point.y*alpha);
        }`,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    });
    const cloud = new T.Points(geometry, material);
    cloud.renderOrder = hubs ? 3 : 1;
    group.add(cloud);
  }
  points(dots, false);
  const lineGeo = new T.BufferGeometry();
  lineGeo.setAttribute(
    'position',
    attribute(
      edges.flatMap(([a, b]) => [...coord(nodes[a]), ...coord(nodes[b])]),
      3
    )
  );
  const lineMat = new T.LineBasicMaterial({
    color: 0x133be8,
    opacity: 0,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });
  const lines = new T.LineSegments(lineGeo, lineMat);
  lines.renderOrder = 2;
  group.add(lines);
  points(nodes, true);

  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute(
    'aria-label',
    'Interactive particle graph. Drag or use the arrow keys to turn the graph. Home resets the view.'
  );
  canvas.setAttribute('aria-keyshortcuts', 'ArrowLeft ArrowRight ArrowUp ArrowDown Home');
  field.append(canvas);
  let frame = 0,
    elapsed = 0,
    last = 0,
    playing = false,
    lost = false;
  let yaw = 0,
    pitch = 0,
    hoverX = 0,
    hoverY = 0,
    drag;
  const render = () => {
    if (lost) return;
    renderer.render(scene, camera);
    figure.dataset.ready = '';
  };
  function tick(now) {
    frame = 0;
    if (!playing || lost) return;
    // Limit idle drift to 30 fps, while keeping the assembly and dragging responsive.
    if (elapsed < 1900 || drag || now - last >= 32) {
      elapsed += last ? now - last : 16;
      last = now;
      ink.value = 1 - (1 - Math.min(1, elapsed / 1420)) ** 2;
      lineMat.opacity = 0.47 * Math.max(0, (ink.value - 0.67) / 0.33);
      group.rotation.y +=
        (yaw + hoverX + 0.125 * Math.sin(elapsed * 0.00036) - group.rotation.y) * 0.115;
      group.rotation.x +=
        (pitch + hoverY + 0.083 * Math.sin(elapsed * 0.00057) - group.rotation.x) * 0.115;
      render();
    }
    frame = requestAnimationFrame(tick);
  }
  function sync(active) {
    playing = active;
    if (active && !frame && !lost) {
      last = 0;
      frame = requestAnimationFrame(tick);
    }
    if (!active) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }
  const resize = new ResizeObserver(() => {
    if (lost) return;
    const width = field.clientWidth;
    if (!width) return;
    const scale = Math.min(Math.max(1.25, devicePixelRatio || 1), 2);
    pixels.value = (width * scale) / W;
    renderer.setSize(Math.round(width * scale), Math.round(field.clientHeight * scale), false);
    if (elapsed) render();
  });
  resize.observe(field);
  canvas.addEventListener('webglcontextlost', () => {
    lost = true;
    sync(false);
    delete figure.dataset.ready;
    resize.disconnect();
    canvas.remove();
    onLoss();
  });
  const clamp = (x) => Math.max(-0.55, Math.min(0.55, x));
  function rotate(x, y) {
    yaw = x;
    pitch = clamp(y);
    if (!playing) {
      group.rotation.set(pitch, yaw, 0);
      render();
    }
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary) return;
    drag = { x: e.clientX, y: e.clientY, yaw, pitch };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!e.isPrimary) return;
    if (drag) {
      rotate(
        drag.yaw + ((e.clientX - drag.x) * 3) / field.clientWidth,
        drag.pitch + ((e.clientY - drag.y) * 2) / field.clientHeight
      );
    } else if (e.pointerType === 'mouse' && playing) {
      hoverX = (e.offsetX / field.clientWidth - 0.5) * 0.36;
      hoverY = (e.offsetY / field.clientHeight - 0.5) * 0.27;
    }
  });
  canvas.addEventListener('lostpointercapture', () => {
    drag = null;
  });
  canvas.addEventListener('pointerleave', () => {
    hoverX = hoverY = 0;
  });
  canvas.addEventListener('keydown', (e) => {
    const deltas = {
      ArrowRight: [0.23, 0],
      ArrowLeft: [-0.23, 0],
      ArrowUp: [0, -0.17],
      ArrowDown: [0, 0.17],
      Home: [-yaw, -pitch],
    };
    const delta = deltas[e.key];
    if (!delta) return;
    e.preventDefault();
    rotate(yaw + delta[0], pitch + delta[1]);
  });
  return {
    sync,
    replay() {
      elapsed = 0;
      yaw = pitch = hoverX = hoverY = 0;
    },
  };
}
