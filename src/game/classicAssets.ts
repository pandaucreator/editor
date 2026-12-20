import * as pc from 'playcanvas';
import { Parser3DS } from '../engine/map/Parser3DS';
import { buildMesh } from '../engine/render/buildMesh';

// Pin the archive revision so a future upstream change cannot silently change the game.
const ASSET_REV = '55f1377054177d1bdaaf19dfae56cb98b02a5303';
const ASSET_ROOT = `https://raw.githubusercontent.com/pandaucreator/TO-Assets/${ASSET_REV}`;
const HULL_DIR = `${ASSET_ROOT}/Hulls/hornet/old/m0`;
const TURRET_DIR = `${ASSET_ROOT}/Turrets/smoky/old/m0`;

const modelCache = new Map<string, Promise<Parser3DS>>();
const textureCache = new Map<string, Promise<pc.Texture>>();

function loadModel(url: string): Promise<Parser3DS> {
  let pending = modelCache.get(url);
  if (!pending) {
    pending = fetch(url).then(async response => {
      if (!response.ok) throw new Error(`Asset request failed (${response.status}): ${url}`);
      const buffer = await response.arrayBuffer();
      const parser = new Parser3DS();
      parser.parse(buffer, 0.01);
      if (!parser.objects.some(object => object.faces.length > 0)) {
        throw new Error(`No renderable 3DS geometry: ${url}`);
      }
      return parser;
    });
    modelCache.set(url, pending);
  }
  return pending;
}

function loadTexture(app: pc.Application, url: string): Promise<pc.Texture> {
  let pending = textureCache.get(url);
  if (!pending) {
    pending = new Promise((resolve, reject) => {
      app.assets.loadFromUrl(url, 'texture', (error, asset) => {
        if (error || !asset) reject(error ?? new Error(`Texture failed: ${url}`));
        else resolve(asset.resource as pc.Texture);
      });
    });
    textureCache.set(url, pending);
  }
  return pending;
}

async function buildModel(
  app: pc.Application,
  url: string,
  textureUrl: string,
  name: string,
  tint?: pc.Color,
): Promise<pc.Entity> {
  const [parser, texture] = await Promise.all([
    loadModel(url),
    loadTexture(app, textureUrl),
  ]);
  const root = new pc.Entity(name);
  for (const object of parser.objects) {
    if (!object.faces.length || !object.positions.length) continue;
    const mesh = buildMesh(app.graphicsDevice, {
      positions: object.positions,
      indices: object.faces,
      uvs: object.uvs ?? undefined,
    });
    const material = new pc.StandardMaterial();
    material.diffuse = tint ? new pc.Color(tint.r, tint.g, tint.b) : new pc.Color(1, 1, 1);
    material.diffuseMap = texture;
    material.useLighting = true;
    material.metalness = 0.08;
    material.gloss = 0.45;
    material.cull = pc.CULLFACE_NONE;
    material.update();
    const part = new pc.Entity(object.name || name);
    part.addComponent('render', {
      meshInstances: [new pc.MeshInstance(mesh, material)],
    });
    part.setLocalPosition(object.x, object.y, object.z);
    part.setLocalEulerAngles(
      object.rotationX * 180 / Math.PI,
      object.rotationY * 180 / Math.PI,
      object.rotationZ * 180 / Math.PI,
    );
    part.setLocalScale(object.scaleX, object.scaleY, object.scaleZ);
    root.addChild(part);
  }
  if (root.children.length === 0) throw new Error(`Empty model: ${url}`);
  return root;
}

/**
 * Replace the temporary hull/turret primitives with the archived classic
 * Hornet M0 + Smoky M0 models. Fallbacks remain visible if an asset cannot load.
 */
export async function attachClassicTank(
  app: pc.Application,
  hullFallback: pc.Entity,
  turretFallback: pc.Entity,
  turretPivot: pc.Entity,
  tint?: pc.Color,
): Promise<void> {
  try {
    const [hull, turret] = await Promise.all([
      buildModel(app, `${HULL_DIR}/hull.3ds`, `${HULL_DIR}/details.png`, 'Classic Hornet', tint),
      buildModel(app, `${TURRET_DIR}/turret.3ds`, `${TURRET_DIR}/details.png`, 'Classic Smoky'),
    ]);
    hullFallback.enabled = false;
    turretFallback.enabled = false;
    hullFallback.parent?.addChild(hull);
    turretPivot.addChild(turret);
  } catch (error) {
    console.warn('Classic Tanki model load failed; keeping the training-range fallback.', error);
  }
}

export interface ClassicMapObstacle {
  x: number;
  z: number;
  w: number;
  d: number;
}

/**
 * Read the original Arena map placement data from the editor fork. Its XML
 * provides the real prop positions; simple collision/render proxies are used
 * here until the .tara prop libraries are converted to browser-ready meshes.
 */
export async function loadClassicArenaLayout(
  app: pc.Application,
  root: pc.Entity,
): Promise<ClassicMapObstacle[]> {
  const mapUrl = new URL(`${import.meta.env.BASE_URL}maps/summer/arena_old_summer.xml`, window.location.origin);
  const response = await fetch(mapUrl);
  if (!response.ok) throw new Error(`Classic Arena map request failed: ${response.status}`);
  const xml = new DOMParser().parseFromString(await response.text(), 'application/xml');
  if (xml.querySelector('parsererror')) throw new Error('Classic Arena XML is invalid');
  const obstacles: ClassicMapObstacle[] = [];
  const floorMaterial = new pc.StandardMaterial();
  floorMaterial.diffuse = new pc.Color(0.42, 0.43, 0.38);
  floorMaterial.roughness = 0.95;
  floorMaterial.update();
  const structureMaterial = new pc.StandardMaterial();
  structureMaterial.diffuse = new pc.Color(0.36, 0.39, 0.37);
  structureMaterial.roughness = 0.9;
  structureMaterial.update();
  const bridgeMaterial = new pc.StandardMaterial();
  bridgeMaterial.diffuse = new pc.Color(0.43, 0.42, 0.36);
  bridgeMaterial.roughness = 0.9;
  bridgeMaterial.update();

  const props = Array.from(xml.querySelectorAll('static-geometry > prop'));
  for (const prop of props) {
    const library = prop.getAttribute('library-name') ?? '';
    const group = prop.getAttribute('group-name') ?? '';
    const name = prop.getAttribute('name') ?? '';
    const position = prop.querySelector('position');
    if (!position) continue;
    const x = Number(position.querySelector('x')?.textContent ?? 0) * 0.01;
    const mapY = Number(position.querySelector('y')?.textContent ?? 0) * 0.01;
    const elevation = Number(position.querySelector('z')?.textContent ?? 0) * 0.01;
    const rotation = Number(prop.querySelector('rotation > z')?.textContent ?? 0);
    const z = -mapY;
    const isFloor = /Land/i.test(library) && /Tiles/i.test(group);
    const isBridge = /Bridge/i.test(group) || /Bridge/i.test(name);
    const isWall = /Wall|Outer Walls/i.test(group) || /wall|wtile/i.test(name);
    const width = isFloor ? 5 : isBridge ? 5 : isWall ? 5 : 3;
    const depth = isFloor ? 5 : isBridge ? 3 : isWall ? 0.55 : 2.5;
    const height = isFloor ? 0.24 : isBridge ? 0.8 : isWall ? 2.8 : 1.4;
    const entity = new pc.Entity(`Arena: ${library}/${group}/${name}`);
    entity.addComponent('render', {
      type: 'box',
      material: isFloor ? floorMaterial : isBridge ? bridgeMaterial : structureMaterial,
    });
    entity.setLocalScale(width, height, depth);
    entity.setLocalPosition(x, elevation - height / 2, z);
    entity.setLocalEulerAngles(0, -rotation * 180 / Math.PI, 0);
    root.addChild(entity);
    if (!isFloor && !isBridge) {
      obstacles.push({ x, z, w: width + 1.0, d: depth + 1.0 });
    }
  }
  if (props.length === 0) throw new Error('Classic Arena map contains no static props');
  return obstacles;
}
