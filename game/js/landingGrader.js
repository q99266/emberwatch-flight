(function(){
"use strict";
var E=window.E,U=E.util,W=E.WORLD,F=E.flight;
E.landing={
 runway:W.runway,last:null,history:[],armed:false,touchTime:0,
 touchdown:{speed:0,sink:0,alignment:0,crosswind:0,agl:0},
 reset:function(){
 this.last=null;this.armed=false;this.touchTime=0;
 this.touchdown={speed:0,sink:0,alignment:0,crosswind:0,agl:0};
 },
 runwayDistance:function(){
 var p=F.p,r=this.runway,along=p.z-r.z,side=p.x-r.x;
 return {along:along,side:side,range:Math.sqrt(along*along+side*side)};
 },
 alignment:function(){
 var p=F.p,r=this.runway;
 var target=Math.atan2(r.x-p.x,r.z-p.z);
 var d=Math.atan2(Math.sin(target-p.hdg),Math.cos(target-p.hdg));
 return Math.abs(d)*180/Math.PI;
 },
 crosswind:function(){return E.weather?E.weather.crosswind:0},
 update:function(dt){
 if(!F||F.crashed)return;
 var rd=this.runwayDistance(),p=F.p;
 this.armed=(E.missions&&E.missions.current().type==="land"&&rd.range<900)||F.onGround;
 if(F.onGround&&this.touchTime===0){
  this.touchdown={
   speed:F.speed,sink:Math.abs(F.vs),alignment:this.alignment(),
   crosswind:Math.abs(this.crosswind()),agl:F.agl(),offset:Math.round(this.runwayDistance().side)
  };
  this.touchTime=.001;
 }
 if(this.touchTime>0)this.touchTime+=dt;
 if(this.touchTime>.9&&!this.last&&F.landed)this.gradeTouchdown();
 if(F.crashed&&!this.last)this.investigate(F.crashCause||this.detectCause());
 },
 gradeTouchdown:function(){
 var t=this.touchdown,score=100;
 if(t.sink>4)score-=Math.min(35,(t.sink-4)*5);
 if(t.sink>12)score-=25;
 if(t.speed>48)score-=Math.min(25,(t.speed-48)*.8);
 if(t.speed<22)score-=18;
 if(t.alignment>4)score-=Math.min(22,(t.alignment-4)*1.8);
 if(t.alignment>18)score-=20;
 if(t.crosswind>12)score-=Math.min(14,(t.crosswind-12)*.7);
 if(F.hull<70)score-=Math.min(15,(70-F.hull)*.35);
 score=Math.round(U.clamp(score,0,100));
 var grade=score>=92?"S":score>=78?"A":score>=58?"B":"C";
 var cause=grade==="S"?"silk-smooth touchdown":
  grade==="A"?"stable landing":grade==="B"?"firm landing with corrections":"hard landing";
 this.last={
  valid:true,grade:grade,score:score,cause:cause,causeCode:"LANDED",
  stats:this.stats(),what:"WHAT HAPPENED · "+cause.toUpperCase()
 };
 this.history.push(this.last);this.touchTime=999;
 if(E.sound&&E.sound.bep)E.sound.bep("land");
 if(E.missions&&E.missions.active===E.missions.stages.length-1){
  E.missions.score+=score*10;E.missions.message="LANDING GRADE "+grade;
 }
 },
 detectCause:function(){
 var p=F.p,rd=this.runwayDistance();
 if(F.fuel<=0)return"fuel starvation";
 if(F.hull<=0)return"airframe damage";
 if(Math.abs(p.vy)>30||Math.abs(F.vs)>26)return"excessive sink rate";
 if(Math.abs(p.roll)>.7)return"bank angle at touchdown";
 if(Math.abs(rd.side)>55)return"missed runway";
 if(F.speed>105)return"overspeed impact";
 if(Math.abs(this.crosswind())>30)return"crosswind loss of control";
 return"terrain or runway impact";
 },
 investigate:function(reason){
 if(this.last)return this.last;
 var cause=reason||this.detectCause(),s=this.stats();
 this.last={
  valid:false,grade:"CRASH",score:0,cause:cause,causeCode:"CRASH",
  stats:s,what:"WHAT HAPPENED · "+String(cause).toUpperCase()
 };
 this.history.push(this.last);
 if(E.missions&&!E.missions.failed)E.missions.lose(cause);
 if(E.sound&&E.sound.bep)E.sound.bep("crash");
 return this.last;
 },
 stats:function(){
 var p=F.snapshot?F.snapshot():{},rd=this.runwayDistance(),t=this.touchTime?this.touchdown:null;
 return {
  altitude:Math.round(p.alt||0),agl:Math.round(p.agl||0),
  speed:Math.round(t?t.speed:p.speed||0),heading:Math.round(p.heading||0),
  sink:Math.round((t?t.sink:Math.abs(p.vs||0))*10)/10,
  alignment:Math.round(t?t.alignment:this.alignment()),
  crosswind:Math.round(t?t.crosswind:Math.abs(this.crosswind())),
  fuel:Math.round(p.fuel||0),hull:Math.round(p.hull||0),
  water:Math.round(p.water||0),runwayOffset:Math.round(t&&t.offset!==undefined?t.offset:rd.side),
  weather:E.weather?E.weather.activeName:"Clear Window",
  turbulence:E.weather?Math.round((E.weather.turbulence||0)*100):0,
  handling:Math.round(U.clamp((F.hull/100)*(1-F.water/1800*.12),.35,1)*100)
 };
 },
 debrief:function(){
 if(!this.last)this.investigate("sortie ended before touchdown");
 var l=this.last,s=l.stats;
 return {
  title:l.valid?"SORTIE DEBRIEF":"FLIGHT INCIDENT",
  what:l.what,grade:l.grade,score:l.score,cause:l.cause,
  summary:l.valid?"The tanker "+l.cause+" after a "+s.weather+" approach.":
   "The airframe was lost through "+l.cause+".",
  stats:s,history:this.history.slice(-5),
  recommendation:l.valid?
   (l.grade==="S"?"Repeat this approach for a perfect refit.":
    s.sink>4?"Reduce sink rate before the flare on the next approach.":
    s.speed>48?"Bleed speed earlier: touch down nearer 42 km/h.":
    s.alignment>4?"Align with the runway earlier on final.":
    Math.abs(s.runwayOffset)>12?"Correct the centreline drift before touchdown.":
    "Stable arrival. Tighten the flare for an S grade."):
   "Divert earlier when fuel, hull or crosswind warnings stack up."
 };
 },
 landingStatus:function(){
 var rd=this.runwayDistance(),s=this.touchdown;
 return {
  armed:this.armed,distance:Math.round(rd.range),offset:Math.round(rd.side),
  alignment:Math.round(this.alignment()),sink:Math.round(Math.abs(F.vs)),
  speed:Math.round(F.speed),crosswind:Math.round(this.crosswind()),
  papi:U.clamp(1-(F.agl()-18)/120,0,1),last:this.last
 };
 }
};
/*
gameMain calls E.landing.update(dt) after flight and mission updates,
shows E.landing.landingStatus() during approach, and uses
E.landing.debrief() for the debrief screen. Call E.landing.reset() on
restart. A crash handler may call E.landing.investigate(F.crashCause),
then render last.what, last.cause, last.grade and last.stats.
*/
E.landingGrader=E.landing;
})();
