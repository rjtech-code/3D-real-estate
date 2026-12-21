import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Plus, Save, RotateCw, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Trash2, Upload, Building2, Layers, Sofa, TreePine, Road, Eye, CheckCircle2, LoaderCircle } from 'lucide-react';
import { createDefaultScene, normalizeScene, GOODS_LIBRARY, ROOM_TYPES, roomSize } from './sceneSchema.js';

const clone = value => JSON.parse(JSON.stringify(value));
const makeId = prefix => `${prefix}-${globalThis.crypto?.randomUUID?.() || Date.now().toString(36)}`;
const colorMaterial = (color, roughness=.78) => new THREE.MeshStandardMaterial({ color, roughness });
const addBox = (parent, x,y,z,w,h,d,color, opacity=1) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), new THREE.MeshStandardMaterial({color,roughness:.82,transparent:opacity<1,opacity}));
  mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
};

function ScenePreview({ scene, selected, onSelect, previewOnly=false }) {
  const host=useRef(null), engine=useRef(null), pick=useRef(onSelect);
  useEffect(()=>{pick.current=onSelect;},[onSelect]);
  useEffect(()=>{
    const el=host.current; if(!el) return;
    const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2)); renderer.setSize(el.clientWidth,el.clientHeight);
    renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping;
    el.appendChild(renderer.domElement);
    const world=new THREE.Scene(); world.background=new THREE.Color('#c6d5d0'); world.fog=new THREE.Fog('#c6d5d0',90,210);
    const camera=new THREE.PerspectiveCamera(42,el.clientWidth/el.clientHeight,.1,500); camera.position.set(34,30,38);
    const controls=new OrbitControls(camera,renderer.domElement); controls.enableDamping=true; controls.target.set(0,3,0); controls.maxPolarAngle=Math.PI*.48; controls.minDistance=12; controls.maxDistance=150;
    world.add(new THREE.HemisphereLight('#f1f4ee','#687a70',2.0));
    const sun=new THREE.DirectionalLight('#fff1d8',3.1); sun.position.set(-35,55,24); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); world.add(sun);
    const ground=addBox(world,0,-.35,0,260,.5,260,'#aab9a7');
    const grid=new THREE.GridHelper(180,90,'#82988c','#a6b5ac'); grid.position.y=-.08; world.add(grid);
    const raycaster=new THREE.Raycaster(), pointer=new THREE.Vector2(), clickable=[];
    const onPointer=e=>{if(previewOnly)return;const rect=renderer.domElement.getBoundingClientRect();pointer.x=((e.clientX-rect.left)/rect.width)*2-1;pointer.y=-((e.clientY-rect.top)/rect.height)*2+1;raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(clickable,true)[0];if(hit){let o=hit.object;while(o&&!o.userData.pick)o=o.parent;if(o?.userData.pick)pick.current(o.userData.pick);}};
    renderer.domElement.addEventListener('pointerdown',onPointer);
    engine.current={renderer,world,camera,controls,clickable,ground,grid};
    let frame; const animate=()=>{frame=requestAnimationFrame(animate);controls.update();renderer.render(world,camera);};animate();
    const resize=new ResizeObserver(()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();});resize.observe(el);
    return()=>{cancelAnimationFrame(frame);resize.disconnect();renderer.domElement.removeEventListener('pointerdown',onPointer);controls.dispose();world.traverse(o=>{o.geometry?.dispose?.();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose?.();});renderer.dispose();el.removeChild(renderer.domElement);engine.current=null;};
  },[]);
  useEffect(()=>{
    const e=engine.current;if(!e)return;
    const {world,clickable}=e;
    for(const child of [...world.children]) if(child.userData.generated){world.remove(child);child.traverse(o=>{o.geometry?.dispose?.();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose?.();});}
    clickable.length=0;
    const b=scene.building, env=scene.environment, maxFloors=Math.max(1,Math.min(40,Number(b.floors)||1)), floorH=Math.max(2.4,Math.min(5,Number(b.floorHeight)||3.2));
    const root=new THREE.Group();root.userData.generated=true;root.rotation.y=(Number(b.rotation)||0)*Math.PI/180;world.add(root);
    addBox(root,0,-.05,0,b.width,.3,b.depth,'#777f7a');
    for(let f=0;f<maxFloors;f++){
      const y=f*floorH+.2;
      addBox(root,0,y,0,b.width,.18,b.depth,'#aab2ac');
      addBox(root,0,y+floorH*.52,-b.depth/2,b.width,floorH*.92,.18,b.exteriorColor||'#d9d3c7');
      addBox(root,-b.width/2,y+floorH*.52,0,.18,floorH*.92,b.depth,b.exteriorColor||'#d9d3c7');
      addBox(root,b.width/2,y+floorH*.52,0,.18,floorH*.92,b.depth,b.exteriorColor||'#d9d3c7');
      addBox(root,0,y+floorH*.52,b.depth/2,b.width,floorH*.92,.18,b.exteriorColor||'#d9d3c7');
      const floorData=scene.floors.find(x=>Number(x.number)===f+1);
      for(const unit of floorData?.units||[]){
        const ug=new THREE.Group();ug.position.set(unit.x||0,y+.25,unit.z||0);ug.rotation.y=(unit.rotation||0)*Math.PI/180;ug.userData.pick={type:'unit',floor:f+1,id:unit.id};root.add(ug);clickable.push(ug);
        const uw=Math.min(18,Math.max(5,(unit.width||b.width/2.3))),ud=Math.min(16,Math.max(5,(unit.depth||b.depth/2.2)));
        addBox(ug,0,.04,0,uw,.08,ud,'#8e9e92');
        for(const room of unit.rooms||[]){
          const rg=new THREE.Group();rg.position.set(room.x||0,.12,room.z||0);rg.rotation.y=(room.rotation||0)*Math.PI/180;rg.userData.pick={type:'room',floor:f+1,unitId:unit.id,id:room.id};ug.add(rg);clickable.push(rg);
          addBox(rg,0,.03,0,room.width||3,.06,room.depth||3,'#c9c1b4');
          const wall='#d8d5ca',h=2.55,w=room.width||3,d=room.depth||3;
          addBox(rg,0,h/2,-d/2,w,h,.10,wall);addBox(rg,0,h/2,d/2,w,h,.10,wall);addBox(rg,-w/2,h/2,0,.10,h,d,wall);addBox(rg,w/2,h/2,0,.10,h,d,wall);
          for(const good of room.goods||[]){
            const catalog=scene.goodsCatalog.find(x=>x.id===good.catalogId)||good;
            const gw=Math.max(.2,Number(catalog.width)||.8),gd=Math.max(.2,Number(catalog.depth)||.8),mat=good.color||catalog.color||'#987b60';
            const gg=new THREE.Group();gg.position.set(good.x||0,.13,good.z||0);gg.rotation.y=(good.rotation||0)*Math.PI/180;gg.userData.pick={type:'good',floor:f+1,unitId:unit.id,roomId:room.id,id:good.id};rg.add(gg);clickable.push(gg);
            if(catalog.modelUrl){new GLTFLoader().load(catalog.modelUrl,gltf=>{gg.add(gltf.scene);gltf.scene.scale.setScalar(Math.min(3,Math.max(.2,gw/2)));},undefined,()=>addBox(gg,0,.4,0,gw,.8,gd,mat));}
            else addBox(gg,0,.42,0,gw,.84,gd,mat);
            addBox(gg,0,.88,0,.16,.08,.16,'#d7bd91');
          }
        }
      }
    }
    if(env.road){addBox(world,0,-.1,b.depth/2+9,env.radius*1.4,.12,8,'#555b5b');for(let i=-env.radius*.6;i<env.radius*.6;i+=8)addBox(world,i,-.025,b.depth/2+9,.3,.025,2.2,'#eee3b8');}
    if(env.pathways)addBox(world,0,-.05,b.depth/2+3,b.width+10,.08,2.2,'#c5c1b5');
    const treeCount=Math.min(100,Math.max(0,Number(env.trees)||0));for(let i=0;i<treeCount;i++){const angle=i*2.399,rad=Math.max(b.width,b.depth)*.75+(i%4)*2,x=Math.cos(angle)*rad,z=Math.sin(angle)*rad;const trunk=addBox(world,x,1,z,.32,2,.32,'#72533c');addBox(world,x,2.6,z,1.7,1.8,1.7,i%2?'#52785b':'#668565');}
    const lightCount=Math.min(80,Math.max(0,Number(env.streetLights)||0));for(let i=0;i<lightCount;i++){const side=i%4,offset=(Math.floor(i/4)-Math.floor(lightCount/8))*5,x=side===0?-b.width/2-6:side===1?b.width/2+6:offset,z=side===2?-b.depth/2-6:side===3?b.depth/2+6:offset;addBox(world,x,2.5,z,.12,5,.12,'#343c3a');addBox(world,x,5,z,.65,.12,.65,'#e6d3a1');}
    e.root=root;
  },[scene,selected]);
  return <div ref={host} className="scene-studio-canvas"/>;
}

export default function SceneStudio({ property, onClose, notify }) {
  const [scene,setScene]=useState(()=>normalizeScene(property.scene_config));
  const [floorNo,setFloorNo]=useState(1),[unitId,setUnitId]=useState('A-101'),[roomId,setRoomId]=useState('room-living-101'),[goodId,setGoodId]=useState(null);
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[savedAt,setSavedAt]=useState('');
  const [newGood,setNewGood]=useState(''),[uploading,setUploading]=useState(false);
  const [mode,setMode]=useState('building');
  const floor=scene.floors.find(f=>f.number===floorNo)||scene.floors[0];
  const unit=floor?.units.find(u=>u.id===unitId)||floor?.units[0];
  const room=unit?.rooms.find(r=>r.id===roomId)||unit?.rooms[0];
  const good=room?.goods.find(g=>g.id===goodId);
  const update=(recipe)=>setScene(old=>{const next=clone(old);recipe(next);return next;});
  const floors=scene.floors;
  const updateUnit=(fn)=>update(s=>{const f=s.floors.find(x=>x.number===floorNo);const u=f?.units.find(x=>x.id===unit?.id);if(u)fn(u);});
  const updateRoom=(fn)=>update(s=>{const f=s.floors.find(x=>x.number===floorNo);const u=f?.units.find(x=>x.id===unit?.id);const r=u?.rooms.find(x=>x.id===room?.id);if(r)fn(r);});
  const updateGood=(fn)=>updateRoom(r=>{const g=r.goods.find(x=>x.id===good?.id);if(g)fn(g);});
  function addFloor(){if(scene.building.floors>=40)return;const number=scene.building.floors+1;update(s=>{s.building.floors=number;s.floors.push({number,name:`Floor ${number}`,units:[]});});setFloorNo(number);}
  function addUnit(){const id=`F${floorNo}-${String((floor?.units.length||0)+1).padStart(2,'0')}`;update(s=>{const f=s.floors.find(x=>x.number===floorNo);f.units.push({id,name:`Flat ${id}`,bhk:2,x:0,z:0,rotation:0,width:10,depth:8,rooms:[]});});setUnitId(id);setMode('unit');}
  function addRoom(){if(!unit)return;const name=ROOM_TYPES[(unit.rooms.length)%ROOM_TYPES.length],size=roomSize(name),id=makeId('room');updateUnit(u=>u.rooms.push({id,name,x:0,z:0,width:size.width,depth:size.depth,rotation:0,goods:[]}));setRoomId(id);setMode('room');}
  function addGood(catalogId){if(!room)return;const item=scene.goodsCatalog.find(x=>x.id===catalogId);if(!item)return;const id=makeId('good');updateRoom(r=>r.goods.push({id,catalogId:item.id,name:item.name,x:0,z:0,rotation:0,color:item.color}));setGoodId(id);setMode('good');}
  function move(dx,dz){if(mode==='unit'&&unit)updateUnit(u=>{u.x=(u.x||0)+dx;u.z=(u.z||0)+dz;});else if(mode==='room'&&room)updateRoom(r=>{r.x=(r.x||0)+dx;r.z=(r.z||0)+dz;});else if(mode==='good'&&good)updateGood(g=>{g.x=(g.x||0)+dx;g.z=(g.z||0)+dz;});else update(s=>{s.building.rotation=(s.building.rotation||0)+(dx||dz)*15;});}
  function rotate(){if(mode==='unit'&&unit)updateUnit(u=>u.rotation=(u.rotation||0)+15);else if(mode==='room'&&room)updateRoom(r=>r.rotation=(r.rotation||0)+15);else if(mode==='good'&&good)updateGood(g=>g.rotation=(g.rotation||0)+15);else update(s=>s.building.rotation=(s.building.rotation||0)+15);}
  function removeSelected(){if(mode==='good'&&good)updateRoom(r=>r.goods=r.goods.filter(x=>x.id!==good.id));else if(mode==='room'&&room)updateUnit(u=>u.rooms=u.rooms.filter(x=>x.id!==room.id));else if(mode==='unit'&&unit)update(s=>{const f=s.floors.find(x=>x.number===floorNo);f.units=f.units.filter(x=>x.id!==unit.id);});}
  function addCatalogItem(){const name=newGood.trim();if(!name)return;const id=makeId('custom');update(s=>s.goodsCatalog.push({id,name,category:'Custom',kind:'custom',color:'#a58b70',width:1,depth:1}));setNewGood('');notify('New reusable item added to goods library');}
  async function saveScene(publish=false){setBusy(true);setError('');try{const next=clone(scene);next.editorStatus='ready';const response=await fetch(`/api/properties/${property.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({scene_config:next,status:publish?'published':'draft'})});const data=await response.json();if(!response.ok)throw new Error(data.error||'Could not save scene');setScene(next);setSavedAt(new Date().toLocaleTimeString());notify(publish?'3D property published':'3D scene saved');}catch(e){setError(e.message);}finally{setBusy(false);}}
  async function uploadModel(file){if(!file)return;if(!file.name.toLowerCase().endsWith('.glb')){setError('Please upload a .glb model.');return;}setUploading(true);setError('');try{const sign=await fetch('/api/admin/assets/sign',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fileName:file.name,contentType:'model/gltf-binary'})});const signed=await sign.json();if(!sign.ok)throw new Error(signed.error||'Could not prepare secure upload');const upload=await fetch(signed.signedUrl,{method:'PUT',headers:{'Content-Type':'model/gltf-binary','x-upsert':'false'},body:file});if(!upload.ok)throw new Error('Model upload failed');const id=makeId('asset');const asset={id,name:file.name.replace(/\.glb$/i,''),category:'Imported model',kind:'custom',width:1.5,depth:1.5,color:'#a58b70',modelUrl:signed.publicUrl};update(s=>{s.assets.push(asset);s.goodsCatalog.push(asset);});notify('Model added to reusable goods library');}catch(e){setError(e.message);}finally{setUploading(false);}}
  const groupedGoods=useMemo(()=>{const groups={};for(const g of scene.goodsCatalog){(groups[g.category||'Other']||= []).push(g);}return groups;},[scene.goodsCatalog]);
  return <div className="studio-overlay"><div className="studio-header"><div><span className="eyebrow">ADMINISTRATOR · 3D SCENE EDITOR</span><h2>{property.name}</h2><p>{property.category} · {property.city||'Location pending'} · {scene.editorStatus}</p></div><div className="studio-header-actions"><button className="btn" onClick={onClose}>Close editor</button><button className="btn gold" disabled={busy} onClick={()=>saveScene(false)}><Save size={16}/> {busy?'Saving…':'Save draft'}</button><button className="btn gold" disabled={busy} onClick={()=>saveScene(true)}><Eye size={16}/> Publish property</button></div></div>
    <div className="studio-layout"><div className="studio-viewport"><ScenePreview scene={scene} selected={{mode,floorNo,unitId,roomId,goodId}} onSelect={pick=>{setFloorNo(pick.floor);setMode(pick.type);if(pick.unitId)setUnitId(pick.unitId);if(pick.id){if(pick.type==='unit')setUnitId(pick.id);if(pick.type==='room')setRoomId(pick.id);if(pick.type==='good')setGoodId(pick.id);}}}/><div className="studio-hint">Drag to orbit · scroll to zoom · click a flat, room or item to select</div></div>
      <aside className="studio-sidebar"><div className="studio-tabs">{['building','unit','room','good','environment'].map(x=><button className={mode===x?'active':''} onClick={()=>setMode(x)} key={x}>{x}</button>)}</div>
        {mode==='building'&&<div className="studio-controls"><h3><Building2 size={16}/> Building structure</h3><label>Floors <b>{scene.building.floors}</b><input type="range" min="1" max="40" value={scene.building.floors} onChange={e=>update(s=>{s.building.floors=+e.target.value;while(s.floors.length<s.building.floors)s.floors.push({number:s.floors.length+1,name:`Floor ${s.floors.length+1}`,units:[]});s.floors=s.floors.filter(f=>f.number<=s.building.floors);})}/></label><label>Width (metres)<input type="number" min="10" max="100" value={scene.building.width} onChange={e=>update(s=>s.building.width=+e.target.value)}/></label><label>Depth (metres)<input type="number" min="10" max="100" value={scene.building.depth} onChange={e=>update(s=>s.building.depth=+e.target.value)}/></label><label>Floor height (metres)<input type="number" min="2.4" max="5" step=".1" value={scene.building.floorHeight} onChange={e=>update(s=>s.building.floorHeight=+e.target.value)}/></label><label>Exterior finish<input type="color" value={scene.building.exteriorColor} onChange={e=>update(s=>s.building.exteriorColor=e.target.value)}/></label><div className="studio-actions"><button className="btn" onClick={addFloor}><Plus size={15}/> Add floor</button><button className="btn" onClick={rotate}><RotateCw size={15}/> Rotate building</button></div></div>}
        {mode==='unit'&&<div className="studio-controls"><h3><Layers size={16}/> Flats / villas</h3><label>Floor<select value={floorNo} onChange={e=>setFloorNo(+e.target.value)}>{floors.map(f=><option key={f.number} value={f.number}>Floor {f.number}</option>)}</select></label><label>Choose flat<select value={unit?.id||''} onChange={e=>setUnitId(e.target.value)}>{(floor?.units||[]).map(u=><option key={u.id}>{u.id}</option>)}</select></label><button className="btn gold" onClick={addUnit}><Plus size={15}/> Add flat / villa</button>{unit&&<><label>Flat label<input value={unit.name} onChange={e=>updateUnit(u=>u.name=e.target.value)}/></label><label>Configuration<select value={unit.bhk} onChange={e=>updateUnit(u=>u.bhk=+e.target.value)}>{[1,2,3,4,5,6].map(n=><option value={n}>{n} BHK</option>)}</select></label><label>Position X<input type="number" value={unit.x||0} onChange={e=>updateUnit(u=>u.x=+e.target.value)}/></label><label>Position Z<input type="number" value={unit.z||0} onChange={e=>updateUnit(u=>u.z=+e.target.value)}/></label><div className="studio-actions"><button className="btn" onClick={()=>move(-1,0)}><ArrowLeft size={14}/></button><button className="btn" onClick={()=>move(1,0)}><ArrowRight size={14}/></button><button className="btn" onClick={()=>move(0,-1)}><ArrowUp size={14}/></button><button className="btn" onClick={()=>move(0,1)}><ArrowDown size={14}/></button><button className="btn" onClick={rotate}><RotateCw size={14}/></button><button className="btn danger" onClick={removeSelected}><Trash2 size={14}/></button></div></>}</div>}
        {mode==='room'&&<div className="studio-controls"><h3><Layers size={16}/> Room layout</h3><label>Flat<select value={unit?.id||''} onChange={e=>setUnitId(e.target.value)}>{(floor?.units||[]).map(u=><option key={u.id}>{u.id}</option>)}</select></label><button className="btn gold" onClick={addRoom} disabled={!unit}><Plus size={15}/> Add room</button>{unit&&<label>Room<select value={room?.id||''} onChange={e=>setRoomId(e.target.value)}>{unit.rooms.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>}{room&&<><label>Room name<input value={room.name} onChange={e=>updateRoom(r=>r.name=e.target.value)}/></label><label>Width<input type="number" min="1.5" max="20" step=".1" value={room.width} onChange={e=>updateRoom(r=>r.width=+e.target.value)}/></label><label>Depth<input type="number" min="1.5" max="20" step=".1" value={room.depth} onChange={e=>updateRoom(r=>r.depth=+e.target.value)}/></label><label>Position X<input type="number" value={room.x||0} onChange={e=>updateRoom(r=>r.x=+e.target.value)}/></label><label>Position Z<input type="number" value={room.z||0} onChange={e=>updateRoom(r=>r.z=+e.target.value)}/></label><div className="studio-actions"><button className="btn" onClick={()=>move(-.25,0)}><ArrowLeft size={14}/></button><button className="btn" onClick={()=>move(.25,0)}><ArrowRight size={14}/></button><button className="btn" onClick={()=>move(0,-.25)}><ArrowUp size={14}/></button><button className="btn" onClick={()=>move(0,.25)}><ArrowDown size={14}/></button><button className="btn" onClick={rotate}><RotateCw size={14}/></button><button className="btn danger" onClick={removeSelected}><Trash2 size={14}/></button></div></>}</div>}
        {mode==='good'&&<div className="studio-controls"><h3><Sofa size={16}/> Furniture & goods</h3><label>Flat<select value={unit?.id||''} onChange={e=>setUnitId(e.target.value)}>{(floor?.units||[]).map(u=><option key={u.id}>{u.id}</option>)}</select></label>{unit&&<label>Room<select value={room?.id||''} onChange={e=>setRoomId(e.target.value)}>{unit.rooms.map(r=><option key={r.id}>{r.id}</option>)}</select></label>}<label>Reusable goods<select id="goods-catalog" defaultValue="" onChange={e=>{if(e.target.value)addGood(e.target.value);e.target.value='';}}><option value="">Choose item to place…</option>{Object.entries(groupedGoods).map(([group,items])=><optgroup label={group} key={group}>{items.map(g=><option value={g.id} key={g.id}>{g.name}</option>)}</optgroup>)}</select></label>{good&&<><label>Selected item<input value={good.name} onChange={e=>updateGood(g=>g.name=e.target.value)}/></label><div className="studio-actions"><button className="btn" onClick={()=>move(-.2,0)}><ArrowLeft size={14}/></button><button className="btn" onClick={()=>move(.2,0)}><ArrowRight size={14}/></button><button className="btn" onClick={()=>move(0,-.2)}><ArrowUp size={14}/></button><button className="btn" onClick={()=>move(0,.2)}><ArrowDown size={14}/></button><button className="btn" onClick={rotate}><RotateCw size={14}/></button><button className="btn danger" onClick={removeSelected}><Trash2 size={14}/></button></div></>}<label>Add custom goods name<input value={newGood} onChange={e=>setNewGood(e.target.value)} placeholder="e.g. Marble temple"/></label><button className="btn" onClick={addCatalogItem}><Plus size={15}/> Add to reusable library</button><label className="upload-drop"><Upload size={16}/> Import 3D good (.glb)<input type="file" accept=".glb,model/gltf-binary" disabled={uploading} onChange={e=>uploadModel(e.target.files?.[0])}/>{uploading&&'Uploading…'}</label><p className="tiny muted">Imported goods stay in this property library and can be placed in any room or flat in this project.</p></div>}
        {mode==='environment'&&<div className="studio-controls"><h3><TreePine size={16}/> Surrounding area</h3><label>Environment radius (m)<input type="number" min="30" max="500" value={scene.environment.radius} onChange={e=>update(s=>s.environment.radius=+e.target.value)}/></label><label>Ground finish<select value={scene.environment.ground} onChange={e=>update(s=>s.environment.ground=e.target.value)}><option value="grass">Grass</option><option value="sand">Sand</option><option value="stone">Stone</option></select></label><label>Number of trees<input type="number" min="0" max="100" value={scene.environment.trees} onChange={e=>update(s=>s.environment.trees=+e.target.value)}/></label><label>Street lights<input type="number" min="0" max="80" value={scene.environment.streetLights} onChange={e=>update(s=>s.environment.streetLights=+e.target.value)}/></label><label className="checkline"><input type="checkbox" checked={scene.environment.road} onChange={e=>update(s=>s.environment.road=e.target.checked)}/> Add road and lane markings</label><label className="checkline"><input type="checkbox" checked={scene.environment.pathways} onChange={e=>update(s=>s.environment.pathways=e.target.checked)}/> Add footpaths</label><label className="checkline"><input type="checkbox" checked={scene.environment.water} onChange={e=>update(s=>s.environment.water=e.target.checked)}/> Add water feature</label><p className="tiny muted">Roads, grass, trees, paths and lights are generated around the building and saved with the scene.</p></div>}
        {error&&<p className="error">{error}</p>}{savedAt&&<p className="tiny muted"><CheckCircle2 size={13}/> Saved at {savedAt}</p>}
      </aside>
    </div>
  </div>;
}
