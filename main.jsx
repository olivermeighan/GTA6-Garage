
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import './style.css';

const shops = [
  ['Coastal Auto Care','Retro vehicles','Mariana County','All editions'],
  ['Capri Classic','Muscle cars','Mariana County','All editions'],
  ['Two Wheel Fury Motorsport','Sports bikes','Vice-Dale County','All editions'],
  ['Euroform Automotive','Luxury cars','Vice-Dale County','All editions'],
  ['Vice Auto Customs','Tuners and street racing','Vice-Dale County','All editions'],
  ['Lowballers Customs','Lowriders','Vice-Dale County','All editions'],
  ['Rideout Customs','Donks, rims and interiors','Vice-Dale County','Ultimate Edition'],
  ['Vice Vinyl','Wraps and liveries','Vice-Dale County','All editions'],
  ['Stockyard Speedshop','Hot rods','Vice-Dale County','All editions'],
  ['Whisler Motorsport','Racing cars','Kelly County','All editions'],
  ['Dirt Merchants','Dirt bikes','Kelly County','All editions'],
  ['Wasteland Off-Road','Off-road vehicles','Kelly County','All editions'],
  ["One-Eyed Willie's Auto Shop",'Off-road and hand-painted liveries','Leonard County','Ultimate Edition'],
  ['Ledford Motorcycle Workshop','Choppers and classic American bikes','Lummox County','All editions']
].map(([name,specialty,county,edition])=>({name,specialty,county,edition}));

const seedCars = [
  {id:'ganado',name:'Vapid Ganado',make:'Vapid',class:'Muscle',year:'1970',status:'Spotted / guide-listed',shop:'Capri Classic',stock:{speed:62,acceleration:48,braking:42,handling:51,traction:55}},
  {id:'cheetah',name:'Grotti Cheetah',make:'Grotti',class:'Super',year:'1995',status:'Rockstar edition bonus listing',shop:'Euroform Automotive',stock:{speed:91,acceleration:86,braking:72,handling:84,traction:80}},
  {id:'stanier',name:'Vapid Stanier',make:'Vapid',class:'Sedan',year:'1955',status:'Officially shown / named',shop:'Coastal Auto Care',stock:{speed:53,acceleration:42,braking:45,handling:50,traction:56}},
  {id:'schafter',name:'Benefactor Schafter',make:'Benefactor',class:'Sedan',year:'',status:'Officially shown / named',shop:'Euroform Automotive',stock:{speed:70,acceleration:68,braking:60,handling:66,traction:65}},
  {id:'dominator-buggy',name:'Vapid Dominator Buggy',make:'Vapid',class:'Off-road',year:'1967',status:'Rockstar edition bonus listing',shop:'Wasteland Off-Road',stock:{speed:68,acceleration:62,braking:48,handling:58,traction:82}}
];

const groups = {
  Performance:[['Engine','Stock','Stage 1','Stage 2','Stage 3','Stage 4'],['Brakes','Stock','Street','Sport','Race'],['Transmission','Stock','Street','Sport','Race'],['Suspension','Stock','Lowered','Street','Sport','Competition'],['Turbo','Off','On'],['Nitrous','Off','On']],
  Bodywork:[['Front bumper','Stock','Street','Sport','Race'],['Rear bumper','Stock','Street','Sport','Race'],['Side skirts','Stock','Street','Sport'],['Bonnet','Stock','Vented','Carbon','Custom'],['Spoiler','None','Low','Mid','High','GT'],['Exhaust','Stock','Twin','Quad','Side exit']],
  Wheels:[['Wheel style','Stock','Street','Sport','Track','Off-road','Classic'],['Wheel size','Standard','Large','Extra large'],['Tyres','Standard','Sport','Race','Off-road'],['Tyre smoke','White','Blue','Red','Green','Purple']],
  Interior:[['Seats','Stock','Sport','Race','Luxury'],['Steering wheel','Stock','Sport','Race','Classic'],['Trim','Black','Cream','Red','Blue','Custom']],
  Cosmetics:[['Window tint','None','Light','Dark','Limo'],['Plate','White','Black','Blue','Custom'],['Headlights','Stock','Xenon','LED']]
};

const paintOptions = ['#f4f0e8','#101216','#c82936','#e9a52a','#e5d34c','#4d9b73','#2874b9','#7654a5','#d3d8df','#777b83','#9b5534','#f18bba'];
const initialBuild = {paint:'#c82936',secondary:'#101216',finish:'Gloss',wrap:'None',mods:{}};

function calculateStats(car,build) {
  const s={...car.stock};
  Object.entries(build?.mods||{}).forEach(([k,v])=>{
    const idx=['Stock','Stage 1','Stage 2','Stage 3','Stage 4','Street','Sport','Race','Competition','On'].indexOf(v);
    if(idx>0){
      if(k==='Engine')s.speed=Math.min(100,s.speed+idx*2);
      if(['Engine','Transmission','Turbo','Nitrous'].includes(k))s.acceleration=Math.min(100,s.acceleration+idx*2);
      if(k==='Brakes')s.braking=Math.min(100,s.braking+idx*3);
      if(['Suspension','Tyres'].includes(k))s.handling=Math.min(100,s.handling+idx*2);
    }
  });
  return s;
}

function Viewer({car,build,modelUrl,onModelUrl}) {
  const mount=useRef(null);
  const sceneRef=useRef(null);
  const groupRef=useRef(null);
  const materialsRef=useRef([]);
  const rotRef=useRef(0);
  const dragRef=useRef(false);
  const previousX=useRef(0);
  const [rot,setRot]=useState(0);

  // Create the showroom once per selected vehicle/model.
  useEffect(()=>{
    const el=mount.current;
    if(!el)return;

    const scene=new THREE.Scene();
    scene.background=new THREE.Color('#171b22');

    const camera=new THREE.PerspectiveCamera(35,el.clientWidth/el.clientHeight,0.1,1000);
    camera.position.set(5,3.2,7);
    camera.lookAt(0,0,0);

    const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    renderer.setSize(el.clientWidth,el.clientHeight);
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.15;
    el.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff,0x263044,2));

    const key=new THREE.DirectionalLight(0xffffff,3);
    key.position.set(4,8,6);
    scene.add(key);

    const fill=new THREE.DirectionalLight(0x9bbcff,1.2);
    fill.position.set(-5,3,-4);
    scene.add(fill);

    const floor=new THREE.Mesh(
      new THREE.CircleGeometry(8,80),
      new THREE.MeshStandardMaterial({color:0x252a33,roughness:0.9})
    );
    floor.rotation.x=-Math.PI/2;
    floor.position.y=-1.1;
    scene.add(floor);

    const grid=new THREE.GridHelper(16,32,0x3b414d,0x303641);
    grid.position.y=-1.09;
    scene.add(grid);

    const carGroup=new THREE.Group();
    scene.add(carGroup);

    sceneRef.current=scene;
    groupRef.current=carGroup;
    materialsRef.current=[];

    let disposed=false;
    let loadedModel=null;

    function registerMaterials(root) {
      materialsRef.current=[];
      root.traverse(obj=>{
        if(!obj.isMesh)return;
        const mats=Array.isArray(obj.material)?obj.material:[obj.material];
        mats.forEach(mat=>{
          if(!mat)return;
          materialsRef.current.push(mat);
        });
      });
    }

    function centreAndFit(root) {
      const box=new THREE.Box3().setFromObject(root);
      const size=new THREE.Vector3();
      const centre=new THREE.Vector3();
      box.getSize(size);
      box.getCenter(centre);

      // Move the model's geometric centre to the showroom origin.
      root.position.sub(centre);

      const maxDimension=Math.max(size.x,size.y,size.z);
      if(maxDimension>0){
        const scale=4.8/maxDimension;
        root.scale.multiplyScalar(scale);
      }

      // Recalculate bounds after scaling and centre the wheels/body vertically.
      const fitted=new THREE.Box3().setFromObject(root);
      const fittedCentre=new THREE.Vector3();
      fitted.getCenter(fittedCentre);
      root.position.x-=fittedCentre.x;
      root.position.z-=fittedCentre.z;
      root.position.y-=fitted.min.y+1.0;
    }

    if(modelUrl){
      const loader=new GLTFLoader();
      loader.load(
        modelUrl,
        gltf=>{
          if(disposed){
            gltf.scene.traverse(o=>{
              if(o.geometry)o.geometry.dispose();
            });
            return;
          }
          loadedModel=gltf.scene;
          centreAndFit(loadedModel);
          carGroup.add(loadedModel);
          registerMaterials(loadedModel);
        },
        undefined,
        error=>console.error('Unable to load 3D model:',error)
      );
    } else {
      const bodyMat=new THREE.MeshStandardMaterial({
        color:build.paint,
        metalness:0.55,
        roughness:0.22
      });
      const glass=new THREE.MeshStandardMaterial({color:0x17212c,metalness:0.4,roughness:0.15});
      const wheelMat=new THREE.MeshStandardMaterial({color:0x090a0c,roughness:0.85});
      const rimMat=new THREE.MeshStandardMaterial({color:build.secondary,metalness:0.7,roughness:0.25});

      const body=new THREE.Mesh(new THREE.BoxGeometry(4,0.72,1.75),bodyMat);
      body.position.y=0;
      carGroup.add(body);

      const cabin=new THREE.Mesh(new THREE.BoxGeometry(2.05,0.72,1.5),glass);
      cabin.position.set(-0.15,0.65,0);
      carGroup.add(cabin);

      const hood=new THREE.Mesh(new THREE.BoxGeometry(1.1,0.12,1.7),bodyMat);
      hood.position.set(1.35,0.39,0);
      carGroup.add(hood);

      for(const x of [-1.3,1.3]){
        for(const z of [-0.94,0.94]){
          const w=new THREE.Mesh(new THREE.CylinderGeometry(0.42,0.42,0.22,32),wheelMat);
          w.rotation.x=Math.PI/2;
          w.position.set(x,-0.23,z);
          carGroup.add(w);

          const r=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.22,0.235,24),rimMat);
          r.rotation.x=Math.PI/2;
          r.position.copy(w.position);
          carGroup.add(r);
        }
      }

      const bumper=new THREE.Mesh(
        new THREE.BoxGeometry(0.18,0.22,1.82),
        new THREE.MeshStandardMaterial({color:build.secondary,metalness:0.35})
      );
      bumper.position.set(2,-0.12,0);
      carGroup.add(bumper);

      materialsRef.current=[bodyMat,glass,wheelMat,rimMat,bumper.material];
    }

    let frame;
    const loop=()=>{
      if(disposed)return;
      carGroup.rotation.y=rotRef.current;
      renderer.render(scene,camera);
      frame=requestAnimationFrame(loop);
    };
    loop();

    const resize=()=>{
      if(!el.clientWidth||!el.clientHeight)return;
      camera.aspect=el.clientWidth/el.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth,el.clientHeight);
    };

    const obs=new ResizeObserver(resize);
    obs.observe(el);

    return ()=>{
      disposed=true;
      cancelAnimationFrame(frame);
      obs.disconnect();

      scene.traverse(obj=>{
        if(obj.geometry)obj.geometry.dispose();
        if(obj.material){
          const mats=Array.isArray(obj.material)?obj.material:[obj.material];
          mats.forEach(mat=>mat.dispose());
        }
      });

      renderer.dispose();
      if(renderer.domElement.parentNode===el)el.removeChild(renderer.domElement);

      if(loadedModel)loadedModel=null;
      sceneRef.current=null;
      groupRef.current=null;
      materialsRef.current=[];
    };
  },[car.id,modelUrl]);

  // Apply paint and finish without rebuilding the showroom.
  useEffect(()=>{
    materialsRef.current.forEach(mat=>{
      if(!mat.color)return;
      const isDark=mat.color.getHex()===0x17212c||mat.color.getHex()===0x090a0c;
      if(isDark)return;

      mat.color.set(build.paint);
      mat.metalness=build.finish==='Chrome'?0.9:build.finish==='Metallic'?0.8:0.55;
      mat.roughness=build.finish==='Matte'?0.85:build.finish==='Satin'?0.45:0.22;
      mat.needsUpdate=true;
    });
  },[build.paint,build.finish,modelUrl]);

  useEffect(()=>{
    materialsRef.current.forEach(mat=>{
      if(mat.color&&mat.metalness>0.6&&mat.color.getHex()!==0x17212c){
        mat.color.set(build.secondary);
      }
    });
  },[build.secondary,modelUrl]);

  const handleDown=e=>{
    dragRef.current=true;
    previousX.current=e.clientX;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleMove=e=>{
    if(!dragRef.current)return;
    const delta=e.clientX-previousX.current;
    previousX.current=e.clientX;
    rotRef.current=(rotRef.current+delta*0.012)%(Math.PI*2);
    setRot(rotRef.current);
  };

  const handleUp=()=>{dragRef.current=false;};

  return (
    <div className="viewer-wrap"
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerCancel={handleUp}
      onPointerLeave={handleUp}
      style={{touchAction:'pan-y'}}
    >
      <div className="viewer" ref={mount}/>
      <div className="viewer-caption">
        <span>3D PREVIEW · DRAG TO ROTATE</span>
        <label className="upload">
          Load your own 3D model
          <input type="file" accept=".glb,.gltf" onChange={e=>{
            const f=e.target.files?.[0];
            if(f)onModelUrl(URL.createObjectURL(f));
          }}/>
        </label>
      </div>
      <input className="rotation" type="range" min="0" max="6.28" step="0.01"
        value={rot} onChange={e=>{
          const value=+e.target.value;
          rotRef.current=value;
          setRot(value);
        }}/>
    </div>
  );
}

function App(){
  const readStorage=(key,fallback)=>{
    try {
      const value=JSON.parse(localStorage.getItem(key));
      return value ?? fallback;
    } catch {
      return fallback;
    }
  };

  const storedCars=readStorage('garageCars',seedCars);
  const [cars,setCars]=useState(
    Array.isArray(storedCars)&&storedCars.length ? storedCars : seedCars
  );
  const [selected,setSelected]=useState('ganado');
  const [builds,setBuilds]=useState(()=>readStorage('garageBuilds',{}));
  const [tab,setTab]=useState('Performance');
  const [query,setQuery]=useState('');
  const [filter,setFilter]=useState('All');
  const [saved,setSaved]=useState(()=>readStorage('garageSaved',[]));
  const [compareIds,setCompareIds]=useState([]);
  const [modelUrl,setModelUrl]=useState(null);
  const [page,setPage]=useState('garage');

  const car=cars.find(c=>c.id===selected)||cars[0]||seedCars[0];
  const build=builds[selected]||initialBuild;

  useEffect(()=>localStorage.setItem('garageCars',JSON.stringify(cars)),[cars]);
  useEffect(()=>localStorage.setItem('garageBuilds',JSON.stringify(builds)),[builds]);
  useEffect(()=>localStorage.setItem('garageSaved',JSON.stringify(saved)),[saved]);

  const update=patch=>setBuilds(prev=>({...prev,[selected]:{...(prev[selected]||initialBuild),...patch}}));
  const updateMod=(key,val)=>update({mods:{...build.mods,[key]:val}});

  const filtered=useMemo(()=>cars.filter(c=>
    (filter==='All'||c.class===filter)&&
    `${c.name} ${c.make} ${c.class}`.toLowerCase().includes(query.toLowerCase())
  ),[cars,filter,query]);

  const stats=useMemo(()=>calculateStats(car,build),[car,build]);

  const toggleCompare=id=>setCompareIds(prev=>
    prev.includes(id)?prev.filter(x=>x!==id):prev.length<4?[...prev,id]:prev
  );

  const saveBuild=()=>{
    const name=prompt('Name this build:','My '+car.name+' build');
    if(name)setSaved(s=>[...s,{id:Date.now(),name,car:car.name,build}]);
  };

  const exportData=()=>{
    const blob=new Blob([JSON.stringify({cars,builds,saved},null,2)],{type:'application/json'});
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);
    a.download='gta-vi-garage-builds.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const addCar=()=>{
    const name=prompt('Vehicle name?');
    if(!name)return;
    const id=name.toLowerCase().replace(/[^a-z0-9]+/g,'-');
    const next={id,name,make:'Unknown',class:'Unclassified',status:'User added',shop:'Unassigned',stock:{speed:50,acceleration:50,braking:50,handling:50,traction:50}};
    setCars(c=>[...c,next]);
    setSelected(id);
  };

  return (
    <div className="app">
      <header>
        <div className="brand">
          <div className="brand-mark">VI</div>
          <div><b>LEONIDA</b><span>VEHICLE LAB</span></div>
        </div>
        <nav>
          <button className={page==='garage'?'active':''} onClick={()=>setPage('garage')}>GARAGE</button>
          <button className={page==='compare'?'active':''} onClick={()=>setPage('compare')}>COMPARE {compareIds.length>0&&`(${compareIds.length})`}</button>
          <button className={page==='shops'?'active':''} onClick={()=>setPage('shops')}>MOD SHOPS</button>
        </nav>
        <button className="export" onClick={exportData}>Export builds ↗</button>
      </header>

      {page==='shops'?(
        <main className="shops-page">
          <div className="eyebrow">LEONIDA DIRECTORY</div>
          <h1>Modification shops</h1>
          <p className="sub">Community-guide data. Check availability in-game.</p>
          <div className="shop-grid">
            {shops.map(s=>(
              <article className="shop-card" key={s.name}>
                <div className="shop-icon">⌁</div>
                <h3>{s.name}</h3><p>{s.specialty}</p>
                <small>{s.county}</small>
                <span className={s.edition==='Ultimate Edition'?'tag gold':'tag'}>{s.edition}</span>
              </article>
            ))}
          </div>
        </main>
      ):page==='compare'?(
        <main className="compare-page">
          <div className="eyebrow">GARAGE ANALYTICS / BUILD LAB</div>
          <h1>Compare your builds</h1>
          <p className="sub">Select up to four saved builds.</p>
          <div className="compare-picker">
            <div><b>Saved builds</b><small>{compareIds.length}/4 selected</small></div>
            {saved.length===0?<p className="empty-state">You haven't saved any builds yet.</p>:
              saved.map(item=>(
                <label className="compare-choice" key={item.id}>
                  <input type="checkbox" checked={compareIds.includes(item.id)}
                    disabled={!compareIds.includes(item.id)&&compareIds.length>=4}
                    onChange={()=>toggleCompare(item.id)}/>
                  <span><b>{item.name}</b><small>{item.car}</small></span>
                  <i style={{background:item.build.paint}}/>
                </label>
              ))
            }
          </div>
          {compareIds.length>0&&(
            <>
              <div className="compare-grid">
                {compareIds.map(id=>{
                  const item=saved.find(x=>x.id===id);
                  if(!item)return null;
                  const c=cars.find(x=>x.name===item.car)||cars[0];
                  const st=calculateStats(c,item.build);
                  return (
                    <article className="compare-card" key={id}>
                      <div className="compare-visual">
                        <div className="car-shape" style={{'--paint':item.build.paint,'--trim':item.build.secondary}}>
                          <span className="car-roof"/><span className="car-wheel one"/><span className="car-wheel two"/>
                        </div>
                      </div>
                      <div className="compare-card-head">
                        <div><div className="eyebrow">{c.class}</div><h2>{item.name}</h2><p>{item.car}</p></div>
                        <button className="remove-compare" onClick={()=>toggleCompare(id)}>×</button>
                      </div>
                      <div className="build-tags">
                        <span>{item.build.finish}</span><span>{item.build.wrap}</span>
                        <span>{Object.values(item.build.mods||{}).filter(v=>!['Stock','Off','None','Standard'].includes(v)).length} upgrades</span>
                      </div>
                      <div className="compare-stats">
                        {Object.entries(st).map(([k,v])=>(
                          <div className="compare-stat" key={k}>
                            <div><span>{k}</span><b>{Math.round(v)}</b></div>
                            <div className="track"><i style={{width:v+'%'}}/></div>
                          </div>
                        ))}
                      </div>
                      <div className="compare-paint"><span>Paint</span><i style={{background:item.build.paint}}/><span>{item.build.finish} · {item.build.wrap}</span></div>
                    </article>
                  );
                })}
              </div>
              <section className="difference-panel">
                <div className="eyebrow">BUILD BREAKDOWN</div>
                <h2>Modification differences</h2>
                {(()=>{
                  const selectedBuilds=compareIds.map(id=>saved.find(x=>x.id===id)).filter(Boolean);
                  const keys=[...new Set(selectedBuilds.flatMap(x=>Object.keys(x.build.mods||{})))];
                  return keys.length?keys.map(k=>(
                    <div className="difference-row" key={k}>
                      <b>{k}</b>{selectedBuilds.map(x=><span key={x.id}>{x.build.mods?.[k]||'Stock'}</span>)}
                    </div>
                  )):<p className="sub">No part upgrades selected yet.</p>;
                })()}
              </section>
            </>
          )}
        </main>
      ):(
        <main className="layout">
          <aside className="sidebar">
            <div className="eyebrow">YOUR COLLECTION <span>{cars.length} VEHICLES</span></div>
            <div className="search"><span>⌕</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search vehicles..."/></div>
            <select value={filter} onChange={e=>setFilter(e.target.value)}>
              <option>All</option>{[...new Set(cars.map(c=>c.class))].map(c=><option key={c}>{c}</option>)}
            </select>
            <div className="car-list">
              {filtered.map(c=>(
                <button key={c.id} className={'car-row '+(selected===c.id?'chosen':'')}
                  onClick={()=>{setSelected(c.id);setModelUrl(null);}}>
                  <div className="car-thumb">{c.class==='Motorcycle'?'🏍':'🚘'}</div>
                  <div><b>{c.name}</b><small>{c.make} · {c.class}</small></div>
                  <span>›</span>
                </button>
              ))}
            </div>
            <button className="add-car" onClick={addCar}>＋ Add vehicle</button>
            <div className="side-note">Catalogue entries are editable. Add verified cars as you discover them.</div>
          </aside>

          <section className="workspace">
            <div className="topline">
              <div>
                <div className="eyebrow">BUILD CONFIGURATOR / {car.class.toUpperCase()}</div>
                <h1>{car.name}</h1>
                <p className="sub">{car.make} {car.year&&'· '+car.year} <span className="status">{car.status}</span></p>
              </div>
              <button className="save" onClick={saveBuild}>☆ Save build</button>
            </div>

            <div className="showroom">
              <Viewer car={car} build={build} modelUrl={modelUrl} onModelUrl={setModelUrl}/>
              <div className="paint-panel">
                <div className="eyebrow">EXTERIOR FINISH</div>
                <label>Primary colour</label>
                <div className="swatches">
                  {paintOptions.map(c=><button key={c} aria-label={c} className={build.paint===c?'selected':''} style={{background:c}} onClick={()=>update({paint:c})}/>)}
                </div>
                <label>Secondary / wheel colour</label>
                <div className="swatches">
                  {paintOptions.map(c=><button key={c} aria-label={c} className={build.secondary===c?'selected':''} style={{background:c}} onClick={()=>update({secondary:c})}/>)}
                </div>
                <label>Paint finish</label>
                <select value={build.finish} onChange={e=>update({finish:e.target.value})}>
                  {['Gloss','Matte','Satin','Metallic','Chrome','Pearlescent'].map(x=><option key={x}>{x}</option>)}
                </select>
                <label>Wrap / livery</label>
                <select value={build.wrap} onChange={e=>update({wrap:e.target.value})}>
                  {['None','Racing stripes','Sponsor livery','Retro graphics','Camo','Custom design'].map(x=><option key={x}>{x}</option>)}
                </select>
                <div className="wrap-note">Wrap previews require matching 3D textures.</div>
              </div>
            </div>

            <div className="lower">
              <section className="mods">
                <div className="section-head">
                  <div><div className="eyebrow">MAKE IT YOURS</div><h2>Modifications</h2></div>
                  <div className="shop-match">Specialist: <b>{car.shop}</b></div>
                </div>
                <div className="tabs">
                  {Object.keys(groups).map(t=><button key={t} className={tab===t?'active':''} onClick={()=>setTab(t)}>{t}</button>)}
                </div>
                <div className="mod-grid">
                  {groups[tab].map(([name,...opts])=>(
                    <label className="mod-option" key={name}>
                      <span>{name}</span>
                      <select value={build.mods[name]||opts[0]} onChange={e=>updateMod(name,e.target.value)}>
                        {opts.map(o=><option key={o}>{o}</option>)}
                      </select>
                    </label>
                  ))}
                </div>
                <div className="shop-hint">Generic modification framework. Parts availability by shop is not yet verified.</div>
              </section>

              <aside className="stats">
                <div className="eyebrow">LIVE BUILD ESTIMATE</div>
                <h2>Performance</h2>
                {Object.entries(stats).map(([k,v])=>(
                  <div className="stat" key={k}>
                    <div><span>{k}</span><b>{Math.round(v)}</b></div>
                    <div className="track"><i style={{width:v+'%'}}/></div>
                  </div>
                ))}
                <small>Illustrative estimates · not extracted game telemetry</small>
                <button className="reset" onClick={()=>update({mods:{},paint:'#c82936',secondary:'#101216',finish:'Gloss',wrap:'None'})}>Reset to stock</button>
              </aside>
            </div>

            {saved.length>0&&(
              <section className="saved">
                <div className="eyebrow">SAVED BUILDS · TICK TO COMPARE</div>
                {saved.map(s=>(
                  <div className="saved-item" key={s.id}>
                    <button onClick={()=>{
                      const c=cars.find(x=>x.name===s.car);
                      if(c){setSelected(c.id);setBuilds(p=>({...p,[c.id]:s.build}));setPage('garage');}
                    }}>{s.name} <small>{s.car}</small></button>
                    <label><input type="checkbox" checked={compareIds.includes(s.id)} disabled={!compareIds.includes(s.id)&&compareIds.length>=4} onChange={()=>toggleCompare(s.id)}/> Compare</label>
                  </div>
                ))}
                <button className="compare-launch" onClick={()=>setPage('compare')}>Compare selected builds →</button>
              </section>
            )}
          </section>
        </main>
      )}

      <footer><span>LEONIDA VEHICLE LAB</span><span>Fan-made companion · Not affiliated with Rockstar Games</span></footer>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App/>);
