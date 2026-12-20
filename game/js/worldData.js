(function(){
"use strict";
var E=window.E;
E.WORLD={
 name:"Emberwatch",
 biome:"red canyon fire country",
 palette:{sky0:"#102a42",sky1:"#e27b4a",sun:"#ffd990",rock:"#683f36",rock2:"#9b5a40",sand:"#b7774d",pine:"#183d39",water:"#277c91",fire:"#ff6c28",gold:"#ffe095"},
 runway:{x:0,y:0,z:0,len:760,w:34,heading:0},
 base:{x:0,y:0,z:0,name:"Cinder Base"},
 landmarks:[
 {x:-520,y:32,z:520,name:"Twin Butte"},
 {x:430,y:18,z:760,name:"Ash Basin"},
 {x:-760,y:45,z:1040,name:"Lone Pine"},
 {x:620,y:25,z:1320,name:"Red Needle"}
 ],
 // round22: fire country all around the valley — every bearing has a line,
 // so turning any direction shows flames, smoke and horizon glow.
 // ang = world orientation of the line (radians, 0 = east-west).
 firelines:[
 {x:880,y:72,z:780,name:"Fireline Alpha",need:1,ang:.6},
 {x:-860,y:96,z:1280,name:"Fireline Bravo",need:2,ang:-.5},
 {x:720,y:130,z:2060,name:"Fireline Crown",need:3,ang:.25},
 {x:-280,y:60,z:-860,name:"Fireline Delta",need:1,ang:-.35},
 {x:1020,y:80,z:-460,name:"Fireline Echo",need:2,ang:.9},
 {x:-1080,y:70,z:-220,name:"Fireline Foxtrot",need:1,ang:1.2},
 {x:-1180,y:120,z:2150,name:"Fireline Golf",need:2,ang:-.8},
 {x:180,y:110,z:2680,name:"Fireline Hotel",need:2,ang:.1}
 ],
 rings:[
 {x:0,y:125,z:520,r:70},
 {x:-270,y:170,z:980,r:72},
 {x:260,y:210,z:1510,r:74},
 {x:-160,y:245,z:2080,r:78}
 ],
 missions:[
 {name:"Launch the Tanker",goal:"Climb through the amber gate",type:"takeoff",ring:0,score:500},
 {name:"Trace the Fireline",goal:"Thread two canyon beacons",type:"rings",ring:2,score:900},
 {name:"Water the Crown",goal:"Drop 1800 L over the crown fire",type:"drop",fire:2,score:1300},
 {name:"Rescue at Red Needle",goal:"Low pass below 120 m",type:"low",landmark:3,score:1100},
 {name:"Bring Her Home",goal:"Land on Cinder Base",type:"land",score:1800}
 ],
weather:[
 {name:"Clear window",wind:3,gust:0,cloud:0,visibility:1},
 {name:"Crosswind shelf",wind:-18,gust:7,cloud:.18,visibility:.88},
 {name:"Smoke front",wind:26,gust:13,cloud:.5,visibility:.64},
 {name:"Ember squall",wind:-34,gust:19,cloud:.75,visibility:.45}
 ],
refits:[
 {name:"Creek Tank",fuel:100,load:0,handling:1},
 {name:"Long Haul",fuel:125,load:35,handling:.94},
 {name:"Storm Kit",fuel:90,load:15,handling:1.08}
 ]
};
E.util={
 clamp:function(v,a,b){return Math.max(a,Math.min(b,v))},
 lerp:function(a,b,t){return a+(b-a)*t},
 dist:function(a,b){var x=a.x-b.x,z=a.z-b.z,y=(a.y||0)-(b.y||0);return Math.sqrt(x*x+y*y+z*z)},
 angle:function(x,z){return Math.atan2(x,z)},
 fmt:function(v,n){return ("000"+Math.round(v)).slice(-n||3)}
};
E.session={
 sortie:0,mission:0,weather:0,refit:0,score:0,water:1800,
 reset:function(){
 this.mission=0;this.weather=0;this.score=0;this.water=1800;
 if(E.flight&&E.flight.reset)E.flight.reset();
 },
 currentMission:function(){return E.WORLD.missions[this.mission%E.WORLD.missions.length]},
 advance:function(){this.score+=this.currentMission().score;this.mission++;this.weather=Math.min(3,this.mission);this.water=1800}
};
})();
