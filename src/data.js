export const STATUS = ['Available', 'Reserved', 'Sold'];
export const COLORS = { Available: '#38c99a', Reserved: '#e7ad55', Sold: '#e27b8b' };
export const TYPES = { 1: { carpet: 650, superArea: 845, w: 6.8, d: 11.2, base: 4600000 }, 2: { carpet: 1050, superArea: 1365, w: 9.6, d: 11.2, base: 7350000 }, 3: { carpet: 1480, superArea: 1924, w: 13.2, d: 11.2, base: 10200000 } };
const facing = ['North', 'East', 'Park-Facing', 'West', 'North', 'Park-Facing', 'East', 'West', 'Park-Facing'];
const pattern = [1, 2, 3, 1, 2, 3, 1, 2, 3];
export const SEED_UNITS = Array.from({ length: 8 }, (_, f) => pattern.map((bhk, i) => { const floor = f + 1; const t = TYPES[bhk]; const status = (f * 9 + i) % 11 === 0 ? 'Sold' : (f * 9 + i) % 7 === 0 ? 'Reserved' : 'Available'; return { id: `${floor}0${i + 1}`, floor, bhk, carpet: t.carpet, superArea: t.superArea, facing: facing[i], base: t.base + ((i % 3) * 85000), status }; })).flat();
export const INR = n => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
export const lakh = n => `${(n / 100000).toFixed(2)} L`;
export const crore = n => (n / 10000000).toFixed(2);
export function price(u) { const base = Number(u.base) || 0; const rise = (u.floor - 1) * 55000; const parking = 350000; const taxable = base + rise + parking; const gst = Math.round(taxable * .05); const stamp = Math.round(taxable * .06); return { base, rise, parking, gst, stamp, total: taxable + gst + stamp }; }
export function emi(total, down, rate, years) { const principal = Math.max(0, total * (1 - down / 100)); const n = years * 12; const r = rate / 1200; const monthly = r === 0 ? principal / n : principal * r / (1 - Math.pow(1 + r, -n)); return { principal, monthly, interest: Math.max(0, monthly * n - principal), payable: monthly * n, down: total - principal }; }
export const EMPTY_FILTER = { bhk: '', floor: '', facing: '', status: '', budget: 160, minBudget: 0 };
export function matches(u, f) { return (!f.bhk || u.bhk === +f.bhk) && (!f.floor || u.floor === +f.floor) && (!f.facing || u.facing === f.facing) && (!f.status || u.status === f.status) && price(u).total <= f.budget * 100000 && price(u).total >= (f.minBudget || 0) * 100000; }
export function counts(units) { return Object.fromEntries(STATUS.map(s => [s, units.filter(u => u.status === s).length])); }
export const STORAGE = 'vultusgo.demo.v1';
export function seed() { return { units: structuredClone(SEED_UNITS), leads: [{ id: 'VG-DEMO-001', unit: '302', name: 'Aarav Mehta', phone: '9000000000', email: 'aarav@example.test', date: '2026-12-22', kind: 'Site visit', status: 'Visit Scheduled', created: '2026-12-18T10:00:00Z' }, { id: 'VG-DEMO-002', unit: '704', name: 'Nisha Rao', phone: '9000000001', email: 'nisha@example.test', date: '', kind: 'Book hold', status: 'New', created: '2026-12-19T10:00:00Z' }], shortlist: [], admin: false, lighting: 'Day', finish: 'Marble', furnished: true, dimensions: false, filter: { ...EMPTY_FILTER }, view: { stage: 1, floor: 1, unitId: null }, lightsOn: true, fanOn: true }; }
export function load(storage) { try {
    const v = JSON.parse(storage.getItem(STORAGE));
    if (v?.units?.length === 72 && Array.isArray(v.leads) && Array.isArray(v.shortlist))
        return { ...seed(), ...v };
}
catch { } return seed(); }
export function save(storage, state) { try {
    storage.setItem(STORAGE, JSON.stringify(state));
    return true;
}
catch {
    return false;
} }
export function unitPositions(floor) { const units = SEED_UNITS.filter(u => u.floor === floor); const rows = [units.slice(0, 5), units.slice(5)]; return rows.flatMap((row, j) => { const span = row.reduce((s, u) => s + TYPES[u.bhk].w, 0); let cursor = j === 0 ? span / 2 : -span / 2; return row.map(u => { const { w, d } = TYPES[u.bhk]; const x = cursor; cursor += j === 0 ? -w : w; return { ...u, x, z: j === 0 ? -1.25 : 1.25, rot: j === 0 ? Math.PI : 0, w, d }; }); }); }
// Local coordinates in metres. All rooms connect to a central internal passage.
export function plan(bhk) {
    const { w, d } = TYPES[bhk], split = w * .60, rear = 6.05, balcony = d - 1.45;
    const rooms = [{ name: 'Living Room', x: 0, z: 0, w: split, d: 5.0 }, { name: 'Modular Kitchen', x: split, z: 0, w: w - split, d: 3.05 }, { name: 'Bathroom', x: split, z: 3.05, w: w - split, d: 1.95 }, { name: 'Hall', x: 0, z: 5, w, d: rear - 5 }];
    for (let i = 0; i < bhk; i++)
        rooms.push({ name: i === 0 ? 'Master Bedroom' : `Bedroom ${i + 1}`, x: i * w / bhk, z: rear, w: w / bhk, d: balcony - rear });
    rooms.push({ name: 'Balcony', x: 0, z: balcony, w, d: d - balcony });
    const walls = [];
    const doors = [];
    function line(x1, z1, x2, z2, open = [], exterior = false) { let len = Math.hypot(x2 - x1, z2 - z1), last = 0; const pt = t => [x1 + (x2 - x1) * t / len, z1 + (z2 - z1) * t / len]; for (const [a, b, kind] of open) {
        if (a > last)
            walls.push({ a: pt(last), b: pt(a), exterior });
        doors.push({ a: pt(a), b: pt(b), kind });
        last = b;
    } if (last < len)
        walls.push({ a: pt(last), b: pt(len), exterior }); }
    line(0, 0, w, 0, [[split - 1.05, split - .10, 'main']], true);
    line(0, 0, 0, balcony, [], true);
    line(w, 0, w, balcony, [], true);
    line(split, 0, split, 5, [[1.1, 2.0, 'door']]);
    line(split, 3.05, w, 3.05);
    line(split, 5, w, 5, [[.25, 1.15, 'door']]);
    line(split * .52 - .85, 5, split * .52 + .85, 5);
    const gaps = [];
    const bg = [];
    for (let i = 0; i < bhk; i++) {
        const start = i * w / bhk;
        gaps.push([start + .35, start + 1.25, 'door']);
        bg.push([start + .45, start + Math.min(w / bhk - .3, 2.2), 'glass']);
        if (i)
            line(start, rear, start, balcony);
    }
    line(0, rear, w, rear, gaps);
    line(0, balcony, w, balcony, bg, true);
    return { w, d, rooms, walls, doors };
}
export function distanceSegment(x, z, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); }
export function canMove(x, z, p, closed = []) { return x > .19 && x < p.w - .19 && z > .19 && z < p.d - .19 && ![...p.walls, ...closed].some(s => distanceSegment(x, z, s.a, s.b) < .20); }
// Normalised local movement: missing touch inputs are false, diagonal speed is capped.
export function movementDelta(keys, touch, yaw, dt, speed = 2.15) { const active = (key, arrow, flag) => Number(!!(keys.has(key) || keys.has(arrow) || touch?.[flag])); const forward = active('w', 'arrowup', 'forward') - active('s', 'arrowdown', 'back'), side = active('d', 'arrowright', 'right') - active('a', 'arrowleft', 'left'); const len = Math.hypot(forward, side) || 1; return { dx: (-Math.sin(yaw) * forward + Math.cos(yaw) * side) * dt * speed / len, dz: (-Math.cos(yaw) * forward - Math.sin(yaw) * side) * dt * speed / len }; }

