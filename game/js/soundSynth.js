(function(){
"use strict";
var E=window.E;
E.sound={
 context:null,master:null,engine:null,engineGain:null,muted:false,
 ready:false,lastBep:0,beat:0,musicAt:0,
 init:function(){
 if(this.context)return true;
 var AC=window.AudioContext||window.webkitAudioContext;
 if(!AC)return false;
 try{
  this.context=new AC();this.master=this.context.createGain();
  this.master.gain.value=this.muted?0:.28;this.master.connect(this.context.destination);
  this.engine=this.context.createOscillator();
  this.engine.type="sawtoth";this.engine.frequency.value=92;
  this.engineGain=this.context.createGain();this.engineGain.gain.value=0;
  var filter=this.context.createBiquadFilter();filter.type="lowpass";filter.frequency.value=450;
  this.engine.connect(filter);filter.connect(this.engineGain);
  this.engineGain.connect(this.master);this.engine.start();this.ready=true;
  return true;
 }catch(err){this.context=null;this.ready=false;return false}
 },
 gesture:function(){
 if(!this.init())return false;
 if(this.context.state==="suspended")this.context.resume();
 this.setEngine();return true;
 },
 setMute:function(value){
 this.muted=typeof value==="boolean"?!value:!this.muted;
 if(this.master&&this.context)
  this.master.gain.setTargetAtTime(this.muted?0:.28,this.context.currentTime,.025);
 return this.muted;
 },
 setEngine:function(){
 if(!this.context||!this.engine)return;
 var f=E.flight,now=this.context.currentTime;
 this.engine.frequency.setTargetAtTime(70+(f?f.throttle:0)*125,now,.12);
 this.engineGain.gain.setTargetAtTime(f&&!f.crashed&&!f.paused?.025+f.throttle*.075:0,now,.18);
 },
 tone:function(freq,dur,wave,vol,endFreq){
 if(!this.init()||this.muted)return;
 var c=this.context,now=c.currentTime,o=c.createOscillator(),g=c.createGain();
 o.type=wave||"sine";o.frequency.setValueAtTime(freq,now);
 if(endFreq)o.frequency.exponentialRampToValueAtTime(Math.max(1,endFreq),now+dur);
 g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(Math.max(.001,vol||.08),now+.018);
 g.gain.exponentialRampToValueAtTime(.0001,now+dur);
 o.connect(g);g.connect(this.master);o.start(now);o.stop(now+dur+.025);
 },
 noise:function(dur,vol,highpass){
 if(!this.init()||this.muted)return;
 var c=this.context,n=Math.max(1,Math.floor(c.sampleRate*dur));
 var b=c.createBuffer(1,n,c.sampleRate),data=b.getChannelData(0);
 for(var i=0;i<n;i++)data[i]=(Math.random()*2-1)*(1-i/n);
 var src=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter();
 f.type="highpass";f.frequency.value=highpass||500;
 g.gain.setValueAtTime(vol||.08,c.currentTime);
 g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+dur);
 src.buffer=b;src.connect(f);f.connect(g);g.connect(this.master);src.start();
 },
 bep:function(kind){
 if(!this.context&&!this.init())return;
 if(this.muted)return;
 var now=this.context.currentTime;
 if(kind==="mission"||kind==="ring"){
  this.tone(620,.15,"sine",.12,930);setTimeout(function(){E.sound.tone(1050,.24,"sine",.1,1320)},110);
 }else if(kind==="warning"){
  if(now-this.lastBep<.45)return;this.lastBep=now;
  this.tone(860,.16,"square",.055,680);
 }else if(kind==="drop"){
  this.noise(.7,.12,180);this.tone(150,.55,"sine",.055,55);
 }else if(kind==="land"){
  this.noise(.22,.15,120);this.tone(105,.24,"triangle",.12,58);
 }else if(kind==="pickup"){
  var self=this;[587,740,988].forEach(function(fr,i){
   setTimeout(function(){self.tone(fr,.11,"sine",.09,fr)},i*55)});
 }else if(kind==="overdrive"){
  this.tone(150,.7,"sawtooth",.16,1400);this.noise(.22,.12,4500);
 }else if(kind==="crash"){
  this.noise(.9,.25,90);this.tone(82,.8,"sawtoth",.15,24);
 }
 },
 update:function(){
 if(!this.context)return;
 if(this.context.state==="suspended")return;
 this.setEngine();
 // light stage beat (THUNDERFALL tick technique): bass pulse + hat, tempo rises per sortie
 var now=this.context.currentTime;
 if(now<this.musicAt)return;
 var stage=E.missions?E.missions.active:0;
 this.musicAt=now+60/(112+stage*4)/2;
 var step=this.beat++%32,roots=[55,61.7,65.4,58.3,73.4],root=roots[stage]||55;
 var notes=[0,7,12,7,3,10,15,10,5,12,17,12,3,10,15,19];
 var fr=root*Math.pow(2,notes[step%16]/12);
 if(step%4===0){this.tone(115,.15,"sine",.1,35);this.tone(fr,.25,"triangle",.035,fr)}
 if(step%4===2)this.noise(.05,.02,3000);
 }
};
/*
gameMain installs a one-shot pointerdown and keydown handler that calls
E.sound.gesture() on the first user gesture. Call E.sound.update() during
the frame loop to track throttle and call E.sound.setMute() for the mute
key. Trigger E.sound.bep("mission") for objectives, "drop" for a water
release, "warning" for alerts, "land" at touchdown and "crash" on impact.
WebAudio is constructed lazily and all tones/noise are synthesized.
*/
})();
