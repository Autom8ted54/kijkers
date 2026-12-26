// kijker.js · tekent een dier dat ergens naar kijkt. 35 gerenderde kopstanden per dier; de standen ertussen worden
// op de vorm van het dier vervormd en gemengd. Ogen en oogleden zijn los, zodat de blik exact klopt.
const RAD = Math.PI / 180, W = 1080, Y0 = 440, H = 1280, V = 180, TH = H + V;
const mul = (a, b) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(a[i*3]*b[j] + a[i*3+1]*b[3+j] + a[i*3+2]*b[6+j]); return o; };
const T = a => [a[0],a[3],a[6],a[1],a[4],a[7],a[2],a[5],a[8]];
const mv = (a, v) => [a[0]*v[0]+a[1]*v[1]+a[2]*v[2], a[3]*v[0]+a[4]*v[1]+a[5]*v[2], a[6]*v[0]+a[7]*v[1]+a[8]*v[2]];
const dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], sub = (a, b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const norm = v => { const l = Math.hypot(...v) || 1; return [v[0]/l,v[1]/l,v[2]/l]; };
const Q = (as, g) => { const c = Math.cos(g*RAD), s = Math.sin(g*RAD); return as === 'x' ? [1,0,0,0,c,-s,0,s,c] : as === 'y' ? [c,0,s,0,1,0,-s,0,c] : [c,-s,0,s,c,0,0,0,1]; };
const asHoek = m => { const h = Math.acos(Math.max(-1, Math.min(1, (m[0]+m[4]+m[8]-1)/2))); if (h < 1e-5) return [[0,0,1],0]; return [norm([m[7]-m[5], m[2]-m[6], m[3]-m[1]]), h]; };
const draai = (p, piv, ax, h) => { const v = sub(p, piv), c = Math.cos(h), s = Math.sin(h), k = cross(ax, v), d = dot(ax, v)*(1-c); return [0,1,2].map(i => piv[i] + v[i]*c + k[i]*s + ax[i]*d); };
const hex = h => [1,3,5].map(i => parseInt(h.slice(i, i+2), 16)/255);

const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 P; layout(location=1) in vec4 G;
uniform vec4 as_; uniform vec3 piv,oor0,oor1; uniform vec4 oorh; uniform float adem; uniform vec2 lijf; uniform vec3 cam; uniform vec4 plaats; uniform ivec2 net;
out vec2 src,scr;
vec3 dr(vec3 p,vec3 o,vec3 a,float h){vec3 v=p-o;float c=cos(h),s=sin(h);return o+v*c+cross(a,v)*s+a*dot(a,v)*(1.-c);}
void main(){
  vec3 p=P*(32767./12000.); int kx=gl_VertexID%net.y,ky=gl_VertexID/net.y; src=vec2(float(kx)/float(net.y-1)*${W}.,float(ky)/float(net.x-1)*${H}.);
  p=dr(p,oor0,vec3(0,1,0),G.y*oorh.x);p=dr(p,oor0,vec3(1,0,0),G.y*oorh.y);p=dr(p,oor1,vec3(0,1,0),G.z*oorh.z);p=dr(p,oor1,vec3(1,0,0),G.z*oorh.w);
  p.xy*=1.+.016*adem*G.w; p.z+=adem*(.004*G.x+.003*G.w);
  p=dr(p,piv,as_.xyz,G.x*as_.w); p=vec3(lijf.x*p.x-lijf.y*p.y,lijf.y*p.x+lijf.x*p.y,p.z);
  float d=p.y+cam.y; vec2 s=vec2(${W/2}.+p.x/d*cam.x,960.-(p.z-cam.z)/d*cam.x-${Y0}.);
  scr=s;      // plek op het scherm: iris en ooglid worden daar berekend, zodat de vier gemengde standen exact samenvallen
  gl_Position=vec4(s*plaats.xy+plaats.zw,clamp((d-3.)/3.,0.,1.)*2.-1.,1.);
}`;
const FS = `#version 300 es
precision highp float;
in vec2 src,scr; layout(location=0) out vec4 uit; layout(location=1) out float tel; uniform vec3 oogd[2]; uniform sampler2D foto; uniform vec3 oog[2]; uniform vec3 blik[2],lidy,lidz; uniform float lid,irisr,pupr,gewicht,donker,gloed; uniform vec3 tint,lidkl;
vec4 cel(int o,int s,vec2 q){ vec2 l=clamp((q/1.35*.5+.5)*${V}.,1.5,${V}.-1.5); return texture(foto,vec2((float(o*3+s)*${V}.+l.x)/${W}.,(${H}.+l.y)/${TH}.)); }
float rs(float x){return .5+.5*sin(x*7.+1.3)*sin(x*17.+.4)+.18*sin(x*41.);}
void main(){
  vec4 a=texture(foto,vec2(src.x/${W}.,min(src.y,${H}.-16.)/${TH}.))*smoothstep(${H}.-2.,${H}.-34.,src.y)*smoothstep(1.,24.,src.x)*smoothstep(${W}.-1.,${W}.-24.,src.x); float oogdeel=0.;      // zachte buitenrand, anders zie je in de zaal lijntjes op de vloer
  for(int o=0;o<2;o++){ vec2 q=(src-oog[o].xy)/oog[o].z, p=(scr-oogd[o].xy)/oogd[o].z; float r=length(p); if(r<1.32){
    vec3 n=vec3(p.x,-p.y,sqrt(max(0.,1.-r*r))); if(r>1.) n=vec3(n.xy/r,0.); vec3 g=blik[o];
    float h=acos(clamp(dot(n,g),-1.,1.)), bin=smoothstep(1.05,.985,r); vec4 B=cel(o,0,q), C=cel(o,1,q);
    vec3 t1=normalize(cross(vec3(0,1,0),g)),t2=cross(g,t1); float ph=atan(dot(n,t2),dot(n,t1));
    // zie: waar je echt oogbol ziet (wit en zwart verschillen), dus niet op ooglid of vacht; anders schemert de iris door het lid
    float la=dot(a.rgb,vec3(.3,.6,.1)), lb=dot(B.rgb,vec3(.3,.6,.1)), zie=smoothstep(.10,.38,(la-lb)/(la+.05)); bin*=zie;
    float lh=smoothstep(-.35,.45,-dot(n,t2)), m=clamp(rs(ph*1.6+h*.7)*.55+lh*.6,0.,1.);
    vec4 k=vec4(C.rgb*mix(tint,vec3(1),m),C.a); k=mix(k,B,smoothstep(irisr-.17,irisr,h)*.9); k=mix(k,B,smoothstep(pupr+.05,pupr-.02,h));
    k=mix(k,a,smoothstep(irisr-.02,irisr+.06,h)); a=mix(a,k,bin); oogdeel=max(oogdeel,bin*smoothstep(irisr+.35,irisr-.05,h));
    if(lid>.02){ vec4 D=cel(o,2,q); float af=max(distance(B.rgb,D.rgb),distance(C.rgb,D.rgb)), zicht=smoothstep(.07,.24,af); D.rgb*=mix(vec3(1),lidkl,smoothstep(1.12,.92,r)*smoothstep(.03,.12,af));      // eerst vergelijken, dan pas kleuren: anders loopt de lidrand door over de snuit
      float th=mix(-34.,64.,lid)*${RAD}; float zl=-dot(n,lidy)*sin(th)+dot(n,lidz)*cos(th); zl+=.22*n.x*n.x*smoothstep(0.,.25,lid); float dicht=max(smoothstep(-.03,.05,zl),smoothstep(.9,1.,lid))*smoothstep(1.32,1.12,r);
      a=mix(a,D,dicht); a.rgb*=1.-.72*smoothstep(.085,.0,abs(zl))*smoothstep(1.04,.93,r)*zicht*smoothstep(.02,.15,lid)*smoothstep(1.,.85,lid); oogdeel*=1.-dicht; }
  }}
  a.rgb*=mix(1.,mix(.035,1.25,oogdeel*gloed),donker); if(donker>0.) a.a=mix(a.a,max(a.a*.0+step(.5,a.a)*a.a,oogdeel),donker);
  uit=a*gewicht;
  // hoe hard is het beeld hier uitgerekt? kinvacht die over de nek getrokken wordt telt bijna niet mee, een andere stand toont daar wel de nek
  vec2 ax=dFdx(src),ay=dFdy(src); float e=length(dFdx(scr)),E=dot(ax,ax)+dot(ay,ay),dt=abs(ax.x*ay.y-ax.y*ay.x),w=sqrt(max(0.,E*E-4.*dt*dt)),kl=sqrt(max(0.,(E-w)*.5))/max(e,1e-6),gr=sqrt((E+w)*.5)/max(e,1e-6);
  tel=mix(.02,1.,smoothstep(.45,.85,kl)*smoothstep(2.6,1.45,gr));      // gr: samengedrukt, aan de kant die wegdraait
}`;
const VK = `#version 300 es
precision highp float; uniform vec4 doel; uniform vec2 deel; out vec2 uv; void main(){ vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1); uv=p*deel; gl_Position=vec4(mix(doel.xy,doel.zw,p),0,1); }`;
const FK = `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D foto,telling; uniform float f,wijd; uniform int eind; layout(location=0) out vec4 uit; layout(location=1) out float tel;
void main(){ vec4 c=texture(foto,uv); float t=texture(telling,uv).r; if(eind==1){ uit=c/max(t,.0005); tel=1.; }
  else { vec2 d=.75*exp2(wijd)/vec2(textureSize(telling,0)); float z=0.; for(int i=0;i<8;i++){ float a=float(i)*.7854; z+=textureLod(telling,uv+d*vec2(cos(a),sin(a))*(i%2==0?1.:.55),wijd).r; }      // zacht uitgevloeid, anders zie je de driehoekjes van het net
    z*=.125; t=max(z*z*z,.03)*step(.001,t)*f; uit=c*t; tel=t; } }`;

export class Kijkers {
  constructor(canvas, pad, { hi = 'hi', budget = 30 } = {}) {
    this.c = canvas; this.pad = pad; this.hi = hi; this.budget = budget; this.dieren = {}; this.tex = new Map(); this.blob = new Map(); this.tel = 0; this.bezig = 0; this.rij = [];
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); if (!gl) throw Error('geen webgl2');
    this.half = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    this.pD = this.prog(VS, FS); this.pK = this.prog(VK, FK); this.leeg = gl.createVertexArray(); gl.enable(gl.BLEND); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    this.fb = [null, null]; this.fbm = [0, 0];
  }
  prog(v, f) {
    const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); } return { p, u };
  }
  async laad(naam) {
    const [I, nb] = await Promise.all([fetch(`${this.pad}/${naam}/info.json`).then(r => r.json()), fetch(`${this.pad}/${naam}/net.bin`).then(r => r.arrayBuffer())]), gl = this.gl;
    const [nr, nk] = I.net, n = nr*nk, vao = gl.createVertexArray(), vb = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, nb, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1);
    const ix = []; for (let a = 0; a < nr-1; a++) for (let b = 0; b < nk-1; b++) { const i = a*nk+b; ix.push(i, i+1, i+nk, i+1, i+nk+1, i+nk); } const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null);
    const aantal = Object.keys(I.standen).length, D = { I, naam, vao, vb, n, m: ix.length, gB: aantal*n*6, Lf: Q('z', I.lijf), tint: hex(I.iris[0]).map((v, i) => Math.min(1, (v/Math.max(.02, hex(I.iris[1])[i]))**.8*1.05)) };
    D.rust = mul(Q('z', I.neu[0]), Q('y', -I.neu[1])); D.kc = mv(D.Lf, I.kopc); this.dieren[naam] = D; return D;
  }
  // ---- beelden: lo altijd in het geheugen, hi volgens wat net nodig was ----
  haal(naam, maat, k, voor = false) {
    const id = `${naam}/${maat}/${k}`; let t = this.tex.get(id); if (t) { t.op = ++this.tel; return t.klaar ? t : null; }
    t = { id, maat, klaar: false, op: ++this.tel }; this.tex.set(id, t); voor ? this.rij.unshift(t) : this.rij.push(t); this.pomp(); return null;
  }
  blobVan(id) { let b = this.blob.get(id); if (!b) { b = fetch(`${this.pad}/${id}.webp`).then(r => { if (!r.ok) throw Error(id); return r.blob(); }); this.blob.set(id, b); b.catch(() => this.blob.delete(id)); } return b; }
  pomp() {
    while (this.bezig < 4 && this.rij.length) {
      const t = this.rij.shift(); this.bezig++;
      this.blobVan(t.id).then(b => createImageBitmap(b, { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' })).then(bm => {
        const gl = this.gl; t.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bm); bm.close();
        for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameterf(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, 2); t.klaar = true; this.veeg();
      }).catch(() => this.tex.delete(t.id)).finally(() => { this.bezig--; this.pomp(); });
    }
  }
  veeg() { const L = [...this.tex.values()].filter(t => t.klaar && t.maat !== 'lo'); if (L.length <= this.budget) return; L.sort((a, b) => a.op - b.op).slice(0, L.length - this.budget).forEach(t => { this.gl.deleteTexture(t.t); this.tex.delete(t.id); }); }
  // ---- meetkunde ----
  naar3(D, mx, my) { const d = D.I.CD + D.I.MIK; return [(mx - W/2)/D.I.f*d, D.I.MIK, D.I.CZ + (960 - my)/D.I.f*d]; }        // mx,my in bronpunten (1080x1920)
  richt(D, m) { const d = sub(m, D.kc), y = Math.atan2(d[0], -d[1])/RAD, p = Math.atan2(d[2], Math.hypot(d[0], d[1]))/RAD; return [40*Math.tanh(.88*y/40), 21*Math.tanh(.84*p/21)]; }
  cel(D, yaw, pit) { const x = Math.max(0, Math.min(5.9999, (yaw + 36)/12)), y = Math.max(0, Math.min(3.9999, (pit + 18)/9)), i = x|0, j = y|0; let u = x-i, v = y-j; const s = t => t*t*(3-2*t); u = s(u); v = s(v); const L = [[j,i,(1-u)*(1-v)],[j,i+1,u*(1-v)],[j+1,i,(1-u)*v],[j+1,i+1,u*v]].map(([a,b,w]) => [`${a}${b}`, w]).filter(q => D.I.standen[q[0]]); if (L.length) return L;
    let b, bd = 1e9; for (const k in D.I.standen) { const S = D.I.standen[k], d = Math.hypot(S.yaw-yaw, S.pit-pit); if (d < bd) { bd = d; b = k; } } return [[b, 1]]; }
  stand(D, s) {                                                     // s: {yaw,pit,doel:[x,y,z],lid,oor:[..4],adem}
    const { I } = D, kop = mul(mul(mul(Q('z', s.yaw), Q('x', -s.pit)), Q('y', .16*s.yaw)), Q('y', -.65*I.neu[1])), kd = mul(mul(T(D.Lf), kop), T(D.rust)), [ax, h] = asHoek(kd), rk = mul(D.Lf, kd), up = mv(rk, [0,0,1]), blik = [], oogd = []; let lidy, lidz;
    I.ogen.forEach(e => {
      const p = mv(D.Lf, draai(e.m, I.piv, ax, h)), fw = mv(rk, e.n); let d = norm(sub(s.doel, p)); const c = dot(fw, d), mx = 38*RAD;
      if (c < Math.cos(mx)) { const q = norm(sub(d, fw.map(v => v*c))); d = fw.map((v, i) => v*Math.cos(mx) + q[i]*Math.sin(mx)); }
      const af = p[1] + I.CD; oogd.push(W/2 + p[0]/af*I.f, 960 - (p[2] - I.CZ)/af*I.f - Y0, e.R/af*I.f);
      const v = norm(sub(p, [0, -I.CD, I.CZ])), r = norm(cross(v, [0,0,1])), u = cross(r, v), cb = a => [dot(a, r), dot(a, u), -dot(a, v)]; blik.push(...cb(d));
      if (!lidy) { const fy = fw.map(a => -a), X = norm(cross(fy, up)); lidy = cb(fy); lidz = cb(cross(X, fy)); }
    });
    return { ax, h, blik, lidy, lidz, oogd };
  }
  zetStand(D, s, q, plaats) {
    const gl = this.gl, { p, u } = this.pD, I = D.I; gl.useProgram(p); gl.bindVertexArray(D.vao); gl.bindBuffer(gl.ARRAY_BUFFER, D.vb);
    gl.uniform4f(u.as_, ...q.ax, q.h); gl.uniform3fv(u.piv, I.piv); I.oren.forEach((b, i) => gl.uniform3f(u['oor'+i], b[0], I.kopc[1]+.08, b[2])); const o = s.oor || [0,0,0,0]; gl.uniform4f(u.oorh, ...o.map(v => v*RAD));
    gl.uniform1f(u.adem, s.adem || 0); gl.uniform2f(u.lijf, Math.cos(I.lijf*RAD), Math.sin(I.lijf*RAD)); gl.uniform3f(u.cam, I.f, I.CD, I.CZ); gl.uniform4f(u.plaats, ...plaats); gl.uniform2i(u.net, ...I.net);
    gl.uniform3fv(u.blik, q.blik); gl.uniform3fv(u.oogd, q.oogd); gl.uniform3fv(u.lidy, q.lidy); gl.uniform3fv(u.lidz, q.lidz); gl.uniform1f(u.lid, s.lid || 0); gl.uniform1f(u.irisr, I.irisr); gl.uniform1f(u.pupr, I.pupr*(s.pupil || 1)); gl.uniform3fv(u.tint, D.tint); gl.uniform3fv(u.lidkl, D.I.naam === 'shiba' ? [.93,.82,.68] : [1,1,1]); gl.uniform1f(u.donker, s.donker || 0); gl.uniform1f(u.gloed, s.gloed ?? 1);
  }
  laag(D, k, t, w) {
    const gl = this.gl, u = this.pD.u, S = D.I.standen[k]; gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform3fv(u.oog, S.oog.flatMap(o => [o[0], o[1]-Y0, o[2]])); gl.uniform1f(u.gewicht, w);
    gl.vertexAttribPointer(0, 3, gl.SHORT, true, 6, S.nr*D.n*6); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 4, D.gB + S.nr*D.n*4); gl.drawElements(gl.TRIANGLES, D.m, gl.UNSIGNED_SHORT, 0);
  }
  maat(w, h, dpr) { const c = this.c, a = Math.round(w*dpr), b = Math.round(h*dpr); if (c.width !== a || c.height !== b) { c.width = a; c.height = b; } this.dpr = dpr; }
  begin() { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.c.width, this.c.height); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); }
  // buf 0 = één stand (met diepte), buf 1 = de optelsom van vier standen; elk met een tweede beeld dat bijhoudt hoe zwaar elk punt meetelt
  buf(i, w, h) {
    const gl = this.gl, half = i === 1 && this.half; let b = this.fb[i]; if (b && b.w >= w && b.h >= h) return b; w = Math.ceil(w/64)*64; h = Math.ceil(h/64)*64; if (b) { gl.deleteTexture(b.t); gl.deleteTexture(b.g); gl.deleteFramebuffer(b.f); b.d && gl.deleteRenderbuffer(b.d); }
    const tex = (a, f, t) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, a, w, h, 0, f, t, null); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.LINEAR); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); return x; };
    b = this.fb[i] = { w, h, t: half ? tex(gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT) : tex(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE), g: half ? tex(gl.R16F, gl.RED, gl.HALF_FLOAT) : tex(gl.R8, gl.RED, gl.UNSIGNED_BYTE), f: gl.createFramebuffer() };
    gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); [b.t, b.g].forEach((t, j) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + j, gl.TEXTURE_2D, t, 0)); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); if (i === 0) { gl.bindTexture(gl.TEXTURE_2D, b.g); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    if (i === 0) { b.d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, b.d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, b.d); }
    if (half && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { this.half = false; b.w = 0; return this.buf(i, w, h); } return b;
  }
  kopieer(b, doel, deel, f, eind = 0, wijd = 0) { const gl = this.gl, { p, u } = this.pK; gl.useProgram(p); gl.bindVertexArray(this.leeg); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b.g); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, b.t); gl.uniform1i(u.telling, 1); gl.uniform1i(u.eind, eind); gl.uniform1f(u.wijd, wijd); gl.uniform4f(u.doel, ...doel); gl.uniform2f(u.deel, ...deel); gl.uniform1f(u.f, f); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  // groot dier: vier standen gemengd. x,y = linkerbovenhoek van het bronbeeld in css-px, s = css-px per bronpunt
  groot(D, st, x, y, s) {
    const gl = this.gl, r = this.dpr, w = Math.ceil(W*s*r), h = Math.ceil(H*s*r), q = this.stand(D, st), L = this.cel(D, st.yaw, st.pit).filter(a => a[1] > .004), F = [];
    for (const [k, g] of L) { const t = this.haal(D.naam, this.hi, k, true) || this.haal(D.naam, 'lo', k, true); if (t) F.push([k, g*g, t]); }   // gewicht in het kwadraat: een stand die bijna uitgedoofd is mag nergens de bovenhand krijgen
    const som = F.reduce((a, b) => a + b[1], 0); if (!som) return false;
    if (F.length === 1) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
    const wijd = Math.max(0, Math.log2(26*s*r)), A = this.buf(1, w, h), B = this.buf(0, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, A.f); gl.viewport(0, 0, A.w, A.h); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT);
    for (const [k, g, t] of F) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, B.f); gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); this.zetStand(D, st, q, [2/W, 2/H, -1, -1]); this.laag(D, k, t, 1); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
      gl.bindTexture(gl.TEXTURE_2D, B.g); gl.generateMipmap(gl.TEXTURE_2D);
      gl.bindFramebuffer(gl.FRAMEBUFFER, A.f); gl.viewport(0, 0, w, h); gl.blendFunc(gl.ONE, gl.ONE); this.kopieer(B, [-1,-1,1,1], [w/B.w, h/B.h], g/som, 0, wijd);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.c.width, this.c.height); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const cw = this.c.width/r, ch = this.c.height/r;
    this.kopieer(A, [x/cw*2-1, 1-y/ch*2, (x+W*s)/cw*2-1, 1-(y+H*s)/ch*2], [w/A.w, h/A.h], 1, 1); return true;
  }
  // klein dier (tribune): enkel de dichtste stand, rechtstreeks
  klein(D, st, x, y, s, maat = 'lo') {
    const gl = this.gl, c = this.cel(D, st.yaw, st.pit).sort((a, b) => b[1]-a[1]), cw = this.c.width/this.dpr, ch = this.c.height/this.dpr; let k = c[0]?.[0]; if (!k) return; if (st.k && c.some(q => q[0] === st.k && q[1] > .22)) k = st.k; st.k = k;
    const t = this.haal(D.naam, maat, k) || (maat !== 'lo' && this.haal(D.naam, 'lo', k)); if (!t) return; gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.zetStand(D, st, this.stand(D, st), [s/cw*2, -s/ch*2, x/cw*2-1, 1-y/ch*2]); this.laag(D, k, t, 1);
  }
}
export const BRON = { W, H, Y0 };

// veren voor kop, ogen en oren; elk dier heeft een eigen tempo
export class Leven {
  constructor(aard) { Object.assign(this, { yaw: 0, pit: 0, vy: 0, vp: 0, d: null, dv: [0,0,0], o: [0,0], ov: [0,0], lid: 0, knip: -1, volgende: 1.5 + Math.random()*3, t: Math.random()*9 }, aard); }
  stap(dt, K, D, doel, slaap = 0) {
    this.t += dt; const [ty, tp] = K.richt(D, doel), n = Math.max(1, Math.ceil(dt/.006)), h = dt/n, w = this.tempo, z = .78; if (!this.d) this.d = [...doel];
    for (let i = 0; i < n; i++) {
      const ay = (ty-this.yaw)*w*w - 2*z*w*this.vy, ap = (tp-this.pit)*w*w - 2*z*w*this.vp; this.vy += ay*h; this.vp += ap*h; this.yaw += this.vy*h; this.pit += this.vp*h;
      [ay, ap].forEach((a, j) => { this.ov[j] += (-this.o[j]*289 - 2*.26*17*this.ov[j] - a*.30)*h; this.o[j] += this.ov[j]*h; });
      const e = this.ogen || 26; for (let j = 0; j < 3; j++) { this.dv[j] += ((doel[j]-this.d[j])*e*e - 2*e*this.dv[j])*h; this.d[j] += this.dv[j]*h; }
    }
    this.volgende -= dt; if (this.volgende < 0) { this.knip = 0; this.volgende = Math.random() < .18 ? .22 : 2.2 + Math.random()*4; } let kn = 0; if (this.knip >= 0) { this.knip += dt; const q = this.knip; kn = q < .07 ? q/.07 : q < .11 ? 1 : Math.max(0, 1-(q-.11)/.14); if (q > .25) this.knip = -1; }
    this.slaap = (this.slaap || 0) + (slaap - (this.slaap || 0))*Math.min(1, dt*(slaap > (this.slaap || 0) ? 1.6 : 14)); const c = v => Math.max(-10, Math.min(10, v)), a = c(this.o[0]), b = c(this.o[1]), basis = this.moe || 0;
    return this.uit = Object.assign(this.uit || {}, { yaw: Math.max(-40, Math.min(40, this.yaw)), pit: Math.max(-21, Math.min(21, this.pit)), doel: this.d, lid: Math.max(kn, this.slaap, basis), oor: [a, b, a*.92, b*1.08], adem: Math.sin(this.t*2*Math.PI/(this.ritme || 2.8)) });
  }
}
