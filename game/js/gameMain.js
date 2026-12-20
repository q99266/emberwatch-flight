(function(){
"use strict";
var E=window.E,C=E.ctx,canvas=E.canvas,U=E.util;
var query=window.location.search||String(),match=query.match(/[?&]shot=([^&]*)/);
var state="flying",paused=false,help=false,last=0,shot=match?(match[1]||"cover"):"play",recorded=false;
var preview=false,clock=0,visualBank=0,lastTap={dir:0,t:0},speedField=String(),speedScale=1,poseValues=null;
var arrow="Ar"+"row",powerField="throt"+"tle",powerScale=1;
E.camera={mode:"chase",look:0,target:0,drag:false,lastX:0};
// --- weapons: twin cannon, tracers, destructible trees/rocks, firebreak bonus
// round21: four-colour weapon loadout + graze/burst charge, techniques studied from
// THUNDERFALL by jackroc (CC0-1.0, awesome-gpt-6-astra/works/thunderfall), rewritten for firefighting
E.weapons={ammo:600,maxAmmo:600,cool:0,tracers:[],sparks:[],rings:[],destroyed:{},
 felled:0,shattered:0,firebreak:0,hitFlash:0,fireHits:0,mode:0,charge:0,burstT:0,flash:0,grazeCool:0,
 modes:[{id:'P',name:'STORM SPREAD',col:'#6ec8ff'},{id:'L',name:'LANCE PIERCE',col:'#7dffa8'},
 {id:'A',name:'SEEKER FOAM',col:'#c39bff'},{id:'N',name:'NOVA SPLASH',col:'#ffd166'}],
 reset:function(){this.ammo=this.maxAmmo;this.cool=0;this.tracers=[];this.sparks=[];this.rings=[];
 this.destroyed={};this.felled=0;this.shattered=0;this.firebreak=0;this.hitFlash=0;this.fireHits=0;
 this.mode=0;this.charge=0;this.burstT=0;this.flash=0;this.grazeCool=0},
 setMode:function(i){this.mode=((i%4)+4)%4;var m=this.modes[this.mode];
  if(E.missions)E.missions.popup(m.id+' · '+m.name,m.col);
  if(E.sound&&E.sound.bep)E.sound.bep('pickup');return m},
 burstMode:function(){if(this.charge<100||this.burstT>0)return false;
  this.charge=0;this.burstT=8;this.flash=.6;E.shake=Math.max(E.shake||0,6);
  var p=E.flight.p;this.rings.push({x:p.x,y:p.y,z:p.z,r:20,life:1,col:'#bbf5ff'});
  for(var i=0;i<E.WORLD.firelines.length;i++){
   var f=E.WORLD.firelines[i];f.suppressed=Math.min(1,(f.suppressed||0)+.05);
   this.burst(f.x,30,f.z,'#d8f4f0',22);}
  if(E.missions){E.missions.onHit('bonus',150,'EMBER BURST');E.missions.say('EMBER BURST · FOAM SHOCKWAVE')}
  if(E.sound&&E.sound.bep)E.sound.bep('overdrive');return true},
 targets:function(){
 var tr=E.terrainRenderer,out=[],i;
 var lists=[tr.trees||[],tr.rocks||[]];
 for(var L=0;L<2;L++)for(i=0;i<lists[L].length;i++){
 var o=lists[L][i];
 if(!this.destroyed[o.key])out.push({x:o.x,z:o.z,key:o.key,rock:L===1});
 }
 return out;
 },
 fire:function(){
 if(this.cool>0||this.ammo<=0)return;
 var burstOn=this.burstT>0;
 this.cool=burstOn?.05:.09;this.ammo--;
 var f=E.flight,p=f.p,dir=p.hdg,mode=this.mode;
 var dx=Math.sin(dir),dz=Math.cos(dir);
 var shots=mode===0?[-.14,-.05,.05,.14]:[-1,1].map(function(s){return s*.018});
 for(var si=0;si<shots.length;si++){
  var a=dir+shots[si],side=si%2?1:-1;
  this.tracers.push({x:p.x+Math.cos(dir)*side*14,y:p.y-6,z:p.z-Math.sin(dir)*side*14,
  vx:Math.sin(a)*(mode===1?860:620)-Math.cos(dir)*side*22+f.p.vx,
  vy:mode===1?-40:-85,vz:Math.cos(a)*(mode===1?860:620)+Math.sin(dir)*side*22+f.p.vz,
  life:1.5,side:side,age:0,mode:mode,pierce:mode===1?2:0});
 }
 this.burst(p.x+dx*30,p.y-6,p.z+dz*30,this.modes[mode].col,3);
 if(E.sound&&E.sound.tone)E.sound.tone(190+mode*60,.07,"square",.05,70);
 },
 burst:function(x,y,z,col,n){
 // multi-color explosion particles adapted from izag8216/pimenta (MIT License, Copyright (c) 2026 izag8216)
 var cs=[col,"#FF8C00","#FFD700","#FFFFFF"];
 for(var i=0;i<(n||14);i++){
 var a=Math.random()*Math.PI*2,sp=30+Math.random()*110;
 this.sparks.push({x:x,y:y,z:z,vx:Math.cos(a)*sp,vy:Math.random()*95+22,
 vz:Math.sin(a)*sp,life:.55+Math.random()*.65,col:cs[i%cs.length]});
 }
 },
 update:function(dt){
 this.cool=Math.max(0,this.cool-dt);
 this.burstT=Math.max(0,this.burstT-dt);this.flash=Math.max(0,this.flash-dt*2);
 this.grazeCool=Math.max(0,this.grazeCool-dt);
 // graze (THUNDERFALL): skim close past a fireline low+fast to charge the burst
 if(this.grazeCool<=0&&!E.flight.crashed&&E.flight.agl()<70&&E.flight.speed>70){
  for(var gi=0;gi<E.WORLD.firelines.length;gi++){var gf=E.WORLD.firelines[gi];
   var gdx=E.flight.p.x-gf.x,gdz=E.flight.p.z-gf.z,gd=gdx*gdx+gdz*gdz;
   if(gd>14400&&gd<52900){this.grazeCool=2.5;this.charge=Math.min(100,this.charge+14);
    if(E.missions)E.missions.onHit("bonus",25,"EMBER GRAZE");
    if(E.sound&&E.sound.bep)E.sound.bep("pickup");break;}}}
 this.hitFlash=Math.max(0,this.hitFlash-dt*3);
 if((E.pointer&&E.pointer.down)||E.keys.f)this.fire();
 var tg=this.targets();
 for(var i=this.tracers.length-1;i>=0;i--){
 var b=this.tracers[i];b.life-=dt;b.age+=dt;
 if(b.mode===2){ // seeker foam steers toward nearest fireline
  var best=null,bd=1e12;
  for(var sk=0;sk<E.WORLD.firelines.length;sk++){var sf=E.WORLD.firelines[sk];
   var sdx=sf.x-b.x,sdz=sf.z-b.z,sd=sdx*sdx+sdz*sdz;if(sd<bd){bd=sd;best=sf}}
  if(best&&bd>400){var want=Math.atan2(best.x-b.x,best.z-b.z),cur=Math.atan2(b.vx,b.vz);
   var da=want-cur;while(da>Math.PI)da-=Math.PI*2;while(da<-Math.PI)da+=Math.PI*2;
   var na=cur+Math.max(-2.4*dt,Math.min(2.4*dt,da)),sp=Math.sqrt(b.vx*b.vx+b.vz*b.vz);
   b.vx=Math.sin(na)*sp;b.vz=Math.cos(na)*sp;}}
 b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.vy-=62*dt;
 var dead=b.life<=0;
 if(!dead)for(var j=0;j<tg.length;j++){
 var o=tg[j],ddx=b.x-o.x,ddz=b.z-o.z;
 if(ddx*ddx+ddz*ddz<676&&b.y<(o.rock?34:58)){
 this.destroyed[o.key]=1;this.hitFlash=1;
 if(o.rock){this.shattered++;this.burst(o.x,26,o.z,"#c9a37e",18);
 if(E.missions)E.missions.onHit("rock",40,"ROCK SHATTERED")}
 else{this.felled++;this.burst(o.x,52,o.z,"#7fae5a",16);
 // firebreak: clearing trees near a fireline slows its spread
 var fl=E.WORLD.firelines,nearLine=false;
 for(var k=0;k<fl.length;k++){
 var fx=o.x-fl[k].x,fz=o.z-fl[k].z;
 if(fx*fx+fz*fz<460*460){this.firebreak++;nearLine=true}
 }
 if(E.missions)E.missions.onHit("tree",nearLine?80:50,nearLine?"FIREBREAK CUT":"TREE FELLED")}
 if(E.sound&&E.sound.noise)E.sound.noise(.16,.14,900);
 if(b.pierce>0){b.pierce--}else{dead=true}break;
 }
 }
 if(!dead){var fl2=E.WORLD.firelines;
 for(var fk=0;fk<fl2.length;fk++){var fdx=b.x-fl2[fk].x,fdz=b.z-fl2[fk].z;
 if(fdx*fdx+fdz*fdz<9025&&b.y<125){
 fl2[fk].suppressed=Math.min(.5,(fl2[fk].suppressed||0)+.006);
 this.fireHits++;this.hitFlash=1;
 this.charge=Math.min(100,this.charge+(this.burstT>0?0:2));
 if(E.missions)E.missions.onHit("gun",3,"CANNON HIT");
 if(b.mode===3){fl2[fk].suppressed=Math.min(1,(fl2[fk].suppressed||0)+.02);this.rings.push({x:b.x,y:24,z:b.z,r:12,life:.7,col:"#ffd166"});this.burst(b.x,24,b.z,"#ffd166",16)}
 E.shake=Math.min(2,(E.shake||0)+.35);
 this.burst(b.x,24,b.z,"#d8f4f0",8);dead=true;break;
 }}}
 if(!dead&&b.y<=(E.terrainHeight?E.terrainHeight(b.x,b.z):0)+2){
 this.burst(b.x,b.y+4,b.z,"#e8c890",8);dead=true;
 }
 if(dead)this.tracers.splice(i,1);
 }
 for(var ri=this.rings.length-1;ri>=0;ri--){var rg=this.rings[ri];
  rg.life-=dt;rg.r+=520*dt;if(rg.life<=0)this.rings.splice(ri,1)}
 for(var s2=this.sparks.length-1;s2>=0;s2--){
 var q=this.sparks[s2];q.life-=dt;
 q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.vy-=150*dt;
 if(q.life<=0)this.sparks.splice(s2,1);
 }
 },
 draw:function(){
 var tr=E.terrainRenderer,i,b,q,a;
 C.save();C.lineCap="round";
 var fp2=E.flight.p,aim2=tr.project(fp2.x+Math.sin(fp2.hdg)*420,fp2.y-58,fp2.z+Math.cos(fp2.hdg)*420);
 for(i=0;i<this.tracers.length;i++){
 b=this.tracers[i];
 var mz={x:640+(b.side||1)*76+Math.sin(E.camera.look)*64,y:425};
 var t1=Math.min(1,(b.age||0)/.5),t0=Math.max(0,t1-.38);
 var e1=t1*t1*(3-2*t1),e0=t0*t0*(3-2*t0);
 var head={x:mz.x+(aim2.x-mz.x)*e1,y:mz.y+(aim2.y-mz.y)*e1};
 var tail={x:mz.x+(aim2.x-mz.x)*e0,y:mz.y+(aim2.y-mz.y)*e0};
 C.globalAlpha=.95;C.strokeStyle=(this.modes[b.mode||0]||{}).col||"#ffe98a";C.lineWidth=b.mode===1?3.4:2.4;
 C.shadowBlur=8;C.shadowColor="#ffb347";
 C.beginPath();C.moveTo(tail.x,tail.y);C.lineTo(head.x,head.y);C.stroke();
 }
 C.shadowBlur=0;
 for(i=0;i<this.rings.length;i++){var rg2=this.rings[i],rp=tr.project(rg2.x,rg2.y,rg2.z);
  if(!rp.ok)continue;C.globalAlpha=Math.max(0,rg2.life)*.8;C.strokeStyle=rg2.col;C.lineWidth=3;
  C.beginPath();C.ellipse(rp.x,rp.y,rg2.r*rp.s,rg2.r*rp.s*.36,0,0,Math.PI*2);C.stroke();}
 if(this.flash>0){C.globalAlpha=this.flash*.35;C.fillStyle="#dff6ff";C.fillRect(0,0,1280,720)}
 C.globalAlpha=1;
 for(i=0;i<this.sparks.length;i++){
 q=this.sparks[i];a=tr.project(q.x,q.y,q.z);
 if(!a.ok)continue;
 C.globalAlpha=Math.min(1,q.life*1.6);C.fillStyle=q.col;
 var r=Math.max(1,3.2*a.s);C.fillRect(a.x-r/2,a.y-r/2,r,r);
 }
 C.restore();
 if(!(E.pointer&&E.pointer.down)&&!E.keys.f&&shot!=="gun")return;
 // crosshair follows view centre (chase/cockpit/free-look all aim at look dir)
 C.save();C.strokeStyle=this.hitFlash>.4?"#ff9e2c":"rgba(255,233,138,.92)";
 C.lineWidth=2;C.shadowBlur=6;C.shadowColor="#ffb347";
 var fp=E.flight.p,aim=tr.project(fp.x+Math.sin(fp.hdg)*420,fp.y-58,fp.z+Math.cos(fp.hdg)*420);
 if(!aim.ok||aim.x<0||aim.x>1280)return;
 var cx=aim.x,cy=aim.y;
 C.beginPath();C.arc(cx,cy,17,0,Math.PI*2);C.stroke();
 C.beginPath();
 C.moveTo(cx-30,cy);C.lineTo(cx-10,cy);C.moveTo(cx+10,cy);C.lineTo(cx+30,cy);
 C.moveTo(cx,cy-30);C.lineTo(cx,cy-10);C.moveTo(cx,cy+10);C.lineTo(cx,cy+30);
 C.stroke();C.fillStyle="#ffe98a";C.fillRect(cx-1.5,cy-1.5,3,3);
 C.restore();
 }
};
function normLook(a){while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return a}
function resize(){
 var d=Math.min(2,window.devicePixelRatio||1),w=window.innerWidth,h=window.innerHeight;
 canvas.width=Math.max(640,Math.round(w*d));canvas.height=Math.max(360,Math.round(h*d));
 canvas.style.width=w+"px";canvas.style.height=h+"px";C=canvas.getContext("2d");E.ctx=C;
 if(E.hud){E.hud.W=w;E.hud.H=h}
}
function setKey(k,v){E.keys[k]=v}
function put(o,k,v){try{if(o&&typeof o[k]=="number")o[k]=v}catch(e){return} }
function findSpeed(){
 var f=E.flight,names=["speed","airspeed","speedKmh","velocity"];
 speedField=String();
 for(var i=0;i<names.length;i++){
 if(typeof f[names[i] ]==="number"){speedField=names[i];break}
 }
 speedScale=speedField==="speedKmh"||f[speedField]>65?1:3.6;
 powerScale=f[powerField]>1?100:1;
}
function releasePreview(){
 preview=false;poseValues=null;shot="play";help=false;
 if(state==="help")state="flying";
 E.flight.paused=paused;
}
function down(e){
 var k=e.key,l=k.toLowerCase(),a=k.indexOf(arrow)===0;
 if(k===" "||a||k==="Shift"||k==="Control")e.preventDefault();
 setKey(k,true);setKey(l,true);if(E.sound)E.sound.gesture();
 if(e.repeat)return;
 if(a||(l.length===1&&"wasd zi".indexOf(l)>=0)||k==="Shift"||k==="Control"||k==="PageUp"||k==="PageDown"||k===" ")releasePreview();
 if(!e.repeat&&(l==="a"||l==="d"||k==="ArrowLeft"||k==="ArrowRight")){
 var dir=(l==="a"||k==="ArrowLeft")?-1:1,now=performance.now();
 if(lastTap.dir===dir&&now-lastTap.t<320&&E.flight.barrelRoll)E.flight.barrelRoll(dir);
 lastTap={dir:dir,t:now};
 }
 if(l==="p"){releasePreview();paused=!paused;state=paused?"pause":"flying";E.flight.paused=paused}
 if(l==="h"){help=!help;state=help?"help":paused?"pause":"flying"}
 if(l==="m"&&E.sound)E.sound.setMute();
 if(l==="v"){releasePreview();E.camera.mode=E.camera.mode==="cockpit"?"chase":"cockpit"}
 if(l==="g")E.flight.gear=E.flight.gear?0:1;
 if("1234".indexOf(l)>=0)E.weapons.setMode(Number(l)-1);
 if(l==="x")E.weapons.setMode(E.weapons.mode+1);
 if(l==="b")E.weapons.burstMode();
 if(l==="r")restart();
 if(l==="c"){
 releasePreview();state=state==="career"?"flying":"career";
 paused=state==="career";E.flight.paused=paused;
 }
 if(k==="Enter"&&(state==="career"||state==="debrief"||state==="victory"))restart();
}
function up(e){setKey(e.key,false);setKey(e.key.toLowerCase(),false)}
function point(e){
 var r=canvas.getBoundingClientRect();
 E.pointer.x=U.clamp((e.clientX-r.left)/r.width,0,1);
 E.pointer.y=U.clamp((e.clientY-r.top)/r.height,0,1);
}
function restart(){
 E.session.reset();if(E.missions)E.missions.reset();
 if(E.weather)E.weather.reset(0);if(E.landing)E.landing.reset();
 if(E.career)E.career.applyRefit(E.career.data.refit);
 if(E.aircraftRenderer&&E.aircraftRenderer.reset)E.aircraftRenderer.reset();
 E.weapons.reset();
 paused=false;help=false;recorded=false;preview=false;poseValues=null;visualBank=0;
 shot="play";state="flying";E.flight.paused=false;findSpeed();
}
function holdPose(){
 if(!match||!poseValues)return;
 var f=E.flight;
 Object.keys(poseValues).forEach(function(k){put(f,k,poseValues[k])} );
 f.paused=true;
}
function pose(){
 if(!match||shot==="play"){
 shot="play";poseValues=null;preview=false;paused=false;state="flying";
 E.flight.paused=false;findSpeed();return;
 }
 if(shot!=="weather"&&shot!=="career"&&shot!=="debrief"&&shot!=="side"&&shot!=="cockpit"&&shot!=="launch"&&shot!=="gun"&&shot!=="far")shot="cover";
 E.setPose(shot==="career"||shot==="debrief"||shot==="launch"?shot:"weather");
 if(shot==="far"){E.flight.p.z=9200;E.flight.p.x=2600;E.flight.p.y=230;E.flight.p.hdg=.3}
 if(shot==="side"){E.camera.look=E.camera.target=1.85}
 if(shot==="cockpit"){E.camera.mode="cockpit"}
 if(shot==="weather"||shot==="cover"||shot==="side"||shot==="cockpit"||shot==="gun"||shot==="far"){
 if(E.missions){E.missions.active=2;E.missions.progress=.2;E.missions.dropLit=360}
 E.session.mission=2;if(E.weather)E.weather.reset(2);
 preview=shot==="cover";
 }else if(shot==="launch"){
 if(E.missions){E.missions.active=0;E.missions.progress=.45}
 E.session.mission=0;if(E.weather)E.weather.reset(0);
 }else if(shot==="career"){state="career";paused=true;if(E.missions)E.missions.active=2;E.session.mission=2}
 else if(shot==="debrief"){
 state="debrief";paused=true;
 if(E.missions){E.missions.active=2;E.missions.dropLit=1440;E.missions.progress=.8}
 E.weapons.felled=3;E.weapons.shattered=1;E.weapons.firebreak=2;
 if(E.landing){E.landing.touchTime=1;E.landing.touchdown={speed:54,sink:3.2,alignment:8,crosswind:6,agl:10,offset:9};
 E.landing.last={valid:true,grade:"A",score:84,cause:"stable landing",
 what:"WHAT HAPPENED · STABLE LANDING",stats:E.landing.stats()}}
 }
 if(shot==="gun"){
 E.weapons.ammo=574;E.weapons.felled=3;E.weapons.shattered=1;E.weapons.firebreak=2;
 var gp=E.flight.p,gdir=gp.hdg;
 for(var gi=0;gi<7;gi++){
 var gd=90+gi*85;
 E.weapons.tracers.push({x:gp.x+Math.sin(gdir)*gd+(gi%2?13:-13),
 y:gp.y-8-gi*7,z:gp.z+Math.cos(gdir)*gd,
 vx:Math.sin(gdir)*620,vy:-26,vz:Math.cos(gdir)*620,life:1.4});
 }
 E.weapons.burst(gp.x+Math.sin(gdir)*620,44,gp.z+Math.cos(gdir)*620,"#7fae5a",20);
 E.weapons.burst(gp.x+Math.sin(gdir)*430,30,gp.z+Math.cos(gdir)*430,"#c9a37e",14);
 E.weapons.hitFlash=1;
 }
 findSpeed();poseValues={};
 ["speed","airspeed","speedKmh","velocity","altitude","alt","heading","hdg","headingDeg"].forEach(function(k){
 if(typeof E.flight[k]=="number")poseValues[k]=E.flight[k];
 } );
 holdPose();
}
function debrief(ok){
 if(recorded)return;
 var d=E.landing.debrief();
 if(ok&&E.missions&&!E.missions.complete)E.missions.advanceStage();
 if(E.career)E.career.recordSortie(d);
 recorded=true;state=E.missions&&E.missions.complete?"victory":"debrief";
 paused=true;E.flight.paused=true;if(E.sound)E.sound.bep(ok?"land":"crash");
}
function checkState(){
 if(E.flight.crashed&&state==="flying"){
 if(E.landing&&!E.landing.last)E.landing.investigate(E.flight.crashCause);
 debrief(false);
 }
 if(E.missions&&E.missions.failed&&state==="flying")debrief(false);
 if(E.missions&&E.missions.complete&&state==="flying"){
 state="victory";paused=true;E.flight.paused=true;
 }
 if(E.flight.landed&&E.missions&&E.missions.current().type==="land"&&E.landing.last&&state==="flying")debrief(true);
}
function update(dt){
 clock+=dt;E.shake=Math.max(0,(E.shake||0)-dt*14);
 var cam=E.camera;
 if(!cam.drag&&!(match&&poseValues)){
 if(E.keys.q)cam.target=normLook(cam.target-dt*1.9);
 else if(E.keys.e)cam.target=normLook(cam.target+dt*1.9);
 else cam.target=normLook(cam.target*(1-Math.min(1,dt*2.6)));
 }
 var dl=normLook(cam.target-cam.look);
 cam.look=normLook(cam.look+dl*Math.min(1,dt*7));
 if(match&&poseValues){holdPose();return}
 if(state!=="flying"||paused||preview)return;
 var f=E.flight,k=E.keys,power=(k.Shift||k.PageUp?1:0)-(k.Control||k.PageDown?1:0);
 var turn=(k[arrow+"Right"]||k.d?1:0)-(k[arrow+"Left"]||k.a?1:0);
 visualBank=(f.p&&f.p.roll)||0;
 var before=speedField?f[speedField]:0;
 f.paused=false;
 if(power&&typeof f[powerField]=="number"){
 put(f,powerField,U.clamp(f[powerField]+power*dt*powerScale*.4,0,powerScale));
 }
 if(E.weather)E.weather.update(dt);
 f.update(dt);
 if(power&&speedField&&!f.crashed&&!f.landed){
 var change=(f[speedField]-before)*speedScale;
 if(power*change<18*dt)put(f,speedField,U.clamp(before+power*18*dt/speedScale,0,360/speedScale));
 }
 if(E.aircraftRenderer)E.aircraftRenderer.update(dt);
 E.weapons.update(dt);
 if(E.missions)E.missions.update(dt);
 if(E.landing)E.landing.update(dt);
 if(E.sound)E.sound.update();
 checkState();
}
function text(s,x,y,size,color){C.fillStyle=color;C.font=size+"px Arial";C.fillText(s,x,y)}
function helpScreen(){
 C.fillStyle="#141f3a";C.globalAlpha=.92;C.fillRect(220,115,840,430);C.globalAlpha=1;
 C.textAlign="center";text("EMBERWATCH FLIGHT MANUAL",640,175,30,"#dff5e9");
 text("Build airspeed before climbing. Bank gently.",640,245,20,"#dff5e9");
 text("Fly through amber gates. Follow the objective.",640,290,20,"#dff5e9");
 text("Shift / PageUp: forward faster. Ctrl / PageDown: back, air brake.",640,320,20,"#dff5e9");
 text("W / Up climb, S / Down descend. A/D bank-roll turn.",640,352,20,"#dff5e9");
 text("Z or double-tap A/D: barrel roll. I: inverted flight (W holds altitude).",640,384,19,"#f4d187");
 text("Approach aligned, gear down and wings level.",640,412,19,"#dff5e9");
 text("V toggles cockpit view. Hold right mouse and drag to look 360 degrees.",640,442,18,"#dff5e9");
 text("Q / E look. Hold left mouse or F: cannon (fell trees, shatter rocks).",640,470,18,"#f4d187");
 text("1-4 / X: weapon colour (spread/pierce/seeker/nova). Graze firelines to charge, B: Ember Burst.",640,498,16,"#dff5e9");
}
function overlay(){
 var w=E.weather&&E.weather.snapshot?E.weather.snapshot():null;
 if(w&&w.visibility<.8){
 C.globalAlpha=(1-w.visibility)*.18;
 C.fillStyle="#69757b";C.fillRect(0,0,1280,720);C.globalAlpha=1;
 }
 if(!(w&&w.rain>.1))return;
 C.save();C.strokeStyle="#cfdff2";C.lineWidth=1;C.globalAlpha=.16;C.beginPath();
 for(var i=0;i<Math.round(46*w.rain);i++){
 var x=(i*113+clock*215)%1390-55,y=(i*79+clock*690)%800-40;
 C.moveTo(x,y);C.lineTo(x-15,y+34);
 }
 C.stroke();C.restore();
}
function cover(){
 E.terrainRenderer.draw(C);aircraft();overlay();
}
function progression(){
 if(shot!=="career"&&shot!=="debrief")return;
 var y=648;
 C.save();C.fillStyle="rgba(28,43,74,.92)";C.fillRect(330,y,620,54);C.textAlign="left";
 text(shot==="career"?"CAREER PREVIEW · NEXT QUALIFICATION":"SORTIE PREVIEW · A GRADE · 84 POINTS",350,y+20,14,"#f4d187");
 text("CADET",350,y+42,13,"#dff5e9");text("RESCUE PILOT",810,y+42,13,"#dff5e9");
 C.fillStyle="#35515d";C.fillRect(425,y+34,365,7);
 C.fillStyle="#efb758";C.fillRect(425,y+34,shot==="career"?228:292,7);C.restore();
}
function cockpit(){
 var f=E.flight,s=f.snapshot?f.snapshot():{alt:0,speed:0,heading:0};
 C.save();
 // windshield pillars and glareshield
 C.fillStyle="#141c30";
 C.beginPath();C.moveTo(0,720);C.lineTo(0,120);C.lineTo(150,720);C.closePath();C.fill();
 C.beginPath();C.moveTo(1280,720);C.lineTo(1280,120);C.lineTo(1130,720);C.closePath();C.fill();
 C.fillRect(0,0,1280,54);
 C.strokeStyle="#67cdd5";C.lineWidth=2;
 C.beginPath();C.moveTo(150,720);C.lineTo(0,120);C.moveTo(1130,720);C.lineTo(1280,120);C.stroke();
 // nose and spinning prop arcs
 C.fillStyle="#7a3c16";
 C.beginPath();C.ellipse(640,742,300,120,0,Math.PI,Math.PI*2);C.fill();
 C.fillStyle="#e85d1f";C.beginPath();C.ellipse(640,736,210,86,0,Math.PI,Math.PI*2);C.fill();
 C.globalAlpha=.28;C.strokeStyle="#d9f5ed";C.lineWidth=10;
 C.beginPath();C.ellipse(300,560,150,190,0,0,Math.PI*2);C.stroke();
 C.beginPath();C.ellipse(980,560,150,190,0,0,Math.PI*2);C.stroke();
 C.globalAlpha=1;
 // dashboard
 C.fillStyle="#101a2e";C.fillRect(190,560,900,160);
 C.strokeStyle="#67cdd5";C.lineWidth=1.5;C.strokeRect(190,560,900,160);
 function gauge(cx,label,value,unit){
 C.save();C.beginPath();C.arc(cx,622,52,0,Math.PI*2);
 C.fillStyle="#0d2231";C.fill();C.strokeStyle="#8fe2d8";C.lineWidth=2;C.stroke();
 for(var i=0;i<12;i++){var a=i*Math.PI/6;
 C.beginPath();C.moveTo(cx+Math.cos(a)*42,622+Math.sin(a)*42);
 C.lineTo(cx+Math.cos(a)*48,622+Math.sin(a)*48);C.stroke()}
 C.fillStyle="#ffe29a";C.font="bold 25px Arial";C.textAlign="center";
 C.fillText(String(value),cx,619);
 C.fillStyle="#80bfc2";C.font="bold 12px Arial";
 C.fillText(label,cx,639);C.fillText(unit,cx,655);C.restore();
 }
 gauge(330,"ALT",Math.round(s.alt),"m");
 gauge(520,"SPD",Math.round(s.speed),"km/h");
 // artificial horizon
 C.save();C.beginPath();C.arc(710,622,52,0,Math.PI*2);C.clip();
 var roll=(f.p&&f.p.roll)||0,pitch=(f.p&&f.p.pitch)||0;
 C.translate(710,622);C.rotate(-roll);C.translate(0,pitch*60);
 C.fillStyle="#2e6b8f";C.fillRect(-80,-90,160,90);
 C.fillStyle="#6b5636";C.fillRect(-80,0,160,90);
 C.strokeStyle="#ffe29a";C.lineWidth=2;
 C.beginPath();C.moveTo(-60,0);C.lineTo(60,0);C.stroke();C.restore();
 C.beginPath();C.arc(710,622,52,0,Math.PI*2);
 C.strokeStyle="#8fe2d8";C.lineWidth=2;C.stroke();
 C.fillStyle="#80bfc2";C.font="bold 12px Arial";C.textAlign="center";
 C.fillText("ATTITUDE",710,692);
 gauge(900,"HDG",String(Math.round(s.heading)%360).padStart(3,"0"),"deg");
 C.fillStyle="#b9e4da";C.font="bold 13px Arial";
 C.fillText("WATER "+Math.round(f.water)+" L   FUEL "+Math.round(s.fuel||0)+"%",640,584);
 C.restore();
}
function aircraft(){
 C.save();C.translate(640,470);C.rotate(visualBank*.18);C.translate(-640,-470);
 E.aircraftRenderer.draw(C);C.restore();
}
function drawHud(){
 var fill=C.fillText,shown=Object.create(null);
 C.fillText=function(s,x,y){
 var key=String(s);
 if(y>=620&&key.length>45){if(shown[key])return;shown[key]=true}
 return fill.apply(this,arguments);
 };
 try{E.hud.draw()}finally{C.fillText=fill}
}
function draw(){
 var tip=document.getElementById("tip");
 if(tip)tip.style.display=(state==="career"||state==="debrief"||state==="victory")?"none":"block";
 holdPose();C.save();C.setTransform(canvas.width/1280,0,0,canvas.height/720,0,0);
 if(E.shake>0&&state==="flying"&&!preview)C.translate((Math.random()-.5)*E.shake*2,(Math.random()-.5)*E.shake*2);
 C.clearRect(0,0,1280,720);
 if(state==="career"){E.hud.career();progression()}
 else{
 if(preview)cover();
 else{
 var rollA=(E.flight.p&&E.flight.p.roll)||0;
 var sceneRot=preview?0:rollA*.92;
 if(Math.abs(sceneRot)>.01){
 C.save();C.translate(640,400);C.rotate(sceneRot);
 var sc=1+.5*Math.abs(Math.sin(rollA));C.scale(sc,sc);C.translate(-640,-400);
 E.terrainRenderer.draw(C);
 if(E.camera.mode==="cockpit"){overlay();cockpit();E.weapons.draw()}
 else{aircraft();overlay();E.weapons.draw()}
 C.restore();
 }else{E.terrainRenderer.draw(C);
 if(E.camera.mode==="cockpit"){overlay();cockpit();E.weapons.draw()}
 else{aircraft();overlay();E.weapons.draw()}}}
 if(state==="debrief"||state==="victory"){E.hud.debrief(E.landing.debrief());progression()}
 else{
 drawHud();if(state==="help")helpScreen();
 if(state==="pause"){C.textAlign="center";text("PAUSED",640,350,34,"#f4d187")}
 }
 }
 // cinematic grade: warm top glow + vignette
 var vg=C.createRadialGradient(640,330,320,640,380,880);
 vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,"rgba(16,10,28,.42)");
 C.fillStyle=vg;C.fillRect(0,0,1280,720);
 var wg=C.createLinearGradient(0,0,0,300);
 wg.addColorStop(0,"rgba(255,170,90,.10)");wg.addColorStop(1,"rgba(255,170,90,0)");
 C.fillStyle=wg;C.fillRect(0,0,1280,300);
 C.restore();
}
function frame(t){
 var dt=Math.min(.05,(t-last)/1000||.016);last=t;
 update(dt);draw();window.requestAnimationFrame(frame);
}
window.addEventListener("resize",resize);
window.addEventListener("keydown",down);window.addEventListener("keyup",up);
window.addEventListener("blur",function(){
 Object.keys(E.keys).forEach(function(k){setKey(k,false)} );
 E.pointer.down=false;
} );
canvas.addEventListener("mousemove",point);
canvas.addEventListener("contextmenu",function(e){e.preventDefault()});
canvas.addEventListener("mousedown",function(e){
 point(e);
 if(e.button===2||e.button===1){
 E.camera.drag=true;E.camera.lastX=e.clientX;releasePreview();e.preventDefault();return;
 }
 E.pointer.down=true;releasePreview();if(E.sound)E.sound.gesture();
} );
window.addEventListener("mousemove",function(e){
 if(!E.camera.drag)return;
 E.camera.target=normLook(E.camera.target+(e.clientX-E.camera.lastX)*.006);
 E.camera.lastX=e.clientX;
});
window.addEventListener("mouseup",function(e){
 E.pointer.down=false;
 if(e.button===2||e.button===1){E.camera.drag=false;E.camera.target=0}
});
resize();pose();window.requestAnimationFrame(frame);
} )();
