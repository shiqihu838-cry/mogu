import * as THREE from 'three';
import { SVGLoader } from './vendor/SVGLoader.js';
import { cleanContour } from './cel.js';

const U=280;
export const mushroomDefinitions=[
 {name:'宽檐蘑菇',color:'#fed114',center:478.762,bottom:1283.02,cap:4,stem:2,mark:7,face:[5,6],faceStrokes:[3],legs:[1,9],feet:[0,8]},
 {name:'高帽蘑菇',color:'#fe6b01',center:1145,bottom:1275.17,cap:15,stem:14,mark:16,face:[],faceStrokes:[17,18,19],legs:[12,13],feet:[10,11]}
];
export const defaultParameters={capWidth:1,capHeight:1,fullness:.9,stemHeight:1,stemWidth:1,legLength:1,lean:0};

function paths(el){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),node=el.cloneNode(true);node.setAttribute('fill','#fff');svg.appendChild(node);return new SVGLoader().parse(new XMLSerializer().serializeToString(svg)).paths;}
function shapes(el){return paths(el).flatMap(p=>SVGLoader.createShapes(p));}
function boundary(el){return cleanContour(shapes(el)[0].getPoints(48),.25);}
function span(points,y){const x=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];if((a.y<=y&&b.y>y)||(b.y<=y&&a.y>y))x.push(a.x+(y-a.y)*(b.x-a.x)/(b.y-a.y));}if(!x.length){let nearest=points.reduce((a,b)=>Math.abs(a.y-y)<Math.abs(b.y-y)?a:b);return [nearest.x-.01,nearest.x+.01];}return [Math.min(...x),Math.max(...x)];}
function bounds(points){return {minX:Math.min(...points.map(p=>p.x)),maxX:Math.max(...points.map(p=>p.x)),minY:Math.min(...points.map(p=>p.y)),maxY:Math.max(...points.map(p=>p.y))};}
function polygonCenter(points){let a=0,x=0,y=0;for(let i=0;i<points.length;i++){const p=points[i],q=points[(i+1)%points.length],v=p.x*q.y-q.x*p.y;a+=v;x+=(p.x+q.x)*v;y+=(p.y+q.y)*v;}return new THREE.Vector2(x/(3*a),y/(3*a));}
function makeMesh(g,m,name,parent){const mesh=new THREE.Mesh(g,m);mesh.name=name;mesh.castShadow=true;parent.add(mesh);return mesh;}
function geometryFrom(points,indices){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));g.setIndex(indices);g.computeVertexNormals();return g;}

// A closed inflated polygon: an equatorial SVG outline, elliptical front/back
// sections and single pole vertices. There are no coincident pole triangles.
function inflated(points,depth){
 let outline=points.map(p=>p.clone());if(THREE.ShapeUtils.isClockWise(outline))outline.reverse();
 const c=polygonCenter(outline),N=outline.length,R=18,pos=[c.x,c.y,-depth],idx=[],raw=[{x:c.x,y:c.y,z:-1}];
 for(let r=1;r<R;r++){const a=-Math.PI/2+r/R*Math.PI,k=Math.cos(a),z=Math.sin(a);for(const p of outline){pos.push(c.x+(p.x-c.x)*k,c.y+(p.y-c.y)*k,z*depth);raw.push({x:c.x+(p.x-c.x)*k,y:c.y+(p.y-c.y)*k,z});}}
 const front=pos.length/3;pos.push(c.x,c.y,depth);raw.push({x:c.x,y:c.y,z:1});
 for(let i=0;i<N;i++)idx.push(0,1+(i+1)%N,1+i);
 for(let r=0;r<R-2;r++)for(let i=0;i<N;i++){const a=1+r*N+i,b=1+(r+1)*N+i,an=1+r*N+(i+1)%N,bn=1+(r+1)*N+(i+1)%N;idx.push(a,an,b,an,bn,b);}
 const last=1+(R-2)*N;for(let i=0;i<N;i++)idx.push(last+i,last+(i+1)%N,front);
 return {geometry:geometryFrom(pos,idx),raw,center:c,outline};
}

function loft(points){const b=bounds(points),R=48,N=28,raw=[],pos=[],idx=[];for(let r=0;r<=R;r++){const y=THREE.MathUtils.lerp(b.maxY-.02,b.minY+.02,r/R),[left,right]=span(points,y),cx=(left+right)/2,rx=(right-left)/2;for(let i=0;i<N;i++){const a=i/N*Math.PI*2;const v={x:cx+rx*Math.cos(a),y,z:rx*Math.sin(a)};raw.push(v);pos.push(v.x,v.y,v.z);}}
 for(let r=0;r<R;r++)for(let i=0;i<N;i++){const a=r*N+i,b=(r+1)*N+i,an=r*N+(i+1)%N,bn=(r+1)*N+(i+1)%N;idx.push(a,b,an,an,b,bn);}
 const bottomCenter=raw.length,topCenter=raw.length+1;for(const r of [0,R]){const ring=raw.slice(r*N,(r+1)*N),cx=ring.reduce((s,v)=>s+v.x,0)/N,y=ring[0].y;raw.push({x:cx,y,z:0});pos.push(cx,y,0);}
 for(let i=0;i<N;i++){idx.push(bottomCenter,i,(i+1)%N);idx.push(topCenter,R*N+(i+1)%N,R*N+i);}return {geometry:geometryFrom(pos,idx),raw,bounds:b};}

function radialFactor(point,center,outline){const dx=point.x-center.x,dy=point.y-center.y;if(Math.hypot(dx,dy)<.001)return 0;let hit=Infinity;for(let i=0;i<outline.length;i++){const a=outline[i],b=outline[(i+1)%outline.length],ex=b.x-a.x,ey=b.y-a.y,den=dx*ey-dy*ex;if(Math.abs(den)<1e-9)continue;const ax=a.x-center.x,ay=a.y-center.y,t=(ax*ey-ay*ex)/den,u=(ax*dy-ay*dx)/den;if(t>0&&u>=0&&u<=1)hit=Math.min(hit,t);}return isFinite(hit)?1/hit:1;}
function subdividedShape(shape){let g=new THREE.ShapeGeometry(shape,32);if(g.index)g=g.toNonIndexed();const input=g.attributes.position,out=[];const a=new THREE.Vector2(),b=new THREE.Vector2(),c=new THREE.Vector2();function tri(a,b,c,depth){if(depth<4&&Math.max(a.distanceTo(b),a.distanceTo(c),b.distanceTo(c))>28){const ab=a.clone().add(b).multiplyScalar(.5),bc=b.clone().add(c).multiplyScalar(.5),ca=c.clone().add(a).multiplyScalar(.5);tri(a,ab,ca,depth+1);tri(ab,b,bc,depth+1);tri(ca,bc,c,depth+1);tri(ab,bc,ca,depth+1);}else out.push(a.x,a.y,0,b.x,b.y,0,c.x,c.y,0);}for(let i=0;i<input.count;i+=3){a.set(input.getX(i),input.getY(i));b.set(input.getX(i+1),input.getY(i+1));c.set(input.getX(i+2),input.getY(i+2));tri(a,b,c,0);}g.dispose();const result=new THREE.BufferGeometry();result.setAttribute('position',new THREE.Float32BufferAttribute(out,3));return result;}

export function buildMushroom(def,root,materials){
 const group=new THREE.Group();group.name=def.name;const elements=[...root.children],capPoints=boundary(elements[def.cap]);
 // Negate SVG y before triangulation so all front surfaces face +z.
 const cap=inflated(capPoints.map(p=>new THREE.Vector2(p.x,-p.y)),1);cap.raw.forEach(v=>v.y=-v.y);cap.center.y=-cap.center.y;cap.outline.forEach(v=>v.y=-v.y);
 const capBounds=bounds(capPoints),stemPoints=boundary(elements[def.stem]),stem=loft(stemPoints);const capMesh=makeMesh(cap.geometry,materials.cap,'cap',group),stemMesh=makeMesh(stem.geometry,materials.stem,'stem',group);
 const stemBase=(def.bottom-stem.bounds.maxY)/U,stemLength=(stem.bounds.maxY-stem.bounds.minY)/U,capRadius=(capBounds.maxX-capBounds.minX)/U/2;
 const decals=[],legs=[],feet=[];
 function addDecal(el,material,name,onCap=false){for(const shape of shapes(el)){const g=subdividedShape(shape),data=new Float32Array(g.attributes.position.array);const mesh=makeMesh(g,material,name,group);mesh.castShadow=false;decals.push({mesh,data,onCap});}}
 addDecal(elements[def.mark],materials.mark,'star',true);def.face.forEach((i,j)=>addDecal(elements[i],materials.ink,'eye-'+j));
 def.faceStrokes.forEach((i,j)=>{const p=paths(elements[i])[0];for(const sp of p.subPaths){const pts=sp.getPoints(10);const g=SVGLoader.pointsToStroke(pts,SVGLoader.getStrokeStyle(Number(elements[i].getAttribute('stroke-width')),'#000','miter','butt',4),12);if(g){const data=new Float32Array(g.attributes.position.array),mesh=makeMesh(g,materials.ink,'expression-'+j,group);mesh.castShadow=false;decals.push({mesh,data,onCap:false});}}});
 for(const [j,index] of def.legs.entries()){const points=paths(elements[index])[0].subPaths[0].getPoints(4),clean=[];for(const p of points)if(!clean.length||p.distanceTo(clean.at(-1))>.01)clean.push(p);for(let k=0;k<clean.length-1;k++){const mesh=makeMesh(new THREE.CylinderGeometry(.0351,.0351,1,12),materials.leg,'leg-'+j+'-'+k,group);legs.push({mesh,a:clean[k],b:clean[k+1],top:clean[0].y,bottom:clean.at(-1).y});}for(let k=1;k<clean.length-1;k++){const mesh=makeMesh(new THREE.SphereGeometry(.0351,12,8),materials.leg,'leg-joint-'+j+'-'+k,group);legs.push({mesh,point:clean[k],top:clean[0].y,bottom:clean.at(-1).y});}}
 def.feet.forEach((index,j)=>{const points=boundary(elements[index]).map(p=>new THREE.Vector2(p.x,-p.y)),part=inflated(points,.065);part.raw.forEach(v=>v.y=-v.y);const mesh=makeMesh(part.geometry,materials.leg,'foot-'+j,group);feet.push({mesh,raw:part.raw});});
 const current={...defaultParameters},target={...defaultParameters};let initialized=false;
 function stemXY(x,y,p){const local=(stem.bounds.maxY-y)/U;const Y=stemBase*p.legLength+local*p.stemHeight;const X=(x-def.center)/U*p.stemWidth+Math.tan(p.lean*Math.PI/180)*local*p.stemHeight;return [X,Y];}
 function capXY(x,y,p){const yRelative=(stem.bounds.minY-y)/U*p.capHeight,baseY=stemBase*p.legLength+stemLength*p.stemHeight;const X=(cap.center.x-def.center)/U+(x-cap.center.x)/U*p.capWidth+Math.tan(p.lean*Math.PI/180)*(stemLength*p.stemHeight+yRelative);return [X,baseY+yRelative];}
 function surface(x,y,onCap,p){const [X,Y]=(onCap?capXY:stemXY)(x,y,p);let Z=0;if(onCap){const r=radialFactor(new THREE.Vector2(x,y),cap.center,cap.outline);Z=capRadius*p.fullness*p.capWidth*Math.sqrt(Math.max(0,1-r*r));}else{const [left,right]=span(stemPoints,THREE.MathUtils.clamp(y,stem.bounds.minY+.02,stem.bounds.maxY-.02)),cx=(left+right)/2,rx=Math.max((right-left)/2,.01),r=(x-cx)/rx;Z=rx/U*p.stemWidth*.9*Math.sqrt(Math.max(0,1-r*r));}return [X,Y,Z+.012];}
 function updateGeometry(){const p=current;
  let attr=capMesh.geometry.attributes.position;cap.raw.forEach((v,i)=>{const [x,y]=capXY(v.x,v.y,p);attr.setXYZ(i,x,y,v.z*capRadius*p.fullness*p.capWidth);});attr.needsUpdate=true;capMesh.geometry.computeVertexNormals();capMesh.geometry.computeBoundingSphere();
  attr=stemMesh.geometry.attributes.position;stem.raw.forEach((v,i)=>{const [x,y]=stemXY(v.x,v.y,p);attr.setXYZ(i,x,y,v.z/U*p.stemWidth*.9);});attr.needsUpdate=true;stemMesh.geometry.computeVertexNormals();stemMesh.geometry.computeBoundingSphere();
  for(const d of decals){const attr=d.mesh.geometry.attributes.position;for(let i=0;i<attr.count;i++){const out=surface(d.data[i*3],d.data[i*3+1],d.onCap,p);attr.setXYZ(i,...out);}attr.needsUpdate=true;d.mesh.geometry.computeVertexNormals();d.mesh.geometry.computeBoundingSphere();}
  const legPoint=(v,leg)=>{const t=THREE.MathUtils.clamp((leg.bottom-v.y)/(leg.bottom-leg.top),0,1);return new THREE.Vector3((v.x-def.center)/U*(1+t*(p.stemWidth-1)*.4),(def.bottom-v.y)/U+stemBase*(p.legLength-1)*t,0);};
  for(const leg of legs){if(leg.point){leg.mesh.position.copy(legPoint(leg.point,leg));continue;}const a=legPoint(leg.a,leg),b=legPoint(leg.b,leg),delta=b.clone().sub(a);leg.mesh.position.copy(a).add(b).multiplyScalar(.5);leg.mesh.scale.y=delta.length();leg.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());}
  for(const f of feet){const attr=f.mesh.geometry.attributes.position;f.raw.forEach((v,i)=>attr.setXYZ(i,(v.x-def.center)/U,(def.bottom-v.y)/U,v.z*.065+.035));attr.needsUpdate=true;f.mesh.geometry.computeVertexNormals();f.mesh.geometry.computeBoundingSphere();}
  initialized=true;
 }
 function tick(dt){let changed=!initialized;const mix=1-Math.exp(-8*dt);for(const k in current){if(Math.abs(target[k]-current[k])>1e-5){current[k]+=(target[k]-current[k])*mix;changed=true;}}if(changed)updateGeometry();return changed;}
 tick(1);return {group,current,target,tick,def,reset:()=>Object.assign(target,defaultParameters)};
}
