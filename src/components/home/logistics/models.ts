import * as THREE from "three";
import type { Region } from "./regions";

const palette = {
  blue: 0x00aeef,
  navy: 0x152b40,
  orange: 0xf6891f,
  cream: 0xfff4dd,
  white: 0xffffff,
  grey: 0xa9b4bc,
  green: 0x529a78,
  brick: 0xb35d46,
};

const materials = new Map<number, THREE.MeshStandardMaterial>();
function material(color: number) {
  let m = materials.get(color);
  if (!m) {
    m = new THREE.MeshStandardMaterial({color, roughness: 0.82});
    materials.set(color, m);
  }
  return m;
}
// Materials are shared only within the current mounted scene; clear between mounts.
export function clearModelCache() { materials.clear(); }

function mesh(parent: THREE.Group, geometry: THREE.BufferGeometry, color: number, x: number, y: number, z: number) {
  const m = new THREE.Mesh(geometry, material(color));
  m.position.set(x,y,z);
  parent.add(m);
  return m;
}
function box(parent: THREE.Group, w: number, h: number, d: number, color: number, x=0, y=h/2, z=0) {
  return mesh(parent, new THREE.BoxGeometry(w,h,d), color,x,y,z);
}
function cyl(parent: THREE.Group, top: number, bottom: number, h: number, color: number, x=0,y=h/2,z=0, segments=16) {
  return mesh(parent,new THREE.CylinderGeometry(top,bottom,h,segments),color,x,y,z);
}
function ball(parent: THREE.Group,r:number,color:number,x:number,y:number,z:number) {
  return mesh(parent,new THREE.SphereGeometry(r,12,8),color,x,y,z);
}
function roof(parent: THREE.Group, w: number, d: number, h: number, color: number, x: number, y: number, z: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(0,h);shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false});
  geometry.translate(0,0,-d/2);
  return mesh(parent,geometry,color,x,y,z);
}

function base(group: THREE.Group) {
  cyl(group,.49,.54,.08,0xeef4ef);
  cyl(group,.46,.46,.025,0xb8cfc8,0,.092,0);
}
// stylized Biloxi lighthouse
function lighthouse(g: THREE.Group) {
  cyl(g,.12,.19,.72,palette.white,0,.46,0);
  cyl(g,.19,.19,.07,palette.navy,0,.83,0);
  cyl(g,.125,.125,.18,0xb6e6f7,0,.955,0);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    cyl(g,.013,.013,.2,palette.navy,Math.cos(a)*.12,.955,Math.sin(a)*.12,6);
  }
  cyl(g,0,.18,.16,palette.navy,0,1.12,0);
  box(g,.07,.18,.018,palette.navy,0,.2,.17);
}
// Vulcan statue, Birmingham
function vulcan(g: THREE.Group) {
  box(g,.45,.14,.42,0xc4cbd0,0,.17,0);
  box(g,.29,.45,.26,0xc9c0a9,0,.46,0);
  box(g,.36,.06,.32,0xb0a991,0,.71,0);
  const bronze=0x465f61;
  cyl(g,.055,.066,.24,bronze,-.07,.86,0);
  cyl(g,.055,.066,.24,bronze,.07,.86,0);
  box(g,.24,.29,.13,bronze,0,1.1,0);
  ball(g,.095,bronze,0,1.34,0);
  const arm=cyl(g,.034,.039,.29,bronze,.165,1.23,0);
  arm.rotation.z=-.6;
  const arm2=cyl(g,.034,.039,.25,bronze,-.14,1.05,0);
  arm2.rotation.z=.3;
  cyl(g,.01,.01,.32,0x363f42,.24,1.46,0,8);
}
// Forsyth Park fountain, Savannah
function fountain(g: THREE.Group) {
  cyl(g,.4,.44,.12,0xe9e5d9,0,.17,0);
  cyl(g,.34,.34,.026,0x3db9df,0,.244,0);
  cyl(g,.062,.13,.39,0xe8e7da,0,.44,0);
  cyl(g,.25,.07,.09,0xe8e7da,0,.67,0);
  cyl(g,.18,.18,.015,0x38bade,0,.724,0);
  cyl(g,.044,.06,.19,0xe8e7da,0,.82,0);
  cyl(g,.13,.055,.05,0xe8e7da,0,.93,0);
  ball(g,.05,0xf8f5ea,0,1.015,0);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const points=[new THREE.Vector3(0,.96,0),new THREE.Vector3(Math.cos(a)*.18,.82,Math.sin(a)*.18),new THREE.Vector3(Math.cos(a)*.29,.26,Math.sin(a)*.29)];
    mesh(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),12,.009,4,false),0x64d5f7,0,0,0);
  }
}
// Charleston's pastel Rainbow Row
function rainbowRow(g: THREE.Group) {
  [0xf4a6ad,0xf6d48e,0x9dcabe].forEach((color,i)=>{
    const x=(i-1)*.29, h=[.68,.78,.64][i];
    box(g,.28,h,.42,color,x,.11+h/2,0);
    roof(g,.3,.44,.16,0x695e66,x,.11+h,0);
    for(let j=0;j<2;j++){
      for(let k=0;k<2;k++) box(g,.063,.10,.015,palette.navy,x+(k-.5)*.105,.38+j*.18,.219);
    }
    box(g,.088,.19,.018,0x684a45,x,.205,.22);
  });
}
// Biltmore Estate, Asheville
function biltmore(g: THREE.Group) {
  box(g,.8,.48,.45,palette.cream,0,.35,0);
  roof(g,.82,.47,.25,0x556a7c,0,.59,0);
  for(const x of [-.33,.33]){
    cyl(g,.115,.115,.65,palette.cream,x,.435,.18,8);
    cyl(g,0,.14,.3,0x556a7c,x,.91,.18,8);
  }
  for(let i=0;i<5;i++) box(g,.052,.14,.012,palette.navy,(i-2)*.14,.36,.24);
  box(g,.1,.22,.018,palette.navy,0,.23,.245);
}
// Monticello's portico and dome
function monticello(g: THREE.Group) {
  box(g,.74,.36,.46,palette.brick,0,.32,0);
  box(g,.8,.055,.5,palette.cream,0,.52,0);
  roof(g,.55,.27,.14,palette.cream,0,.55,.205);
  cyl(g,.19,.21,.12,palette.cream,0,.605,-.05);
  mesh(g,new THREE.SphereGeometry(.19,16,8,0,Math.PI*2,0,Math.PI/2),0x677e8c,0,.665,-.05);
  box(g,.57,.06,.28,palette.cream,0,.15,.24);
  for(let i=0;i<4;i++) cyl(g,.026,.031,.34,palette.white,(i-1.5)*.145,.34,.36,10);
}
// Kennedy Space Center rocket and launch platform
function rocket(g: THREE.Group) {
  box(g,.6,.09,.55,0xa4b0bb,0,.15,0);
  cyl(g,.10,.12,.72,palette.white,0,.555,0);
  cyl(g,.007,.10,.25,palette.white,0,1.04,0);
  cyl(g,.111,.111,.1,palette.navy,0,.76,0);
  for(const x of [-.16,.16]){
    cyl(g,.055,.06,.49,palette.white,x,.41,0);
    cyl(g,0,.055,.13,palette.white,x,.72,0);
    cyl(g,.057,.057,.09,palette.orange,x,.23,0);
  }
  box(g,.065,.85,.08,0xa3adb4,.35,.575,-.13);
  box(g,.25,.06,.06,palette.navy,.22,.86,-.13);
}
export function makeLandmark(code: Region["code"]) {
  const group = new THREE.Group();
  base(group);
  const model = {MS:lighthouse,AL:vulcan,GA:fountain,SC:rainbowRow,NC:biltmore,VA:monticello,FL:rocket}[code];
  model(group);
  group.rotation.y = -.11;
  return group;
}

function labelTexture(label: string, color: string) {
  const canvas=document.createElement("canvas");
  canvas.width=256;canvas.height=128;
  const ctx=canvas.getContext("2d");
  if(ctx){
    ctx.fillStyle="#ffffff";ctx.fillRect(0,0,256,128);
    ctx.fillStyle=color;ctx.font="bold 62px Arial";ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillText(label,128,64);
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  return texture;
}
function sign(group: THREE.Group,label:string,w:number,h:number,x:number,y:number,z:number,rot=0) {
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:labelTexture(label,"#00a6dc"),side:THREE.DoubleSide}));
  m.position.set(x,y,z);m.rotation.y=rot;group.add(m);return m;
}

export function makeHeadquarters() {
  const group=new THREE.Group();
  box(group,.99,.09,.72,0xe8edf0,0,.05,0);
  box(group,.82,.31,.54,palette.white,0,.25,0);
  box(group,.88,.08,.6,palette.blue,0,.45,0);
  box(group,.33,.2,.025,0x8d9eac,0,.20,.283);
  for(const x of [-.28,.28]) box(group,.13,.13,.025,palette.navy,x,.24,.283);
  sign(group,"RG",.28,.19,0,.505,.28);
  return group;
}

export function makeTruck() {
  // Front points toward +Z. Real mesh wheels, cab, cargo compartment and branding.
  const g=new THREE.Group();
  box(g,.27,.055,.75,palette.navy,0,.095,0);
  box(g,.30,.26,.48,palette.white,0,.26,-.12);
  box(g,.27,.20,.23,palette.blue,0,.23,.27);
  box(g,.22,.085,.018,0x213b4d,0,.275,.392);
  box(g,.25,.045,.018,0xe8edf2,0,.135,.395);
  for(const z of [-.29,.29]) for(const x of [-.15,.15]){
    const wheel=cyl(g,.069,.069,.05,0x1b2330,x,.075,z,12);
    wheel.rotation.z=Math.PI/2;
    cyl(g,.031,.031,.054,0x9ba6ac,x,.075,z,12).rotation.z=Math.PI/2;
  }
  sign(g,"RG",.35,.15,.154,.27,-.12,Math.PI/2);
  sign(g,"RG",.35,.15,-.154,.27,-.12,-Math.PI/2);
  return g;
}

function wing(g: THREE.Group, points: [number,number][], color: number, y:number) {
  const s=new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(x,-z)));
  const geo=new THREE.ExtrudeGeometry(s,{depth:.027,bevelEnabled:false});
  geo.rotateX(-Math.PI/2);
  mesh(g,geo,color,0,y,0);
}
export function makePlane() {
  const g=new THREE.Group();
  const hull=cyl(g,.07,.07,.65,palette.white,0,0,0,16);hull.rotation.x=Math.PI/2;
  const nose=ball(g,.07,palette.white,0,0,.325);nose.scale.z=1.7;
  const tail=cyl(g,.004,.07,.15,palette.white,0,0,-.397);tail.rotation.x=-Math.PI/2;
  wing(g,[[0,.09],[.51,-.16],[.45,-.25],[0,-.16],[-.45,-.25],[-.51,-.16]],palette.white,0);
  wing(g,[[0,-.28],[.23,-.4],[.19,-.46],[0,-.42],[-.19,-.46],[-.23,-.4]],palette.blue,0);
  const fin=box(g,.035,.19,.18,palette.blue,0,.10,-.36);fin.rotation.x=-.3;
  for(const x of [-.19,.19]){
    const engine=cyl(g,.052,.052,.21,0x708493,x,-.055,-.05,12);engine.rotation.x=Math.PI/2;
  }
  box(g,.105,.02,.065,palette.navy,0,.055,.31);
  sign(g,"RG",.22,.1,0,.078,.06).rotation.x=-Math.PI/2;
  return g;
}
