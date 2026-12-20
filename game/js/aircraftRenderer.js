(function(){
"use strict";
var E=window.E,F=E.flight,C=E.ctx;
E.aircraftRenderer={
 frame:0,smoke:[],spray:[],streaks:[],
 path:function(points,color,stroke,width){
 if(points.length<4)return;
 C.beginPath();C.moveTo(points[0],points[1]);
 for(var i=2;i<points.length;i+=2)C.lineTo(points[i],points[i+1]);
 C.closePath();
 if(color){C.fillStyle=color;C.fill()}
 if(stroke){C.strokeStyle=stroke;C.lineWidth=width||1;C.stroke()}
 },
 line:function(x1,y1,x2,y2,color,width){
 C.beginPath();C.moveTo(x1,y1);C.lineTo(x2,y2);
 C.strokeStyle=color;C.lineWidth=width||1;C.stroke();
 },
 ellipse:function(x,y,rx,ry,fill,stroke,width){
 C.beginPath();C.ellipse(x,y,rx,ry,0,0,Math.PI*2);
 if(fill){C.fillStyle=fill;C.fill()}
 if(stroke){C.strokeStyle=stroke;C.lineWidth=width||1;C.stroke()}
 },
 pose:function(){
 var p=F.p||{},r=p.roll||0,t=Math.max(-1,Math.min(1,p.pitch||0));
 var lk=E.camera?E.camera.look:0,cs=Math.cos(lk);
 var sx=.68*(.34+.66*Math.abs(cs))*(cs<0?-1:1);
 C.translate(640+Math.sin(lk)*64,452+t*30+Math.sin(this.frame*1.7)*3);C.rotate(-r*.85); // round23: scene rolls with plane, sprite keeps slight relative tilt
 C.transform(1,t*.13,0,1+t*.22,0,0);C.scale(sx,.68);
 },
 update:function(dt){
 dt=Math.max(0,Math.min(dt,.1));this.frame+=dt;
 if(F.hull<76&&Math.random()<dt*22&&this.smoke.length<100){
 this.smoke.push({x:-112+(Math.random()-.5)*12,y:24,v:1+Math.random()*2,a:1});
 }
 if(F.dropFlash>0&&this.spray.length<140){
 for(var j=0;j<2;j++){
 this.spray.push({x:(j?19:-19)+(Math.random()-.5)*14,y:40,v:3+Math.random()*4,a:1});
 }
 }
 if(F.speed>100&&Math.random()<dt*25&&this.streaks.length<40){
 this.streaks.push({x:(Math.random()-.5)*1150,y:Math.random()*400,v:2+Math.random()*3,a:1});
 }
 this.decay(this.smoke,dt,.43);this.decay(this.spray,dt,1.15);this.decay(this.streaks,dt,1.4);
 },
 decay:function(a,dt,r){
 for(var i=a.length-1;i>=0;i--){
 a[i].y+=a[i].v*dt*28;a[i].a-=dt*r;
 if(a[i].a<=0)a.splice(i,1);
 }
 },
 drawTrail:function(){
 var i,q,s,x,y;
 C.save();
 for(i=0;i<this.streaks.length;i++){
 q=this.streaks[i];C.globalAlpha=q.a*.1;
 this.line(640+q.x,120+q.y,640+q.x-4*q.v,150+q.y+20*q.v,"#d8efeb",1);
 }
 this.pose();
 for(i=0;i<2;i++){
 x=i?112:-112;
 for(var j=0;j<5;j++){
 C.globalAlpha=.07;
 this.ellipse(x+Math.sin(this.frame*9+j)*3,29+j*9,8+j*2,8+j*3,"#d5c4a2");
 }
 }
 for(i=0;i<this.smoke.length;i++){
 q=this.smoke[i];s=1-q.a;x=q.x+Math.sin(i*2+s*5)*s*17;y=q.y;
 C.globalAlpha=q.a*.62;
 this.ellipse(x,y,6+s*24,9+s*20,"#252c30");
 C.globalAlpha=q.a*.3;
 this.ellipse(x-4,y-3,4+s*15,5+s*16,"#6f716d");
 }
 for(i=0;i<this.spray.length;i++){
 q=this.spray[i];s=1-q.a;
 C.globalAlpha=q.a*.55;
 this.ellipse(q.x*(1+s*2),q.y,2+s*6,5+s*9,"#c2f3f2");
 }
 C.restore();
 },
 propeller:function(x,y,spin){
 C.save();C.translate(x,y);
 C.globalAlpha=.13;this.ellipse(0,0,13,29,"#d9f5ed");
 C.globalAlpha=.38;this.ellipse(0,0,12,28,null,"#c3e9df",.8);
 for(var i=0;i<3;i++){
 var ang=spin+i*Math.PI/3,dx=Math.cos(ang)*11,dy=Math.sin(ang)*27;
 C.globalAlpha=.32;this.line(-dx,-dy,dx,dy,"#edf8e7",2.5);
 }
 C.globalAlpha=1;
 this.ellipse(0,0,5,5,"#283c40","#f3d18c",1);
 this.ellipse(-1,-1,2,2,"#ffffff");C.restore();
},
nav:function(x,y,col){
 C.save();C.shadowBlur=14;C.shadowColor=col;
 this.ellipse(x,y,2.6,2,col);
 C.shadowBlur=0;this.ellipse(x-.5,y-.5,.8,.7,"#ffffff");C.restore();
 },
 panelLines:function(){
 var i,s,x;
 for(s=-1;s<=1;s+=2){
 this.line(s*55,-18,s*179,-14,"#647c79",.7);
 this.line(s*53,7,s*175,13,"#455f5e",.8);
 this.line(s*78,-25,s*76,13,"#657b77",.7);
 this.line(s*144,-23,s*142,15,"#657b77",.7);
 this.line(s*166,-19,s*163,14,"#657b77",.7);
 for(i=0;i<20;i++){
 x=54+i*6.4;
 this.ellipse(s*x,8+(x-54)*.034,.55,.55,"#344e51");
 }
 for(i=0;i<9;i++){
 this.ellipse(s*28,-19+i*7,.55,.55,"#677d77");
 }
 this.line(s*22,12,s*20,49,"#6c807a",.8);
 }
 this.line(-27,-3,27,-3,"#627b75",.8);
 this.line(-25,13,25,13,"#627b75",.8);
 this.line(-18,51,18,51,"#627b75",.8);
 this.line(0,35,0,68,"#6c807a",.8);
 },
 drawAircraft:function(){
 var damage=F.hull<76,i,s,x;
 C.save();this.pose();C.lineJoin="round";C.lineCap="round";
 var fuseG=C.createLinearGradient(0,-58,0,76);
 fuseG.addColorStop(0,"#f7ead0");fuseG.addColorStop(.45,"#e6d2ac");fuseG.addColorStop(1,"#a98a68");
 var wingG=C.createLinearGradient(0,-34,0,24);
 wingG.addColorStop(0,"#fdf0d2");wingG.addColorStop(.55,"#ecd9b4");wingG.addColorStop(1,"#b98f66");
 var tailG=C.createLinearGradient(0,40,0,66);
 tailG.addColorStop(0,"#f7e8c8");tailG.addColorStop(1,"#c49a6e");
 if(F.gear){
 for(s=-1;s<=1;s+=2){
 this.line(s*52,12,s*61,49,"#24383e",4);
 this.line(s*52,16,s*61,39,"#bfcaca",1.5);
 this.ellipse(s*62,51,6,9,"#14262d","#596c70",1);
 this.ellipse(s*62,51,2,4,"#8799a");
 }
 this.line(0,55,0,77,"#263e43",3);
 this.ellipse(0,78,4,6,"#172a30","#7d9392",1);
 }
 this.path([-21,43,-63,48,-70,59,-15,57,0,65,15,57,70,59,63,48,21,43],tailG,"#5a3a22",1.5);
 this.path([-64,51,-18,49,-15,55,-68,57],"#a85a3c");
 this.path([64,51,18,49,15,55,68,57],"#a85a3c");
 this.line(-60,55,-23,53,"#e3b54e",1.5);
 this.line(60,55,23,53,"#e3b54e",1.5);
 this.path([-34,-21,-147,-31,-190,-21,-188,-7,-58,22,0,18,58,22,188,-7,190,-21,147,-31,34,-21],wingG,"#5a3a22",1.8);
 this.path([-185,-19,-148,-27,-41,-16,-52,-5,-185,-9],"#8f4f34");
 this.path([185,-19,148,-27,41,-16,52,-5,185,-9],"#8f4f34");
 this.line(-182,-7,-52,17,"#e5b64f",3);
 this.line(182,-7,52,17,"#e5b64f",3);
 for(s=-1;s<=1;s+=2){
 x=s*112;
 this.path([x-13,-28,x-10,-40,x+10,-40,x+14,-28,x+12,22,x+6,33,x-6,33,x-12,22],wingG,"#5a3a22",1.5);
 this.path([x-8,-27,x+8,-27,x+8,16,x-8,16],"#a85a3c");
 this.line(x-7,-23,x-7,19,"#e4eda",1);
 for(i=0;i<5;i++)this.line(x-8,-17+i*4,x+8,-17+i*4,"#203e43",1.6);
 this.ellipse(x+9,24,3,5,"#23363a","#7f918a",1);
 }
 this.path([-14,-56,-26,-42,-34,-14,-29,27,-19,55,0,74,19,55,29,27,34,-14,26,-42,14,-56],fuseG,"#5a3a22",1.8);
 this.path([-28,-12,-20,2,-17,48,0,65,17,48,20,2,28,-12,25,30,15,57,0,70,-15,57,-25,30],"#8f4f34");
 this.line(-24,5,-21,34,"#edbc54",2);
 this.line(24,5,21,34,"#edbc54",2);
 this.path([-23,-32,-13,-46,13,-46,23,-32,18,-11,-18,-11],"#173b4d","#83babd",1.2);
 this.path([-19,-32,-11,-42,-3,-42,-3,-15,-15,-15],"#5fa8c4");
 this.path([2,-42,11,-42,19,-32,15,-15,2,-15],"#2e6b8f");
 C.globalAlpha=.65;
 this.path([-17,-32,-11,-40,13,-38,17,-32,11,-30,-12,-27],"#d8f6e7");
 C.globalAlpha=.35;this.line(-14,-22,12,-28,"#ffffff",2);C.globalAlpha=1;
 this.line(0,-44,0,-12,"#b9d6ce",1.3);
 this.line(-20,-30,20,-30,"#91b4b3",1);
 this.panelLines();
 C.save();C.globalAlpha=.8;C.shadowBlur=9;C.shadowColor="#ffb877";
 this.line(-188,-14,-40,-24,"#ffd9a8",2.4);
 this.line(188,-14,40,-24,"#ffd9a8",2.4);
 this.line(-24,-44,0,-56,"#ffe9bb",2);this.line(24,-44,0,-56,"#ffe9bb",2);
 C.restore();
 // registration band
 C.fillStyle="#8f4f34";C.fillRect(-30,26,60,7);
 C.fillStyle="#fff3d6";C.font="bold 6px sans-serif";C.textAlign="center";
 C.fillText("EMBERWATCH",0,32);
 for(s=-1;s<=1;s+=2){
 x=s*15;
 this.path([x-8,20,x+8,20,x+7,42,x-7,42],"#213f48","#9ac7bd",.8);
 this.line(x,22,x,40,"#0e2b36",1);
 this.line(x-5,25,x-2,25,"#e2b44f",1.5);
 this.line(x+2,37,x+5,37,"#e2b44f",1.5);
 }
 this.path([-4,40,-2,16,0,8,3,18,4,58,0,62,-4,56],"#8f3410","#17373d",1);
 this.path([0,12,3,20,5,63,0,58],"#eab94f");
 C.fillStyle="#f4ead0";C.font="bold 8px sans-serif";C.textAlign="center";
 C.fillText("EW",0,-1);
 C.font="bold 9px sans-serif";C.fillStyle="#203e45";
 C.fillText("27",-151,1);C.fillText("27",151,1);
 this.nav(-187,-16,"#ff5149");this.nav(187,-16,"#64f3a6");
 this.nav(0,68,"#e1ffff");
 if(Math.sin(this.frame*7)> .88)this.nav(0,-5,"#ff6b40");
 this.propeller(-112,-40,this.frame*39);
 this.propeller(112,-40,-this.frame*39);
 if(damage){
 C.globalAlpha=.55;this.ellipse(-111,7,11,14,"#333b35");C.globalAlpha=1;
 this.path([-123,-3,-116,4,-120,11,-109,16,-113,24],null,"#172b30",1.5);
 this.line(-29,3,-15,9,"#593c32",1.3);
 this.line(-15,9,-8,5,"#593c32",1.3);
 }
 C.restore();
 },
 dropPlume:function(){
 if(F.dropFlash<=0)return;
 C.save();this.pose();
 var a=Math.min(1,F.dropFlash/.25),i,w;
 C.globalAlpha=a*.16;C.shadowBlur=16;C.shadowColor="#7fd8e8";
 this.path([-16,36,16,36,58,196,30,224,-30,224,-58,196],"#63c9df");
 C.globalAlpha=a*.22;
 this.path([-10,37,10,37,34,172,16,198,-16,198,-34,172],"#b4f2ee");
 C.globalAlpha=a*.3;
 this.path([-5,38,5,38,15,140,0,158,-15,140],"#effff6");
 for(i=0;i<22;i++){
 w=(this.frame*70+i*11)%150;
 C.globalAlpha=a*(1-w/180)*.6;
 this.ellipse(Math.sin(i*3+this.frame*5)*(4+w*.16),46+w,2+w*.03,4+w*.03,"#d1f9ef");
 }
 C.globalAlpha=a*.28;this.ellipse(0,214,72,13,"#a8e5df");
 C.restore();
},
draw:function(ctx){
 if(ctx)C=ctx;
 C.save();C.globalAlpha=1;
 this.update(1/60);this.drawTrail();this.dropPlume();this.drawAircraft();
 C.restore();
 },
 reset:function(){
 this.smoke=[];this.spray=[];this.streaks=[];this.frame=0;
 }
};
E.drawAircraft=function(){E.aircraftRenderer.draw(E.ctx)};
})();
