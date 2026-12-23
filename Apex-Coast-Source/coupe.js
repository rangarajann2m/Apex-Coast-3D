// Original mid-engine coupe. Profile stations run from rear diffuser to front splitter.
const black=0x10141a,carbon=0x242830,glass=0x060d17,metal=0xabb1b3;
function coupe(){
 const profile=[[-2.31,.88,.86,.77],[-2.22,1.01,.94,.82],[-1.9,1.06,.915,.87],[-1.42,1.09,.94,.91],[-.96,1.04,.89,.86],[-.65,1.01,.85,.8],[.12,.99,.8,.76],[.75,1.01,.815,.77],[1.38,1.045,.87,.81],[1.87,1.02,.77,.7],[2.2,.97,.635,.56],[2.36,.79,.54,.46]];
 function shape(i,s){
 let [z,w,h,t]=profile[i];
 return [[0,h-.045,z],[s*w*.58,h-.042,z],[s*w*.84,h+.008,z],[s*w*.96,h-.014,z],[s*w,t,z],[s*w*.997,.51,z],[s*w*.94,.245,z],[s*w*.88,.17,z],[0,.17,z]]
 }
 function normal(i,j,s){let a=shape(i,s),b=shape(min(profile.length-1,i+1),s),c=shape(max(0,i-1),s);return unit(cross(sub(b[j],c[j]),sub(a[min(8,j+1)],a[max(0,j-1)])))}
 for(let s of [-1,1]){
 for(let i=0;i<profile.length-1;i++){
 let p=shape(i,s),q=shape(i+1,s);
 for(let j=0;j<8;j++)quad(p[j],q[j],q[j+1],p[j+1],0x202228,j>=6?0:2,undefined,[normal(i,j,s),normal(i+1,j,s),normal(i+1,j+1,s),normal(i,j+1,s)]);
 for(let a of [.055]){let h=(i,x)=>[x*s,profile[i][2]-.037,profile[i][0]];quad(h(i,a),h(i+1,a),h(i+1,.19),h(i,.19),carbon)}
 }
 for(let i of [0,profile.length-1]){let a=shape(i,s);for(let j=0;j<7;j++)tri(a[j],a[j+1],[0,.37,a[0][2]],black,2)}
 // Curved glasshouse
 let cabin=[[-1.67,.87,.75,.88],[-1.36,.99,.71,.88],[-.8,1.245,.675,.845],[-.58,1.306,.662,.81],[-.22,1.318,.665,.8],[.18,1.28,.656,.79],[.94,.913,.808,.78],[1.11,.805,.828,.78]];
 function top(i,f){let [z,y,w]=cabin[i];return [s*w*f,y-.065*f*f,z]}
 for(let i=0;i<cabin.length-1;i++){
 for(let j=0;j<6;j++){let f=j/6,F=(j+1)/6;quad(top(i,f),top(i+1,f),top(i+1,F),top(i,F),glass,j===5||i===2||i===3||i===4?2:3)}
 let base=j=>[s*.884,cabin[j][3],cabin[j][0]];
 quad(top(i,1),top(i+1,1),base(i+1),base(i),glass,i<2||i===6?2:3);
 if(i>1&&i<6)pole(base(i),base(i+1),.019,.019,black);
 if(i===3||i===5)pole(top(i,1),base(i),.029,.029,black)
 }
 pole(top(5,1),top(6,1),.046,.041,black,8,2);
 pole([s*.85,.86,.57],[s*1.09,.925,.64],.035,.029,carbon);box(s*1.09,.938,.636,.204,.105,.14,black,2,-s*.25);box(s*1.09,.937,.564,.174,.067,.021,glass,3,-s*.25);
 for(let end of [-1,1]){
 let cx=end===1?1.063:1.093;
 function arch(t,r){return [s*(cx-.02*abs(cos(t))),.335+r*sin(t),end*1.421+r*cos(t)]}
 for(let a=0;a<18;a++){
 let u=-.29+a*.207;
 quad(arch(u,.343),arch(u+.207,.343),arch(u+.207,.372),arch(u,.372),black);
 quad(arch(u,.372),arch(u+.207,.372),arch(u+.207,.392),arch(u,.392),0,2)
 }
 }
 box(s*.983,.183,0,.122,.115,1.96,black);box(s*1.004,.227,0,.065,.033,1.8,0,2);
 quad([s*1.045,.76,-.94],[s*1.05,.33,-.94],[s*1.012,.41,-.52],[s*1.008,.66,-.28],black);
 box(s*1.014,.704,-.48,.042,.032,.189,carbon);
 // Lamps and vents
 box(s*.681,.666,-2.316,.618,.209,.055,black,0,-s*.057);
 for(let j of [0,1]){
 let y=.743-j*.075;
 pole([s*.36,y,-2.367],[s*.901,y+.01,-2.34],.017,.016,0xff1622,8,4);
 pole([s*.905,y+.01,-2.34],[s*1.015,y+.065,-2.215],.016,.014,0xff251e,8,4)
 }
 for(let j=0;j<4;j++)box(s*.805,.333+j*.049,-2.318,.213,.025,.058,carbon);
 box(s*.737,.51,2.204,.405,.115,.12,black,0,s*.32);
 for(let j=0;j<2;j++)pole([s*.537,.511+j*.045,2.308],[s*.947,.553+j*.045,2.182],.013,.014,0xedffff,8,10);
 box(s*.689,.29,2.257,.402,.168,.08,black,0,s*.26);
 for(let j=0;j<2;j++){
 let x=s*(.557+.151*j);pole([x,.262,-2.27],[x,.262,-2.415],.082,.079,metal,16);
 pole([x,.262,-2.417],[x,.262,-2.42],.071,.001,0x070608,16);
 pole([x,.262,-2.43],[x,.261,-2.99],.065,.002,0,9,9)
 }
 for(let i=0;i<4;i++)box(s*(.1+i*.119),.155,-2.222,.029,.16,.46,black);
 box(s*.589,.973,-2.006,.057,.232,.168,carbon);box(s*1.046,1.105,-2.065,.041,.15,.342,black);
 }
 box(0,.659,-2.322,.81,.227,.035,black);for(let n=-1;n<=1;n++)pole([n*.052-.013,.63,-2.353],[n*.052+.015,.694,-2.353],.014,.014,metal,6);
 box(0,.793,-2.31,.442,.018,.023,0xff2222,4);
 box(0,.396,-2.322,1.427,.286,.03,black);
 for(let j=0;j<4;j++)box(0,.376+j*.041,-2.341,1.373,.011,.025,carbon);
 box(0,.431,-2.363,.534,.158,.041,black);
 sign([-.247,.498,-2.389],[-.247,.366,-2.389],[.247,.366,-2.389],[.247,.498,-2.389],4);
 box(0,1.089,-2.064,2.09,.048,.251,carbon);box(0,1.109,-2.191,2.069,.024,.029,0,2);
 box(0,.148,-2.19,1.969,.066,.371,black);
 box(0,.339,2.361,.927,.228,.03,black);box(0,.161,2.237,1.923,.067,.321,black);
 return pack()
}
function wheel(){
 const point=(x,r,i)=>[x,.001+r*cos(i*tau/32),r*sin(i*tau/32)];
 for(let i=0;i<32;i++){
 for(let [x,r,X,R,c] of [[-.164,.338,.164,.338,0x16171a],[.164,.338,.181,.315,0x242428],[.181,.315,.182,.253,0x17171a],[.182,.253,.186,.242,metal],[.186,.242,.164,.223,carbon],[.164,.223,.161,0,0x121416],[.169,.184,.169,.025,0x5a5c60]])quad(point(x,r,i),point(X,R,i),point(X,R,i+1),point(x,r,i+1),c)
 }
 for(let i=0;i<10;i++){let t=i*3.2;quad(point(.189,.045,t),point(.19,.241,t+.47),point(.19,.241,t+.92),point(.189,.045,t+1.82),0x96999e)}
 pole([.191,0,0],[.193,0,0],.051,.001,carbon,16);
 return pack()
}
const shell=coupe(),tire=wheel();
quad([-1.63,0,-3.04],[-1.63,0,2.99],[1.63,0,2.99],[1.63,0,-3.04],0x10101a,8,[-1,-1,1,1]);const shadow=pack();
function car(c){
 if(!gpu)cpuCar=c;let {x,z,yaw,steer}=c,s=sin(yaw),q=cos(yaw);
 gl.enable(gl.BLEND);gl.depthMask(false);draw(shadow,x-.19,.033,z-.18,yaw);gl.depthMask(true);gl.disable(gl.BLEND);
 v3('paint',rgb(c.color));gl.uniform1f(loc('brake'),c.braking?1:0);gl.uniform1f(loc('boost'),c.boost?1:0);
 draw(shell,x,.017,z,yaw,c.roll||0);
 for(let side of [-1,1])for(let j of [-1,1]){
 let dx=side*(j<0?.935:.91),dz=j*1.421;
 draw(tire,x+dx*q+dz*s,.345,z+dz*q-dx*s,yaw+(side<0?PI:0)+(j>0?steer*.31:0),0,c.spin*side)
 }
}
