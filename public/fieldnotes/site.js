const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const graph = document.querySelector('#graph-scene');
const toggle = document.querySelector('#motion');
const rail = document.querySelector('#carousel');
const track = rail.querySelector('[data-slider]');
const buttons = document.querySelector('.rail-controls');
const slideStatus = document.querySelector('#rail-status');
const effect = document.querySelector('#contact-effect');
let motionOn = !reduce.matches;
let slider, railRaf = 0, graphDriver, scene, sceneTask;
let graphVisible = true, railVisible = false, contactVisible = false;
let graphLoading, sdkLoading, revealPlayed = false;

const urls = {
  anime:'https://cdn.jsdelivr.net/npm/animejs@5.0.1/dist/bundles/anime.esm.min.js',
  three:'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js',
  slider:'https://cdn.jsdelivr.net/npm/smooothy@0.0.35/dist/esm.js',
  unicorn:'https://cdn.jsdelivr.net/gh/hiunicornstudio/unicornstudio.js@v2.6.4/dist/unicornStudio.umd.js'
};

function activateCase() {
  const hash=location.hash.slice(1);
  const target=document.getElementById(hash);
  if(target?.tagName==='DETAILS') {
    target.open=true;
    requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:motionOn?'smooth':'instant'}));
  }
}
addEventListener('hashchange',activateCase);
activateCase();

function reveal() {
  if (revealPlayed || !motionOn) return;
  revealPlayed = true;
  import(urls.anime).then(({animate,stagger})=>{
    if(motionOn)animate('[data-enter]',{opacity:[.72,1],y:[16,0],duration:650,delay:stagger(85),ease:'out(3)'});
  }).catch(()=>{});
}

function railLoop() {
  if(railRaf || !slider || !motionOn || !railVisible || document.hidden) return;
  const tick=()=>{
    railRaf=0;
    if(!slider || !motionOn || !railVisible || document.hidden) return;
    slider.update();
    railRaf=requestAnimationFrame(tick);
  };
  railRaf=requestAnimationFrame(tick);
}
function setCounter(index) {
  slideStatus.textContent=String(index+1).padStart(2,'0')+' / '+String(track.children.length).padStart(2,'0');
}
function installRail() {
  if(!motionOn || !railVisible || slider || rail.dataset.loading) return;
  rail.dataset.loading='true';
  import(urls.slider).then(({default:Smooothy})=>{
    if(!motionOn || slider) return;
    rail.scrollLeft=0;
    slider=new Smooothy(track,{infinite:true,snap:true,scrollInput:false,onSlideChange:setCounter,lerpFactor:.12});
    rail.dataset.engine='smooothy';
    buttons.hidden=false;
    railLoop();
  }).catch(()=>{}).finally(()=>{delete rail.dataset.loading;});
}
function stepRail(direction) {
  if(!slider)return;
  if(direction<0)slider.goToPrev();else slider.goToNext();
  railLoop();
}
document.querySelector('#rail-prev').addEventListener('click',()=>stepRail(-1));
document.querySelector('#rail-next').addEventListener('click',()=>stepRail(1));
rail.addEventListener('keydown',e=>{
  if(!slider||!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();stepRail(e.key==='ArrowLeft'?-1:1);
});
track.addEventListener('focusin',e=>{
  if(!slider)return;
  const slide=e.target.closest('.slide');
  if(!slide)return;
  const box=slide.getBoundingClientRect(), frame=rail.getBoundingClientRect();
  if(box.right>frame.right+10 || box.left<frame.left-10)slider.goToIndex([...track.children].indexOf(slide));
});

function startGraph(THREE) {
  const renderer = new THREE.WebGLRenderer({alpha:true,antialias:false,powerPreference:'low-power'});
  renderer.setClearColor(0,0);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  const canvas=renderer.domElement;canvas.setAttribute('aria-hidden','true');
  graph.insertBefore(canvas,graph.querySelector('figcaption'));
  const camera=new THREE.PerspectiveCamera(39,1,.1,45);
  camera.position.set(0,0,7);
  const root=new THREE.Scene(),group=new THREE.Group();root.add(group);
  const color=new THREE.Color();
  const colors=[new THREE.Color('#8a96ff'),new THREE.Color('#aabaff'),new THREE.Color('#e7ef90')];
  let rng=290683;
  function rand(){rng=(Math.imul(1664525,rng)+1013904223)>>>0;return rng/4294967296;}
  const count=innerWidth<600?1200:2400;
  const bits=new Float32Array(count*3),distances=new Float32Array(count*3),positions=new Float32Array(count*3),tints=new Float32Array(count*3);
  for(let j=0;j<count;j++){
    const y=1-2*j/(count-1), a=j*2.39996323, w=Math.sqrt(1-y*y);
    const ring=rand()>.84, r=ring?1.86+rand()*.13:1.46+rand()*.21;
    let x=Math.cos(a)*w*r,z=Math.sin(a)*w*r,Y=y*r;
    if(ring){Y=(rand()-.5)*.09;const X=x;x=Math.cos(a)*r;z=Math.sin(a)*r;Y=.35*x+Y+.07*X;}
    const index=j*3;
    bits.set([x,Y,z],index);distances.set([x*1.55+(rand()-.5)*2.5,Y*1.5+(rand()-.5)*2.5,z*1.55],index);
    color.copy(colors[ring?2:(j%2)]).multiplyScalar(.66+rand()*.63);
    tints.set([color.r,color.g,color.b],index);
  }
  const geo=new THREE.BufferGeometry();
  const dynamic=new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position',dynamic);
  geo.setAttribute('color',new THREE.BufferAttribute(tints,3));
  const mat=new THREE.ShaderMaterial({
    uniforms:{ratio:{value:Math.min(devicePixelRatio,1.65)}},
    vertexShader:'varying vec3 vTint; uniform float ratio; void main(){ vTint=color; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(18./-mv.z,1.4,4.5)*ratio; }',
    fragmentShader:'varying vec3 vTint; void main(){ float d=length(gl_PointCoord-.5); float a=1.-smoothstep(.12,.5,d); gl_FragColor=vec4(vTint,a*.85); }',
    transparent:true,vertexColors:true,depthWrite:false,blending:THREE.AdditiveBlending
  });
  const points=new THREE.Points(geo,mat); points.frustumCulled=false;
  group.add(points);
  const anchors=[[-1.17,.48,.96],[-.59,1.25,.4],[.63,1.25,.58],[1.4,.32,.39],[.75,-.96,.98],[-.54,-1.36,.46],[-.34,.21,1.58],[.49,.32,1.53]];
  const links=[[0,1],[0,5],[0,6],[1,2],[1,6],[2,3],[2,7],[3,4],[3,7],[4,5],[4,7],[5,6],[6,7]];
  const gLink=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(links.flatMap(([i,j])=>[...anchors[i],...anchors[j]]),3));
  const lm=new THREE.LineBasicMaterial({color:'#a3b0ff',transparent:true,opacity:0});
  group.add(new THREE.LineSegments(gLink,lm));
  const nodeGeo=new THREE.SphereGeometry(.015,9,7);
  const nodeMat=new THREE.MeshBasicMaterial({color:'#dbeeff',transparent:true,opacity:0});
  anchors.forEach(v=>{const mesh=new THREE.Mesh(nodeGeo,nodeMat); mesh.position.set(...v);group.add(mesh);});
  let tx=0,ty=0,raf=0,last=0,spent=0;
  const move=e=>{if(!motionOn||e.pointerType==='touch')return;const rect=graph.getBoundingClientRect();tx=((e.clientX-rect.left)/rect.width-.5)*.55;ty=((e.clientY-rect.top)/rect.height-.5)*.49;};
  graph.addEventListener('pointermove',move);
  graph.addEventListener('pointerleave',()=>{tx=ty=0;});
  const resize=()=>{
    const w=graph.clientWidth,h=graph.clientHeight;
    if(w&&h){camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
  };
  const ro=new ResizeObserver(resize);ro.observe(graph);resize();
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();canvas.hidden=true;delete graph.dataset.renderer;cancelAnimationFrame(raf);raf=0;});
  const animate=t=>{
    raf=0;if(!motionOn||!graphVisible||document.hidden)return;
    spent+=last?Math.min(t-last,32):16;last=t;
    const p=1-Math.pow(1-Math.min(1,spent/1250),3);
    if(p<1||!points.userData.done){
      for(let i=0;i<positions.length;i++)positions[i]=distances[i]+(bits[i]-distances[i])*p;
      dynamic.needsUpdate=true;if(p===1)points.userData.done=true;
    }
    group.rotation.y+=(tx+spent*.00016-group.rotation.y)*.047;
    group.rotation.x+=(-ty+.12-group.rotation.x)*.05;
    lm.opacity=p*.55;nodeMat.opacity=p*.95;
    renderer.render(root,camera);
    canvas.hidden=false;
    graph.dataset.renderer='three';
    raf=requestAnimationFrame(animate);
  };
  return {
    sync(){if(motionOn&&graphVisible&&!document.hidden){if(!raf){last=0;raf=requestAnimationFrame(animate);}}else if(raf){cancelAnimationFrame(raf);raf=0;}},
    fallback(){canvas.hidden=true;delete graph.dataset.renderer;}
  };
}

function enableGraph() {
  if(!motionOn||!graphVisible)return;
  if(graphDriver){graphDriver.sync();return;}
  if(graphLoading)return;
  graphLoading=import(urls.three).then((THREE)=>{
    if(motionOn&&graphVisible){graphDriver=startGraph(THREE);graphDriver.sync();}
  }).catch(()=>{}).finally(()=>{graphLoading=null;});
}

function loadUnicorn() {
  if(!motionOn||!contactVisible||scene||sceneTask)return;
  sdkLoading ||= new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.async=true;script.src=urls.unicorn;
    script.onload=resolve;script.onerror=reject;document.head.append(script);
  });
  sceneTask=sdkLoading.then(()=>{
    if(!motionOn||!contactVisible)return;
    const sdk=window.UnicornStudio||window.unicornStudio;
    if(!sdk?.addScene)return;
    return sdk.addScene({element:effect,projectId:'oD2QBKj4GohsZCiJ4IWx',
      fps:24,scale:.8,
      initialVariables:{'Grain Amount':.13,'Noise Fill Color A':'#242f54','Noise Fill Color B':'#80947b','Blinds Amount':-.35}
    }).then(value=>{
      scene=value;
      if(!motionOn||!contactVisible||document.hidden){scene.destroy?.();scene=null;effect.replaceChildren();}
    });
  }).catch(()=>{}).finally(()=>{sceneTask=null;});
}
function stopUnicorn() {
  if(scene){scene.destroy?.();scene=null;effect.replaceChildren();}
}

function syncMotion() {
  document.documentElement.dataset.motion=motionOn?'on':'off';
  toggle.hidden=false;
  toggle.setAttribute('aria-pressed',String(motionOn));
  toggle.textContent=motionOn?'Motion on':'Motion off';
  if(!motionOn){
    if(slider){slider.destroy();slider=null;delete rail.dataset.engine;buttons.hidden=true;setCounter(0);}
    if(railRaf){cancelAnimationFrame(railRaf);railRaf=0;}
    graphDriver?.fallback();stopUnicorn();
  }else{reveal();installRail();enableGraph();loadUnicorn();}
  graphDriver?.sync();
}
toggle.addEventListener('click',()=>{motionOn=!motionOn;syncMotion();});
reduce.addEventListener('change',e=>{motionOn=!e.matches;syncMotion();});
document.addEventListener('visibilitychange',()=>{graphDriver?.sync();if(document.hidden)stopUnicorn();else{railLoop();loadUnicorn();}});
if('IntersectionObserver' in window){
  const seen=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(target===graph){graphVisible=isIntersecting;enableGraph();graphDriver?.sync();}
      if(target===rail){railVisible=isIntersecting;installRail();railLoop();}
      if(target===effect){contactVisible=isIntersecting;if(isIntersecting)loadUnicorn();else stopUnicorn();}
    }
  },{rootMargin:'50px',threshold:0.01});
  seen.observe(graph);seen.observe(rail);seen.observe(effect);
}else{railVisible=true;contactVisible=false;}
syncMotion();
