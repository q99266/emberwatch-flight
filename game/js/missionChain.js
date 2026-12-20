(function(){
"use strict";
var E=window.E,U=E.util,W=E.WORLD,F=E.flight;
E.missions={
 stages:[
 {id:"launch",sortie:1,title:"Launch the Tanker",brief:"Climb through the amber gate",type:"takeoff",ring:0,altitude:115,score:500,time:100},
 {id:"scoop",sortie:2,title:"Scoop at Ash Basin",brief:"Skim the basin and load 1,800 L",type:"scoop",landmark:1,altitude:28,score:700,time:130},
 {id:"drop",sortie:3,title:"Water the Crown",brief:"8 hits on Crown · refill at Ash Basin",type:"drop",fire:2,need:1440,score:1300,time:160},
 {id:"rescue",sortie:4,title:"Rescue at Red Needle",brief:"Low pass and pick up the ridge crew",type:"rescue",landmark:3,altitude:120,score:1100,time:150},
 {id:"return",sortie:5,title:"Bring Her Home",brief:"Land softly on Cinder Base",type:"land",score:1800,time:180}
 ],
 active:0,progress:0,clock:0,score:0,combo:0,complete:0,failed:0,
 ringHits:[],dropLit:0,dropDrift:0,scoopReady:0,rescueReady:0,
 combo:0,comboT:0,_gunTick:0,popups:[],flare:null,flareWarn:null,flareT:35,refillCool:0,lowCool:0,bestCombo:0,
 message:String(),messageTime:0,stageStart:{x:0,y:0,z:0},result:null,history:[],
 reset:function(){
 this.active=0;this.progress=0;this.clock=0;this.score=0;this.combo=0;
 this.complete=0;this.failed=0;this.ringHits=[];this.dropLit=0;this.dropDrift=0;
 this.scoopReady=0;this.rescueReady=0;this.result=null;this.history=[];
 this.combo=0;this.comboT=0;this._gunTick=0;this.popups=[];this.flare=null;this.flareWarn=null;this.flareT=35;
 this.refillCool=0;this.lowCool=0;this.bestCombo=0;
 for(var fi=0;fi<W.firelines.length;fi++)W.firelines[fi].suppressed=[.5,.35,.15,.3,.45,.55,.4,.25][fi]||.4;
 this.stageStart={x:F.p.x,y:F.p.y,z:F.p.z};
 this.say("SORTIE 1 · "+this.stages[0].title);
 },
 current:function(){return this.stages[this.active]},
 target:function(){
 var s=this.current();
 if(s.ring!==undefined)return W.rings[s.ring];
 if(s.fire!==undefined)return W.firelines[s.fire];
 if(s.landmark!==undefined)return W.landmarks[s.landmark];
 return W.base;
 },
 say:function(t){
 this.message=t;this.messageTime=4;
 if(E.sound&&E.sound.bep)E.sound.bep("mission");
 },
 mult:function(){return 1+Math.min(3,Math.floor(this.combo/6))},
 popup:function(txt,col){this.popups.push({txt:txt,col:col||"#ffe29a",t:0});
  if(this.popups.length>5)this.popups.shift()},
 onHit:function(kind,base,label){
  // cannon hits are plentiful: only every 3rd builds the chain
  if(kind!=="gun"||++this._gunTick%3===0)this.combo++;
  this.comboT=4;this.bestCombo=Math.max(this.bestCombo,this.combo);
  var pts=kind==="bonus"?base:Math.round(base*this.mult());this.score+=pts;
  if(kind!=="gun"||this.combo%10===0)
   this.popup(label+" +"+pts+(kind!=="bonus"&&this.mult()>1?"  x"+this.mult():""),
    kind==="water"?"#7dffa8":kind==="bonus"?"#ffd166":"#ffe29a");
  if(E.sound&&E.sound.tone&&kind!=="gun")
   E.sound.tone(520+Math.min(600,this.combo*45),.14,"sine",.09,760+this.combo*45);
  return pts;
 },
 breakCombo:function(why){if(this.combo>=6)this.popup("CHAIN LOST x"+this.mult(),"#ff8a5e");
  this.combo=0;this.comboT=0;if(why)this.say(why)},
 fireDynamics:function(dt){
  // fires regrow unless held down; firebreaks slow the regrowth
  var fb=E.weapons?E.weapons.firebreak:0;
  for(var i=0;i<W.firelines.length;i++){var f=W.firelines[i];
   var rate=.0035*(f.need||1)*Math.max(.35,1-fb*.08);
   f.suppressed=Math.max(0,(f.suppressed||0)-rate*dt);}
  // flare-up event: a line surges, contain it fast for a bonus
  if(this.flare){this.flare.t-=dt;
   var ff=W.firelines[this.flare.idx];
   if((ff.suppressed||0)>=this.flare.goal){
    this.onHit("bonus",400,"FLARE CONTAINED");this.say("FLARE CONTAINED · +BONUS");
    this.flare=null;this.flareT=42+Math.random()*14;
   }else if(this.flare.t<=0){this.say("FLARE SPREAD · "+ff.name.toUpperCase());
    this.flare=null;this.flareT=42+Math.random()*14;}
  }else if(this.flareWarn){
   // telegraph: 3s warning ring before the surge (THUNDERFALL laser-warning technique)
   this.flareWarn.t-=dt;
   if(this.flareWarn.t<=0){
    var idx=this.flareWarn.idx,g=W.firelines[idx];this.flareWarn=null;
    g.suppressed=Math.max(0,(g.suppressed||0)-.18);
    this.flare={idx:idx,t:20,goal:Math.min(1,(g.suppressed||0)+.07)};
    this.say("FLARE-UP · "+g.name.toUpperCase()+" · 20s TO CONTAIN");
    if(E.sound&&E.sound.bep)E.sound.bep("warning");
    E.shake=Math.max(E.shake||0,3);
   }
  }else if(this.active>=2&&this.active<=3){
   this.flareT-=dt;
   if(this.flareT<=0){
    var widx=Math.floor(Math.random()*Math.min(3,W.firelines.length)); // flare on a main line, reachable in 20s
    this.flareWarn={idx:widx,t:3};
    this.say("WIND SHIFT · "+W.firelines[widx].name.toUpperCase()+" ABOUT TO SURGE");
    if(E.sound&&E.sound.bep)E.sound.bep("warning");
   }
  }
 },
 checkRefill:function(){
  if(this.refillCool>0||F.water>=1800||this.active===1)return;
  var d=this.distanceFrom(W.landmarks[1]);
  if(d<105&&F.speed<68&&F.agl()<42&&Math.abs(F.vs)<12){
   F.water=1800;F.cargoWeight=1800;this.refillCool=6;
   this.onHit("bonus",60,"TANK FULL");this.say("TANK FULL · BACK TO THE LINE");
   if(E.sound&&E.sound.noise)E.sound.noise(.5,.1,300);
  }
 },
 checkLowPass:function(){
  if(this.lowCool>0)return;
  var agl=F.agl();
  if(agl>18&&agl<36&&F.speed>92&&!F.onGround){
   this.lowCool=8;this.onHit("bonus",75,"LOW PASS");
   E.shake=Math.max(E.shake||0,2);
   if(E.sound&&E.sound.noise)E.sound.noise(.35,.08,700);
  }
 },
 distanceToTarget:function(){
 var t=this.target(),p=F.p,dx=t.x-p.x,dy=(t.y||0)-p.y,dz=t.z-p.z;
 return Math.sqrt(dx*dx+dy*dy+dz*dz);
 },
 bearingToTarget:function(){
 var t=this.target(),p=F.p;
 return Math.atan2(t.x-p.x,t.z-p.z)*180/Math.PI-F.heading();
 },
 update:function(dt){
 if(this.complete||this.failed||F.crashed)return;
 var s=this.current(),done=false;
 this.clock+=dt;this.messageTime=Math.max(0,this.messageTime-dt);
 if(this.comboT>0){this.comboT-=dt;if(this.comboT<=0)this.breakCombo()}
 for(var pi=this.popups.length-1;pi>=0;pi--){this.popups[pi].t+=dt;
  if(this.popups[pi].t>1.6)this.popups.splice(pi,1)}
 this.refillCool=Math.max(0,this.refillCool-dt);
 this.lowCool=Math.max(0,this.lowCool-dt);
 this.fireDynamics(dt);this.checkRefill();this.checkLowPass();
 if(this.clock>s.time){this.lose("TIME EXPIRED");return}
 if(s.type==="takeoff")done=this.trackTakeoff(s);
 if(s.type==="scoop")done=this.trackScoop(s);
 if(s.type==="drop")done=this.trackDrop(s);
 if(s.type==="rescue")done=this.trackRescue(s);
 if(s.type==="land")done=this.trackLanding(s);
 if(done)this.advanceStage();
 if(F.hull<=0||F.fuel<=0&&F.speed<20)this.lose(F.hull<=0?"AIRFRAME LOST":"FUEL EXHAUSTED");
 },
 trackTakeoff:function(s){
 var t=W.rings[s.ring],p=F.p;
 if(F.speed>48&&p.y>s.altitude*.6&&this.insideRing(t,92)){
  this.progress=1;this.say("GATE CLEARED · TANKER AIRBORNE");return true;
 }
 this.progress=U.clamp((p.y-30)/s.altitude,0,.95);return false;
 },
 trackScoop:function(s){
 var d=this.distanceFrom(W.landmarks[s.landmark]);
 this.progress=U.clamp(1-d/360,0,1);
 if(d<105&&F.speed<68&&F.agl()<42&&Math.abs(F.vs)<12){
  if(!this.scoopReady){
   this.scoopReady=1;F.water=1800;F.cargoWeight=F.water;
   this.say("TANK FULL · 1,800 L ABOARD");
  }
  return true;
 }
 if(d<180&&F.speed>78)this.say("SLOW FOR THE SCOOP");
 return false;
 },
 trackDrop:function(s){
 var t=W.firelines[s.fire],d=this.distanceFrom(t),p=F.p;
 this.progress=U.clamp(1-d/520,0,1);
 this.dropDrift=U.clamp((E.weather?E.weather.crosswind:0)*d/500,-80,80);
 var over=d<170&&p.y<t.y+110;
 if(F.dropEvent&&F.dropEvent!==(this._dropSeen||0)){
  this._dropSeen=F.dropEvent;
  var hitFire=null;
  for(var fi=0;fi<W.firelines.length;fi++){var ff=W.firelines[fi];
   if(this.distanceFrom(ff)<170&&p.y<ff.y+110)hitFire=ff;}
  if(hitFire){if(hitFire===t)this.dropLit+=180;
   hitFire.suppressed=Math.min(1,(hitFire.suppressed||0)+.14);
   if(E.weapons)E.weapons.burst(hitFire.x,26,hitFire.z,"#d8f4f0",26);
   var low=F.agl()<62;
   this.onHit("water",low?150:75,low?"LOW DROP x2":"WATER ON LINE");
   E.shake=Math.max(E.shake||0,low?5:3);
   if(E.sound&&E.sound.bep)E.sound.bep("drop");
   this.say("WATER ON LINE · FIRE "+Math.round((1-(hitFire.suppressed||0))*100)+
    "% · "+Math.min(8,Math.round(this.dropLit/180))+"/8 HITS");}
  else{this.breakCombo();this.say("DROP MISSED · "+Math.round(d)+" M FROM LINE")}
 }
 if(this.dropLit>=s.need){this.progress=1;return true}
 if(F.water===0)this.say("EMPTY TANK · SKIM ASH BASIN TO REFILL");
 return false;
 },
 trackRescue:function(s){
 var d=this.distanceFrom(W.landmarks[s.landmark]),p=F.p;
 this.progress=U.clamp(1-d/500,0,1);
 if(d<115&&F.agl()<s.altitude&&F.speed>38&&F.speed<82&&Math.abs(F.vs)<15){
  if(!this.rescueReady){this.rescueReady=1;this.say("RIDGE CREW ABOARD · CLIMB AWAY")}
  return true;
 }
 if(d<180&&F.agl()>s.altitude)this.say("LOW PASS BELOW "+s.altitude+" M");
 return false;
 },
 trackLanding:function(){
 var r=E.landing,p=F.p,d=Math.sqrt(p.x*p.x+p.z*p.z);
 if(r&&r.last&&r.last.valid){this.progress=1;return true}
 this.progress=U.clamp(1-d/420,0,1);
 if(F.crashed)this.lose(F.crashCause||"RUNWAY IMPACT");
 return false;
 },
 insideRing:function(r,n){
 var p=F.p,dx=p.x-r.x,dy=p.y-r.y,dz=p.z-r.z;
 return Math.sqrt(dx*dx+dy*dy+dz*dz)<n;
 },
 distanceFrom:function(t){
 var p=F.p,dx=p.x-t.x,dy=p.y-(t.y||0),dz=p.z-t.z;
 return Math.sqrt(dx*dx+dy*dy+dz*dz);
 },
 advanceStage:function(){
 var s=this.current();
 this.score+=s.score+Math.round(this.progress*150)+Math.max(0,Math.round(F.hull-70));
 this.history.push({id:s.id,title:s.title,score:s.score,time:this.clock});
 this.active++;this.progress=0;this.clock=0;this.dropLit=0;this.dropDrift=0;
 this.stageStart={x:F.p.x,y:F.p.y,z:F.p.z};
 if(this.active>=this.stages.length){
  this.complete=1;this.result={win:true,score:this.score,reason:"FIVE SORTIES COMPLETE"};
  this.say("CAREER COMPLETE · RETURN GRADE READY");return;
 }
 var n=this.current();
 E.session.mission=this.active;E.session.weather=Math.min(3,this.active);
 if(E.weather)E.weather.select(E.session.weather);
 this.say("SORTIE "+n.sortie+" · "+n.title);
 },
 lose:function(reason){
 this.failed=1;this.result={win:false,score:this.score,reason:reason};
 this.say("MISSION FAILED · "+reason);
 if(E.landing&&E.landing.investigate)E.landing.investigate(reason);
 },
 restart:function(){E.session.reset();this.reset()},
 objectiveText:function(){
 var s=this.current();
 if(this.complete)return"CAREER COMPLETE · "+this.score+" PTS";
 if(this.failed)return"MISSION FAILED · "+(this.result?this.result.reason:"UNKNOWN");
 return s.title+" · "+s.brief+" · "+Math.round(this.progress*100)+"%";
 },
 snapshot:function(){
 var s=this.current(),t=this.target();
 return {
  sortie:s.sortie,title:s.title,brief:s.brief,type:s.type,objective:this.objectiveText(),
  progress:this.progress,clock:this.clock,limit:s.time,score:this.score,
  distance:this.distanceToTarget(),bearing:this.bearingToTarget(),target:t.name||s.title,
  dropLit:this.dropLit,dropNeed:s.need||0,dropDrift:this.dropDrift,
  complete:this.complete,failed:this.failed,message:this.message,messageTime:this.messageTime,
  combo:this.combo,mult:this.mult(),comboT:this.comboT,popups:this.popups,
  flare:this.flare,flareWarn:this.flareWarn,firelines:W.firelines,bestCombo:this.bestCombo,
  fuel:F.fuel,water:F.water,cargoWeight:F.water,hull:F.hull,
  handling:U.clamp((F.hull/100)*(1-F.water/1800*.12),.35,1)
 };
 }
};
E.missionChain=E.missions;
E.missions.reset();
})();
