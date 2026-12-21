import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Plus, Save, RotateCw, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Trash2, Upload, Building2, Layers, Sofa, TreePine, Eye, CheckCircle2, Copy } from 'lucide-react';
import { normalizeScene, ROOM_TYPES, roomSize } from './sceneSchema.js';

const clone = value => JSON.parse(JSON.stringify(value));
const makeId = prefix => prefix + '-' + (globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2, 7));

function addBox(parent, x, y, z, w, h, d, color, opacity = 1) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: .82, transparent: opacity < 1, opacity });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function addCylinder(parent, x, y, z, radius, height, color, segments = 16) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, segments), new THREE.MeshStandardMaterial({ color, roughness: .72 }));
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function addSphere(parent, x, y, z, sx, sy, sz, color) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(.5, 16, 12), new THREE.MeshStandardMaterial({ color, roughness: .75 }));
  mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function drawFurniture(parent, kind, w, d, color) {
  const wood = '#79583f', light = '#d8c9b5', metal = '#b4b8b5', cushion = '#d2c4b2';
  if (kind === 'sofa' || kind === 'sofa-l') {
    addBox(parent, 0, .31, 0, w, .42, d, color);
    addBox(parent, 0, .78, -d * .42, w, .68, .22, color);
    addBox(parent, -w * .43, .58, 0, .20, .55, d, color);
    addBox(parent, w * .43, .58, 0, .20, .55, d, color);
    for (let i = -1; i <= 1; i++) addBox(parent, i * w * .23, .57, .02, w * .20, .12, d * .66, cushion);
    if (kind === 'sofa-l') addBox(parent, w * .34, .31, -d * .8, w * .34, .42, d * 1.15, color);
    return;
  }
  if (kind === 'bed') {
    addBox(parent, 0, .24, 0, w, .4, d, wood);
    addBox(parent, 0, .49, 0, w * .94, .22, d * .94, color);
    addBox(parent, 0, .85, -d * .44, w, .85, .14, wood);
    addBox(parent, -w * .25, .65, -d * .29, w * .36, .16, d * .22, light);
    addBox(parent, w * .25, .65, -d * .29, w * .36, .16, d * .22, light);
    addBox(parent, 0, .61, d * .22, w * .9, .06, d * .30, cushion);
    return;
  }
  if (['table', 'dining', 'desk', 'counter'].includes(kind)) {
    const topY = kind === 'counter' ? .98 : .78;
    addBox(parent, 0, topY, 0, w, .12, d, color || wood);
    if (kind === 'counter') addBox(parent, 0, topY + .10, 0, w * .98, .08, d * .96, '#e6e4dc');
    else for (const x of [-1, 1]) for (const z of [-1, 1]) addBox(parent, x * w * .42, topY / 2, z * d * .40, .08, topY, .08, wood);
    return;
  }
  if (['console', 'wardrobe', 'fridge', 'vanity'].includes(kind)) {
    const height = kind === 'wardrobe' ? 2.1 : kind === 'fridge' ? 1.85 : kind === 'vanity' ? .85 : .72;
    addBox(parent, 0, height / 2, 0, w, height, d, color || wood);
    if (kind === 'vanity') addBox(parent, 0, height + .045, 0, w * 1.04, .09, d * 1.04, '#e6e4dc');
    if (kind === 'wardrobe' || kind === 'fridge') {
      addBox(parent, 0, height * .52, d / 2 + .012, .025, height * .78, .025, metal);
      addBox(parent, -w * .18, height * .52, d / 2 + .035, .035, .10, .045, metal);
      addBox(parent, w * .18, height * .52, d / 2 + .035, .035, .10, .045, metal);
    }
    return;
  }
  if (kind === 'toilet') {
    addBox(parent, 0, .24, 0, w * .62, .46, d * .70, '#f0f0e9');
    addSphere(parent, 0, .45, d * .05, w * .72, .20, d * .85, '#f6f5ee');
    addBox(parent, 0, .70, -d * .32, w * .72, .58, .22, '#e4e7e2');
    return;
  }
  if (kind === 'shower') {
    const glass = new THREE.MeshStandardMaterial({ color: '#9ac4c7', transparent: true, opacity: .36, roughness: .1 });
    const panel = new THREE.Mesh(new THREE.BoxGeometry(.045, 2.05, d), glass);
    panel.position.set(w * .47, 1.05, 0); parent.add(panel);
    addBox(parent, 0, .05, 0, w, .10, d, '#c7d2cf');
    addBox(parent, w * .46, 1.05, 0, .06, 2.1, .06, metal);
    return;
  }
  if (kind === 'plant') {
    addCylinder(parent, 0, .20, 0, Math.min(w, d) * .34, .4, '#9e7755');
    addCylinder(parent, 0, .76, 0, .055, 1.0, wood, 10);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.399, rad = Math.min(w, d) * (.22 + (i % 2) * .08);
      addSphere(parent, Math.cos(a) * rad, 1.04 + (i % 3) * .17, Math.sin(a) * rad, .34, .42, .30, i % 2 ? '#4c8057' : '#6a9a66');
    }
    return;
  }
  if (kind === 'lamp') {
    addCylinder(parent, 0, .08, 0, Math.min(w, d) * .38, .16, metal);
    addCylinder(parent, 0, .66, 0, .035, 1.15, metal, 12);
    addSphere(parent, 0, 1.32, 0, .35, .38, .35, '#e8d4a7');
    return;
  }
  if (kind === 'rug') { addBox(parent, 0, .035, 0, w, .05, d, color || '#9a8070'); return; }
  addBox(parent, 0, .42, 0, w, .84, d, color || wood);
}

function starterRooms(bhk) {
  const rooms = [
    { name: 'Living room', x: -3, z: -5, width: 5.2, depth: 4.2 },
    { name: 'Kitchen', x: 3.1, z: -5, width: 3, depth: 3.1 },
    { name: 'Dining room', x: 3, z: -.6, width: 3.2, depth: 3 },
    { name: 'Bathroom', x: 5.6, z: 3, width: 2.1, depth: 2.4 },
    { name: 'Master bedroom', x: -3, z: 3.1, width: 4.2, depth: 4 }
  ];
  for (let i = 1; i < bhk; i++) rooms.push({ name: 'Bedroom ' + (i + 1), x: 2.7, z: 3 + (i - 1) * 4.5, width: 3.8, depth: 3.7 });
  rooms.push({ name: 'Balcony', x: -3, z: 7.7, width: 5.2, depth: 1.5 });
  return rooms.map((room, i) => {
    const goods = room.name === 'Living room'
      ? [{ catalogId: 'sofa-3-seat', name: '3-seat sofa', x: 0, z: .5, color: '#8c7664' }, { catalogId: 'coffee-table', name: 'Coffee table', x: 0, z: -.7, color: '#79583d' }]
      : room.name === 'Master bedroom' ? [{ catalogId: 'bed-queen', name: 'Queen bed', x: 0, z: 0, color: '#d4c2aa' }]
      : room.name === 'Kitchen' ? [{ catalogId: 'kitchen-counter', name: 'Kitchen counter', x: 0, z: -.9, color: '#b8b7ad' }] : [];
    return { id: makeId('room'), ...room, rotation: 0, goods: goods.map(g => ({ id: makeId('good'), ...g, rotation: 0 })) };
  });
}

export function ScenePreview({ scene, selected, onSelect, previewOnly = false }) {
  const host = useRef(null), engine = useRef(null), pick = useRef(onSelect);
  useEffect(() => { pick.current = onSelect; }, [onSelect]);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(Math.max(1, el.clientWidth), Math.max(1, el.clientHeight));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    el.appendChild(renderer.domElement);
    const world = new THREE.Scene();
    world.background = new THREE.Color('#c6d5d0');
    world.fog = new THREE.Fog('#c6d5d0', 120, 300);
    const camera = new THREE.PerspectiveCamera(42, Math.max(1, el.clientWidth) / Math.max(1, el.clientHeight), .1, 1200);
    camera.position.set(36, 30, 42);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 5, 0);
    controls.maxPolarAngle = Math.PI * .49;
    controls.minDistance = 9;
    controls.maxDistance = 800;
    world.add(new THREE.HemisphereLight('#f1f4ee', '#687a70', 2.0));
    const sun = new THREE.DirectionalLight('#fff1d8', 3.1);
    sun.position.set(-35, 65, 24);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    world.add(sun);
    const ground = addBox(world, 0, -.35, 0, 1000, .5, 1000, '#aab9a7');
    const grid = new THREE.GridHelper(300, 120, '#82988c', '#a6b5ac');
    grid.position.y = -.08; world.add(grid);
    const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2(), clickable = [];
    const onPointer = e => {
      if (previewOnly) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(clickable, true)[0];
      if (hit) {
        let object = hit.object;
        while (object && !object.userData.pick) object = object.parent;
        if (object?.userData.pick) pick.current?.(object.userData.pick);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointer);
    engine.current = { renderer, world, camera, controls, clickable, ground };
    let frame;
    const animate = () => { frame = requestAnimationFrame(animate); controls.update(); renderer.render(world, camera); };
    animate();
    const resize = new ResizeObserver(() => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
    });
    resize.observe(el);
    return () => {
      cancelAnimationFrame(frame); resize.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointer);
      controls.dispose();
      world.traverse(object => {
        object.geometry?.dispose?.();
        if (Array.isArray(object.material)) object.material.forEach(m => m.dispose());
        else object.material?.dispose?.();
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
      engine.current = null;
    };
  }, [previewOnly]);

  useEffect(() => {
    const e = engine.current;
    if (!e) return;
    const { world, clickable, ground } = e;
    let active = true;
    for (const child of [...world.children]) {
      if (!child.userData.generated) continue;
      world.remove(child);
      child.traverse(object => {
        object.geometry?.dispose?.();
        if (Array.isArray(object.material)) object.material.forEach(m => m.dispose());
        else object.material?.dispose?.();
      });
    }
    clickable.length = 0;
    const building = scene.building || {}, env = scene.environment || {};
    const floorHeight = Math.max(2.4, Math.min(5, Number(building.floorHeight) || 3.2));
    const maxFloors = Math.max(1, Math.min(40, Number(building.floors) || 1));
    const root = new THREE.Group(); root.userData.generated = true;
    root.rotation.y = (Number(building.rotation) || 0) * Math.PI / 180;
    world.add(root);
    const envRoot = new THREE.Group(); envRoot.userData.generated = true; world.add(envRoot);
    ground.material.color.set(env.ground === 'sand' ? '#c8b58f' : env.ground === 'stone' ? '#858b87' : '#aab9a7');
    const radius = Math.max(30, Math.min(500, Number(env.radius) || 100));
    ground.scale.set(radius / 130, 1, radius / 130);
    const width = Math.max(10, Number(building.width) || 28), depth = Math.max(10, Number(building.depth) || 22);
    addBox(root, 0, -.05, 0, width, .3, depth, '#777f7a');
    for (let f = 0; f < maxFloors; f++) {
      const y = f * floorHeight + .2;
      addBox(root, 0, y, 0, width, .18, depth, '#aab2ac', .42);
      const facade = building.exteriorColor || '#d9d3c7';
      addBox(root, 0, y + floorHeight * .52, -depth / 2, width, floorHeight * .92, .18, facade, .32);
      addBox(root, -width / 2, y + floorHeight * .52, 0, .18, floorHeight * .92, depth, facade, .32);
      addBox(root, width / 2, y + floorHeight * .52, 0, .18, floorHeight * .92, depth, facade, .32);
      addBox(root, 0, y + floorHeight * .52, depth / 2, width, floorHeight * .92, .18, facade, .32);
      const windowCount = Math.max(3, Math.floor(width / 3));
      for (let wi = 0; wi < windowCount; wi++) {
        const wx = -width / 2 + (wi + 1) * width / (windowCount + 1);
        addBox(root, wx, y + floorHeight * .57, -depth / 2 - .105, 1.05, 1.15, .045, '#8aa9a8', .82);
        addBox(root, wx, y + floorHeight * .57, depth / 2 + .105, 1.05, 1.15, .045, '#8aa9a8', .82);
      }
      const floorData = (scene.floors || []).find(x => Number(x.number) === f + 1);
      for (const unit of floorData?.units || []) {
        const unitGroup = new THREE.Group();
        unitGroup.position.set(Number(unit.x) || 0, y + .25, Number(unit.z) || 0);
        unitGroup.rotation.y = (Number(unit.rotation) || 0) * Math.PI / 180;
        unitGroup.userData.pick = { type: 'unit', floor: f + 1, id: unit.id };
        root.add(unitGroup); clickable.push(unitGroup);
        const unitW = Math.max(4, Math.min(24, Number(unit.width) || width / 2.3));
        const unitD = Math.max(4, Math.min(30, Number(unit.depth) || depth / 2.2));
        addBox(unitGroup, 0, .04, 0, unitW, .08, unitD, '#8e9e92', .45);
        if (selected?.mode === 'unit' && selected.floorNo === f + 1 && selected.unitId === unit.id) root.add(new THREE.BoxHelper(unitGroup, 0xe4bd83));
        for (const room of unit.rooms || []) {
          const roomGroup = new THREE.Group();
          roomGroup.position.set(Number(room.x) || 0, .12, Number(room.z) || 0);
          roomGroup.rotation.y = (Number(room.rotation) || 0) * Math.PI / 180;
          roomGroup.userData.pick = { type: 'room', floor: f + 1, unitId: unit.id, id: room.id };
          unitGroup.add(roomGroup); clickable.push(roomGroup);
          const roomW = Math.max(1.5, Math.min(25, Number(room.width) || 3));
          const roomD = Math.max(1.5, Math.min(25, Number(room.depth) || 3));
          addBox(roomGroup, 0, .03, 0, roomW, .06, roomD, '#c9c1b4');
          if (selected?.mode === 'room' && selected.floorNo === f + 1 && selected.unitId === unit.id && selected.roomId === room.id) root.add(new THREE.BoxHelper(roomGroup, 0xe4bd83));
          const wall = '#d8d5ca', wallHeight = 2.55;
          addBox(roomGroup, 0, wallHeight / 2, -roomD / 2, roomW, wallHeight, .10, wall);
          addBox(roomGroup, 0, wallHeight / 2, roomD / 2, roomW, wallHeight, .10, wall);
          addBox(roomGroup, -roomW / 2, wallHeight / 2, 0, .10, wallHeight, roomD, wall);
          addBox(roomGroup, roomW / 2, wallHeight / 2, 0, .10, wallHeight, roomD, wall);
          for (const good of room.goods || []) {
            const catalog = (scene.goodsCatalog || []).find(x => x.id === good.catalogId) || good;
            const goodW = Math.max(.2, Math.min(10, Number(good.width) || Number(catalog.width) || .8));
            const goodD = Math.max(.2, Math.min(10, Number(good.depth) || Number(catalog.depth) || .8));
            const color = good.color || catalog.color || '#987b60', kind = catalog.kind || 'custom';
            const goodGroup = new THREE.Group();
            goodGroup.position.set(Number(good.x) || 0, .13, Number(good.z) || 0);
            goodGroup.rotation.y = (Number(good.rotation) || 0) * Math.PI / 180;
            goodGroup.userData.pick = { type: 'good', floor: f + 1, unitId: unit.id, roomId: room.id, id: good.id };
            roomGroup.add(goodGroup); clickable.push(goodGroup);
            if (catalog.modelUrl) {
              new GLTFLoader().load(catalog.modelUrl, gltf => {
                if (!active) { gltf.scene.traverse(o => { o.geometry?.dispose?.(); }); return; }
                const model = gltf.scene;
                const bounds = new THREE.Box3().setFromObject(model), size = bounds.getSize(new THREE.Vector3());
                const scale = Math.min(goodW / Math.max(size.x, .001), goodD / Math.max(size.z, .001), 2.8);
                model.scale.setScalar(scale); bounds.setFromObject(model); model.position.y -= bounds.min.y; goodGroup.add(model);
              }, undefined, () => { if (active) drawFurniture(goodGroup, kind, goodW, goodD, color); });
            } else drawFurniture(goodGroup, kind, goodW, goodD, color);
            if (selected?.mode === 'good' && selected.floorNo === f + 1 && selected.unitId === unit.id && selected.roomId === room.id && selected.goodId === good.id) root.add(new THREE.BoxHelper(goodGroup, 0xe4bd83));
          }
        }
      }
    }
    if (env.pathways) addBox(envRoot, 0, -.05, depth / 2 + 3, width + 10, .08, 2.2, '#c5c1b5');
    if (env.road) {
      const roadCount = Math.max(1, Math.min(8, Number(env.roadCount) || 2));
      const roadWidth = Math.max(5, Math.min(20, Number(env.roadWidth) || 8));
      for (let ri = 0; ri < roadCount; ri++) {
        const offset = Math.floor(ri / 2) * 18, side = Math.floor(ri / 2) % 2 === 0 ? 1 : -1, horizontal = ri % 2 === 0;
        const rx = horizontal ? 0 : side * (width / 2 + 9 + offset), rz = horizontal ? side * (depth / 2 + 9 + offset) : 0;
        const roadW = horizontal ? radius * 1.4 : roadWidth, roadD = horizontal ? roadWidth : radius * 1.4;
        addBox(envRoot, rx, -.1, rz, roadW, .12, roadD, '#555b5b');
        const marks = Math.min(100, Math.floor(radius * 1.4 / 8));
        for (let i = 0; i < marks; i++) {
          const along = -radius * .7 + i * 8;
          addBox(envRoot, horizontal ? along : rx, -.025, horizontal ? rz : along, horizontal ? .3 : 2.2, .025, horizontal ? 2.2 : .3, '#eee3b8');
        }
      }
    }
    if (env.water) addBox(envRoot, width / 2 + 12, -.03, -depth / 2 - 8, 14, .08, 10, '#75aeb5');
    if (env.garden) {
      addBox(envRoot, -width / 2 - 10, -.08, 0, 8, .06, depth + 18, '#6f9a69');
      addBox(envRoot, width / 2 + 10, -.08, 0, 8, .06, depth + 18, '#6f9a69');
      for (let i = 0; i < 12; i++) {
        const x = -width / 2 - 10 + (i % 2) * 3, z = -depth / 2 - 7 + Math.floor(i / 2) * 2.5;
        addSphere(envRoot, x, .38, z, .34, .38, .34, i % 2 ? '#c88c83' : '#d6bb78');
      }
    }
    const parking = Math.max(0, Math.min(60, Number(env.parkingSpaces) || 0));
    for (let i = 0; i < parking; i++) {
      const col = i % 10, row = Math.floor(i / 10);
      const x = -width / 2 + col * 2.7 + 1.35, z = depth / 2 + 7 + row * 3.2;
      addBox(envRoot, x, -.005, z, 2.35, .018, .055, '#eee9d9');
      addBox(envRoot, x, -.005, z + 2.7, 2.35, .018, .055, '#eee9d9');
      addBox(envRoot, x - 1.15, -.005, z + 1.35, .055, .018, 2.7, '#eee9d9');
      addBox(envRoot, x + 1.15, -.005, z + 1.35, .055, .018, 2.7, '#eee9d9');
    }
    if (env.boundaryWall) {
      const wallColor = '#9b9b91', wallY = .75;
      addBox(envRoot, 0, wallY, -depth / 2 - 15, width + 30, 1.5, .25, wallColor);
      addBox(envRoot, 0, wallY, depth / 2 + 15, width + 30, 1.5, .25, wallColor);
      addBox(envRoot, -width / 2 - 15, wallY, 0, .25, 1.5, depth + 30, wallColor);
      addBox(envRoot, width / 2 + 15, wallY, 0, .25, 1.5, depth + 30, wallColor);
    }
    const treeCount = Math.min(100, Math.max(0, Number(env.trees) || 0));
    for (let i = 0; i < treeCount; i++) {
      const angle = i * 2.399, rad = Math.max(width, depth) * .75 + (i % 4) * 2, x = Math.cos(angle) * rad, z = Math.sin(angle) * rad;
      addCylinder(envRoot, x, 1, z, .16, 2, '#72533c');
      addSphere(envRoot, x, 2.55, z, 1.7, 1.8, 1.7, i % 2 ? '#52785b' : '#668565');
    }
    const lightCount = Math.min(80, Math.max(0, Number(env.streetLights) || 0));
    for (let i = 0; i < lightCount; i++) {
      const side = i % 4, offset = (Math.floor(i / 4) - Math.floor(lightCount / 8)) * 5;
      const x = side === 0 ? -width / 2 - 6 : side === 1 ? width / 2 + 6 : offset;
      const z = side === 2 ? -depth / 2 - 6 : side === 3 ? depth / 2 + 6 : offset;
      addCylinder(envRoot, x, 2.5, z, .07, 5, '#343c3a');
      addBox(envRoot, x, 5, z, .65, .12, .65, '#e6d3a1');
    }
    e.root = root;
    return () => { active = false; };
  }, [scene, selected]);
  return <div ref={host} className="scene-studio-canvas" />;
}

export default function SceneStudio({ property, onClose, onUpdated, notify }) {
  const [scene, setScene] = useState(() => {
    const value = normalizeScene(property.scene_config, property.category);
    if (/villa/i.test(property.category || '') && property.scene_config?.editorStatus === 'pending' && value.floors[0]?.units[0]) {
      value.floors[0].units[0].bhk = 3; value.floors[0].units[0].width = 12; value.floors[0].units[0].depth = 16;
      value.floors[0].units[0].rooms = starterRooms(3);
    }
    return value;
  });
  const [details, setDetails] = useState({ name: property.name || '', slug: property.slug || '', category: property.category || 'Apartment', city: property.city || '', summary: property.summary || '', price_from: property.price_from ?? '', featured: !!property.featured });
  const [floorNo, setFloorNo] = useState(1), [unitId, setUnitId] = useState('A-101'), [roomId, setRoomId] = useState('room-living-101'), [goodId, setGoodId] = useState(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [savedAt, setSavedAt] = useState('');
  const [newGood, setNewGood] = useState(''), [uploading, setUploading] = useState(false);
  const [mode, setMode] = useState('building');
  const [copyFloor, setCopyFloor] = useState(1);
  const [templates, setTemplates] = useState([]), [templateName, setTemplateName] = useState(''), [templateChoice, setTemplateChoice] = useState('');
  const [roomTemplateName, setRoomTemplateName] = useState(''), [roomTemplateChoice, setRoomTemplateChoice] = useState('');
  const [listingStatus, setListingStatus] = useState(property.status || 'draft');

  useEffect(() => {
    let live = true;
    fetch('/api/admin/assets').then(r => r.ok ? r.json() : null).then(d => {
      if (!live || !d?.assets) return;
      setScene(old => {
        const known = new Set(old.goodsCatalog.map(x => x.id));
        const shared = d.assets.filter(a => !known.has(a.id)).map(a => ({
          id: a.id, name: a.name, category: a.category, kind: a.kind || 'custom', width: Number(a.width) || 1.5,
          depth: Number(a.depth) || 1.5, color: a.color || '#a58b70', modelUrl: a.model_url || undefined
        }));
        return shared.length ? { ...old, goodsCatalog: [...old.goodsCatalog, ...shared] } : old;
      });
    }).catch(() => {});
    fetch('/api/admin/templates').then(r => r.ok ? r.json() : null).then(d => { if (live && d?.templates) setTemplates(d.templates); }).catch(() => {});
    return () => { live = false; };
  }, []);
  useEffect(() => {
    if (scene.floors.length && !scene.floors.some(f => f.number === floorNo)) setFloorNo(scene.floors[0].number);
  }, [scene.floors, floorNo]);

  const floor = scene.floors.find(f => f.number === floorNo) || scene.floors[0];
  const unit = floor?.units.find(u => u.id === unitId) || floor?.units[0];
  const room = unit?.rooms.find(r => r.id === roomId) || unit?.rooms[0];
  const good = room?.goods.find(g => g.id === goodId);
  const flatTemplates = templates.filter(t => t.template_type === 'flat' || t.template_type === 'villa');
  const roomTemplates = templates.filter(t => t.template_type === 'room');
  const groupedGoods = useMemo(() => {
    const groups = {};
    for (const item of scene.goodsCatalog) (groups[item.category || 'Other'] ||= []).push(item);
    return groups;
  }, [scene.goodsCatalog]);
  const update = recipe => setScene(old => { const next = clone(old); recipe(next); return next; });
  const floors = scene.floors;
  const updateUnit = fn => update(s => { const f = s.floors.find(x => x.number === floorNo); const u = f?.units.find(x => x.id === unit?.id); if (u) fn(u); });
  const updateRoom = fn => update(s => { const f = s.floors.find(x => x.number === floorNo); const u = f?.units.find(x => x.id === unit?.id); const r = u?.rooms.find(x => x.id === room?.id); if (r) fn(r); });
  const updateGood = fn => updateRoom(r => { const g = r.goods.find(x => x.id === good?.id); if (g) fn(g); });

  function snapshotRoom(value) {
    return { ...clone(value), goods: (value.goods || []).map(g => ({ ...g, catalogSnapshot: scene.goodsCatalog.find(x => x.id === g.catalogId) || null })) };
  }
  function hydrateRoom(value, keepId = false) {
    const copy = clone(value || {});
    const goods = (copy.goods || []).map(g => {
      const snapshot = g.catalogSnapshot;
      const clean = { ...g, id: makeId('good') };
      delete clean.catalogSnapshot;
      if (snapshot && !scene.goodsCatalog.some(x => x.id === snapshot.id)) update(s => s.goodsCatalog.push(snapshot));
      return clean;
    });
    return { ...copy, id: keepId ? copy.id : makeId('room'), goods };
  }
  function addToFloor(floorNumber, nextUnit) {
    update(s => {
      const target = s.floors.find(x => x.number === floorNumber);
      if (!target) return;
      const slot = target.units.length;
      let x = 0, z = 0;
      if (slot === 1) x = 7;
      else if (slot >= 2) { const position = slot - 2; x = position % 2 === 0 ? -7 : 7; z = 18 + Math.floor(position / 2) * 22; }
      nextUnit.x = x; nextUnit.z = z;
      s.building.width = Math.max(Number(s.building.width) || 28, 28);
      s.building.depth = Math.max(Number(s.building.depth) || 22, Math.abs(z) * 2 + (Number(nextUnit.depth) || 18) + 4);
      target.units.push(nextUnit);
    });
    setFloorNo(floorNumber); setUnitId(nextUnit.id);
  }
  function addFloor() {
    if (scene.building.floors >= 40) return;
    const number = scene.building.floors + 1;
    update(s => { s.building.floors = number; s.floors.push({ number, name: 'Floor ' + number, units: [] }); });
    setFloorNo(number);
  }
  function addUnit() {
    const id = 'F' + floorNo + '-' + String((floor?.units.length || 0) + 1).padStart(2, '0');
    const bhk = details.category === 'Villa' ? 3 : 2;
    addToFloor(floorNo, {
      id, name: (details.category === 'Villa' ? 'Villa ' : 'Flat ') + id, bhk, x: 0, z: 0, rotation: 0,
      width: 12, depth: bhk >= 3 ? 20 : 18, rooms: starterRooms(bhk)
    });
    setMode('unit');
  }
  function freshUnitIds(copy, id, name) {
    copy.id = id; copy.name = name;
    copy.rooms = (copy.rooms || []).map(r => ({ ...r, id: makeId('room'), goods: (r.goods || []).map(g => ({ ...g, id: makeId('good') })) }));
    return copy;
  }
  function addFromTemplate() {
    const saved = templates.find(t => t.id === templateChoice);
    if (!saved || !floor) return;
    const layout = clone(saved.template_config || {});
    const id = 'F' + floorNo + '-' + String(floor.units.length + 1).padStart(2, '0');
    const next = { ...layout, x: 0, z: 0, rotation: 0, width: Number(layout.width) || 12, depth: Number(layout.depth) || 14, bhk: Number(layout.bhk) || 2, rooms: (layout.rooms || []).map(r => hydrateRoom(r)) }; next.id = id; next.name = saved.name;
    addToFloor(floorNo, next);
    setMode('unit'); notify(saved.name + ' added to floor ' + floorNo);
  }
  function addRoomFromTemplate() {
    const saved = templates.find(item => item.id === templateChoice && item.template_type === 'room');
    if (!saved || !unit) return;
    const copy = clone(saved.template_config || {});
    const id = makeId('room');
    const next = { ...copy, id, goods: (copy.goods || []).map(g => ({ ...g, id: makeId('good') })) };
    updateUnit(current => current.rooms.push(next));
    setRoomId(id); setMode('room'); notify(saved.name + ' added to ' + unit.name);
  }
  async function saveRoomTemplate() {
    if (!room) return;
    const name = templateName.trim() || room.name || 'Room layout';
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/admin/templates', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, template_type: 'room', template_config: clone(room) })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not save room template');
      setTemplates(current => [data.template, ...current]);
      setTemplateChoice(data.template.id); setTemplateName('');
      notify('Room saved to shared template library');
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  async function saveUnitTemplate() {
    if (!unit || !unit.rooms?.length) return;
    const name = templateName.trim() || unit.name || (unit.bhk + ' BHK layout');
    setBusy(true); setError('');
    try {
      const template_config = { bhk: unit.bhk, width: unit.width, depth: unit.depth, rooms: (unit.rooms || []).map(snapshotRoom) };
      const template_type = details.category === 'Villa' ? 'villa' : 'flat';
      const response = await fetch('/api/admin/templates', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, template_type, template_config })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not save layout template');
      setTemplates(current => [data.template, ...current]); setTemplateChoice(data.template.id); setTemplateName('');
      notify('Layout saved to shared template library');
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  function applyRoomTemplate() {
    const saved = roomTemplates.find(t => t.id === roomTemplateChoice);
    if (!saved || !room) return;
    const next = hydrateRoom(saved.template_config || {});
    next.id = room.id;
    updateRoom(current => Object.assign(current, next));
    notify(saved.name + ' applied to room');
  }
  async function saveRoomTemplate() {
    if (!room) return;
    const name = roomTemplateName.trim() || room.name || 'Room layout';
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/admin/templates', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, template_type: 'room', template_config: snapshotRoom(room) })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not save room template');
      setTemplates(current => [data.template, ...current]);
      setRoomTemplateChoice(data.template.id); setRoomTemplateName('');
      notify('Room saved to shared template library');
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  function duplicateUnit() {
    if (!unit) return;
    const id = 'F' + floorNo + '-' + String((floor?.units.length || 0) + 1).padStart(2, '0');
    const copy = freshUnitIds(clone(unit), id, 'Copy of ' + unit.name);
    copy.x = (copy.x || 0) + 2;
    addToFloor(floorNo, copy);
  }
  function copyToFloor() {
    if (!unit || copyFloor === floorNo) return;
    const target = scene.floors.find(f => f.number === copyFloor);
    if (!target) return;
    const id = 'F' + copyFloor + '-' + String(target.units.length + 1).padStart(2, '0');
    const copy = freshUnitIds(clone(unit), id, 'Copy of ' + unit.name);
    addToFloor(copyFloor, copy); notify('Flat copied to floor ' + copyFloor);
  }
  function addRoom() {
    if (!unit) return;
    const name = ROOM_TYPES[unit.rooms.length % ROOM_TYPES.length], size = roomSize(name), id = makeId('room');
    updateUnit(u => u.rooms.push({ id, name, x: 0, z: 0, width: size.width, depth: size.depth, rotation: 0, goods: [] }));
    setRoomId(id); setMode('room');
  }
  function addGood(catalogId) {
    if (!room) return;
    const item = scene.goodsCatalog.find(x => x.id === catalogId);
    if (!item) return;
    const id = makeId('good');
    updateRoom(r => r.goods.push({ id, catalogId: item.id, name: item.name, x: 0, z: 0, rotation: 0, width: item.width, depth: item.depth, color: item.color }));
    setGoodId(id); setMode('good');
  }
  function duplicateGood() {
    if (!good || !room) return;
    const id = makeId('good');
    updateRoom(r => r.goods.push({ ...clone(good), id, x: (good.x || 0) + .5, z: (good.z || 0) + .5 }));
    setGoodId(id);
  }
  function move(dx, dz) {
    if (mode === 'unit' && unit) updateUnit(u => { u.x = (u.x || 0) + dx; u.z = (u.z || 0) + dz; });
    else if (mode === 'room' && room) updateRoom(r => { r.x = (r.x || 0) + dx; r.z = (r.z || 0) + dz; });
    else if (mode === 'good' && good) updateGood(g => { g.x = (g.x || 0) + dx; g.z = (g.z || 0) + dz; });
    else update(s => { s.building.rotation = (s.building.rotation || 0) + (dx || dz) * 15; });
  }
  function rotate() {
    if (mode === 'unit' && unit) updateUnit(u => { u.rotation = (u.rotation || 0) + 15; });
    else if (mode === 'room' && room) updateRoom(r => { r.rotation = (r.rotation || 0) + 15; });
    else if (mode === 'good' && good) updateGood(g => { g.rotation = (g.rotation || 0) + 15; });
    else update(s => { s.building.rotation = (s.building.rotation || 0) + 15; });
  }
  function removeSelected() {
    if (mode === 'good' && good) updateRoom(r => { r.goods = r.goods.filter(x => x.id !== good.id); });
    else if (mode === 'room' && room) { updateUnit(u => { u.rooms = u.rooms.filter(x => x.id !== room.id); }); setRoomId(''); }
    else if (mode === 'unit' && unit) { const removedId = unit.id; update(s => { const f = s.floors.find(x => x.number === floorNo); f.units = f.units.filter(x => x.id !== removedId); }); setUnitId(''); }
  }
  async function addCatalogItem() {
    const name = newGood.trim();
    if (name.length < 2) { setError('Enter a goods name with at least two characters.'); return; }
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/admin/assets', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, category: 'Custom', kind: 'custom', width: 1, depth: 1, color: '#a58b70' })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not save this item to the shared goods library.');
      const item = data.asset;
      const asset = { id: item.id, name: item.name, category: item.category, kind: item.kind || 'custom', width: Number(item.width) || 1, depth: Number(item.depth) || 1, color: item.color || '#a58b70' };
      update(s => { if (!s.goodsCatalog.some(x => x.id === asset.id)) s.goodsCatalog.push(asset); });
      setNewGood(''); notify('Custom item saved to the shared goods library for all properties');
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  async function saveScene(publish = false) {
    setBusy(true); setError('');
    try {
      const next = clone(scene); next.editorStatus = 'ready';
      const response = await fetch('/api/properties/' + property.id, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...details, price_from: details.price_from === '' ? null : Number(details.price_from), scene_config: next, status: publish ? 'published' : listingStatus })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not save scene');
      setScene(next); setListingStatus(data.property.status); onUpdated?.(data.property);
      setSavedAt(new Date().toLocaleTimeString()); notify(publish ? '3D property published' : '3D scene saved');
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  async function uploadModel(file) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.glb')) { setError('Please upload a .glb model.'); return; }
    if (file.size > 50 * 1024 * 1024) { setError('Model must be 50 MB or smaller.'); return; }
    setUploading(true); setError('');
    try {
      const sign = await fetch('/api/admin/assets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'sign', fileName: file.name, contentType: 'model/gltf-binary' }) });
      const signed = await sign.json();
      if (!sign.ok) throw new Error(signed.error || 'Could not prepare secure upload');
      const upload = await fetch(signed.signedUrl, { method: 'PUT', headers: { 'Content-Type': 'model/gltf-binary' }, body: file });
      if (!upload.ok) throw new Error('Model upload failed');
      const name = file.name.replace(/\.glb$/i, '');
      const register = await fetch('/api/admin/assets', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, category: 'Imported model', model_url: signed.publicUrl, width: 1.5, depth: 1.5, color: '#a58b70' })
      });
      const saved = await register.json();
      if (!register.ok) throw new Error(saved.error || 'Model uploaded but could not be added to the shared library');
      const a = saved.asset;
      const asset = { id: a.id, name: a.name, category: a.category, kind: 'custom', width: Number(a.width) || 1.5, depth: Number(a.depth) || 1.5, color: a.color || '#a58b70', modelUrl: a.model_url };
      update(s => { if (!s.goodsCatalog.some(x => x.id === asset.id)) s.goodsCatalog.push(asset); if (!s.assets.some(x => x.id === asset.id)) s.assets.push(asset); });
      notify('Model added to the shared goods library for all properties');
    } catch (e) { setError(e.message); }
    finally { setUploading(false); }
  }

  return <div className="studio-overlay">
    <div className="studio-header">
      <div><span className="eyebrow">ADMINISTRATOR · 3D SCENE EDITOR</span><h2>{details.name}</h2><p>{details.category} · {details.city || 'Location pending'} · {scene.editorStatus}</p></div>
      <div className="studio-header-actions">
        <button className="btn" onClick={onClose}>Close editor</button>
        <button className="btn gold" disabled={busy} onClick={() => saveScene(false)}><Save size={16}/> Save changes</button>
        <button className="btn gold" disabled={busy} onClick={() => saveScene(true)}><Eye size={16}/> Publish property</button>
      </div>
    </div>
    <div className="studio-layout">
      <div className="studio-viewport">
        <ScenePreview scene={scene} selected={{ mode, floorNo, unitId: unit?.id, roomId: room?.id, goodId: good?.id }} onSelect={pick => {
          setFloorNo(pick.floor); setMode(pick.type);
          if (pick.unitId) setUnitId(pick.unitId);
          if (pick.type === 'unit' && pick.id) setUnitId(pick.id);
          if (pick.type === 'room' && pick.id) setRoomId(pick.id);
          if (pick.type === 'good' && pick.id) setGoodId(pick.id);
        }}/>
        <div className="studio-hint">Drag to orbit · scroll to zoom · click a flat, room or item to select</div>
      </div>
      <aside className="studio-sidebar">
        <div className="studio-tabs">{['building', 'unit', 'room', 'good', 'environment'].map(x => <button className={mode === x ? 'active' : ''} onClick={() => setMode(x)} key={x}>{x}</button>)}</div>
        {mode === 'building' && <div className="studio-controls">
          <h3><Building2 size={16}/> Property details</h3>
          <label>Property name<input value={details.name} onChange={e => setDetails(d => ({ ...d, name: e.target.value, slug: e.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') }))}/></label>
          <label>URL slug<input value={details.slug} onChange={e => setDetails(d => ({ ...d, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') }))}/></label>
          <label>Property type<select value={details.category} onChange={e => setDetails(d => ({ ...d, category: e.target.value }))}>{['Apartment', 'Villa', 'Residential Tower', 'Penthouse', 'Plot'].map(x => <option key={x}>{x}</option>)}</select></label>
          <label>City<input value={details.city} onChange={e => setDetails(d => ({ ...d, city: e.target.value }))}/></label>
          <label>Starting price (₹)<input type="number" min="0" value={details.price_from} onChange={e => setDetails(d => ({ ...d, price_from: e.target.value }))}/></label>
          <label>Short description<input value={details.summary} maxLength={500} onChange={e => setDetails(d => ({ ...d, summary: e.target.value }))}/></label>
          <label className="checkline"><input type="checkbox" checked={details.featured} onChange={e => setDetails(d => ({ ...d, featured: e.target.checked }))}/> Feature in public collection</label>
          <h3><Building2 size={16}/> Building structure</h3>
          <label>Floors <b>{scene.building.floors}</b><input type="range" min="1" max="40" value={scene.building.floors} onChange={e => update(s => {
            s.building.floors = +e.target.value;
            while (s.floors.length < s.building.floors) s.floors.push({ number: s.floors.length + 1, name: 'Floor ' + (s.floors.length + 1), units: [] });
            s.floors = s.floors.filter(f => f.number <= s.building.floors);
          })}/></label>
          <label>Width (metres)<input type="number" min="10" max="100" value={scene.building.width} onChange={e => update(s => { s.building.width = +e.target.value; })}/></label>
          <label>Depth (metres)<input type="number" min="10" max="100" value={scene.building.depth} onChange={e => update(s => { s.building.depth = +e.target.value; })}/></label>
          <label>Floor height (metres)<input type="number" min="2.4" max="5" step=".1" value={scene.building.floorHeight} onChange={e => update(s => { s.building.floorHeight = +e.target.value; })}/></label>
          <label>Building style<select value={scene.building.style} onChange={e => update(s => { s.building.style = e.target.value; })}><option>Contemporary</option><option>Modern villa</option><option>Classic</option><option>Minimal</option></select></label>
          <label>Exterior finish<input type="color" value={scene.building.exteriorColor} onChange={e => update(s => { s.building.exteriorColor = e.target.value; })}/></label>
          <div className="studio-actions"><button className="btn" onClick={addFloor}><Plus size={15}/> Add floor</button><button className="btn" onClick={rotate}><RotateCw size={15}/> Rotate building</button></div>
        </div>}
        {mode === 'unit' && <div className="studio-controls">
          <h3><Layers size={16}/> Flats / villas</h3>
          <label>Floor<select value={floorNo} onChange={e => setFloorNo(+e.target.value)}>{floors.map(f => <option key={f.number} value={f.number}>Floor {f.number}</option>)}</select></label>
          <label>Choose flat<select value={unit?.id || ''} onChange={e => setUnitId(e.target.value)}>{(floor?.units || []).map(u => <option key={u.id} value={u.id}>{u.name || u.id}</option>)}</select></label>
          <button className="btn gold" onClick={addUnit}><Plus size={15}/> Add flat / villa</button>
          {unit && <>
            <label>Flat label<input value={unit.name} onChange={e => updateUnit(u => { u.name = e.target.value; })}/></label>
            <label>Configuration<select value={unit.bhk} onChange={e => updateUnit(u => { u.bhk = +e.target.value; })}>{[1, 2, 3, 4, 5, 6].map(n => <option key={n} value={n}>{n} BHK</option>)}</select></label>
            <button className="btn" onClick={() => updateUnit(u => { u.rooms = starterRooms(u.bhk); })}>Generate standard room layout</button>
            <label>Flat width (m)<input type="number" min="5" max="25" value={unit.width || 12} onChange={e => updateUnit(u => { u.width = +e.target.value; })}/></label>
            <label>Flat depth (m)<input type="number" min="5" max="30" value={unit.depth || 14} onChange={e => updateUnit(u => { u.depth = +e.target.value; })}/></label>
            <div className="studio-template-tools">
              <label>Saved shared layouts<select value={templateChoice} onChange={e => setTemplateChoice(e.target.value)}><option value="">Choose a saved flat / villa…</option>{templates.map(t => <option key={t.id} value={t.id}>{t.name} · {t.template_type}</option>)}</select></label>
              <button className="btn" disabled={!templateChoice} onClick={addFromTemplate}><Plus size={14}/> Add from template</button>
              <label>Save current layout as<input value={templateName} onChange={e => setTemplateName(e.target.value)} placeholder={unit.name || '2 BHK layout'}/></label>
              <button className="btn" disabled={busy} onClick={saveUnitTemplate}><Save size={14}/> Save reusable layout</button>
            </div>
            <div className="studio-actions"><button className="btn" onClick={duplicateUnit}><Copy size={14}/> Duplicate flat</button><select value={copyFloor} onChange={e => setCopyFloor(+e.target.value)}>{floors.map(f => <option key={f.number} value={f.number}>Copy to floor {f.number}</option>)}</select><button className="btn" onClick={copyToFloor} disabled={copyFloor === floorNo}>Copy</button></div>
            <label>Position X<input type="number" value={unit.x || 0} onChange={e => updateUnit(u => { u.x = +e.target.value; })}/></label>
            <label>Position Z<input type="number" value={unit.z || 0} onChange={e => updateUnit(u => { u.z = +e.target.value; })}/></label>
            <div className="studio-actions"><button className="btn" onClick={() => move(-1, 0)}><ArrowLeft size={14}/></button><button className="btn" onClick={() => move(1, 0)}><ArrowRight size={14}/></button><button className="btn" onClick={() => move(0, -1)}><ArrowUp size={14}/></button><button className="btn" onClick={() => move(0, 1)}><ArrowDown size={14}/></button><button className="btn" onClick={rotate}><RotateCw size={14}/></button><button className="btn danger" onClick={removeSelected}><Trash2 size={14}/></button></div>
          </>}
        </div>}
        {mode === 'room' && <div className="studio-controls">
          <h3><Layers size={16}/> Room layout</h3>
          <label>Flat<select value={unit?.id || ''} onChange={e => setUnitId(e.target.value)}>{(floor?.units || []).map(u => <option key={u.id} value={u.id}>{u.name || u.id}</option>)}</select></label>
          <button className="btn gold" onClick={addRoom} disabled={!unit}><Plus size={15}/> Add room</button>
          {unit && <label>Room<select value={room?.id || ''} onChange={e => setRoomId(e.target.value)}>{unit.rooms.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>}
          <div className="studio-template-tools">
            <label>Saved room layouts<select value={templates.some(t => t.id === templateChoice && t.template_type === 'room') ? templateChoice : ''} onChange={e => setTemplateChoice(e.target.value)}><option value="">Choose a shared room…</option>{templates.filter(t => t.template_type === 'room').map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
            <button className="btn" disabled={!templates.some(t => t.id === templateChoice && t.template_type === 'room')} onClick={addRoomFromTemplate}><Plus size={14}/> Add saved room</button>
            {room && <>
              <label>Save current room as<input value={templateName} onChange={e => setTemplateName(e.target.value)} placeholder={room.name}/></label>
              <button className="btn" disabled={busy} onClick={saveRoomTemplate}><Save size={14}/> Save room template</button>
            </>}
          </div>
          {room && <>
            <label>Room name<input value={room.name} onChange={e => updateRoom(r => { r.name = e.target.value; })}/></label>
            <label>Width (m)<input type="number" min="1.5" max="25" step=".1" value={room.width} onChange={e => updateRoom(r => { r.width = +e.target.value; })}/></label>
            <label>Depth (m)<input type="number" min="1.5" max="25" step=".1" value={room.depth} onChange={e => updateRoom(r => { r.depth = +e.target.value; })}/></label>
            <label>Position X<input type="number" value={room.x || 0} onChange={e => updateRoom(r => { r.x = +e.target.value; })}/></label>
            <label>Position Z<input type="number" value={room.z || 0} onChange={e => updateRoom(r => { r.z = +e.target.value; })}/></label>
            <div className="studio-template-tools">
              <label>Reusable room templates<select value={roomTemplateChoice} onChange={e => setRoomTemplateChoice(e.target.value)}><option value="">Choose a saved room…</option>{roomTemplates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
              <button className="btn" disabled={!roomTemplateChoice} onClick={applyRoomTemplate}>Apply room template</button>
              <label>Save room as<input value={roomTemplateName} onChange={e => setRoomTemplateName(e.target.value)} placeholder={room.name}/></label>
              <button className="btn" disabled={busy} onClick={saveRoomTemplate}><Save size={14}/> Save reusable room</button>
            </div>
            <div className="studio-actions"><button className="btn" onClick={() => move(-.25, 0)}><ArrowLeft size={14}/></button><button className="btn" onClick={() => move(.25, 0)}><ArrowRight size={14}/></button><button className="btn" onClick={() => move(0, -.25)}><ArrowUp size={14}/></button><button className="btn" onClick={() => move(0, .25)}><ArrowDown size={14}/></button><button className="btn" onClick={rotate}><RotateCw size={14}/></button><button className="btn danger" onClick={removeSelected}><Trash2 size={14}/></button></div>
          </>}
        </div>}
        {mode === 'good' && <div className="studio-controls">
          <h3><Sofa size={16}/> Furniture & goods</h3>
          <label>Flat<select value={unit?.id || ''} onChange={e => setUnitId(e.target.value)}>{(floor?.units || []).map(u => <option key={u.id} value={u.id}>{u.name || u.id}</option>)}</select></label>
          {unit && <label>Room<select value={room?.id || ''} onChange={e => setRoomId(e.target.value)}>{unit.rooms.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>}
          <label>Reusable goods<select id="goods-catalog" defaultValue="" onChange={e => { if (e.target.value) addGood(e.target.value); e.target.value = ''; }}><option value="">Choose item to place…</option>{Object.entries(groupedGoods).map(([group, items]) => <optgroup label={group} key={group}>{items.map(g => <option value={g.id} key={g.id}>{g.name}</option>)}</optgroup>)}</select></label>
          {good && <>
            <label>Selected item<input value={good.name} onChange={e => updateGood(g => { g.name = e.target.value; })}/></label>
            <label>Item colour<input type="color" value={good.color || '#987b60'} onChange={e => updateGood(g => { g.color = e.target.value; })}/></label>
            <label>Item width (m)<input type="number" min=".2" max="8" step=".05" value={good.width || scene.goodsCatalog.find(x => x.id === good.catalogId)?.width || 1} onChange={e => updateGood(g => { g.width = +e.target.value; })}/></label>
            <label>Item depth (m)<input type="number" min=".2" max="8" step=".05" value={good.depth || scene.goodsCatalog.find(x => x.id === good.catalogId)?.depth || 1} onChange={e => updateGood(g => { g.depth = +e.target.value; })}/></label>
            <div className="studio-actions"><button className="btn" onClick={() => move(-.2, 0)}><ArrowLeft size={14}/></button><button className="btn" onClick={() => move(.2, 0)}><ArrowRight size={14}/></button><button className="btn" onClick={() => move(0, -.2)}><ArrowUp size={14}/></button><button className="btn" onClick={() => move(0, .2)}><ArrowDown size={14}/></button><button className="btn" onClick={rotate}><RotateCw size={14}/></button><button className="btn" onClick={duplicateGood}><Plus size={14}/> Duplicate item</button><button className="btn danger" onClick={removeSelected}><Trash2 size={14}/></button></div>
          </>}
          <label>Add custom goods name<input value={newGood} onChange={e => setNewGood(e.target.value)} placeholder="e.g. Marble temple"/></label>
          <button className="btn" onClick={addCatalogItem} disabled={busy}><Plus size={15}/> Add to shared goods library</button>
          <label className="upload-drop"><Upload size={16}/> Import 3D good (.glb)<input type="file" accept=".glb,model/gltf-binary" disabled={uploading} onChange={e => uploadModel(e.target.files?.[0])}/>{uploading && 'Uploading…'}</label>
          <p className="tiny muted">Imported goods are shared between buildings and villas. They can be placed in any room or flat.</p>
        </div>}
        {mode === 'environment' && <div className="studio-controls">
          <h3><TreePine size={16}/> Surrounding area</h3>
          <label>Environment radius (m)<input type="number" min="30" max="500" value={scene.environment.radius} onChange={e => update(s => { s.environment.radius = +e.target.value; })}/></label>
          <label>Ground finish<select value={scene.environment.ground} onChange={e => update(s => { s.environment.ground = e.target.value; })}><option value="grass">Grass</option><option value="sand">Sand</option><option value="stone">Stone</option></select></label>
          <label>Number of trees<input type="number" min="0" max="100" value={scene.environment.trees} onChange={e => update(s => { s.environment.trees = +e.target.value; })}/></label>
          <label>Street lights<input type="number" min="0" max="80" value={scene.environment.streetLights} onChange={e => update(s => { s.environment.streetLights = +e.target.value; })}/></label>
          <label>Road count<input type="number" min="1" max="8" value={scene.environment.roadCount || 2} onChange={e => update(s => { s.environment.roadCount = +e.target.value; })}/></label>
          <label>Road width (m)<input type="number" min="5" max="20" value={scene.environment.roadWidth || 8} onChange={e => update(s => { s.environment.roadWidth = +e.target.value; })}/></label>
          <label className="checkline"><input type="checkbox" checked={scene.environment.road} onChange={e => update(s => { s.environment.road = e.target.checked; })}/> Add roads and lane markings</label>
          <label className="checkline"><input type="checkbox" checked={scene.environment.pathways} onChange={e => update(s => { s.environment.pathways = e.target.checked; })}/> Add footpaths</label>
          <label>Parking spaces<input type="number" min="0" max="60" value={scene.environment.parkingSpaces ?? 8} onChange={e => update(s => { s.environment.parkingSpaces = +e.target.value; })}/></label>
          <label className="checkline"><input type="checkbox" checked={scene.environment.garden} onChange={e => update(s => { s.environment.garden = e.target.checked; })}/> Add landscaped garden beds</label>
          <label className="checkline"><input type="checkbox" checked={scene.environment.boundaryWall} onChange={e => update(s => { s.environment.boundaryWall = e.target.checked; })}/> Add compound boundary wall</label>
          <label className="checkline"><input type="checkbox" checked={scene.environment.water} onChange={e => update(s => { s.environment.water = e.target.checked; })}/> Add water feature</label>
          <p className="tiny muted">Ground, roads, trees, paths, streetlights and water are saved with the property.</p>
        </div>}
        {error && <p className="error" role="alert">{error}</p>}
        {savedAt && <p className="tiny muted"><CheckCircle2 size={13}/> Saved at {savedAt}</p>}
      </aside>
    </div>
  </div>;
}
