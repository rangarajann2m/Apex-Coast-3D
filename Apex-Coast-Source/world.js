// Closed Catmull-Rom courses, resampled at a constant arc length.
const routes=[
 [[0,0],[0,182],[-41,315],[-195,383],[-352,342],[-423,237],[-380,112],[-271,34],[-292,-85],[-408,-217],[-338,-365],[-165,-384],[-32,-271],[0,-143]],
 [[0,0],[0,160],[-45,273],[-175,291],[-242,221],[-225,120],[-301,78],[-406,148],[-438,281],[-585,349],[-714,237],[-678,87],[-535,13],[-441,-101],[-491,-233],[-390,-360],[-217,-325],[-206,-202],[-142,-144],[-43,-129]]
], names=['Pacific Run','Harbour Bend'];
let path=[],lengthM,step,world=[],background,course=0;
function buildPath(){
 let a=routes[course],p=[],d=0;
 for(let i=0;i<a.length;i++){
 let [A,B,C,D]=[-1,0,1,2].map(j=>a[wrap(i+j,a.length)]);
 for(let j=0;j<160;j++){
 let t=j/160,[x,z]=[0,1].map(k=>B[k]+.5*t*(C[k]-A[k]+t*((2*A[k]-5*B[k]+4*C[k]-D[k])+t*(3*(B[k]-C[k])+D[k]-A[k]))));
 if(p.length)d+=hypot(x-p.at(-1).x,z-p.at(-1).z);p.push({x,z,d})
 }}
 lengthM=d+hypot(p.at(-1).x,p.at(-1).z);p.push({...p[0],d:lengthM});
 let count=Math.round(lengthM/64)*32;step=lengthM/count;path=[];let j=0;
 for(let i=0;i<count;i++){let t=i*step;while(p[j+1].d<t)j++;let A=p[j],B=p[j+1],f=(t-A.d)/(B.d-A.d);path.push({x:mix(A.x,B.x,f),z:mix(A.z,B.z,f)})}
 path.forEach((p,i)=>{let a=path[wrap(i-1,count)],b=path[(i+1)%count];p.yaw=atan2(b.x-a.x,b.z-a.z);p.s=sin(p.yaw);p.c=cos(p.yaw)})
}
function at(d,offset=0){
 let i=wrap(d/step,path.length),a=path[floor(i)],b=path[(floor(i)+1)%path.length],f=i%1;
 return {x:mix(a.x,b.x,f)+offset*mix(a.c,b.c,f),z:mix(a.z,b.z,f)-offset*mix(a.s,b.s,f),yaw:a.yaw+angle(b.yaw-a.yaw)*f}
}
function bend(d,range=36){return angle(at(d+range).yaw-at(d).yaw)/range}
function building(x,z,w,h,d){
 let c=pick([0xb4b5b2,0xe8dfc9,0x718294,0x8c9ba7,0xcfc7b9]);
 let a=[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
 for(let i=0;i<4;i++){let [u,v]=a[i],[U,V]=a[(i+1)%4];quad([u,-2,v],[u,h,v],[U,h,V],[U,-2,V],c,6,[0,0,Math.round((i%2?d:w)/2.55),Math.round(h/3.6)])}
 box(x,h,z,w+.44,1,d+.44,c);box(x,h+1,z,w*.59,2.4,d*.55,0x889399);
 if(h>48){pole([x,h,z],[x,h+13,z],.37,.09,0x464550);for(let y=h-3;y>4;y-=14)box(x,y,z,w+.43,.63,d+.45,c)}
}
function palm(x,z,h){
 let lean=random()*2-1;
 pole([x,-1,z],[x+lean,h,z],.29,.14,0x846649,7);
 for(let j=0;j<12;j++){
 let ang=j*2.4,r=(2.2+random()*1.7)*h/10,s=sin(ang),c=cos(ang),rise=1+random()*2.3;
 function leaf(t,w){return [x+lean+s*t*r+c*w,h+t*rise-t*t*(j%3===0?1.2:3.6)-abs(w)*.73,z+c*t*r-s*w]}
 let col=pick([0x477131,0x33532d,0x26422a,0x829337,0x547634]);
 for(let i=0;i<5;i++){let t=i*.2,T=t+.2;for(let side of [-1,1])quad(leaf(t,0),leaf(T,0),leaf(T+.065,side*.43*sin(PI*T)),leaf(t+.07,side*.4*sin(PI*t)),col)}
 }
}
function makeWorld(){
 if(background)dispose(background);world.forEach(c=>dispose(c.m));world=[];seed=177;buildPath();
 quad([-1600,-2,-1400],[-1600,-2,1400],[1600,-2,1400],[1600,-2,-1400],0,7);
 quad([-1200,-.21,-830],[-1200,-.21,820],[10,-.21,820],[10,-.21,-830],0x949454,11);
 for(let j=0;j<110;j++){
 let x=-1110+random()*1220,z=pick([-1,1])*(645+random()*320),r=105+random()*140,h=random()*99+47;
 if(j%3===0){x=-880-random()*150;z=random()*1100-550}
 for(let i=0;i<10;i++){let P=i=>[x+r*sin(i*tau/10),-4,z+r*cos(i*tau/10)];tri(P(i),P(i+1),[x,h,z],pick([0x646c71,0x59666d,0x717777,0x63655c]))}
 }
 for(let i=0;i<26;i++){
 let x=55+random()*520,z=random()*1100-550,r=3+random()*8;
 box(x,-1.61,z,r*.45,1.6,r,0xf1ece2);pole([x,-.9,z],[x,r*1.69,z],.077,.05,carbon);
 tri([x,-.31,z],[x,r*1.68,z],[x+r*.25,-.32,z+r*.6],0xfffcea);
 tri([x,-.31,z-.42],[x,r*1.49,z-.31],[x-r*.18,-.32,z-r*.48],0xf6dbb9)
 }
 for(let x=-799;x<-17;x+=39)for(let z=-454;z<483;z+=42){
 let X=x+random()*7,Z=z+random()*8;if(random()<.32||path.some((p,i)=>i%6===0&&hypot(X-p.x,Z-p.z)<42))continue;
 let h=(.58+random()*.76)*(X>-245&&Z>45?93:33);
 building(X,Z,18+random()*16,h,20+random()*14)
 }
 // Short grandstands on the main straight
 for(let z=4;z<112;z+=36){
 box(-19,2.1,z,7,4.6,34,0xadbac0);
 for(let k=0;k<6;k++)box(-15+k*.72,4.36-.51*k,z,1.27,.74,34,0x455569);
 for(let i=0;i<85;i++){let k=floor(random()*6);box(-15+k*.72,5.1-.51*k,z+random()*33-16,.46,.8,.46,pick([0x33343e,0xdf4a26,0xffeac7,0x263346,0x466078]))}
 box(-15.5,8,z,11,.34,35,0xb3bbc0);for(let dz of [-15,0,15])box(-19,4,z+dz,.32,8,.42,carbon)
 }
 background=pack();
 for(let i=0;i<path.length;i++){
 let p=path[i],q=path[(i+1)%path.length],P=(x,y,z=0)=>[p.x+x*p.c+z*p.s,y,p.z-x*p.s+z*p.c],Q=(x,y)=>[q.x+x*q.c,y,q.z-x*q.s];
 function strip(l,r,y,c,k=0){quad(P(l,y),Q(l,y),Q(r,y),P(r,y),c,k,[l/8,0,r/8,1])}
 strip(-8.58,8.58,0,0x494951,1);
 for(let s of [-1,1]){
 strip(s*8.54,s*13.5,-.034,0xb2aa98,11);
 strip(s*7.51,s*7.65,.011,0xfffbe8);
 strip(s*7.76,s*8.55,.009,i%4<2?0xd9563a:0xfef8e7);
 if(i%6<2)strip(s*3.78,s*3.91,.01,0xeae7dc);
 strip(s*.057,s*.135,.009,0xecbd66);
 let X=s*8.75;
 quad(P(X,-.05),Q(X,-.05),Q(X,.69),P(X,.69),0xc0bcb2);
 strip(X,X+s*.39,.69,0xd4d1c9);
 quad(P(X-s*.025,.12),Q(X-s*.025,.12),Q(X-s*.025,.21),P(X-s*.025,.21),0x404955);
 if(i%2===0)box(...P(X,.85),.17,1.09,.15,0x495766,0,p.yaw);
 quad(P(X,.85),P(X,1.09),Q(X,1.09),Q(X,.85),0x687885);
 if(i%6===0){
 let a=at(i*step+12,X),curve=bend(i*step),turn=curve*s<-.006;
 if(turn||i%24===0||i<53){let A=y=>[a.x,y,a.z];let idx=turn?(curve>0?5:6):floor(i/6)%4;if(s<0)sign(P(X,2.23),P(X,1.12),A(1.12),A(2.23),idx);else sign(A(2.23),A(1.12),P(X,1.12),P(X,2.23),idx)}
 }
 if(i%17===0){
 let a=P(s*10.6,0),b=P(s*10.6,9),d=P(s*7.3,9.75);
 pole(a,b,.123,.067,0x444b53);pole(b,d,.085,.064,0x444b53);box(...d,1.47,.153,.44,carbon,0,p.yaw);
 box(...P(s*7.3,9.659),1.28,.039,.372,0xfff9c5,10,p.yaw)
 }
 if(i%10===(s>0?0:5)){
 let a=P(s*(11.5+random()*1.4),0);
 if(!(s<0&&i<58)){
 let h=7+random()*6;palm(a[0],a[2],h);
 if(s>0){
 let X=a[0],Z=a[2],x=X-h*.99,z=Z-h*1.44;
 quad([X-.18,.019,Z],[x-.1,.019,z],[x+.14,.019,z],[X+.18,.019,Z],0x34343e,1);
 for(let k=0;k<11;k++){
 let r=k*2.4,dx=sin(r)*3.3,dz=cos(r)*4.1;
 let A=[x,.019,z],B=[x+dx,.019,z+dz];
 quad(A,[x+dx*.56-.39*cos(r),.019,z+dz*.56+.38*sin(r)],B,[x+dx*.56+.39*cos(r),.019,z+dz*.56-.38*sin(r)],0x34343e,1)
 }
 }
 }
 }
 if(i%10===4&&i<60){
 pole(P(s*9.3,0),P(s*9.3,6.8),.048,.048,carbon);
 quad(P(s*9.3,6.8),P(s*9.3,2.29),P(s*9.3,2.29,1.04),P(s*9.3,6.8,1.04),i%20===4?0xd4ff30:0x1a2031)
 }
 }
 if(i===0){
 for(let j=0;j<32;j++)for(let k=0;k<3;k++){let x=-8+j/2;quad(P(x,.016,k*.5),P(x,.016,k*.5+.5),P(x+.5,.016,k*.5+.5),P(x+.5,.016,k*.5),(j+k)%2?0xf5f5ed:0x181a1d)}
 for(let s of [-1,1]){box(...P(8.15*s,3.5),.57,7,1,carbon);box(...P(8.15*s,3.2),.65,6.4,.54,0xcefd27)}
 box(...P(0,6.54),17,1.95,.8,carbon,0,p.yaw);
 sign(P(-8.45,7.44,-.434),P(-8.45,5.63,-.434),P(8.45,5.63,-.434),P(8.45,7.44,-.434),0)
 }
 if(i%32===31)world.push({m:pack(),center:path[i-16]})
 }
}
function drawWorld(){
 draw(background);
 for(let {m,center:p} of world){let x=p.x-view[0],z=p.z-view[2];if(hypot(x,z)<390&&forward[0]*x+forward[2]*z>-50)draw(m)}
}
