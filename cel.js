import * as THREE from 'three';

// Anti-alias only the band boundary (about one screen pixel), preserving flat colors.
export function createCelMaterial(color,kind='body',light=new THREE.Vector3(-.5,.8,1),contrast=.5){
 if(['eye','pupil','ink','mark'].includes(kind))return new THREE.MeshBasicMaterial({color});
 return new THREE.ShaderMaterial({uniforms:{uBase:{value:new THREE.Color(color)},uLight:{value:light.clone().normalize()},uContrast:{value:contrast}},extensions:{derivatives:true},toneMapped:false,
 vertexShader:`varying vec3 vWorldNormal;
 void main(){vWorldNormal=(vec4(normalMatrix*normal,0.0)*viewMatrix).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
 fragmentShader:`uniform vec3 uBase;uniform vec3 uLight;uniform float uContrast;varying vec3 vWorldNormal;
 void main(){vec3 n=normalize(vWorldNormal);float d=dot(n,normalize(uLight));float aa=max(fwidth(d)*1.2,.0015);
 vec3 deep=uBase*(.45-uContrast*.32)*vec3(.88,.96,1.06);
 vec3 shadow=uBase*(.76-uContrast*.34)*vec3(.94,.99,1.03);
 vec3 ink=mix(deep,shadow,smoothstep(-.18-aa,-.18+aa,d));ink=mix(ink,uBase,smoothstep(.4-aa,.4+aa,d));
 float topAA=max(fwidth(n.y)*1.2,.0015);float top=smoothstep(.64-topAA,.64+topAA,n.y)*smoothstep(.4-aa,.4+aa,d);
 ink=mix(ink,mix(uBase,vec3(1.),.14),top);gl_FragColor=vec4(ink,1.);
 #include <colorspace_fragment>
 }`});
}

export function cleanContour(points,epsilon=.00025){
 const out=[];for(const p of points)if(!out.length||p.distanceTo(out[out.length-1])>epsilon)out.push(p.clone());
 if(out.length>1&&out[0].distanceTo(out[out.length-1])<=epsilon)out.pop();
 // Remove the tiny export segments at path joins before computing a bevel.
 let changed=true;while(changed&&out.length>3){changed=false;for(let i=0;i<out.length;i++){const a=out[(i+out.length-1)%out.length],b=out[i],c=out[(i+1)%out.length];const area=Math.abs((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x));if(area/(a.distanceTo(c)||1)<epsilon*.15){out.splice(i,1);changed=true;break;}}}return out;
}

// Smooth across duplicate side/bevel vertices, but keep front/back cap normals planar.
export function smoothExtrusionNormals(g,creaseAngle=Math.PI/2.5){
 const p=g.attributes.position,n=g.attributes.normal,buckets=new Map(),side=[];const q=100000;
 for(let i=0;i<p.count;i++){if(Math.abs(n.getZ(i))>.99999)continue;const key=`${Math.round(p.getX(i)*q)},${Math.round(p.getY(i)*q)},${Math.round(p.getZ(i)*q)}`;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(i);side.push([i,key]);}
 const original=new Float32Array(n.array),cos=Math.cos(creaseAngle),a=new THREE.Vector3(),b=new THREE.Vector3(),sum=new THREE.Vector3();
 for(const [i,key] of side){a.fromArray(original,i*3);sum.set(0,0,0);for(const j of buckets.get(key)){b.fromArray(original,j*3);if(a.dot(b)>=cos)sum.add(b);}sum.normalize();if(sum.lengthSq()>.5)n.setXYZ(i,sum.x,sum.y,sum.z);}n.needsUpdate=true;return g;
}
