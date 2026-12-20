import * as THREE from 'three';
import { TDSLoader } from 'three/addons/loaders/TDSLoader.js';

// Tanki Classic asset-backed solo prototype.
// Source archive is pinned so model/texture paths remain reproducible.
const ASSET_ROOT = 'https://raw.githubusercontent.com/pandaucreator/TO-Assets/55f1377054177d1bdaaf19dfae56cb98b02a5303/';
const HULL_DIR = 'Hulls/hornet/m0/';
const TURRET_DIR = 'Turrets/smoky/m0/';
const BUILDINGS_DIR = 'Battle/Maps/Buildings/';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#83908a');
scene.fog = new THREE.Fog('#83908a', 55, 115);
const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 180);
camera.position.set(0, 32, 30);

scene.add(new THREE.HemisphereLight('#e8f0e6', '#4c5148', 2.0));
const sun = new THREE.DirectionalLight('#fff1d6', 2.5);
sun.position.set(-24, 42, 18);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -42; sun.shadow.camera.right = 42;
sun.shadow.camera.top = 42; sun.shadow.camera.bottom = -42;
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(72, 72),
  new THREE.MeshStandardMaterial({ color: '#777b68', roughness: 0.96 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.06;
ground.receiveShadow = true;
scene.add(ground);

const grid = new THREE.GridHelper(64, 32, '#a1a18a', '#898b77');
grid.position.y = -0.035;
(scene.add(grid));

const obstacles: { x:number; z:number; w:number; d:number }[] = [];
const wallMat = new THREE.MeshStandardMaterial({ color: '#666c66', roughness: 0.88 });
const crateMat = new THREE.MeshStandardMaterial({ color: '#88785c', roughness: 0.9 });
function block(x:number,z:number,w:number,d:number,h=2.4, material=wallMat) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material);
  mesh.position.set(x,h/2,z); mesh.castShadow = true; mesh.receiveShadow = true;
  scene.add(mesh); obstacles.push({x,z,w:w+1.5,d:d+1.5});
}
block(0,-13,15,2.2,3.5); block(-14,0,2.2,15,3); block(14,1,2.2,15,3);
block(0,14,15,2.2,3); block(-8,-7,4,4,2.4); block(8,7,4,4,2.4);
block(-8,8,3,3,1.8); block(8,-8,3,3,1.8);
for (const [x,z] of [[-23,-22],[23,-22],[-23,22],[23,22]]) block(x,z,3,3,4,crateMat);

const loadModel = (relativePath:string) => new Promise<THREE.Group>((resolve,reject) => {
  const loader = new TDSLoader();
  const slash = relativePath.lastIndexOf('/');
  loader.setResourcePath(ASSET_ROOT + relativePath.slice(0, slash + 1));
  loader.load(ASSET_ROOT + relativePath, (object) => {
    object.traverse((node) => {
      if (node instanceof THREE.Mesh) {
        node.castShadow = true; node.receiveShadow = true;
        const materials = Array.isArray(node.material) ? node.material : [node.material];
        for (const material of materials) {
          if ('map' in material && material.map) {
            material.map.colorSpace = THREE.SRGBColorSpace;
            material.map.anisotropy = renderer.capabilities.getMaxAnisotropy();
          }
          material.needsUpdate = true;
        }
      }
    });
    resolve(object);
  }, undefined, reject);
});

function fitModel(object:THREE.Group, width:number, height:number, length:number) {
  // 3DS files are commonly authored Z-up. Convert to the game's Y-up world,
  // then fit the source model to the gameplay collision envelope.
  object.rotation.x = -Math.PI / 2;
  object.updateMatrixWorld(true);
  let bounds = new THREE.Box3().setFromObject(object);
  const size = bounds.getSize(new THREE.Vector3());
  const sx = width / Math.max(size.x, 0.001);
  const sy = height / Math.max(size.y, 0.001);
  const sz = length / Math.max(size.z, 0.001);
  const scale = Math.min(sx, sy, sz);
  object.scale.multiplyScalar(scale);
  object.updateMatrixWorld(true);
  bounds = new THREE.Box3().setFromObject(object);
  const center = bounds.getCenter(new THREE.Vector3());
  object.position.sub(center);
  object.position.y += height / 2;
}

type Tank = {
  root:THREE.Group; turret:THREE.Group; x:number; z:number; hp:number;
  cooldown:number; bot:boolean; alive:boolean; respawn:number; ready:boolean;
};
let hullAsset:THREE.Group|null=null;
let turretAsset:THREE.Group|null=null;
const tanks:Tank[]=[];
function makeTank(x:number,z:number,bot=false):Tank {
  const root = new THREE.Group(); root.position.set(x,0,z); scene.add(root);
  const hull = hullAsset ? hullAsset.clone(true) : new THREE.Mesh(
    new THREE.BoxGeometry(2.5,0.9,3.3),
    new THREE.MeshStandardMaterial({color:bot?'#a34f3e':'#6c9c50',metalness:0.3,roughness:0.55})
  );
  if (!hullAsset) hull.position.y=0.55;
  root.add(hull);
  const turret = new THREE.Group(); turret.position.set(0,0.95,0); root.add(turret);
  const turretModel = turretAsset ? turretAsset.clone(true) : new THREE.Mesh(
    new THREE.CylinderGeometry(0.55,0.72,0.55,12),
    new THREE.MeshStandardMaterial({color:bot?'#9e5748':'#9eb66e',metalness:0.35,roughness:0.5})
  );
  if (!turretAsset) turretModel.position.y=0.28;
  turret.add(turretModel);
  const fallbackBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.16,2.5,10),new THREE.MeshStandardMaterial({color:'#303632',metalness:0.5,roughness:0.4}));
  fallbackBarrel.rotation.x=Math.PI/2; fallbackBarrel.position.set(0,0.28,-1.25);
  if (!turretAsset) turret.add(fallbackBarrel);
  const tank:Tank={root,turret,x,z,hp:100,cooldown:0,bot,alive:true,respawn:0,ready:!!(hullAsset&&turretAsset)};
  tanks.push(tank); return tank;
}

const player=makeTank(0,20);
const bots:Tank[]=[];
const spawnBot=()=>{const spots=[[-20,-18],[19,-18],[-20,18],[20,18],[0,-22],[-20,0],[20,0]];const p=spots[Math.floor(Math.random()*spots.length)];bots.push(makeTank(p[0],p[1],true));};
for(let i=0;i<4;i++)spawnBot();

const shotMat = new THREE.MeshStandardMaterial({color:'#ffd36a',emissive:'#8a4d13',emissiveIntensity:0.8});
type Shot={mesh:THREE.Mesh;x:number;z:number;vx:number;vz:number;life:number;owner:Tank};
const shots:Shot[]=[];
const keys=new Set<string>();
let pointerX=innerWidth/2,pointerY=innerHeight/2,fire=false,score=0,started=false;
window.addEventListener('keydown',e=>{keys.add(e.code);if(e.code==='Space')fire=true;});
window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Space')fire=false;});
canvas.addEventListener('pointermove',e=>{pointerX=e.clientX;pointerY=e.clientY;});
canvas.addEventListener('pointerdown',()=>{fire=true;});
window.addEventListener('pointerup',()=>{fire=false;});
const healthEl=document.querySelector<HTMLElement>('#health')!;
const healthbar=document.querySelector<HTMLElement>('#healthbar')!;
const scoreEl=document.querySelector<HTMLElement>('#score')!;
const statusEl=document.querySelector<HTMLElement>('#status')!;
const menu=document.querySelector<HTMLElement>('#menu')!;
document.querySelector<HTMLButtonElement>('#start')!.addEventListener('click',()=>{started=true;menu.style.display='none';statusEl.textContent='IN BATTLE';canvas.focus();});

function collides(x:number,z:number) { return obstacles.some(o=>Math.abs(x-o.x)<o.w/2 && Math.abs(z-o.z)<o.d/2); }
const raycaster=new THREE.Raycaster();
const mouse=new THREE.Vector2();
const groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
const aimPoint=new THREE.Vector3();
function getAimPoint() {
  mouse.x=(pointerX/Math.max(innerWidth,1))*2-1;
  mouse.y=-(pointerY/Math.max(innerHeight,1))*2+1;
  raycaster.setFromCamera(mouse,camera);
  raycaster.ray.intersectPlane(groundPlane,aimPoint);
  return aimPoint;
}
function shoot(tank:Tank) {
  const direction=new THREE.Vector3(0,0,-1).applyQuaternion(tank.turret.getWorldQuaternion(new THREE.Quaternion())).setY(0).normalize();
  const origin=new THREE.Vector3(tank.x,1.25,tank.z).addScaledVector(direction,2.1);
  const ball=new THREE.Mesh(new THREE.SphereGeometry(0.19,12,8),shotMat);
  ball.position.copy(origin); ball.castShadow=true; scene.add(ball);
  shots.push({mesh:ball,x:origin.x,z:origin.z,vx:direction.x*25,vz:direction.z*25,life:2.2,owner:tank});
}
function updateTank(t:Tank,dt:number) {
  t.cooldown=Math.max(0,t.cooldown-dt);
  if(!t.alive){t.respawn-=dt;if(t.respawn<=0){t.alive=true;t.hp=100;t.root.visible=true;t.x=t.bot?(Math.random()*36-18):0;t.z=t.bot?-20:20;t.root.position.set(t.x,0,t.z);}return;}
  if(!t.bot) {
    const forward=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0);
    const turn=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);
    if(turn)t.root.rotation.y-=turn*dt*2.4;
    if(forward){const dir=new THREE.Vector3(0,0,-1).applyQuaternion(t.root.quaternion);const nx=t.x+dir.x*forward*dt*9,nz=t.z+dir.z*forward*dt*9;if(!collides(nx,nz)){t.x=nx;t.z=nz;}}
    const aim=getAimPoint();t.turret.lookAt(aim.x,t.turret.getWorldPosition(new THREE.Vector3()).y,aim.z);
    if(fire&&t.cooldown<=0){shoot(t);t.cooldown=0.58;}
  } else {
    const dx=player.x-t.x,dz=player.z-t.z,dist=Math.hypot(dx,dz);
    t.turret.lookAt(player.x,t.turret.getWorldPosition(new THREE.Vector3()).y,player.z);
    if(dist>8){const nx=t.x+dx/dist*dt*3.1,nz=t.z+dz/dist*dt*3.1;if(!collides(nx,nz)){t.x=nx;t.z=nz;}}
    if(dist<27&&t.cooldown<=0){shoot(t);t.cooldown=1.3+Math.random()*0.8;}
  }
  t.root.position.set(t.x,0,t.z);
}
let previous=0;
function frame(time:number) {
  requestAnimationFrame(frame);
  const dt=Math.min((time-previous)/1000||0,0.05);previous=time;
  if(started) {
    updateTank(player,dt);for(const bot of bots)updateTank(bot,dt);
    for(let i=shots.length-1;i>=0;i--){
      const s=shots[i];s.life-=dt;s.x+=s.vx*dt;s.z+=s.vz*dt;s.mesh.position.set(s.x,0.85,s.z);
      let hit=collides(s.x,s.z)||Math.abs(s.x)>31||Math.abs(s.z)>31;
      const targets=s.owner===player?bots:[player];
      for(const target of targets){if(!target.alive)continue;if(Math.hypot(target.x-s.x,target.z-s.z)<1.9){target.hp-=s.owner===player?34:12;hit=true;if(target.hp<=0){target.alive=false;target.respawn=target.bot?2.5:3;target.root.visible=false;if(s.owner===player){score++;scoreEl.textContent=String(score);}}}}
      if(hit||s.life<=0){scene.remove(s.mesh);s.mesh.geometry.dispose();shots.splice(i,1);}
    }
    healthEl.textContent=String(Math.max(0,Math.round(player.hp)));healthbar.style.width=Math.max(0,player.hp)+'%';
    if(player.hp<=0&&player.alive){player.alive=false;player.respawn=3;player.root.visible=false;statusEl.textContent='REBUILDING HULL';}
    else if(player.alive)statusEl.textContent='IN BATTLE';
    camera.position.lerp(new THREE.Vector3(player.x,32,player.z+30),Math.min(1,dt*3));
    camera.lookAt(player.x,0,player.z);
  }
  renderer.render(scene,camera);
}
function resize(){const w=window.innerWidth,h=window.innerHeight;renderer.setSize(w,h,false);camera.aspect=w/Math.max(h,1);camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);resize();requestAnimationFrame(frame);

async function loadOriginalAssets() {
  try {
    const [hull, turret] = await Promise.all([
      loadModel(HULL_DIR+'hull.3ds'),
      loadModel(TURRET_DIR+'turret.3ds')
    ]);
    fitModel(hull,2.7,1.35,3.6);fitModel(turret,1.7,1.05,2.4);
    hullAsset=hull;turretAsset=turret;
    for(const tank of tanks) {
      const oldHull=tank.root.children[0];tank.root.remove(oldHull);
      const newHull=hull.clone(true);tank.root.add(newHull);
      const newTurret= new THREE.Group();newTurret.position.set(0,0.95,0);newTurret.add(turret.clone(true));
      tank.root.remove(tank.turret);tank.root.add(newTurret);tank.turret=newTurret;tank.ready=true;
      if(tank.bot) {
        newHull.traverse(n=>{if(n instanceof THREE.Mesh){n.material=Array.isArray(n.material)?n.material.map(m=>m.clone()):n.material.clone();}});
      }
    }
    statusEl.textContent=started?'IN BATTLE':'ASSETS LOADED';
  } catch(error) {
    console.error('Tanki Classic source models could not be loaded:',error);
    statusEl.textContent='MODEL LOAD FAILED — CHECK ASSET SOURCE';
  }
}
async function loadArenaProps() {
  const props=['bot1_6.3ds','comb.3ds','porch1.3ds','wtile_1.3ds'];
  const placements=[[-24,-8,0.9],[23,5,1.2],[-22,12,0.8],[22,-14,1.1]];
  for(let i=0;i<props.length;i++) {
    try {
      const object=await loadModel(BUILDINGS_DIR+props[i]);
      object.scale.setScalar(1.6);object.position.set(placements[i][0],0,placements[i][1]);
      object.rotation.x=-Math.PI/2;object.rotation.y=placements[i][2];
      scene.add(object);
    } catch(error) { console.warn('Optional original map prop unavailable:',props[i],error); }
  }
}
void loadOriginalAssets();
void loadArenaProps();
