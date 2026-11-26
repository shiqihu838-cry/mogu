import * as THREE from './vendor/three.module.js';

const $ = s => document.querySelector(s);
const palette = ['#ae95d9','#16c6dd','#f29bc6','#ff7e85','#edb64f','#a5ce61','#86b7ed'];
const initial = {petal:.12, sharp:0, square:0, width:1, height:1, leg:.48, eyes:.57};
const target={...initial}, current={...initial};
const presets=[
 {name:'软软花瓣',color:palette[0],values:initial,icon:'flower'},
 {name:'圆滚滚',color:palette[1],values:{petal:0,sharp:0,square:0,width:1.14,height:.84,leg:.3,eyes:.6},icon:'round'},
 {name:'小小太阳',color:palette[3],values:{petal:.24,sharp:.82,square:0,width:.88,height:.88,leg:.82,eyes:.34},icon:'spike'},
 {name:'高个朋友',color:palette[5],values:{petal:.015,sharp:0,square:.95,width:.67,height:1.22,leg:.64,eyes:.55},icon:'square'},
 {name:'一朵棉花',color:palette[2],values:{petal:.17,sharp:0,square:0,width:1.06,height:1.05,leg:.42,eyes:.8},icon:'flower'}
];
let activePreset=0, motion=!matchMedia('(prefers-reduced-motion: reduce)').matches, colorTarget=new THREE.Color(palette[0]);
const configs=[
 ['shape-controls','petal','花瓣起伏',0,.26,'平滑','花瓣'],
 ['shape-controls','sharp','花瓣尖锐度',0,1,'柔软','尖尖'],
 ['shape-controls','square','方圆程度',0,1,'圆润','圆角方形'],
 ['proportion-controls','width','身体宽度',.65,1.3,'窄','宽'],
 ['proportion-controls','height','身体高度',.7,1.3,'矮','高'],
 ['proportion-controls','leg','腿长',.22,1,'短腿','长腿'],
 ['personality-controls','eyes','眼睛开合',.15,1,'慵懒','好奇']
];
configs.forEach(([group,key,label,min,max,left,right])=>{
 const div=document.createElement('div'); div.className='control';
 div.innerHTML=`<label class="control-label" for="${key}">${label}<output id="${key}-value"></output></label><div class="range-wrap"><input id="${key}" type="range" min="${min}" max="${max}" step="0.001" value="${target[key]}"></div><div class="end-labels"><span>${left}</span><span>${right}</span></div>`;
 $('#'+group).append(div);
 $('#'+key).addEventListener('input',e=>{target[key]=Number(e.target.value);activePreset=-1;refresh();});
});
function icon(p){let d='';for(let i=0;i<80;i++){const a=i/80*Math.PI*2;let r=20;if(p.icon==='flower')r*=1+.1*Math.cos(a*8);if(p.icon==='spike')r*=1+.23*Math.pow((1+Math.cos(a*8))/2,4);let x=Math.cos(a)*r,y=Math.sin(a)*r;if(p.icon==='square'){x=14*Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.4);y=23*Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),.4);}d+=`${i?'L':'M'}${32+x},${26+y} `;}return `<svg viewBox="0 0 64 62" aria-hidden="true"><path d="M26 43v12h-5M37 43v12h-5" fill="none" stroke="${p.color}" stroke-width="5" stroke-linecap="round"/><path d="${d}Z" fill="${p.color}"/><ellipse cx="25" cy="24" rx="6" ry="8" fill="white"/><ellipse cx="37" cy="24" rx="6" ry="8" fill="white"/><ellipse cx="27" cy="24" rx="2.4" ry="4" fill="#303440"/><ellipse cx="35" cy="24" rx="2.4" ry="4" fill="#303440"/></svg>`;}
presets.forEach((p,i)=>{const b=document.createElement('button');b.className='preset';b.innerHTML=icon(p)+`<span>${p.name}</span>`;b.addEventListener('click',()=>applyPreset(i));$('#presets').append(b);});
palette.forEach(c=>{const b=document.createElement('button');b.className='swatch';b.style.background=c;b.title=c;b.setAttribute('aria-label','使用颜色 '+c);b.addEventListener('click',()=>setColor(c));$('#swatches').append(b);});
function setColor(c){colorTarget.set(c);document.querySelectorAll('.swatch').forEach((b,i)=>{const on=palette[i]===c;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});}
function refresh(){configs.forEach(([,k,,min,max])=>{const percent=Math.round((target[k]-min)/(max-min)*100);$('#'+k).value=target[k];$('#'+k).style.setProperty('--fill',percent+'%');$('#'+k+'-value').value=percent+'%';});document.querySelectorAll('.preset').forEach((b,i)=>{b.classList.toggle('active',i===activePreset);b.setAttribute('aria-pressed',String(i===activePreset));});$('#pet-name').textContent=activePreset>=0?presets[activePreset].name:'你的独家小伙伴';}
function applyPreset(i){activePreset=i;Object.assign(target,presets[i].values);setColor(presets[i].color);refresh();}
$('#reset').onclick=()=>applyPreset(0);
$('#random').onclick=()=>{for(const [,k,,min,max] of configs)target[k]=min+Math.random()*(max-min);activePreset=-1;setColor(palette[Math.floor(Math.random()*palette.length)]);refresh();};
$('#motion').onclick=()=>{motion=!motion;updateMotion();};
function updateMotion(){$('#motion').classList.toggle('on',motion);$('#motion').setAttribute('aria-checked',String(motion));}updateMotion();refresh();setColor(palette[0]);

const viewport=$('#viewport'), canvas=$('#scene');
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true});}
catch(e){$('#loading').textContent='当前浏览器未能启用 WebGL，请开启硬件加速后重试。';throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
const scene=new THREE.Scene();scene.background=new THREE.Color('#edf0f6');
const camera=new THREE.PerspectiveCamera(34,1,.1,60);let yaw=.06,yawTarget=.06,pitch=.12,pitchTarget=.12,distance=9.8,distanceTarget=9.8;
scene.add(new THREE.HemisphereLight(0xffffff,0xb2a9ca,2.3));
const key=new THREE.DirectionalLight(0xfff8f1,3.6);key.position.set(-3,6,7);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-5;key.shadow.camera.right=5;key.shadow.camera.top=7;key.shadow.camera.bottom=-3;key.shadow.normalBias=.025;key.shadow.bias=-.00015;key.shadow.radius=4;scene.add(key);
const fill=new THREE.DirectionalLight(0xd9e8ff,1.5);fill.position.set(4,3,-4);scene.add(fill);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:'#edf0f6',roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=-.025;floor.receiveShadow=true;scene.add(floor);
const podium=new THREE.Mesh(new THREE.CylinderGeometry(1.75,1.8,.12,96),new THREE.MeshStandardMaterial({color:'#f9f9fd',roughness:.8}));podium.position.y=.03;podium.receiveShadow=true;podium.castShadow=true;scene.add(podium);
const pet=new THREE.Group();scene.add(pet);
const material=new THREE.MeshStandardMaterial({color:palette[0],roughness:.47,metalness:0});
const white=new THREE.MeshStandardMaterial({color:'#fffdfa',roughness:.38});
const black=new THREE.MeshStandardMaterial({color:'#242b38',roughness:.4});
// Shared radial topology: only x/y change. Every ring's z coordinate stays constant.
const N=192,D=.66;
const rings=[[0,D/2],[.45,D/2],[.85,D/2],[.94,D/2],[.978,D/2-.026],[1,D/2-.10],[1,-D/2+.10],[.978,-D/2+.026],[.94,-D/2],[.45,-D/2],[0,-D/2]];
const geometry=new THREE.BufferGeometry();const positions=new Float32Array(rings.length*(N+1)*3),indices=[];
for(let j=0;j<rings.length-1;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+N+1;indices.push(a,b,a+1,a+1,b,b+1);}
geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.setIndex(indices);
const body=new THREE.Mesh(geometry,material);body.castShadow=true;body.receiveShadow=true;pet.add(body);
function shapeRadius(a,p){const c=Math.cos(a),s=Math.sin(a),n=2+p.square*3.8;const base=Math.pow(Math.pow(Math.abs(c),n)+Math.pow(Math.abs(s),n),-1/n);const wave=Math.pow((1+Math.cos(a*8))/2,1+p.sharp*6);return base*(1+p.petal*(wave*2-1));}
function updateBody(){const p=current,w=1.21*p.width,h=1.12*p.height;for(let j=0;j<rings.length;j++)for(let i=0;i<=N;i++){const a=i/N*Math.PI*2,r=shapeRadius(a,p),idx=(j*(N+1)+i)*3;positions[idx]=Math.cos(a)*r*w*rings[j][0];positions[idx+1]=Math.sin(a)*r*h*rings[j][0];positions[idx+2]=rings[j][1];}geometry.attributes.position.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere();}
function mesh(g,m,parent=pet){const o=new THREE.Mesh(g,m);o.castShadow=true;parent.add(o);return o;}
const legs=[],feet=[];for(const sign of [-1,1]){const leg=mesh(new THREE.CapsuleGeometry(.075,1,6,10),material),foot=mesh(new THREE.SphereGeometry(1,20,12),material);legs.push(leg);feet.push(foot);foot.scale.set(.20,.095,.17);}
const eyes=[];for(const sign of [-1,1]){const eye=new THREE.Group();pet.add(eye);const eyeball=mesh(new THREE.SphereGeometry(1,32,24),white,eye);const pupil=mesh(new THREE.SphereGeometry(1,24,16),black,eye);const glint=mesh(new THREE.SphereGeometry(.025,12,8),white,eye);eyeball.scale.set(.205,.265,.095);pupil.scale.set(.077,.126,.035);pupil.position.set(-sign*.035,-.005,.087);glint.position.set(-sign*.035-.02,.044,.12);eyes.push(eye);}
// A small flat tail follows the right body edge and retains its own fixed depth.
const tailShape=new THREE.Shape();tailShape.moveTo(0,.12);tailShape.quadraticCurveTo(.15,-.12,.35,-.2);tailShape.quadraticCurveTo(.12,-.22,-.05,-.08);tailShape.closePath();
const tail=mesh(new THREE.ExtrudeGeometry(tailShape,{depth:.11,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.035,bevelThickness:.035,curveSegments:16}),material);tail.position.z=-.12;
let last=performance.now(),elapsed=0,nextBlink=2.3,blinkStart=-10;
function resize(){const w=viewport.clientWidth,h=viewport.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}new ResizeObserver(resize).observe(viewport);resize();
function markView(name){document.querySelectorAll('[data-view]').forEach(b=>{const on=b.dataset.view===name;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{yawTarget=b.dataset.view==='side'?Math.PI/2:b.dataset.view==='three'?.65:0;pitchTarget=b.dataset.view==='front'?0:.1;markView(b.dataset.view);});
let drag=null;canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';});canvas.addEventListener('pointermove',e=>{if(!drag)return;yawTarget-=(e.clientX-drag.x)*.009;pitchTarget=THREE.MathUtils.clamp(pitchTarget+(e.clientY-drag.y)*.006,-.4,.65);drag={x:e.clientX,y:e.clientY};markView('');});function stop(){drag=null;canvas.style.cursor='grab';}canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);canvas.style.cursor='grab';canvas.addEventListener('wheel',e=>{e.preventDefault();distanceTarget=THREE.MathUtils.clamp(distanceTarget+e.deltaY*.006,6.8,13);},{passive:false});
function frame(now){requestAnimationFrame(frame);const dt=Math.min((now-last)/1000,.05);last=now;elapsed+=dt;const mix=1-Math.exp(-7*dt);let changed=false;for(const k in current){if(Math.abs(current[k]-target[k])>.00001){current[k]+=(target[k]-current[k])*mix;changed=true;}}material.color.lerp(colorTarget,mix);if(changed||!geometry.boundingSphere)updateBody();
 const bottom=-shapeRadius(-Math.PI/2,current)*1.12*current.height;
 const breath=motion?Math.sin(elapsed*1.9)*.012:0;
 body.position.y=.22+current.leg-bottom+breath;
 for(let i=0;i<2;i++){const sign=i===0?-1:1;const x=sign*.39*current.width;const start=.20+current.leg+.08;legs[i].position.set(x,(.18+start)/2,0);legs[i].scale.set(1,(start-.18)/1.15,1);feet[i].position.set(x-sign*.035,.18,.08);}
 // Breathing translates the slab; z extent never changes, including during animation.
 tail.position.set(shapeRadius(-.15,current)*1.21*current.width*.94,body.position.y-.24*current.height,-.12);
 if(motion&&elapsed>nextBlink){blinkStart=elapsed;nextBlink=elapsed+3+Math.random()*3;}const bt=elapsed-blinkStart;const blink=motion&&bt<.22?1-Math.sin(bt/.22*Math.PI)*.94:1;
 for(let i=0;i<2;i++){eyes[i].position.set((i?1:-1)*.235*current.width,body.position.y+.13*current.height,D/2+.045);eyes[i].scale.y=(.65+current.eyes*.5)*blink;}
 yaw+=(yawTarget-yaw)*mix;pitch+=(pitchTarget-pitch)*mix;distance+=(distanceTarget-distance)*mix;
 const focus=new THREE.Vector3(0,1.8,0);camera.position.set(Math.sin(yaw)*Math.cos(pitch)*distance,focus.y+Math.sin(pitch)*distance,Math.cos(yaw)*Math.cos(pitch)*distance);camera.lookAt(focus);renderer.render(scene,camera);
 $('#loading').hidden=true;
}
requestAnimationFrame(frame);
$('#download').onclick=()=>{const a=document.createElement('a');a.download='我的花瓣宠物.png';a.href=canvas.toDataURL('image/png');a.click();$('#status').textContent='已保存当前视角的宠物图片';};
// Read-only diagnostics used for geometry verification.
window.petDemo={snapshot:()=>({target:{...target},current:{...current},bodyDepth:D,minZ:Math.min(...positions.filter((_,i)=>i%3===2)),maxZ:Math.max(...positions.filter((_,i)=>i%3===2)),vertices:positions.length/3,motion,renderCalls:renderer.info.render.calls})};
