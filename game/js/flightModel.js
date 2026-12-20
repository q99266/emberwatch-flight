(function(){
"use strict";
var E=window.E,U=E.util,W=E.WORLD;
var F=E.flight={
 p:{x:0,y:70,z:-260,vx:0,vy:0,vz:62,hdg:0,pitch:.06,roll:0},
 throttle:.68,flaps:0,fuel:92,water:1800,hull:100,vs:0,speed:62,stall:0,
 onGround:false,gear:1,paused:false,crashed:false,landed:false,dropFlash:0,
 wind:{x:0,z:0},lastDrop:0,elapsed:0,groundedTime:0,inverted:false,barrel:null,rollAnim:null,braking:false,prevKeys:{},
 reset:function(){
 this.p={x:0,y:70,z:-260,vx:0,vy:0,vz:62,hdg:0,pitch:.06,roll:0};
 this.throttle=.68;this.flaps=0;this.fuel=92;this.water=1800;this.hull=100;
 this.vs=0;this.speed=62;this.stall=0;this.onGround=false;this.gear=1;
 this.paused=false;this.crashed=false;this.landed=false;this.dropFlash=0;
 this.elapsed=0;this.groundedTime=0;this.lastDrop=0;this.inverted=false;this.barrel=null;this.rollAnim=null;this.braking=false;this.prevKeys={};
 },
 // round23 controls: Shift/PageUp forward (throttle up), Ctrl/PageDown back
 // (throttle down + air brake), W/Up climb, S/Down descend, A/D or Left/Right
 // bank-roll turn, Z barrel roll (or double-tap A/D), I toggle inverted flight.
 barrelRoll:function(dir){
 if(this.barrel||this.crashed||this.onGround)return;
 this.barrel={t:0,dur:1.15,dir:dir||1,from:this.p.roll};
 },
 toggleInverted:function(){
 if(this.barrel||this.crashed||this.onGround)return;
 this.inverted=!this.inverted;
 var target=this.inverted?Math.PI:0,from=this.p.roll;
 // shortest path to the target roll angle
 while(target-from>Math.PI)target-=Math.PI*2;
 while(target-from<-Math.PI)target+=Math.PI*2;
 this.rollAnim={t:0,dur:.75,from:from,to:target};
 },
 input:function(dt){
 var k=E.keys,turn=(k.ArrowLeft||k.a?-1:0)+(k.ArrowRight||k.d?1:0);
 var pitch=(k.ArrowUp||k.w?1:0)+(k.ArrowDown||k.s?-1:0);
 if(E.pointer&&E.pointer.down){turn+=(E.pointer.x-.5)*1.5;pitch+=(.5-E.pointer.y)*.9}
 var power=(k.Shift||k.PageUp?1:0)-(k.Control||k.PageDown?1:0);
 this.braking=power<0;
 this.throttle=U.clamp(this.throttle+power*dt*.55,0,1);
 // edge-triggered aerobatics
 if(k.z&&!this.prevKeys.z)this.barrelRoll(turn<0?-1:1);
 if(k.i&&!this.prevKeys.i)this.toggleInverted();
 this.prevKeys={z:!!k.z,i:!!k.i};
 if(this.barrel){
 var b=this.barrel;b.t+=dt;
 var u=Math.min(1,b.t/b.dur),ease=u*u*(3-2*u);
 this.p.roll=b.from+b.dir*Math.PI*2*ease;
 if(u>=1){this.p.roll=this.inverted?Math.PI:0;this.barrel=null}
 }else if(this.rollAnim){
 var ra=this.rollAnim;ra.t+=dt;
 var ru=Math.min(1,ra.t/ra.dur),re=ru*ru*(3-2*ru);
 this.p.roll=ra.from+(ra.to-ra.from)*re;
 if(ru>=1){this.p.roll=this.inverted?Math.PI:0;this.rollAnim=null}
 }else{
 var base=this.inverted?Math.PI:0;
 this.p.roll=U.lerp(this.p.roll,base+turn*.95,dt*4.8);
 }
 this.p.pitch=U.lerp(this.p.pitch,pitch*.32,dt*2.7);
 if(k[" "]&&!this.lastDrop)this.dropWater();
 this.lastDrop=!!k[" "];
 },
 dropWater:function(){
 if(this.water>0&&!this.crashed){this.water=Math.max(0,this.water-180);this.dropFlash=.8;this.lastDrop=1;this.dropEvent=(this.dropEvent||0)+1}
 },
 update:function(dt){
 if(this.paused||this.crashed)return;
 this.elapsed+=dt;this.input(dt);
 var weather=W.weather[E.session.weather%W.weather.length];
 var wind=E.weather&&E.weather.crosswind||weather.wind;
 this.wind.x=U.lerp(this.wind.x,wind+Math.sin(this.elapsed*.8)*weather.gust,dt*1.5);
 this.wind.z=U.lerp(this.wind.z,Math.cos(this.elapsed*.55)*weather.gust*.25,dt);
 var p=this.p,abs=Math.max(1,this.speed),bank=p.roll;
 var engine=this.engineMultiplier||1,handling=this.refitHandling||1;
 var thrust=(10+this.throttle*58)*engine,drag=6+abs*abs*.005;
 var load=(this.water/1800)*6,weight=this.water/1800;
 var lift=abs*.30+this.throttle*8-load,stallSpeed=43+weight*9;
 this.stall=abs<stallSpeed?U.clamp((stallSpeed-abs)/18,0,1):0;
 var turnRate=Math.sin(bank)*1.12*(.48+abs/180)*(.72+this.hull/360)*handling*(this.barrel||this.rollAnim?.35:1);
 p.hdg=(p.hdg+turnRate*dt+Math.PI*4)%(Math.PI*2);
 var ax=Math.sin(p.hdg),az=Math.cos(p.hdg);
 var accel=(thrust-drag)/2.4-this.stall*10-(this.braking?14:0);
 this.speed=U.clamp(this.speed+accel*dt,8,188);
 p.vx=ax*this.speed+this.wind.x;p.vz=az*this.speed+this.wind.z;
 var damageFactor=U.clamp(this.hull/100,.25,1);
 var liftCos=Math.cos(p.roll);
 this.vs=U.clamp((Math.sin(p.pitch)*this.speed*.30+(this.throttle-.62)*11*liftCos-load*.45-this.stall*18-(1-liftCos)*2.2)*damageFactor,-18,13);
 p.vy=this.vs;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;
 p.y-=Math.abs(Math.sin(p.pitch))*this.speed*.018*dt;
 var groundH=E.terrainHeight?E.terrainHeight(p.x,p.z):0;
 var agl=p.y-groundH;
 var burn=(.012+this.throttle*.026+weight*.006)*(E.weather&&E.weather.burnMultiplier||1);
 this.fuel=U.clamp(this.fuel-burn*dt,0,100);
 if(this.fuel<=0)this.throttle=0;
 if(agl<18)this.groundContact(agl,groundH);
 else{this.onGround=false;this.groundedTime=0}
 this.dropFlash=Math.max(0,this.dropFlash-dt);
 if(this.hull<=0||p.y<-30)this.crash("airframe failure");
 },
 groundContact:function(agl,groundH){
 var hard=Math.abs(this.vs)>16||this.speed>88||Math.abs(Math.sin(this.p.roll))>.55||Math.cos(this.p.roll)<0;
 if(this.speed<32&&Math.abs(this.vs)<8&&Math.abs(Math.sin(this.p.roll))<.28&&Math.cos(this.p.roll)>0&&agl<12){
 this.onGround=true;this.groundedTime+=.016;this.p.y=groundH+10;this.speed*=.985;
 if(this.groundedTime>1.1)this.landed=true;
 }else if(hard){
 this.hull-=Math.min(65,Math.abs(this.vs)*1.8+(this.speed>88?18:0));
 this.crash("hard impact");
 }else{
 this.p.y=groundH+18;this.vs=Math.max(0,this.vs);this.onGround=true;
 }
 },
 crash:function(cause){this.crashed=true;this.crashCause=cause;this.throttle=0},
 heading:function(){return(this.p.hdg*180/Math.PI+360)%360},
 agl:function(){return this.p.y-(E.terrainHeight?E.terrainHeight(this.p.x,this.p.z):0)},
 snapshot:function(){
 return {alt:Math.max(0,this.p.y),agl:this.agl(),speed:this.speed,
 heading:this.heading(),fuel:this.fuel,water:this.water,hull:this.hull,
 vs:this.vs,stall:this.stall,wind:this.wind.x};
 }
};
E.terrainHeight=function(x,z){
 var ridge=Math.sin(x*.006+z*.002)*18+Math.sin(z*.011)*9;
 var canyon=Math.abs(Math.sin(x*.0027+1))*16;
 return Math.max(0,18+ridge+canyon+(z>900?Math.sin(z*.004)*12:0));
};
E.worldToFlight=function(x,y,z){return{x:x-F.p.x,y:y-F.p.y,z:z-F.p.z}};
E.setPose=function(kind){
 E.session.reset();var p=F.p;
 if(kind==="weather"){p.x=447;p.y=165;p.z=1583;p.hdg=.92;F.speed=96;F.throttle=.82;F.water=1440;F.dropFlash=0;F.gear=0;E.session.weather=2;E.session.mission=2}
 if(kind==="launch"){p.x=0;p.y=58;p.z=-150;p.hdg=0;F.speed=82;F.gear=1;F.throttle=.9;F.water=1800;F.dropFlash=0;E.session.weather=0;E.session.mission=0}
 if(kind==="career"){p.x=120;p.y=150;p.z=760;p.hdg=.18;F.speed=82;E.session.mission=3;E.session.weather=1;E.session.score=2400}
 if(kind==="debrief"){p.x=9;p.y=30;p.z=250;p.hdg=.03;F.speed=18;F.gear=1;F.water=360;F.fuel=64;F.hull=88;F.onGround=true;F.landed=true;E.session.mission=4;E.session.score=5900}
};
E.setPose(E.shot||"cover");
})();
