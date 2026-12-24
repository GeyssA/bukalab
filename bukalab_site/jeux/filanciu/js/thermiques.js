// L'air chaud rendu visible : une colonne de poussière dorée par ascendance, et des graines qui montent en spirale. En vrai, on ne voit rien ; les milans la sentent.
import * as THREE from 'three';
import { U, CIEL } from './air.js';
import { BASE } from './ciel.js';
const NB = 40, PAR = 110;
export class Thermiques {
  constructor(scene) {
    this.w = { value: new THREE.Vector2() }; const g = new THREE.CylinderGeometry(1, 1, 1, 28, 16, true), i = this.g = new THREE.InstancedBufferGeometry(); i.index = g.index; i.setAttribute('position', g.attributes.position); this.aT = new THREE.InstancedBufferAttribute(new Float32Array(NB * 4), 4); this.aF = new THREE.InstancedBufferAttribute(new Float32Array(NB * 2), 2); i.setAttribute('aT', this.aT); i.setAttribute('aF', this.aF); i.instanceCount = 0;
    const un = { ...U, uW: this.w }, com = `uniform vec2 uW;vec3 colonne(vec4 T,float h){return vec3(T.x+uW.x*h*.16,T.z+h,T.y+uW.y*h*.16);}`;
    this.col = new THREE.Mesh(i, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: un,
      vertexShader: `attribute vec4 aT;attribute vec2 aF;varying vec3 vP,vN;varying float vH,vF,vD,vY;${com}void main(){float y=position.y+.5,H=min(${(BASE - 90).toFixed(1)}-aT.z,760.),h=y*y*H;float R=aT.w*(1.+h/1500.)*(.78+.22*smoothstep(0.,120.,h));vec3 c=colonne(aT,h);vec3 p=c+vec3(position.x*R,0.,position.z*R);vP=p;vN=vec3(position.x,0.,position.z);vH=h;vY=h/H;vF=aF.x;float hc=clamp(cameraPosition.y-aT.z,0.,H);vec3 q=colonne(aT,hc);vD=length(cameraPosition.xz-q.xz)/(aT.w*(1.+hc/1500.));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 vP,vN;varying float vH,vF,vD,vY;${CIEL}
float ha(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float br(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(ha(i),ha(i+vec3(1,0,0)),f.x),mix(ha(i+vec3(0,1,0)),ha(i+vec3(1,1,0)),f.x),f.y),mix(mix(ha(i+vec3(0,0,1)),ha(i+vec3(1,0,1)),f.x),mix(ha(i+vec3(0,1,1)),ha(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){bool de=vD<1.;if(gl_FrontFacing==de)discard;vec3 d=vP-cameraPosition;float L=length(d),c=abs(dot(normalize(vN.xz),normalize(d.xz)));float t=uTime*vF,a=vH*.0042-uTime*.07;mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a));vec2 n=m*normalize(vN.xz);
float s=br(vec3(n*3.2,vH*.0065-t*.030))*.5+br(vec3(n*8.5+3.,vH*.011-t*.050))*.32+br(vec3(n*21.,vH*.021-t*.10))*.18;s=smoothstep(.34,.80,s);
float A=(de?.55*(1.-smoothstep(.75,1.,vD)*.8):pow(c,2.3)*smoothstep(1.,1.5,vD))*(.10+1.05*s)*smoothstep(0.,75.,vH)*(1.-smoothstep(.22,.92,vY))*(1.-smoothstep(2600.,5200.,L))*(.55+.16*vF)*.40;
vec3 k=vec3(1.,.79,.42)*(uSkyC*.45+uSunC*.30);gl_FragColor=vec4(air(k,vP),clamp(A,0.,.62));}` })); this.col.frustumCulled = false; this.col.renderOrder = 4; scene.add(this.col);
    const n = NB * PAR, p = new THREE.BufferGeometry(), s = new Float32Array(n * 4); for (let k = 0; k < n * 4; k++) s[k] = Math.random(); p.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); p.setAttribute('aS', new THREE.BufferAttribute(s, 4)); this.pT = new THREE.BufferAttribute(new Float32Array(n * 4), 4); this.pF = new THREE.BufferAttribute(new Float32Array(n), 1); p.setAttribute('aT', this.pT); p.setAttribute('aF', this.pF);
    this.pts = new THREE.Points(p, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...un, uPx: this.px = { value: 1 } }, vertexShader: `attribute vec4 aT,aS;attribute float aF;uniform float uTime,uPx;varying float vA;${com}void main(){float H=520.,k=fract(aS.y+uTime*aF*1.75/H),h=k*H;vec3 c=colonne(aT,h);float r=aT.w*(1.+h/1500.)*(.5+.5*smoothstep(0.,90.,h))*sqrt(aS.z)*.95,a=aS.x*6.283+uTime*(.22+.25*aS.w);vec4 q=viewMatrix*vec4(c+vec3(cos(a)*r,0.,sin(a)*r),1.);float D=-q.z;vA=smoothstep(0.,.06,k)*(1.-smoothstep(.75,1.,k))*smoothstep(2.,9.,D)*(1.-smoothstep(900.,1700.,D))*step(.01,aF);gl_Position=projectionMatrix*q;gl_PointSize=uPx*clamp((190.+330.*aS.w)/D,1.9,7.);}`, fragmentShader: `varying float vA;uniform vec3 uSunC,uSkyC;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.87,.60)*(uSkyC*.5+uSunC*.36),vA*smoothstep(.5,.18,d)*.92);}` })); this.pts.frustumCulled = false; this.pts.renderOrder = 5; scene.add(this.pts);
  }
  /** Recopie les ascendances du moment. */
  regle(v) { const T = v.th.slice(0, NB); this.w.value.copy(v.w); T.forEach((t, i) => { this.aT.setXYZW(i, t.x, t.z, t.g, t.r); this.aF.setXY(i, t.w, t.ph); }); this.g.instanceCount = T.length; this.aT.needsUpdate = this.aF.needsUpdate = true; for (let i = 0; i < NB * PAR; i++) { const t = T[i / PAR | 0]; this.pF.setX(i, t ? t.w : 0); if (t) this.pT.setXYZW(i, t.x, t.z, t.g, t.r); } this.pT.needsUpdate = this.pF.needsUpdate = true; }
}
