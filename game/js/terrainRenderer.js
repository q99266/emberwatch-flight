(function(){
"use strict";
var E=window.E,W=E.WORLD,F=E.flight,C=E.ctx,T=Math.PI*2;
E.terrainRenderer={
frame:0,W:1280,H:720,focal:430,
project:function(x,y,z){
 var p=F.p,view=p.hdg+(E.camera?E.camera.look:0),c=Math.cos(view),s=Math.sin(view),dx=x-p.x,dz=z-p.z;
 var rx=dx*c-dz*s,rz=dx*s+dz*c,k=this.focal/Math.max(45,rz+260);
 return {x:this.W*.5+rx*k,y:this.H*.54-(y-p.y+88)*k,z:rz,s:k,ok:rz>25};
},
at:function(x,y,z){
 var p=F.p,c=Math.cos(p.hdg),s=Math.sin(p.hdg);
 return this.project(p.x+x*c+z*s,y,p.z-x*s+z*c);
},
poly:function(a,col){
 if(a.length<3)return;
 C.beginPath();C.moveTo(a[0].x,a[0].y);
 for(var i=1;i<a.length;i++)C.lineTo(a[i].x,a[i].y);
 C.closePath();C.fillStyle=col;C.fill();
},
line:function(a,col,w){
 if(a.length<2)return;
 C.beginPath();C.moveTo(a[0].x,a[0].y);
 for(var i=1;i<a.length;i++)C.lineTo(a[i].x,a[i].y);
 C.strokeStyle=col;C.lineWidth=w;C.stroke();
},
hash:function(a,b){
 var n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n);
},
noise:function(x,z){
 var xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi;
 var u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);
 var a=this.hash(xi,zi),b=this.hash(xi+1,zi),c=this.hash(xi,zi+1),d=this.hash(xi+1,zi+1);
 return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;
},
mix:function(a,b,t){
 var pa=parseInt(a.slice(1),16),pb=parseInt(b.slice(1),16);
 var r=Math.round(((pa>>16)&255)+(((pb>>16)&255)-((pa>>16)&255))*t);
 var g=Math.round(((pa>>8)&255)+(((pb>>8)&255)-((pa>>8)&255))*t);
 var bl=Math.round((pa&255)+((pb&255)-(pa&255))*t);
 return "rgb("+r+","+g+","+bl+")";
},
view:function(){return F.p.hdg+(E.camera?E.camera.look:0);},
fog:function(col,z){var t=Math.max(0,Math.min(.82,(z-500)/3000));return this.mix(col,"#d99a72",t*t*.9);},
sky:function(){
 var v=this.view(),g=C.createLinearGradient(0,0,0,this.H*.62);
 g.addColorStop(0,"#141b3d");g.addColorStop(.22,"#2c2a55");g.addColorStop(.45,"#54355f");
 g.addColorStop(.68,"#8a4a63");g.addColorStop(.86,"#c96a5e");g.addColorStop(1,"#f2a65e");
 C.fillStyle=g;C.fillRect(0,0,this.W,this.H*.62);
 // dither to kill gradient banding
 for(var di=0;di<260;di++){var dx=(di*389+((di*di)%97))%1280,dy=(di*173)%430;
  C.globalAlpha=.035;C.fillStyle=di%2?"#ffffff":"#1a1440";C.fillRect(dx,dy,2,1);}
 C.globalAlpha=1;
 for(var si=0;si<110;si++){var sx=((si*197)-Math.sin(v)*90+1280)%1280,sy=(si*89)%175;
  C.globalAlpha=Math.max(0,.75-sy/230)*(.45+.55*Math.abs(Math.sin(this.frame*.03+si*2.3)));
  C.fillStyle="#fff2dd";var r=si%9===0?1.8:1.1;C.fillRect(sx,sy,r,r);}
 C.globalAlpha=1;
 // sun: fixed world azimuth, soft limb, no hard rings
 var rel=Math.sin(v-.62),sunX=this.W*.5-rel*760,sunY=318+Math.abs(rel)*36;
 this.sunX=sunX;this.sunY=sunY;this.shadowDir=sunX<this.W*.5?1:-1;
 if(sunX>-260&&sunX<this.W+260){
  var rg=C.createRadialGradient(sunX,sunY,0,sunX,sunY,560);
  rg.addColorStop(0,"rgba(255,214,140,.85)");rg.addColorStop(.12,"rgba(255,178,96,.48)");
  rg.addColorStop(.32,"rgba(255,138,72,.24)");rg.addColorStop(.58,"rgba(240,106,72,.10)");
  rg.addColorStop(1,"rgba(240,106,72,0)");
  C.fillStyle=rg;C.fillRect(0,0,this.W,this.H*.66);
  // warm haze wedge toward horizon
  var wg=C.createLinearGradient(0,sunY-40,0,455);
  wg.addColorStop(0,"rgba(255,190,110,.20)");wg.addColorStop(1,"rgba(255,170,100,0)");
  C.fillStyle=wg;C.beginPath();C.moveTo(sunX-46,sunY);C.lineTo(sunX+46,sunY);
  C.lineTo(sunX+330,458);C.lineTo(sunX-330,458);C.closePath();C.fill();
  var disc=C.createRadialGradient(sunX,sunY-4,2,sunX,sunY,27);
  disc.addColorStop(0,"#fff8dc");disc.addColorStop(.72,"#ffe3a1");disc.addColorStop(1,"rgba(255,190,105,.92)");
  C.fillStyle=disc;C.beginPath();C.arc(sunX,sunY,26,0,T);C.fill();
 }
 // layered dusk cloud decks, parallax with heading
 this.cloudDeck(58,.16,v,1.0);this.cloudDeck(132,.34,v+1.4,.78);this.cloudDeck(214,.58,v+3.1,.55);
 // distant birds
 C.save();C.strokeStyle="rgba(28,24,48,.72)";C.lineWidth=1.6;C.lineCap="round";
 for(var bi=0;bi<7;bi++){var bx=((bi*61+this.frame*.55-Math.sin(v)*160)%1500+1500)%1500-110;
  var by=128+bi*13+Math.sin(this.frame*.08+bi)*4,fl=Math.sin(this.frame*.35+bi*1.7)*3.2;
  C.beginPath();C.moveTo(bx-7,by+fl);C.quadraticCurveTo(bx-2,by-2,bx,by);
  C.quadraticCurveTo(bx+2,by-2,bx+7,by+fl);C.stroke();}
 C.restore();
 // round22: distant fire glow + smoke on the horizon in every direction.
 // Bearing-based, so whichever way you turn there is fire country ahead:
 // orange glow at the ridge line and a smoke column leaning with the wind,
 // even when the flames themselves are beyond the ridge / render range.
 var fls=W.firelines||[];
 for(var fi=0;fi<fls.length;fi++){var ff=fls[fi];
  var fdx=ff.x-F.p.x,fdz=ff.z-F.p.z,fdist=Math.hypot(fdx,fdz);
  var rel2=Math.atan2(fdx,fdz)-v;
  while(rel2>Math.PI)rel2-=Math.PI*2;while(rel2<-Math.PI)rel2+=Math.PI*2;
  if(Math.abs(rel2)>1.25)continue;
  var fx2=this.W*.5+Math.tan(rel2)*this.focal*1.55;
  var inten=(1-(ff.suppressed||0))*Math.max(.25,1-fdist/5200);
  var gw2=150+260*inten;
  var fg2=C.createRadialGradient(fx2,452,4,fx2,452,gw2);
  fg2.addColorStop(0,"rgba(255,110,36,"+(.5*inten)+")");
  fg2.addColorStop(.5,"rgba(255,84,30,"+(.22*inten)+")");
  fg2.addColorStop(1,"rgba(255,80,30,0)");
  C.fillStyle=fg2;C.beginPath();C.ellipse(fx2,452,gw2,gw2*.42,0,0,T);C.fill();
  // smoke column rising off the glow, drifting sideways
  for(var sm=0;sm<5;sm++){var sr=sm/5;
   var sx2=fx2+sr*46+Math.sin(this.frame*.02+fi*3+sm)*5,sy2=448-sr*(120+90*inten);
   C.save();C.globalAlpha=.20*inten*(1-sr*.7);C.fillStyle="#3d3348";
   C.beginPath();C.ellipse(sx2,sy2,16+sr*44,9+sr*20,0,0,T);C.fill();C.restore();}
  // ember flecks over the glow
  C.save();C.fillStyle="#ffb347";
  for(var em=0;em<7;em++){var ey2=452-((em*29+this.frame*1.3+fi*47)%70);
   C.globalAlpha=.3+.5*Math.abs(Math.sin(em*1.9+this.frame*.09+fi));
   C.fillRect(fx2+Math.sin(em*7.1+fi)*gw2*.4,ey2,2,2.6);}
  C.restore();C.globalAlpha=1;
 }
 // horizon glow band
 var hz=C.createLinearGradient(0,330,0,462);
 hz.addColorStop(0,"rgba(250,196,132,0)");hz.addColorStop(.72,"rgba(250,190,128,.34)");
 hz.addColorStop(1,"rgba(250,190,128,0)");
 C.fillStyle=hz;C.fillRect(0,330,this.W,132);
},
cloudDeck:function(y,par,phase,s){
 // elongated stratocumulus: dark violet tops, ember-lit undersides
 var off=-Math.sin(phase)*340*par-this.frame*.12*par;
 for(var i=-1;i<4;i++){if(this.hash(i*13,y)>.78)continue;
  var cx=off+i*430+this.hash(i*3+phase*10,y)*150,cy=y+this.hash(i,y)*22-11,w=(250+this.hash(i*7,y)*170)*s;
  for(var j=0;j<7;j++){
   var t=j/6,ex=cx+(t-.5)*w*1.55,ey=cy+Math.sin(t*Math.PI)*-13*s+this.hash(i*11+j,y)*8;
   var ew=w*(.34+.3*Math.sin(t*Math.PI)),eh=ew*.13;
   C.save();C.globalAlpha=.17;C.fillStyle="#332b57";
   C.beginPath();C.ellipse(ex,ey,ew,eh,0,0,T);C.fill();
   C.globalAlpha=.20;C.fillStyle="#6b4468";
   C.beginPath();C.ellipse(ex,ey+eh*.42,ew*.92,eh*.72,0,0,T);C.fill();
   C.globalAlpha=.26;C.fillStyle="#e89a72";
   C.beginPath();C.ellipse(ex+ew*.12,ey+eh*.78,ew*.78,eh*.34,0,0,T);C.fill();
   C.globalAlpha=.20;C.fillStyle="#ffd9a8";
   C.beginPath();C.ellipse(ex+ew*.22,ey+eh*.95,ew*.5,eh*.18,0,0,T);C.fill();
   C.restore();
  }
 }
},
cloudBank:function(x,y,s,shadow,lit){
 C.save();
 C.globalAlpha=.16;this.cloud(x,y+12*s,s*1.15,shadow);
 C.globalAlpha=.24;this.cloud(x-16*s,y+3*s,s,shadow);
 C.globalAlpha=.30;this.cloud(x+8*s,y-3*s,s*.9,lit);
 C.globalAlpha=.34;this.cloud(x-24*s,y-11*s,s*.55,"#f7c49a");
 C.restore();
},
cloud:function(x,y,s,col){
 C.fillStyle=col;C.beginPath();
 C.ellipse(x,y,78*s,25*s,0,0,T);
 C.ellipse(x-40*s,y+9*s,48*s,22*s,0,0,T);
 C.ellipse(x+27*s,y-16*s,44*s,32*s,0,0,T);C.fill();
},
distantMountains:function(){
 // four atmospheric ridge layers + mist between, valley notch centre-left
 this.ridgeLayer(368,74,.32,"#6d5570",1.7);
 this.mistBand(392,.20);
 this.ridgeLayer(398,88,.55,"#4e4a68",4.2);
 this.mistBand(424,.24);
 this.ridgeLayer(428,76,.85,"#354a5c",7.9);
 this.mistBand(450,.18);
 this.ridgeLayer(456,54,1.25,"#243e42",11.3);
},
mistBand:function(y,a){
 var g=C.createLinearGradient(0,y-16,0,y+22);
 g.addColorStop(0,"rgba(245,198,150,0)");g.addColorStop(.55,"rgba(245,198,150,"+a+")");
 g.addColorStop(1,"rgba(245,198,150,0)");C.fillStyle=g;C.fillRect(0,y-16,this.W,38);
},
ridgeLayer:function(base,amp,par,col,seed){
 var v=this.view(),pts=[],i,x,y;
 for(i=0;i<=72;i++){
  x=-80+i*(this.W+160)/72;
  var u=i/72*9+seed+v*2.2*par;
  var h=Math.pow(Math.abs(Math.sin(u)*.62+Math.sin(u*2.37+1.3)*.26+Math.sin(u*5.1)*.12),1.35);
  var notch=1-.42*Math.exp(-Math.pow((x-this.W*.38)/210,2));
  y=base-h*amp*notch;
  pts.push({x:x,y:y});
 }
 C.beginPath();C.moveTo(-90,486);C.lineTo(pts[0].x,pts[0].y);
 for(i=1;i<pts.length;i++)C.lineTo(pts[i].x,pts[i].y);
 C.lineTo(this.W+90,486);C.closePath();C.fillStyle=col;C.fill();
 // sun-side rim light on ridge crest
 C.save();C.globalAlpha=.34;C.strokeStyle="#ffcf9c";C.lineWidth=1.5;
 C.beginPath();C.moveTo(pts[0].x,pts[0].y);
 for(i=1;i<pts.length;i++)C.lineTo(pts[i].x,pts[i].y);
 C.stroke();C.restore();
 // slope shading: darker facets on shadow side of peaks
 C.save();C.globalAlpha=.16;C.fillStyle="#141c34";
 for(i=2;i<pts.length-2;i+=3){
  if(pts[i].y<pts[i-1].y&&pts[i].y<pts[i+1].y){
   C.beginPath();C.moveTo(pts[i].x,pts[i].y);C.lineTo(pts[i+2].x,pts[i+2].y);
   C.lineTo(pts[i+2].x,486);C.lineTo(pts[i].x,486);C.closePath();C.fill();
  }
 }
 C.restore();
 // treeline speckle on nearest ridge
 if(par>1){C.save();C.fillStyle="rgba(16,38,34,.55)";
  for(i=0;i<90;i++){var tx=(i*149+seed*37)%1320-20,ty=452+this.hash(i,seed)*26;
   C.beginPath();C.moveTo(tx,ty);C.lineTo(tx+3,ty-8-this.hash(i*3,seed)*7);C.lineTo(tx+6,ty);C.fill();}
  C.restore();}
},
stormWall:function(){
 var q=E.weather&&E.weather.snapshot?E.weather.snapshot():null;
 if(!q||!q.front)return;
 var x=this.W*.84-Math.sin(E.camera?E.camera.look:0)*560,i;
 if(x<-260||x>this.W+260)return;
 C.save();C.globalAlpha=Math.min(.2,.08+q.front*.06);
 for(i=0;i<5;i++)this.cloud(x-145+i*70,242+Math.sin(i)*10,.72,"#3d3a5e");
 for(i=0;i<14;i++)this.line([{x:x-150+i*24,y:292},{x:x-182+i*24,y:440} ],"rgba(190,205,225,.4)",1);
 if(q.lightning){
 C.globalAlpha=1;
 this.line([{x:x,y:275},{x:x-25,y:330},{x:x+8,y:320},{x:x-30,y:420} ],"#eaf7ff",3);
 }
 C.restore();
},
ground:function(){
 var p=F.p,j,k;
 var bg=C.createLinearGradient(0,this.H*.54,0,this.H);
 bg.addColorStop(0,"#7a6a52");bg.addColorStop(.25,"#4c5a42");bg.addColorStop(1,"#26382e");
 C.fillStyle=bg;C.fillRect(0,this.H*.54,this.W,this.H*.46);
 this.trees=[];this.rocks=[];
 var bx=Math.floor(p.x/290),bz=Math.floor(p.z/240);
 for(k=13;k>=-13;k--)for(j=-9;j<=9;j++)this.fieldPatch(bx+j,(bz+k)*240);
 this.river();this.road();
 this.trees.sort(function(u,v){return v.d-u.d;});
 for(j=0;j<this.trees.length;j++){var tr=this.trees[j];this.pine(tr.x,0,tr.z,tr.s,tr.key);}
 for(j=0;j<this.rocks.length;j++){var rk=this.rocks[j];this.rock(rk.x,rk.z,rk.s,rk.key);}
 this.ridges();this.foreground();
 // sun pooling + cool shadow opposite, directional dusk grade
 var gw=C.createRadialGradient(this.W*.72,this.H*.60,40,this.W*.72,this.H*.60,780);
 gw.addColorStop(0,"rgba(255,178,96,.24)");gw.addColorStop(1,"rgba(255,178,96,0)");
 C.fillStyle=gw;C.fillRect(0,this.H*.5,this.W,this.H*.5);
 var cg=C.createLinearGradient(0,0,this.W*.55,0);
 cg.addColorStop(0,"rgba(38,44,86,.20)");cg.addColorStop(1,"rgba(38,44,86,0)");
 C.fillStyle=cg;C.fillRect(0,this.H*.5,this.W*.55,this.H*.5);
 var fg=C.createLinearGradient(0,this.H*.52,0,this.H*.74);
 fg.addColorStop(0,"rgba(238,172,112,.34)");fg.addColorStop(1,"rgba(238,172,112,0)");
 C.fillStyle=fg;C.fillRect(0,this.H*.52,this.W,this.H*.22);
},
foreground:function(){
 // near grass tufts + wildflowers rushing past sells speed/depth
 var p=F.p,i;
 for(i=0;i<70;i++){
  var gx=p.x+(this.hash(i,Math.floor(p.z/90))-0.5)*1500;
  var gz=p.z+(this.hash(Math.floor(p.z/90),i)-0.35)*1500;
  var q=this.project(gx,0,gz);if(!q.ok||q.x<-30||q.x>this.W+30)continue;
  var h=Math.max(2,26*q.s);if(h<3)continue;
  C.save();C.strokeStyle=i%5?"rgba(46,84,54,.8)":"rgba(122,140,74,.85)";
  C.lineWidth=Math.max(1,2.2*q.s);C.lineCap="round";
  for(var b=-2;b<=2;b++){C.beginPath();C.moveTo(q.x,q.y);
   C.quadraticCurveTo(q.x+b*h*.16,q.y-h*.6,q.x+b*h*.3,q.y-h*(0.75+Math.abs(b)*.08));C.stroke();}
  if(i%7===0){C.fillStyle="#e8a2b4";C.beginPath();C.arc(q.x+3,q.y-h,Math.max(1.2,3*q.s),0,T);C.fill();}
  C.restore();
 }
},
river:function(){
 var p=F.p,a=[],b=[],c=[],e=[],d=[],f=[],i,z,x;
 for(i=0;i<=36;i++){
  z=p.z-2400+i*150;x=-640+Math.sin(z*.0016)*170+Math.sin(z*.00043)*90;
  var pa=this.project(x-58,3,z),pb=this.project(x+58,3,z);
  if(!pa.ok||!pb.ok)continue;
  a.push(pa);b.unshift(pb);
  c.push(this.project(x-46,4,z));e.unshift(this.project(x+46,4,z));
  d.push(this.project(x-16,5,z));f.unshift(this.project(x+20,5,z));
 }
 if(a.length<2)return;
 this.poly(a.concat(b),"#5f5138");           // muddy bank
 this.poly(c.concat(e),"#22485e");           // deep water
 this.poly(d.concat(f),"rgba(112,166,190,.55)"); // sky reflection core
 this.line(e,"rgba(255,205,140,.6)",2);      // sunlit far bank
 this.line(c,"rgba(20,40,44,.65)",2);
 // animated sun glints drifting downstream
 for(i=0;i<16;i++){
  z=p.z-1200+((i*317+this.frame*3)%3800);
  x=-640+Math.sin(z*.0016)*170+Math.sin(z*.00043)*90;
  var wob=Math.sin(i*4.1+this.frame*.1)*18;
  this.line([this.project(x-38+wob,6,z),this.project(x+34+wob,6,z)],"rgba(255,214,150,.6)",1.6);
 }
 // bankside tree dots
 C.save();C.fillStyle="rgba(24,54,40,.8)";
 for(i=0;i<26;i++){z=p.z+((i*211)%2800);x=-640+Math.sin(z*.0016)*170+Math.sin(z*.00043)*90+(i%2?62:-62);
  var q=this.project(x,0,z);if(!q.ok)continue;var r=Math.max(1.5,15*q.s);
  C.beginPath();C.ellipse(q.x,q.y-r*.5,r,r*.8,0,0,T);C.fill();}
 C.restore();
},
road:function(){
 var p=F.p,a=[],b=[],c=[],e=[],i,z,x;
 for(i=0;i<=36;i++){
  z=p.z-2400+i*150;x=170+Math.sin(z*.0019)*140+Math.sin(z*.00061)*70;
  var pa2=this.project(x-17,5,z),pb2=this.project(x+17,5,z);
  if(!pa2.ok||!pb2.ok)continue;
  a.push(pa2);b.unshift(pb2);
  c.push(this.project(x-12,6,z));e.unshift(this.project(x+12,6,z));
 }
 if(a.length<2)return;
 this.poly(a.concat(b),"#54463a");
 this.poly(c.concat(e),"#6d5b49");
 this.line(a,"rgba(233,215,165,.55)",2);this.line(b,"rgba(233,215,165,.55)",2);
 for(i=0;i<16;i++){
  z=p.z-1200+i*165;x=170+Math.sin(z*.0019)*140+Math.sin(z*.00061)*70;
  var q1=this.project(x,7,z),q2=this.project(x+Math.sin((z+55)*.0019)*8,7,z+55);
  if(q1.ok&&q2.ok)this.line([q1,q2],"rgba(255,244,209,.75)",Math.max(1,5*q1.s));
 }
},
rock:function(x,z,s,key){
 var b=this.project(x,0,z);
 if(!b.ok)return;
 var dead=E.weapons&&E.weapons.destroyed[key];
 var w=34*s*b.s,h=30*s*b.s;
 C.save();C.globalAlpha=.3;C.fillStyle="#1c2a1e";
 C.beginPath();C.ellipse(b.x+(this.shadowDir||-1)*w*.45,b.y+3,w*1.1,Math.max(2,h*.16),0,0,T);C.fill();C.restore();
 if(dead){
 this.poly([{x:b.x-w,y:b.y},{x:b.x-w*.3,y:b.y-h*.28},{x:b.x+w*.2,y:b.y-h*.12},{x:b.x+w,y:b.y}],"#6e5a4e");
 this.poly([{x:b.x-w*.5,y:b.y},{x:b.x,y:b.y-h*.2},{x:b.x+w*.55,y:b.y}],"#8a7260");
 return;
 }
 this.poly([{x:b.x-w,y:b.y},{x:b.x-w*.55,y:b.y-h*.72},{x:b.x-w*.08,y:b.y-h},{x:b.x+w*.62,y:b.y-h*.66},{x:b.x+w,y:b.y}],"#7d675a");
 this.poly([{x:b.x-w*.08,y:b.y-h},{x:b.x+w*.62,y:b.y-h*.66},{x:b.x+w,y:b.y},{x:b.x+w*.25,y:b.y}],"#9a7f6a");
 this.poly([{x:b.x-w*.55,y:b.y-h*.72},{x:b.x-w*.08,y:b.y-h},{x:b.x+w*.1,y:b.y-h*.4},{x:b.x-w*.3,y:b.y-h*.3}],"#b08d70");
 C.save();C.globalAlpha=.65;
 this.line([{x:b.x-w*.08,y:b.y-h},{x:b.x+w*.62,y:b.y-h*.66}],"#ffd9a8",Math.max(1,2*b.s));C.restore();
},
fieldPatch:function(j,z){
 if(z===undefined)z=400+Math.abs(j)*130;
 var x=j*290,q=this.project(x+145,0,z+120);
 if(q.z<-200||q.z>3400||q.x<-520||q.x>this.W+520)return;
 var n=this.noise(j*.55,z/240*.55),m=this.noise(j*.23+9,z/240*.23+4);
 var cols=["#2c4638","#35523c","#40603f","#4f6d44","#66744c","#7d7a52","#5a6346"];
 var ci=Math.min(6,Math.floor(n*7));
 var a=[this.project(x,1,z),this.project(x+290,1,z),this.project(x+290,1,z+240),this.project(x,1,z+240)];
 // two-tone split so fields read as lit/shadowed ground, fogged with distance
 this.poly(a,this.fog(cols[ci],q.z));
 C.save();C.globalAlpha=.22;
 this.poly(a,this.fog(cols[Math.min(6,Math.floor(m*7))],q.z));C.restore();
 // soft tonal blotches break flat colour
 for(var bi=0;bi<4;bi++){var bx2=x+this.hash(j*13+bi,z)*290,bz2=z+this.hash(j,z+bi*7)*240,bp=this.project(bx2,2,bz2);
  if(bp.ok){C.save();C.globalAlpha=.08;C.fillStyle=bi%2?"#ffdf9e":"#16281e";
  C.beginPath();C.ellipse(bp.x,bp.y,Math.min(90,Math.max(4,64*bp.s)),Math.min(22,Math.max(2,15*bp.s)),0,0,T);C.fill();C.restore();}}
 // crop rows on near/mid fields
 if(q.z<1300&&ci>=2){
  C.save();C.globalAlpha=Math.max(.04,.20-q.z/7000);
  var horiz=this.hash(j,z)>.5;
  for(var r=1;r<11;r++){
   var t=r/11;
   if(horiz)this.line([this.project(x,2,z+240*t),this.project(x+290,2,z+240*t)],"#1d3325",Math.max(1,2.4*q.s));
   else this.line([this.project(x+290*t,2,z),this.project(x+290*t,2,z+240)],"#1d3325",Math.max(1,2.4*q.s));
  }
  C.restore();
 }
 // hedgerow edge
 C.save();C.globalAlpha=.5;
 this.line([this.project(x,3,z+238),this.project(x+290,3,z+238)],this.fog("#1c3628",q.z),Math.max(1,3.4*q.s));
 C.restore();
 // speckle texture, denser near
 var cnt=q.z<900?12:7;
 for(var i=0;i<cnt;i++){var px=x+this.hash(j*7+i,z)*270,pz=z+this.hash(j,z*3+i)*220,pp=this.project(px,3,pz);
  if(pp.ok){C.fillStyle=i%2?"rgba(255,220,160,.20)":"rgba(18,38,26,.32)";
  C.beginPath();C.ellipse(pp.x,pp.y,Math.max(1,8*pp.s),Math.max(.6,2.6*pp.s),0,0,T);C.fill();}}
 if(this.trees&&n<.66){
  for(var i=0;i<5;i++){
   var hx=this.hash(j*3+i,z/240),hz=this.hash(j,z/240*3+i);
   this.trees.push({x:x+24+hx*240,z:z+18+hz*200,s:.62+hx*.4,d:q.z,key:"tree:"+j+":"+(z/240)+":"+i});
  }
 }
 if(this.rocks&&m>.72){
  var rx=this.hash(j+31,z/240+7),rz=this.hash(j+7,z/240+31);
  this.rocks.push({x:x+40+rx*210,z:z+30+rz*180,s:.8+rx*.9,d:q.z,key:"rock:"+j+":"+(z/240)});
 }
},
ridges:function(){
 var b=this.at(1450,380,2550);
 if(b.ok)this.poly([this.at(1000,0,2400),b,this.at(2100,0,2800) ],"#2c4a44");
},
pine:function(x,y,z,s,key){
 var b=this.project(x,y,z),t=this.project(x,y+92*s,z);
 if(!b.ok)return;
 var w=26*s*b.s,h=b.y-t.y;
 if(h<3||h>190)return;
 if(key&&E.weapons&&E.weapons.destroyed[key]){
 this.line([b,{x:b.x,y:b.y-h*.1}],"#4a3423",Math.max(2,6*b.s));
 C.save();C.strokeStyle="#3d2b1e";C.lineWidth=Math.max(2,5*b.s);C.lineCap="round";
 C.beginPath();C.moveTo(b.x,b.y-h*.08);C.lineTo(b.x+w*2.4,b.y+h*.03);C.stroke();
 C.strokeStyle="#1e4634";C.lineWidth=Math.max(2,8*b.s);
 C.beginPath();C.moveTo(b.x+w*1.6,b.y);C.lineTo(b.x+w*2.9,b.y-h*.12);C.stroke();
 C.restore();return;
 }
 C.save();C.globalAlpha=.25;C.fillStyle="#14241a";
 C.beginPath();C.ellipse(b.x+(this.shadowDir||-1)*w*.65,b.y+3,w*1.05,Math.max(2,h*.05),0,0,T);C.fill();C.restore();
 this.line([b,{x:b.x,y:b.y-h*.16}],"#33261c",Math.max(1,4*b.s));
 if(key&&this.hash(key.length*3,(key.charCodeAt(6)||1))>.68){
  // broadleaf canopy: clustered spheres, warm rim on sun side
  var cols2=["#1a4230","#214f36","#285a3c"];
  for(var ci2=0;ci2<5;ci2++){var ca=ci2/5*T,cr=w*(.75+this.hash(ci2,key.length)*.5);
   C.fillStyle=cols2[ci2%3];C.beginPath();
   C.ellipse(b.x+Math.cos(ca)*w*.55,b.y-h*(.55+Math.sin(ca)*.18),cr,cr*.78,0,0,T);C.fill();}
  C.save();C.globalAlpha=.45;C.strokeStyle="#f0a05e";C.lineWidth=Math.max(1,1.6*b.s);
  C.beginPath();C.arc(b.x,b.y-h*.58,w*1.05,-.9,.7);C.stroke();C.restore();return;
 }
 var sway=Math.sin(this.frame*.04+x*.05)*w*.05;
 for(var i=0;i<3;i++){
 var yb=b.y-h*(.12+i*.27),yt=b.y-h*(.48+i*.27),ww=w*(1.15-i*.3),cx=b.x+sway*i;
 var pv=key?this.hash(key.length*7+i,key.charCodeAt(5)||3):.5;C.fillStyle=pv>.66?"#27573c":pv>.33?"#1d4a36":"#14382b";
 C.beginPath();
 C.moveTo(cx-ww,yb);
 C.lineTo(cx-ww*.55,yb-h*.1);C.lineTo(cx-ww*.72,yb-h*.13);
 C.lineTo(cx,yt);
 C.lineTo(cx+ww*.72,yb-h*.13);C.lineTo(cx+ww*.55,yb-h*.1);
 C.lineTo(cx+ww,yb);
 C.quadraticCurveTo(cx,yb+h*.05,cx-ww,yb);
 C.closePath();C.fill();
 C.save();C.globalAlpha=.5;
 this.line([{x:cx,y:yt},{x:cx+ww*.8,y:yb-h*.04}],"#e8955a",Math.max(1,1.4*b.s));
 C.restore();
 }
},
runway:function(){
 var r=W.runway;if(!r)return;
 var x=r.x||0,w=Math.max(90,r.w||90),z=r.z-r.len/2,end=r.z+r.len/2;
 var a=this.project(x-w/2,6,z),b=this.project(x+w/2,6,z);
 var c=this.project(x+w/2,6,end),d=this.project(x-w/2,6,end);
 if(!a.ok||!b.ok||!c.ok||!d.ok)return; // any corner behind camera flips the polygon
 this.poly([a,b,c,d],"#283139");this.line([a,d],"#eee9d2",2);this.line([b,c],"#eee9d2",2);
 for(var i=0;i<12;i++){
 var zz=z+30+i*62,q=this.project(x,7,zz);
 if(q.ok)this.line([q,this.project(x,7,zz+45) ],"#fff4d1",Math.max(1,6*q.s));
 }
},
tongue:function(x,y,w,h,lean){
 // asymmetric curved flame: bulging base, S-curve body, tip fading to transparent
 var sway=Math.sin(this.frame*.11+x*.05)*w*.9+lean;
 var layers=[{s:1,c0:"rgba(125,52,48,.48)",c1:"rgba(190,70,34,.36)",c2:"rgba(216,90,42,0)"},
 {s:.68,c0:"rgba(216,90,42,.72)",c1:"rgba(240,130,52,.5)",c2:"rgba(255,179,71,0)"},
 {s:.38,c0:"rgba(255,179,71,.78)",c1:"rgba(255,224,163,.55)",c2:"rgba(255,224,163,0)"}];
 C.save();
 for(var i=0;i<3;i++){
 var L=layers[i],ww=w*L.s,hh=h*(1-i*.22),tipX=x+sway*(1-i*.3);
 var g=C.createLinearGradient(0,y,0,y-hh);
 g.addColorStop(0,L.c0);g.addColorStop(.55,L.c1);g.addColorStop(1,L.c2);
 C.fillStyle=g;C.shadowBlur=0;
 C.beginPath();C.moveTo(x-ww,y);
 C.bezierCurveTo(x-ww*1.15,y-hh*.3,x-ww*.15+sway*.4,y-hh*.62,tipX,y-hh);
 C.bezierCurveTo(x+ww*.45+sway*.5,y-hh*.58,x+ww*1.05,y-hh*.28,x+ww,y);
 C.quadraticCurveTo(x,y+hh*.06,x-ww,y);
 C.closePath();C.fill();
 }
 C.restore();
},
coverFire:function(){
 var i,j,k,x,y,h,t=this.frame*.09,lk=E.camera?E.camera.look:0;
 if(Math.abs(Math.sin(lk))>.92)return;
 C.save();C.scale(this.W/1280,this.H/720);C.translate(-Math.sin(lk)*640,0);C.globalAlpha=1;
 this.poly([{x:284,y:476},{x:330,y:451},{x:455,y:457},{x:506,y:489},{x:519,y:534},{x:478,y:554},{x:341,y:551},{x:280,y:527} ],"#191b18");
 C.save();C.globalAlpha=.55;C.fillStyle="#2a211c";C.beginPath();C.ellipse(396,518,112,26,.06,0,T);C.fill();C.restore();
 for(i=0;i<5;i++){
 for(j=0;j<5;j++){
 x=319+i*38-j*3+Math.sin(t*.2+i+j)*4;
 y=468-j*18+Math.sin(i*2)*5;
 C.globalAlpha=.82-j*.07;
 this.cloud(x,y,.19+j*.018,j%2?"#4a4038":"#6e5a4e");
 }
 }
 C.globalAlpha=.25;C.fillStyle="#ff4e16";
 C.beginPath();C.ellipse(399,496,118,49,0,0,T);C.fill();
 C.globalAlpha=.5;C.fillStyle="#f96b1f";
 C.beginPath();C.ellipse(398,521,111,19,0,0,T);C.fill();
 C.globalAlpha=1;
 for(k=0;k<3;k++){
 for(i=0;i<12;i++){
 var u=i/11,env=Math.sin(u*Math.PI);
 x=288+u*222+Math.sin(i*9.1+k*5)*4;
 y=530-k*26+Math.sin(i*.8+k)*5;
 h=(30+k*10)*(.3+.7*env)*(.45+.55*Math.abs(Math.sin(i*1.37+t+k*2)));
 C.globalAlpha=.4+k*.15;
 this.tongue(x,y,19,h*1.05,Math.sin(t+i+k)*5-2);
 }
 }
 C.globalAlpha=1;
 C.fillStyle="#ff9e32";
 for(i=0;i<28;i++){
 x=294+(i*47)%211+Math.sin(t+i)*3;
 y=532-(i*29+this.frame*.65)%137;
 C.globalAlpha=.5+.5*Math.sin(i*1.7+t)*Math.sin(i*1.7+t);
 C.fillRect(x,y,i%4===0?3:2,i%3===0?4:2);
 }
 C.globalAlpha=.5;C.strokeStyle="#ffe29a";C.lineWidth=1.6;C.setLineDash([7,6]);
 C.beginPath();C.ellipse(400,492,128,44,0,0,T);C.stroke();C.setLineDash([]);
 C.fillStyle="#ffe29a";C.font="bold 15px Arial";C.textAlign="center";
 C.fillText("DROP ZONE",330,428);
 C.globalAlpha=.9;
 this.line([{x:300,y:539},{x:337,y:544},{x:361,y:537} ],"#f47929",2);
 this.line([{x:419,y:540},{x:447,y:546},{x:478,y:537} ],"#ffb63d",2);
 C.restore();
},
fireline:function(f,i){
 var q=this.project(f.x,0,f.z);
 if(!q.ok||q.z>4200)return;
 var sup=f.suppressed||0,s=Math.min(105,Math.max(8,135*q.s))*(1-.55*sup),n,x,y,h,t=this.frame*.09;
 C.save();
 C.save();C.globalAlpha=.38;C.fillStyle="#241c16";
 C.beginPath();C.ellipse(q.x,q.y+s*.05,s*1.45,s*.26,-.04,0,T);C.fill();C.restore();
 var gp=C.createRadialGradient(q.x,q.y-s*.1,4,q.x,q.y-s*.1,s*2.2);
 gp.addColorStop(0,"rgba(255,120,40,.42)");gp.addColorStop(.55,"rgba(255,90,30,.16)");gp.addColorStop(1,"rgba(255,80,30,0)");
 C.fillStyle=gp;C.beginPath();C.ellipse(q.x,q.y-s*.25,s*2,s*.7,0,0,T);C.fill();
 for(n=0;n<6;n++){
 var rise=(n/6+this.frame*.004)%1;
 x=q.x+Math.sin(n*2.4+i)*s*.7+rise*s*.9;
 y=q.y-s*(.75+rise*1.7);
 C.globalAlpha=.16*(1-rise);
 C.fillStyle="#4a3d4c";C.beginPath();
 C.ellipse(x,y,s*(.32+rise*.55),s*(.16+rise*.24),0,0,T);C.fill();
 }
 C.globalAlpha=1;
 // line lies in the world at f.ang: project its two ends, spread tongues
 // along that screen vector (end-on lines foreshorten, broadside lines fan out)
 var ca=Math.cos(f.ang||0),sa=Math.sin(f.ang||0),half=210;
 var e0=this.project(f.x-ca*half,0,f.z-sa*half),e1=this.project(f.x+ca*half,0,f.z+sa*half);
 var vx=e1.x-e0.x,vy=e1.y-e0.y;
 if(Math.hypot(vx,vy)<s*1.1){vx=s*1.1;vy=0;} // never collapse to a point
 for(var row=0;row<3;row++){
 var cnt=13-row*3,base=q.y-row*s*.16,hh=s*(1.05-row*.2);
 for(n=0;n<cnt;n++){
 var u=cnt>1?n/(cnt-1):.5,env=Math.sin(u*Math.PI);
 x=q.x+(u-.5)*vx+Math.sin(n*12.9898+row*7)*s*.07;
 y=base+(u-.5)*vy+Math.sin(n*1.9+row)*s*.04;
 h=hh*(.3+.7*env)*(.45+.75*this.hash(n*3+row,i*7))*(.75+.25*Math.sin(n*1.61+t+row*2.2));
 C.globalAlpha=row===0?.4:row===1?.62:.8;
 this.tongue(x,y,s*(.11+.07*Math.abs(Math.sin(n*5.1+row))),h,Math.sin(t+n+row)*s*.06+s*.05);
 }
 }
 C.fillStyle="#ffb347";
 for(n=0;n<22;n++){
 var ey=q.y-((n*37+this.frame*1.1)%(s*2));
 x=q.x+Math.sin(n*7.3+this.frame*.06)*s*1.4;
 C.globalAlpha=.35+.55*Math.abs(Math.sin(n*1.7+t*2));
 C.fillRect(x,ey,n%4===0?2.4:1.6,n%3===0?3.2:2);
 }
 C.globalAlpha=1;
 if(E.missions&&E.missions.active===2&&i===2){
 C.save();C.globalAlpha=.75;C.strokeStyle="#ffe29a";C.lineWidth=1.6;C.setLineDash([8,7]);
 C.beginPath();C.ellipse(q.x,q.y+s*.08,s*1.85,s*.42,0,0,T);C.stroke();C.setLineDash([]);
 C.fillStyle="#ffe29a";C.font="bold 12px Arial";C.textAlign="center";
 C.fillText("DROP ZONE",q.x-s*1.55,q.y+s*.78);C.restore();
 }
 C.restore();
},
marker:function(q,r,label){
 C.save();C.fillStyle="#ffe3af";C.font="bold 10px Arial";C.textAlign="center";
 if(label)C.fillText(label,q.x,q.y+r+16);
 C.restore();
},
ring:function(r,i){
 var q=this.project(r.x,r.y,r.z),next=i==(E.session?E.session.mission:0);
 if(!q.ok||q.z>3000)return;
 var rad=Math.max(6,Math.min(40,r.r*q.s*.5)),a=this.gates||(this.gates=[]),x=q.x,y=q.y;
 for(var n=0;n<a.length;n++)if(Math.hypot(x-a[n].x,y-a[n].y)<rad+a[n].r+22)return;
 a.push({x:x,y:y,r:rad});
 C.save();C.strokeStyle=next?"#ffe4a0":"#71c4c8";C.lineWidth=next?3:1.5;
 C.globalAlpha=next?.95:.4;C.beginPath();C.ellipse(x,y,rad,rad*.8,0,0,T);C.stroke();
 if(next){
 C.fillStyle="#ffe4a0";C.font="bold 10px Arial";C.textAlign="center";
 C.fillText("GATE "+(i+1),x,y-rad-9);
 }
 C.restore();
},
weather:function(){
 var q=E.weather&&E.weather.snapshot?E.weather.snapshot():null;
 if(!q||!q.rain)return;
 C.save();C.globalAlpha=Math.min(.05,.01+q.rain*.025);
 for(var i=0;i<7*q.rain;i++){
 var x=(i*97+this.frame*2)%this.W,y=(i*53+this.frame*5)%this.H;
 this.line([{x:x,y:y},{x:x-5,y:y+16} ],"#b4dae4",1);
 }
 C.restore();
},
draw:function(ctx){
 if(ctx)C=ctx;
 C.save();this.frame++;this.sky();this.distantMountains();this.ground();this.stormWall();this.runway();
 var fires=(W.firelines||[]).map(function(f,j){return{f:f,j:j,
  d:Math.hypot(f.x-F.p.x,f.z-F.p.z)}}).sort(function(a,b){return b.d-a.d}),j;
 for(j=0;j<fires.length;j++)this.fireline(fires[j].f,fires[j].j);
 this.gates=[];
 var m=E.session?E.session.mission:0,rings=W.rings||[];
 var stage=E.missions&&E.missions.current?E.missions.current():null;
 if(!stage||stage.type!=="drop"){
 if(rings[m])this.ring(rings[m],m);
 for(j=m+1;j<rings.length;j++)this.ring(rings[j],j);
 }
 this.weather();
 var vg=C.createRadialGradient(640,360,340,640,360,820);
 vg.addColorStop(0,"rgba(20,24,60,0)");vg.addColorStop(1,"rgba(16,20,52,.42)");
 C.fillStyle=vg;C.fillRect(0,0,this.W,this.H);
 C.save();C.globalCompositeOperation="lighter";
 var wg=C.createLinearGradient(0,0,0,300);wg.addColorStop(0,"rgba(255,170,90,.08)");wg.addColorStop(1,"rgba(255,170,90,0)");
 C.fillStyle=wg;C.fillRect(0,0,this.W,300);C.restore();
 C.restore();
}
};
E.drawTerrain=function(){E.terrainRenderer.draw(E.ctx);};
})();
