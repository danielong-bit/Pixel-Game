/*! Yinwu Chronicles · Three.js r185 / MIT. See three/LICENSE. */
import * as T from 'three';
import {addStreetSurface,addOrbitVending} from "./surface.js";
import {createStreetLighting} from "./lighting.js";
import {addStreetDetail} from "./detail.js";
import {createMaterials} from './materials.js';
import {addHouses} from './houses.js';
import {addTemple} from './temple.js';
import {addRiver} from './river.js';

const WIDTH=1280, HEIGHT=720, PITCH=55*Math.PI/180, S=Math.sin(PITCH), C=Math.cos(PITCH);
const z=y=>y/S;
let renderer,world,model,camera,materials,areaLight,keyLight,fillLight,groundGroup,horror,riverTick,templeTick,view;
let enabled=false, fault='', lastPhase=-1,lost=false, state='2d', phaseNow=0, meshCount=0;
const listener=new Set();
const lampMeshes=[];
let lighting, surfaceTick, detailTick, orbitVending;
const tempPoint=new T.Vector3();

function notify(mode,reason=''){
  if(state===mode && fault===reason)return;
  state=mode;fault=reason;
  for(const cb of listener)cb(mode,reason);
}
function groundCamera(camX,camY){
  const x=camX+WIDTH/2, y=z(camY+HEIGHT/2);
  camera.position.set(x,1500*S,y+1500*C);camera.lookAt(x,0,y);
  camera.updateMatrixWorld();
}
function addBase(api){
  const {mat}=api;
  const slate=new T.PlaneGeometry(2240,z(1076));
  if (mat.uvPlane) mat.uvPlane(slate,2240,z(1076),'paving');
  else {
    const uv=slate.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*8,uv.getY(i)*5);
  }
  const plane=new T.Mesh(slate,mat.paving);plane.rotation.x=-Math.PI/2;plane.position.set(1120,0,z(538));plane.receiveShadow=true;
  plane.name='Walkable granite town court'; groundGroup.add(plane);
  const rim=new T.Mesh(new T.BoxGeometry(2260,24,z(1078)),mat.brick);
  rim.position.set(1120,-14,z(536));rim.receiveShadow=true;groundGroup.add(rim);
  const earth=new T.Mesh(new T.BoxGeometry(2260,34,z(1326)),
    new T.MeshStandardMaterial({color:0x333a3d,roughness:1}));
  earth.position.set(1120,-62,z(653));groundGroup.add(earth);

  // Paired edging lines, ginkgo planters and cobble divisions are real mesh.
  const {box}=api;
  for(const [x,y,h] of [[135,299,92],[388,797,66],[995,295,89],[1713,773,88],[1696,927,75],[53,859,109]]) {
    const garden=new T.Group();garden.position.set(x,0,z(y));garden.name='Camphor courtyard planter';
    const trunk=new T.Mesh(new T.CylinderGeometry(4,7,h*.78,7,1),mat.darkWood);trunk.position.y=h*.39;garden.add(trunk);
    const leafGeometry=new T.IcosahedronGeometry(1,1);
    for(let i=0;i<6;i++){
      const ang=i*2.399, len=i?18+(i%3)*5:2;
      const leaf=new T.Mesh(leafGeometry,mat.foliage);
      leaf.position.set(Math.cos(ang)*len,h+Math.sin(i*4.5)*14,Math.sin(ang)*len);
      leaf.scale.set(32+(i%3)*6,20+(i%2)*11,30+(i%4)*4);leaf.rotation.y=ang;garden.add(leaf);
    }
    const planter=new T.Mesh(new T.CylinderGeometry(22,18,14,8),mat.brick);planter.position.y=7;garden.add(planter);
    markMeshes(garden); model.add(garden);
  }
  horror=new T.Group();horror.name='Folklore tendrils and seals';model.add(horror);
  const thick=new T.MeshStandardMaterial({color:0x3f1322, roughness:.76,emissive:0x180714, emissiveIntensity:.48});
  const lacing=new T.MeshStandardMaterial({color:0x985b56, roughness:.58,emissive:0x360b15, emissiveIntensity:.55});
  for(const [fromX,fromY,dir] of [[1682,320,-1],[1790,543,1],[969,821,1],[642,958,-1],[2044,807,-1],[1390,339,-1]])for(let i=0;i<3;i++){
    const path=new T.CatmullRomCurve3([
      [fromX,fromY,40+i*5],[fromX+dir*(24+i*9),fromY+7+i*15,17+i*5],
      [fromX+dir*(54+i*12),fromY+13+i*17,2+i*2],
      [fromX+dir*(90+i*17),fromY+15+i*21,1]
    ].map(([x,y,h])=>new T.Vector3(x,h,z(y))));
    const root=new T.Mesh(new T.TubeGeometry(path,12,4-i*.8,6,false),i?thick:lacing);
    root.castShadow=false;root.receiveShadow=true;horror.add(root);
  }
}
function markMeshes(group){
  group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
}
function create(){
  if(renderer) return;
  const r=new T.WebGLRenderer({antialias:false,alpha:false,depth:true,powerPreference:'high-performance'});
  r.setPixelRatio(1); r.setSize(1120,630,false); 
  r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.shadowMap.enabled=true;
  r.shadowMap.type=T.PCFShadowMap;r.shadowMap.autoUpdate=false;
  r.domElement.addEventListener('webglcontextlost',e=>{
    e.preventDefault();lost=true;notify('2d','context-lost');
  });
  r.domElement.addEventListener('webglcontextrestored',()=>{
    lost=false;lastPhase=-1;r.shadowMap.needsUpdate=true;
    if(enabled)notify('3d');
  });
  renderer=r;
  world=new T.Scene();
  model=new T.Group();world.add(model);
  groundGroup=new T.Group();model.add(groundGroup);
  materials=createMaterials(T);
  const sharedBox=new T.BoxGeometry(1,1,1);
  const api={T,scene:model,mat:materials,z,
    box(x,y,w,d,h,mat,bottom=0){
      const mesh=new T.Mesh(sharedBox,mat);mesh.scale.set(w,h,z(d));mesh.position.set(x,bottom+h/2,z(y));
      mesh.receiveShadow=true;mesh.castShadow=h>4; model.add(mesh);return mesh;
    },
    registerLamp(mesh){lampMeshes.push(mesh);return mesh},
    tag(object,name){object.name=name;return object}
  };
  addBase(api);addHouses(api);
  templeTick=addTemple(api);riverTick=addRiver(api);
  surfaceTick=addStreetSurface(api);
  orbitVending=addOrbitVending(api);
  detailTick=addStreetDetail(api);
  model.traverse(o=>{if(o.isMesh)meshCount++});
  areaLight=new T.HemisphereLight(0xffffff,0x53635c,2);world.add(areaLight);
  keyLight=new T.DirectionalLight(0xffe3b0,2.4);
  keyLight.position.set(475,1250,z(780));
  keyLight.target.position.set(1120,0,z(560));world.add(keyLight,keyLight.target);
  keyLight.castShadow=true;
  keyLight.shadow.mapSize.set(2048,2048);keyLight.shadow.bias=-.0002;keyLight.shadow.normalBias=2.1;keyLight.shadow.radius=1.5;
  Object.assign(keyLight.shadow.camera,{left:-1490,right:1490,top:1300,bottom:-1300,near:15,far:2850});
  keyLight.shadow.camera.updateProjectionMatrix();
  fillLight=new T.DirectionalLight(0xc5d5ef,.32);fillLight.position.set(1670,500,z(1400));world.add(fillLight);
  camera=new T.OrthographicCamera(-WIDTH/2,WIDTH/2,HEIGHT/2,-HEIGHT/2,1,3900);
  view=new T.OrthographicCamera(-WIDTH/2,WIDTH/2,HEIGHT/2,-HEIGHT/2,1,6000);
  lighting=createStreetLighting({T,world,model,materials,z,renderer,areaLight,keyLight,fillLight});
}
function setTheme(phase){
  if(lastPhase===phase)return;
  materials.setPhase?.(phase);
  horror.visible=phase>=2;
  horror.scale.y=phase===3?1.18:1;
  lastPhase=phase; renderer.shadowMap.needsUpdate=true;
}
function clampPhase(phase){return Math.max(0,Math.min(3,Math.trunc(Number(phase)||0)))}
function step(t,phase){
  setTheme(phase);
  surfaceTick?.(t,phase);
  if (typeof detailTick==='function') detailTick(t,phase);
  materials.tick?.(t,phase);
  if(typeof riverTick==='function')riverTick(t,phase);
  if(typeof templeTick==='function')templeTick(t,phase);
  lighting?.tick(t,phase);
  if(phase>=2)horror.scale.y=(phase===3?1.18:1)+.06*Math.sin(t*1.1);
}
function enable(wanted){
  enabled=Boolean(wanted);
  if(!enabled){notify('2d');return false}
  try{create()}catch(e){if(renderer)try{renderer.dispose()}catch(_){} renderer=null;enabled=false;notify('2d','unavailable');return false}
  if(lost){notify('2d','context-lost');return false}
  notify('3d');return true;
}
function paint(ctx,{camX,camY,phase,time,spirit}){
  if(!enabled||lost||!renderer)return false;
  try{
    phaseNow=clampPhase(phase);
    groundCamera(camX,camY);step(time,phaseNow);renderer.render(world,camera);
    ctx.drawImage(renderer.domElement,0,0,WIDTH,HEIGHT);
    if(spirit>.03){ctx.save();ctx.globalAlpha=Math.min(.5,spirit*.5);ctx.fillStyle='#591830';ctx.fillRect(0,0,WIDTH,HEIGHT);ctx.restore()}
    return true;
  }catch(e){enabled=false;notify('2d','render-error');return false}
}
function projectGround(mapX,mapY,camX,camY){
  if(!camera)return {x:mapX-camX,y:mapY-camY};
  groundCamera(camX,camY);tempPoint.set(mapX,0,z(mapY)).project(camera);
  return {x:(tempPoint.x+1)*WIDTH/2,y:(1-tempPoint.y)*HEIGHT/2};
}
function renderOrbit(ctx,targetX,targetY,angle,magnify,time,phase=phaseNow){
  if(!renderer||lost||!enabled)return false;
  try{
    const zoom=Math.max(.37,Math.min(2.5,magnify||1));view.zoom=zoom;view.updateProjectionMatrix();
    const pos=new T.Vector3(targetX,35,z(targetY));
    view.position.set(pos.x+Math.sin(angle)*930,pos.y+815,pos.z+Math.cos(angle)*930);
    view.lookAt(pos);view.updateMatrixWorld();step(time,clampPhase(phase));
    const sky=world.background;
    world.background=new T.Color(0x161f27);

    orbitVending.tick(time,clampPhase(phase));orbitVending.group.visible=true;
    try{renderer.render(world,view)}finally{world.background=sky;orbitVending.group.visible=false}
    ctx.drawImage(renderer.domElement,0,0,WIDTH,HEIGHT);
    return true;
  }catch(_){return false}
}
function status(){
  return {state,enabled,lost,reason:fault,meshes:meshCount,revision:T.REVISION,calls:renderer?.info.render.calls??0,triangles:renderer?.info.render.triangles??0};
}
window.yinwuStreet3d={enable,paint,projectGround,renderOrbit,inspect:status,
  subscribe(cb){listener.add(cb);return ()=>listener.delete(cb)},
  // Optional future local material swap, never downloads remote artwork.
  replaceMaterialImage(key,image,detail){ return materials?.setTexture?.(key,image,detail); }
};
