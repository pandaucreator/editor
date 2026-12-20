import * as pc from 'playcanvas';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const app = new pc.Application(canvas, {
  graphicsDeviceOptions: { antialias: true, alpha: false },
});
app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
app.setCanvasResolution(pc.RESOLUTION_AUTO);
app.scene.ambientLight = new pc.Color(0.48, 0.52, 0.48);
app.start();

const mat = (color: string, metalness = 0.12, gloss = 0.35) => {
  const m = new pc.StandardMaterial();
  const hex = color.replace('#', '');
  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;
  m.diffuse = new pc.Color(r, g, b);
  m.metalness = metalness;
  m.gloss = gloss;
  m.update();
  return m;
};
const groundMat = mat('#777b65', 0, 0.1);
const wallMat = mat('#666b65');
const crateMat = mat('#88785c');
const playerMat = mat('#6c9c50', 0.35);
const turretMat = mat('#9eb66e', 0.4);
const enemyMat = mat('#a34f3e', 0.25);
const darkMat = mat('#252c2a', 0.2);
const shotMat = mat('#ffd36a', 0.2, 0.8);

function box(name: string, position: pc.Vec3, scale: pc.Vec3, material: pc.StandardMaterial, parent?: pc.Entity) {
  const e = new pc.Entity(name);
  e.addComponent('render', { type: 'box', material });
  e.setLocalScale(scale);
  e.setPosition(position);
  (parent ?? app.root).addChild(e);
  return e;
}
function cylinder(name: string, position: pc.Vec3, scale: pc.Vec3, material: pc.StandardMaterial, parent?: pc.Entity) {
  const e = new pc.Entity(name);
  e.addComponent('render', { type: 'cylinder', material });
  e.setLocalScale(scale);
  e.setPosition(position);
  (parent ?? app.root).addChild(e);
  return e;
}

const cameraEntity = new pc.Entity('Battle camera');
cameraEntity.addComponent('camera', { clearColor: new pc.Color(0.37, 0.43, 0.39), fov: 48, farClip: 500 });
cameraEntity.setPosition(0, 32, 30);
cameraEntity.lookAt(0, 0, 0);
app.root.addChild(cameraEntity);
const camera = cameraEntity.camera!;
const sun = new pc.Entity('Sun');
sun.addComponent('light', { type: 'directional', color: new pc.Color(1, 0.94, 0.8), intensity: 1.25, castShadows: true });
sun.setEulerAngles(48, 28, 0);
app.root.addChild(sun);

box('Arena floor', new pc.Vec3(0, -0.55, 0), new pc.Vec3(64, 1, 64), groundMat);
for (let i = -30; i <= 30; i += 5) {
  box('Ground marking', new pc.Vec3(i, -0.035, 0), new pc.Vec3(0.035, 0.02, 60), mat('#92917a', 0, 0));
  box('Ground marking', new pc.Vec3(0, -0.034, i), new pc.Vec3(60, 0.02, 0.035), mat('#92917a', 0, 0));
}
const obstacles: {x:number;z:number;w:number;d:number}[] = [];
function obstacle(x:number,z:number,w:number,d:number,h=2.2) {
  box('Arena obstacle', new pc.Vec3(x,h/2-0.05,z), new pc.Vec3(w,h,d), wallMat);
  obstacles.push({x,z,w:w+1.8,d:d+1.8});
}
obstacle(0,-13,15,2.2,3.5); obstacle(-14,0,2.2,15,3); obstacle(14,1,2.2,15,3);
obstacle(0,14,15,2.2,3); obstacle(-8,-7,4,4,2.4); obstacle(8,7,4,4,2.4);
obstacle(-8,8,3,3,1.8); obstacle(8,-8,3,3,1.8);
for (const [x,z] of [[-23,-22],[23,-22],[-23,22],[23,22]] as number[][]) {
  box('Range tower', new pc.Vec3(x,2,z), new pc.Vec3(3,4,3), crateMat);
}

type Tank = { root: pc.Entity; turret: pc.Entity; x:number; z:number; hp:number; cooldown:number; bot:boolean; alive:boolean; respawn:number };
function makeTank(x:number,z:number,bot=false): Tank {
  const root = new pc.Entity(bot ? 'Training bot' : 'Player tank');
  root.setPosition(x,0,z); app.root.addChild(root);
  box('Armoured hull',new pc.Vec3(0,0.72,0),new pc.Vec3(2.6,0.85,3.5),bot?enemyMat:playerMat,root);
  box('Left track',new pc.Vec3(-1.42,0.42,0),new pc.Vec3(0.42,0.7,3.8),darkMat,root);
  box('Right track',new pc.Vec3(1.42,0.42,0),new pc.Vec3(0.42,0.7,3.8),darkMat,root);
  const turret = new pc.Entity('Rotating turret');
  turret.setPosition(0,1.18,0); root.addChild(turret);
  cylinder('Turret ring',new pc.Vec3(0,0,0),new pc.Vec3(1.55,0.34,1.55),darkMat,turret);
  box('Turret body',new pc.Vec3(0,0.22,0),new pc.Vec3(1.35,0.48,1.55),bot?enemyMat:turretMat,turret);
  box('Smoky cannon',new pc.Vec3(0,0.22,-1.15),new pc.Vec3(0.28,0.28,2.6),darkMat,turret);
  return {root,turret,x,z,hp:100,cooldown:0,bot,alive:true,respawn:0};
}
const player=makeTank(0,20);
const bots:Tank[]=[];
const spawnBot=()=>{const spots=[[-20,-18],[19,-18],[-20,18],[20,18],[0,-22],[-20,0],[20,0]];const p=spots[Math.floor(Math.random()*spots.length)];bots.push(makeTank(p[0],p[1],true));};
for(let i=0;i<4;i++)spawnBot();

type Shot={entity:pc.Entity;x:number;z:number;vx:number;vz:number;life:number;owner:Tank};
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

function aimPoint():pc.Vec3 {
  const near=camera.screenToWorld(pointerX,pointerY,1);
  const far=camera.screenToWorld(pointerX,pointerY,100);
  const dir=far.clone().sub(near);
  const t=-near.y/dir.y;
  return near.add(dir.mulScalar(t));
}
function shoot(tank:Tank) {
  const forward=tank.turret.forward.clone(); forward.y=0; forward.normalize();
  const origin=tank.root.getPosition().clone().add(new pc.Vec3(0,1.35,0)).add(forward.clone().mulScalar(2.1));
  const ball=new pc.Entity('Smoky projectile');
  ball.addComponent('render',{type:'sphere',material:shotMat});
  ball.setLocalScale(0.38,0.38,0.38); ball.setPosition(origin); app.root.addChild(ball);
  shots.push({entity:ball,x:origin.x,z:origin.z,vx:forward.x*25,vz:forward.z*25,life:2.2,owner:tank});
}
function collides(x:number,z:number) { return obstacles.some(o=>Math.abs(x-o.x)<o.w/2 && Math.abs(z-o.z)<o.d/2); }
function updateTank(t:Tank,dt:number) {
  t.cooldown=Math.max(0,t.cooldown-dt);
  if(!t.alive){t.respawn-=dt;if(t.respawn<=0){t.alive=true;t.hp=100;t.root.enabled=true;t.x=t.bot?(Math.random()*36-18):0;t.z=t.bot?-20:20;t.root.setPosition(t.x,0,t.z);}return;}
  if(!t.bot) {
    const forward=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0);
    const side=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);
    if(forward||side){const a=Math.atan2(side,-forward);t.root.rotate(0,a*dt*2.4,0);const f=t.root.forward;const nx=t.x+f.x*forward*dt*9;const nz=t.z+f.z*forward*dt*9;if(!collides(nx,nz)){t.x=nx;t.z=nz;}}
    const target=aimPoint();t.turret.lookAt(target.x,t.turret.getPosition().y,target.z);
    if(fire&&t.cooldown<=0){shoot(t);t.cooldown=0.58;}
  } else {
    const dx=player.x-t.x,dz=player.z-t.z,dist=Math.hypot(dx,dz);
    t.turret.lookAt(player.x,t.turret.getPosition().y,player.z);
    if(dist>8){const nx=t.x+dx/dist*dt*3.1,nz=t.z+dz/dist*dt*3.1;if(!collides(nx,nz)){t.x=nx;t.z=nz;}}
    if(dist<27&&t.cooldown<=0){shoot(t);t.cooldown=1.3+Math.random()*0.8;}
  }
  t.root.setPosition(t.x,0,t.z);
}
app.on('update',(dt:number)=>{
  if(!started)return;
  updateTank(player,dt); for(const bot of bots)updateTank(bot,dt);
  for(let i=shots.length-1;i>=0;i--){
    const s=shots[i];s.life-=dt;s.x+=s.vx*dt;s.z+=s.vz*dt;s.entity.setPosition(s.x,0.85,s.z);
    let hit=false;
    if(collides(s.x,s.z)||Math.abs(s.x)>31||Math.abs(s.z)>31)hit=true;
    const targets=s.owner===player?bots:[player];
    for(const target of targets){if(!target.alive)continue;if(Math.hypot(target.x-s.x,target.z-s.z)<1.9){target.hp-=s.owner===player?34:12;hit=true;if(target.hp<=0){target.alive=false;target.respawn=target.bot?2.5:3;target.root.enabled=false;if(s.owner===player){score++;scoreEl.textContent=String(score);}}}}
    if(hit||s.life<=0){s.entity.destroy();shots.splice(i,1);}
  }
  healthEl.textContent=String(Math.max(0,Math.round(player.hp)));healthbar.style.width=Math.max(0,player.hp)+'%';
  if(player.hp<=0&&player.alive){player.alive=false;player.respawn=3;player.root.enabled=false;statusEl.textContent='REBUILDING HULL';}
  else if(player.alive)statusEl.textContent='IN BATTLE';
  cameraEntity.setPosition(player.x+0,32,player.z+30);cameraEntity.lookAt(player.x,0,player.z);
});
window.addEventListener('resize',()=>app.resizeCanvas());
