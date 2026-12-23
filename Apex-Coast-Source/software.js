// Compatibility renderer for browsers without GPU acceleration.
// The same camera, triangles and controls are used in both renderers.
let pixels,depth,frame,W,H,L,cam,cpuCar,buf,texels;
const ctx=gpu?null:canvas.getContext('2d',{alpha:false});
function cpuBegin(eye,right,up,front,t){
 W=canvas.width;H=canvas.height;L=H/(2*t);cam=[right,up,front];
 if(!frame||frame.width!==W||frame.height!==H){
 frame=ctx.createImageData(W,H);pixels=new Uint32Array(frame.data.buffer);depth=new Float32Array(W*H);
 texels=new Uint32Array(signs.getImageData(0,0,1024,1024).data.buffer);buf=new Float64Array(40)
 }
 depth.fill(0);
 for(let y=0;y<H;y++){
 let e=clamp((front[1]+(H/2-y)/L)*1.95),r=255-e*195,g=222-e*68,b=185+e*32;
 pixels.fill(0xff000000|(b<<16)|(g<<8)|floor(r),y*W,(y+1)*W)
 }
}
function cpuFinish(){if(!gpu)ctx.putImageData(frame,0,0)}
function cpuDraw(d,x,y,z,m){
 let r=cam[0],u=cam[1],f=cam[2],a=buf,local=d===shell.data||d===tire.data||d===shadow.data;
 let X=x-view[0],Y=y-view[1],Z=z-view[2];
 for(let i=0;i<d.length;i+=36){
 let k=d[i+11];if(k===9&&!cpuCar.boost)continue;
 let flags=31;
 for(let j=0;j<3;j++){
 let o=i+12*j,h=j*5,A=d[o],B=d[o+1],C=d[o+2],dx=X+A,dy=Y+B,dz=Z+C;
 if(local){dx=X+A*m[0]+B*m[3]+C*m[6];dy=Y+A*m[1]+B*m[4]+C*m[7];dz=Z+A*m[2]+B*m[5]+C*m[8]}
 let px=(dx*r[0]+dy*r[1]+dz*r[2])*L,py=-(dx*u[0]+dy*u[1]+dz*u[2])*L,w=dx*f[0]+dy*f[1]+dz*f[2];
 flags&=(px<-W*.5*w?1:0)|(px>W*.5*w?2:0)|(py<-H*.5*w?4:0)|(py>H*.5*w?8:0)|(w<.1?16:0);
 a[h]=px;a[h+1]=py;a[h+2]=w;a[h+3]=d[o+9];a[h+4]=d[o+10]
 }
 if(flags||(a[2]>330&&a[7]>330&&a[12]>330&&k!==7&&k!==11&&d!==background.data))continue;
 let n=0;
 for(let j=0;j<15;j+=5){
 let l=(j+5)%15;
 if(a[j+2]>=.1){for(let b=0;b<5;b++)a[15+n++]=a[j+b]}
 if((a[j+2]<.1)!==(a[l+2]<.1)){let t=(.1-a[j+2])/(a[l+2]-a[j+2]);for(let b=0;b<5;b++)a[15+n++]=mix(a[j+b],a[l+b],t)}
 }
 if(!n)continue;
 let nx=d[i+3],ny=d[i+4],nz=d[i+5],vx=X+d[i],vy=Y+d[i+1],vz=Z+d[i+2];
 if(local){
 let c=nx*m[0]+ny*m[3]+nz*m[6],b=nx*m[1]+ny*m[4]+nz*m[7];nz=nx*m[2]+ny*m[5]+nz*m[8];nx=c;ny=b;
 vx=X+d[i]*m[0]+d[i+2]*m[6];vz=Z+d[i]*m[2]+d[i+2]*m[8]
 }
 let dot=vx*nx+vy*ny+vz*nz;
 if(dot>0){nx=-nx;ny=-ny;nz=-nz}
 let light=max(0,nx*.51+ny*.34+nz*.79),l=.56+.205*ny+.54*light;
 let R=d[i+6]*l*255,G=d[i+7]*(l+.039)*255,B=d[i+8]*(l+.092)*255;
 if(k===2||k===3){
 let p=cpuCar.color,h=abs(dot)/max(.01,sqrt(vx*vx+vy*vy+vz*vz)),ref=clamp((vy/max(.01,hypot(vx,vy,vz))+2*h*ny)*7),b=(1-h)**3*96+ref*(k===3?75:32);
 if(k===2){R=(p>>16)*l+b;G=((p>>8)&255)*l+b;B=(p&255)*l+b*1.16}
 else{R=10+b*.63;G=22+b*.86;B=35+b}
 }else if(k===4||k===10){R=d[i+6]*255;G=d[i+7]*255;B=d[i+8]*255}
 else if(k===7){R=43;G=156;B=184}
 else if(k===9){R=73;G=179;B=255}
 let fog=local||k===7||k===11?0:clamp((a[2]+a[7]+a[12])/1360,0,.85);
 R=min(255,mix(R,228,fog));G=min(255,mix(G,216,fog));B=min(255,mix(B,208,fog));
 for(let j=15;j<15+n;j+=5){let w=1/a[j+2];a[j]=a[j]*w+W/2;a[j+1]=a[j+1]*w+H/2;a[j+2]=w;a[j+3]*=w;a[j+4]*=w}
 for(let j=20;j<10+n;j+=5)raster(a,15,j,j+5,k,(0xff000000|B<<16|G<<8|floor(R))>>>0)
 }
}
function raster(a,i,j,k,kind,color){
 if(a[i+1]>a[j+1]){let t=i;i=j;j=t}if(a[j+1]>a[k+1]){let t=k;k=j;j=t}if(a[i+1]>a[j+1]){let t=i;i=j;j=t}
 let y1=a[i+1],y2=a[j+1],y3=a[k+1],end=min(H,Math.ceil(y3-.5));
 if(y3<=y1)return;
 let textured=kind===5||kind===6||kind===8;
 for(let y=max(0,Math.ceil(y1-.5));y<end;y++){
 let h=y+.5,l=h<y2?i:j,r=h<y2?j:k,f=(h-y1)/(y3-y1),g=(h-a[l+1])/(a[r+1]-a[l+1]);
 let x1=mix(a[i],a[k],f),x2=mix(a[l],a[r],g),lo=max(0,Math.ceil(min(x1,x2)-.5)),hi=min(W,Math.ceil(max(x1,x2)-.5));
 if(hi<=lo)continue;
 let dx=1/(x2-x1),z=mix(a[i+2],a[k+2],f),dz=(mix(a[l+2],a[r+2],g)-z)*dx,t=lo+.5-x1;
 z+=t*dz;let u,v,du,dv;
 if(textured){u=mix(a[i+3],a[k+3],f);du=(mix(a[l+3],a[r+3],g)-u)*dx;v=mix(a[i+4],a[k+4],f);dv=(mix(a[l+4],a[r+4],g)-v)*dx;u+=du*t;v+=dv*t}
 for(let pixel=y*W+lo,endPixel=y*W+hi;pixel<endPixel;pixel++,z+=dz){
 if(z>depth[pixel]){
 let c=color;
 if(kind===5)c=texels[floor(v/z*1024)*1024+floor(u/z*1024)];
 else if(kind===6){let X=u/z,Y=v/z;if(X-floor(X)>.075&&Y-floor(Y)>.18)c=0xff000000|((color&0xfefefe)>>>1)+0x412e19}
 else if(kind===8){let amt=clamp((.97-max(abs(u),abs(v))/z)*3.35)*.9,back=pixels[pixel];c=0xff000000|(mix(back>>16&255,22,amt)<<16)|(mix(back>>8&255,17,amt)<<8)|floor(mix(back&255,14,amt))}
 else if(kind===1){let q=(((pixel*17917)^(pixel*129))>>11)&15;c+=65793*(q-7)}
 depth[pixel]=z;pixels[pixel]=c
 }
 if(textured){u+=du;v+=dv}
 }
 }
}
