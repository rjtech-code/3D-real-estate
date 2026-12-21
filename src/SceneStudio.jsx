import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Plus, Save, RotateCw, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Trash2, Upload, Building2, Layers, Sofa, TreePine, Eye, CheckCircle2 } from 'lucide-react';
import { normalizeScene, ROOM_TYPES, roomSize } from './sceneSchema.js';

const clone = value => JSON.parse(JSON.stringify(value));
const makeId = prefix => `${prefix}-${globalThis.crypto?.randomUUID?.() || Date.now().toString(36)}`;
function starterRooms(bhk){const names=['Living room','Kitchen','Bathroom','Master bedroom',...Array.from({length:Math.max(0,bhk-1)},(_,i)=>`Bedroom ${i+2}`),'Balcony'];const positions=[[-3,-4],[3,-4],[3,-.3],[-3,3],...[...Array(Math.max(0,bhk-1))].map((_,i)=>[3,3+i*3.5]),[-3,6]];return names.map((name,i)=>{const size=roomSize(name==='Master bedroom'?'Master bedroom':name==='Living room'?'Living room':name==='Kitchen'?'Kitchen':name==='Bathroom'?'Bathroom':name==='Balcony'?'Balcony':'Bedroom');const goods=name==='Living room'?[{catalogId:'sofa-3-seat',name:'3-seat sofa',x:0,z:.6,color:'#8c7664'}]:name==='Master bedroom'?[{catalogId:'bed-queen',name:'Queen bed',x:0,z:0,color:'#d4c2aa'}]:name==='Kitchen'?[{catalogId:'kitchen-counter',name:'Kitchen counter',x:0,z:-.8,color:'#b8b7ad'}]:[];return{id:makeId('room'),name,x:positions[i]?.[0]||0,z:positions[i]?.[1]||0,width:size.width,depth:size.depth,rotation:0,goods:goods.map(g=>({...g,id:makeId('good'),rotation:0}))};});}
const addBox = (parent, x,y,z,w,h,d,color, opacity=1) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), new THREE.MeshStandardMaterial({color,roughness:.82,transparent:opacity<1,opacity,depthWrite:opacity>=1}));
  mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
};

function addCylinder(parent,x,y,z,radius,height,color,segments=16){const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,height,segments),new THREE.MeshStandardMaterial({color,roughness:.7}));mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
function addSphere(parent,x,y,z,sx,sy,sz,color){const mesh=new THREE.Mesh(new THREE.SphereGeometry(.5,16,12),new THREE.MeshStandardMaterial({color,roughness:.75}));mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
function drawFurniture(parent,kind,w,d,color){
  const wood='#79583f',light='#d8c9b5',metal='#b4b8b5',cushion='#d2c4b2';
  if(kind==='sofa'||kind==='sofa-l'){
    addBox(parent,0,.31,0,w,.42,d,color);addBox(parent,0,.78,-d*.42,w,.68,.22,color);
    addBox(parent,-w*.43,.58,0,.20,.55,d,color);addBox(parent,w*.43,.58,0,.20,.55,d,color);
    for(let i=-1;i<=1;i++)addBox(parent,i*w*.23,.57,.02,w*.20,.12,d*.66,cushion);
    if(kind==='sofa-l')addBox(parent,w*.34,.31,-d*.8,w*.34,.42,d*1.15,color);
    return;
  }
  if(kind==='bed'){
    addBox(parent,0,.24,0,w,.4,d,wood);addBox(parent,0,.49,0,w*.94,.22,d*.94,color);
    addBox(parent,0,.85,-d*.44,w,.85,.14,wood);
    addBox(parent,-w*.25,.65,-d*.29,w*.36,.16,d*.22,light);addBox(parent,w*.25,.65,-d*.29,w*.36,.16,d*.22,light);
    addBox(parent,0,.61,d*.22,w*.9,.06,d*.30,cushion);return;
  }
  if(['table','dining','desk','counter'].includes(kind)){
    const topY=kind==='counter'?.98:.78;addBox(parent,0,topY,0,w,.12,d,color||wood);
    if(kind==='counter')addBox(parent,0,topY+.10,0,w*.98,.08,d*.96,'#e6e4dc');
    else for(const x of [-1,1])for(const z of [-1,1])addBox(parent,x*w*.42,topY/2,z*d*.40,.08,topY,.08,wood);
    return;
  }
  if(['console','wardrobe','fridge','vanity'].includes(kind)){
    const height=kind==='wardrobe'?2.1:kind==='fridge'?1.85:kind==='vanity'?.85:.72;
    addBox(parent,0,height/2,0,w,height,d,color||wood);
    if(kind==='vanity')addBox(parent,0,height+.045,0,w*1.04,.09,d*1.04,'#e6e4dc');
    if(kind==='wardrobe'||kind==='fridge'){
      addBox(parent,0,height*.52,d/2+.012,.025,height*.78,.025,metal);
      addBox(parent,-w*.18,height*.52,d/2+.035,.035,.10,.045,metal);addBox(parent,w*.18,height*.52,d/2+.035,.035,.10,.045,metal);
    }
    return;
  }
  if(kind==='toilet'){
    addBox(parent,0,.24,0,w*.62,.46,d*.70,'#f0f0e9');addSphere(parent,0,.45,d*.05,w*.72,.20,d*.85,'#f6f5ee');addBox(parent,0,.70,-d*.32,w*.72,.58,.22,'#e4e7e2');return;
  }
  if(kind==='shower'){
    const glass=new THREE.MeshStandardMaterial({color:'#9ac4c7',transparent:true,opacity:.36,roughness:.1});
    const panel=new THREE.Mesh(new THREE.BoxGeometry(.045,2.05,d),glass);panel.position.set(w*.47,1.05,0);parent.add(panel);
    addBox(parent,0,.05,0,w,.10,d,'#c7d2cf');addBox(parent,w*.46,1.05,0,.06,2.1,.06,metal);return;
  }
  if(kind==='plant'){
    addCylinder(parent,0,.20,0,Math.min(w,d)*.34,.4,'#9e7755');addCylinder(parent,0,.76,0,.055,1.0,wood,10);
    for(let i=0;i<7;i++){const a=i*2.399,rad=Math.min(w,d)*(.22+(i%2)*.08);addSphere(parent,Math.cos(a)*rad,1.04+(i%3)*.17,Math.sin(a)*rad,.34,.42,.30,i%2?'#4c8057':'#6a9a66');}
    return;
  }
  if(kind==='lamp'){
    addCylinder(parent,0,.08,0,Math.min(w,d)*.38,.16,metal);addCylinder(parent,0,.66,0,.035,1.15,metal,12);addSphere(parent,0,1.32,0,.35,.38,.35,'#e8d4a7');return;
  }
  if(kind==='rug'){addBox(parent,0,.035,0,w,.05,d,color||'#9a8070');return;}
  addBox(parent,0,.42,0,w,.84,d,color||wood);
}

export function ScenePreview({ scene, selected, onSelect, previewOnly=false }) {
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
    const envRoot=new THREE.Group();envRoot.userData.generated=true;world.add(envRoot);
    const groundColor=env.ground==='sand'?'#c8b58f':env.ground==='stone'?'#858b87':'#aab9a7';ground.material.color.set(groundColor);ground.scale.set(Math.max(1,Number(env.radius||100)/130),1,Math.max(1,Number(env.radius||100)/130));
    addBox(root,0,-.05,0,b.width,.3,b.depth,'#777f7a');
    for(let f=0;f<maxFloors;f++){
      const y=f*floorH+.2;
      addBox(root,0,y,0,b.width,.18,b.depth,'#aab2ac',.42);
      addBox(root,0,y+floorH*.52,-b.depth/2,b.width,floorH*.92,.18,b.exteriorColor||'#d9d3c7',.34);
      addBox(root,-b.width/2,y+floorH*.52,0,.18,floorH*.92,b.depth,b.exteriorColor||'#d9d3c7',.34);
      addBox(root,b.width/2,y+floorH*.52,0,.18,floorH*.92,b.depth,b.exteriorColor||'#d9d3c7',.34);
      addBox(root,0,y+floorH*.52,b.depth/2,b.width,floorH*.92,.18,b.exteriorColor||'#d9d3c7',.34);
      const floorData=scene.floors.find(x=>Number(x.number)===f+1);
      const windowCount=Math.max(3,Math.floor(b.width/3));for(let wi=0;wi<windowCount;wi++){const wx=-b.width/2+(wi+1)*b.width/(windowCount+1);addBox(root,wx,y+floorH*.57,-b.depth/2-.105,1.05,1.15,.045,'#8aa9a8',.82);addBox(root,wx,y+floorH*.57,b.depth/2+.105,1.05,1.15,.045,'#8aa9a8',.82);}
      for(const unit of floorData?.units||[]){
        const ug=new THREE.Group();ug.position.set(unit.x||0,y+.25,unit.z||0);ug.rotation.y=(unit.rotation||0)*Math.PI/180;ug.userData.pick={type:'unit',floor:f+1,id:unit.id};root.add(ug);clickable.push(ug);
        const uw=Math.min(18,Math.max(5,(unit.width||b.width/2.3))),ud=Math.min(16,Math.max(5,(unit.depth||b.depth/2.2)));
        addBox(ug,0,.04,0,uw,.08,ud,'#8e9e92');
        if(selected?.mode==='unit'&&selected.floorNo===f+1&&selected.unitId===unit.id)root.add(new THREE.BoxHelper(ug,0xe4bd83));
        for(const room of unit.rooms||[]){
          const rg=new THREE.Group();rg.position.set(room.x||0,.12,room.z||0);rg.rotation.y=(room.rotation||0)*Math.PI/180;rg.userData.pick={type:'room',floor:f+1,unitId:unit.id,id:room.id};ug.add(rg);clickable.push(rg);
          addBox(rg,0,.03,0,room.width||3,.06,room.depth||3,'#c9c1b4');
          if(selected?.mode==='room'&&selected.floorNo===f+1&&selected.unitId===unit.id&&selected.roomId===room.id)root.add(new THREE.BoxHelper(rg,0xe4bd83));
          const wall='#d8d5ca',h=2.55,w=room.width||3,d=room.depth||3;
          addBox(rg,0,h/2,-d/2,w,h,.10,wall);addBox(rg,0,h/2,d/2,w,h,.10,wall);addBox(rg,-w/2,h/2,0,.10,h,d,wall);addBox(rg,w/2,h/2,0,.10,h,d,wall);
          for(const good of room.goods||[]){
            const catalog=scene.goodsCatalog.find(x=>x.id===good.catalogId)||good;
            const gw=Math.max(.2,Number(good.width)||Number(catalog.width)||.8),gd=Math.max(.2,Number(good.depth)||Number(catalog.depth)||.8),mat=good.color||catalog.color||'#987b60',kind=catalog.kind||'custom';

            const gg=new THREE.Group();gg.position.set(good.x||0,.13,good.z||0);gg.rotation.y=(good.rotation||0)*Math.PI/180;gg.userData.pick={type:'good',floor:f+1,unitId:unit.id,roomId:room.id,id:good.id};rg.add(gg);clickable.push(gg);
            if(catalog.modelUrl){new GLTFLoader().load(catalog.modelUrl,gltf=>{const model=gltf.scene;const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());const scale=Math.min(gw/Math.max(size.x,.001),gd/Math.max(size.z,.001),2.8);model.scale.setScalar(scale);bounds.setFromObject(model);model.position.y-=bounds.min.y;gg.add(model);},undefined,()=>drawFurniture(gg,kind,gw,gd,mat));}
            else drawFurniture(gg,kind,gw,gd,mat);
            if(selected?.mode==='good'&&selected.floorNo===f+1&&selected.unitId===unit.id&&selected.roomId===room.id&&selected.goodId===good.id)root.add(new THREE.BoxHelper(gg,0xe4bd83));
          }
        }
      }
    }
    if(env.road){const roadCount=Math.max(1,Math.min(8,Number(env.roadCount)||2)),roadWidth=Math.max(5,Math.min(20,Number(env.roadWidth)||8));for(let ri=0;ri<roadCount;ri++){const offset=Math.floor(ri/2)*18,side=Math.floor(ri/2)%2===0?1:-1,horizontal=ri%2===0;const rx=horizontal?0:side*(b.width/2+9+offset),rz=horizontal?side*(b.depth/2+9+offset):0;const rw=horizontal?env.radius*1.4:roadWidth,rd=horizontal?roadWidth:env.radius*1.4;addBox(envRoot,rx,-.1,rz,rw,.12,rd,'#555b5b');const markCount=Math.min(100,Math.floor(env.radius*1.4/8));for(let mi=0;mi<markCount;mi++){const along=-env.radius*.7+mi*8;addBox(envRoot,horizontal?along:rx,-.025,horizontal?rz:along,horizontal?.3:2.2,.025,horizontal?2.2:.3,'#eee3b8');}}}
    if(env.pathways)addBox(envRoot,0,-.05,b.depth/2+3,b.width+10,.08,2.2,'#c5c1b5');
    if(env.water)addBox(envRoot,b.width/2+12,-.03,-b.depth/2-8,14,.08,10,'#75aeb5');
    const treeCount=Math.min(100,Math.max(0,Number(env.trees)||0));for(let i=0;i<treeCount;i++){const angle=i*2.399,rad=Math.max(b.width,b.depth)*.75+(i%4)*2,x=Math.cos(angle)*rad,z=Math.sin(angle)*rad;const trunk=addBox(envRoot,x,1,z,.32,2,.32,'#72533c');addBox(envRoot,x,2.6,z,1.7,1.8,1.7,i%2?'#52785b':'#668565');}
    const lightCount=Math.min(80,Math.max(0,Number(env.streetLights)||0));for(let i=0;i<lightCount;i++){const side=i%4,offset=(Math.floor(i/4)-Math.floor(lightCount/8))*5,x=side===0?-b.width/2-6:side===1?b.width/2+6:offset,z=side===2?-b.depth/2-6:side===3?b.depth/2+6:offset;addBox(envRoot,x,2.5,z,.12,5,.12,'#343c3a');addBox(envRoot,x,5,z,.65,.12,.65,'#e6d3a1');}
    e.root=root;
  },[scene,selected]);
  return <div ref={host} className="scene-studio-canvas"/>;
}

export default function SceneStudio({ property, onClose, onUpdated, notify }) {
  const [scene,setScene]=useState(()=>{const value=normalizeScene(property.scene_config,property.category);if(/villa/i.test(property.category||'')&&property.scene_config?.editorStatus==='pending'&&value.floors[0]?.units[0]){value.floors[0].units[0].bhk=3;value.floors[0].units[0].width=12;value.floors[0].units[0].depth=16;value.floors[0].units[0].rooms=starterRooms(3);}return value;});
  const [details,setDetails]=useState({name:property.name||'',slug:property.slug||'',category:property.category||'Apartment',city:property.city||'',summary:property.summary||'',price_from:property.price_from??'',featured:!!property.featured});
  const [floorNo,setFloorNo]=useState(1),[unitId,setUnitId]=useState('A-101'),[roomId,setRoomId]=useState('room-living-101'),[goodId,setGoodId]=useState(null);
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[savedAt,setSavedAt]=useState('');
  const [newGood,setNewGood]=useState(''),[uploading,setUploading]=useState(false),[mode,setMode]=useState('building');
  const [copyFloor,setCopyFloor]=useState(1),[templates,setTemplates]=useState([]),[templateName,setTemplateName]=useState(''),[templateChoice,setTemplateChoice]=useState('');
  const [roomTemplateName,setRoomTemplateName]=useState(''),[roomTemplateChoice,setRoomTemplateChoice]=useState('');
  const [listingStatus,setListingStatus]=useState(property.status||'draft');

  useEffect(()=>{let live=true;fetch('/api/admin/assets').then(r=>r.ok?r.json():null).then(d=>{if(!live||!d?.assets)return;setScene(old=>{const known=new Set(old.goodsCatalog.map(x=>x.id));const shared=d.assets.filter(a=>!known.has(a.id)).map(a=>({id:a.id,name:a.name,category:a.category,kind:'custom',width:Number(a.width)||1.5,depth:Number(a.depth)||1.5,color:a.color||'#a58b70',modelUrl:a.model_url}));return shared.length?{...old,goodsCatalog:[...old.goodsCatalog,...shared]}:old;});}).catch(()=>{});return()=>{live=false;};},[]);
  useEffect(()=>{let live=true;fetch('/api/admin/templates').then(r=>r.ok?r.json():null).then(d=>{if(live&&d?.templates)setTemplates(d.templates);}).catch(()=>{});return()=>{live=false;};},[]);
  useEffect(()=>{if(scene.floors.length&&!scene.floors.some(f=>f.number===floorNo))setFloorNo(scene.floors[0].number);},[scene.floors,floorNo]);

  const floor=scene.floors.find(f=>f.number===floorNo)||scene.floors[0];
  const unit=floor?.units.find(u=>u.id===unitId)||floor?.units[0];
  const room=unit?.rooms.find(r=>r.id===roomId)||unit?.rooms[0];
  const good=room?.goods.find(g=>g.id===goodId);
  const floors=scene.floors;
  const update=recipe=>setScene(old=>{const next=clone(old);recipe(next);return next;});
  const updateUnit=fn=>update(s=>{const f=s.floors.find(x=>x.number===floorNo);const u=f?.units.find(x=>x.id===unit?.id);if(u)fn(u);});
  const updateRoom=fn=>update(s=>{const f=s.floors.find(x=>x.number===floorNo);const u=f?.units.find(x=>x.id===unit?.id);const r=u?.rooms.find(x=>x.id===room?.id);if(r)fn(r);});
  const updateGood=fn=>updateRoom(r=>{const g=r.goods.find(x=>x.id===good?.id);if(g)fn(g);});
  const flatTemplates=templates.filter(t=>t.template_type==='flat'||t.template_type==='villa');
  const roomTemplates=templates.filter(t=>t.template_type==='room');
  const groupedGoods=useMemo(()=>{const groups={};for(const g of scene.goodsCatalog){(groups[g.category||'Other']||=[]).push(g);}return groups;},[scene.goodsCatalog]);

  function addFloor(){if(scene.building.floors>=40)return;const number=scene.building.floors+1;update(s=>{s.building.floors=number;s.floors.push({number,name:'Floor '+number,units:[]});});setFloorNo(number);}
  function addUnit(){const id='F'+floorNo+'-'+String((floor?.units.length||0)+1).padStart(2,'0'),bhk=details.category==='Villa'?3:2;update(s=>{const f=s.floors.find(x=>x.number===floorNo);f.units.push({id,name:(details.category==='Villa'?'Villa ':'Flat ')+id,bhk,x:0,z:0,rotation:0,width:12,depth:bhk>=4?20:bhk>=3?16:14,rooms:starterRooms(bhk)});});setUnitId(id);setMode('unit');}
  function snapshotRoom(value){return {...clone(value),goods:(value.goods||[]).map(g=>({...g,catalogSnapshot:scene.goodsCatalog.find(x=>x.id===g.catalogId)||null}))};}
  function hydrateRoom(value){return {...clone(value),id:makeId('room'),goods:(value.goods||[]).map(g=>{const snapshot=g.catalogSnapshot;const clean={...g,id:makeId('good')};delete clean.catalogSnapshot;if(snapshot&&!scene.goodsCatalog.some(x=>x.id===snapshot.id))update(s=>s.goodsCatalog.push(snapshot));return clean;})};}
  function addFromTemplate(){const saved=flatTemplates.find(t=>t.id===templateChoice);if(!saved||!floor)return;const layout=clone(saved.template_config||{}),id='F'+floorNo+'-'+String(floor.units.length+1).padStart(2,'0');const next={id,name:saved.name,bhk:Number(layout.bhk)||2,x:0,z:0,rotation:0,width:Number(layout.width)||12,depth:Number(layout.depth)||14,rooms:(layout.rooms||[]).map(hydrateRoom)};update(s=>s.floors.find(x=>x.number===floorNo).units.push(next));setUnitId(id);setMode('unit');notify(saved.name+' added to floor '+floorNo);}
  async function saveUnitTemplate(){if(!unit)return;const name=templateName.trim()||unit.name||unit.bhk+' BHK layout';setBusy(true);setError('');try{const template_config={bhk:unit.bhk,width:unit.width,depth:unit.depth,rooms:(unit.rooms||[]).map(snapshotRoom)};const template_type=details.category==='Villa'?'villa':'flat';const response=await fetch('/api/admin/templates',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,template_type,template_config})});const data=await response.json();if(!response.ok)throw new Error(data.error||'Could not save layout template');setTemplates(current=>[data.template,...current]);setTemplateChoice(data.template.id);setTemplateName('');notify('Layout saved to shared template library');}catch(e){setError(e.message);}finally{setBusy(false);}}
  function addRoom(){if(!unit)return;const name=ROOM_TYPES[unit.rooms.length%ROOM_TYPES.length],size=roomSize(name),id=makeId('room');updateUnit(u=>u.rooms.push({id,name,x:0,z:0,width:size.width,depth:size.depth,rotation:0,goods:[]}));setRoomId(id);setMode('room');}
  function addFromRoomTemplate(){const saved=roomTemplates.find(t=>t.id===roomTemplateChoice);if(!saved||!room)return;const next=hydrateRoom(saved.template_config||{});next.id=room.id;updateRoom(r=>Object.assign(r,next));setRoomId(room.id);notify(saved.name+' applied to room');}
  async function saveRoomTemplate(){if(!room)return;const name=roomTemplateName.trim()||room.name||'Room layout';setBusy(true);setError('');try{const response=await fetch('/api/admin/templates',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,template_type:'room',template_config:snapshotRoom(room)})});const data=await response.json();if(!response.ok)throw new Error(data.error||'Could not save room template');setTemplates(current=>[data.template,...current]);setRoomTemplateChoice(data.template.id);setRoomTemplateName('');notify('Room saved to shared template library');}catch(e){setError(e.message);}finally{setBusy(false);}}
  function duplicateUnit(){if(!unit)return;const id='F'+floorNo+'-'+String((floor?.units.length||0)+1).padStart(2,'0');const copy=clone(unit);copy.id=id;copy.name='Copy of '+unit.name;copy.x=(copy.x||0)+2;copy.rooms=copy.rooms.map(r=>({...r,id:makeId('room'),goods:r.goods.map(g=>({...g,id:makeId('good')}))}));update(s=>s.floors.find(x=>x.number===floorNo).units.push(copy));setUnitId(id);}
  function copyToFloor(){if(!unit||copyFloor===floorNo)return;const target=scene.floors.find(f=>f.number===copyFloor);if(!target)return;const id='F'+copyFloor+'-'+String(target.units.length+1).padStart(2,'0');const copy=clone(unit);copy.id=id;copy.name='Copy of '+unit.name;copy.rooms=copy.rooms.map(r=>({...r,id:makeId('room'),goods:r.goods.map(g=>({...g,id:makeId('good')}))}));update(s=>s.floors.find(x=>x.number===copyFloor).units.push(copy));setFloorNo(copyFloor);setUnitId(id);notify('Flat copied to floor '+copyFloor);}
  function addGood(catalogId){if(!room)return;const item=scene.goodsCatalog.find(x=>x.id===catalogId);if(!item)return;const id=makeId('good');updateRoom(r=>r.goods.push({id,catalogId:item.id,name:item.name,x:0,z:0,rotation:0,width:item.width,depth:item.depth,color:item.color}));setGoodId(id);setMode('good');}
  function duplicateGood(){if(!good||!room)return;const id=makeId('good');updateRoom(r=>r.goods.push({...clone(good),id,x:(good.x||0)+.5,z:(good.z||0)+.5}));setGoodId(id);}
  function move(dx,dz){if(mode==='unit'&&unit)updateUnit(u=>{u.x=(u.x||0)+dx;u.z=(u.z||0)+dz;});else if(mode==='room'&&room)updateRoom(r=>{r.x=(r.x||0)+dx;r.z=(r.z||0)+dz;});else if(mode==='good'&&good)updateGood(g=>{g.x=(g.x||0)+dx;g.z=(g.z||0)+dz;});}
  function rotate(){if(mode==='unit'&&unit)updateUnit(u=>u.rotation=(u.rotation||0)+15);else if(mode==='room'&&room)updateRoom(r=>r.rotation=(r.rotation||0)+15);else if(mode==='good'&&good)updateGood(g=>g.rotation=(g.rotation||0)+15);else update(s=>s.building.rotation=(s.building.rotation||0)+15);}
  function removeSelected(){if(mode==='good'&&good)updateRoom(r=>r.goods=r.goods.filter(x=>x.id!==good.id));else if(mode==='room'&&room)updateUnit(u=>u.rooms=u.rooms.filter(x=>x.id!==room.id));else if(mode==='unit'&&unit)update(s=>{const f=s.floors.find(x=>x.number===floorNo);f.units=f.units.filter(x=>x.id!==unit.id);});}
  function addCatalogItem(){const name=newGood.trim();if(!name)return;const id=makeId('custom');update(s=>s.goodsCatalog.push({id,name,category:'Custom',kind:'custom',color:'#a58b70',width:1,depth:1}));setNewGood('');notify('Custom item added to this property goods library');}
  async function saveScene(publish=false){setBusy(true);setError('');try{const next=clone(scene);next.editorStatus='ready';const response=await fetch('/api/properties/'+property.id,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({...details,price_from:details.price_from===''?null:Number(details.price_from),scene_config:next,status:publish?'published':listingStatus})});const data=await response.json();if(!response.ok)throw new Error(data.error||'Could not save scene');setScene(next);setListingStatus(data.property.status);onUpdated?.(data.property);setSavedAt(new Date().toLocaleTimeString());notify(publish?'3D property published':'3D scene saved');}catch(e){setError(e.message);}finally{setBusy(false);}}
  async function uploadModel(file){if(!file)return;if(!file.name.toLowerCase().endsWith('.glb')){setError('Please upload a .glb model.');return;}if(file.size>50*1024*1024){setError('Model must be 50 MB or smaller.');return;}setUploading(true);setError('');try{const sign=await fetch('/api/admin/assets/sign',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fileName:file.name,contentType:'model/gltf-binary'})});const signed=await sign.json();if(!sign.ok)throw new Error(signed.error||'Could not prepare secure upload');const upload=await fetch(signed.signedUrl,{method:'PUT',headers:{'Content-Type':'model/gltf-binary','x-upsert':'false'},body:file});if(!upload.ok)throw new Error('Model upload failed');const name=file.name.replace(/\.glb$/i,'');const register=await fetch('/api/admin/assets',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,category:'Imported model',model_url:signed.publicUrl,width:1.5,depth:1.5,color:'#a58b70'})});const saved=await register.json();if(!register.ok)throw new Error(saved.error||'Model uploaded but could not be added to the shared library');const a=saved.asset,asset={id:a.id,name:a.name,category:a.category,kind:'custom',width:Number(a.width)||1.5,depth:Number(a.depth)||1.5,color:a.color||'#a58b70',modelUrl:a.model_url};update(s=>{if(!s.goodsCatalog.some(x=>x.id===asset.id))s.goodsCatalog.push(asset);if(!s.assets.some(x=>x.id===asset.id))s.assets.push(asset);});notify('Model added to shared goods library for all properties');}catch(e){setError(e.message);}finally{setUploading(false);}}

  return <div className="studio-overlay">
    <div className="studio-header"><div><span className="eyebrow">ADMINISTRATOR · 3D SCENE EDITOR</span><h2>{details.name}</h2><p>{details.category} · {details.city||'Location pending'} · {listingStatus}</p></div><div className="studio-header-actions"><button className="btn" onClick={onClose}>Close editor</button><button className="btn gold" disabled={busy} onClick={()=>saveScene(false)}><Save size={16}/> Save {listingStatus==='published'?'changes':'draft'}</button><button className="btn gold" disabled={busy} onClick={()=>saveScene(true)}><Eye size={16}/> Publish property</button></div></div>
    <div className="studio-layout">
      <div className="studio-viewport"><ScenePreview scene={scene} selected={{mode,floorNo,unitId,roomId,goodId}} onSelect={pick=>{setFloorNo(pick.floor);setMode(pick.type);if(pick.unitId)setUnitId(pick.unitId);if(pick.type==='unit')setUnitId(pick.id);if(pick.type==='room')setRoomId(pick.id);if(pick.type==='good'){setRoomId(pick.roomId);setGoodId(pick.id);}}}/><div className="studio-hint">Drag to orbit · scroll to zoom · click a flat, room or item to select</div></div>
      <aside className="studio-sidebar">
        <div className="studio-tabs">{['building','unit','room','good','environment'].map(x=><button className={mode===x?'active':''} onClick={()=>setMode(x)} key={x}>{x}</button>)}</div>
        {mode==='building'&&<div className="studio-controls">
          <h3><Building2 size={16}/> Property details</h3>
          <label>Property name<input value={details.name} onChange={e=>setDetails(d=>({...d,name:e.target.value,slug:e.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}))}/></label>
          <label>URL slug<input value={details.slug} onChange={e=>setDetails(d=>({...d,slug:e.target.value.toLowerCase().replace(/[^a-z0-9-]/g,'-')}))}/></label>
          <label>Property type<select value={details.category} onChange={e=>setDetails(d=>({...d,category:e.target.value}))}>{['Apartment','Villa','Residential Tower','Penthouse','Plot'].map(x=><option key={x}>{x}</option>)}</select></label>
          <label>City<input value={details.city} onChange={e=>setDetails(d=>({...d,city:e.target.value}))}/></label>
          <label>Starting price (₹)<input type="number" min="0" value={details.price_from} onChange={e=>setDetails(d=>({...d,price_from:e.target.value}))}/></label>
          <label>Short description<input value={details.summary} maxLength={500} onChange={e=>setDetails(d=>({...d,summary:e.target.value}))}/></label>
          <label className="checkline"><input type="checkbox" checked={details.featured} onChange={e=>setDetails(d=>({...d,featured:e.target.checked}))}/> Feature in public collection</label>
          <h3><Building2 size={16}/> Building structure</h3>
          <label>Floors <b>{scene.building.floors}</b><input type="range" min="1" max="40" value={scene.building.floors} onChange={e=>update(s=>{s.building.floors=+e.target.value;while(s.floors.length<s.building.floors)s.floors.push({number:s.floors.length+1,name:'Floor '+(s.floors.length+1),units:[]});s.floors=s.floors.filter(f=>f.number<=s.building.floors);})}/></label>
          <label>Width (metres)<input type="number" min="10" max="100" value={scene.building.width} onChange={e=>update(s=>s.building.width=+e.target.value)}/></label>
          <label>Depth (metres)<input type="number" min="10" max="100" value={scene.building.depth} onChange={e=>update(s=>s.building.depth=+e.target.value)}/></label>
          <label>Floor height (metres)<input type="number" min="2.4" max="5" step=".1" value={scene.building.floorHeight} onChange={e=>update(s=>s.building.floorHeight=+e.target.value)}/></label>
          <label>Building style<select value={scene.building.style} onChange={e=>update(s=>s.building.style=e.target.value)}><option>Contemporary</option><option>Modern villa</option><option>Classic</option><option>Minimal</option></select></label>
          <label>Exterior finish<input type="color" value={scene.building.exteriorColor} onChange={e=>update(s=>s.building.exteriorColor=e.target.value)}/></label>
          <div className="studio-actions"><button className="btn" onClick={addFloor}><Plus size={15}/> Add floor</button><button className="btn" onClick={rotate}><RotateCw size={15}/> Rotate building</button></div>
        </div>}
        {mode==='unit'&&<div className="studio-controls">
          <h3><Layers size={16}/> Flats / villas</h3>
          <label>Floor<select value={floorNo} onChange={e=>setFloorNo(+e.target.value)}>{floors.map(f=><option key={f.number} value={f.number}>Floor {f.number}</option>)}</select></label>
          <label>Choose flat<select value={unit?.id||''} onChange={e=>setUnitId(e.target.value)}>{(floor?.units||[]).map(u=><option key={u.id} value={u.id}>{u.id}</option>)}</select></label>
          <button className="btn gold" onClick={addUnit}><Plus size={15}/> Add flat / villa</button>
          {unit&&<>
            <label>Flat label<input value={unit.name} onChange={e=>updateUnit(u=>u.name=e.target.value)}/></label>
            <label>Configuration<select value={unit.bhk} onChange={e=>updateUnit(u=>u.bhk=+e.target.value)}>{[1,2,3,4,5,6].map(n=><option key={n} value={n}>{n} BHK</option>)}</select></label>
            <button className="btn" onClick={()=>updateUnit(u=>u.rooms=starterRooms(u.bhk))}>Generate standard room layout</button>
            <label>Flat width (m)<input type="number" min="5" max="25" value={unit.width||12} onChange={e=>updateUnit(u=>u.width=+e.target.value)}/></label>
            <label>Flat depth (m)<input type="number" min="5" max="30" value={unit.depth||14} onChange={e=>updateUnit(u=>u.depth=+e.target.value)}/></label>
            <div className="studio-template-tools"><label>Saved shared layouts<select value={templateChoice} onChange={e=>setTemplateChoice(e.target.value)}><option value="">Choose a saved flat / villa…</option>{flatTemplates.map(t=><option key={t.id} value={t.id}>{t.name} · {t.template_type}</option>)}</select></label><button className="btn" disabled={!templateChoice} onClick={addFromTemplate}><Plus size={14}/> Add from template</button><label>Save current layout as<input value={templateName} onChange={e=>setTemplateName(e.target.value)} placeholder={unit.name||'2 BHK layout'}/></label><button className="btn" disabled={busy} onClick={saveUnitTemplate}><Save size={14}/> Save reusable layout</button></div>
            <div className="studio-actions"><button className="btn" onClick={duplicateUnit}><Plus size={14}/> Duplicate flat</button><select value={copyFloor} onChange={e=>setCopyFloor(+e.target.value)}>{floors.map(f=><option key={f.number} value={f.number}>Copy to floor {f.number}</option>)}</select><button className="btn" onClick={copyToFloor} disabled={copyFloor===floorNo}>Copy</button></div>
            <label>Position X<input type="number" value={unit.x||0} onChange={e=>updateUnit(u=>u.x=+e.target.value)}/></label><label>Position Z<input type="number" value={unit.z||0} onChange={e=>updateUnit(u=>u.z=+e.target.value)}/></label>
            <div className="studio-actions"><button className="btn" onClick={()=>move(-1,0)}><ArrowLeft size={14}/></button><button className="btn" onClick={()=>move(1,0)}><ArrowRight size={14}/></button><button className="btn" onClick={()=>move(0,-1)}><ArrowUp size={14}/></button><button className="btn" onClick={()=>move(0,1)}><ArrowDown size={14}/></button><button className="btn" onClick={rotate}><RotateCw size={14}/></button><button className="btn danger" onClick={removeSelected}><Trash2 size={14}/></button></div>
          </>}
        </div>}
        {mode==='room'&&<div className="studio-controls">
          <h3><Layers size={16}/> Room layout</h3>
          <label>Flat<select value={unit?.id||''} onChange={e=>setUnitId(e.target.value)}>{(floor?.units||[]).map(u=><option key={u.id} value={u.id}>{u.id}</option>)}</select></label>
          <button className="btn gold" onClick={addRoom} disabled={!unit}><Plus size={15}/> Add room</button>
          {unit&&<label>Room<select value={room?.id||''} onChange={e=>setRoomId(e.target.value)}>{unit.rooms.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>}
          {room&&<>
            <label>Room name<input value={room.name} onChange={e=>updateRoom(r=>r.name=e.target.value)}/></label>
            <label>Width<input type="number" min="1.5" max="20" step=".1" value={room.width} onChange={e=>updateRoom(r=>r.width=+e.target.value)}/></label>
            <label>Depth<input type="number" min="1.5" max="20" step=".1" value={room.depth} onChange={e=>updateRoom(r=>r.depth=+e.target.value)}/></label>
            <label>Position X<input type="number" value={room.x||0} onChange={e=>updateRoom(r=>r.x=+e.target.value)}/></label>
            <label>Position Z<input type="number" value={room.z||0} onChange={e=>updateRoom(r=>r.z=+e.target.value)}/></label>
            <div className="studio-template-tools"><label>Reusable room templates<select value={roomTemplateChoice} onChange={e=>setRoomTemplateChoice(e.target.value)}><option value="">Choose a saved room…</option>{roomTemplates.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label><button className="btn" disabled={!roomTemplateChoice} onClick={addFromRoomTemplate}>Apply room template</button><label>Save room as<input value={roomTemplateName} onChange={e=>setRoomTemplateName(e.target.value)} placeholder={room.name}/></label><button className="btn" disabled={busy} onClick={saveRoomTemplate}><Save size={14}/> Save reusable room</button></div>
            <div className="studio-actions"><button className="btn" onClick={()=>move(-.25,0)}><ArrowLeft size={14}/></button><button className="btn" onClick={()=>move(.25,0)}><ArrowRight size={14}/></button><button className="btn" onClick={()=>move(0,-.25)}><ArrowUp size={14}/></button><button className="btn" onClick={()=>move(0,.25)}><ArrowDown size={14}/></button><button className="btn" onClick={rotate}><RotateCw size={14}/></button><button className="btn danger" onClick={removeSelected}><Trash2 size={14}/></button></div>
          </>}
        </div>}
        {mode==='good'&&<div className="studio-controls">
          <h3><Sofa size={16}/> Furniture & goods</h3>
          <label>Flat<select value={unit?.id||''} onChange={e=>setUnitId(e.target.value)}>{(floor?.units||[]).map(u=><option key={u.id} value={u.id}>{u.id}</option>)}</select></label>
          {unit&&<label>Room<select value={room?.id||''} onChange={e=>setRoomId(e.target.value)}>{unit.rooms.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>}
          <label>Reusable goods<select id="goods-catalog" defaultValue="" onChange={e=>{if(e.target.value)addGood(e.target.value);e.target.value='';}}><option value="">Choose item to place…</option>{Object.entries(groupedGoods).map(([group,items])=><optgroup label={group} key={group}>{items.map(g=><option value={g.id} key={g.id}>{g.name}</option>)}</optgroup>)}</select></label>
          {good&&<>
            <label>Selected item<input value={good.name} onChange={e=>updateGood(g=>g.name=e.target.value)}/></label>
            <label>Item colour<input type="color" value={good.color||'#987b60'} onChange={e=>updateGood(g=>g.color=e.target.value)}/></label>
            <label>Item width (m)<input type="number" min=".2" max="8" step=".05" value={good.width||scene.goodsCatalog.find(x=>x.id===good.catalogId)?.width||1} onChange={e=>updateGood(g=>g.width=+e.target.value)}/></label>
            <label>Item depth (m)<input type="number" min=".2" max="8" step=".05" value={good.depth||scene.goodsCatalog.find(x=>x.id===good.catalogId)?.depth||1} onChange={e=>updateGood(g=>g.depth=+e.target.value)}/></label>
            <div className="studio-actions"><button className="btn" onClick={()=>move(-.2,0)}><ArrowLeft size={14}/></button><button className="btn" onClick={()=>move(.2,0)}><ArrowRight size={14}/></button><button className="btn" onClick={()=>move(0,-.2)}><ArrowUp size={14}/></button><button className="btn" onClick={()=>move(0,.2)}><ArrowDown size={14}/></button><button className="btn" onClick={rotate}><RotateCw size={14}/></button><button className="btn" onClick={duplicateGood}><Plus size={14}/> Duplicate item</button><button className="btn danger" onClick={removeSelected}><Trash2 size={14}/></button></div>
          </>}
          <label>Add custom goods name<input value={newGood} onChange={e=>setNewGood(e.target.value)} placeholder="e.g. Marble temple"/></label><button className="btn" onClick={addCatalogItem}><Plus size={15}/> Add to reusable library</button>
          <label className="upload-drop"><Upload size={16}/> Import 3D good (.glb)<input type="file" accept=".glb,model/gltf-binary" disabled={uploading} onChange={e=>uploadModel(e.target.files?.[0])}/>{uploading&&'Uploading…'}</label>
          <p className="tiny muted">Imported GLB goods are shared across properties and can be placed in any room or flat.</p>
        </div>}
        {mode==='environment'&&<div className="studio-controls">
          <h3><TreePine size={16}/> Surrounding area</h3>
          <label>Environment radius (m)<input type="number" min="30" max="500" value={scene.environment.radius} onChange={e=>update(s=>s.environment.radius=+e.target.value)}/></label>
          <label>Ground finish<select value={scene.environment.ground} onChange={e=>update(s=>s.environment.ground=e.target.value)}><option value="grass">Grass</option><option value="sand">Sand</option><option value="stone">Stone</option></select></label>
          <label>Number of trees<input type="number" min="0" max="100" value={scene.environment.trees} onChange={e=>update(s=>s.environment.trees=+e.target.value)}/></label>
          <label>Street lights<input type="number" min="0" max="80" value={scene.environment.streetLights} onChange={e=>update(s=>s.environment.streetLights=+e.target.value)}/></label>
          <label>Road count<input type="number" min="1" max="8" value={scene.environment.roadCount||2} onChange={e=>update(s=>s.environment.roadCount=+e.target.value)}/></label>
          <label>Road width (m)<input type="number" min="5" max="20" value={scene.environment.roadWidth||8} onChange={e=>update(s=>s.environment.roadWidth=+e.target.value)}/></label>
          <label className="checkline"><input type="checkbox" checked={scene.environment.road} onChange={e=>update(s=>s.environment.road=e.target.checked)}/> Add road and lane markings</label>
          <label className="checkline"><input type="checkbox" checked={scene.environment.pathways} onChange={e=>update(s=>s.environment.pathways=e.target.checked)}/> Add footpaths</label>
          <label className="checkline"><input type="checkbox" checked={scene.environment.water} onChange={e=>update(s=>s.environment.water=e.target.checked)}/> Add water feature</label>
          <p className="tiny muted">Roads, grass, trees, paths and lights are generated around the building and saved with the scene.</p>
        </div>}
        {error&&<p className="error">{error}</p>}{savedAt&&<p className="tiny muted"><CheckCircle2 size={13}/> Saved at {savedAt}</p>}
      </aside>
    </div>
  </div>;
}
