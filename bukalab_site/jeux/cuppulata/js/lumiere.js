// Ombres portées physiques : nettes au contact, douces sous les hautes branches (le soleil a un diamètre apparent de 0,53°).
import * as THREE from 'three';
import { U } from './plants.js';
const C = THREE.ShaderChunk; C.common = 'uniform float uFr;\n' + C.common;
const S = C.shadowmap_pars_fragment, a = S.indexOf('float getShadow('), b = S.indexOf('vec2 cubeToUV(');
C.shadowmap_pars_fragment = S.slice(0, a) + `float shz(sampler2D m,vec2 u){return unpackRGBAToDepth(textureLod(m,u,0.));}
float getShadow(sampler2D shadowMap,vec2 shadowMapSize,float shadowBias,float shadowRadius,vec4 shadowCoord){
vec3 c=shadowCoord.xyz/shadowCoord.w;c.z+=shadowBias;if(c.x<0.||c.x>1.||c.y<0.||c.y>1.||c.z>1.)return 1.;
vec2 px=1./shadowMapSize;float n=fract(52.9829189*fract(dot(gl_FragCoord.xy+uFr*5.588238,vec2(.06711056,.00583715)))),an=n*6.2831853,zb=0.,nb=0.;
for(int i=0;i<5;i++){float f=float(i),t=an+f*2.39996;float z=shz(shadowMap,c.xy+vec2(cos(t),sin(t))*sqrt((f+.5)*.2)*6.*px);if(z<c.z){zb+=z;nb+=1.;}}
if(nb<.5)return 1.;if(nb>4.5)return 0.;
float r=clamp((c.z-zb/nb)*62.,.8,8.),s=0.;for(int i=0;i<8;i++){float f=float(i),t=an+f*2.39996;s+=step(c.z,shz(shadowMap,c.xy+vec2(cos(t),sin(t))*sqrt((f+n)*.125)*r*px));}
return s*.125;}
` + S.slice(b);
THREE.Material.prototype.onBeforeCompile = function (s) { s.uniforms.uFr = U.uFr; };
