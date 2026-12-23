// Engine harmonics, surface noise and one-shot effects synthesised in real time.
let ac,master,motors=[],wind,slide,rumble,enabled=true;
function gain(value,dest){let g=ac.createGain();g.gain.value=value;g.connect(dest);return g}
function engineStart(){
 if(!window.AudioContext)return;
 if(ac){ac.resume();return}
 ac=new AudioContext();master=gain(enabled?.53:0,ac.destination);
 for(let i=0;i<4;i++){
 let osc=ac.createOscillator(),amp=gain(0,master);
 osc.type=['triangle','sawtooth','triangle','sine'][i];osc.connect(amp);osc.start();motors.push({osc,amp})
 }
 rumble=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);let data=rumble.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 function hiss(hz,Q){
 let s=ac.createBufferSource(),filter=ac.createBiquadFilter(),amp=gain(0,master);s.buffer=rumble;s.loop=true;filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=Q;s.connect(filter);filter.connect(amp);s.start();return amp
 }
 wind=hiss(475,.82);slide=hiss(1510,8)
}
function note(freq,duration,volume=.28){
 if(!ac)return;let s=freq?ac.createOscillator():ac.createBufferSource(),a=gain(volume,master),t=ac.currentTime;
 if(freq)s.frequency.value=freq;else{s.buffer=rumble;s.playbackRate.value=.19}
 a.gain.exponentialRampToValueAtTime(.0001,t+duration);s.connect(a);s.start();s.stop(t+duration)
}
function motorSound(){
 otherEngines();
 if(!ac)return;
 let live=state==='race'||state==='grid',v=live?abs(player.v):0,power=live&&throttle(),rpm=live?revs(v):0,t=ac.currentTime;
 if(state==='grid'&&power)rpm=123+7*sin(31*t);
 motors.forEach(({osc,amp},i)=>{
 osc.frequency.setTargetAtTime(max(25,rpm)*[1,2.005,3.01,4.013][i],t,.055);
 amp.gain.setTargetAtTime(live?[.235,.078,.06,.033][i]*(power?1:.56):0,t,.04)
 });
 wind.gain.setTargetAtTime(live?v*.0026+(player.boost?.23:0):0,t,.07);
 slide.gain.setTargetAtTime(live&&player.sliding?.33:0,t,.05)
}
let opponents=[];
function otherEngines(){
 if(!ac)return;
 let t=ac.currentTime;
 for(let i=1;i<=5;i++){
 if(!opponents[i]){
 let osc=ac.createOscillator(),a=gain(0,master),pan=ac.createStereoPanner();
 osc.type='triangle';osc.connect(pan);pan.connect(a);osc.start();opponents[i]={osc,a,pan}
 }
 let {osc,a,pan}=opponents[i],c=cars[i],vol=0;
 if(c&&!c.finish&&(state==='grid'||state==='race')){
 let dx=c.x-player.x,dz=c.z-player.z,dist=hypot(dx,dz),side=dx*cos(player.yaw)-dz*sin(player.yaw);
 if(dist<55){
 vol=.118/(1+dist*.14)*(1-dist/55);
 pan.pan.setTargetAtTime(clamp(side/8,-1,1),t,.075);
 osc.frequency.setTargetAtTime(revs(c.v)*(1.49+i*.106)*clamp(1+(player.v-c.v)*Math.sign(c.d-player.d)/345,.8,1.23),t,.07)
 }
 }
 a.gain.setTargetAtTime(vol,t,.07)
 }
}
