import React, { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createMaterials } from './materials.js';
import { primitives, makeBuilding, makeCutaway, makeFlat, disposeModel, BASE_Y, FLOOR_H } from './models.js';
import { canMove, counts, COLORS, matches, movementDelta } from './data.js';
const palettes = { Day: { sky: '#d4e3e3', fog: '#d4e3e3', sun: '#fff2dc', pos: [-42, 65, 38], power: 3, ambient: 1.7, window: .12 }, Sunset: { sky: '#d6a18b', fog: '#d6a18b', sun: '#ffbc83', pos: [-65, 17, 30], power: 2.5, ambient: 1.0, window: .65 }, Night: { sky: '#172b40', fog: '#172b40', sun: '#8daedc', pos: [-35, 45, -40], power: .75, ambient: .45, window: 1.9 } };
const v = (x, y, z) => new T.Vector3(x, y, z);
function fadeGroup(group) { const clones = new Map(), entries = []; group.traverse(o => { if (!o.material || Array.isArray(o.material) || o.userData.floor || o.userData.highlight || o.material.opacity === 0)
    return; const original = o.material; let clone = clones.get(original); if (!clone) {
    clone = original.clone();
    clone.transparent = true;
    clone.depthWrite = false;
    clones.set(original, clone);
} o.material = clone; entries.push({ o, original, clone }); }); return { set(alpha) { for (const [orig, clone] of clones)
        clone.opacity = orig.opacity * alpha; }, restore() { for (const { o, original } of entries)
        o.material = original; for (const clone of clones.values())
        clone.dispose(); } }; }
export default function Scene({ stage, floor, unit, units, filter, lighting, finish, furnished, dimensions, onFloor, onUnit, roomCommand, lightsOn, fanOn, viewKey, motionRef }) {
    const host = useRef(null), engine = useRef(null), latest = useRef(null);
    const [tip, setTip] = useState(null), [failure, setFailure] = useState('');
    latest.current = { stage, floor, unit, units, filter, onFloor, onUnit, lightsOn, fanOn };
    useEffect(() => {
        let renderer;
        try {
            renderer = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
        }
        catch (e) {
            setFailure('WebGL is unavailable. Enable hardware acceleration or use the interactive unit list.');
            return;
        }
        const el = host.current;
        renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFSoftShadowMap;
        renderer.shadowMap.autoUpdate = false;
        renderer.shadowMap.needsUpdate = true;
        renderer.outputColorSpace = T.SRGBColorSpace;
        renderer.toneMapping = T.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.12;
        el.appendChild(renderer.domElement);
        renderer.domElement.setAttribute('aria-label', 'Interactive VultusGo 3D architectural model');
        renderer.domElement.tabIndex = 0;
        const scene = new T.Scene();
        scene.fog = new T.Fog('#d4e3e3', 110, 250);
        const camera = new T.PerspectiveCamera(43, 1, .08, 420);
        camera.position.set(78, 52, 76);
        const orbit = new OrbitControls(camera, renderer.domElement);
        orbit.target.set(0, 13, 0);
        orbit.enableDamping = true;
        orbit.dampingFactor = .085;
        orbit.maxPolarAngle = Math.PI * .49;
        orbit.minDistance = 2;
        orbit.maxDistance = 160;
        orbit.update();
        const hemi = new T.HemisphereLight('#e6f1ff', '#9c8b71', 1.7);
        scene.add(hemi);
        const sun = new T.DirectionalLight('#fff3df', 3);
        sun.position.set(-42, 65, 38);
        sun.castShadow = true;
        sun.shadow.mapSize.set(2048, 2048);
        Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 180 });
        sun.shadow.normalBias = .035;
        sun.shadow.bias = -.0002;
        scene.add(sun, sun.target);
        const pmrem = new T.PMREMGenerator(renderer);
        const room = new RoomEnvironment();
        const env = pmrem.fromScene(room, .04);
        scene.environment = env.texture;
        scene.environmentIntensity = .55;
        room.dispose();
        pmrem.dispose();
        const geo = primitives(), materials = createMaterials(), m = materials.m;
        const building = makeBuilding(latest.current.units, geo, m);
        scene.add(building.group);
        const ray = new T.Raycaster(), mouse = new T.Vector2();
        const keys = new Set();
        let pointer = null, hover = null, frame = 0, prev = performance.now();
        const e = { renderer, scene, camera, orbit, hemi, sun, geo, m, building, cut: null, flat: null, transition: null, yaw: 0, pitch: 0, keys, roomMove: null, stage: 1, viewUnit: null };
        engine.current = e;
        const resize = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h)
            return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = e.stage === 4 ? 62 : Math.max(43, Math.min(85, T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(43 / 2)) / camera.aspect)))); camera.updateProjectionMatrix(); };
        const ro = new ResizeObserver(resize);
        ro.observe(el);
        resize();
        function intersections(ev, objects, recursive = true) { const r = renderer.domElement.getBoundingClientRect(); mouse.set((ev.clientX - r.left) / r.width * 2 - 1, -(ev.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mouse, camera); return ray.intersectObjects(objects, recursive); }
        function pickFloor(ev) { return intersections(ev, building.floors.filter(g => g.visible).map(g => g.userData.hit), false)[0]?.object.userData.floor; }
        function move(ev) { if (pointer) {
            const dx = ev.clientX - pointer.lastX, dy = ev.clientY - pointer.lastY;
            pointer.lastX = ev.clientX;
            pointer.lastY = ev.clientY;
            if (e.stage === 4 && !e.transition && (Math.hypot(ev.clientX - pointer.x, ev.clientY - pointer.y) > 3 || pointer.drag)) {
                pointer.drag = true;
                e.yaw -= dx * .004;
                e.pitch = T.MathUtils.clamp(e.pitch - dy * .004, -1.25, 1.25);
            }
        } if (e.stage !== 1 || pointer)
            return; const f = pickFloor(ev); if (hover !== f) {
            hover = f;
            building.floors.forEach(g => { g.userData.glow.material.opacity = g.userData.floor === f ? .10 : 0; });
        } renderer.domElement.style.cursor = f ? 'pointer' : 'grab'; if (f) {
            const c = counts(latest.current.units.filter(u => u.floor === f));
            const rect = el.getBoundingClientRect();
            setTip({ x: ev.clientX - rect.left, y: ev.clientY - rect.top, f, ...c });
        }
        else
            setTip(null); }
        function down(ev) { pointer = { x: ev.clientX, y: ev.clientY, lastX: ev.clientX, lastY: ev.clientY, drag: false }; renderer.domElement.focus({ preventScroll: true }); if (e.stage === 4)
            renderer.domElement.setPointerCapture?.(ev.pointerId); }
        function up(ev) { const p = pointer; pointer = null; if (!p || p.drag || Math.hypot(ev.clientX - p.x, ev.clientY - p.y) > 7)
            return; const state = latest.current; if (e.stage === 1) {
            const f = pickFloor(ev);
            if (f)
                state.onFloor(f);
        }
        else if (e.stage === 2 && e.cut) {
            const hits = intersections(ev, e.cut.flats.map(x => x.group));
            for (const hit of hits) {
                let o = hit.object;
                while (o && !o.userData.unit)
                    o = o.parent;
                if (o?.userData.unit) {
                    state.onUnit(o.userData.unit);
                    break;
                }
            }
        }
        else if (e.stage === 4 && e.flat) {
            const hits = intersections(ev, [e.flat.group]);
            for (const hit of hits) {
                const o = hit.object;
                if (o.userData.door && hit.distance < 4) {
                    const d = o.userData.door;
                    d.open = !d.open;
                    renderer.shadowMap.needsUpdate = true;
                    d.target = d.open ? -Math.PI * .48 : 0;
                    break;
                }
                if (o.userData.room) {
                    jump(o.userData.room);
                    break;
                }
                if (!o.isSprite && hit.distance < 3)
                    break;
            }
        } }
        function jump(name) { if (!e.flat)
            return; const r = e.flat.plan.rooms.find(x => x.name === name); if (!r)
            return; const x = r.x + r.w * (r.name.includes('Bedroom') ? .24 : .52), z = r.z + r.d * (r.name.includes('Bedroom') ? .25 : r.name === 'Modular Kitchen' ? .60 : .58); e.roomMove = { to: v(x, 1.6, z), from: camera.position.clone(), start: performance.now() }; e.yaw = name === 'Living Room' ? Math.PI : 0; e.pitch = 0; }
        e.jump = jump;
        function leave() { setTip(null); hover = null; building.floors.forEach(g => g.userData.glow.material.opacity = 0); pointer = null; }
        function kd(ev) { if (e.stage !== 4 || document.querySelector('[aria-modal="true"]') || ['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(ev.target.tagName))
            return; const k = ev.key.toLowerCase(); if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
            ev.preventDefault();
            keys.add(k);
        } }
        function ku(ev) { keys.delete(ev.key.toLowerCase()); }
        function blur() { keys.clear(); }
        const canvas = renderer.domElement;
        canvas.addEventListener('pointerdown', down);
        canvas.addEventListener('pointermove', move);
        canvas.addEventListener('pointerup', up);
        canvas.addEventListener('pointercancel', leave);
        canvas.addEventListener('pointerleave', leave);
        window.addEventListener('keydown', kd);
        window.addEventListener('keyup', ku);
        window.addEventListener('blur', blur);
        function loop(now) {
            frame = requestAnimationFrame(loop);
            const dt = Math.min(.045, (now - prev) / 1000);
            prev = now;
            const s = latest.current;
            const tr = e.transition;
            if (tr) {
                renderer.shadowMap.needsUpdate = true;
                const t = Math.min(1, (now - tr.start) / tr.duration), k = t * t * (3 - 2 * t);
                camera.position.lerpVectors(tr.from, tr.to, k);
                orbit.target.lerpVectors(tr.lookFrom, tr.lookTo, k);
                camera.lookAt(orbit.target);
                if (tr.faders)
                    tr.faders.forEach(f => f.set(1 - k));
                if (tr.extract) {
                    tr.extract.group.position.lerpVectors(tr.extract.from, v(0, 0, 0), k);
                    tr.extract.group.rotation.y = tr.extract.rotation * (1 - k);
                }
                if (tr.lift) {
                    for (const g of building.floors) {
                        if (g.userData.floor >= tr.lift) {
                            g.position.y = BASE_Y + (g.userData.floor - 1) * FLOOR_H + k * 12;
                            g.scale.y = 1 - k * .95;
                        }
                    }
                    building.roof.position.y = BASE_Y + 8 * FLOOR_H + k * 13;
                }
                if (t === 1) {
                    e.transition = null;
                    if (e.fadeCleanup) {
                        e.fadeCleanup();
                        e.fadeCleanup = null;
                    }
                    if (tr.done)
                        tr.done();
                    orbit.enabled = e.stage !== 4;
                    if (e.stage !== 4)
                        orbit.update();
                }
            }
            else if (e.stage === 4 && e.flat) {
                if (e.roomMove) {
                    const a = e.roomMove, t = Math.min(1, (now - a.start) / 650);
                    camera.position.lerpVectors(a.from, a.to, t * t * (3 - 2 * t));
                    if (t === 1)
                        e.roomMove = null;
                }
                else {
                    const touch = motionRef?.current || {};
                    const { dx, dz } = movementDelta(keys, touch, e.yaw, dt);
                    const closed = e.flat.doors.filter(d => !d.open || (!d.slide && Math.abs(d.leaf.rotation.y) < .9)).map(d => d.s);
                    if (canMove(camera.position.x + dx, camera.position.z, e.flat.plan, closed))
                        camera.position.x += dx;
                    if (canMove(camera.position.x, camera.position.z + dz, e.flat.plan, closed))
                        camera.position.z += dz;
                    camera.position.y = 1.6;
                }
                camera.rotation.order = 'YXZ';
                camera.rotation.set(e.pitch, e.yaw, 0);
            }
            else
                orbit.update();
            if (e.flat) {
                for (const d of e.flat.doors) {
                    if (d.slide ? Math.abs(d.leaf.position.x - (d.open ? d.width * .87 : 0)) > .01 : Math.abs(d.leaf.rotation.y - d.target) > .01)
                        renderer.shadowMap.needsUpdate = true;
                    if (d.slide)
                        d.leaf.position.x = T.MathUtils.damp(d.leaf.position.x, d.open ? d.width * .87 : 0, 9, dt);
                    else
                        d.leaf.rotation.y = T.MathUtils.damp(d.leaf.rotation.y, d.target, 9, dt);
                }
                if (s.fanOn)
                    e.flat.fans.forEach(f => f.rotation.y += dt * 4);
                e.flat.lights.forEach(l => l.intensity = T.MathUtils.damp(l.intensity, s.lightsOn ? (l.userData.power || 8) : 0, 6, dt));
            }
            renderer.render(scene, camera);
        }
        frame = requestAnimationFrame(loop);
        return () => { cancelAnimationFrame(frame); ro.disconnect(); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', leave); canvas.removeEventListener('pointerleave', leave); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('blur', blur); orbit.dispose(); if (e.fadeCleanup)
            e.fadeCleanup(); disposeModel(building.group); if (e.cut)
            disposeModel(e.cut.group); if (e.flat)
            disposeModel(e.flat.group); Object.values(geo).forEach(g => g.dispose()); materials.dispose(); env.dispose(); renderer.dispose(); canvas.remove(); engine.current = null; };
    }, []);
    useEffect(() => { const e = engine.current; if (!e)
        return; const p = palettes[lighting] || palettes.Day; e.scene.background = new T.Color(p.sky); e.scene.fog.color.set(p.fog); e.sun.color.set(p.sun); e.sun.position.set(...p.pos); e.sun.intensity = p.power; e.hemi.intensity = p.ambient; e.m.window.emissiveIntensity = p.window; e.scene.environmentIntensity = lighting === 'Night' ? .28 : .65; e.renderer.shadowMap.needsUpdate = true; }, [lighting]);
    useEffect(() => {
        const e = engine.current;
        if (!e)
            return;
        const old = e.stage;
        if (e.fadeCleanup) {
            e.fadeCleanup();
            e.fadeCleanup = null;
        }
        e.stage = stage;
        e.camera.fov = stage === 4 ? 62 : Math.max(43, Math.min(85, T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(43 / 2)) / e.camera.aspect))));
        e.camera.updateProjectionMatrix();
        e.roomMove = null;
        e.transition = null;
        e.renderer.shadowMap.needsUpdate = true;
        e.orbit.enabled = false;
        setTip(null);
        const b = e.building;
        let oldCut = null, extract = null, faders = [];
        if (old === 2 && stage === 3 && e.cut && unit) {
            oldCut = e.cut;
            e.cut = null;
            const chosen = oldCut.flats.find(f => f.group.userData.unit === unit.id);
            if (chosen) {
                const p = chosen.group.position.clone();
                p.y += oldCut.group.position.y;
                extract = { from: p, rotation: chosen.group.rotation.y };
                chosen.group.visible = false;
            }
            faders.push(fadeGroup(oldCut.group));
        }
        const cleanup = () => { if (e.cut) {
            disposeModel(e.cut.group);
            e.cut = null;
        } if (e.flat) {
            disposeModel(e.flat.group);
            e.flat = null;
        } };
        cleanup();
        b.group.visible = stage === 1 || stage === 2;
        b.roof.visible = stage === 1;
        for (const g of b.floors) {
            g.scale.y = 1;
            g.position.y = BASE_Y + (g.userData.floor - 1) * FLOOR_H;
            g.visible = stage === 1 || (stage === 2 && (old === 1 || g.userData.floor < floor));
            g.userData.glow.material.opacity = 0;
        }
        b.roof.position.y = BASE_Y + 8 * FLOOR_H;
        let to, look, done, lift;
        if (stage === 1) {
            to = v(78, 52, 76);
            look = v(0, 13, 0);
            e.orbit.maxDistance = 180;
            e.orbit.minDistance = 12;
        }
        if (stage === 2) {
            const y = BASE_Y + (floor - 1) * FLOOR_H;
            e.cut = makeCutaway(floor, units, e.geo, e.m, { furnished: true, finish, dimensions: false });
            e.cut.group.position.y = y;
            e.scene.add(e.cut.group);
            e.cut.group.visible = old !== 1;
            b.roof.visible = old === 1;
            to = v(35, y + 51, 49);
            look = v(0, y, 0);
            e.orbit.maxDistance = 110;
            e.orbit.minDistance = 8;
            lift = old === 1 ? floor : null;
            if (lift) {
                for (const g of b.floors.filter(g => g.userData.floor >= floor))
                    faders.push(fadeGroup(g));
                faders.push(fadeGroup(b.roof));
            }
            done = () => { b.roof.visible = false; for (const g of b.floors)
                g.visible = g.userData.floor < floor; e.cut.group.visible = true; };
        }
        if (stage >= 3 && unit) {
            b.group.visible = false;
            e.flat = makeFlat(unit, e.geo, e.m, { furnished, finish, dimensions, inside: stage === 4 });
            e.scene.add(e.flat.group);
            if (extract) {
                extract.group = e.flat.group;
                e.flat.group.position.copy(extract.from);
                e.flat.group.rotation.y = extract.rotation;
            }
            const { w, d } = e.flat.plan;
            e.orbit.minDistance = 2;
            e.orbit.maxDistance = 50;
            if (stage === 3) {
                to = v(w + 9, Math.max(w, d) + 8, d + 9);
                look = v(w / 2, .55, d / 2);
            }
            else {
                const r = e.flat.plan.rooms[0];
                to = v(r.x + r.w * .55, 1.6, r.z + r.d * .62);
                look = v(to.x, 1.6, to.z - 3);
                e.yaw = 0;
                e.pitch = 0;
            }
        }
        if (faders.length || oldCut)
            e.fadeCleanup = () => { faders.forEach(f => f.restore()); if (oldCut)
                disposeModel(oldCut.group); };
        if (to) {
            if (old === stage && stage >= 3 && e.viewUnit === unit?.id && stage !== 4 && viewKey === e.viewKey) {
                e.orbit.enabled = true;
            }
            else
                e.transition = { from: e.camera.position.clone(), to, lookFrom: e.orbit.target.clone(), lookTo: look, start: performance.now(), duration: old === stage ? 650 : 1050, done, lift, faders, extract };
        }
        e.viewUnit = unit?.id;
        e.viewKey = viewKey;
    }, [stage, floor, unit?.id, finish, furnished, dimensions, viewKey]);
    useEffect(() => { const e = engine.current; if (!e)
        return; const map = new Map(units.map(u => [u.id, u])); e.building.group.traverse(o => { if (o.userData.highlight) {
        const u = map.get(o.userData.unit);
        o.material.color.set(COLORS[u.status]);
        o.material.opacity = matches(u, filter) ? .26 : .025;
    } }); if (e.cut)
        for (const f of e.cut.flats) {
            const u = map.get(f.group.userData.unit), yes = matches(u, filter);
            f.group.userData.overlay.material.color.set(COLORS[u.status]);
            f.group.userData.overlay.material.opacity = yes ? .28 : .035;
            f.group.userData.badge.material.opacity = yes ? 1 : .38;
            f.group.userData.perimeter.material.color.set(COLORS[u.status]);
            f.group.userData.perimeter.material.opacity = yes ? .9 : .15;
        } }, [units, filter, stage, floor, finish, furnished, dimensions]);
    useEffect(() => { const e = engine.current; if (!e?.cut)
        return; for (const f of e.cut.flats) {
        const u = units.find(x => x.id === f.group.userData.unit);
        const b = f.group.userData.badge;
        const c = b.material.map.image.getContext('2d');
        c.clearRect(0, 0, 512, 160);
        c.fillStyle = '#15262d';
        c.beginPath();
        c.roundRect(4, 5, 504, 150, 25);
        c.fill();
        c.strokeStyle = COLORS[u.status];
        c.lineWidth = 5;
        c.stroke();
        c.fillStyle = COLORS[u.status];
        c.font = 'bold 53px sans-serif';
        c.textAlign = 'center';
        c.fillText(u.id, 256, 69);
        c.fillStyle = '#fff';
        c.font = '32px sans-serif';
        c.fillText(`${u.bhk} BHK | ${u.status}`, 256, 120);
        b.material.map.needsUpdate = true;
        f.group.userData.overlay.material.color.set(COLORS[u.status]);
    } }, [units, stage, floor, finish, furnished, dimensions]);
    useEffect(() => { if (roomCommand && stage === 4)
        engine.current?.jump(roomCommand.name); }, [roomCommand, stage]);
    return <div className="scene" ref={host}>{failure && <div className="webgl-fallback"><strong>3D requires WebGL</strong><p>{failure}</p><div className="fallback-tower">{Array.from({ length: 8 }, (_, i) => 8 - i).map(f => <button key={f} onClick={() => onFloor(f)}>Floor {f} · {counts(units.filter(u => u.floor === f)).Available} available</button>)}</div>{stage >= 2 && <div className="fallback-units">{units.filter(u => u.floor === floor).map(u => <button key={u.id} onClick={() => onUnit(u.id)}>{u.id} · {u.bhk} BHK</button>)}</div>}</div>}{tip && stage === 1 && <div className="floor-tip" style={{ left: Math.min(tip.x + 14, (host.current?.clientWidth || 500) - 195), top: Math.max(10, tip.y - 105) }}><b>Floor {tip.f}</b><span>{tip.Available} Available · {tip.Reserved} Reserved</span><span>{tip.Sold} Sold · Click to explore</span></div>}</div>;
}

