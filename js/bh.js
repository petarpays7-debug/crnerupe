/* =========================================================
   CRNE RUPE — renderer crne rupe (WebGL2)
   Praćenje zraka svjetlosti u Schwarzschildovoj metrici:
   x'' = -3/2 · h² · x / r⁵  (Rs = 1) daje točne putanje fotona.
   Akrecijski disk s relativističkim Dopplerom i gravitacijskim
   crvenim pomakom, mlazovi, zvijezda pratilica, leća u prolazu,
   aberacija za promatrača u slobodnom padu, bloom, ACES.
   Sve se crta u kodu — nema slika ni modela.
   ========================================================= */
(function () {
  'use strict';

  const VS = `#version 300 es
layout(location=0) in vec2 aP;
out vec2 vUv;
void main(){ vUv = aP*0.5+0.5; gl_Position = vec4(aP,0.,1.); }`;

  const NOISE = `
float hash13(vec3 p3){ p3 = fract(p3*.1031); p3 += dot(p3, p3.zyx+31.32); return fract((p3.x+p3.y)*p3.z); }
vec3 hash33(vec3 p3){ p3 = fract(p3*vec3(.1031,.1030,.0973)); p3 += dot(p3, p3.yxz+33.33); return fract((p3.xxy+p3.yxx)*p3.zyx); }
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
float vnoise(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(hash13(i),hash13(i+vec3(1,0,0)),f.x), mix(hash13(i+vec3(0,1,0)),hash13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash13(i+vec3(0,0,1)),hash13(i+vec3(1,0,1)),f.x), mix(hash13(i+vec3(0,1,1)),hash13(i+vec3(1,1,1)),f.x),f.y), f.z);
}
float fbm5(vec3 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*vnoise(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=.5; } return s; }
float fbm3(vec3 p){ float a=.5, s=0.; for(int i=0;i<3;i++){ s+=a*vnoise(p); p=p*2.07+vec3(1.7,9.2,3.1); a*=.5; } return s; }
`;


  const NOISE_TEX = `
  precision highp sampler3D;
  uniform sampler3D uNoise;
  float hash13(vec3 p3){ p3 = fract(p3*.1031); p3 += dot(p3, p3.zyx+31.32); return fract((p3.x+p3.y)*p3.z); }
  vec3 hash33(vec3 p3){ p3 = fract(p3*vec3(.1031,.1030,.0973)); p3 += dot(p3, p3.yxz+33.33); return fract((p3.xxy+p3.yxx)*p3.zyx); }
  float vnoise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.-2.*f); return texture(uNoise, (i + f + 0.5)*(1./64.)).r; }
  float fbm5(vec3 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*vnoise(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=.5; } return s; }
  float fbm3(vec3 p){ float a=.5, s=0.; for(int i=0;i<3;i++){ s+=a*vnoise(p); p=p*2.07+vec3(1.7,9.2,3.1); a*=.5; } return s; }
  `;

  // približna boja crnog tijela (K → linearni RGB, najjača komponenta ≈ 1)
  const BB = `
vec3 blackbody(float t){
  t = clamp(t, 900., 40000.) / 100.;
  vec3 c;
  c.r = t <= 66. ? 1. : clamp(1.29293618606*pow(t-60., -0.1332047592), 0., 1.);
  c.g = t <= 66. ? clamp(0.39008157876*log(t) - 0.63184144378, 0., 1.) : clamp(1.12989086089*pow(t-60., -0.0755148492), 0., 1.);
  c.b = t >= 66. ? 1. : (t <= 19. ? 0. : clamp(0.54320678911*log(t-10.) - 1.19625408914, 0., 1.));
  return pow(c, vec3(2.2));
}
`;

  /* ---------- pečenje neba u kocku (difuzni dio: Mliječna staza, maglice, središte galaksije) ---------- */
  const SKYBAKE_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform int uFace; uniform int uKind; uniform vec3 uGalN; uniform vec3 uGalC;
${NOISE}
vec3 faceDir(int f, vec2 uv){
  vec2 c = uv*2.-1.;
  if(f==0) return normalize(vec3(1., -c.y, -c.x));
  if(f==1) return normalize(vec3(-1., -c.y, c.x));
  if(f==2) return normalize(vec3(c.x, 1., c.y));
  if(f==3) return normalize(vec3(c.x, -1., -c.y));
  if(f==4) return normalize(vec3(c.x, -c.y, 1.));
  return normalize(vec3(-c.x, -c.y, -1.));
}
vec3 milkyWay(vec3 d){
  float lat = dot(d, uGalN);
  float cc = dot(d, uGalC);
  float bulge = exp(-(1.-cc)*3.2);
  float w = 0.085 + 0.13*bulge;
  float band = exp(-lat*lat/(w*w));
  float n = fbm5(d*3.1 + 2.);
  float n2 = fbm5(d*13. + 7.);
  float grain = vnoise(d*260.)*vnoise(d*120.+3.);
  float dust = smoothstep(0.40, 0.74, fbm5(d*5.2 + 13.)) * exp(-lat*lat/(0.045*0.045 + 0.01*bulge));
  float dust2 = smoothstep(0.5, 0.8, fbm5(d*14. + 3.)) * exp(-lat*lat/(0.09*0.09));
  vec3 cold = vec3(0.42,0.5,0.78), warm = vec3(1.0, 0.70, 0.42);
  vec3 col = mix(cold, warm, clamp(bulge*1.25, 0., 1.)) * band * (0.2 + 1.3*n*n2 + 1.1*grain*band) * (0.6 + 1.4*bulge);
  col *= (1. - 0.9*dust) * (1. - 0.5*dust2);
  col += warm * exp(-(1.-cc)*70.) * 0.45 * (1. - 0.75*dust);
  // halo slabih zvijezda izvan pruge
  col += vec3(0.5,0.55,0.7) * 0.012 * (0.5 + n);
  return col * 0.16;
}
vec3 nebulae(vec3 d, float k){
  float n = fbm5(d*2.0 + 31.);
  float m = fbm5(d*3.6 + 5.);
  float q = fbm5(d*7.0 + 71.);
  vec3 c1 = vec3(1.0, 0.22, 0.32), c2 = vec3(0.22, 0.42, 1.0), c3 = vec3(0.55,0.25,0.9);
  vec3 col = c1*smoothstep(0.56,0.86,n)*(0.6+q) + c2*smoothstep(0.6,0.9,m)*(0.5+q) + c3*smoothstep(0.62,0.92,q)*0.6;
  return col * 0.035 * k;
}
vec3 gcEnv(vec3 d){
  float n = fbm5(d*2.6 + 50.);
  float m = fbm5(d*7. + 9.);
  float grain = vnoise(d*240.)*vnoise(d*90.+5.);
  vec3 c = mix(vec3(0.95,0.5,0.25), vec3(1.0,0.86,0.62), m) * (0.18 + 0.9*n + 1.6*grain);
  float dust = smoothstep(0.42,0.8, fbm5(d*4.4+77.));
  float fil = pow(1. - abs(fbm5(d*6.+19.)*2.-1.), 8.);   // vlakna vrućeg plina
  vec3 col = c * (1.-0.93*dust) * 0.05;
  col += vec3(1.0,0.35,0.5) * fil * 0.04 * (1.-dust);
  return col;
}
void main(){
  vec3 d = faceDir(uFace, vUv);
  vec3 col = uKind == 0 ? milkyWay(d) + nebulae(d, 1.) : gcEnv(d) + nebulae(d, 1.6);
  o = vec4(col, 1.);
}`;

  /* ---------- glavni shader: praćenje zraka ---------- */
  const TRACE_FS = (MAXSTEPS) => `#version 300 es
precision highp float;
in vec2 vUv; out vec4 frag;
uniform vec2 uRes; uniform float uTime;
uniform vec3 uCam, uR, uU, uF; uniform vec2 uTan, uShift;
uniform float uBeta, uGInf;
uniform float uDisk, uDiskT, uDiskSpd, uJet, uGC, uStepK, uPix, uPix0, uBand, uSkyK, uStarK;
uniform vec2 uDiskR;
uniform vec4 uFly;
uniform vec4 uComp; uniform float uCompT;
uniform int uSteps;
uniform samplerCube uSkyA, uSkyB;
${NOISE_TEX}
${BB}
vec3 shiftCol(vec3 c, float g){
  g = clamp(g, 0.05, 6.);
  vec3 red = vec3(1.0, 0.42, 0.16), blue = vec3(0.62, 0.8, 1.4);
  vec3 tint = g < 1. ? mix(red, vec3(1.), smoothstep(0.3, 1.0, g)) : mix(vec3(1.), blue, smoothstep(1.0, 2.4, g));
  return c * tint * pow(g, 2.2);
}
vec3 starLayer(vec3 d, float sc, float dens, float k, float seed){
  vec3 p = d*sc; vec3 c = floor(p);
  vec3 h = hash33(c + seed);
  if (h.x > dens) return vec3(0.);
  vec3 sp = c + 0.12 + 0.76*hash33(c*1.37 + seed + 11.);
  vec3 sd = normalize(sp);
  if (floor(sd*sc) != c) return vec3(0.);
  vec3 df = d - sd;
  float a2 = dot(df, df);
  float m = h.y; m = m*m*m*m*m*m;
  float s0 = uPix0 * (0.55 + 0.55*m);
  float sz = max(s0, uPix*0.62);
  float I = (0.02 + 0.09*h.y*h.y + 7.0*m) * (s0*s0)/(sz*sz) * exp(-a2/(sz*sz)) * k;
  float ct = h.z;
  vec3 col = ct < 0.14 ? vec3(0.62,0.74,1.0) : (ct < 0.55 ? vec3(1.0,0.96,0.9) : (ct < 0.83 ? vec3(1.0,0.82,0.58) : vec3(1.0,0.6,0.42)));
  float tw = 0.82 + 0.18*sin(uTime*(1.3+4.*h.y) + h.z*60.);
  return col * I * tw;
}
vec3 sky(vec3 d){
  if (uFly.w > 0.) {
    vec3 L = uFly.xyz;
    float c = clamp(dot(d, L), -1., 1.);
    float th = acos(c);
    float tE = uFly.w;
    if (th < tE*0.42) return vec3(0.);
    float be = th - tE*tE/th;
    vec3 pp = d - L*c;
    float pl = length(pp);
    if (pl > 1e-6) { pp /= pl; d = normalize(L*cos(be) + pp*sin(be)); }
  }
  float dens = 1. + uGC*0.45;
  vec3 col = starLayer(d, 55., 0.13*dens, 1.0, 0.) + starLayer(d, 130., 0.06*dens, 0.85, 37.) + starLayer(d, 290., 0.035*dens, 0.7, 71.);
  col *= uStarK;
  vec3 diff = mix(texture(uSkyA, d).rgb, texture(uSkyB, d).rgb, uGC);
  return (col + diff) * uSkyK;
}
vec4 diskShade(vec3 c, vec3 vd){
  float r = length(c.xz);
  float rin = uDiskR.x, rout = uDiskR.y;
  if (r < rin*0.78 || r > rout) return vec4(0.);
  float phi = atan(c.z, c.x);
  float om = sqrt(0.5/(r*r*r));
  float T = uTime*uDiskSpd;
  float P = 14.;
  float t1 = mod(T, P), t2 = mod(T + P*0.5, P);
  float w1 = 1. - abs(2.*t1/P - 1.);
  float lr = log(r);
  float a1 = phi - om*t1*6.0, a2 = phi - om*t2*6.0;
  float n1 = fbm5(vec3(cos(a1)*1.5, sin(a1)*1.5, lr*10.0));
  float n2 = fbm5(vec3(cos(a2)*1.5 + 7., sin(a2)*1.5 - 3., lr*10.0));
  float n = mix(n2, n1, w1);
  float aF = w1 > 0.5 ? a1 : a2;
  float fine = fbm3(vec3(cos(aF)*5., sin(aF)*5., lr*34.));
  float rings = 0.7 + 0.3*sin(lr*52. + n*7.);
  float nn = n*n*2.2;
  float x = rin/r;
  float prof = pow(x, 0.75)*pow(max(1. - sqrt(x), 0.), 0.25)/0.488;
  prof = max(prof, 0.32*smoothstep(rin*0.78, rin, r)) * smoothstep(rin*0.78, rin*1.02, r);
  float edge = (1. - smoothstep(rout*0.55, rout, r));
  float dens = edge * smoothstep(rin*0.78, rin*1.05, r) * clamp(0.12 + 1.5*nn*rings + 0.4*fine, 0., 1.4);
  float alpha = clamp(dens*1.15, 0., 1.);
  vec3 vel = normalize(vec3(-c.z, 0., c.x));
  float bd = min(sqrt(0.5/max(r-1., 0.06)), 0.96);
  float gd = sqrt(1.-bd*bd)/(1. - bd*dot(-vd, vel));
  float g = gd * sqrt(max(1. - 1./r, 0.005)) * uGInf;
  float Tobs = uDiskT * prof * g;
  vec3 bb = blackbody(Tobs);
  float I = uDisk * 1.35 * pow(prof, 1.8) * pow(clamp(g, 0., 4.), 3.2) * (0.15 + 1.5*nn*rings + 0.55*fine);
  return vec4(bb * I, alpha);
}
void main(){
  vec2 ndc = vUv*2. - 1.;
  vec2 sc = ndc - uShift;
  vec3 dirC = normalize(uF + sc.x*uTan.x*uR + sc.y*uTan.y*uU);
  float rc = length(uCam);
  vec3 u = -uCam/rc;
  float bandK = 1.;
  if (uBand > 0.) {
    float cth = clamp(dot(dirC, u), -1., 1.);
    float th = acos(cth);
    float w = 1. - 0.985*uBand;
    float th2 = 1.5708 + (th - 1.5708)/w;
    bandK = smoothstep(0.0, 0.35, th2) * smoothstep(3.1416, 2.75, th2);
    th2 = clamp(th2, 0.001, 3.14);
    vec3 pp = dirC - u*cth;
    float pl = length(pp);
    pp = pl > 1e-5 ? pp/pl : uR;
    dirC = u*cos(th2) + pp*sin(th2);
    bandK *= 1. + 2.5*uBand*exp(-abs(th - 1.5708)/max(w*0.6, 0.02));
  }
  float b = uBeta;
  float gam = 1./sqrt(1. - b*b);
  vec3 nP = -dirC;
  float cp = dot(nP, u);
  vec3 nS = ((cp + b)*u + (nP - cp*u)/gam) / (1. + b*cp);
  nS = normalize(nS);
  vec3 v = -nS;
  float gObs = gam*(1. - b*dot(nS, u));
  float gSky = gObs*uGInf;
  // lokalni kut statičnog promatrača → koordinatni smjer (b = r·sinψ/√(1−1/r))
  {
    float vr = dot(v, -u);
    vec3 vt = v + vr*u;
    v = -vr*u + vt/sqrt(max(1. - 1./rc, 2e-4));
  }

  vec3 col = vec3(0.);
  float trans = 1.;
  vec3 p = uCam;
  bool done = false;
  float R0 = 60.;
  if (rc > R0) {
    v = normalize(v);
    float tca = -dot(p, v);
    float bimp = length(cross(p, v));
    if (tca < 0. || bimp > R0) {
      float al = (1./max(bimp, 1e-4))*(1. + tca/sqrt(tca*tca + bimp*bimp));
      vec3 cpos = p + v*tca;
      float cl = length(cpos);
      if (cl > 1e-5) v = normalize(v*cos(al) - (cpos/cl)*sin(al));
      if (bimp < 2.6 && tca > 0.) { frag = vec4(0.,0.,0.,1.); return; }
      col = shiftCol(sky(v), gSky);
      frag = vec4(col*bandK, 1.); return;
    }
    p += v*(tca - sqrt(R0*R0 - bimp*bimp));
  }
  vec3 hv = cross(p, v);
  float h2 = dot(hv, hv);
  float rEsc = max(R0, rc) + 1.;
  bool comp = uComp.w > 0.;
  for (int i = 0; i < ${MAXSTEPS}; i++) {
    if (i >= uSteps) break;
    float r2 = dot(p, p);
    float r = sqrt(r2);
    if (r < 1.0) { done = true; break; }
    if (r > rEsc && dot(p, v) > 0.) break;
    float dt = clamp(uStepK*0.055*r2, 0.008, 0.32*r);
    vec3 a = -1.5*h2*p/(r2*r2*r);
    vec3 vh = v + a*(dt*0.5);
    vec3 pn = p + vh*dt;
    float rn2 = dot(pn, pn);
    vec3 an = -1.5*h2*pn/(rn2*rn2*sqrt(rn2));
    v = vh + an*(dt*0.5);
    if (p.y*pn.y < 0.) {
      float f = p.y/(p.y - pn.y);
      vec3 cpt = mix(p, pn, f);
      vec3 ch = normalize(cpt);
      float vr = dot(v, ch);
      vec3 vloc = normalize(vr*ch + (v - vr*ch)*sqrt(max(1. - 1./length(cpt), 0.01)));
      vec4 dk = diskShade(cpt, vloc);
      col += trans*dk.a*dk.rgb;
      trans *= 1. - dk.a;
      if (trans < 0.015) { done = true; break; }
    }
    if (uJet > 0.) {
      float ay = abs(pn.y); float rho = length(pn.xz);
      float w = 0.16 + 0.085*ay;
      float j = exp(-rho*rho/(w*w)) * smoothstep(1.4, 3.5, ay) * exp(-ay/30.);
      if (j > 0.002) {
        j *= 0.45 + 0.9*vnoise(vec3(ay*0.7 - uTime*2.6, rho*2.5, sign(pn.y)*5.));
        float cj = dot(-normalize(v), vec3(0., sign(pn.y), 0.));
        float dj = 1./((2.29)*(1. - 0.9*cj));
        col += trans * vec3(0.42, 0.58, 1.0) * j * pow(dj, 2.2) * uJet * dt * 0.3;
      }
    }
    if (comp) {
      vec3 oc = p - uComp.xyz; vec3 seg = pn - p; float L = length(seg); vec3 sd = seg/L;
      float bq = dot(oc, sd); float cq = dot(oc, oc) - uComp.w*uComp.w; float disc = bq*bq - cq;
      if (disc > 0.) {
        float th = -bq - sqrt(disc);
        if (th >= 0. && th <= L) {
          vec3 H = p + sd*th; vec3 N = normalize(H - uComp.xyz);
          float mu = max(dot(N, -sd), 0.);
          float gran = 0.8 + 0.4*fbm3(N*16. + vec3(0., uTime*0.05, 0.));
          col += trans * blackbody(uCompT) * (0.35 + 0.65*mu) * gran * 2.6;
          trans = 0.; done = true; break;
        }
      }
    }
    p = pn;
  }
  if (!done && trans > 0.) {
    col += trans*shiftCol(sky(normalize(v)), gSky);
  }
  frag = vec4(col*bandK, 1.);
}`;

  /* ---------- čestice (zvijezde u letu, S-zvijezde, orbite, sjaj) ---------- */
  const PT_VS = `#version 300 es
layout(location=0) in vec4 aP;   // xyz + w (svjetlina / rep)
layout(location=1) in vec4 aC;   // boja + veličina
uniform vec3 uCam, uR, uU, uF; uniform vec2 uTan, uShift;
uniform int uMode;               // 0 = svijet, 1 = let (lokalno), 2 = smjer
uniform float uTravel, uStreak, uDepth, uNear, uPx;
out vec4 vC; out float vA;
void main(){
  vec3 rel; float a = 1.;
  if (uMode == 1) {
    float z = mod(aP.z - uTravel, uDepth) + uNear;
    z += aP.w * uStreak;
    rel = aP.x*uR + aP.y*uU + z*uF;
    a = (1. - aP.w) * smoothstep(uNear, uNear + uDepth*0.15, z) * (1. - smoothstep(uDepth*0.6, uDepth, z));
  } else if (uMode == 2) {
    rel = aP.xyz * 1000.;
    a = aP.w;
  } else {
    rel = aP.xyz - uCam;
    a = aP.w;
  }
  float x = dot(rel, uR), y = dot(rel, uU), z = dot(rel, uF);
  float near = 1e-3;
  gl_Position = vec4(x/uTan.x + uShift.x*z, y/uTan.y + uShift.y*z, z - 2.*near, z);
  gl_PointSize = clamp(aC.w*uPx, 1., 64.);
  vC = aC; vA = a;
}`;
  const PT_FS = `#version 300 es
precision highp float;
in vec4 vC; in float vA; out vec4 o;
uniform int uPrim; uniform float uK;
void main(){
  float m = 1.;
  if (uPrim == 0) { vec2 q = gl_PointCoord*2.-1.; float d = dot(q,q); m = exp(-d*4.5) + 0.25*exp(-d*1.2); if (d > 1.) discard; }
  o = vec4(vC.rgb * vA * m * uK, 1.);
}`;

  /* ---------- bloom i završna obrada ---------- */
  const DOWN_FS = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uT; uniform vec2 uTx; uniform int uFirst;
vec3 s(vec2 uv){ return texture(uT, uv).rgb; }
void main(){
  vec2 t = uTx;
  vec3 a = s(vUv + t*vec2(-2,2)), b = s(vUv + t*vec2(0,2)), c = s(vUv + t*vec2(2,2));
  vec3 d = s(vUv + t*vec2(-2,0)), e = s(vUv), f = s(vUv + t*vec2(2,0));
  vec3 g = s(vUv + t*vec2(-2,-2)), h = s(vUv + t*vec2(0,-2)), i = s(vUv + t*vec2(2,-2));
  vec3 j = s(vUv + t*vec2(-1,1)), k = s(vUv + t*vec2(1,1)), l = s(vUv + t*vec2(-1,-1)), m = s(vUv + t*vec2(1,-1));
  vec3 col = e*0.125 + (a+c+g+i)*0.03125 + (b+d+f+h)*0.0625 + (j+k+l+m)*0.125;
  if (uFirst == 1) { float lum = dot(col, vec3(.2126,.7152,.0722)); col *= 1./(1. + lum*0.25); }
  o = vec4(col, 1.);
}`;
  const UP_FS = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uT; uniform vec2 uTx; uniform float uW;
void main(){
  vec2 t = uTx;
  vec3 col = texture(uT, vUv).rgb*4.;
  col += (texture(uT, vUv+vec2(-t.x,0)).rgb + texture(uT, vUv+vec2(t.x,0)).rgb + texture(uT, vUv+vec2(0,t.y)).rgb + texture(uT, vUv+vec2(0,-t.y)).rgb)*2.;
  col += texture(uT, vUv+t).rgb + texture(uT, vUv-t).rgb + texture(uT, vUv+vec2(t.x,-t.y)).rgb + texture(uT, vUv+vec2(-t.x,t.y)).rgb;
  o = vec4(col/16.*uW, 1.);
}`;
  const POST_FS = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uScene, uBloom, uBlur;
uniform vec2 uRes; uniform float uTime, uExpo, uBloomK, uCA, uGrain, uVig, uFlash, uEHT, uFade, uHDR, uStretch, uWhite, uSat;
${NOISE}
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0., 1.); }
vec3 afmhot(float x){ x = clamp(x, 0., 1.); return clamp(vec3(2.*x, 2.*x - 0.5, 2.*x - 1.), 0., 1.); }
void main(){
  vec2 uv = vUv;
  if (uStretch > 0.) { uv.y = 0.5 + (uv.y - 0.5)/(1. + uStretch*3.); uv.x = 0.5 + (uv.x - 0.5)*(1. + uStretch*0.6); }
  vec2 dc = uv - 0.5;
  float ca = uCA*dot(dc, dc)*2.2;
  vec3 col;
  col.r = texture(uScene, uv - dc*ca*0.04).r;
  col.g = texture(uScene, uv).g;
  col.b = texture(uScene, uv + dc*ca*0.04).b;
  col *= uHDR;
  col += texture(uBloom, uv).rgb * uHDR * uBloomK;
  if (uEHT > 0.) {
    // ograničena oštrina interferometra: mutimo kopiju 1/8 razlučivosti diskom uzoraka
    vec3 bl = vec3(0.);
    float asp = uRes.x/uRes.y;
    for (int i = 0; i < 16; i++) {
      float a = float(i)*2.39996, rr = sqrt((float(i) + 0.5)/16.)*0.042;
      bl += texture(uBlur, uv + vec2(cos(a)/asp, sin(a))*rr).rgb;
    }
    bl *= uHDR/16.;
    float l = dot(bl, vec3(.3,.55,.15)) * 0.6;
    l = max(l - 0.03, 0.) * 1.1;           // radio-nebo je tamno: samo vrući plin uz rupu
    vec3 eh = afmhot(pow(l, 0.6)) * 1.3;
    col = mix(col, eh/max(uExpo, 1e-3), uEHT);
  }
  col *= uExpo;
  float lum = dot(col, vec3(.2126,.7152,.0722));
  col = mix(vec3(lum), col, uSat);
  col = aces(col);
  col = pow(col, vec3(1./2.2));
  col *= 1. - uVig*dot(dc, dc)*1.5;
  col += (hash12(gl_FragCoord.xy + fract(uTime*7.)*317.) - 0.5) * uGrain;
  col = mix(col, vec3(1.), uWhite);
  col += uFlash*vec3(1.0, 0.95, 0.9);
  col *= uFade;
  o = vec4(col, 1.);
}`;

  /* ---------- pomoćne funkcije ---------- */
  function compile(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(s);
      console.error(log, src.split('\n').map((l, i) => (i + 1) + ': ' + l).join('\n'));
      throw new Error('shader: ' + log);
    }
    return s;
  }
  function program(gl, vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
    const u = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name.replace('[0]', '')] = gl.getUniformLocation(p, info.name); }
    return { p, u };
  }

  const V = {
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: (a) => Math.hypot(a[0], a[1], a[2]),
    norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    rot: (v, axis, ang) => { // Rodrigues
      const k = V.norm(axis), c = Math.cos(ang), s = Math.sin(ang);
      const kv = V.cross(k, v), kd = V.dot(k, v);
      return [v[0] * c + kv[0] * s + k[0] * kd * (1 - c), v[1] * c + kv[1] * s + k[1] * kd * (1 - c), v[2] * c + kv[2] * s + k[2] * kd * (1 - c)];
    },
    sph: (az, el) => [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)]
  };

  /* =========================================================
     BH — renderer
     ========================================================= */
  class BH {
    constructor(canvas, opts = {}) {
      this.cv = canvas;
      this.opts = Object.assign({ particles: true, maxSteps: 320, sky: 512, scale: 0.75, dprCap: 1.75 }, opts);
      const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.preserve });
      if (!gl) throw new Error('webgl2');
      this.gl = gl;
      this.fp = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
      gl.getExtension('OES_texture_float_linear');
      this.hdrScale = this.fp ? 1 : 6;           // bez float meta: sažmi raspon
      this.scale = this.opts.scale;
      this.steps = this.opts.maxSteps;
      this.s = this.defaults();
      this.t0 = performance.now();
      this.lost = false;
      canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
      canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.init(); this.resize(true); });
      this.init();
    }

    defaults() {
      return {
        cam: [0, 2, -25], R: [1, 0, 0], U: [0, 1, 0], F: [0, 0, 1], fovY: 0.62, shift: [0, 0],
        beta: 0, disk: 1, diskT: 4600, diskIn: 3, diskOut: 14, diskSpd: 1, jet: 0, gc: 0, stepK: 1, band: 0,
        fly: [0, 0, 1, 0], comp: [0, 0, 0, 0], compT: 20000, skyK: 1, starK: 1,
        expo: 0.95, bloomK: 0.06, ca: 0.25, grain: 0.035, vig: 0.55, flash: 0, eht: 0, fade: 1, stretch: 0, white: 0, sat: 1,
        warp: { a: 0, travel: 0, streak: 0.5 }, orbitA: 0, starsA: 0, sprites: []
      };
    }

    init() {
      const gl = this.gl;
      this.vao = gl.createVertexArray();
      gl.bindVertexArray(this.vao);
      const vb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);

      this.P = {
        trace: program(gl, VS, TRACE_FS(this.opts.maxSteps)),
        down: program(gl, VS, DOWN_FS),
        up: program(gl, VS, UP_FS),
        post: program(gl, VS, POST_FS),
        bake: program(gl, VS, SKYBAKE_FS)
      };
      if (this.opts.particles) this.P.pt = program(gl, PT_VS, PT_FS);
      this.makeNoise();
      this.bakeSky();
      if (this.opts.particles) this.initParticles();
      this.fbos = null;
    }

    makeNoise() {
      const gl = this.gl, N = 64, a = new Uint8Array(N * N * N);
      let seed = 1337;
      for (let i = 0; i < a.length; i++) { seed = (seed * 1664525 + 1013904223) >>> 0; a[i] = seed >>> 24; }
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_3D, tex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, N, N, N, 0, gl.RED, gl.UNSIGNED_BYTE, a);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R].forEach((w) => gl.texParameteri(gl.TEXTURE_3D, w, gl.REPEAT));
      this.noiseTex = tex;
    }

    texFmt() {
      const gl = this.gl;
      return this.fp ? { i: gl.RGBA16F, f: gl.RGBA, t: gl.HALF_FLOAT } : { i: gl.RGBA8, f: gl.RGBA, t: gl.UNSIGNED_BYTE };
    }

    bakeSky() {
      const gl = this.gl, P = this.P.bake, N = this.opts.sky, F = this.texFmt();
      const galC = this.galC || [0, -0.156, 0.988];
      const galN = this.galN || V.norm(V.rot([0, 1, 0], galC, 0.42));
      this.cubes = [0, 1].map((kind) => {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_CUBE_MAP, tex);
        for (let f = 0; f < 6; f++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, 0, F.i, N, N, 0, F.f, F.t, null);
        gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        const fb = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.useProgram(P.p);
        gl.bindVertexArray(this.vao);
        gl.viewport(0, 0, N, N);
        gl.uniform1i(P.u.uKind, kind);
        gl.uniform3fv(P.u.uGalN, galN);
        gl.uniform3fv(P.u.uGalC, galC);
        for (let f = 0; f < 6; f++) {
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, tex, 0);
          gl.uniform1i(P.u.uFace, f);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.deleteFramebuffer(fb);
        return tex;
      });
    }

    setGalaxy(galC, galN) {
      this.galC = galC; this.galN = galN;
      const gl = this.gl;
      if (this.cubes) this.cubes.forEach((t) => gl.deleteTexture(t));
      this.bakeSky();
    }

    initParticles() {
      const gl = this.gl;
      // zvijezde u letu: parovi (glava, rep)
      const N = 1400, D = 60;
      const a = new Float32Array(N * 2 * 8);
      for (let i = 0; i < N; i++) {
        let x, y;
        do { x = (Math.random() * 2 - 1) * 26; y = (Math.random() * 2 - 1) * 26; } while (x * x + y * y < 0.8);
        const z = Math.random() * D;
        const t = Math.random();
        const col = t < 0.15 ? [0.65, 0.75, 1] : t < 0.6 ? [1, 0.95, 0.9] : t < 0.85 ? [1, 0.8, 0.55] : [1, 0.6, 0.45];
        const br = 0.25 + Math.pow(Math.random(), 4) * 2.2;
        for (let k = 0; k < 2; k++) {
          const o = (i * 2 + k) * 8;
          a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = k;
          a[o + 4] = col[0] * br; a[o + 5] = col[1] * br; a[o + 6] = col[2] * br; a[o + 7] = 1.5 + br;
        }
      }
      this.warpN = N; this.warpD = D;
      this.warpBuf = this.makeVAO(a);
      this.dyn = { buf: null, n: 0 };
      this.dynVAO = gl.createVertexArray();
      this.dynVBO = gl.createBuffer();
      gl.bindVertexArray(this.dynVAO);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.dynVBO);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
      gl.bindVertexArray(null);
      this.orbitVAO = null;
    }

    makeVAO(data) {
      const gl = this.gl;
      const vao = gl.createVertexArray();
      const vbo = gl.createBuffer();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
      gl.bindVertexArray(null);
      return { vao, vbo, n: data.length / 8 };
    }

    setOrbits(lines) { // lines: Float32Array (x,y,z,a, r,g,b,size) za gl.LINES
      if (!this.opts.particles) return;
      this.orbitVAO = this.makeVAO(lines);
    }

    makeTarget(w, h) {
      const gl = this.gl, F = this.texFmt();
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, F.i, w, h, 0, F.f, F.t, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { tex, fb, w, h };
    }

    freeTargets() {
      const gl = this.gl;
      if (!this.fbos) return;
      [this.fbos.scene, ...this.fbos.mips, this.fbos.eht].filter(Boolean).forEach((t) => { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); });
      this.fbos = null;
    }

    resize(force) {
      const cv = this.cv;
      const dpr = Math.min(window.devicePixelRatio || 1, this.opts.dprCap);
      const cw = cv.clientWidth || 1, ch = cv.clientHeight || 1;
      const W = Math.max(2, Math.round(cw * dpr)), H = Math.max(2, Math.round(ch * dpr));
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; force = true; }
      const sw = Math.max(2, Math.round(W * this.scale)), sh = Math.max(2, Math.round(H * this.scale));
      if (!force && this.fbos && this.fbos.scene.w === sw && this.fbos.scene.h === sh) return;
      this.freeTargets();
      const scene = this.makeTarget(sw, sh);
      const mips = [];
      let w = sw, h = sh;
      for (let i = 0; i < 6; i++) {
        w = Math.max(1, w >> 1); h = Math.max(1, h >> 1);
        mips.push(this.makeTarget(w, h));
        if (w <= 4 || h <= 4) break;
      }
      this.fbos = { scene, mips, eht: mips[2] ? this.makeTarget(mips[2].w, mips[2].h) : null };
      this.cssW = cw; this.cssH = ch;
    }

    setScale(s) {
      s = Math.max(0.3, Math.min(1, s));
      if (Math.abs(s - this.scale) < 0.01) return;
      this.scale = s;
      this.resize(true);
    }

    lookAt(pos, target, up = [0, 1, 0], roll = 0) {
      const s = this.s;
      const F = V.norm(V.sub(target, pos));
      let R = V.cross(F, up);
      if (V.len(R) < 1e-5) R = V.cross(F, [1, 0, 0]);
      R = V.norm(R);
      let U = V.cross(R, F);
      if (roll) { R = V.rot(R, F, roll); U = V.rot(U, F, roll); }
      s.cam = pos; s.F = F; s.R = R; s.U = U;
    }

    project(p) { // svjetski položaj → piksel na platnu (CSS)
      const s = this.s;
      const rel = V.sub(p, s.cam);
      const z = V.dot(rel, s.F);
      if (z <= 0) return null;
      const asp = this.cssW / this.cssH;
      const ty = Math.tan(s.fovY), tx = ty * asp;
      const nx = V.dot(rel, s.R) / (z * tx) + s.shift[0];
      const ny = V.dot(rel, s.U) / (z * ty) + s.shift[1];
      return { x: (nx * 0.5 + 0.5) * this.cssW, y: (0.5 - ny * 0.5) * this.cssH, z };
    }

    dirTo(px, py) { // CSS piksel → smjer pogleda
      const s = this.s;
      const asp = this.cssW / this.cssH;
      const ty = Math.tan(s.fovY), tx = ty * asp;
      const nx = (px / this.cssW) * 2 - 1 - s.shift[0];
      const ny = 1 - (py / this.cssH) * 2 - s.shift[1];
      return V.norm(V.add(V.add(s.F, V.mul(s.R, nx * tx)), V.mul(s.U, ny * ty)));
    }

    draw(now) {
      if (this.lost) return;
      const gl = this.gl, s = this.s;
      if (!this.fbos) this.resize(true);
      const t = (now - this.t0) / 1000;
      const sc = this.fbos.scene;
      const asp = sc.w / sc.h;
      const ty = Math.tan(s.fovY), tx = ty * asp;
      const rc = V.len(s.cam);

      // 1) praćenje zraka
      let P = this.P.trace;
      gl.bindFramebuffer(gl.FRAMEBUFFER, sc.fb);
      gl.viewport(0, 0, sc.w, sc.h);
      gl.disable(gl.BLEND);
      gl.useProgram(P.p);
      gl.bindVertexArray(this.vao);
      const u = P.u;
      gl.uniform2f(u.uRes, sc.w, sc.h);
      gl.uniform1f(u.uTime, t);
      gl.uniform3fv(u.uCam, s.cam);
      gl.uniform3fv(u.uR, s.R); gl.uniform3fv(u.uU, s.U); gl.uniform3fv(u.uF, s.F);
      gl.uniform2f(u.uTan, tx, ty);
      gl.uniform2fv(u.uShift, s.shift);
      gl.uniform1f(u.uBeta, Math.min(s.beta, 0.9995));
      gl.uniform1f(u.uGInf, 1 / Math.sqrt(Math.max(1 - 1 / Math.max(rc, 1.0001), 1e-4)));
      gl.uniform1f(u.uDisk, s.disk);
      gl.uniform1f(u.uDiskT, s.diskT);
      gl.uniform1f(u.uDiskSpd, s.diskSpd);
      gl.uniform2f(u.uDiskR, s.diskIn, s.diskOut);
      gl.uniform1f(u.uJet, s.jet);
      gl.uniform1f(u.uGC, s.gc);
      gl.uniform1f(u.uStepK, s.stepK * (this.steps < 200 ? 1.35 : 1));
      gl.uniform1f(u.uPix, 2 * ty / sc.h * 1.1);
      gl.uniform1f(u.uPix0, 2 * ty / Math.max(sc.h, this.cssH * Math.min(devicePixelRatio || 1, 1.5)) * 1.1);
      gl.uniform1f(u.uBand, s.band);
      gl.uniform1f(u.uSkyK, s.skyK);
      gl.uniform1f(u.uStarK, s.starK);
      gl.uniform4fv(u.uFly, s.fly);
      gl.uniform4fv(u.uComp, s.comp);
      gl.uniform1f(u.uCompT, s.compT);
      gl.uniform1i(u.uSteps, this.steps);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_CUBE_MAP, this.cubes[0]);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_CUBE_MAP, this.cubes[1]);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_3D, this.noiseTex);
      gl.uniform1i(u.uSkyA, 0); gl.uniform1i(u.uSkyB, 1); gl.uniform1i(u.uNoise, 2);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // 2) čestice (aditivno)
      if (this.opts.particles && this.P.pt) this.drawParticles(sc, tx, ty);

      // 3) bloom
      const mips = this.fbos.mips;
      P = this.P.down;
      gl.useProgram(P.p);
      gl.bindVertexArray(this.vao);
      let src = sc;
      for (let i = 0; i < mips.length; i++) {
        const dst = mips[i];
        gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
        gl.viewport(0, 0, dst.w, dst.h);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.tex);
        gl.uniform1i(P.u.uT, 0);
        gl.uniform2f(P.u.uTx, 1 / src.w, 1 / src.h);
        gl.uniform1i(P.u.uFirst, i === 0 ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        src = dst;
      }
      // kopija 1/8 razlučivosti za EHT prikaz (prije zbrajanja bloom-a)
      const ehtT = this.fbos.eht;
      if (s.eht > 0 && ehtT && mips[2]) {
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, mips[2].fb);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, ehtT.fb);
        gl.blitFramebuffer(0, 0, mips[2].w, mips[2].h, 0, 0, ehtT.w, ehtT.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
      }
      // zbrajanje prema gore
      P = this.P.up;
      gl.useProgram(P.p);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      for (let i = mips.length - 1; i > 0; i--) {
        const sm = mips[i], dst = mips[i - 1];
        gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
        gl.viewport(0, 0, dst.w, dst.h);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sm.tex);
        gl.uniform1i(P.u.uT, 0);
        gl.uniform2f(P.u.uTx, 1 / sm.w, 1 / sm.h);
        gl.uniform1f(P.u.uW, 1);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      gl.disable(gl.BLEND);

      // 4) završna slika
      P = this.P.post;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.cv.width, this.cv.height);
      gl.useProgram(P.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sc.tex);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, mips[0].tex);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, (ehtT || mips[mips.length - 1]).tex);
      gl.uniform1i(P.u.uScene, 0); gl.uniform1i(P.u.uBloom, 1); gl.uniform1i(P.u.uBlur, 2);
      gl.uniform2f(P.u.uRes, this.cv.width, this.cv.height);
      gl.uniform1f(P.u.uTime, t);
      gl.uniform1f(P.u.uExpo, s.expo);
      gl.uniform1f(P.u.uBloomK, s.bloomK);
      gl.uniform1f(P.u.uCA, s.ca);
      gl.uniform1f(P.u.uGrain, s.grain);
      gl.uniform1f(P.u.uVig, s.vig);
      gl.uniform1f(P.u.uFlash, s.flash);
      gl.uniform1f(P.u.uEHT, s.eht);
      gl.uniform1f(P.u.uFade, s.fade);
      gl.uniform1f(P.u.uHDR, this.hdrScale);
      gl.uniform1f(P.u.uStretch, s.stretch);
      gl.uniform1f(P.u.uWhite, s.white);
      gl.uniform1f(P.u.uSat, s.sat);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    drawParticles(sc, tx, ty) {
      const gl = this.gl, s = this.s, P = this.P.pt, u = P.u;
      const any = s.warp.a > 0.003 || (s.orbitA > 0.003 && this.orbitVAO) || s.sprites.length;
      if (!any) return;
      gl.bindFramebuffer(gl.FRAMEBUFFER, sc.fb);
      gl.viewport(0, 0, sc.w, sc.h);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(P.p);
      gl.uniform3fv(u.uCam, s.cam);
      gl.uniform3fv(u.uR, s.R); gl.uniform3fv(u.uU, s.U); gl.uniform3fv(u.uF, s.F);
      gl.uniform2f(u.uTan, tx, ty);
      gl.uniform2fv(u.uShift, s.shift);
      gl.uniform1f(u.uPx, sc.h / 900);
      const k = 1 / this.hdrScale;
      // zvijezde u letu
      if (s.warp.a > 0.003) {
        gl.uniform1i(u.uMode, 1);
        gl.uniform1f(u.uTravel, s.warp.travel);
        gl.uniform1f(u.uStreak, s.warp.streak);
        gl.uniform1f(u.uDepth, this.warpD);
        gl.uniform1f(u.uNear, 0.6);
        gl.uniform1i(u.uPrim, 1);
        gl.uniform1f(u.uK, s.warp.a * k);
        gl.bindVertexArray(this.warpBuf.vao);
        gl.drawArrays(gl.LINES, 0, this.warpBuf.n);
      }
      // orbite S-zvijezda
      if (s.orbitA > 0.003 && this.orbitVAO) {
        gl.uniform1i(u.uMode, 0);
        gl.uniform1i(u.uPrim, 1);
        gl.uniform1f(u.uK, s.orbitA * k);
        gl.bindVertexArray(this.orbitVAO.vao);
        gl.drawArrays(gl.LINES, 0, this.orbitVAO.n);
      }
      // pojedinačni sjajevi (S-zvijezde, pratilice…)
      if (s.sprites.length) {
        const world = s.sprites.filter((p) => !p.dir), dirs = s.sprites.filter((p) => p.dir);
        const a = new Float32Array(s.sprites.length * 8);
        [...world, ...dirs].forEach((p, i) => { a.set([p.p[0], p.p[1], p.p[2], p.a, p.c[0], p.c[1], p.c[2], p.size], i * 8); });
        gl.bindVertexArray(this.dynVAO);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.dynVBO);
        gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW);
        gl.uniform1i(u.uPrim, 0);
        gl.uniform1f(u.uK, k);
        if (world.length) { gl.uniform1i(u.uMode, 0); gl.drawArrays(gl.POINTS, 0, world.length); }
        if (dirs.length) { gl.uniform1i(u.uMode, 2); gl.drawArrays(gl.POINTS, world.length, dirs.length); }
      }
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
    }

    snapshot(type = 'image/jpeg', q = 0.9) { return this.cv.toDataURL(type, q); }

    destroy() {
      try { const ext = this.gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); } catch (e) { /* */ }
    }
  }

  BH.V = V;
  window.BH = BH;
})();
