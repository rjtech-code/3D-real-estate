export const GOODS_LIBRARY = [
  { id:'sofa-3-seat', name:'3-seat sofa', category:'Living room', kind:'sofa', color:'#8c7664', width:2.4, depth:.95 },
  { id:'sofa-l-shape', name:'L-shaped sofa', category:'Living room', kind:'sofa-l', color:'#9a8774', width:3, depth:2.1 },
  { id:'coffee-table', name:'Coffee table', category:'Living room', kind:'table', color:'#79583d', width:1.2, depth:.7 },
  { id:'tv-console', name:'TV console', category:'Living room', kind:'console', color:'#604a3c', width:1.8, depth:.42 },
  { id:'dining-4', name:'4-seat dining table', category:'Dining', kind:'dining', color:'#8b6448', width:1.4, depth:.9 },
  { id:'bed-queen', name:'Queen bed', category:'Bedroom', kind:'bed', color:'#d4c2aa', width:1.8, depth:2.1 },
  { id:'bed-king', name:'King bed', category:'Bedroom', kind:'bed', color:'#c8b59e', width:2, depth:2.2 },
  { id:'wardrobe', name:'Wardrobe', category:'Bedroom', kind:'wardrobe', color:'#76563f', width:1.8, depth:.65 },
  { id:'bedside', name:'Bedside table', category:'Bedroom', kind:'table', color:'#8b6549', width:.48, depth:.45 },
  { id:'desk', name:'Work desk', category:'Bedroom', kind:'desk', color:'#8b6549', width:1.2, depth:.6 },
  { id:'kitchen-counter', name:'Kitchen counter', category:'Kitchen', kind:'counter', color:'#b8b7ad', width:2.2, depth:.65 },
  { id:'fridge', name:'Refrigerator', category:'Kitchen', kind:'fridge', color:'#c9d0d1', width:.72, depth:.72 },
  { id:'stove', name:'Cooktop', category:'Kitchen', kind:'counter', color:'#393d3d', width:.75, depth:.58 },
  { id:'toilet', name:'Toilet', category:'Bathroom', kind:'toilet', color:'#e8e9e4', width:.42, depth:.68 },
  { id:'vanity', name:'Wash basin vanity', category:'Bathroom', kind:'vanity', color:'#d8d9d2', width:.9, depth:.5 },
  { id:'shower', name:'Shower enclosure', category:'Bathroom', kind:'shower', color:'#a9c6ca', width:.95, depth:.95 },
  { id:'plant', name:'Indoor plant', category:'Decor', kind:'plant', color:'#487b58', width:.5, depth:.5 },
  { id:'floor-lamp', name:'Floor lamp', category:'Decor', kind:'lamp', color:'#d4b77d', width:.35, depth:.35 },
  { id:'rug', name:'Area rug', category:'Decor', kind:'rug', color:'#8d7467', width:1.8, depth:1.3 },
  { id:'ceiling-light', name:'Ceiling light', category:'Lighting', kind:'lamp', color:'#e7d6a5', width:.35, depth:.35 },
];
const roomTemplates = {
  'Living room': { width:5.2, depth:4.2 },
  'Bedroom': { width:3.8, depth:3.7 },
  'Master bedroom': { width:4.2, depth:4.0 },
  'Kitchen': { width:3.0, depth:3.1 },
  'Bathroom': { width:2.1, depth:2.4 },
  'Dining room': { width:3.2, depth:3.0 },
  'Balcony': { width:3.2, depth:1.5 },
  'Study': { width:2.8, depth:2.8 },
  'Store room': { width:1.8, depth:2.0 },
};
export function createDefaultScene() {
  return {
    version: 1,
    editorStatus: 'draft',
    building: { floors: 4, width: 28, depth: 22, floorHeight: 3.2, rotation: 0, style: 'Contemporary', exteriorColor: '#d9d3c7' },
    environment: { radius: 100, ground: 'grass', road: true, roadCount: 2, roadWidth: 8, trees: 18, streetLights: 12, pathways: true, water: false, boundaryWall: true, garden: true, parkingSpaces: 8 },
    floors: [{ number: 1, name: 'Ground floor', units: [{ id: 'A-101', name: 'Flat A-101', bhk: 2, x: -6, z: 0, rotation: 0, rooms: [
      { id: 'room-living-101', name: 'Living room', x: -1.8, z: -1.2, width: 5.2, depth: 4.2, rotation: 0, goods: [{ id:'good-sofa-101', catalogId:'sofa-3-seat', name:'3-seat sofa', x:-.2, z:.55, rotation:0, color:'#8c7664' },{ id:'good-table-101', catalogId:'coffee-table', name:'Coffee table', x:-.1, z:-.5, rotation:0, color:'#79583d' }] },
      { id: 'room-bedroom-101', name: 'Master bedroom', x: 3.1, z: -1.2, width: 4.2, depth: 4, rotation: 0, goods: [{ id:'good-bed-101', catalogId:'bed-queen', name:'Queen bed', x:0, z:0, rotation:0, color:'#d4c2aa' }] },
      { id: 'room-kitchen-101', name: 'Kitchen', x: -1.8, z: 3.4, width: 3, depth: 3.1, rotation: 0, goods: [{ id:'good-counter-101', catalogId:'kitchen-counter', name:'Kitchen counter', x:0, z:-.8, rotation:0, color:'#b8b7ad' }] },
      { id: 'room-bath-101', name: 'Bathroom', x: 3.1, z: 3.4, width: 2.1, depth: 2.4, rotation: 0, goods: [{ id:'good-toilet-101', catalogId:'toilet', name:'Toilet', x:0, z:0, rotation:0, color:'#e8e9e4' }] },
    ] }] }],
    goodsCatalog: structuredClone(GOODS_LIBRARY),
    assets: [],
  };
}
export function normalizeScene(value, category = '') {
  const base = createDefaultScene();
  if (!value || typeof value !== 'object') value = {};
  const isVilla = /villa/i.test(category);
  const building = { ...base.building, ...(value.building || {}) };
  if (!value.building && isVilla) { building.floors = 1; building.width = 20; building.depth = 18; building.style = 'Modern villa'; }
  const floorCount = Math.max(1, Math.min(40, Number(building.floors) || 1));
  const floors = Array.isArray(value.floors) ? value.floors.map(f => ({ ...f, units: Array.isArray(f.units) ? f.units : [] })) : JSON.parse(JSON.stringify(base.floors));
  for (let number = 1; number <= floorCount; number++) if (!floors.some(f => Number(f.number) === number)) floors.push({ number, name: number === 1 ? 'Ground floor' : `Floor ${number}`, units: [] });
  return {
    ...base, ...value,
    building,
    environment: { ...base.environment, ...(value.environment || {}) },
    floors: floors.filter(f => Number(f.number) <= floorCount).sort((a,b)=>a.number-b.number),
    goodsCatalog: Array.isArray(value.goodsCatalog) ? value.goodsCatalog : base.goodsCatalog,
    assets: Array.isArray(value.assets) ? value.assets : [],
  };
}
export function roomSize(name) { return roomTemplates[name] || { width:3, depth:3 }; }
export const ROOM_TYPES = Object.keys(roomTemplates);
