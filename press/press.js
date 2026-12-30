/* press.js: one live 3D scene, printed many ways. */
'use strict';
const GLSL_SKIN = `uniform highp sampler2D joints; uniform ivec4 fr; uniform vec3 mixf;   /* frames a0 a1 b0 b1, fractions and blend */
mat4x3 jm(int j,int f){ vec4 a=texelFetch(joints,ivec2(j*3,f),0),b=texelFetch(joints,ivec2(j*3+1,f),0),c=texelFetch(joints,ivec2(j*3+2,f),0); return mat4x3(a.x,b.x,c.x,a.y,b.y,c.y,a.z,b.z,c.z,a.w,b.w,c.w); }
mat4x3 jA(int j){ mat4x3 m=jm(j,fr.x)*(1.-mixf.x)+jm(j,fr.y)*mixf.x; if(mixf.z>0.) m=m*(1.-mixf.z)+(jm(j,fr.z)*(1.-mixf.y)+jm(j,fr.w)*mixf.y)*mixf.z; return m; }
mat4x3 bone(vec4 J,vec4 W){ return jA(int(J.x+.5))*W.x+jA(int(J.y+.5))*W.y+jA(int(J.z+.5))*W.z+jA(int(J.w+.5))*W.w; }`;
/* the tigress is only ever a radiograph: glass for the body, darker glass for the stripes, writing for the bones */
const HV = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec4 n; layout(location=2) in vec4 J; layout(location=3) in vec4 W; uniform mat4 VP,M; uniform float sc; ${GLSL_SKIN}
out vec3 N,w; out float mat; out vec3 r; void main(){ mat4x3 B=bone(J*255.,W); vec3 q=B*vec4(p*sc,1.); vec4 a=M*vec4(q,1.); w=a.xyz; N=mat3(M)*(mat3(B)*n.xyz); mat=n.w*127.; r=p; gl_Position=VP*a; }`;
const HX = `#version 300 es
precision highp float; in vec3 N,w; in float mat; in vec3 r; uniform vec3 eye,tint; uniform float gain; out vec4 o;
float hh(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); } float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }
void main(){ vec3 n=normalize(N), v=normalize(eye-w); float c=min(abs(dot(n,v)),1.); float path=1./(c*.96+.10), m=vn(r*vec3(9.,26.,20.))*.6+vn(r*vec3(30.,70.,60.))*.4; float t=.034+.030*m, hard=step(102.5,mat)*.16;
  float fres=pow(1.-c,2.6); vec3 col=mix(tint,vec3(.78,.88,1.),fres); o=vec4(col*(t*path+fres*.16+hard*path*.3)*gain,0.); }`;
/* stripes and whiskers: thin bands in the glass, without writing */
const BV = `#version 300 es
precision highp float; layout(location=0) in vec4 p; layout(location=1) in vec4 up; layout(location=2) in vec4 uv; layout(location=3) in vec4 J; layout(location=4) in vec4 W; uniform mat4 VP,M; uniform vec2 sizes; ${GLSL_SKIN}
out vec3 t; void main(){ mat4x3 B=bone(J*255.,W); vec3 q=B*vec4(p.xyz*sizes.x+up.xyz*sizes.y,1.); t=vec3(uv.y,uv.x,up.w); gl_Position=VP*(M*vec4(q,1.)); }`;
const BF = `#version 300 es
precision highp float; in vec3 t; uniform float gain,back; out vec4 o; /* back: how much of the far side shows through */
void main(){ float off=abs(t.y-.5)*2., aa=max(fwidth(off),1e-3), band=smoothstep(t.z+aa*.5,t.z-aa*.5,off); o=vec4(vec3(band*(gl_FrontFacing?1.:back)*gain),0.); }`;
/* bones: strips of writing that turn to face you. p: centre line, along. T: direction, how much of the width is bone. E: outwards (or, for flat bones, across). k: side and lines, which bone (and how faint), length, half width */
const NV = `#version 300 es
precision highp float; layout(location=0) in vec4 p; layout(location=1) in vec4 T; layout(location=2) in vec4 E; layout(location=3) in vec4 k; layout(location=4) in vec4 J; layout(location=5) in vec4 W; uniform mat4 VP,M; uniform vec3 eye; uniform vec2 sizes; ${GLSL_SKIN}
out vec3 t; flat out vec3 id; out float near; void main(){ mat4x3 B=bone(J*255.,W); float dim=floor(k.y*.001+.0001); mat3 R=mat3(M)*mat3(B); vec4 a=M*vec4(B*vec4(p.xyz*sizes.x,1.),1.); vec3 to=normalize(eye-a.xyz), x=normalize(R*T.xyz), e=R*E.xyz, up=abs(E.w)>.5?normalize(e):normalize(cross(to,x)+1e-5), face=abs(E.w)>.5?cross(x,up)*sign(E.w):e;
  float l=length(face), q=floor(k.x+.5), v=mod(q,2.); near=mix(.26,1.,mix(1.,smoothstep(-.35,.45,dot(face/max(l,1e-4),to)),min(l,1.)))*(1.-dim*.1); t=vec3(p.w*64.,v,T.w); id=vec3(floor(q*.5),k.y-dim*1000.,k.z/511.984375); a.xyz+=up*(k.w/32767.*sizes.y*(1.-2.*v)); gl_Position=VP*a; }`;
const NF = `#version 300 es
precision highp float; in vec3 t; flat in vec3 id; in float near; uniform sampler2D text; uniform vec3 tint; uniform float gain; uniform vec2 tr; /* rows, aspect of a row */ uniform float second[64]; out vec4 o;
void main(){ float k=id.x, wide=t.z, off=abs(t.y-.5)*2., aa=max(fwidth(off),1e-3), band=smoothstep(wide+aa*.5,wide-aa*.5,off), vv=t.y*k, li=clamp(floor(vv),0.,k-1.), row=mod(id.y*7.+3.,tr.x), u=(t.x+li*id.z)/tr.y+(id.y<tr.x-.5?0.:second[int(row+.5)]);
  vec2 g=vec2(t.x/tr.y,vv/tr.x); float a=textureGrad(text,vec2(u,(row+mix(.04,.96,vv-li))/tr.x),dFdx(g),dFdy(g)).r; o=vec4(tint*(a*1.05+.075+.13*smoothstep(wide-.24,wide,off))*band*near*gain,0.); }`;
/* flowers: every petal is one paragraph, printed on the petal line by line */
const PV = `#version 300 es
precision highp float;
layout(location=0) in vec2 uv; layout(location=1) in vec4 A; layout(location=2) in vec4 B;   /* A: azimuth, ring 0..1, length, width  B: seed, first line, lines, tint */
uniform mat4 VP, M; uniform float open, time; uniform vec4 Q[6]; uniform vec3 hot; /* petal being read, the one before it, how far between */
out vec2 q; out vec3 n, w; flat out vec4 b; flat out float lit;
float hh(float x){ return fract(sin(x*127.1)*43758.5453); }
vec3 petal(vec2 p){
  float u=p.x, v=p.y, k=A.y, sd=B.x, o=clamp(open*1.25-(1.-k)*.25,0.,1.); o=o*o*(3.-2.*o); float o2=o*mix(Q[5].x,1.,k);
  float L=Q[0].x*A.z*mix(Q[0].z,1.,k), W=Q[0].y*A.w*mix(Q[0].w,1.,k), a=mix(Q[1].x,Q[1].y,o2)+(hh(sd+3.)-.5)*.16, bb=mix(Q[1].z,Q[1].w,o2)+(hh(sd+5.)-.5)*.35*o, c=mix(Q[2].x,Q[2].y,o2);
  float r=mix(Q[2].z,Q[2].w,k), y=Q[5].y*(1.-k); const int N=9; float du=u/float(N); for(int i=0;i<N;i++){ float m=(float(i)+.5)*du, al=a+bb*m+c*m*m; r+=sin(al)*du*L; y+=cos(al)*du*L; }
  float al=a+bb*u+c*u*u; vec3 Nn=vec3(-cos(al),sin(al),0.); float prof=pow(max(sin(3.14159*pow(clamp(u*.965+.018,0.,1.),Q[3].x)),0.),Q[3].y), hw=W*prof+.012*L*(1.-u);
  float kp=mix(Q[3].z,Q[3].w,o)*(1.-.45*u); float x=hw*(abs(kp)<.02?v:sin(kp*v)/kp), z=hw*(abs(kp)<.02?0.:(1.-cos(kp*v))/kp);
  float e=abs(v); e=e*e*e; float ph=sd*17., rf=Q[4].x*hw*e*(sin(u*Q[4].y*6.283+ph+v*1.7)+.55*sin(u*Q[4].y*10.4+ph*1.7-v*2.3)+.35*sin(u*Q[4].y*19.+ph*2.3))*smoothstep(.12,.6,u); z+=rf; z-=Q[4].z*hw*exp(-v*v*60.)*(1.-u*.6);
  z+=Q[4].w*L*.05*sin(u*5.+sd*9.+time*.6)*u; float tw=(hh(sd+7.)-.5)*Q[5].z*u*u, cx=cos(tw), sx=sin(tw), x2=cx*x-sx*z, z2=sx*x+cx*z;
  vec3 P=vec3(r,y,0.)+Nn*z2+vec3(0,0,x2); float az=A.x+sin(time*.5+sd*6.)*.014*u, ca=cos(az), sa=sin(az); return vec3(ca*P.x-sa*P.z,P.y,sa*P.x+ca*P.z); }
void main(){ vec2 p=vec2(uv.x,uv.y*2.-1.); vec3 P=petal(p), Pu=petal(p+vec2(uv.x>.5?-.004:.004,0.)), Pv=petal(p+vec2(0.,p.y>0.?-.012:.012)), N=cross((Pu-P)*(uv.x>.5?-1.:1.),(Pv-P)*(p.y>0.?-1.:1.)); n=mat3(M)*normalize(N+1e-9); vec4 wp=M*vec4(P,1.); w=wp.xyz; q=vec2(uv.x,p.y); b=B; float id=float(gl_InstanceID); lit=max(abs(id-hot.x)<.5?hot.z:0.,abs(id-hot.y)<.5?1.-hot.z:0.); gl_Position=VP*wp; }`;
const PF = `#version 300 es
precision highp float; in vec2 q; in vec3 n, w; flat in vec4 b; flat in float lit; uniform vec3 eye, c0, c1, c2; uniform sampler2D text; uniform float gain, lines, write; out vec4 o;
float hh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
void main(){ float u=q.x, v=q.y; vec3 V=normalize(eye-w), N=normalize(n); float c=abs(dot(N,V)), path=1./(c*.94+.13), blot=vn(vec2(u*6.,v*4.)+b.x*13.), cell=vn(vec2(u*150.,v*95.)+b.x*77.);
  float mid=exp(-v*v*420.)*1.2*(1.-u*.75)+exp(-v*v*60.)*.3*(1.-u), rim=exp(-pow((1.-abs(v))*26.,2.))*.24, thin=.085+.07*blot+.05*(cell-.5);
  float vy=(v*.94+1.)*.5, fl=gl_FrontFacing?1.:-1.; if(fl<0.) vy=1.-vy; float ln=b.z, r=floor(vy*ln), f=fract(vy*ln); float tu=mix(.03,.97,u); float a=ln>0.?texture(text,vec2(tu,(b.y+r+mix(.02,.98,f))/lines)).r:0.; a*=smoothstep(.02,.10,u)*smoothstep(1.,.95,u);
  float edge=smoothstep(1.,.93,abs(v))*smoothstep(0.,.02,1.-u), t=thin+rim+.26*mid+.22*exp(-u*9.); float I=t*path*mix(.35,1.,edge)+a*write*mix(.55,1.,c);
  vec3 h=normalize(V+normalize(vec3(-.4,.8,.45))); float sp=pow(abs(dot(N,h)),70.)*.16; float k=smoothstep(0.,.62,u+(blot-.5)*.25); vec3 col=mix(c0,c1,smoothstep(0.,.34,k)); col=mix(col,c2,smoothstep(.25,1.,k)); col=mix(col,col.gbr,b.w*.14*(1.-c));
  vec3 li=(col*I*(1.+lit*.55)+col*a*write*lit*1.1+sp*vec3(.8,.9,1.))*gain; o=vec4(li,dot(li,vec3(.34,.4,.26))*lit); }`;
const TV = `#version 300 es
precision highp float; layout(location=0) in vec2 uv; layout(location=1) in vec4 A; layout(location=2) in vec4 B; layout(location=3) in vec4 C; uniform mat4 VP,M; uniform float open; out vec3 n,w; out float t; flat out float kind;
vec3 cur(float s){ vec3 a=A.xyz,b=B.xyz,c=C.xyz; if(B.w>.5){ float o=mix(.18,1.,open); b.xz*=o; c.xz*=o; b.y*=mix(.6,1.,open); c.y*=mix(.6,1.,open); } return mix(mix(a,b,s),mix(b,c,s),s); }
void main(){ float s=uv.x, a=uv.y*6.28318; vec3 P=cur(s), T=normalize(cur(min(s+.01,1.))-cur(max(s-.01,0.))), X=normalize(cross(T,abs(T.y)<.9?vec3(0,1,0):vec3(1,0,0))), Y=cross(X,T), N=X*cos(a)+Y*sin(a); float rad=B.w>.5?A.w+C.w*exp(-pow((s-.965)/.035,2.)):mix(A.w,C.w,s); vec4 wp=M*vec4(P+N*rad,1.); n=mat3(M)*N; w=wp.xyz; t=s; kind=B.w; gl_Position=VP*wp; }`;
const TF = `#version 300 es
precision highp float; in vec3 n,w; in float t; flat in float kind; uniform vec3 eye,c0,c1; uniform float gain; out vec4 o; void main(){ float c=abs(dot(normalize(n),normalize(eye-w))), I=.10+.75*pow(1.-c,2.2), an=smoothstep(.90,.95,t)*step(.5,kind); vec3 col=mix(c1,c0,an); I=mix(I,.55+.5*c,an)*mix(1.,.8+.5*t,step(.5,kind)); o=vec4(col*I*gain,0.); }`;
/* a radiograph turned into tone, so that it can be printed like anything else */
const VF = `#version 300 es
precision highp float; uniform sampler2D s; uniform vec2 px; uniform float k; out vec4 o; void main(){ vec4 c=texture(s,gl_FragCoord.xy*px); float m=dot(c.rgb,vec3(.34,.4,.26)), v=1.-exp(-m*k); o=vec4(1.-v,smoothstep(.12,.42,c.a/max(m,1e-4)),0.,smoothstep(.02,.07,v)); }`;
/* a photograph, cut out */
const IV = `#version 300 es
uniform vec4 r; out vec2 u; void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); u=q; gl_Position=vec4((r.xy+q*r.zw)*vec2(2,-2)+vec2(-1,1),0,1); }`;
const IF = `#version 300 es
precision highp float; in vec2 u; uniform sampler2D s; uniform vec2 lv; out vec4 o; void main(){ vec4 c=texture(s,u); float l=dot(c.rgb,vec3(.30,.56,.14)); o=vec4(clamp((l-lv.x)/(lv.y-lv.x),0.,1.),0.,0.,c.a); }`;
/* S0: length, width, inner length, inner width | S1: base angle closed, open, bend closed, open | S2: curl closed, open, radius inner, outer | S3: profile, cup closed, open | S4: ruffle, freq, groove, sway | S5: inner openness, inner lift, twist */
const SPECIES = {
  trillium: {
    S: [1.75, 0.66, 0.96, 1.02, 0.1, 0.72, 0.02, 0.45, 0, 0.95, 0.03, 0.05, 0.66, 0.7, 2.0, 0.5, 0.14, 1.6, 0.08, 0.5, 0.95, 0.02, 0.4, 0],
    st: 6,
    sl: 0.8
  },
  lily: {
    S: [1.95, 0.4, 0.96, 1.12, 0.1, 0.34, 0.02, 0.35, 0, 1.55, 0.03, 0.05, 0.78, 0.8, 2.0, 0.55, 0.15, 2.2, 0.09, 0.5, 0.92, 0.02, 0.5, 0],
    st: 6,
    sl: 1.18
  },
  iris: {
    S: [1.55, 0.62, 1.0, 0.92, 0.12, 0.85, 0.1, 1.75, 0, 0.35, 0.04, 0.05, 0.7, 0.72, 1.6, 0.42, 0.28, 2.6, 0.05, 0.5, 0.12, 0.04, 0.5, 0],
    st: 3,
    sl: 0.8
  },
  cosmos: {
    S: [1.45, 0.46, 0.9, 1, 0.08, 1.1, 0.0, 0.25, 0, 0.18, 0.05, 0.07, 0.62, 0.62, 1.6, 0.28, 0.1, 1.5, 0.04, 0.5, 0.95, 0.02, 0.3, 0],
    st: 44,
    sl: 0.46
  },
  lotus: {
    S: [1.6, 0.44, 0.62, 0.7, 0.02, 0.7, 0.0, 0.55, 0, -0.52, 0.05, 0.2, 0.74, 0.8, 1.7, 0.85, 0.05, 1.3, 0.03, 0.4, 0.45, 0.1, 0.25, 0],
    st: 30,
    sl: 0.5
  },
  peony: {
    S: [1.45, 0.5, 0.42, 0.58, 0.0, 0.92, 0.1, 0.46, 0, -0.7, 0.03, 0.18, 0.62, 0.64, 1.7, 0.8, 0.26, 2.0, 0.02, 0.5, 0.34, 0.16, 0.8, 0],
    st: 16,
    sl: 0.4
  }
};
const QV = `#version 300 es
void main(){ gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0,1); }`;
const DN = `#version 300 es
precision highp float; uniform sampler2D s; uniform vec2 px; out vec4 o; void main(){ vec2 u=gl_FragCoord.xy*px*2.,h=px; o=(texture(s,u)*4.+texture(s,u+h)+texture(s,u-h)+texture(s,u+vec2(h.x,-h.y))+texture(s,u+vec2(-h.x,h.y)))/8.; }`;
const UP = `#version 300 es
precision highp float; uniform sampler2D s,base; uniform vec2 px; uniform float k; out vec4 o; void main(){ vec2 u=gl_FragCoord.xy*px*.5,h=px*.5; vec4 a=texture(s,u+vec2(-h.x*2.,0))+texture(s,u+vec2(h.x*2.,0))+texture(s,u+vec2(0,h.y*2.))+texture(s,u-vec2(0,h.y*2.))+2.*(texture(s,u+h)+texture(s,u-h)+texture(s,u+vec2(h.x,-h.y))+texture(s,u+vec2(-h.x,h.y))); o=a/12.*k+texture(base,u); }`;
const CF = `#version 300 es
precision highp float; uniform sampler2D L,Bl,S,Ty,Gl; uniform highp usampler2D Ch; uniform sampler2D Ph; uniform vec4 phr; uniform vec2 res; uniform float px,time,sh; uniform vec4 win[14],look[14]; uniform int nw; uniform vec4 base,base2; uniform float wipe,full,spot; uniform vec4 zoom; /* mask zoom: cx, cy, k */ uniform vec4 lens; uniform vec4 lensLook; uniform vec2 grid; out vec4 o;
const vec3 C[7]=vec3[7](vec3(.862,.856,.838),vec3(.030,.029,.031),vec3(.930,.140,.070),vec3(.760,.790,.985),vec3(.985,.980,.965),vec3(.985,.700,.760),vec3(.775,.768,.748));
float hh(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }
float bay(vec2 p){ ivec2 i=ivec2(mod(p,4.)); int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[i.y*4+i.x])+.5)/16.; }
uniform float soft; vec4 S_(vec2 p){ return textureLod(S,p/res,0.); } vec4 A_(vec2 p,float c){ return textureLod(S,p/res,log2(c)*soft); } /* one point, or the average of a cell */ vec3 two(vec3 f,vec4 s){ return spot<0.?f:mix(f,C[int(spot+.5)],smoothstep(.35,.65,s.g)*step(.01,s.a)); } float ink(vec4 s){ return s.a*pow(1.-s.r,1.15); }
vec3 draw(vec2 p,vec4 k){ int st=int(k.x+.5); vec3 bg=C[int(k.y+.5)], fg=C[int(k.z+.5)]; float z=k.w*px;
  if(st==1||st==0){ vec2 u=p/res; vec2 d=u-.5; float ca=.0022*dot(d,d)*4.; vec3 l=vec3(texture(L,u+d*ca).r,texture(L,u).g,texture(L,u-d*ca).b), X=l+texture(Bl,u).rgb*.13; if(st==1){ vec3 n=1.-exp(-X*1.45); return bg+n*(1.-bg)+vec3(.006,.008,.016)*(1.-length(d)); } float m=dot(X,vec3(.34,.4,.26)), q=spot<0.?0.:min(texture(L,u).a,m); return bg*exp(-(m-q)*1.9*(1.-fg))*exp(-q*3.4*(1.-C[int(max(spot,0.)+.5)])); }
  if(st==2){ float c=7.*z; mat2 R=mat2(.7071,-.7071,.7071,.7071); vec2 q=R*p/c, i=floor(q)+.5; vec4 s=A_(transpose(R)*i*c,c); float v=s.a>.0?mix(.03,1.,ink(s))*s.a:0.; float a=1.2/c; float d=length(q-i), r=sqrt(v)*.80; float dot_=smoothstep(r+a,r-a,d); if(v>.52){ vec2 j=floor(q+.5); vec4 e=A_(transpose(R)*j*c,c); float w=1.-ink(e)*e.a, r2=sqrt(max(w,0.))*.74; dot_=1.-smoothstep(r2+a,r2-a,length(q-j)); } return mix(bg,two(fg,s),v<.012?0.:dot_); }
  if(st==3){ float c=11.*z; vec2 i=floor(p/c), f=fract(p/c); vec4 s=A_((i+.5)*c,c); float v=ink(s)*1.25+.10, on=s.a>.5&&v>bay(i)*.92?1.:0.; float g=1.6*px/c, a=.8/c; float sq=smoothstep(g-a,g+a,min(min(f.x,1.-f.x),min(f.y,1.-f.y))); vec3 r=mix(bg,two(fg,s),on*sq); vec2 of=vec2(3.,-2.); float m0=step(.5,S_((i+of+.5)*c).a), mx=step(.5,S_((i+of+vec2(1.5,.5))*c).a), my=step(.5,S_((i+of+vec2(.5,1.5))*c).a); float ln=max(abs(m0-mx)*smoothstep(1.-1.6*px/c-a,1.-1.6*px/c,f.x),abs(m0-my)*smoothstep(1.-1.6*px/c-a,1.-1.6*px/c,f.y)); vec3 lc=k.z>.5&&k.z<1.5?vec3(.10,.17,.95):C[1]; return mix(r,lc,ln*(1.-on*.0)); }
  if(st==4){ vec2 c=vec2(6.2,10.4)*z; vec2 i=floor(p/c), f=fract(p/c); vec4 s=A_((i+.5)*c,c.x); float v=ink(s)*s.a; float rows=floor(res.y/c.y); int n=int(i.x+(rows-1.-i.y)*ceil(res.x/c.x))+int(time*0.); ivec2 sz=textureSize(Ch,0); n=((n%(sz.x*sz.y))+sz.x*sz.y)%(sz.x*sz.y); uint ch=texelFetch(Ch,ivec2(n%sz.x,n/sz.x),0).r; vec2 gc=vec2(float(ch%16u),float(ch/16u)); float big=s.a>.5?mix(1.02,1.30,v):1.; vec2 e=(f-.5)/big+.5; float a=(e.x<0.||e.x>1.||e.y<0.||e.y>1.)?0.:texture(Gl,(gc+vec2(e.x,1.-e.y))/16.).r; a=smoothstep(.5-.22/big-(s.a>.5?.20*v:0.),.5+.28-(s.a>.5?.12*v:0.),a); return mix(bg,two(fg,s),a*(s.a>.5?mix(.34+.22*step(.01,soft),1.,smoothstep(.02,.45,v)):.17)); }
  if(st==5){ float c=5.2*z; vec4 s=S_(p); float h=s.a*(s.r-.25)*13.*z; float y=(p.y+h+p.x*.0)/c; float id=floor(y)+.5; vec4 e=S_(vec2(p.x,(id*c-h))); float v=e.a>.5?mix(.16,.98,ink(e)):.09; float d=abs(fract(y)-.5)*2., a=1.6/c; return mix(bg,two(fg,e),smoothstep(v+a,v-a,d)); }
  if(st==6){ vec4 s=S_(p); float g=(hh(floor(p/px)+floor(time*12.))-.5)*.16; return mix(bg,mix(two(fg,s),k.w>1.5?C[4]:bg*1.05,clamp((s.r-.04)*1.12+g,0.,1.)),s.a); }
  if(st==7){ vec4 s=S_(p); float g=(vn(p/px*.9)*.6+hh(floor(p/px*.7))*.4-.5)*.34, t=smoothstep(.50,.56,s.r+g), sp=step(.9992,hh(floor(p/px*.5)))*.5; return mix(mix(bg,fg,sp),mix(two(fg,s),bg,t),s.a); }
  if(st==9) return bg;
  if(st==8){ vec2 u=(vec2(p.x,res.y-p.y)/res-phr.xy)/phr.zw; if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.)))) return bg; vec4 f=texture(Ph,u); return mix(bg,f.rgb,f.a); }
  return bg; }
void main(){ vec2 p=gl_FragCoord.xy; vec2 q=vec2(p.x,res.y-p.y); vec2 m=(q-zoom.xy*res)/zoom.z+zoom.xy*res; vec4 k=base; vec3 c; bool hit=false; int at=-1; for(int i=0;i<nw;i++){ vec4 w=win[i]; if(m.x>=w.x&&m.x<w.x+w.z&&m.y>=w.y&&m.y<w.y+w.w){ at=i; } }
  float cov=0.; if(at>=0){ cov=texture(Ty,m/res).r; float fw=max(fwidth(cov),.02); cov=max(full,smoothstep(.5-fw,.5+fw,cov)); }
  vec4 bs=q.y<wipe?base2:base;  if(cov<.999) c=draw(p,bs); if(cov>.001){ vec3 e=draw(p,look[at]); c=cov>.999?e:mix(c,e,cov); }
  if(lens.z>1.){ float d=length(q-lens.xy)-lens.z, a=clamp(.5-d,0.,1.); if(a>0.){ vec3 e=draw(p,lensLook); c=mix(c,e,a); } c=mix(c,C[2],clamp(1.-abs(d)/(1.1*px),0.,1.)*0.); }
  if(wipe>0.&&wipe<res.y+4.*px&&cov<.5) c=mix(c,C[2],smoothstep(2.6*px,1.6*px,abs(q.y-wipe))); float gr=(hh(p+fract(time)*17.)-.5); c+=gr*.030; c*=1.-(vn(p/px*.35)*.5+vn(p/px*.06)*.5-.5)*.045; o=vec4(c,1.); }`;

function Press(cv, opt = {}) {
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: !!opt.keep, powerPreference: 'high-performance' });
  if (!gl || (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float'))) return null;
  const sh = (t, s) => {
      const o = gl.createShader(t);
      gl.shaderSource(o, s);
      gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o));
      return o;
    },
    prog = (v, f) => {
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, v));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
      const u = {};
      for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
        const n = gl.getActiveUniform(p, i).name;
        u[n.replace('[0]', '')] = gl.getUniformLocation(p, n);
      }
      return { p, u };
    };
  const pHX = prog(HV, HX),
    pB = prog(BV, BF),
    pN = prog(NV, NF),
    pD = prog(QV, DN),
    pU = prog(QV, UP),
    pC = prog(QV, CF),
    pP = prog(PV, PF),
    pT = prog(TV, TF),
    pV = prog(QV, VF),
    pI = prog(IV, IF);
  const buf = (t, d) => {
    const b = gl.createBuffer();
    gl.bindBuffer(t, b);
    gl.bufferData(t, d, gl.STATIC_DRAW);
    return b;
  };
  let W = 0,
    H = 0,
    X = [],
    ups = [],
    SR = null,
    ST = null,
    data = {},
    px = 1;
  const tex = (w, h, f, fm, ty, lin = true) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, fm, ty, null);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, lin ? gl.LINEAR : gl.NEAREST],
      [gl.TEXTURE_MAG_FILTER, lin ? gl.LINEAR : gl.NEAREST],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const fbo = (t) => {
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    if (t) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return f;
  };
  function size(w, h, d) {
    if (w === W && h === H && d === px) return;
    data.bloom = null;
    W = cv.width = w;
    H = cv.height = h;
    px = d;
    for (const x of [...X, ...ups]) {
      gl.deleteTexture(x.t);
      gl.deleteFramebuffer(x.f);
    }
    X = [];
    ups = [];
    let a = w,
      b = h;
    for (let i = 0; i < 7; i++) {
      const t = tex(a, b, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT);
      X.push({ t, f: fbo(t), w: a, h: b });
      a = Math.max(2, a >> 1);
      b = Math.max(2, b >> 1);
    }
    ups = X.slice(1, 6).map((x) => {
      const t = tex(x.w, x.h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT);
      return { t, f: fbo(t), w: x.w, h: x.h };
    });
    if (ST) {
      gl.deleteTexture(ST);
      gl.deleteFramebuffer(SR);
    }
    ST = tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE);
    SR = fbo(ST);
    data.soft = 0;
  }
  function loadTigress(j, b, bj, bb, sj, sb) {
    const nv = j.nv;
    let o = 0;
    const P = new Int16Array(b, o, nv * 3);
    o += nv * 6;
    o = (o + 3) & ~3;
    const N = new Int8Array(b, o, nv * 4);
    o += nv * 4;
    const J = new Uint8Array(b, o, nv * 4);
    o += nv * 4;
    const Wt = new Uint8Array(b, o, nv * 4);
    o += nv * 4;
    const faces = (n) => {
      const I = new Uint16Array(b, o, n * 3);
      o = (o + n * 6 + 3) & ~3;
      return I;
    };
    const I = faces(j.nf),
      few = faces(j.nl); /* the same animal in fewer triangles, for the sheet of twelve */
    const nf = j.clips.reduce((s, c) => s + c[2], 0),
      A = new Uint16Array(b, o, nf * j.nj * 12);
    const va = gl.createVertexArray();
    gl.bindVertexArray(va);
    const at = (i, d, n, t, q) => {
      buf(gl.ARRAY_BUFFER, d);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, t, q, 0, 0);
    };
    at(0, P, 3, gl.SHORT, true);
    at(1, N, 4, gl.BYTE, true);
    at(2, J, 4, gl.UNSIGNED_BYTE, true);
    at(3, Wt, 4, gl.UNSIGNED_BYTE, true);
    const all = new Uint16Array(I.length + few.length);
    all.set(I);
    all.set(few, I.length);
    buf(gl.ELEMENT_ARRAY_BUFFER, all);
    gl.bindVertexArray(null);
    const jt = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, jt);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, j.nj * 3, nf, 0, gl.RGBA, gl.HALF_FLOAT, A);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    data.tigress = {
      va,
      n: j.nf * 3,
      few: j.nl * 3,
      sc: j.scale,
      jt,
      clips: Object.fromEntries(j.clips.map((c) => [c[0], { o: c[1], n: c[2], d: c[3], loop: c[4] }]))
    };
    /* bones (writing) and stripes: corners of sixteen-bit numbers, then joints, weights and triangles */
    const strips = (q, bin, k) => {
      const v = gl.createVertexArray();
      gl.bindVertexArray(v);
      buf(gl.ARRAY_BUFFER, new Int16Array(bin, 0, q.nv * 4 * k));
      for (let i = 0; i < k; i++) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, 4, gl.SHORT, i < k - 1, k * 8, i * 8);
      }
      at(k, new Uint8Array(bin, q.nv * k * 8, q.nv * 4), 4, gl.UNSIGNED_BYTE, true);
      at(k + 1, new Uint8Array(bin, q.nv * (k * 8 + 4), q.nv * 4), 4, gl.UNSIGNED_BYTE, true);
      buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(bin, q.nv * (k * 8 + 8), q.ni));
      gl.bindVertexArray(null);
      return { va: v, n: q.ni, whiskers: q.whiskers, sizes: q.sizes };
    };
    data.bones = strips(bj, bb, 4);
    data.stripes = strips(sj, sb, 3);
  }
  /* lines of writing for the ribbons, letters for the printed page */
  function setText(lines, stream, font) {
    const R = Math.min(64, lines.length),
      h = R < 2 ? 8 : Math.min(innerWidth < 760 ? 44 : 64, Math.floor(gl.getParameter(gl.MAX_TEXTURE_SIZE) / R)) /* sharp enough to read a rib up close */,
      w = R * h,
      second = new Float32Array(64) /* where the second sentence of a row begins */,
      c = document.createElement('canvas');
    c.width = w;
    c.height = R * h;
    const x = c.getContext('2d');
    x.fillStyle = '#000';
    x.fillRect(0, 0, w, R * h);
    x.fillStyle = '#fff';
    x.font = `600 ${h * 0.78}px ${font}`;
    x.textBaseline = 'middle';
    for (let r = 0; r < R; r++) {
      let s = lines[r] + '  ';
      second[r] = (x.measureText(s).width / w) % 1;
      while (x.measureText(s).width < w) s += lines[(r * 5 + 7) % lines.length] + '  ';
      x.fillText(s, 0, (r + 0.53) * h);
    }
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    const an = gl.getExtension('EXT_texture_filter_anisotropic');
    if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    data.text = { t, rows: R, asp: w / h, second };
    const G = 64,
      k = document.createElement('canvas');
    k.width = k.height = G * 16;
    const y = k.getContext('2d');
    y.fillStyle = '#000';
    y.fillRect(0, 0, k.width, k.height);
    y.fillStyle = '#fff';
    y.textAlign = 'center';
    y.textBaseline = 'alphabetic';
    y.font = `600 ${G * 0.98}px ${font}`;
    const set = [...new Set(stream)].slice(0, 256),
      map = new Map(set.map((ch, i) => [ch, i]));
    set.forEach((ch, i) => {
      y.save();
      y.translate(((i % 16) + 0.5) * G, (((i / 16) | 0) + 0.8) * G);
      const m = y.measureText(ch).width;
      y.scale(Math.min(1.42, (G * 0.95) / Math.max(m, 1)), 1);
      y.fillText(ch, 0, 0);
      y.restore();
    });
    const gt = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, gt);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, k);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const cw = 256,
      ch = Math.ceil(stream.length / cw),
      cd = new Uint8Array(cw * ch);
    [...stream].forEach((s, i) => {
      cd[i] = map.get(s) ?? 0;
    });
    const ct = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, ct);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, cw, ch, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, cd);
    for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.NEAREST);
    data.gl = gt;
    data.ch = ct;
  }
  /* the big letters: a mask the size of the screen */
  function setType(c) {
    if (!data.ty) data.ty = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, data.ty);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
  const clipAt = (name, t) => {
    const c = data.tigress.clips[name];
    let f = c.loop ? ((((t / c.d) % 1) + 1) % 1) * c.n : Math.min(Math.max(t / c.d, 0), 1) * (c.n - 1);
    const i = Math.floor(f);
    return [c.o + (i % c.n), c.o + (c.loop ? (i + 1) % c.n : Math.min(i + 1, c.n - 1)), f - i];
  };
  const bindT = (pr, list) =>
    list.forEach(([n, t], i) => {
      if (pr.u[n] === undefined) return;
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform1i(pr.u[n], i);
    });
  function blur() {
    clipOn(false);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
    const pass = (pr, to, tx, set) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.f);
      gl.viewport(0, 0, to.w, to.h);
      gl.useProgram(pr.p);
      bindT(pr, tx);
      set(pr.u);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    for (let i = 1; i < X.length; i++) pass(pD, X[i], [['s', X[i - 1].t]], (u) => gl.uniform2f(u.px, 1 / X[i - 1].w, 1 / X[i - 1].h));
    let last = X[6];
    for (let i = 5; i >= 1; i--) {
      const to = ups[i - 1];
      pass(
        pU,
        to,
        [
          ['s', last.t],
          ['base', X[i].t]
        ],
        (u) => {
          gl.uniform2f(u.px, 1 / last.w, 1 / last.h);
          gl.uniform1f(u.k, 0.85);
        }
      );
      last = to;
    }
    data.bloom = last.t;
  }
  /* S: {VP, eye, cats: [{M, clip, t, flesh, stripes, bones, far}]}. develop() then turns the radiograph into tones for the other prints */
  function scene(S) {
    const T = data.tigress;
    const ready = (pr, c) => {
      const a = clipAt(c.clip, c.t);
      gl.useProgram(pr.p);
      bindT(pr, [
        ['joints', T.jt],
        ['text', data.text.t]
      ]);
      gl.uniform4i(pr.u.fr, a[0], a[1], a[0], a[1]);
      gl.uniform3f(pr.u.mixf, a[2], a[2], 0);
      gl.uniformMatrix4fv(pr.u.VP, false, S.VP);
      gl.uniformMatrix4fv(pr.u.M, false, c.M);
      if (pr.u.eye) gl.uniform3fv(pr.u.eye, S.eye);
    };
    clipOn(true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, X[0].f);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (const c of S.cats) {
      ready(pHX, c);
      gl.uniform1f(pHX.u.sc, T.sc);
      gl.uniform3f(pHX.u.tint, 0.4, 0.52, 0.8);
      gl.uniform1f(pHX.u.gain, c.flesh ?? 1.1);
      gl.bindVertexArray(T.va);
      gl.drawElements(gl.TRIANGLES, c.far ? T.few : T.n, gl.UNSIGNED_SHORT, c.far ? T.n * 2 : 0);
      const st = data.stripes,
        ns = st.n - st.whiskers;
      ready(pB, c);
      gl.uniform2f(pB.u.sizes, ...st.sizes);
      gl.bindVertexArray(st.va);
      gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR); /* stripes take light away, whiskers add it */
      gl.uniform1f(pB.u.gain, c.stripes ?? 0.75);
      gl.uniform1f(pB.u.back, 0.3);
      gl.drawElements(gl.TRIANGLES, ns, gl.UNSIGNED_SHORT, 0);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.uniform1f(pB.u.gain, 0.5);
      gl.uniform1f(pB.u.back, 1);
      gl.drawElements(gl.TRIANGLES, st.whiskers, gl.UNSIGNED_SHORT, ns * 2);
      ready(pN, c);
      gl.uniform3f(pN.u.tint, 0.95, 0.97, 1);
      gl.uniform1f(pN.u.gain, c.bones ?? 1);
      gl.uniform2f(pN.u.tr, data.text.rows, data.text.asp);
      gl.uniform1fv(pN.u.second, data.text.second);
      gl.uniform2f(pN.u.sizes, ...data.bones.sizes);
      gl.bindVertexArray(data.bones.va);
      gl.drawElements(gl.TRIANGLES, data.bones.n, gl.UNSIGNED_SHORT, 0);
    }
    blur();
  }
  const grid = (a, b) => {
    const v = [],
      ix = [];
    for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) v.push(i / a, j / b);
    for (let i = 0; i < a; i++)
      for (let j = 0; j < b; j++) {
        const k = i * (b + 1) + j;
        ix.push(k, k + 1, k + b + 1, k + 1, k + b + 2, k + b + 1);
      }
    return [new Float32Array(v), new Uint16Array(ix)];
  };
  const inst = (g, rows, k) => {
    const va = gl.createVertexArray();
    gl.bindVertexArray(va);
    buf(gl.ARRAY_BUFFER, g[0]);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    buf(gl.ELEMENT_ARRAY_BUFFER, g[1]);
    buf(gl.ARRAY_BUFFER, new Float32Array(rows.flat()));
    for (let i = 0; i < k; i++) {
      gl.enableVertexAttribArray(i + 1);
      gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, k * 16, i * 16);
      gl.vertexAttribDivisor(i + 1, 1);
    }
    gl.bindVertexArray(null);
    return { va, n: g[1].length, c: rows.length };
  };
  /* paragraphs: array of strings. Returns a flower with one petal for each. */
  function grow(name, paragraphs, font, opt = {}) {
    const n = paragraphs.length,
      GA = 2.39996323,
      sp = opt.species || (n <= 4 ? 'trillium' : n <= 7 ? 'lily' : n <= 10 ? 'cosmos' : n <= 16 ? 'lotus' : 'peony'),
      X0 = SPECIES[sp],
      rnd = (i) => {
        const x = Math.sin(i * 127.1 + 3.3 + name.length) * 43758.5453;
        return x - Math.floor(x);
      },
      med = [...paragraphs].map((p) => p.length).sort((a, b) => a - b)[n >> 1] || 1;
    const lh = 30,
      cw = 1024,
      c = document.createElement('canvas'),
      x = c.getContext('2d');
    x.font = `500 ${lh * 0.8}px ${font}`;
    const rows = [],
      lines = [];
    paragraphs.forEach((p, i) => {
      const ws = p.split(/\s+/),
        L = [];
      let s = '';
      for (const w of ws) {
        if (s && x.measureText(s + ' ' + w).width > cw - 8) {
          L.push(s);
          s = w;
        } else s = s ? s + ' ' + w : w;
      }
      if (s) L.push(s);
      const want = n > 16 ? 9 : n > 8 ? 11 : 15;
      let k = 0;
      while (L.length < want) L.push(L[k++]);
      const use = L.slice(0, Math.min(L.length, n > 16 ? 12 : 18));
      let a, q;
      if (n <= 7) {
        const half = n > 4 ? Math.ceil(n / 2) : n,
          ri = i < half ? 0 : 1,
          m = ri ? n - half : half;
        a = ((ri ? i - half : i) / m) * Math.PI * 2 + (ri ? Math.PI / m : 0);
        q = ri ? 1 : 0.86;
      } else {
        a = i * GA;
        q = (i + 0.5) / n;
      }
      const f = Math.min(1.22, Math.max(0.8, Math.pow(p.length / med, 0.22)));
      rows.push([
        a + (rnd(i) - 0.5) * 0.1,
        q,
        f * (0.95 + rnd(i + 9) * 0.1),
        0.94 + rnd(i + 19) * 0.14,
        rnd(i + 31) * 10,
        lines.length,
        use.length,
        rnd(i + 5)
      ]);
      lines.push(...use);
    });
    const sq = Math.min(1, 4096 / (lines.length * lh));
    c.width = cw;
    c.height = Math.floor(lines.length * lh * sq);
    x.fillStyle = '#000';
    x.fillRect(0, 0, c.width, c.height);
    x.setTransform(1, 0, 0, c.height / (lines.length * lh), 0, 0);
    x.fillStyle = '#fff';
    x.font = `500 ${lh * 0.8}px ${font}`;
    x.textBaseline = 'middle';
    lines.forEach((l, i) => x.fillText(l, 4, (i + 0.53) * lh));
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const an = gl.getExtension('EXT_texture_filter_anisotropic');
    if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    const st = [];
    for (let i = 0; i < X0.st; i++) {
      const a = i * GA + 0.3,
        thin = X0.st > 10,
        s = thin ? 0.16 + 0.22 * rnd(i) : 0.34,
        L = X0.sl * (thin ? 0.8 + 0.5 * rnd(i + 3) : 1);
      st.push([
        Math.cos(a) * 0.02,
        0.02,
        Math.sin(a) * 0.02,
        0.006,
        Math.cos(a) * s * 0.35,
        L * 0.62,
        Math.sin(a) * s * 0.35,
        1,
        Math.cos(a) * s * 1.5,
        L,
        Math.sin(a) * s * 1.5,
        thin ? 0.018 : 0.024
      ]);
    }
    if (X0.st < 10) st.push([0, 0, 0, 0.013, 0.03, X0.sl * 0.6, 0.02, 1, 0.1, X0.sl * 1.2, 0.05, 0.034]);
    st.push([0, 0.02, 0, 0.035, 0.12, -1.6, 0.05, 0, -0.25, -4.6, 0.3, 0.03]);
    const F = {
      petals: inst(PG || (PG = grid(72, 36)), rows, 2),
      stems: inst(TG || (TG = grid(40, 12)), st, 3),
      t,
      lines: lines.length,
      S: new Float32Array(X0.S),
      rows,
      n,
      gain: n > 16 ? 0.56 : n > 8 ? 0.8 : 1,
      sp
    };
    flowers[name] = F;
    return F;
  }
  let PG = null,
    TG = null;
  const flowers = {},
    photos = {};
  function flower(S) {
    const F = flowers[S.name];
    gl.disable(gl.DEPTH_TEST);
    clipOn(true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, X[0].f);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    if (F) {
      gl.useProgram(pP.p);
      bindT(pP, [['text', F.t]]);
      gl.uniformMatrix4fv(pP.u.VP, false, S.VP);
      gl.uniformMatrix4fv(pP.u.M, false, S.M);
      gl.uniform3fv(pP.u.eye, S.eye);
      gl.uniform1f(pP.u.open, S.open);
      gl.uniform1f(pP.u.time, S.time);
      gl.uniform4fv(pP.u.Q, F.S);
      gl.uniform3fv(pP.u.c0, S.c[0]);
      gl.uniform3fv(pP.u.c1, S.c[1]);
      gl.uniform3fv(pP.u.c2, S.c[2]);
      gl.uniform1f(pP.u.gain, (S.gain ?? 1) * F.gain);
      gl.uniform1f(pP.u.lines, F.lines);
      gl.uniform1f(pP.u.write, S.write ?? 0.55);
      gl.uniform3fv(pP.u.hot, S.hot || [-1, -1, 0]);
      gl.bindVertexArray(F.petals.va);
      gl.drawElementsInstanced(gl.TRIANGLES, F.petals.n, gl.UNSIGNED_SHORT, 0, F.petals.c);
      gl.useProgram(pT.p);
      gl.uniformMatrix4fv(pT.u.VP, false, S.VP);
      gl.uniformMatrix4fv(pT.u.M, false, S.M);
      gl.uniform3fv(pT.u.eye, S.eye);
      gl.uniform1f(pT.u.open, S.open);
      gl.uniform3fv(pT.u.c0, S.c[3] || [1, 0.55, 0.18]);
      gl.uniform3fv(pT.u.c1, [0.62, 0.8, 0.95]);
      gl.uniform1f(pT.u.gain, 0.75);
      gl.bindVertexArray(F.stems.va);
      gl.drawElementsInstanced(gl.TRIANGLES, F.stems.n, gl.UNSIGNED_SHORT, 0, F.stems.c);
    }
    blur();
  }
  /* where along a petal u lands: the same sums as petal() above, down its middle */
  function tip(name, i, open, time, u = 0.7) {
    const F = flowers[name];
    if (!F) return null;
    const [az, k, al, , sd] = F.rows[i],
      Q = F.S,
      mx = (a, b, t) => a + (b - a) * t,
      hh = (x) => {
        const v = Math.sin(Math.fround(x * 127.1)) * 43758.5453;
        return v - Math.floor(v);
      };
    let o = Math.min(1, Math.max(0, open * 1.25 - (1 - k) * 0.25));
    o = o * o * (3 - 2 * o);
    const o2 = o * mx(Q[20], 1, k),
      L = Q[0] * al * mx(Q[2], 1, k),
      a = mx(Q[4], Q[5], o2) + (hh(sd + 3) - 0.5) * 0.16,
      b = mx(Q[6], Q[7], o2) + (hh(sd + 5) - 0.5) * 0.35 * o,
      c = mx(Q[8], Q[9], o2);
    let r = mx(Q[10], Q[11], k),
      y = Q[21] * (1 - k);
    const du = u / 9;
    for (let j = 0; j < 9; j++) {
      const m = (j + 0.5) * du,
        g = a + b * m + c * m * m;
      r += Math.sin(g) * du * L;
      y += Math.cos(g) * du * L;
    }
    const w = az + Math.sin(time * 0.5 + sd * 6) * 0.014 * u;
    return [Math.cos(w) * r, y, Math.sin(w) * r];
  }
  /* radiograph -> tone */
  function develop(k = 1.6, soft = 0) {
    clipOn(true);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, SR);
    gl.viewport(0, 0, W, H);
    gl.useProgram(pV.p);
    bindT(pV, [['s', X[0].t]]);
    gl.uniform2f(pV.u.px, 1 / W, 1 / H);
    gl.uniform1f(pV.u.k, k);
    gl.bindVertexArray(null);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    data.soft = soft;
    if (!soft) return;
    clipOn(false);
    gl.bindTexture(gl.TEXTURE_2D, ST);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST);
  }
  function setPhoto(name, img) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    photos[name] = t;
  }
  /* r: x, y, w, h as fractions of the screen */
  function photo(name, r, lv = [0.02, 0.86]) {
    data.soft = 0;
    clipOn(false);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, SR);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (!photos[name]) return;
    photos.now = photos[name];
    photos.rect = r;
    clipOn(true);
    gl.useProgram(pI.p);
    bindT(pI, [['s', photos[name]]]);
    gl.uniform4f(pI.u.r, ...r);
    gl.uniform2f(pI.u.lv, ...lv);
    gl.bindVertexArray(null);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  /* K: {win:[[x,y,w,h]..] px, look:[[style,bg,fg,scale]..], base, zoom:[cx,cy,k], lens:[x,y,r], lensLook, time} */
  let clip = null;
  const clipOn = (on) => {
    if (on && clip) {
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, clip[0], W, clip[1]);
    } else gl.disable(gl.SCISSOR_TEST);
  };
  function region(y0, y1) {
    clip = y0 === undefined ? null : [Math.max(0, Math.round(H - y1)), Math.min(H, Math.round(H - y0)) - Math.max(0, Math.round(H - y1))];
  }
  function print(K, target = null) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    clipOn(true);
    gl.viewport(0, 0, W, H);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(pC.p);
    bindT(pC, [
      ['L', X[0].t],
      ['Bl', data.bloom || X[6].t],
      ['S', ST],
      ['Ty', data.ty || ST],
      ['Gl', data.gl],
      ['Ch', data.ch],
      ['Ph', photos.now || data.gl]
    ]);
    if (pC.u.phr) gl.uniform4fv(pC.u.phr, photos.rect || [0, 0, 0, 0]);
    const n = K.win ? K.win.length : 0;
    gl.uniform1i(pC.u.nw, n);
    if (n) {
      gl.uniform4fv(pC.u.win, new Float32Array(K.win.flat()));
      gl.uniform4fv(pC.u.look, new Float32Array(K.look.flat()));
    }
    gl.uniform4fv(pC.u.base, K.base);
    gl.uniform4fv(pC.u.base2, K.base2 || K.base);
    gl.uniform1f(pC.u.wipe, K.wipe ?? -1);
    gl.uniform1f(pC.u.full, K.solidType ? 1 : 0);
    gl.uniform1f(pC.u.spot, K.spot ?? -1);
    gl.uniform4f(pC.u.zoom, ...(K.zoom || [0.5, 0.5, 1]), 0);
    gl.uniform4f(pC.u.lens, ...(K.lens || [0, 0, 0]), 0);
    gl.uniform4fv(pC.u.lensLook, K.lensLook || [4, 0, 1, 1]);
    gl.uniform2f(pC.u.res, W, H);
    gl.uniform1f(pC.u.px, px);
    gl.uniform1f(pC.u.soft, data.soft || 0);
    gl.uniform1f(pC.u.time, K.time || 0);
    gl.bindVertexArray(null);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    clipOn(false);
  }
  return {
    gl,
    size,
    region,
    loadTigress,
    setText,
    setType,
    scene,
    print,
    grow,
    tip,
    flower,
    develop,
    setPhoto,
    photo,
    flowers,
    photos,
    prog,
    buf,
    data,
    get W() {
      return W;
    },
    get H() {
      return H;
    }
  };
}
const M4 = {
  persp: (f, a, n, r) => {
    const t = 1 / Math.tan(f / 2);
    return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, (2 * r * n) / (n - r), 0];
  },
  mul: (a, b) => {
    const o = new Array(16).fill(0);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    return o;
  },
  look: (e, t, u) => {
    const s = (a, b) => a.map((x, i) => x - b[i]),
      d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
      n = (a) => {
        const l = Math.hypot(...a) || 1;
        return a.map((x) => x / l);
      },
      c = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
      z = n(s(e, t)),
      x = n(c(u, z)),
      y = c(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -d(x, e), -d(y, e), -d(z, e), 1];
  },
  rz: (a) => {
    const c = Math.cos(a),
      n = Math.sin(a);
    return [c, n, 0, 0, -n, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  },
  to: (m, p) => [0, 1, 2, 3].map((r) => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]),
  trs: (p, ry, s) => {
    const c = Math.cos(ry) * s,
      n = Math.sin(ry) * s;
    return [c, 0, -n, 0, 0, s, 0, 0, n, 0, c, 0, ...p, 1];
  }
};
/* super-black letters: blocks with the smallest cuts that still read. unit box, y down */
const BLOCK = {
  H: 'M0 0H.42V.40H.58V0H1V1H.58V.60H.42V1H0Z',
  A: 'M.22 0H.78L1 1H.60L.575 .84H.425L.40 1H0ZM.5 .30L.452 .60H.548Z',
  Y: 'M0 0H.37L.5 .30L.63 0H1L.72 .60V1H.28V.60Z',
  D: 'M0 0H.58Q1 0 1 .5Q1 1 .58 1H0ZM.43 .25V.75Q.57 .75 .57 .5Q.57 .25 .43 .25Z',
  E: 'M0 0H1V.27H.44V.38H.94V.62H.44V.73H1V1H0Z',
  N: 'M0 0H.40L.60 .47V0H1V1H.60L.40 .53V1H0Z',
  P: 'M0 0H.62Q1 0 1 .33Q1 .67 .62 .67H.44V1H0ZM.44 .23V.43Q.57 .43 .57 .33Q.57 .23 .44 .23Z',
  R: 'M0 0H.62Q1 0 1 .30Q1 .50 .86 .575L1 1H.58L.47 .66H.44V1H0ZM.44 .21V.41Q.57 .41 .57 .31Q.57 .21 .44 .21Z',
  K: 'M0 0H.42V.36L.58 0H1L.76 .48L1 1H.58L.42 .62V1H0Z'
};
function blockType(c, rows, box, gap) {
  const x = c.getContext('2d');
  x.fillStyle = '#000';
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#fff';
  const rh = (box.h - gap * (rows.length - 1)) / rows.length,
    win = [];
  rows.forEach((r, ri) => {
    const cw = (box.w - gap * (r.length - 1)) / r.length;
    [...r].forEach((l, i) => {
      const X = box.x + i * (cw + gap),
        Y = box.y + ri * (rh + gap);
      x.save();
      x.translate(X, Y);
      x.scale(cw, rh);
      x.fill(new Path2D(BLOCK[l]), 'evenodd');
      x.restore();
      win.push([X - 1, Y - 1, cw + 2, rh + 2]);
    });
  });
  return win;
}
