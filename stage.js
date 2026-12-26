import {PARTS, MODES, SETS, speeds} from './lessons/planetary-gear.js';

/* ---------- 4. 3D MODEL ---------- */
export async function build(state){
  const THREE = await import('three');
  const {OrbitControls} = await import('three/addons/controls/OrbitControls.js');
  const stage = document.getElementById('stage'), M = 0.1, T = 0.55;           // M = tooth size (module), T = gear thickness

  const renderer = new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.shadowMap.enabled = true;
  stage.prepend(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#0f6b65');
  const camera = new THREE.PerspectiveCamera(32,1,.1,100);
  const orbit = new OrbitControls(camera, renderer.domElement);
  Object.assign(orbit,{enablePan:false,enableDamping:true,minAzimuthAngle:-1.25,maxAzimuthAngle:1.25,minPolarAngle:.5,maxPolarAngle:2.5});

  scene.add(new THREE.HemisphereLight('#ffffff','#5f9d97',1.7));
  const key = new THREE.DirectionalLight('#fff',2.4); key.position.set(-4,6,8); key.castShadow = true;
  key.shadow.mapSize.set(2048,2048); key.shadow.bias=-.0006; key.shadow.normalBias=.02;
  Object.assign(key.shadow.camera,{left:-6,right:6,top:6,bottom:-6,far:25}); scene.add(key);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60,60), new THREE.ShadowMaterial({opacity:.28}));
  wall.position.z = -2.4; wall.receiveShadow = true; scene.add(wall);

  // Toon shading: three flat bands of light
  const bands = new THREE.DataTexture(new Uint8Array([120,190,255]),3,1,THREE.RedFormat); bands.needsUpdate = true;
  const mats = {}; for(const k in PARTS) mats[k] = new THREE.MeshToonMaterial({color:PARTS[k].color,gradientMap:bands});
  const steel = {}; for(const k in PARTS) steel[k] = new THREE.MeshToonMaterial({color:k==='sun'?'#d9a21b':'#5d93b1',gradientMap:bands});
  const marks = {}; for(const k in PARTS) marks[k] = new THREE.MeshBasicMaterial({color:'#0b2624'});
  const lines = {}; for(const k in PARTS) lines[k] = new THREE.LineBasicMaterial({color:'#0b2624',transparent:true});

  // Outline of an involute gear. A tooth is centred on angle 0 (or a gap, when used as the hole of a ring).
  function outline(z, add, ded, slack, turn=0){
    const rp=M*z/2, rb=rp*Math.cos(Math.PI/9), ro=rp+add*M, ri=rp-ded*M, inv=a=>Math.tan(a)-a, pts=[];
    const half=r=>Math.PI/(2*z)+inv(Math.PI/9)-inv(Math.acos(Math.min(1,rb/r)))-slack/rp;
    const at=(r,a)=>pts.push(new THREE.Vector2(r*Math.cos(a+turn),r*Math.sin(a+turn)));
    const start=Math.max(ri,rb), N=6;
    for(let i=0;i<z;i++){
      const c=i*2*Math.PI/z;
      if(ri<start-1e-6) at(ri,c-half(start));
      for(let j=0;j<=N;j++){const r=start+(ro-start)*j/N; at(r,c-half(r));}
      for(let j=N;j>=0;j--){const r=start+(ro-start)*j/N; at(r,c+half(r));}
      if(ri<start-1e-6) at(ri,c+half(start));
    }
    return pts;
  }
  const circle=(r,x=0,y=0)=>new THREE.Path().absarc(x,y,r,0,Math.PI*2,true);
  function solid(shape,depth,kind,parent,z=0,mat=mats[kind]){
    const g=new THREE.ExtrudeGeometry(shape,{depth:depth-.04,bevelEnabled:true,bevelSize:.02,bevelOffset:-.02,bevelThickness:.02,bevelSegments:1,curveSegments:40});
    g.translate(0,0,z-depth/2+.02);
    const mesh=new THREE.Mesh(g,mat); mesh.castShadow=mesh.receiveShadow=true;
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(g,40),lines[kind]));
    parent.add(mesh); return mesh;
  }
  function rod(r,len,kind,parent,x,y,z,mat=steel[kind]){
    const s=new THREE.Shape().absarc(0,0,r,0,Math.PI*2); const m=solid(s,len,kind,parent,0,mat); m.position.set(x,y,z); return m;
  }
  function dot(kind,parent,r,size=.075){                   // painted mark, so you can see the part turn
    const m=new THREE.Mesh(new THREE.CircleGeometry(size,24),marks[kind]); m.position.set(r,0,T/2+.006); parent.add(m);
  }

  let g=null, A={sun:0,carrier:0}, now=null, set=SETS[0], setIndex=-1;
  function make(){
    if(g) scene.remove(g.root), g.root.traverse(o=>o.geometry?.dispose());
    set=SETS[state.set]; setIndex=state.set; A={sun:0,carrier:0};
    const root=new THREE.Group(), sun=new THREE.Group(), ring=new THREE.Group(), carrier=new THREE.Group();
    const D=M*(set.s+set.p)/2, rs=M*set.s/2, rp=M*set.p/2, rr=M*set.r/2;
    // sun + input shaft
    solid(new THREE.Shape(outline(set.s,.95,1.2,.004)),T,'sun',sun);
    rod(.34,1.0,'sun',sun,0,0,T/2+.5); dot('sun',sun,(rs+.34)/2+.02);
    // ring: a disc with an inside-out gear cut from it, plus six lugs
    const outer=new THREE.Shape(), R=rr+.42;
    for(let i=0;i<=360;i++){const a=i*Math.PI/180, k=Math.max(0,Math.min(1,(Math.cos(6*a)-.72)*9)), r=R+.16*k; i?outer.lineTo(r*Math.cos(a),r*Math.sin(a)):outer.moveTo(r,0);}
    outer.holes.push(new THREE.Path(outline(set.r,1.2,.95,-.004,Math.PI/set.r)));
    solid(outer,T,'ring',ring); dot('ring',ring,rr+.33,.09);
    // carrier: three-armed plate behind the gears, pins, output shaft
    const plate=new THREE.Shape();
    for(let i=0;i<=180;i++){const a=i*Math.PI/90, r=D*.62+(D*.38+.3-.0)*((1+Math.cos(3*a))/2)**1.3; i?plate.lineTo(r*Math.cos(a),r*Math.sin(a)):plate.moveTo(r,0);}
    solid(plate,.22,'carrier',carrier,-T/2-.2);
    rod(.42,1.1,'carrier',carrier,0,0,-T/2-.85);
    const pinR=Math.min(.24,rp*.38), planets=[];
    for(let i=0;i<3;i++){
      const f=i*2*Math.PI/3, x=D*Math.cos(f), y=D*Math.sin(f), p=new THREE.Group();
      rod(pinR,T+.42,'carrier',carrier,x,y,.02);
      const s=new THREE.Shape(outline(set.p,.95,1.2,.004)); s.holes.push(circle(pinR+.015));
      solid(s,T,'planet',p); dot('planet',p,(rp-.12+pinR)/2,.06); root.add(p); planets.push(p);
    }
    root.add(sun,ring,carrier); scene.add(root);
    g={root,sun,ring,carrier,planets,D,rs,rr,R};
  }

  // Name tags pinned to 3D points
  const tags={}; for(const k in PARTS){const b=document.createElement('button'); b.className='tag'; b.dataset.part=k; b.style.setProperty('--c',PARTS[k].color); stage.append(b); tags[k]=b;}
  const anchor={
    sun:()=>g.sun.localToWorld(new THREE.Vector3(0,0,T/2+1)),
    planet:()=>g.planets[0].position.clone().setZ(g.planets[0].position.z+T/2),
    ring:()=>new THREE.Vector3(-g.R*.74,-g.R*.74,g.ring.position.z+T/2),
    carrier:()=>{const f=A.carrier+2*Math.PI/3; return new THREE.Vector3(g.D*Math.cos(f),g.D*Math.sin(f),g.carrier.position.z+T/2+.23)}
  };

  let W=0,H=0;
  function fit(){
    W=stage.clientWidth; H=stage.clientHeight; renderer.setSize(W,H); camera.aspect=W/H;
    const dist=Math.max(15.2,11.6/Math.min(1,camera.aspect)*.98);
    const dir=camera.position.lengthSq()>1?camera.position.clone().normalize():new THREE.Vector3(.5,.24,1).normalize();
    orbit.minDistance=dist*.45; orbit.maxDistance=dist*1.5; camera.position.copy(dir.multiplyScalar(dist)); camera.setViewOffset(W,H,0,-H*.02,W,H);
  }
  const sizer=new ResizeObserver(fit); sizer.observe(stage); fit();

  function update(){
    if(setIndex!==state.set) make();
    for(const k in PARTS){
      const on=!state.focus||state.focus.includes(k);
      for(const m of [mats[k],steel[k],marks[k]]){ if(m.transparent===on) m.needsUpdate=true; m.transparent=!on; m.opacity=on?1:.13; m.depthWrite=on; }
      lines[k].opacity=on?1:.22;
      const mode=MODES[state.mode], role=k===mode.input?'input':k===mode.output?'output':k===mode.held?'held':'';
      tags[k].textContent=PARTS[k].name+(role?', '+role:''); tags[k].style.opacity=on?1:.35;
    }
  }
  let apart=0,last=performance.now();
  function frame(t){
    const dt=Math.min(.05,(t-last)/1000); last=t;
    const v=speeds(state.mode,set); now??={...v};
    for(const k of ['sun','carrier']) now[k]+=(v[k]-now[k])*Math.min(1,dt*5);     // ease between modes
    if(state.playing) for(const k of ['sun','carrier']) A[k]-=now[k]*dt*state.speed*.05;
    pose(dt); orbit.update(); renderer.render(scene,camera); requestAnimationFrame(frame);
  }
  function pose(dt){
    const {s,p,r}=set;
    // Everything follows from two angles, so the teeth can never slip out of mesh
    g.sun.rotation.z=A.sun; g.carrier.rotation.z=A.carrier;
    g.ring.rotation.z=Math.PI*p/r+((s+r)*A.carrier-s*A.sun)/r;
    apart+=(state.apart/100-apart)*Math.min(1,dt*9);
    g.sun.position.z=apart*2.3; g.ring.position.z=0; g.carrier.position.z=-apart*1.0;
    g.planets.forEach((o,i)=>{const f=A.carrier+i*2*Math.PI/3; o.position.set(g.D*Math.cos(f),g.D*Math.sin(f),apart*1.15); o.rotation.z=f+Math.PI+((f-A.sun)*s-Math.PI)/p;});
    wall.position.z=-2.4-apart;
    for(const k in tags){const q=anchor[k]().project(camera), w=tags[k].offsetWidth, x=Math.max(8,Math.min(W-w-8,(q.x+1)/2*W-w/2)), y=Math.max(70,Math.min(H-120,(1-q.y)/2*H-14)); tags[k].style.transform=`translate(${x}px,${y}px)`;}
  }
  update(); document.getElementById('wait').remove();
  requestAnimationFrame(frame);
  return {update};
}
