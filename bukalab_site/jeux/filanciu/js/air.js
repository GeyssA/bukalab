// Atmosphère commune à tous les matériaux : ciel, voile de distance, soleil. Unités : mètres.
// Le ciel est étalonné sur des rapports réels : par temps clair, l'éclairement du ciel vaut 15 à 20 % de celui du soleil.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), C = (r, g, b) => new THREE.Color(r, g, b);
export const U = {
  uSun: { value: V(.5, .7, .3).normalize() }, uSunC: { value: C(3, 2.8, 2.5) }, uSkyC: { value: C(.4, .5, .7) }, uHor: { value: C(.3, .36, .44) }, uGlow: { value: C(.4, .4, .4) }, uZen: { value: C(.05, .11, .3) },
  uDens: { value: 1 / 16000 }, uTime: { value: 0 }, uVert: { value: .5 }, uFume: { value: 0 }, uVent: { value: new THREE.Vector2(3, 1) }, uGris: { value: 0 },
  uNua: { value: Array.from({ length: 14 }, () => new THREE.Vector4(0, 0, 1, 0)) }, uFeu: { value: new THREE.Vector4(0, 0, 0, 0) }, uSol: { value: 1 }, uRas: { value: new THREE.Vector4(0, 0, 5, 0) },
};
export const CIEL = `
uniform vec3 uSun,uSunC,uSkyC,uHor,uGlow,uZen;uniform float uDens,uTime,uVert,uFume,uGris,uSol;uniform vec2 uVent;uniform vec4 uNua[14];uniform vec4 uFeu;
vec3 cielPur(vec3 v){float y=max(v.y,0.),c=max(dot(v,uSun),0.),a=max(dot(normalize(v.xz+1e-5),normalize(uSun.xz+1e-5)),0.);float b=pow(1.-y,2.2);vec3 h=mix(uHor,uGlow,a*a*(.25+.75*b)*(1.-smoothstep(.35,1.,uSun.y)*.7));
 vec3 k=mix(uZen,h,pow(1.-y,3.6)*.92+.08*b);k+=uGlow*(pow(c,5.)*.16+pow(c,28.)*.34)+uSunC*(pow(c,220.)*.09+pow(c,1500.)*.5);return k;}
vec3 voile(vec3 v){float a=max(dot(normalize(v.xz+1e-5),normalize(uSun.xz+1e-5)),0.);return mix(uHor,uGlow,a*a*(1.-smoothstep(.35,1.,uSun.y)*.7))*.94+uGlow*pow(max(dot(v,uSun),0.),8.)*.35;}
vec3 air(vec3 c,vec3 w){vec3 d=w-cameraPosition;float L=length(d);vec3 v=d/max(L,1e-3);float H=1300.,a=abs(v.y)<1e-4?1e-4:v.y;float od=uDens*exp(-max(cameraPosition.y,0.)/H)*(1.-exp(clamp(-L*a/H,-40.,40.)))*H/a;od=clamp(od,0.,30.);
 vec3 T=exp(-od*vec3(.70,1.,1.42));vec3 hz=voile(v);
 if(uFume>0.){float fd=length((cameraPosition+v*min(L,1500.)).xz-uFeu.xy);float k=uFume*(1.-exp(-L/900.))*exp(-fd/1500.);T*=1.-k*.8;hz=mix(hz,vec3(.30,.23,.18)*(.25+uSunC.r*.12),k*.8);}
 return c*T+hz*(1.-T);}
vec2 carte(vec2 p){return (p+vec2(3200.,8000.))/vec2(6400.,11200.);}
float ombreNuage(vec2 p){float s=0.;for(int i=0;i<14;i++){vec4 n=uNua[i];if(n.w<=0.)continue;vec2 q=p-(n.xy-uSun.xz/max(uSun.y,.2)*1150.);float r=length(q)/n.z;s=max(s,(1.-smoothstep(.45,1.15,r))*n.w);}return 1.-s*.66;}
vec3 feuille(vec3 c){c*=c;float l=clamp(dot(c,vec3(.3,.6,.1)),.012,.16);return mix(c,l*vec3(.94,1.12,.46),.78)*1.12+vec3(.004,.007,.002);}`;
// le brouillard de three.js est remplacé par l'atmosphère ci-dessus
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vW;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvW=transpose(mat3(viewMatrix))*(mvPosition.xyz-viewMatrix[3].xyz);\n#endif';
THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\nvarying vec3 vW;\n' + CIEL + '\n#endif';
THREE.ShaderChunk.fog_fragment = '#ifdef USE_FOG\ngl_FragColor.rgb=air(gl_FragColor.rgb,vW);\n#endif';
/** Branche un matériau standard sur l'atmosphère ; edit(sh) permet de modifier son code. */
export function relie(m, edit, cle = '') { m.fog = true; m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); edit?.(sh); }; m.customProgramCacheKey = () => cle + (edit ? edit.toString().length : ''); return m; }

// hauteur du soleil (rad) → soleil direct, zénith, horizon, horizon côté soleil, éclairement du ciel
const TAB = [[-.10, [0, 0, 0], [.010, .018, .055], [.05, .055, .09], [.20, .09, .06], [.045, .055, .10]], [0, [.55, .16, .03], [.022, .045, .13], [.17, .16, .21], [.95, .36, .13], [.17, .17, .25]], [.08, [1.75, .92, .34], [.030, .066, .18], [.24, .24, .28], [.95, .54, .27], [.25, .28, .38]], [.22, [2.65, 1.98, 1.16], [.038, .088, .235], [.275, .31, .36], [.62, .50, .36], [.35, .40, .51]], [.55, [3.12, 2.76, 2.10], [.046, .108, .285], [.30, .36, .43], [.44, .45, .45], [.43, .51, .66]], [1.25, [3.32, 3.06, 2.52], [.050, .118, .31], [.30, .37, .45], [.38, .42, .46], [.46, .55, .71]]];
/** Règle la lumière : hauteur du soleil (rad), azimut (rad, 0 = nord, sens horaire), voile, couverture grise. */
export function soleil(h, az, { dens = 1 / 16000, force = 1, gris = 0, brume = 1 } = {}) {
  U.uSun.value.set(Math.cos(h) * Math.sin(az), Math.sin(h), -Math.cos(h) * Math.cos(az)); let i = 0; while (i < TAB.length - 2 && h > TAB[i + 1][0]) i++; const a = TAB[i], b = TAB[i + 1], t = Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0]))), g = 1 - gris * .82;
  const m = (k, u, f = 1, gr = null) => { const c = a[k].map((v, j) => (v + (b[k][j] - v) * t) * f), l = (c[0] + c[1] + c[2]) / 3; u.value.setRGB(...c.map((v, j) => gr ? v + (l * gr[j] - v) * gris : v)); };
  m(1, U.uSunC, force * g); m(2, U.uZen, 1 + gris * .5, [1.5, 1.6, 1.75]); m(3, U.uHor, brume * (1 - gris * .15), [.98, 1, 1.05]); m(4, U.uGlow, brume * (1 - gris * .45), [1, 1, 1.02]); m(5, U.uSkyC, 1 + gris * .25, [.95, 1, 1.1]); U.uDens.value = dens; U.uGris.value = gris;
}
