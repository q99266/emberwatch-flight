(function(){
"use strict";
var E=window.E,U=E.util,W=E.WORLD,F=E.flight;
E.weather={
 fronts:[
 {id:"clear",name:"Clear Window",wind:3,gust:0,turbulence:0,rain:0,visibility:1,stress:0,burn:1,color:"#ffd58a"},
 {id:"crosswind",name:"Crosswind Shelf",wind:-18,gust:7,turbulence:.22,rain:.08,visibility:.88,stress:1.2,burn:1.12,color:"#e8a16d"},
 {id:"smoke",name:"Smoke Front",wind:26,gust:13,turbulence:.48,rain:.02,visibility:.64,stress:2.6,burn:1.28,color:"#c26b54"},
 {id:"squall",name:"Ember Squall",wind:-34,gust:19,turbulence:.82,rain:.7,visibility:.45,stress:4.5,burn:1.52,color:"#7b6681"}
 ],
 active:0,time:0,crosswind:0,gust:0,turbulence:0,rain:0,visibility:1,
 pressure:0,stress:0,burnMultiplier:1,decision:"CONTINUE",
 lightning:0,embers:[],rainDrops:[],
 reset:function(index){
 this.active=U.clamp(index||0,0,this.fronts.length-1);
 this.time=0;this.pressure=0;this.stress=0;this.lightning=0;
 this.decision="CONTINUE";this.embers=[];this.rainDrops=[];
 this.readFront();
 },
 readFront:function(){
 var q=this.fronts[this.active];
 this.crosswind=q.wind;this.gust=q.gust;this.turbulence=q.turbulence;
 this.rain=q.rain;this.visibility=q.visibility;
 this.burnMultiplier=q.burn;this.activeName=q.name;
 },
 select:function(index){
 this.active=U.clamp(Number(index)||0,0,this.fronts.length-1);
 this.readFront();E.session.weather=this.active;
 },
 update:function(dt){
 var q=this.fronts[this.active],p=F.p;
 this.time+=dt;
 var wave=Math.sin(this.time*1.7)+Math.sin(this.time*3.9)*.43;
 var pulse=Math.sin(this.time*.31)*.5+.5;
 this.crosswind=q.wind+wave*q.gust;
 this.gust=q.gust*(.55+.45*pulse);
 this.turbulence=q.turbulence*(.7+.3*pulse);
 this.rain=q.rain;
 this.visibility=U.clamp(q.visibility-this.turbulence*.08*Math.abs(Math.sin(this.time*.8)),.25,1);
 this.pressure=U.clamp((Math.abs(this.crosswind)/36+this.turbulence)*.5,0,1);
 this.burnMultiplier=q.burn+this.pressure*.08;
 var altitude=Math.max(0,p.y),danger=this.active>0&&(altitude>35||!F.onGround);
 if(danger){
  var shake=(Math.sin(this.time*12.4)+Math.sin(this.time*19.7))*.5;
  p.x+=shake*this.turbulence*dt*5;
  p.y+=Math.sin(this.time*8.1)*this.turbulence*dt*3;
  this.stress+=dt*this.turbulence*(.7+F.speed/130)*Math.max(.15,F.throttle);
  F.fuel=U.clamp(F.fuel-dt*(this.burnMultiplier-1)*.025,0,100);
  if(this.stress>1.1){
   F.hull=U.clamp(F.hull-dt*(this.stress-1)*q.stress*.12,0,100);
   F.damageStress=U.clamp((F.damageStress||0)+dt*q.stress*.018,0,1);
  }
 }else{
  this.stress=Math.max(0,this.stress-dt*.2);
 }
 var reserve=F.fuel<25,damaged=F.hull<48;
 this.decision=(reserve||damaged)&&this.active>0?"DIVERT TO CINDER BASE":
  (this.active>=2?"CONTINUE THROUGH WEATHER":"CONTINUE");
 this.lightning=Math.max(0,this.lightning-dt);
 if(this.active===3&&Math.random()<dt*.018)this.lightning=.2;
 this.spawnParticles(dt);
 F.weather={
  front:q.name,crosswind:this.crosswind,gust:this.gust,
  turbulence:this.turbulence,rain:this.rain,visibility:this.visibility,
  stress:this.stress,burnMultiplier:this.burnMultiplier,decision:this.decision
 };
 },
 spawnParticles:function(dt){
 if(this.rain>.1){
  var count=Math.floor(this.rain*18*dt+Math.random());
  for(var i=0;i<count;i++){
   this.rainDrops.push({x:Math.random(),y:Math.random(),v:.5+Math.random()*.8});
  }
 }
 if(this.active>=2&&Math.random()<dt*5){
  this.embers.push({x:Math.random(),y:.45+Math.random()*.5,v:.1+Math.random()*.3,a:1});
 }
 for(var j=this.rainDrops.length-1;j>=0;j--){
  var r=this.rainDrops[j];r.y+=r.v*dt*2;
  if(r.y>1)this.rainDrops.splice(j,1);
 }
 for(var k=this.embers.length-1;k>=0;k--){
  var e=this.embers[k];e.y-=e.v*dt;e.a-=dt*.38;
  if(e.a<=0)this.embers.splice(k,1);
 }
 },
 snapshot:function(){
 return {
  name:this.activeName,crosswind:this.crosswind,gust:this.gust,
  turbulence:this.turbulence,rain:this.rain,visibility:this.visibility,
  stress:this.stress,burn:this.burnMultiplier,decision:this.decision,
  lightning:this.lightning,front:this.active
 };
 },
 forecast:function(){
 var next=this.fronts[Math.min(this.fronts.length-1,this.active+1)];
 return {
  now:this.activeName,next:next.name,deltaWind:next.wind-this.crosswind,
  fuelRisk:Math.round((next.burn-1)*100),risk:next.turbulence
 };
 }
};
E.stormFront=E.weather;
E.weather.reset(E.session.weather||0);
/*
gameMain calls E.weather.update(dt) before E.flight.update(dt), then reads
E.weather.snapshot() for the HUD and renders E.weather.rainDrops,
E.weather.embers and E.weather.lightning. Call E.weather.select(index) when
a sortie changes front and E.weather.reset(index) on a fresh career.
*/
})();
