let hd=true,paint=0xf32219;
function resize(){let r=min(devicePixelRatio,hd?1.5:1,(gpu?(hd?1920:1050):(hd?1100:690))/innerWidth);canvas.width=innerWidth*r;canvas.height=innerHeight*r}
resize();makeWorld();
function menuView(){
 let compact=innerWidth<=innerHeight;
 let d=119,aspect=innerWidth/innerHeight,widen=max(1,1.72/aspect),pos=at(d),dist=compact?max(9.5,5.3/aspect):8.12*widen;
 let tx=compact?0:-1.12*aspect/1.72*widen,ty=compact?-1.17:1.27;
 begin([pos.x-dist*.57,1.73,pos.z-dist*.822],[pos.x+tx,ty,pos.z-tx*.68],compact?61:38);
 drawWorld();car({x:pos.x,z:pos.z,yaw:pos.yaw,color:paint,steer:.31,spin:0});cpuFinish()
}
menuView();
let state='menu',trial=false,level=1,cars=[],player,keys={},clock=0,countdown=3,camera=0,look=0,hit=0,lapStart=0,splits=[],flashUntil=0,flashText='',best=0,gearOld=1;
const palette=[0xf32219,0xffae09,0x2567ed,0xe2e5ed,0x191c26,0x19c8af],rivals=['Kai','Mira','Leo','Ari','Zara'],difficulties=['Easy','Normal','Pro'];
const throttle=()=>keys.KeyW||keys.ArrowUp,brakes=()=>keys.KeyS||keys.ArrowDown,shift=()=>keys.ShiftLeft||keys.ShiftRight;
const gear=v=>1+[16,27,38,49,60,70].filter(t=>v>=t).length;
function revs(v){let g=gear(v);return 29+min(v/12,1)*50+clamp((v-[0,16,27,38,49,60,70][g-1])/(g===1?16:11))*47}
function time(t){let c=floor(t*100);return floor(c/6000)+':'+String(floor(c/100)%60).padStart(2,'0')+'.'+String(c%100).padStart(2,'0')}
function message(txt,t=1.2){flashText=txt;flashUntil=clock+t}
function bestKey(){return 'ApexCoast.v1.'+course+'.'+(trial?'solo':level)}
function updateCar(c){
 let p=at(c.d,c.lane);c.x=p.x;c.z=p.z;c.yaw=p.yaw+c.heading
}
function newCar(id,color,d,lane){
 let c={id,color,d,lane,heading:0,steer:0,spin:0,v:0,roll:0,drift:0,boost:false,nitro:1,finish:0,pass:0};
 updateCar(c);return c
}
function release(){keys={};document.querySelectorAll('[data-code]').forEach(b=>b.classList.remove('on'))}
function start(){
 engineStart();release();marks=[];lastMark=null;$('panel').hidden=$('menu').hidden=true;$('hud').hidden=$('pause').hidden=false;document.body.className='play';
 state='grid';clock=0;countdown=3;hit=lapStart=flashUntil=0;gearOld=1;splits=[];best=0;
 try{best=Number(localStorage.getItem(bestKey()))||0}catch{}
 player=newCar(0,paint,trial?-6:-29,trial?0:2.26);cars=[player];look=player.yaw;
 if(!trial)palette.filter(c=>c!==paint).forEach((color,i)=>cars.push(newCar(i+1,color,-5-i*4.7,i%2?2.26:-2.26)));
 note(460,.28);last=performance.now();motorSound()
}
function impact(v){if(hit<.07&&v>2){note(0,.27,min(.58,.16+v*.02));hit=min(.34,.09+v*.01)}}
function resetCar(){
 lastMark=null;let c=player;c.v=c.heading=c.drift=c.steer=0;c.lane=[0,-3.3,3.3,-6,6].find(l=>cars.slice(1).every(a=>abs(a.d-c.d)>6||abs(l-a.lane)>2.2))??0;
 updateCar(c);look=c.yaw;message('RESET',.55)
}
// Vehicle integration in track coordinates. Heading and tyre slip stay independent.
function drive(dt){
 let c=player,v=c.v,m=abs(v),a=Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft)),slide=keys.Space&&m>7;
 c.steer=mix(c.steer,a,1-exp(-dt*(a?6.9:10.3)));
 c.braking=!!(brakes()||slide);c.boost=!!(shift()&&throttle()&&v>6&&c.nitro>.001&&!c.braking);
 if(c.boost)c.nitro=max(0,c.nitro-dt*.215);else if(!shift())c.nitro=min(1,c.nitro+dt*.033);
 let accel=throttle()?(v<0?18:10.5):0;
 if(brakes())accel=v>0?-21:-5.2;
 if(slide)accel=-Math.sign(v)*13;
 let drag=Math.sign(v)*(.87+.00227*v*v);
 if(!accel&&m<abs(drag)*dt)v=0;else v=clamp(v+dt*(accel-drag+(c.boost?9.6:0)),-10,82);
 let curve=bend(c.d,5),grip=clamp(1.24-m*.009,.58,1);
 let turn=c.steer*min(1.46,abs(v)*.097)*grip*Math.sign(v)*(slide?1.36:1);
 c.drift=mix(c.drift,turn*(slide?.36:.059)*min(m/24,1),1-exp(-dt*(slide?4.8:8)));
 let dir=c.heading-c.drift,progress=v*cos(dir)/clamp(1-curve*c.lane,.62,1.55);
 c.d+=progress*dt;c.lane+=sin(dir)*v*dt;
 let assist=[.65,.36,.13][level];
 if(trial)assist=.36;
 c.heading+=dt*(turn-curve*progress*(1-assist)-c.heading*(a?.73:2.6)*min(m/7,1));
 c.heading=clamp(c.heading,-1.17,1.17);
 c.roll=-turn*.034*min(1,m/18);c.sliding=!!slide||(m>38&&abs(c.steer)>.79)||brakes()&&v>31;
 if(abs(c.lane)>7.33){
 let s=Math.sign(c.lane),side=abs(v*sin(dir));c.lane=s*7.32;
 impact(side);v*=max(.54,.922-side*.011);c.heading=-s*Math.sign(v)*.095;c.drift=0;c.steer*=.28
 }
 c.v=v;c.spin+=v*dt/.338;updateCar(c);skidStep(c);
 let g=gear(abs(v));if(g>gearOld)note(0,.078,.1);gearOld=g;
}
function bot(c,dt){
 let i=c.id,b=bend(c.d,39),corner=max(abs(b),abs(bend(c.d+19+c.v*.6,35)),abs(bend(c.d+31+c.v,37)));
 let target=min(58.7-i*.93,sqrt(14.8/(corner+.0006)))*[.735,.889,1.045][level];
 let lane=sin(c.d*.008+i*3.7)*1.86+clamp(b*235,-2.68,2.68)+(i%2?-1:1);
 let front=undefined,dist=30;
 for(let r of cars){
 if(r===c||r.finish)continue;let gap=r.d-c.d;
 if(gap>0&&gap<dist&&abs(r.lane-c.lane)<2.74){front=r;dist=gap}
 }
 if(front){let dir=front.lane>0?-1:1;lane=front.lane+dir*3.24;if(dist<8)target=min(target,max(4,front.v-1.8))}
 if(clock<2.1)lane=c.lane;
 let dl=clamp(lane-c.lane,-2.9,2.9);c.lane=clamp(c.lane+dt*dl,-6.65,6.65);
 c.heading=atan2(dl,max(12,c.v));c.steer=clamp(b*38,-1,1);c.roll=-c.steer*.035;
 c.braking=target<c.v-2;c.v+=dt*clamp((target-c.v)*2.25,-15,(8.43-i*.16)*[.82,1,1.13][level]);c.d+=c.v*dt;c.spin+=dt*c.v/.338;updateCar(c)
}
function collisions(){
 for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){
 let a=cars[i],b=cars[j];if(a.finish||b.finish)continue;
 let ds=wrap(a.d-b.d+lengthM/2,lengthM)-lengthM/2,dx=a.lane-b.lane;
 if(abs(ds)>=4.62||abs(dx)>=2.08)continue;
 if(i===0)impact(abs(a.v-b.v)+abs(a.heading)*a.v*.5);
 if(4.62-abs(ds)<2.08-abs(dx)){
 let s=ds>0?1:-1,delta=(4.62-abs(ds))*.51; a.d+=s*delta;b.d-=s*delta;
 let diff=(a.v-b.v)*s;if(diff<0){a.v-=.63*diff*s;b.v+=.39*diff*s}
 }else{
 let s=dx>0?1:-1,delta=(2.08-abs(dx))*.52;
 a.lane=clamp(a.lane+s*delta,-7.32,7.32);b.lane=clamp(b.lane-s*delta,-7.32,7.32);
 if(i===0)a.heading=s*.062
 }
 updateCar(a);updateCar(b)
 }
}
function standings(){return [...cars].sort((a,b)=>a.finish&&b.finish?a.finish-b.finish:b.d-a.d)}
function tick(dt){
 if(state==='grid'){
 let was=Math.ceil(countdown);countdown-=dt;
 if(countdown<=0){state='race';note(920,.62);message('GO!',.93)}
 else if(Math.ceil(countdown)<was)note(460,.26);
 return
 }
 if(state!=='race')return;
 hit=max(0,hit-dt);clock+=dt;drive(dt);
 for(let c of cars.slice(1))if(!c.finish)bot(c,dt);
 collisions();look+=angle(player.yaw-look)*(1-exp(-dt*7.6));
 for(let c of cars)if(!c.finish&&c.d>=lengthM*(trial?1:2))c.finish=clock;
 if(player.d>=(splits.length+1)*lengthM){splits.push(clock-lapStart);lapStart=clock;if(!player.finish){message('FINAL LAP');note(734,.47)}}
 if(player.finish)finish()
}
function cameraView(){
 let c=player,back=keys.KeyB,s=sin(look),q=cos(look),speed=abs(c.v)/75;
 let dist=camera===1?10.4:7.35,y=camera===1?4.5:2.73,aim=camera===1?1.08:1.18;
 if(back){dist=-6.75;y=2.31}
 else if(camera===2){dist=-.55;y=1.37;aim=1.21;s=sin(c.yaw);q=cos(c.yaw)}
 if(!back&&camera!==2){
 let side=sin(angle(look-at(c.d).yaw)),project=c.lane-side*dist;
 if(abs(project)>7.93)dist=max(6.9,dist-(abs(project)-7.93)/max(.05,abs(side)))
 }
 let shake=hit*.28+(c.boost?.019:0),j=()=>shake*(Math.random()-.5);
 let target=back?-5.3:5.6;
 let laneYaw=at(c.d).yaw,off=c.lane-sin(look-laneYaw)*dist,adjust=clamp(off,-7.83,7.83)-off;
 begin([c.x-s*dist+j()+adjust*cos(laneYaw),y+j(),c.z-q*dist+j()-adjust*sin(laneYaw)],[c.x+s*target,aim,c.z+q*target],(innerWidth<innerHeight?78:57)+speed*6+(c.boost?5:0));
 drawWorld();drawSkids();for(let r of cars){if(r.finish&&r!==player||r===player&&camera===2&&!back||hypot(r.x-c.x,r.z-c.z)>(gpu?215:126))continue;car(r)}cpuFinish()
}
const map=$('map').getContext('2d'),dial=$('dial').getContext('2d');
function dot(g,x,y,r,color){g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,tau);g.fill()}
function radar(){
 let g=map,p=player;g.clearRect(0,0,420,420);g.save();g.translate(210,210);
 dot(g,0,0,201,'#0b1420dc');g.strokeStyle='#ffffff91';g.lineWidth=4;g.stroke();g.clip();
 g.save();g.translate(0,73);g.rotate(p.yaw);g.scale(1.49,1.49);g.translate(-p.x,p.z);
 g.fillStyle='#216681';g.fillRect(10,-1500,1100,3000);
 g.strokeStyle='#ffffff19';g.lineWidth=3;
 g.beginPath();for(let i=-1000;i<1000;i+=36){g.moveTo(-900,i);g.lineTo(10,i);g.moveTo(i,-1000);g.lineTo(i,1000)}g.stroke();
 g.beginPath();path.forEach((a,i)=>{if(i%3===0)g.lineTo(a.x,-a.z)});g.closePath();g.lineJoin='round';
 for(let [c,w] of [['#070d14',26],['#a3adb7',21],['#536072',17]]){g.strokeStyle=c;g.lineWidth=w;g.stroke()}
 g.strokeStyle='#cfff33';g.lineWidth=5;g.beginPath();for(let i=0;i<215;i+=3){let a=at(p.d+i);g.lineTo(a.x,-a.z)}g.stroke();
 g.fillStyle='#fff';g.fillRect(-11,-2,22,4);
 for(let r of cars.slice(1))if(!r.finish){dot(g,r.x,-r.z,6,'#101119');dot(g,r.x,-r.z,4.24,'#ff654b')}
 g.restore();g.beginPath();g.moveTo(0,47);g.lineTo(17,91);g.lineTo(0,84);g.lineTo(-17,91);g.closePath();g.lineWidth=5;g.strokeStyle='#0b1824';g.stroke();g.fillStyle='white';g.fill();g.restore()
}
function speedometer(){
 let v=abs(player.v),g=dial;
 g.clearRect(0,0,520,390);g.save();g.translate(260,213);
 let bg=g.createRadialGradient(0,0,0,0,0,216);bg.addColorStop(0,'#070e1fec');bg.addColorStop(.75,'#0a1422cc');bg.addColorStop(1,'#121b2300');dot(g,0,0,216,bg);
 for(let i=0;i<61;i++){
 let a=PI*(.84+i*1.32/60),r=i%5?180:170;
 g.beginPath();g.moveTo(cos(a)*r,sin(a)*r);g.lineTo(cos(a)*197,sin(a)*197);g.lineWidth=i%5?6:9;g.strokeStyle=i>v*60/82?'#ffffff66':(i>48?'#ff543c':player.boost?'#4cdfff':'#d1ff35');g.stroke()
 }
 g.restore();$('speed').textContent=String(Math.round(v*3.6)).padStart(3,'0');$('gear').textContent=player.v<-.1?'R':v<.25?'N':gear(v);$('fuel').firstElementChild.style.width=player.nitro*100+'%'
}
function hud(){
 let grid=state==='grid',d=player.d;
 $('plabel').textContent=trial?'BEST':'POS';$('pos').textContent=trial?(best?time(best):'—'):standings().indexOf(player)+1+' / 6';$('lap').textContent=trial?'1 / 1':(splits.length?'2 / 2':'1 / 2');$('time').textContent=time(clock);
 $('flash').textContent=grid?Math.ceil(countdown):clock<flashUntil?flashText:'';
 $('flash').style.color=grid?'#fff':'#d1ff35';
 $('hint').textContent=grid||clock<4?(matchMedia('(pointer:coarse)').matches?'Hold ▲ to accelerate':'WASD  /  ARROWS    ·    SHIFT  Nitro    ·    C  Camera    ·    R  Reset'):player.v<-1?'REVERSE   ·   R to reset':clock-lapStart<4&&splits.length?'LAP 1   '+time(splits[0]):'';
 let b=bend(d+max(12,player.v*.73),42),warning=abs(b)>.0068;
 $('guide').textContent=warning?(b>0?'TURN RIGHT  ↗':'↖  TURN LEFT'):'';
 if(warning&&player.v>sqrt(17/abs(b)))$('guide').textContent='BRAKE   '+(b>0?'↗':'↖');
 radar();speedometer();effects()
}
function panel(title,html,action,fn,restart=true,exit=true){
 $('panel').hidden=false;$('heading').textContent=title;$('details').innerHTML=html;$('primary').textContent=action;$('primary').onclick=fn;$('secondary').hidden=!restart;$('exit').hidden=!exit
}
function row(a,b,klass=''){return '<div class="'+klass+'"><span>'+a+'</span><b>'+b+'</b></div>'}
const instructions=[['Accelerate','W / ↑'],['Brake or reverse','S / ↓'],['Steer','A D / ← →'],['Nitro','Shift'],['Handbrake','Space'],['Change view / look back','C / hold B'],['Reset car','R'],['Pause','P / Esc'],['Sound / fullscreen','M / F']].map(a=>row(...a)).join('');
function finish(){
 state='finished';motorSound();let order=standings(),rank=order.indexOf(player)+1,newBest=!best||clock<best;
 let saved=true;if(newBest){best=clock;try{localStorage.setItem(bestKey(),String(best))}catch{saved=false}}
 note(660,.5);setTimeout(()=>{if(state==='finished')note(990,.84)},145);
 let result=row(names[course],time(clock),'me')+row(newBest?(saved?'Personal best':'Best this session'):'Best time',time(best));
 if(!trial)result+=row('Fastest lap',time(min(...splits)))+order.map((c,j)=>row((j+1)+'  '+(c.id?rivals[c.id-1]:'You'),c.finish?time(c.finish):Math.ceil(2*lengthM-c.d)+' m left',c.id?'':'me')).join('');
 panel(trial?'TIME TRIAL':rank===1?'VICTORY':'FINISH  P'+rank,result,'RACE AGAIN',start,false)
}
let previous;
function pauseRace(){
 if(state==='paused'){resume();return}
 if(state!=='grid'&&state!=='race')return;
 previous=state;state='paused';release();motorSound();panel('PAUSED',instructions,'RESUME',resume)
}
function resume(){state=previous;$('panel').hidden=true;last=performance.now();motorSound()}
function main(){
 state='menu';release();motorSound();document.body.className='';$('menu').hidden=false;$('panel').hidden=$('hud').hidden=$('pause').hidden=true;menuView()
}
function help(){
 if(state==='menu')panel('CONTROLS',instructions,'BACK',()=>{$('panel').hidden=true},false,false);
 else pauseRace()
}
function mute(){enabled=!enabled;if(master)master.gain.value=enabled?.53:0;$('sound').classList.toggle('off',!enabled);$('sound').setAttribute('aria-pressed',!enabled)}
function full(){if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else document.documentElement.requestFullscreen?.().catch(()=>{})}
function option(id,s){$(id).querySelector('b').textContent=s}
$('track').onclick=()=>{course=1-course;option('track',names[course]);makeWorld();menuView()};
$('mode').onclick=()=>{trial=!trial;option('mode',trial?'Time trial · 1 lap':'Race · 2 laps');$('difficulty').disabled=trial;option('difficulty',trial?'Solo':difficulties[level])};
$('difficulty').onclick=()=>{level=(level+1)%3;option('difficulty',difficulties[level])};
palette.forEach((color,i)=>{
 let b=document.createElement('button');b.title=['Corsa red','Solar yellow','Azure blue','Pearl white','Graphite','Turquoise'][i];b.setAttribute('aria-label',b.title);b.style.setProperty('--paint','#'+color.toString(16).padStart(6,'0'));b.setAttribute('aria-pressed',i===0);
 b.onclick=()=>{paint=color;for(let el of $('colors').children)el.setAttribute('aria-pressed',el===b);menuView()};$('colors').appendChild(b)
});
$('quality').textContent=hd?'HD':'SD';$('quality').onclick=()=>{hd=!hd;$('quality').textContent=hd?'HD':'SD';resize();if(state==='menu')menuView()};
$('start').onclick=$('secondary').onclick=start;$('pause').onclick=pauseRace;$('exit').onclick=main;$('help').onclick=help;$('sound').onclick=mute;$('full').onclick=full;
window.addEventListener('keydown',e=>{
 let k=e.code;
 if((k==='Space'&&state!=='menu')||k.startsWith('Arrow'))e.preventDefault();
 if(e.repeat)return;
 if(k==='Escape'||k==='KeyP'){if(state==='menu')$('panel').hidden=true;else pauseRace();return}
 if(k==='KeyM'){mute();return}if(k==='KeyF'){full();return}
 if(k==='Enter'&&document.activeElement.tagName!=='BUTTON'){if(!$('panel').hidden)$('primary').click();else if(state==='menu')start();return}
 if(state!=='race'&&state!=='grid')return;
 keys[k]=true;if(k==='KeyC')camera=(camera+1)%3;if(k==='KeyR'&&state==='race')resetCar()
});
window.addEventListener('keyup',e=>{keys[e.code]=false});
window.addEventListener('blur',()=>{release();if(state==='race'||state==='grid')pauseRace()});
document.querySelectorAll('[data-code]').forEach(b=>{
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys[b.dataset.code]=true;b.classList.add('on')};
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>{keys[b.dataset.code]=false;b.classList.remove('on')}
});
window.onresize=()=>{resize();if(state==='menu')menuView();else if(state==='paused'||state==='finished')cameraView()};
let last=performance.now();
function loop(now){
 let dt=clamp((now-last)/1000,0,.16);last=now;
 if(state==='race'||state==='grid'){
 while(dt>0){let delta=min(.01,dt);tick(delta);dt-=delta}
 cameraView();hud();motorSound()
 }
 requestAnimationFrame(loop)
}
requestAnimationFrame(loop);
function effects(){
 const el=$('effects'),g=el.getContext('2d');
 if(el.width!==canvas.width||el.height!==canvas.height){el.width=canvas.width;el.height=canvas.height}
 let w=el.width,h=el.height;
 g.clearRect(0,0,w,h);
 if(player.boost){
 g.save();g.translate(w/2,h*.42);
 for(let i=0;i<65;i++){
 let a=i*2.4,r=.31+((i*31.7+clock*(2+i%5))%1)*.4,dx=cos(a)*w,dy=sin(a)*h;
 g.beginPath();g.moveTo(dx*r,dy*r);g.lineTo(dx*(r+.055),dy*(r+.055));g.lineWidth=1.8;g.strokeStyle='rgba(180,234,255,'+clamp((r-.3)*1.41,0,.45)+')';g.stroke()
 }
 g.restore()
 }
 if(hit>0){
 let grad=g.createRadialGradient(w/2,h/2,h*.19,w/2,h/2,w*.58);
 grad.addColorStop(0,'transparent');grad.addColorStop(1,'rgba(255,49,21,'+min(.57,hit*2)+')');g.fillStyle=grad;g.fillRect(0,0,w,h)
 }
}
