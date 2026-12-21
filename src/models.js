import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { plan, unitPositions, COLORS } from './data.js';
const PI = Math.PI;
export function primitives() { return { box: new T.BoxGeometry(1, 1, 1), round: new RoundedBoxGeometry(1, 1, 1, 2, .13), cyl: new T.CylinderGeometry(.5, .5, 1, 16), sphere: new T.SphereGeometry(.5, 14, 10), torus: new T.TorusGeometry(.5, .12, 8, 20) }; }
// Static furniture and facade parts are batched by geometry and material for fewer draw calls.
function batch(group, geo, m) { const sets = new Map(), dummy = new T.Object3D(); function part(k, x, y, z, w, h, d, mat, ry = 0, rx = 0, rz = 0) { if (Math.min(w, h, d) <= 0)
    return; const key = k + '|' + mat; if (!sets.has(key))
    sets.set(key, []); dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz); dummy.scale.set(w, h, d); dummy.updateMatrix(); sets.get(key).push(dummy.matrix.clone()); } function flush() { for (const [key, matrices] of sets) {
    const [k, mat] = key.split('|');
    const o = new T.InstancedMesh(geo[k], m[mat], matrices.length);
    matrices.forEach((matrix, i) => o.setMatrixAt(i, matrix));
    o.castShadow = !['glass', 'window', 'light', 'tv'].includes(mat);
    o.receiveShadow = true;
    o.instanceMatrix.needsUpdate = true;
    group.add(o);
} } return { part, flush, b: (...a) => part('box', ...a), q: (...a) => part('round', ...a), c: (...a) => part('cyl', ...a), s: (...a) => part('sphere', ...a), t: (...a) => part('torus', ...a) }; }
function mesh(g, geo, m, k, x, y, z, w, h, d, mat) { const o = new T.Mesh(geo[k], m[mat]); o.position.set(x, y, z); o.scale.set(w, h, d); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; }
export function label(text, color = '#ffffff', size = 1.0, sub = '') { const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d'); x.fillStyle = '#15262de8'; x.beginPath(); x.roundRect(4, 5, 504, 150, 25); x.fill(); x.strokeStyle = color; x.lineWidth = 5; x.stroke(); x.fillStyle = color; x.font = 'bold 53px sans-serif'; x.textAlign = 'center'; x.fillText(text, 256, sub ? 69 : 98); if (sub) {
    x.font = '32px sans-serif';
    x.fillStyle = '#fff';
    x.fillText(sub, 256, 120);
} const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const mat = new T.SpriteMaterial({ map: t, depthTest: false, depthWrite: false }); const o = new T.Sprite(mat); o.scale.set(size * 3.2, size, 1); o.renderOrder = 12; o.userData.owned = true; return o; }
function tree(a, x, z, s = 1) { a.c(x, .9 * s, z, .22 * s, 1.8 * s, .22 * s, 'earth'); for (let i = 0; i < 5; i++) {
    let an = i * 2.4;
    a.s(x + Math.cos(an) * .55 * s, 1.9 * s + (i % 3) * .36 * s, z + Math.sin(an) * .55 * s, 1.45 * s, 1.6 * s, 1.45 * s, i % 2 ? 'green' : 'green2');
} }
function plant(a, x, z, s = .65, y = 0) { a.c(x, y + .2 * s, z, .52 * s, .4 * s, .52 * s, 'earth'); for (let i = 0; i < 6; i++) {
    let an = i * PI / 3;
    a.s(x + Math.cos(an) * .22 * s, y + .65 * s, z + Math.sin(an) * .22 * s, .32 * s, .75 * s, .23 * s, i % 2 ? 'green' : 'green2', an, 0, .35 * Math.sin(an));
} }
function chair(a, x, z, ry = 0, y = 0) { a.q(x, y + .46, z, .46, .12, .46, 'fabric', ry); a.b(x + Math.sin(ry) * .20, y + .78, z + Math.cos(ry) * .20, .46, .58, .09, 'oak', ry); for (const dx of [-.16, .16])
    for (const dz of [-.16, .16])
        a.b(x + dx, y + .22, z + dz, .06, .44, .06, 'oak'); }
function table(a, x, z, w, d, y = .76) { a.b(x, y, z, w, .10, d, 'oak'); for (const dx of [-w * .39, w * .39])
    for (const dz of [-d * .36, d * .36])
        a.b(x + dx, y / 2, z + dz, .09, y, .09, 'dark'); }
function lamp(a, x, z, y = 0) { a.c(x, y + .04, z, .25, .08, .25, 'gold'); a.c(x, y + .47, z, .035, .88, .035, 'gold'); a.c(x, y + .94, z, .38, .3, .38, 'light'); }
function curtain(a, x, z, w, h, y = 1.7) { a.b(x, y, z, w, h, .06, 'glass'); for (let i = 0; i < 8; i++) {
    const xx = x - w / 2 + .06 + i * w / 8;
    if (i < 2 || i > 5)
        a.c(xx, y, z - .08, .13, h, .13, 'linen');
} a.c(x, y + h / 2 + .05, z - .08, .035, w + .2, .035, 'gold', 0, 0, PI / 2); }
function living(a, r) { const { x, z, w, d } = r; const sw = Math.min(w * .59, 2.55); a.q(x + .35 + sw / 2, .28, z + .64, sw, .43, .84, 'fabric'); a.q(x + .35 + sw / 2, .65, z + .24, sw, .58, .20, 'fabric'); a.q(x + .48, .57, z + .68, .2, .47, .85, 'fabric'); a.q(x + .28, .30, z + 1.24, .75, .45, 1.35, 'fabric'); a.q(x + .13, .64, z + 1.24, .17, .54, 1.35, 'fabric'); for (let i = 0; i < 3; i++) {
    a.q(x + .39 + sw * (i + .5) / 3, .49, z + .72, sw / 3 - .045, .16, .64, 'fabric');
    a.q(x + .68 + i * .55, .72, z + .46, .37, .38, .17, i % 2 ? 'rust' : 'linen', 0, -.18, .1);
} for (const dx of [.48, .3 + sw])
    for (const dz of [.31, .95])
        a.c(x + dx, .12, z + dz, .075, .19, .075, 'dark'); a.b(x + w * .49, .035, z + 2.15, Math.min(w * .65, 2.8), .035, 1.6, 'rug'); table(a, x + w * .49, z + 2.1, 1.0, .56, .42); a.b(x + w * .49, .49, z + 2.1, .93, .05, .49, 'glass'); a.q(x + w * .49 - .18, .53, z + 2.05, .22, .045, .32, 'rust'); a.q(x + w * .49 - .16, .58, z + 2.07, .20, .035, .28, 'linen'); a.c(x + w * .49 + .25, .57, z + 2.08, .13, .13, .13, 'white'); a.b(x + w * .52, .46, z + d - .24, Math.min(w * .57, 2.4), .32, .36, 'oak'); a.b(x + w * .52, 1.28, z + d - .16, 1.55, .9, .08, 'black'); a.b(x + w * .52, 1.28, z + d - .211, 1.44, .8, .018, 'tv'); a.b(x + w * .52, .79, z + d - .22, 1.18, .08, .14, 'black'); lamp(a, x + w - .35, z + 3.85); plant(a, x + .38, z + d - .45, .65); a.b(x + w * .58, 2.45, z + .13, 1.12, .29, .23, 'white'); a.b(x + w * .58, 2.35, z + .03, .85, .045, .035, 'dark'); if (w > 5) {
    const tx = x + w - .95, tz = z + 2.9;
    table(a, tx, tz, 1.22, .82);
    chair(a, tx, tz - .72, PI);
    chair(a, tx, tz + .72);
    chair(a, tx - .82, tz, PI / 2);
} a.b(x + w - .12, 1.65, z + .9, .06, .8, .6, 'oak'); a.q(x + w - .16, 1.65, z + .9, .04, .69, .49, 'sage'); a.b(x + w - .19, 1.61, z + .9, .025, .29, .37, 'linen'); a.b(x + w - .21, 1.75, z + 1.04, .02, .14, .13, 'rust'); a.b(x + w * .52, .65, z + d - .24, 1.3, .035, .35, 'gold'); }
function kitchen(a, r) { const { x, z, w, d } = r; for (let i = 0; i < Math.floor(w / .58); i++) {
    let xx = x + .31 + i * .58;
    a.b(xx, .45, z + .32, .55, .85, .60, 'oak');
    a.b(xx, .51, z + .65, .28, .045, .045, 'gold');
    a.b(xx, 2.05, z + .25, .55, .67, .42, 'oak');
    a.b(xx, 1.85, z + .49, .27, .045, .04, 'gold');
} a.b(x + w / 2, .93, z + .34, w - .12, .09, .69, 'granite'); a.b(x + w / 2, 1.35, z + .065, w - .12, .74, .04, 'tile'); a.b(x + w / 2, 1.68, z + .12, w - .12, .035, .07, 'light'); a.b(x + w - .35, .44, z + 1.42, .64, .84, 1.45, 'oak'); a.b(x + w - .35, .93, z + 1.42, .69, .09, 1.45, 'granite'); a.b(x + w * .27, .99, z + .35, .63, .045, .42, 'metal'); a.b(x + w * .27, 1.012, z + .35, .46, .024, .29, 'dark'); a.c(x + w * .27, 1.19, z + .12, .045, .35, .045, 'metal'); a.t(x + w * .27, 1.34, z + .22, .20, .20, .20, 'metal', 0, PI / 2); a.b(x + w * .68, .995, z + .34, .72, .045, .43, 'black'); for (let i = 0; i < 3; i++)
    a.c(x + w * .68 + (i - 1) * .20, 1.025, z + .34, .13, .035, .13, 'metal'); a.b(x + w * .68, 1.81, z + .26, .78, .12, .46, 'metal'); a.b(x + w * .68, 2.13, z + .2, .32, .57, .29, 'metal'); a.q(x + .39, .92, z + d - .35, .69, 1.8, .65, 'metal'); a.q(x + .22, 1.03, z + d - .69, .30, 1.55, .06, 'metal'); a.q(x + .56, 1.03, z + d - .69, .30, 1.55, .06, 'metal'); a.b(x + .39, 1.03, z + d - .73, .025, 1.55, .025, 'dark'); a.b(x + .32, 1.22, z + d - .76, .035, .42, .045, 'dark'); a.b(x + .46, 1.22, z + d - .76, .035, .42, .045, 'dark'); a.b(x + .39, 1.35, z + d - .70, .58, .04, .035, 'black'); a.b(x + .39, .77, z + d - .70, .58, .04, .035, 'black'); a.b(x + w - .36, 1.15, z + 1.45, .45, .34, .48, 'black'); a.b(x + w - .36, 1.15, z + 1.19, .38, .24, .035, 'mirror'); a.b(x + w - .17, 1.15, z + 1.16, .045, .24, .035, 'metal'); for (let i = 0; i < 3; i++)
    a.c(x + w - .43, 1.05, z + .80 + i * .14, .10, .20, .10, 'linen'); }
function bedroom(a, r) { const { x, z, w, d } = r; const bw = Math.min(1.8, w * .5), bx = x + w * .48; const head = z + d - .30; a.b(bx, .28, head - 1.0, bw, .36, 2.05, 'oak'); a.q(bx, .53, head - 1.0, bw - .08, .24, 1.96, 'linen'); a.q(bx, .78, head + .04, bw + .08, 1.02, .14, 'fabric'); a.q(bx, .68, head - 1.32, bw - .1, .11, 1.23, 'sage'); for (const s of [-1, 1]) {
    a.b(bx + s * bw * .23, .72, head - .37, bw * .40, .16, .42, 'white');
    const xx = bx + s * (bw / 2 + .29);
    if (xx > x + .22 && xx < x + w - .22) {
        a.b(xx, .32, head - .18, .45, .59, .45, 'oak');
        lamp(a, xx, head - .18, .61);
    }
} const wz = z + .33; a.b(x + w - .38, 1.05, wz, .64, 2.05, Math.min(1.35, w * .3), 'oak'); a.b(x + w - .73, 1.05, wz, .045, 1.95, Math.min(1.25, w * .28), 'mirror'); a.b(x + w - .76, 1.08, wz, .04, .64, .035, 'gold'); a.q(bx, .72, head - 1.72, bw - .12, .08, .38, 'rust'); if (w > 3.3) {
    table(a, x + .52, z + .62, .86, .50, .74);
    a.q(x + .52, .81, z + .61, .44, .055, .31, 'dark');
    a.q(x + .52, 1.01, z + .43, .44, .38, .045, 'black');
    a.b(x + .52, 1.01, z + .46, .38, .30, .02, 'mirror');
    const cx = x + .52, cz = z + 1.22;
    a.q(cx, .49, cz, .46, .14, .45, 'fabric');
    a.q(cx, .80, cz + .20, .44, .55, .10, 'dark');
    a.c(cx, .25, cz, .08, .45, .08, 'metal');
    for (let i = 0; i < 5; i++) {
        const an = i * PI * 2 / 5;
        a.b(cx + Math.sin(an) * .13, .12, cz + Math.cos(an) * .13, .055, .055, .34, 'dark', an);
        a.s(cx + Math.sin(an) * .27, .085, cz + Math.cos(an) * .27, .10, .10, .10, 'black');
    }
} a.b(bx, 2.45, z + d - .12, 1.05, .28, .2, 'white'); curtain(a, bx, z + d - .04, Math.min(1.5, w * .43), 1.25, 1.55); }
function bathroom(a, r) { const { x, z, w, d } = r; const xx = x + .43, zz = z + .43; a.c(xx, .31, zz, .42, .58, .57, 'white'); a.s(xx, .56, zz + .16, .43, .16, .59, 'white'); a.t(xx, .65, zz + .17, .36, .46, .12, 'white', 0, PI / 2); a.s(xx, .64, zz + .17, .25, .025, .36, 'dark'); a.b(xx, .72, zz - .22, .45, .56, .24, 'white'); a.b(x + w - .43, .42, z + .38, .70, .79, .56, 'oak'); a.s(x + w - .43, .86, z + .38, .54, .19, .42, 'white'); a.c(x + w - .43, 1.01, z + .16, .04, .27, .04, 'metal'); a.b(x + w - .43, 1.53, z + .06, .63, .71, .045, 'mirror'); a.b(x + w - .55, .025, z + d - .48, .90, .045, .88, 'tile'); a.b(x + w - 1.0, 1.0, z + d - .50, .045, 2, .88, 'glass'); a.b(x + w - .52, 1.0, z + d - .94, .92, 2, .045, 'glass'); a.c(x + w - .45, 2.20, z + d - .29, .31, .46, .31, 'white'); a.c(x + w - .40, 1.87, z + d - .14, .24, .035, .24, 'metal'); a.b(x + w - .40, 1.34, z + d - .09, .045, 1.05, .045, 'metal'); a.b(x + w - .40, 1.04, z + d - .06, .23, .06, .09, 'metal'); a.b(x + .07, 1.28, z + d - .38, .09, .055, .55, 'metal'); a.q(x + .11, 1.10, z + d - .38, .075, .36, .47, 'linen'); }
function balcony(a, r) { const { x, z, w, d } = r; a.b(x + w / 2, .57, z + d - .05, w, .95, .045, 'glass'); a.b(x + w / 2, 1.08, z + d - .05, w, .055, .055, 'metal'); for (let i = 0; i <= Math.ceil(w / 1.6); i++)
    a.b(x + i * w / Math.ceil(w / 1.6), .55, z + d - .05, .045, 1.1, .045, 'metal'); for (const xx of [x + .03, x + w - .03]) {
    a.b(xx, .57, z + d / 2, .04, 1.0, d, 'glass');
    a.b(xx, 1.08, z + d / 2, .055, .055, d, 'metal');
} chair(a, x + w * .35, z + .73, PI / 2); chair(a, x + w * .65, z + .73, -PI / 2); a.c(x + w * .5, .47, z + .73, .48, .08, .48, 'oak'); a.c(x + w * .5, .23, z + .73, .075, .46, .075, 'dark'); plant(a, x + .45, z + .75, .65); plant(a, x + w - .45, z + .75, .65); }
export function makeFlat(unit, geo, m, options = {}) {
    const { furnished = true, finish = 'Marble', dimensions = false, inside = false, badge = false, detail = true } = options;
    const p = plan(unit.bhk), g = new T.Group(), a = batch(g, geo, m), doors = [], fans = [], hotspots = [], lights = [];
    const h = inside ? 2.72 : 1.30;
    const wallMat = finish === 'Warm Oak' ? 'linen' : finish === 'Urban Grey' ? 'concrete' : 'plaster';
    const floorMat = finish === 'Warm Oak' ? 'oak' : finish === 'Urban Grey' ? 'tile' : 'marble';
    a.b(p.w / 2, -.09, p.d / 2, p.w, .18, p.d, 'concrete');
    for (const r of p.rooms) {
        a.b(r.x + r.w / 2, .012, r.z + r.d / 2, r.w - .035, .025, r.d - .035, r.name === 'Bathroom' || r.name === 'Balcony' ? 'tile' : floorMat);
        if (dimensions && !inside) {
            const l = label(`${(r.w * 3.28084).toFixed(1)} x ${(r.d * 3.28084).toFixed(1)} ft`, '#dfc28c', .37, r.name);
            l.position.set(r.x + r.w / 2, 1.9, r.z + r.d / 2);
            g.add(l);
        }
        if (inside && r.name !== 'Hall') {
            const l = label(r.name, '#d8b77d', .28);
            l.position.set(r.x + r.w / 2, .16, r.z + r.d / 2);
            l.userData.room = r.name;
            g.add(l);
            hotspots.push(l);
        }
    }
    for (const s of p.walls) {
        const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1];
        a.b((s.a[0] + s.b[0]) / 2, h / 2, (s.a[1] + s.b[1]) / 2, Math.hypot(dx, dz), h, .12, wallMat, -Math.atan2(dz, dx));
    }
    for (const s of p.doors) {
        const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], w = Math.hypot(dx, dz);
        const hinge = new T.Group();
        hinge.position.set(s.a[0], 0, s.a[1]);
        hinge.rotation.y = -Math.atan2(dz, dx);
        g.add(hinge);
        const leaf = new T.Group();
        hinge.add(leaf);
        const dh = inside ? 2.12 : 1.14;
        const panel = mesh(leaf, geo, m, 'box', w / 2, dh / 2, 0, w - .035, dh, .065, s.kind === 'glass' ? 'glass' : 'oak');
        if (s.kind !== 'glass') {
            mesh(leaf, geo, m, 'box', w / 2, dh * .70, -.045, w * .73, dh * .35, .025, 'oak');
            mesh(leaf, geo, m, 'box', w / 2, dh * .28, -.045, w * .73, dh * .35, .025, 'oak');
            mesh(leaf, geo, m, 'box', w - .13, dh * .48, -.08, .17, .045, .08, 'gold');
        }
        else {
            mesh(leaf, geo, m, 'box', w / 2, dh - .05, 0, w, .06, .06, 'metal');
            mesh(leaf, geo, m, 'box', w / 2, .05, 0, w, .06, .06, 'metal');
        }
        const door = { leaf, hinge, s, open: !inside, target: !inside ? -.95 : 0, slide: s.kind === 'glass', width: w };
        leaf.rotation.y = door.slide ? 0 : door.target;
        if (door.slide)
            leaf.position.x = inside ? 0 : w * .85;
        leaf.traverse(o => o.userData.door = door);
        doors.push(door);
        if (inside)
            a.b((s.a[0] + s.b[0]) / 2, 2.42, (s.a[1] + s.b[1]) / 2, w, .58, .12, wallMat, -Math.atan2(dz, dx));
    }
    if (furnished) {
        for (const r of p.rooms) {
            if (r.name === 'Living Room')
                living(a, r);
            else if (r.name === 'Modular Kitchen')
                kitchen(a, r);
            else if (r.name.includes('Bedroom'))
                bedroom(a, r);
            else if (r.name === 'Bathroom')
                bathroom(a, r);
            else if (r.name === 'Balcony')
                balcony(a, r);
            if (inside && r.name === 'Bathroom') {
                a.b(r.x + r.w - .07, 1.15, r.z + r.d / 2, .035, 2.3, r.d - .14, 'tile');
                a.b(r.x + r.w / 2, 1.15, r.z + .07, r.w - .14, 2.3, .035, 'tile');
            }
            if (inside && (r.name === 'Living Room' || r.name.includes('Bedroom'))) {
                const fan = new T.Group();
                fan.position.set(r.x + r.w / 2, 2.45, r.z + r.d / 2);
                g.add(fan);
                mesh(fan, geo, m, 'cyl', 0, 0, 0, .20, .13, .20, 'gold');
                for (let j = 0; j < 3; j++) {
                    const blade = mesh(fan, geo, m, 'box', Math.sin(j * PI * 2 / 3) * .48, 0, Math.cos(j * PI * 2 / 3) * .48, .15, .045, .77, 'oak');
                    blade.rotation.y = j * PI * 2 / 3;
                }
                fans.push(fan);
                const l = new T.PointLight('#ffcf9b', 7, 5, 2);
                l.position.set(r.x + r.w / 2, 2.35, r.z + r.d / 2);
                g.add(l);
                l.userData.room = r.name;
                lights.push(l);
                if (r.name === 'Living Room') {
                    const lampLight = new T.PointLight('#ffc58b', 2.0, 3.2, 2);
                    lampLight.position.set(r.x + r.w - .35, .98, r.z + 3.85);
                    lampLight.userData.room = r.name;
                    lampLight.userData.power = 2.0;
                    g.add(lampLight);
                    lights.push(lampLight);
                }
                a.q(r.x + r.w / 2, 2.72, r.z + r.d / 2, .40, .08, .40, 'light');
            }
            else if (inside && ['Modular Kitchen', 'Bathroom'].includes(r.name)) {
                const l = new T.PointLight('#fff0d2', 4, 4, 2);
                l.position.set(r.x + r.w / 2, 2.55, r.z + r.d / 2);
                l.userData.room = r.name;
                g.add(l);
                lights.push(l);
                a.q(r.x + r.w / 2, 2.72, r.z + r.d / 2, .40, .08, .40, 'light');
            }
        }
    }
    else {
        const r = p.rooms.at(-1);
        a.b(r.x + r.w / 2, .57, r.z + r.d - .05, r.w, .95, .045, 'glass');
        a.b(r.x + r.w / 2, 1.08, r.z + r.d - .05, r.w, .055, .055, 'metal');
    }
    if (inside) {
        for (const r of p.rooms.filter(x => x.name !== 'Balcony'))
            a.b(r.x + r.w / 2, 2.83, r.z + r.d / 2, r.w, .13, r.d, 'plaster');
    }
    a.flush();
    if (badge) {
        const l = label(unit.id, COLORS[unit.status], .67, `${unit.bhk} BHK | ${unit.status}`);
        l.position.set(p.w / 2, 2.65, p.d / 2);
        g.add(l);
        g.userData.badge = l;
        const mat = new T.MeshBasicMaterial({ color: COLORS[unit.status], transparent: true, opacity: .22, depthWrite: false });
        const overlay = new T.Mesh(geo.box, mat);
        overlay.scale.set(p.w - .08, .06, p.d - .08);
        overlay.position.set(p.w / 2, .08, p.d / 2);
        overlay.userData.owned = true;
        g.add(overlay);
        g.userData.overlay = overlay;
        const borderGeometry = new T.BoxGeometry(p.w, .07, p.d);
        const edges = new T.EdgesGeometry(borderGeometry);
        borderGeometry.dispose();
        const perimeter = new T.LineSegments(edges, new T.LineBasicMaterial({ color: COLORS[unit.status], transparent: true, opacity: .85 }));
        perimeter.position.set(p.w / 2, .07, p.d / 2);
        perimeter.userData.owned = true;
        perimeter.userData.ownedGeometry = true;
        g.add(perimeter);
        g.userData.perimeter = perimeter;
    }
    g.userData.unit = unit.id;
    g.userData.plan = p;
    return { group: g, plan: p, doors, fans, hotspots, lights };
}
export const FLOOR_H = 3.25, BASE_Y = 4.1;
export function makeBuilding(units, geo, m) {
    const root = new T.Group(), a = batch(root, geo, m), floors = [], width = 50.5, depth = 25.8;
    const ground = new T.Group();
    root.add(ground);
    const ga = batch(ground, geo, m);
    ga.b(0, -.34, 0, 75, .62, 49, 'grass');
    ga.b(0, -.035, 0, 67, .08, 37, 'concrete');
    ga.b(0, .03, 20, 72, .09, 6, 'asphalt');
    ga.b(0, .09, 16.2, 60, .12, 2, 'tile');
    ga.b(0, .18, 0, width + 1.5, .35, depth + 1.3, 'concrete');
    ga.b(0, 3.9, 0, width + .5, .32, depth + .5, 'concrete');
    ga.b(0, 1.95, 0, 10, 3.55, 11, 'glass');
    ga.b(0, .16, 0, 11, .17, 12, 'marble');
    ga.b(0, 1.1, 3.8, 5, 1.6, .75, 'oak');
    ga.b(0, 1.93, 3.8, 5.15, .08, .88, 'marble');
    ga.b(0, 2.9, -5.15, 7, .08, .10, 'light');
    for (const x of [-3.3, 3.3]) {
        ga.q(x, .35, 1.2, 1.6, .50, .85, 'fabric');
        ga.q(x, .72, 1.57, 1.6, .52, .20, 'fabric');
        ga.b(x, .06, 1.1, 2.2, .035, 2.4, 'rug');
        table(ga, x, 0.10, .85, .65, .43);
        plant(ga, x, -3.6, 1.4);
    }
    for (let i = 0; i < 4; i++)
        ga.b(-3.6 + i * 2.4, 3.52, .5, 1.2, .07, 6.5, 'light');
    ga.b(0, 2.05, 5, 4, 3.5, .09, 'glass');
    ga.b(0, 3.5, 12.8, 12, .24, 3.5, 'dark');
    for (const x of [-24, -18, -11, 11, 18, 24])
        for (const z of [-11, 11])
            ga.b(x, 1.92, z, .52, 3.65, .52, 'concrete');
    for (const x of [-21, -15, -9, 9, 15, 21]) {
        ga.b(x, .075, -5, 4.8, .025, .05, 'white');
        ga.b(x, .075, -8, 4.8, .025, .05, 'white');
        ga.b(x, .075, -6.5, .05, .025, 3, 'white');
        const color = x % 2 ? 'dark' : 'white';
        ga.b(x, .55, -6.4, 2.15, .72, 4.1, color);
        ga.b(x, .98, -6.6, 1.85, .42, 2.15, 'glass');
        for (const dx of [-1.03, 1.03])
            for (const dz of [-1.25, 1.25])
                ga.c(x + dx, .32, -6.4 + dz, .54, .22, .54, 'black', 0, 0, PI / 2);
    }
    ga.b(-25, .12, 14.6, 13, .18, 5.2, 'tile');
    ga.b(-25, .22, 14.6, 11.8, .12, 4.0, 'water');
    for (let j = 0; j < 6; j++)
        ga.b(-30 + j * 1.9, .286, 14.6, .025, .008, 3.9, 'glass');
    for (const z of [12.55, 16.65])
        ga.b(-25, .27, z, 12, .12, .20, 'white');
    for (const x of [-29.7, -29.1]) {
        ga.t(x, .58, 16.4, .47, .58, .13, 'metal', 0, 0, PI / 2);
        ga.c(x, .30, 16.33, .07, .46, .07, 'metal');
    }
    for (const x of [-30, -27, -24]) {
        ga.q(x, .4, 17.6, .65, .30, 1.55, 'linen');
        ga.b(x, .72, 17.1, .65, .46, .1, 'oak');
    }
    for (const x of [18, 22, 26, 30]) {
        ga.b(x, .14, 14.4, 3.1, .27, 3.8, 'grass');
        plant(ga, x, 14.4, 1.5, .26);
    }
    for (let i = 0; i < 9; i++) {
        tree(ga, -34 + i * 8.5, -20, 1.3);
        if (i !== 4)
            tree(ga, -34 + i * 8.5, 23, .95);
    }
    for (const x of [-34, 34])
        for (const z of [-14, -6, 2, 10])
            tree(ga, x, z, 1.1);
    for (const x of [-11, 11])
        ga.b(x, 1.35, 20, .48, 2.7, .48, 'concrete');
    ga.b(0, 2.65, 20, 22, .25, .36, 'dark');
    for (const side of [-1, 1]) {
        ga.b(side * 24, .6, 20, 21, 1.1, .17, 'dark');
        for (let j = 0; j < 22; j++)
            ga.b(side * (13 + j), .75, 20, .075, 1.5, .13, 'metal');
    }
    ga.flush();
    const sign = label('VULTUSGO', '#e6c891', 1.25, 'RESIDENCES');
    sign.position.set(0, 3.7, 14.8);
    ground.add(sign);
    for (let f = 1; f <= 8; f++) {
        const g = new T.Group();
        g.position.y = BASE_Y + (f - 1) * FLOOR_H;
        g.userData.floor = f;
        root.add(g);
        const b = batch(g, geo, m);
        b.b(0, .11, 0, width, .22, depth, 'concrete');
        b.b(0, 3.06, 0, width + .35, .26, depth + .4, 'concrete');
        b.b(0, 1.6, 0, width - 1.8, 2.75, depth - 2.2, 'concrete');
        const positions = unitPositions(f);
        for (const pos of positions) {
            const x = pos.rot ? pos.x - pos.w / 2 : pos.x + pos.w / 2, z = pos.rot ? -depth / 2 : depth / 2, dir = pos.rot ? -1 : 1;
            const u = units.find(x => x.id === pos.id);
            const panel = new T.Mesh(geo.box, new T.MeshStandardMaterial({ color: COLORS[u.status], transparent: true, opacity: .23, depthWrite: false }));
            panel.position.set(x, 1.55, z + dir * .40);
            panel.scale.set(pos.w - .25, 2.7, .08);
            panel.userData = { unit: u.id, owned: true, highlight: true };
            g.add(panel);
            b.b(x, .20, z + dir * .43, pos.w - .18, .16, 1.05, 'concrete');
            b.b(x, .77, z + dir * .95, pos.w - .26, .91, .07, 'glass');
            b.b(x, 1.25, z + dir * .98, pos.w - .2, .06, .065, 'metal');
            for (let j = 0; j <= Math.ceil(pos.w / 1.45); j++)
                b.b(x - pos.w / 2 + .13 + j * (pos.w - .26) / Math.ceil(pos.w / 1.45), .76, z + dir * .98, .045, .96, .065, 'metal');
            b.b(x, .27, z + dir * .89, pos.w - .26, .08, .15, 'dark');
            for (let i = 0; i < Math.floor(pos.w / 1.65); i++) {
                let xx = x - pos.w / 2 + .74 + i * 1.65;
                b.b(xx, 1.87, z - dir * .05, 1.27, 2.12, .10, 'window');
                b.b(xx, 1.86, z + dir * .02, .04, 2.12, .055, 'dark');
                b.b(xx, 1.87, z + dir * .035, 1.27, .045, .055, 'dark');
            }
            for (let i = 0; i < 4; i++)
                b.b(x - pos.w / 2 + .19 + i * .16, 1.65, z + dir * .08, .095, 2.7, .35, 'oak');
            b.b(x + pos.w / 2 - .13, 1.62, z + dir * .10, .22, 2.72, .42, 'concrete');
            b.b(x, 2.95, z + dir * .38, pos.w - .1, .15, 1.10, 'dark');
        }
        for (const x of [-width / 2, width / 2])
            for (const z of [-depth / 2, depth / 2])
                b.b(x, 1.62, z, .44, 2.95, .44, 'concrete');
        for (const x of [-width / 2, width / 2])
            for (let j = 0; j < 10; j++) {
                let z = -11 + j * 2.45;
                b.b(x, 1.78, z, .10, 1.85, 1.54, 'window');
                b.b(x, 1.78, z + .87, .35, 2.78, .18, 'oak');
            }
        b.flush();
        const hit = new T.Mesh(geo.box, new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
        hit.scale.set(width + .5, FLOOR_H, depth + .7);
        hit.position.y = 1.55;
        hit.userData = { floor: f, owned: true };
        g.add(hit);
        const glow = new T.Mesh(geo.box, new T.MeshBasicMaterial({ color: '#e2c995', transparent: true, opacity: .0, depthWrite: false }));
        glow.scale.copy(hit.scale);
        glow.position.copy(hit.position);
        glow.userData = { owned: true };
        g.add(glow);
        g.userData.glow = glow;
        g.userData.hit = hit;
        floors.push(g);
    }
    const roof = new T.Group();
    roof.position.y = BASE_Y + 8 * FLOOR_H;
    root.add(roof);
    const r = batch(roof, geo, m);
    r.b(0, .15, 0, width + .6, .30, depth + .7, 'concrete');
    for (const x of [-width / 2, width / 2])
        r.b(x, .74, 0, .18, 1.25, depth, 'concrete');
    for (const z of [-depth / 2, depth / 2])
        r.b(0, .74, z, width, 1.25, .18, 'concrete');
    r.b(0, .95, 0, 6, 1.8, 4, 'concrete');
    r.b(0, 2.05, 0, 6.4, .20, 4.4, 'dark');
    r.c(7, 1.1, 3, 2.7, 1.8, 2.7, 'dark');
    r.c(7, 2.04, 3, 2.9, .12, 2.9, 'metal');
    for (const y of [.52, 1.1, 1.7])
        r.c(7, y, 3, 2.75, .045, 2.75, 'metal');
    r.c(7, 2.25, 3, .40, .32, .40, 'dark');
    for (let i = 0; i < 4; i++)
        for (let j = 0; j < 2; j++) {
            const x = -17 + i * 3.1, z = -7 + j * 3.0;
            r.b(x, .56, z, 2.75, .10, 2.0, 'solar', 0, -.25);
            r.b(x, .22, z, .16, .5, .16, 'metal');
            for (let k = 0; k < 5; k++)
                r.b(x - 1.15 + k * .56, .62, z, .025, .03, 1.95, 'metal', 0, -.25);
        }
    for (const x of [12, 16, 20]) {
        table(r, x, 7, 1.3, .8, .73);
        chair(r, x, 6.1, PI);
        chair(r, x, 7.9);
        plant(r, x, 10, 1.1);
    }
    for (const x of [11, 21])
        for (const z of [4, 10])
            r.b(x, 1.52, z, .16, 2.7, .16, 'oak');
    for (let j = 0; j < 9; j++)
        r.b(16, 2.9, 4 + j * .75, 10.3, .14, .16, 'oak');
    r.flush();
    return { group: root, floors, roof, ground };
}
export function makeCutaway(floor, units, geo, m, options) { const g = new T.Group(), a = batch(g, geo, m), flats = []; a.b(0, -.1, 0, 51, .2, 2.5, 'concrete'); a.b(0, .025, 0, 50, .06, 2.45, 'tile'); for (const x of [-2.2, 0, 2.2]) {
    a.b(x, .67, 0, 1.75, 1.3, 1.4, 'metal');
    a.b(x, 1.12, 0, 1.2, .05, 1.0, 'dark');
} const l = label('LIFT LOBBY', '#d8b77d', .60, 'CENTRAL CORRIDOR'); l.position.set(0, 2.2, 0); g.add(l); a.flush(); for (const pos of unitPositions(floor)) {
    const u = units.find(x => x.id === pos.id);
    const model = makeFlat(u, geo, m, { ...options, inside: false, badge: true });
    model.group.position.set(pos.x, 0, pos.z);
    model.group.rotation.y = pos.rot;
    g.add(model.group);
    flats.push(model);
} return { group: g, flats }; }
export function disposeModel(group) { group.traverse(o => { if (o.isInstancedMesh)
    o.dispose(); if (o.userData.ownedGeometry)
    o.geometry.dispose(); if (o.userData.owned && o.material) {
    if (o.isSprite)
        o.material.map?.dispose();
    o.material.dispose();
} }); group.removeFromParent(); }

