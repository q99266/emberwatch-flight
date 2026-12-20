(function(){
"use strict";
var E=window.E,U=E.util,F=E.flight,C=E.ctx;
E.hud={
 W:1280,H:720,
 panel:function(x,y,w,h,a){
 // glassmorphism: rounded, translucent dusk-blue gradient, warm hairline, soft shadow
 var r=Math.min(18,h/2,w/2);
 C.save();
 C.shadowBlur=14;C.shadowColor="rgba(10,8,24,.45)";C.shadowOffsetY=4;
 C.globalAlpha=a===undefined?.9:a;
 var g=C.createLinearGradient(x,y,x,y+h);
 g.addColorStop(0,"rgba(38,42,78,.55)");g.addColorStop(1,"rgba(16,20,44,.48)");
 C.fillStyle=g;C.beginPath();
 C.moveTo(x+r,y);C.lineTo(x+w-r,y);C.quadraticCurveTo(x+w,y,x+w,y+r);
 C.lineTo(x+w,y+h-r);C.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
 C.lineTo(x+r,y+h);C.quadraticCurveTo(x,y+h,x,y+h-r);
 C.lineTo(x,y+r);C.quadraticCurveTo(x,y,x+r,y);C.closePath();C.fill();
 C.shadowBlur=0;C.shadowOffsetY=0;C.globalAlpha=1;
 C.strokeStyle="rgba(255,255,255,.28)";C.lineWidth=1;C.stroke();
 // top glass sheen: gradient fading by top third (round9)
 var sg=C.createLinearGradient(x,y,x,y+h*.34);
 sg.addColorStop(0,"rgba(255,255,255,.16)");sg.addColorStop(1,"rgba(255,255,255,0)");
 C.globalAlpha=1;C.fillStyle=sg;
 C.beginPath();C.moveTo(x+r,y+1);C.lineTo(x+w-r,y+1);
 C.quadraticCurveTo(x+w-1,y+1,x+w-1,y+r);C.lineTo(x+w-1,y+h*.34);
 C.quadraticCurveTo(x+w/2,y+h*.2,x+1,y+h*.34);C.lineTo(x+1,y+r);
 C.quadraticCurveTo(x+1,y+1,x+r,y+1);C.closePath();C.fill();
 C.restore();
},
text:function(s,x,y,n,col,align,weight){
 C.save();
 C.fillStyle=col||"rgba(255,240,220,.88)";
 try{C.letterSpacing=n<=13?"2px":"0px";}catch(e){}
 C.font=(weight||(n>=34?"300":n<=13?"500":"400"))+" "+n+"px Futura,'Helvetica Neue',Arial";
 C.shadowColor="rgba(10,5,30,.5)";C.shadowBlur=n>=34?6:4;C.shadowOffsetY=2;
 C.textAlign=align||"left";C.fillText(String(s),x,y);
 C.restore();
 },
 fit:function(s,x,y,n,w,col,align){
 s=String(s);C.font="400 "+n+"px Futura,Arial";
 while(n>9&&C.measureText(s).width>w){
 n--;C.font="400 "+n+"px Futura,Arial";
 }
 this.text(s,x,y,n,col,align);
 },
 bar:function(x,y,w,h,v,col){
 C.save();C.fillStyle="rgba(255,255,255,.16)";C.fillRect(x,y,w,h);
 C.fillStyle=col;C.fillRect(x,y,w*U.clamp(v,0,1),h);C.restore();
 },
 path:function(a,col){
 if(!a||a.length<6)return;
 C.beginPath();C.moveTo(a[0],a[1]);
 for(var i=2;i<a.length;i+=2)C.lineTo(a[i],a[i+1]);
 C.closePath();C.fillStyle=col;C.fill();
 },
 footer:function(s){
 // gameMain owns the controls footer.
 void s;
 },
 distance:function(v){
 return v===undefined||v===null||!isFinite(Number(v))?
 "-- m":Math.max(0,Math.round(Number(v)))+" m";
 },
 compass:function(h){
 h=((Number(h)||0)%360+360)%360;
 var x=640,y=91,c=Math.round(h/5)*5;
 // Reserve the header above y=76 for the mission label.
 C.save();C.beginPath();C.rect(475,78,330,30);C.clip();
 for(var d=-50;d<=50;d+=5){
 var v=(c+d+360)%360,px=x+(c+d-h)*3.2;
 C.strokeStyle="#95e1de";C.beginPath();C.moveTo(px,y);
 C.lineTo(px,y+(v%10===0?13:7));C.stroke();
 if(v%30===0)this.text(String(v).padStart(3,"0"),px,y-5,10,"#d6eee0","center");
 }
 C.restore();
 this.path([640,112,634,105,646,105],"#ffe29a");
 this.text("HDG",486,135,12,"#a8c4d8");
 this.text(String(Math.round(h)%360).padStart(3,"0"),640,138,26,"#ffe29a","center");
 this.text("deg",794,135,12,"#b9e4da","right");
 },
 warnings:function(s,w){
 var labels=[],colors=[];
 if(s.stall>.15){labels.push("STALL");colors.push("#ff594d") }
 if(s.fuel<24){labels.push("LOW FUEL");colors.push("#ffb451") }
 if(F.gear){labels.push("GEAR DOWN");colors.push("#bde7d2") }
 if(w&&w.turbulence>.35){labels.push("STORM");colors.push("#ffb451") }
 if(s.hull<55){labels.push("HULL DAMAGED");colors.push("#ff594d") }
 if(F.inverted){labels.push("INVERTED");colors.push("#ffd166") }
 for(var i=0;i<labels.length;i++){
 this.text(labels[i],1252,72+i*24,12,colors[i],"right");
 }
 },
 map:function(m){
 // overall valley map: whole world bounds, plane, fires, rings, runway, route progress
 var x0=1056,y0=516,w=192,h=160;
 this.panel(x0,y0,w,h);
 this.text("VALLEY MAP",x0+15,y0+19,13,"#ffe395");
 var bx0=-1500,bx1=1500,bz0=-1400,bz1=3000;
 var mx=x0+12,my=y0+26,mw=w-24,mh=82;
 function px(wx){return mx+(wx-bx0)/(bx1-bx0)*mw}
 function pz(wz){return my+mh-(wz-bz0)/(bz1-bz0)*mh}
 C.save();
 var mg=C.createLinearGradient(0,my,0,my+mh);
 mg.addColorStop(0,"#274a3a");mg.addColorStop(1,"#3d5a34");
 C.fillStyle=mg;C.fillRect(mx,my,mw,mh);
 C.strokeStyle="rgba(160,210,200,.35)";C.lineWidth=1;
 for(var i=1;i<4;i++){
 C.beginPath();C.moveTo(mx+mw*i/4,my);C.lineTo(mx+mw*i/4,my+mh);C.stroke();
 C.beginPath();C.moveTo(mx,my+mh*i/4);C.lineTo(mx+mw,my+mh*i/4);C.stroke();
 }
 // river + road traces (same continuous functions as terrain)
 C.strokeStyle="rgba(110,190,220,.85)";C.lineWidth=2.4;C.beginPath();
 for(i=0;i<=28;i++){var rz=bz0+(bz1-bz0)*i/28;
 var rx=-640+Math.sin(rz*.0016)*170+Math.sin(rz*.00043)*90;
 if(i===0)C.moveTo(px(rx),pz(rz));else C.lineTo(px(rx),pz(rz));}
 C.stroke();
 C.strokeStyle="rgba(233,215,165,.55)";C.lineWidth=1.6;C.beginPath();
 for(i=0;i<=28;i++){var oz=bz0+(bz1-bz0)*i/28;
 var ox=170+Math.sin(oz*.0019)*140+Math.sin(oz*.00061)*70;
 if(i===0)C.moveTo(px(ox),pz(oz));else C.lineTo(px(ox),pz(oz));}
 C.stroke();
 var W=E.WORLD;
 // runway
 C.fillStyle="#e8e2cc";C.fillRect(px(W.runway.x)-2,pz(W.runway.z)-7,4,14);
 // rings
 C.strokeStyle="#ffe4a0";C.lineWidth=1.6;
 for(i=0;i<W.rings.length;i++){
 C.beginPath();C.arc(px(W.rings[i].x),pz(W.rings[i].z),4.5,0,Math.PI*2);C.stroke();
 }
 // firelines
 for(i=0;i<W.firelines.length;i++){
 var fx=px(W.firelines[i].x),fy=pz(W.firelines[i].z);
 C.fillStyle="#ff7a26";C.shadowBlur=7;C.shadowColor="#ff6c28";
 C.beginPath();C.arc(fx,fy,5,0,Math.PI*2);C.fill();C.shadowBlur=0;
 C.fillStyle="#ffe98a";C.beginPath();C.arc(fx,fy,2,0,Math.PI*2);C.fill();
 }
 // plane arrow
 var pp=F.p,ax=U.clamp(px(pp.x),mx+4,mx+mw-4),ay=U.clamp(pz(pp.z),my+4,my+mh-4);
 C.save();C.translate(ax,ay);C.rotate(pp.hdg);
 C.fillStyle="#7df0e2";C.shadowBlur=8;C.shadowColor="#7df0e2";
 C.beginPath();C.moveTo(0,-8);C.lineTo(5,6);C.lineTo(0,3);C.lineTo(-5,6);
 C.closePath();C.fill();C.restore();
 C.restore();
 // route progress: valley traverse + distance to target
 var prog=U.clamp((pp.z-bz0)/(bz1-bz0),0,1);
 this.text("ROUTE "+Math.round(prog*100)+"%",x0+13,y0+128,11,"rgba(255,240,220,.6)");
 this.bar(x0+92,y0+119,84,8,prog,"#ffb347");
 this.text("TARGET "+this.distance(m.distance),x0+w/2,y0+150,14,"#ffe395","center");
},
glide:function(l){
 if(!l||!l.armed)return;
 this.panel(470,160,340,61,.76);
 this.text("ILS",484,182,13,"#a8d9dc");
 var v=U.clamp((l.papi===undefined?.5:l.papi)*4,0,4);
 for(var i=0;i<4;i++){
 C.fillStyle=i<v?"#f4eee0":"#ef6555";C.fillRect(535+i*20,169,14,14);
 }
 this.text("APPROACH",795,182,11,"#a8d9dc","right");
 this.text("SINK "+Math.round(l.sink||0)+" m/s",484,208,13);
 this.text("XW "+Math.round(l.crosswind||0)+" km/h",795,208,13,"#d8eee6","right");
 },
 lookTag:function(){
 var lk=E.camera?E.camera.look:0;
 if(Math.abs(lk)<.04)return;
 var deg=Math.round(lk*180/Math.PI);
 this.panel(520,156,240,30,.78);
 this.text("FREE LOOK "+(deg>0?"+":"")+deg+" deg",640,177,14,"#ffe29a","center");
 },
 draw:function(){
 var s=F.snapshot(),m=E.missions?E.missions.snapshot():{};
 var w=E.weather?E.weather.snapshot():{};
 var l=E.landing?E.landing.landingStatus():null;
 this.compass(s.heading);this.lookTag();
 if(E.camera&&E.camera.mode==="cockpit"){
 this.warnings(s,w);this.map(m);
 this.panel(24,72,430,92);
 this.fit("SORTIE "+(m.sortie||1)+" / 5 - "+(m.title||"EMBERWATCH"),40,96,13,398,"#a8c4d8");
 this.fit(m.objective||"Climb through the amber gate",40,124,16,398,"#e0f4e6");
 this.text("SCORE "+(m.score||0)+" TIME "+Math.max(0,Math.round((m.limit||100)-(m.clock||0)))+" s",40,150,13);
 this.fun(m);return;
 }
 // round10 intellect spec: bare text HUD, glass only map+mission pill
 var LBL="rgba(255,240,220,.55)",NUM="#f5e9d8",SEC="rgba(255,240,220,.8)";
 this.text("ALTITUDE",28,64,10,LBL);
 this.text(Math.round(s.alt),26,112,46,NUM);
 this.text("m  AGL "+Math.round(s.agl),150,112,12,SEC);
 this.text("SPEED",28,152,10,LBL);
 this.text(Math.round(s.speed),26,200,46,NUM);
 this.text("km/h",132,200,12,SEC);
 // round23 movement readout: throttle, climb/descent, roll attitude
 this.text("THR "+Math.round(F.throttle*100)+"%"+(F.braking?"  BRAKE":""),28,220,11,F.braking?"#ff8a5e":"#ffe29a");
 this.bar(120,212,78,5,F.throttle,F.braking?"rgba(255,138,94,.9)":"rgba(255,209,102,.85)");
 var vsR=Math.round(s.vs||0);
 this.text((vsR>0?"CLIMB +":vsR<0?"DESCENT ":"LEVEL ")+vsR+" m/s",28,238,11,vsR>0?"#7dffa8":vsR<0?"#8fd8ff":SEC);
 var rollDeg=Math.round(((F.p.roll*180/Math.PI)%360+360)%360);
 var att=F.barrel?"BARREL ROLL":F.inverted?"INVERTED · W HOLDS ALT":Math.abs(Math.sin(F.p.roll))>.25?"BANK "+rollDeg+" deg":"WINGS LEVEL";
 this.text(att,210,238,11,F.inverted||F.barrel?"#ffd166":SEC);
 var wp=E.weapons||{ammo:0,maxAmmo:600,felled:0,shattered:0};
 this.text("WATER "+Math.round(F.water)+" L",28,252,11,"#ffe29a");
 this.bar(28,260,170,5,F.water/1800,"rgba(125,240,226,.85)");
 this.text("FUEL "+Math.round(s.fuel)+"%   GUN "+wp.ammo,28,288,10,LBL);
 if(wp.modes){var wm=wp.modes[wp.mode||0];
  this.text(wm.id+" · "+wm.name+(wp.burstT>0?" · BURST "+Math.ceil(wp.burstT)+"s":""),28,322,11,wm.col);
  this.bar(28,330,170,5,(wp.charge||0)/100,wp.charge>=100?"#ffd166":"rgba(187,245,255,.8)");
  if(wp.charge>=100)this.text("B · EMBER BURST READY",28,350,11,"#ffd166");}
 this.bar(28,296,170,4,s.fuel/100,"rgba(255,217,160,.7)");
 this.warnings(s,w);this.glide(l);this.map(m);this.fun(m);
 if(m.type==="drop"){
 var ready=(m.distance||9999)<240&&F.water>0;
 this.text(ready?"DROP NOW - SPACE":"FIRELINE "+this.distance(m.distance),
 640,190,ready?20:13,ready?"#7dffa8":"rgba(255,226,154,.9)","center");
 }
 // mission pill: one glass cue bottom-center
 this.panel(400,648,480,44);
 this.fit((m.objective||"Climb through the amber gate")+"  ·  "+Math.max(0,Math.round((m.limit||100)-(m.clock||0)))+"s",
 640,676,14,452,"#ffd9a0","center");
 this.text("SORTIE "+(m.sortie||1)+"/5  SCORE "+(m.score||0),28,624,10,LBL);
 var speed=w.windSpeed===undefined?w.crosswind:w.windSpeed;
 var gust=Math.round(Number(w.gust)||0);
 this.text("WIND "+Math.round(Math.abs(Number(speed)||0))+" km/h"+(gust>0?"  GUST "+gust:"")+"  "+String(w.decision||"CONTINUE").toUpperCase(),
 1248,500,10,(w.stress||0)>1?"#ffb26d":LBL,"right");
 },
 fun:function(m){
 // combo meter under compass
 if(m.combo>=2){
  var pulse=1+Math.max(0,m.comboT-3.7)*.6;
  this.text("CHAIN x"+m.mult+"  ·  "+m.combo+" HITS",640,162,Math.round(19*pulse),
   m.mult>=4?"#ffd166":"#7dffa8","center");
  this.bar(560,170,160,4,Math.max(0,m.comboT)/4,"rgba(125,255,168,.85)");
 }
 // floating score popups
 var pops=m.popups||[];
 for(var i=0;i<pops.length;i++){var q=pops[i];
  C.save();C.globalAlpha=Math.max(0,1-q.t/1.6);
  this.text(q.txt,640,292-i*30-q.t*26,17,q.col,"center");C.restore();}
 // fire intensity bars (only once flying the drop/rescue sorties)
 if((m.clock||0)>1&&(m.sortie===3||m.sortie===4)&&m.firelines){
  this.text("FIRELINES",1252,116,10,"rgba(255,240,220,.55)","right");
  for(var j=0;j<m.firelines.length;j++){var f=m.firelines[j];
   var inten=1-(f.suppressed||0),y=124+j*16;
   var hot=m.flare&&m.flare.idx===j;
   this.text((hot?"! ":"")+f.name.replace("Fireline ","").toUpperCase(),
    1112,y+9,10,hot?"#ff8a5e":"rgba(255,240,220,.7)","right");
   this.bar(1120,y,132,8,inten,inten>.75?"#ff5a2c":inten>.45?"#ffb347":"#7dffa8");}
 }
 // contextual next-action cue above the mission pill
 var cue=null;
 if(m.flareWarn)cue="WIND SHIFT · "+m.firelines[m.flareWarn.idx].name.toUpperCase()+" SURGES IN "+Math.ceil(m.flareWarn.t)+"s";
 else if(m.flare)cue="FLARE-UP · CONTAIN "+m.firelines[m.flare.idx].name.toUpperCase()+
  " IN "+Math.ceil(m.flare.t)+"s · +400";
 else if(m.type==="drop"&&F.water===0)cue="REFILL · SKIM ASH BASIN SLOW + LOW";
 else if(m.type==="drop")cue="LOW DROP = x2 PTS · CHAIN HITS FOR x4";
 else if(m.combo>=6)cue="KEEP THE CHAIN ALIVE";
 if(cue)this.text(cue,640,634,12,(m.flare||m.flareWarn)?"#ff8a5e":"rgba(255,226,154,.85)","center");
 },
 career:function(){
 var bg=C.createLinearGradient(0,0,0,720);bg.addColorStop(0,"#1d2a52");bg.addColorStop(.6,"#3d3358");bg.addColorStop(1,"#6e3f4a");C.fillStyle=bg;C.fillRect(0,0,1280,720);
 this.text("EMBERWATCH",640,74,28,"#f4b775","center");
 this.fit("AERIAL FIREFIGHTING",640,122,30,1160,"#fff0cb","center");
 this.text("CINDER BASE WATER-BOMBER SERVICE RECORD",640,161,17,"#b9e4da","center");
 var ms=E.missions||{},rows=ms.history||[],stages=ms.stages||[];
 var snap=ms.snapshot?ms.snapshot():{};
 // The career shot starts at sortie 3 and allows later progress.
 var active=Math.min(6,Math.max(1,Number(snap.sortie)||1));
 for(var i=0;i<5;i++){
 var y=191+i*66,q=rows[i]||{},stage=stages[i]||{};
 var done=i+1<active,status=done?"COMPLETE":i+1===active?"ACTIVE":"PENDING";
 var objective=(stage.brief||stage.description||"Await sortie briefing")+
 (i+1===active?"  ·  "+Math.round((snap.progress||0)*100)+"%":"");
 this.panel(110,y,1060,58);
 this.text(String(i+1).padStart(2,"0"),130,y+28,22,"#f0b86d");
 this.fit(q.title||stage.title||"SORTIE "+(i+1),185,y+25,19,730,"#eef2d9");
 this.text(status,1148,y+27,20,done?"#8fe2b0":status==="ACTIVE"?"#ffe29a":"#81949a","right");
 this.fit(objective,185,y+51,15,945,"#b9e4da");
 }
 this.text("REFIT OPTIONS",640,542,16,"#a8c4d8","center");
 this.panel(150,556,470,62);
 this.text("CREEK TANK",170,582,21,"#f4d390");
 this.text("1,800 L TANK - STANDARD CLIMB",170,606,15,"#d5eee4");
 this.panel(660,556,470,62);
 this.text("STORM KIT",680,582,21,"#f4d390");
 this.text("RADAR + PLATING - 1,400 L TANK",680,606,15,"#d5eee4");
 },
 debrief:function(data){
 data=data||(E.landing?E.landing.debrief():{})||{};
 var bg2=C.createLinearGradient(0,0,0,720);bg2.addColorStop(0,"#1d2a52");bg2.addColorStop(.6,"#3d3358");bg2.addColorStop(1,"#6e3f4a");C.fillStyle=bg2;C.fillRect(0,0,1280,720);
 var crash=data.grade==="CRASH",s=data.stats||{};
 this.fit(data.title||"SORTIE DEBRIEF",640,70,25,1120,"#bce3d8","center");
 this.text("GRADE "+(data.grade||"PENDING"),640,160,50,crash?"#ff6c54":"#f8d78d","center");
 this.text((data.score!==undefined?data.score+" PTS - ":"")+"S 92+ / A 78+ / B 58+ - SINK OVER 4 m/s AND SPEED OVER 48 km/h COST POINTS",640,190,15,"#b9e4da","center");
 var dropped=Math.max(0,1800-(s.water||0));
 this.text("WATER ON LINE "+dropped+" L - FUEL LEFT "+Math.round(s.fuel||0)+"% - HULL "+Math.round(s.hull||0)+"%",640,214,16,"#ffe29a","center");
 // aftermath: fire suppressed verdict + bar (intellect-4 round8)
 var ms=E.missions?E.missions.snapshot():{};
 var need=ms.dropNeed||1800,sup=U.clamp((ms.dropLit||dropped)/need,0,1);
 var wp2=E.weapons||{};
 this.text(sup>=.99?"FIRELINE HELD":sup>=.5?"FIRELINE CONTAINED":"FIRE STILL BURNING",
 180,238,17,sup>=.5?"#7dffa8":"#ff8a5e");
 this.text("FIRE SUPPRESSED "+Math.round(sup*100)+"%"+((wp2.felled||wp2.shattered)?
 " - FIREBREAK "+(wp2.felled||0)+" TREES / "+(wp2.shattered||0)+" ROCKS":""),
 1100,238,15,"#a8e6b0","right");
 C.save();C.fillStyle="rgba(40,20,10,.85)";C.fillRect(155,248,970,10);
 var fg=C.createLinearGradient(155,0,1125,0);
 fg.addColorStop(0,"#ff7a3c");fg.addColorStop(1,"#7dffa8");
 C.fillStyle=fg;C.fillRect(155,248,970*sup,10);
 C.strokeStyle="rgba(255,170,110,.55)";C.strokeRect(155,248,970,10);C.restore();
 var self=this;
 function result(x,label,value,unit){
 self.panel(x,272,310,150);
 self.text(label,x+155,304,17,"#a8c4d8","center");
 var valid=value!==undefined&&value!==null&&isFinite(Number(value));
 self.fit(valid?Math.round(Number(value)*10)/10:"--",x+155,366,54,274,"#ffe2a0","center");
 self.text(unit,x+155,402,23,"#d6e9dd","center");
 }
 result(155,"TOUCHDOWN SPEED",s.speed,"km/h");
 result(485,"DESCENT RATE",s.sink,"m/s");
 result(815,"RUNWAY OFFSET",s.runwayOffset,"m");
 this.panel(155,442,970,150);
 this.text("CONSEQUENCE",180,476,16,"#a8c4d8");
 var consequence=String(data.consequence||data.recommendation||data.summary||
 (crash?"Airframe lost. Restart this sortie.":"Sortie recorded. Continue the service record."));
 var words=consequence.split(/\s+/),line=String(),y=514;
 C.font="bold 21px Arial";
 for(var i=0;i<words.length;i++){
 var next=line?line+" "+words[i]:words[i];
 if(C.measureText(next).width>915&&line){
 this.text(line,180,y,21,"#e0f4e6");y+=29;line=words[i];
 if(y>621)break;
 }else line=next;
 }
 if(y<=621)this.fit(line,180,y,21,915,"#e0f4e6");
 }
};
E.drawHud=function(){
 E.hud.draw();
};
}
)();
