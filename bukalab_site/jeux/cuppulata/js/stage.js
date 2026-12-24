// Ciel, course réelle du soleil (42,2° N), saisons, ombres et rendu final (bloom, rayons, profondeur de champ).
import * as THREE from 'three';
import { clamp, lerp, smooth, fbm2, TAU } from './util.js';
import { U, build, florules } from './plants.js';
import { Herbs } from './herbs.js';
import { Fleurs } from './fleurs.js';
import * as W from './world.js';
import * as CULL from './cull.js';
import './lumiere.js';

const C = (r, g, b) => new THREE.Color(r, g, b), D2R = Math.PI / 180;
export function sunDir(decl, hour, out = new THREE.Vector3()) { // x = est, z = sud
  const la = 42.2 * D2R, d = decl * D2R, h = (hour - 12) * 15 * D2R, sy = Math.sin(la) * Math.sin(d) + Math.cos(la) * Math.cos(d) * Math.cos(h);
  return out.set(-Math.cos(d) * Math.sin(h), sy, Math.sin(la) * Math.cos(d) * Math.cos(h) - Math.cos(la) * Math.sin(d));
}

// ---------- saisons ----------
const S = (grassA, grassB, green, leaf, h, flowers, litter) => ({ grassA: C(...grassA), grassB: C(...grassB), green: C(...green), leaf: C(...leaf), h, flowers, litter });
export const SEASONS = {
  mars: S([.07, .13, .03], [.3, .42, .1], [.13, .19, .05], [.95, 1, .9], .85, .55, .7),
  mai: S([.06, .14, .03], [.34, .5, .11], [.12, .2, .045], [1.06, 1.12, .92], 1.2, 1, .45),
  juin: S([.12, .15, .04], [.5, .5, .16], [.19, .2, .06], [1.02, 1.02, .88], 1.15, .6, .5),
  juillet: S([.24, .17, .06], [.72, .55, .24], [.33, .26, .11], [.98, .93, .78], 1, .3, .7),
  aout: S([.28, .18, .07], [.78, .56, .26], [.37, .27, .13], [.98, .89, .72], .9, .2, .9),
  septembre: S([.15, .16, .05], [.5, .48, .16], [.21, .21, .07], [.95, .95, .82], .8, .4, 1),
  novembre: S([.1, .12, .035], [.38, .37, .12], [.17, .16, .055], [.98, .88, .7], .7, 0, 1.6),
};

const skyFrag = `varying vec3 vD;uniform vec3 uTop,uHor,uSunCol,uSunDir;uniform float uCl,uTime,uSmoke,uTh;uniform sampler2D uN;
void main(){vec3 d=normalize(vD);float h=max(d.y,0.);float s=max(dot(d,uSunDir),0.);vec3 c=mix(uHor,uTop,pow(smoothstep(0.,.62,h),.62));
c+=uSunCol*(pow(s,6.)*.12+pow(s,48.)*.32+pow(s,900.)*8.+smoothstep(.99955,.9998,s)*34.);
vec2 p=d.xz/(h+.16);float a=texture2D(uN,p*.085+uTime*.0011).r,b=texture2D(uN,p*.21-uTime*.0016).r,e=texture2D(uN,p*.52).r;float k=smoothstep(.62-uCl*.5,.95-uCl*.34,a*.62+b*.28+e*.12)*smoothstep(.02,.2,h);
vec3 lit=mix(uHor*.9,vec3(1.)*(.28+uSunCol*.62),smoothstep(.2,.9,1.-a*.6+s*.25));c=mix(c,lit+uSunCol*pow(s,14.)*.8,k*.86);
c=mix(c,vec3(.36,.2,.1)*(.35+uSunCol*.35+pow(s,10.)*uSunCol*.8),uSmoke*smoothstep(.75,0.,h)*.95);c=mix(c,vec3(.012,.006,.04),uTh);gl_FragColor=vec4(c,1.);}`;

export function createStage(canvas) {
  const Q = { grass: 17000, near: 10500, flowers: 15500, litter: 7000, sc: 1, set: false };
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.info.autoReset = false; renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(52, 1, .3, 1500); scene.fog = new THREE.FogExp2(0xffffff, .006);
  const sun = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.00012; sun.shadow.normalBias = .07; sun.shadow.radius = 2.2;
  Object.assign(sun.shadow.camera, { left: -56, right: 56, top: 56, bottom: -56, near: 1, far: 460 }); scene.add(sun, sun.target, hemi);
  const plants = build(scene, Q); plants.herbs = new Herbs(scene); plants.fleurs = new Fleurs(scene, Q.flowers);

  const su = { uTop: { value: C(0, 0, 0) }, uHor: { value: C(0, 0, 0) }, uSunCol: { value: C(0, 0, 0) }, uSunDir: U.uSunD, uCl: { value: .3 }, uTime: U.uT, uSmoke: { value: 0 }, uN: U.uNoise, uTh: U.uTh };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 40, 24), new THREE.ShaderMaterial({ uniforms: su, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position.z=gl_Position.w*.9999999;}', fragmentShader: skyFrag })); sky.frustumCulled = false; sky.renderOrder = 12; scene.add(sky);
  // crêtes corses en plans successifs, mer à l'ouest
  const ridges = [[950, 250, 2.2, .8], [760, 150, 3.7, .6], [560, 74, 6.1, .36]].map(([rad, h, f, haze], n) => {
    const P = [], T = [], I = [], N = 360; for (let i = 0; i <= N; i++) { const a = i / N * TAU, x = Math.cos(a), z = Math.sin(a), west = smooth(-.35, -.8, x), k = Math.max(0, .5 + .62 * fbm2(x * f + 9 * n, z * f + 4, 6) + .22 * Math.abs(fbm2(x * f * 3 + 2, z * f * 3 + n, 4))) * h * (1 - .93 * west) + 8; P.push(x * rad, -40, z * rad, x * rad, k, z * rad); T.push(0, k / h, 1, k / h); if (i < N) I.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...su, uHaze: { value: haze }, uAmb: { value: 1 } }, side: THREE.DoubleSide, vertexShader: `varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position.z=gl_Position.w*${(.999997 - n * .000003).toFixed(6)};}`, fragmentShader: `varying vec3 vP;uniform vec3 uTop,uHor,uSunCol,uSunDir;uniform float uHaze,uSmoke,uTh;uniform sampler2D uN;void main(){vec3 d=normalize(vP);float a=atan(vP.z,vP.x);float n=texture2D(uN,vec2(a*3.,vP.y*.0065+a*.6)).r,m=texture2D(uN,vec2(a*9.,vP.y*.02-a)).r;float li=smoothstep(.35,.75,n*.65+m*.35+dot(normalize(uSunDir.xz),-d.xz)*.16);vec3 rock=mix(vec3(.05,.085,.075),vec3(.3,.29,.25),li)*(uSunCol*.75+uTop*.5);float hz=clamp(uHaze+.32*smoothstep(90.,-10.,vP.y),0.,1.);vec3 c=mix(rock,mix(uHor,uTop,.22)+uSunCol*pow(max(dot(d,uSunDir),0.),8.)*.18,hz);c=mix(c,vec3(.36,.2,.1)*(.35+uSunCol*.35),uSmoke*.8);c=mix(c,vec3(.03,.012,.07)*(1.-hz*.5),uTh);gl_FragColor=vec4(c,1.);}` })); m.frustumCulled = false; m.renderOrder = 10 - n; scene.add(m); return m;
  });

  // ---------- rendu final ----------
  // La scène est calculée à une finesse variable (Q.sc), puis reconstruite d'image en image à la pleine résolution de l'écran.
  const fsq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), fcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsc = new THREE.Scene(); fsq.frustumCulled = false; fsc.add(fsq);
  const V = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', sm = (u, f) => { for (const k in u) u[k] = { value: u[k] }; return new THREE.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: 'varying vec2 v;' + f, depthTest: false, depthWrite: false }); }, v2 = () => new THREE.Vector2(), v3 = () => new THREE.Vector3();
  const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, ...o }); let A, P, B = [], G, H = [];
  const TM = 'float L(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}vec3 itm(vec3 c){return c/max(2e-3,1.-L(c));}';
  // 1. couleur compressée, assombrie par l'occlusion de contact et par les petites ombres que la carte d'ombres ne voit pas ; profondeur en alpha
  const pre = sm({ t: null, dp: null, px: v2(), p0: 1, p1: 1, po: v2(), fr: 0, aok: 1, sd: v3(), sk: 0 }, TM + `uniform sampler2D t,dp;uniform vec2 px,po;uniform float p0,p1,fr,aok,sk;uniform vec3 sd;
float lz(vec2 q){float z=texture2D(dp,q).r;return 450./(1500.-z*1499.7);}
vec3 vp(vec2 q){float z=lz(q);return vec3((q*2.-1.+po)*vec2(1./p0,1./p1)*z,-z);}
float ig(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec3 c=clamp(texture2D(t,v).rgb,vec3(0.),vec3(64.));vec3 P=vp(v);float z=-P.z,k=1.;if(aok>0.&&z<200.){
vec3 a1=vp(v+vec2(px.x,0.)),a0=vp(v-vec2(px.x,0.)),b1=vp(v+vec2(0.,px.y)),b0=vp(v-vec2(0.,px.y));vec3 dx=abs(a1.z-P.z)<abs(P.z-a0.z)?a1-P:P-a0,dy=abs(b1.z-P.z)<abs(P.z-b0.z)?b1-P:P-b0;vec3 N=normalize(cross(dx,dy));if(dot(N,P)>0.)N=-N;
float R=2.6,rp=min(R*p1*.5/z/px.y,80.),n=ig(gl_FragCoord.xy+fr*5.588238);if(rp>1.5){float an=n*6.2832,ra=ig(gl_FragCoord.yx*1.37+fr*3.13),s=0.;
for(int i=0;i<7;i++){float f=(float(i)+ra)/7.,a=an+float(i)*2.39996;vec3 q=vp(v+vec2(cos(a),sin(a))*f*rp*px)-P;float qq=dot(q,q);s+=max(0.,dot(q,N)-.012*z)/(qq+.03*R*R)*smoothstep(R*R*1.6,R*R*.5,qq);}
k=mix(1.,mix(clamp(1.-s/7.*R*1.45,0.,1.),1.,smoothstep(70.,200.,z)),aok);}
if(sk>0.&&z<55.){float o=0.,Ls=min(1.5,z*.13);for(int i=0;i<7;i++){vec3 q=P+N*.004*z+sd*Ls*(float(i)+n+.15)/7.;vec2 u=(q.xy*vec2(p0,p1)/-q.z-po)*.5+.5;float dz=-q.z-lz(u);if(dz>.006*z&&dz<.55)o=max(o,1.-float(i)*.09);}k*=1.-o*sk*smoothstep(55.,30.,z);}}
c*=k;gl_FragColor=vec4(c/(1.+L(c)),z);}`);
  // 2. accumulation temporelle et montée à la pleine résolution
  const taa = sm({ t: null, hi: null, rs: v2(), os: v2(), jit: v2(), M: new THREE.Matrix4(), k: 0, tr: 1.6, mv: 0, p0: 1, p1: 1, po: v2(), tc: v3(), td: v3() }, `uniform sampler2D t,hi;uniform vec2 rs,os,jit,po;uniform mat4 M;uniform float k,tr,mv,p0,p1;uniform vec3 tc,td;
vec3 Y(vec3 c){return vec3(.25*c.r+.5*c.g+.25*c.b,.5*c.r-.5*c.b,-.25*c.r+.5*c.g-.25*c.b);}vec3 RG(vec3 y){return vec3(y.x+y.y-y.z,y.x+y.z,y.x-y.y-y.z);}
vec3 hist(vec2 uv){vec2 px=1./os,sp=uv*os,tp=floor(sp-.5)+.5,f=sp-tp;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2,c12=(tp+w2/w12)*px,c0=(tp-1.)*px,c3=(tp+2.)*px;
vec3 r=texture2D(hi,vec2(c12.x,c0.y)).rgb*(w12.x*w0.y)+texture2D(hi,vec2(c0.x,c12.y)).rgb*(w0.x*w12.y)+texture2D(hi,c12).rgb*(w12.x*w12.y)+texture2D(hi,vec2(c3.x,c12.y)).rgb*(w3.x*w12.y)+texture2D(hi,vec2(c12.x,c3.y)).rgb*(w12.x*w3.y);
return clamp(r/(w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y),vec3(0.),vec3(.998));}
void main(){vec2 c=(v-jit)*rs,i0=floor(c)+.5;float up=os.x/rs.x,ws=0.,wm=0.,wb=0.,zc=1e9;vec3 a0=vec3(0.),ab=vec3(0.),m1=vec3(0.),m2=vec3(0.);
for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 p=i0+vec2(float(i),float(j)),d=p-c;vec4 s=texture2D(t,p/rs);float q=dot(d,d),w=exp(-2.29*q*up*up),b=exp(-2.29*q);a0+=s.rgb*w;ws+=w;wm=max(wm,w);ab+=s.rgb*b;wb+=b;vec3 y=Y(s.rgb);m1+=y;m2+=y*y;zc=min(zc,s.a);}
m1/=9.;m2/=9.;vec3 sd=sqrt(max(m2-m1*m1,vec3(0.)));ab/=wb;a0=mix(ab,a0/max(ws,1e-4),clamp(wm*4.,0.,1.));
vec3 P=vec3((v*2.-1.+po)/vec2(p0,p1)*zc,-zc);float mo=smoothstep(tr,tr*.6,distance(P,tc));P-=td*mo;vec4 q=M*vec4(P,1.);vec2 pu=q.xy/q.w*.5+.5;
if(k<.5||pu.x<0.||pu.y<0.||pu.x>1.||pu.y>1.){gl_FragColor=vec4(ab,1.);return;}
vec3 h=clamp(RG(clamp(Y(hist(pu)),m1-sd*1.25,m1+sd*1.25)),vec3(0.),vec3(.998));float a=.012+.13*wm;a=max(a,clamp(length((pu-v)*os)*.004,0.,.2)*(.3+.7*wm));a=max(a,mo*mv*.12*(.3+.7*wm));
gl_FragColor=vec4(mix(h,a0,a),1.);}`);
  const fx = { taa: true, ao: true, tr: 1.6 }, pfo = new THREE.Vector3(), HAL = [...Array(32)].map((_, i) => { const h = (b, n) => { let f = 1, r = 0; for (n++; n > 0; n = Math.floor(n / b)) { f /= b; r += f * (n % b); } return r; }; return [h(2, i) - .5, h(3, i) - .5]; }), VP = new THREE.Matrix4(), PV = new THREE.Matrix4(), pcp = new THREE.Vector3(); let fr = 0, hw = 0, hk = 0;
  const down = sm({ t: null, px: v2(), th: 0 }, TM + `uniform sampler2D t;uniform vec2 px;uniform float th;vec3 s(vec2 o){vec3 c=texture2D(t,v+o*px).rgb;if(th>0.)c=itm(c);c=min(c,vec3(12.));return th>0.?c*smoothstep(th,th+1.2,max(c.r,max(c.g,c.b))):c;}void main(){vec3 c=s(vec2(0.))*4.+s(vec2(1.,1.))+s(vec2(-1.,1.))+s(vec2(1.,-1.))+s(vec2(-1.,-1.));gl_FragColor=vec4(c/8.,1.);}`);
  const upm = sm({ t: null, px: v2() }, `uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);c+=texture2D(t,v+px*vec2(-1.,0.)).rgb*2.+texture2D(t,v+px*vec2(1.,0.)).rgb*2.+texture2D(t,v+px*vec2(0.,1.)).rgb*2.+texture2D(t,v+px*vec2(0.,-1.)).rgb*2.+texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+px*vec2(1.,-1.)).rgb+texture2D(t,v+px*vec2(-1.,1.)).rgb;gl_FragColor=vec4(c/12.,1.);}`); upm.blending = THREE.AdditiveBlending; upm.transparent = true;
  const ray = sm({ t: null, dp: null, sp: v2(), k: 0 }, TM + `uniform sampler2D t,dp;uniform vec2 sp;uniform float k;float ig(vec2 p){return fract(52.98*fract(dot(p,vec2(.0671,.00583))));}void main(){vec3 c=vec3(0.);vec2 d=(sp-v)*.92/22.;vec2 p=v+d*ig(gl_FragCoord.xy);float w=1.;if(k>.002)for(int i=0;i<22;i++){vec2 q=clamp(p,0.,1.);float s=step(1350.,texture2D(dp,q).a);c+=s*w*min(itm(texture2D(t,q).rgb),vec3(2.2));w*=.94;p+=d;}float f=smoothstep(1.15,.0,length((v-sp)*vec2(1.5,1.)));gl_FragColor=vec4(c/22.*k*f,1.);}`);
  // 3. netteté, halo, développement
  const fin = sm({ t: null, dp: null, bl: null, gr: null, px: v2(), foc: 7, ap: 0, ex: 1, time: 0, hot: 0, cold: 0, hurt: 0, dark: 0, tint: C(1, 1, 1), sat: 1.04, heat: 0, th: 0, sh: 1, cl: .22 }, TM + `uniform sampler2D t,dp,bl,gr;uniform vec2 px;uniform float foc,ap,ex,time,hot,cold,hurt,dark,sat,heat,th,sh,cl;uniform vec3 tint;
float coc(float d){return clamp(.9*(1.-foc/d)*smoothstep(foc*2.,foc*14.,d),0.,1.)*ap;}
float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 T(vec2 u){return sqrt(max(texture2D(t,u).rgb,vec3(0.)));}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 u=v;float hz=max(hot*.6,heat);u+=hz*.0022*vec2(sin(v.y*46.+time*5.)+sin(v.y*91.-time*7.)*.5,cos(v.x*38.+time*4.)*.5);
vec3 e=T(u),b=T(u-vec2(0.,px.y)),d=T(u-vec2(px.x,0.)),f=T(u+vec2(px.x,0.)),h=T(u+vec2(0.,px.y));vec3 mn=min(min(b,d),min(f,h)),mx=max(max(b,d),max(f,h));
vec3 lr=max(-min(mn,e)/(4.*mx+1e-4),(1.-max(mx,e))/(4.*mn-4.-1e-4));float lo=max(-.1875,min(max(lr.r,max(lr.g,lr.b)),0.))*sh;vec3 col=clamp((lo*(b+d+f+h)+e)/(4.*lo+1.),0.,.999);
if(cl>0.){vec2 r=px*5.;vec3 w=(T(u+r*vec2(1.,.4))+T(u+r*vec2(-.4,1.))+T(u+r*vec2(-1.,-.4))+T(u+r*vec2(.4,-1.)))*.25;col=clamp(col+clamp(e-w,-.12,.12)*cl,0.,.999);}
col=itm(col*col);float z=texture2D(dp,u).a,R=coc(z)*7.;
if(R>.6){float a=h2(gl_FragCoord.xy)*6.283,w=1.;for(int i=1;i<14;i++){float q=sqrt(float(i)/14.);a+=2.39996;vec2 o=vec2(cos(a),sin(a))*q*R*px;float k=smoothstep(q*R-1.,q*R+1.,coc(texture2D(dp,u+o).a)*7.);col+=min(itm(texture2D(t,u+o).rgb),vec3(6.))*k;w+=k;}col/=w;}
col+=texture2D(bl,u).rgb*.11+texture2D(gr,u).rgb;vec3 raw=col;col*=ex*tint;
vec2 q=v-.5;float r=dot(q,q);col*=mix(1.,.66,smoothstep(.16,.62,r));
col=mix(col,vec3(dot(col,vec3(.3,.5,.2)))*vec3(.62,.86,1.25),cold*(.18+smoothstep(.04,.42,r)*.62));col=mix(col,col*vec3(1.35,.72,.4)+vec3(.1,.02,0.),hot*(.12+smoothstep(.05,.42,r)*.8));col=mix(col,vec3(.42,.02,.01),hurt*smoothstep(.02,.45,r));
float l=dot(col,vec3(.2126,.7152,.0722));col=max(mix(vec3(l),col,sat),0.);col=aces(col);col=mix(col,clamp(raw,0.,1.)*mix(1.,.7,smoothstep(.12,.62,r)),th);col=pow(col,vec3(1./2.2));col=mix(col,col*col*(3.-2.*col),.2);col+=(h2(gl_FragCoord.xy+fract(time)*61.)-.5)*.011;gl_FragColor=vec4(col*(1.-dark),1.);}`); fin.uniforms.time = U.uT; fin.uniforms.th = U.uTh;
  const draw = (m, t) => { fsq.material = m; renderer.setRenderTarget(t); renderer.render(fsc, fcam); };
  let Wd = 2, Ht = 2, Wr = 2, Hr = 2;
  function inner() { A?.dispose(); A?.depthTexture?.dispose(); P?.dispose(); Wr = Math.max(2, Math.round(Wd * Q.sc)); Hr = Math.max(2, Math.round(Ht * Q.sc)); A = rt(Wr, Hr, { depthTexture: new THREE.DepthTexture(Wr, Hr, THREE.UnsignedIntType) }); P = rt(Wr, Hr, { depthBuffer: false, minFilter: THREE.LinearFilter }); }
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, pr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.4e6 / (w * h))); renderer.setPixelRatio(1); renderer.setSize(Math.round(w * pr), Math.round(h * pr), false); camera.aspect = w / h; camera.updateProjectionMatrix(); Wd = Math.max(2, Math.round(w * pr)); Ht = Math.max(2, Math.round(h * pr)); if (!Q.set) Q.sc = clamp(Math.sqrt(1.6e6 / (Wd * Ht)), .6, 1);
    inner(); B.forEach(b => b.dispose()); G?.dispose(); H.forEach(h => h.dispose()); B = []; for (let i = 1; i < 7; i++) B.push(rt(Math.max(2, Wd >> i), Math.max(2, Ht >> i), { depthBuffer: false })); G = rt(Math.max(2, Wd >> 2), Math.max(2, Ht >> 2), { depthBuffer: false }); H = [rt(Wd, Ht, { depthBuffer: false }), rt(Wd, Ht, { depthBuffer: false })]; hk = 0; CULL.redo();
  }
  /** Change la finesse de calcul sans perdre l'image accumulée. */
  function scale(s) { Q.sc = clamp(s, .45, 1); Q.set = true; inner(); }
  addEventListener('resize', resize); resize();

  // ---------- ambiance ----------
  const st = { decl: 0, hour: 9, cloud: .3, smoke: 0, season: 'mai', rain: 0, dir: new THREE.Vector3(0, 1, 0), day: 1, ray: 1 }, tA = C(0, 0, 0), tB = C(0, 0, 0);
  function setSeason(n) { st.season = n; const s = SEASONS[n]; U.uGrassA.value.copy(s.grassA); U.uGrassB.value.copy(s.grassB); U.uGreen.value.copy(s.green); U.uLeafT.value.copy(s.leaf); U.uGrassH.value = s.h;  plants.litterM.k = Math.min(1, s.litter / 1.6); CULL.redo(); U.uBloom.value = s.flowers; [U.uDry.value, U.uStalk.value] = { mars: [.1, 0], mai: [.1, .8], juin: [.32, 1], juillet: [.72, 1], aout: [.85, .9], septembre: [.45, .5], novembre: [.25, .2] }[n];
    florules(plants, n); plants.herbs.season(n); }
  function light() {
    const d = sunDir(st.decl, st.hour, st.dir), e = Math.asin(d.y) / D2R, hi = smooth(2, 34, e), lo = smooth(-7, 4, e), dim = 1 - st.cloud * .55 * (st.rain ? 1.5 : 1) * smooth(.45, .95, st.cloud); st.day = lo;
    tA.setRGB(1, .46, .2).lerp(tB.setRGB(1, .9, .74), hi); const I = lerp(1.1, 4.5, hi) * smooth(-2.5, 5, e) * dim * (1 - st.smoke * .62); sun.color.copy(tA); if (st.smoke) sun.color.lerp(tB.setRGB(1, .42, .14), st.smoke * .8); sun.intensity = I;
    su.uTop.value.setRGB(.05, .09, .2).lerp(tB.setRGB(.15, .36, .78), hi * .9 + lo * .1).multiplyScalar(lerp(.12, 1, lo)); su.uHor.value.setRGB(.95, .52, .32).lerp(tB.setRGB(.64, .78, .92), hi).multiplyScalar(lerp(.1, .95, lo)); if (st.cloud > .6) { const k = smooth(.6, 1, st.cloud); su.uTop.value.lerp(tB.setRGB(.36, .4, .46).multiplyScalar(lo), k); su.uHor.value.lerp(tB.setRGB(.6, .62, .64).multiplyScalar(lo), k); }
    su.uSunCol.value.copy(sun.color).multiplyScalar(smooth(-5, 3, e) * dim); su.uCl.value = st.cloud; su.uSmoke.value = st.smoke;
    hemi.color.copy(su.uTop.value).lerp(su.uHor.value, .55).lerp(tB.setRGB(1, 1, 1), .25 * lo); hemi.groundColor.setRGB(.3, .24, .14).lerp(sun.color, .2).multiplyScalar(lerp(.2, 1, lo)); hemi.intensity = lerp(1.15, 1.75, hi) * (1 + st.cloud * .25) * (1 - st.smoke * .35);
    scene.fog.color.copy(su.uHor.value).lerp(su.uTop.value, .25).lerp(sun.color, .12 * lo * dim).lerp(tB.setRGB(.36, .2, .1), st.smoke * .85); scene.fog.density = lerp(.0062, .0042, hi) * (1 + st.rain * 1.1) * (1 + st.smoke * 2.4);
    U.uSunD.value.copy(d); U.uSunC.value.copy(sun.color).multiplyScalar(I / 4.5); U.uSkyC.value.copy(su.uHor.value).lerp(su.uTop.value, .5); U.uWet.value = st.rain; U.uTrans.value = .85; fin.uniforms.ex.value = lerp(1.25, .88, hi) * lerp(.8, 1, lo);
  }
  const sp = new THREE.Vector3(), tmp = new THREE.Vector3(), LX = new THREE.Vector3(), LY = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const MM = new THREE.Matrix4(), VR = new THREE.Matrix3();
  function render(dt, focus) {
    renderer.info.reset(); U.uT.value += dt; U.uFr.value = fr % 64; U.uCam.value.copy(camera.position); U.uPl.value.copy(focus); camera.updateMatrixWorld(); camera.getWorldDirection(tmp); U.uCtr.value.copy(focus).addScaledVector(tmp, 34).setY(0); U.uCtn.value.copy(focus).addScaledVector(tmp, 11).setY(0); CULL.view(camera, U.uCtr.value, U.uCtn.value);
    renderer.shadowMap.needsUpdate = fr % 2 === 0; if (fr % 2 === 0) { // une carte d'ombres sur deux images, calée sur la grille de texels
      const d = st.dir.y > .04 ? st.dir : tmp.copy(st.dir).setY(.04).normalize(); sp.copy(focus); camera.getWorldDirection(LX); sp.x += LX.x * 26; sp.z += LX.z * 26; LX.crossVectors(up, d).normalize(); LY.crossVectors(d, LX); const tx = 112 / 2048, a = Math.round(sp.dot(LX) / tx) * tx, b = Math.round(sp.dot(LY) / tx) * tx, c = sp.dot(d); sun.target.position.set(0, 0, 0).addScaledVector(LX, a).addScaledVector(LY, b).addScaledVector(d, c); sun.position.copy(sun.target.position).addScaledVector(d, 230); sun.target.updateMatrixWorld(); CULL.shade(sun.target.position, LX, LY, 57); }
    const j = fx.taa ? HAL[fr % (Q.sc < .7 ? 32 : 16)] : [0, 0], pe = camera.projectionMatrix.elements, jx = j[0] * 2 / Wr, jy = j[1] * 2 / Hr; fr++; pe[8] += jx; pe[9] += jy; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    renderer.setRenderTarget(A); renderer.clear(); renderer.render(scene, camera);
    pe[8] -= jx; pe[9] -= jy; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); VR.setFromMatrix4(camera.matrixWorldInverse);
    { const u = pre.uniforms; u.t.value = A.texture; u.dp.value = A.depthTexture; u.px.value.set(1 / Wr, 1 / Hr); u.p0.value = pe[0]; u.p1.value = pe[5]; u.po.value.set(pe[8], pe[9]); u.fr.value = fr % 64; u.aok.value = fx.ao ? .8 : 0; u.sk.value = fx.ao ? .5 * smooth(.05, .25, st.dir.y) * (1 - smooth(.5, .9, st.cloud)) * (1 - U.uTh.value) : 0; u.sd.value.copy(st.dir).applyMatrix3(VR); draw(pre, P); }
    VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); if (camera.position.distanceTo(pcp) > 14) hk = 0;
    { const u = taa.uniforms; u.t.value = P.texture; u.hi.value = H[1 - hw].texture; u.rs.value.set(Wr, Hr); u.os.value.set(Wd, Ht); u.jit.value.set(j[0] / Wr, j[1] / Hr); u.M.value.copy(MM.multiplyMatrices(PV, camera.matrixWorld)); u.k.value = fx.taa && hk ? 1 : 0; u.p0.value = pe[0]; u.p1.value = pe[5]; u.po.value.set(pe[8], pe[9]); u.tr.value = fx.tr; u.tc.value.copy(focus).applyMatrix4(camera.matrixWorldInverse); tmp.subVectors(focus, pfo); if (tmp.length() > 3) tmp.set(0, 0, 0); u.mv.value = clamp(tmp.length() * 40); u.td.value.copy(tmp).applyMatrix3(VR); pfo.copy(focus); draw(taa, H[hw]); PV.copy(VP); pcp.copy(camera.position); hk = 1; } const C = H[hw].texture; hw = 1 - hw;
    down.uniforms.t.value = C; down.uniforms.th.value = 1.05; down.uniforms.px.value.set(1 / Wd, 1 / Ht); draw(down, B[0]); down.uniforms.th.value = 0; for (let i = 1; i < B.length; i++) { down.uniforms.t.value = B[i - 1].texture; down.uniforms.px.value.set(1 / B[i - 1].width, 1 / B[i - 1].height); draw(down, B[i]); }
    renderer.autoClear = false; for (let i = B.length - 1; i > 0; i--) { upm.uniforms.t.value = B[i].texture; upm.uniforms.px.value.set(1 / B[i].width, 1 / B[i].height); draw(upm, B[i - 1]); } renderer.autoClear = true;
    sp.copy(camera.position).addScaledVector(st.dir, 1000).project(camera); camera.getWorldDirection(tmp); const fa = smooth(-.15, .45, tmp.dot(st.dir)) * smooth(-3, 4, st.dir.y * 57); ray.uniforms.t.value = C; ray.uniforms.dp.value = P.texture; ray.uniforms.sp.value.set(sp.x * .5 + .5, sp.y * .5 + .5); ray.uniforms.k.value = fa * .5 * st.ray * (1 - smooth(.6, .95, st.cloud)); draw(ray, G);
    const f = fin.uniforms; f.t.value = C; f.dp.value = P.texture; f.bl.value = B[0].texture; f.gr.value = G.texture; f.px.value.set(1 / Wd, 1 / Ht); f.foc.value = camera.position.distanceTo(focus); draw(fin, null);
  }
  const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(), eg = new THREE.Mesh(new THREE.CircleGeometry(900, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2a2413 })); eg.position.y = -6; { const k = new THREE.Mesh(sky.geometry, sky.material); k.frustumCulled = false;  es.add(k, eg); } let ert = null;
  function env() { const o = ert; ert = pm.fromScene(es, .04, 1, 1400); scene.environment = ert.texture; o?.dispose(); }
  /** Vue du ciel du maquis entier (orthophoto), éclairée en fin de matinée : fond de la carte de fin d'année. */
  function aerial(N = 1024, R = 150) {
    const rt = new THREE.WebGLRenderTarget(N, N, { type: THREE.FloatType }), cam = new THREE.OrthographicCamera(-R, R, R, -R, 10, 1200); cam.position.set(0, 600, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0);
    const sc = sun.shadow.camera, k = { s: [sc.left, sc.right, sc.top, sc.bottom, sc.far], st: { hour: st.hour, decl: st.decl, cloud: st.cloud, rain: st.rain, smoke: st.smoke }, fog: scene.fog.density, pl: U.uPl.value.clone(), cm: U.uCam.value.clone(), ctr: U.uCtr.value.clone(), th: U.uTh.value, vis: [plants.grass, plants.gras2].map(o => o && o.visible) };
    Object.assign(st, { hour: 10.6, decl: 16, cloud: .08, rain: 0, smoke: 0 }); light(); scene.fog.density = 0; U.uTh.value = 0; U.uPl.value.set(9000, 5000, 0); U.uCam.value.set(9000, 5000, 0); U.uCtr.value.set(0, 0, 0); [plants.grass, plants.gras2].forEach(o => o && (o.visible = false));
    Object.assign(sc, { left: -235, right: 235, top: 235, bottom: -235, far: 1100 }); sc.updateProjectionMatrix(); sun.target.position.set(0, 0, 0); sun.position.copy(st.dir).multiplyScalar(520); sun.target.updateMatrixWorld();
    CULL.view(cam, U.uCtr.value, U.uCtn.value, true); CULL.shade(sun.target.position, new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), 1e4); renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); CULL.redo(); fr += fr % 2; const px = new Float32Array(N * N * 4); renderer.readRenderTargetPixels(rt, 0, 0, N, N, px); renderer.setRenderTarget(null); rt.dispose();
    [sc.left, sc.right, sc.top, sc.bottom, sc.far] = k.s; sc.updateProjectionMatrix(); Object.assign(st, k.st); light(); scene.fog.density = k.fog; U.uTh.value = k.th; U.uPl.value.copy(k.pl); U.uCam.value.copy(k.cm); U.uCtr.value.copy(k.ctr); [plants.grass, plants.gras2].forEach((o, i) => o && (o.visible = k.vis[i]));
    const cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), im = x.createImageData(N, N), ex = fin.uniforms.ex.value * 1.05, A = v => { v *= ex; v = Math.min(1, Math.max(0, (v * (2.51 * v + .03)) / (v * (2.43 * v + .59) + .14))); v = Math.pow(v, 1 / 2.2); return (v + (v * v * (3 - 2 * v) - v) * .22) * 255; };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const s = ((N - 1 - j) * N + i) * 4, o = (j * N + i) * 4; im.data[o] = A(px[s]); im.data[o + 1] = A(px[s + 1]); im.data[o + 2] = A(px[s + 2]); im.data[o + 3] = 255; }
    x.putImageData(im, 0, 0); return cv;
  }
  /** Compile tous les ombrages d'avance et en parallèle, page libre, avant la première image ; o : objets à préparer aussi. */
  async function prepare(extra = [], max = 25000) {
    const t0 = performance.now(), go = (s, c, t) => { try { renderer.compile(s, c, t); } catch (e) { console.warn('préparation', e); } }; renderer.setRenderTarget(A); go(scene, camera);
    const D = new THREE.Scene(), fog = scene.fog, seen = new Set(); scene.traverse(o => { const m = o.customDepthMaterial; if (!m || seen.has(m)) return; seen.add(m); m.side = o.material.side === THREE.DoubleSide ? THREE.DoubleSide : THREE.BackSide; const q = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, m, 1) : new THREE.Mesh(o.geometry, m); D.add(q); });
    const E = new THREE.Scene(); extra.forEach(o => E.add(o)); go(E, camera, scene); scene.fog = null; go(D, camera, scene); // ombres par défaut : une variante par genre d'objet
    const vu = new Set(), om = o => { if (!o.isMesh || !o.castShadow || o.customDepthMaterial || Array.isArray(o.material)) return; const m = o.material, at = m.alphaTest > 0 && m.map ? m.alphaTest : 0, k = [!!o.isInstancedMesh, !!o.instanceColor, !!o.isSkinnedMesh, m.side, at, !!m.map].join(); if (vu.has(k)) return; vu.add(k); const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: m.side === THREE.DoubleSide ? THREE.DoubleSide : m.side === THREE.BackSide ? THREE.FrontSide : THREE.BackSide, map: m.map || null, alphaTest: at }), kids = o.children; o.material = d; o.children = []; go(o, camera, scene); o.material = m; o.children = kids; };
    scene.traverse(om); E.traverse(om); scene.fog = fog;
    for (const m of [pre, taa, down, upm, ray]) { fsq.material = m; go(fsc, fcam); } renderer.setRenderTarget(null); fsq.material = fin; go(fsc, fcam);
    while (performance.now() - t0 < max && !renderer.info.programs.every(p => p.isReady())) await new Promise(r => setTimeout(r, 30));
  }
  return { prepare, env, renderer, scene, camera, sun, hemi, st, fin: fin.uniforms, Q, plants, light, setSeason, render, resize, scale, redo: CULL.redo, aerial, fx, get h() { return Hr; }, get px() { return [Wd, Ht, Wr, Hr]; } };
}
