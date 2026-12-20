(function(){
"use strict";
var E=window.E,F=E.flight;
function blank(){
 return {sortiesFlown:0,bestGrade:"—",bestScore:0,totalScore:0,feats:[],
 refits:["Creek Tank"],refit:"Creek Tank",history:[]};
}
E.career={
 key:"emberwatch.career.v1",data:blank(),available:true,
 refits:[
 {name:"Creek Tank",tank:1800,engine:1,hull:1,radar:0,handling:1,description:"Standard tank"},
 {name:"Long Haul",tank:2500,engine:.94,hull:1,radar:0,handling:.94,description:"Extended load"},
 {name:"Storm Kit",tank:1400,engine:1.05,hull:1.18,radar:1,handling:1.08,description:"Radar and plating"},
 {name:"Hotshot Engine",tank:1800,engine:1.22,hull:.92,radar:0,handling:1.02,description:"Fast climb"}
 ],
 featDefinitions:[
 {id:"first-water",name:"First Drop",about:"Complete a water drop",
  test:function(){return E.missions&&E.missions.dropLit>0}
 },
 {id:"firewatch",name:"Firewatch",about:"Complete the Crown fireline",
  test:function(){return E.missions&&E.missions.history.some(function(x){return x.id==="drop"})}
 },
 {id:"ridge-rescue",name:"Ridge Crew",about:"Complete the Red Needle rescue",
  test:function(){return E.missions&&E.missions.history.some(function(x){return x.id==="rescue"})}
 },
 {id:"home-safe",name:"Home Safe",about:"Land at Cinder Base",
  test:function(){return !!(E.landing&&E.landing.last&&E.landing.last.valid)}
 },
 {id:"silk-wings",name:"Silk Wings",about:"Earn an S landing grade",
  test:function(){return !!(E.landing&&E.landing.last&&E.landing.last.grade==="S")}
 },
 {id:"storm-run",name:"Storm Runner",about:"Complete a sortie in the squall",
  test:function(){return E.weather&&E.weather.active===3&&E.missions&&E.missions.history.length>0}
 },
 {id:"clean-airframe",name:"Unscared",about:"Finish with hull above 90%",
  test:function(){return E.missions&&E.missions.complete&&F.hull>90}
 }
 ],
 load:function(){
 this.data=blank();
 try{
  var raw=localStorage.getItem(this.key),d=raw?JSON.parse(raw):null; if(d){var norm=function(v){return v==="Crek Tank"?"Creek Tank":v}; if(Array.isArray(d.refits))d.refits=d.refits.map(norm); d.refit=norm(d.refit)}
  if(d&&typeof d==="object"){
   this.data.sortiesFlown=Math.max(0,Number(d.sortiesFlown)||0);
   this.data.bestGrade=typeof d.bestGrade==="string"?d.bestGrade:"—";
   this.data.bestScore=Math.max(0,Number(d.bestScore)||0);
   this.data.totalScore=Math.max(0,Number(d.totalScore)||0);
   this.data.feats=Array.isArray(d.feats)?d.feats.filter(this.validFeat.bind(this)):[];
   this.data.refits=Array.isArray(d.refits)?d.refits.filter(this.validRefit.bind(this)):["Creek Tank"];
   if(this.data.refits.indexOf("Creek Tank")<0)this.data.refits.unshift("Creek Tank");
   this.data.refit=this.validRefitName(d.refit)?d.refit:"Creek Tank";
   if(this.data.refits.indexOf(this.data.refit)<0)this.data.refit="Creek Tank";
   this.data.history=Array.isArray(d.history)?d.history.slice(-20):[];
  }
  this.available=true;
 }catch(err){
  this.available=false;
  this.data=blank();
 }
 this.applyRefit(this.data.refit);
 return this.data;
 },
 validFeat:function(id){
 return this.featDefinitions.some(function(q){return q.id===id});
 },
 validRefitName:function(name){
 return this.refits.some(function(q){return q.name===name});
 },
 validRefit:function(name){return this.validRefitName(name)},
 save:function(){
 try{
  localStorage.setItem(this.key,JSON.stringify(this.data));
  this.available=true;
 }catch(err){
  this.available=false;
 }
 return this.available;
 },
 applyRefit:function(name){
 var q=this.refits.filter(function(x){return x.name===name})[0]||this.refits[0];
 this.data.refit=q.name;
 F.tankCapacity=q.tank;
 F.engineMultiplier=q.engine;
 F.plating=q.hull;
 F.stormRadar=q.radar;
 F.refitHandling=q.handling;
 if(typeof F.water==="number")F.water=Math.min(F.water,q.tank);
 E.session.refit=this.refits.indexOf(q);
 return q;
 },
 chooseRefit:function(name){
 if(!this.validRefitName(name)||this.data.refits.indexOf(name)<0)return false;
 this.applyRefit(name);
 this.save();
 return true;
 },
 unlockRefit:function(name){
 if(!this.validRefitName(name))return false;
 if(this.data.refits.indexOf(name)<0)this.data.refits.push(name);
 this.save();
 return true;
 },
 unlockFeats:function(){
 var got=[];
 for(var i=0;i<this.featDefinitions.length;i++){
  var q=this.featDefinitions[i];
  if(this.data.feats.indexOf(q.id)<0&&q.test()){
   this.data.feats.push(q.id);
   got.push(q);
  }
 }
 if(got.length)this.save();
 return got;
 },
 recordSortie:function(result){
 result=result||{};
 var grade=result.grade||"C",score=Math.max(0,Number(result.score)||0);
 var rank={"—":0,CRASH:0,C:1,B:2,A:3,S:4};
 this.data.sortiesFlown++;
 this.data.totalScore+=score;
 this.data.bestScore=Math.max(this.data.bestScore,score);
 if((rank[grade]||0)>(rank[this.data.bestGrade]||0))this.data.bestGrade=grade;
 this.data.history.push({
  grade:grade,score:score,cause:String(result.cause||String()),
  weather:E.weather?E.weather.activeName:"Clear Window",time:Date.now()
 });
 this.data.history=this.data.history.slice(-20);
 this.unlockFeats();
 this.save();
 return this.data;
 },
 snapshot:function(){
 var d=this.data;
 return {
  sortiesFlown:d.sortiesFlown,bestGrade:d.bestGrade,bestScore:d.bestScore,
  totalScore:d.totalScore,feats:d.feats.slice(),refits:d.refits.slice(),
  refit:d.refit,history:d.history.slice(),storageAvailable:this.available,
  refitOptions:this.refits.map(function(q){
   return {name:q.name,description:q.description,owned:d.refits.indexOf(q.name)>=0};
  }),
  featOptions:this.featDefinitions.map(function(q){
   return {id:q.id,name:q.name,about:q.about,unlocked:d.feats.indexOf(q.id)>=0};
  })
 };
 },
 reset:function(){
 this.data=blank();
 this.applyRefit("Creek Tank");
 this.save();
 return this.data;
 }
};
E.career.load();
E.careerSave=E.career;
})();
