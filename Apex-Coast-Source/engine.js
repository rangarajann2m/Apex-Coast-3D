// Lightweight WebGL 2 renderer. World units are metres, +Z is forward.
"use strict";
const $=id=>document.getElementById(id),canvas=$('scene'),gpu=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});
const gl=gpu||new Proxy({},{get:()=>()=>true});
const {sin,cos,abs,min,max,sqrt,hypot,atan2,floor,PI,exp}=Math,tau=2*PI,clamp=(x,l=0,h=1)=>min(h,max(l,x)),mix=(x,y,t)=>x+(y-x)*t,wrap=(x,m)=>((x%m)+m)%m,angle=a=>atan2(sin(a),cos(a));
let seed=417;
function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const pick=a=>a[floor(random()*a.length)],sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d],unit=a=>{let m=hypot(...a)||1;return a.map(v=>v/m)},rgb=h=>[(h>>16)/255,((h>>8)&255)/255,(h&255)/255];
function shader(type,str){let s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+str);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
function program(v,f){let p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p}
const shared=`
uniform vec3 eye, rightV, upV, front, sun;
uniform vec2 lens;
uniform sampler2D grain;
float noise(vec2 p){return textureLod(grain,p/512.,0.).r;}
`;
const sky=program(`
out vec2 pos;
void main(){pos=vec2((gl_VertexID==1)?3.:-1.,(gl_VertexID==2)?3.:-1.);gl_Position=vec4(pos,1.,1.);}
`,shared+`
in vec2 pos;out vec4 color;
void main(){
 vec3 d=normalize(front+pos.x*lens.x*rightV+pos.y*lens.y*upV);
 float v=max(0.,d.y), s=max(0.,dot(sun,d));
 vec3 c=mix(vec3(1.,.835,.663),vec3(.37,.68,.89),smoothstep(0.,.32,v));
 c=mix(c,vec3(.055,.28,.56),smoothstep(.23,1.,v));
 vec2 q=d.xz/(.03+v)*vec2(3.,8.);
 float n=noise(q)*.53+noise(q*2.32)*.24+noise(q*5.3)*.13+noise(q*12.)*.07+noise(q*26.)*.03;
 c=mix(c,vec3(1.,.938,.836),smoothstep(.52,.75,n)*.67*smoothstep(0.,.14,v));
 c+=vec3(.35,.22,.095)*pow(s,9.)+vec3(.65,.46,.22)*pow(s,80.)+vec3(1.,.95,.65)*smoothstep(.99935,.99955,s);
 color=vec4(c,1.);
}`);
const mesh=program(shared+`
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 tint;
layout(location=3) in vec3 uvk;
uniform vec3 origin;
uniform mat3 rotation;
out vec3 w,n,col,uv;
void main(){
 w=rotation*point+origin;n=rotation*normal;col=tint;uv=uvk;
 vec3 rel=w-eye; float z=dot(rel,front);
 gl_Position=vec4(dot(rel,rightV)/lens.x,dot(rel,upV)/lens.y,z*1.00016-.16001,z);
}`,shared+`
in vec3 w,n,col,uv;
out vec4 color;
uniform sampler2D atlas;
uniform vec3 paint;
uniform float brake,boost;
void main(){
 vec3 N=normalize(n),V=eye-w;float dist=length(V);V/=dist;
 if(dot(N,V)<0.)N=-N;
 float l=max(dot(N,sun),0.);
 vec3 light=vec3(.54,.61,.72)+N.y*.21+vec3(.58,.47,.325)*l;
 vec3 c=col*light;
 vec3 R=reflect(-V,N);float spec=max(dot(sun,R),0.);
 float k=uv.z;
 float a=1.;
 if(k>.5&&k<1.5){
   float g=texture(grain,w.xz*.175).r-.5;
   float f=texture(grain,w.xz*.011).r-.5;
   c+=g*.102+f*.052+.017*sin(uv.x*17.);
   c+=vec3(1.,.72,.44)*(.075+g*.09)*pow(spec,9.);
   c*=1.-.18*smoothstep(.83,1.,abs(uv.x));
 }else if(k>1.5&&k<3.5){
   vec3 base=k<2.5?paint:col;
   float fr=pow(1.-abs(dot(N,V)),3.);
   float h=R.y+.033*sin(R.x*17.)+.03*sin(R.z*24.);
   vec3 env=mix(vec3(.08,.105,.14),vec3(.88,.89,.89),smoothstep(-.05,.025,h));
   env=mix(env,vec3(.185,.40,.63),smoothstep(.025,.65,h));
   float panes=smoothstep(.28,.3,fract(atan(R.z,R.x)*2.8));
   env*=1.-.55*panes*(1.-smoothstep(.035,.28,h));
   c=base*light*(.95+.19*N.y)+env*(.19+.56*fr)+vec3(1.,.84,.65)*(pow(spec,110.)*.98+pow(spec,8.)*.14);
   if(k>2.5)c=base+env*(.43+.48*fr)+vec3(1.,.86,.6)*pow(spec,145.);
 }else if(k>3.5&&k<4.5){c=col*(1.+.85*brake)+vec3(.15,.048,.027)*brake;}
 else if(k>4.5&&k<5.5){c=texture(atlas,uv.xy).rgb*(.83+.24*l);}
 else if(k>5.5&&k<6.5){
   vec2 cell=floor(uv.xy);
   float b=fract(sin(dot(cell,vec2(7.1,35.6)))*428.9);
   vec2 edge=fract(uv.xy);
   c=mix(c,vec3(.23,.38,.50)*(.83+.27*b)+vec3(.17,.126,.085)*pow(spec,6.),step(.08,edge.x)*step(.23,edge.y));
   if(b>.965)c=vec3(.98,.81,.53);
 }else if(k>6.5&&k<7.5){
   float f=texture(grain,w.xz*vec2(.008,.07)).r;
   c=mix(vec3(.042,.42,.51),vec3(.75,.8,.82),.55*(1.-V.y))+f*.072+pow(spec,16.)*vec3(1.,.7,.36)*smoothstep(.46,.83,f);
 }else if(k>7.5&&k<8.5){c=col;a=1.-smoothstep(.52,1.,max(abs(uv.x),abs(uv.y)));}
 else if(k>8.5&&k<9.5){if(boost<.1)discard;c=mix(vec3(.19,.5,1.),vec3(.99,.99,1.),uv.y);}
 else if(k>9.5&&k<10.5){c=col;}
 else if(k>10.5&&k<11.5){c*=.72+texture(grain,w.xz*.02).r*.57;}
 else if(k>11.5){c=col;a=clamp(uv.x,0.,1.);}
 float fog=1.-exp(-.0021*max(0.,dist-12.));
 color=vec4(mix(c,vec3(.905,.824,.751),fog),a);
}`);
let active;
const loc=name=>gl.getUniformLocation(active,name),v3=(name,p)=>gl.uniform3fv(loc(name),p);
function texture(slot,source){gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}
function sheet(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
let noise=sheet(512,512),img=noise.createImageData(512,512);
for(let i=0;i<img.data.length;i+=4){img.data[i]=floor(random()*256);img.data[i+3]=255}
noise.putImageData(img,0,0);texture(0,noise.canvas);
let signs=sheet(1024,1024);
function label(i,txt,bg,fg,slant=true){
 let c=signs;c.save();c.translate(0,i*128);c.fillStyle=bg;c.fillRect(0,0,1024,128);c.fillStyle=fg;c.font=(slant?'italic ':'')+'1000 100px Arial,sans-serif';c.textAlign='center';c.translate(512,99);c.scale(918/c.measureText(txt).width,1);c.fillText(txt,0,0);c.restore()
}
label(0,'///  APEX  COAST','#12161e','#d3ff32');label(1,'APEX  •  MOTORSPORT','#d3ff32','#101319');
label(2,'R A P I D    /    07','#f64224','#fff');label(3,'COASTLINE    GT','#faf9f3','#151722');label(4,'APEX  01','#fff6d7','#121519',false);
label(5,'››››››››','#11161e','#ffef2e',false);label(6,'‹‹‹‹‹‹‹‹','#11161e','#ffef2e',false);label(7,'S T A R T   /   F I N I S H','#191e29','#fff');texture(1,signs.canvas);
gl.enable(gl.DEPTH_TEST);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
let verts=[],view,forward;
function tri(a,b,c,color,k=0,u=[0,0],v=[0,1],t=[1,1],normals){
 let n=normals||Array(3).fill(unit(cross(sub(b,a),sub(c,a)))),co=rgb(color);
 verts.push(...a,...n[0],...co,...u,k,...b,...n[1],...co,...v,k,...c,...n[2],...co,...t,k)
}
function quad(a,b,c,d,color,k=0,r=[0,0,1,1],ns){
 let [x,y,X,Y]=r,A=[x,y],B=[x,Y],C=[X,Y],D=[X,y];
 tri(a,b,c,color,k,A,B,C,ns&&[ns[0],ns[1],ns[2]]);tri(a,c,d,color,k,A,C,D,ns&&[ns[0],ns[2],ns[3]])
}
function sign(a,b,c,d,i){quad(a,b,c,d,0xffffff,5,[.004,i/8+.001,.996,(i+1)/8-.001])}
function box(x,y,z,w,h,d,c,k=0,yaw=0){
 let s=sin(yaw),q=cos(yaw),a=[];
 for(let i=0;i<8;i++){let X=(i&1?1:-1)*w/2,Z=(i&4?1:-1)*d/2;a.push([x+X*q+Z*s,y+(i&2?1:-1)*h/2,z+Z*q-X*s])}
 for(let [i,j,l,m] of [[0,2,3,1],[4,6,7,5],[0,1,5,4],[2,3,7,6],[0,4,6,2],[1,5,7,3]])quad(a[i],a[j],a[l],a[m],c,k)
}
function pole(a,b,r,R,c,num=6,k=0){
 let axis=unit(sub(b,a)),u=unit(cross(axis,abs(axis[1])>.98?[1,0,0]:[0,1,0])),v=cross(axis,u);
 function p(pt,i,r){return pt.map((x,j)=>x+r*(u[j]*sin(i*tau/num)+v[j]*cos(i*tau/num)))}
 for(let i=0;i<num;i++)quad(p(a,i,r),p(b,i,R),p(b,i+1,R),p(a,i+1,r),c,k)
}
function pack(){
 if(!gpu){let data=new Float32Array(verts);verts=[];return {data}}
 let vao=gl.createVertexArray(),vbo=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
 for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,48,i*12)}
 let size=verts.length/12;verts=[];return {vao,vbo,size}
}
function dispose(m){gl.deleteBuffer(m.vbo);gl.deleteVertexArray(m.vao)}
function begin(eye,target,fov){
 let front=unit(sub(target,eye)),right=unit(cross([0,1,0],front)),up=cross(front,right),t=Math.tan(fov*PI/360);
 view=eye;forward=front;if(!gpu)return cpuBegin(eye,right,up,front,t);gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.DEPTH_BUFFER_BIT);
 for(active of [sky,mesh]){
 gl.useProgram(active);v3('eye',eye);v3('front',front);v3('upV',up);v3('rightV',right);v3('sun',unit([.57,.36,.85]));gl.uniform2f(loc('lens'),t*canvas.width/canvas.height,t);gl.uniform1i(loc('grain'),0);
 if(active===sky){gl.disable(gl.DEPTH_TEST);gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST)}
 }
 gl.uniform1i(loc('atlas'),1);
}
function draw(m,x=0,y=0,z=0,yaw=0,roll=0,spin=0){
 let s=sin(yaw),c=cos(yaw),a=sin(roll),b=cos(roll),p=sin(spin),q=cos(spin);
 let rot=[c*b,a,-s*b,-c*a*q+s*p,b*q,s*a*q+c*p,c*a*p+s*q,-b*p,-s*a*p+c*q];if(!gpu)return cpuDraw(m.data,x,y,z,rot);v3("origin",[x,y,z]);gl.uniformMatrix3fv(loc("rotation"),false,rot);gl.bindVertexArray(m.vao);gl.drawArrays(gl.TRIANGLES,0,m.size)
}
// Reuse a single dynamic buffer for the most recent tyre marks.
let skidBuffer=null,marks=[],lastMark=null;
function skidStep(c){
 if(!c.sliding||abs(c.v)<5){lastMark=null;return}
 if(lastMark&&hypot(lastMark.x-c.x,lastMark.z-c.z)<.65)return;
 let p={x:c.x,z:c.z,s:sin(c.yaw),q:cos(c.yaw)};
 if(lastMark){marks.push([lastMark,p]);if(marks.length>108)marks.shift()}
 lastMark=p
}
function drawSkids(){
 if(!marks.length)return;
 function corner(p,d){return [p.x+d*p.q-1.45*p.s,.023,p.z-d*p.s-1.45*p.q]}
 for(let [a,b] of marks)for(let s of [-1,1]){
 let u=s*.792,v=s*1.03;
 quad(corner(a,u),corner(b,u),corner(b,v),corner(a,v),0x2c2e34,1)
 }
 if(!skidBuffer||!gpu)skidBuffer=pack();
 else{gl.bindBuffer(gl.ARRAY_BUFFER,skidBuffer.vbo);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.DYNAMIC_DRAW);skidBuffer.size=verts.length/12;verts=[]}
 draw(skidBuffer)
}
