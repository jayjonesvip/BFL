const {chromium}=require("playwright-core");
(async()=>{
const browser=await chromium.launch({channel:"chrome"});
try{
const p=await browser.newPage();
await p.addInitScript(()=>window.requestAnimationFrame=()=>0);
await p.goto(require("url").pathToFileURL(require("path").resolve("index.html")).href);
await p.click("#startBtn");
await p.evaluate(async ()=>{
 await document.fonts.ready;
 sound=false;
 selected=[17,11];
 gameRandom=()=>0.8;
 for(const kind of ["hit","monster","normal","first","sack"]){
  newGame();drive(1,400);g.calls=[1,kind==="sack"?5:1];lineup();snap();
  g.injuryAt=0;
  const d=defenders()[0],c=g.carrier;
  c.x=kind==="first"?g.line-8:kind==="sack"?447:367;
  c.y=80;c.dx=c.dy=0;
  d.x=c.x-6;d.y=c.y+1;d.f=1;d.dx=kind==="monster"?3.25:kind==="normal"?0:2;d.dy=0;
  tackle(d);
  const celebrating=!["normal","first"].includes(kind);
  if((g.impact?.celebration||null)!==(celebrating?kind:null))throw Error(kind+" "+g.msg);
  const clock=g.time,spot=g.spot;
  const length=resultFrames+(celebrating?69:kind==="first"?90:0);
  for(let i=0;i<length;i++){
   if(mode!=="dead"||g.time!==clock||g.spot!==spot)throw Error("timing "+kind);
   if(kind==="sack"&&(playCutaway(false)==="stop")!==(i>=79))throw Error("cutaway");
   if(i%5===0)render();
   step();
  }
  if(mode==="dead")throw Error("stuck "+kind);
 }
 for(const off of [0,1])for(const spike of [false,true]){
  newGame();drive(off,coord(spike?85:40,off));g.calls=[1,1];lineup();snap();
  g.injuryAt=0;g.carrier.x=coord(spike?100:52,off);g.cam=g.carrier.x-128;
  defenders().forEach((a,j)=>{a.x=g.carrier.x-dir(off)*(10+j*14);a.y=g.carrier.y;a.fall=j===0?1:0});
  endOfPlay(g.carrier.x,"");observePlay(false);
  const clock=g.time,delay=spike?90:99;
  if(g.offenseCelebration!==(spike?"spike":"point"))throw Error("result "+g.msg);
  const original=drawOffenseCelebration;
  let last;
  drawOffenseCelebration=(...args)=>{last=[g.offenseCelebration,g.age];original(...args)};
  replay.open();replay.key("End");replay.draw();
  drawOffenseCelebration=original;
  if(last?.[0]!==g.offenseCelebration||last[1]!==delay-1)throw Error("missing replay celebration");
  if(+$("#timeline").max<delay-1)throw Error("short replay");
  const bar=$("#timeline"),poses=new Map(),getPose=disappointedPose;
  disappointedPose=rank=>{
   const pose=getPose(rank);
   poses.set(g.age+":"+rank,pose);
   return pose;
  };
  for(let age=50;age>=10;age--){
   bar.value=+bar.max-delay+1+age;bar.oninput();replay.draw();
  }
  disappointedPose=getPose;
  for(const id of [84,86,89])if(![...poses.values()].includes(id))throw Error("missing pose "+id);
  replay.key("Escape");
  const group=disappointedPlayers();
  if(group.length!==3||group.some(a=>a.fall||a.i===off))throw Error("reaction group");
  for(let i=0;i<resultFrames+90;i++){
   if(mode!=="dead"||g.time!==clock||playCutaway(false)!==(i<delay?"":spike?"touchdown":"first"))throw Error("timing "+i);
   if(i>=10&&i<=50)group.forEach((a,j)=>{
    if(disappointedPose(j)!==poses.get(i+":"+j))throw Error("replay mismatch");
   });
   if(i%5===0)render();
   step();
  }
  if(mode==="dead")throw Error("stuck");
 }
});
console.log("Hard hits, monster hits, ordinary tackles, first downs, sacks, cutaway timing and clock passed");
}finally{await browser.close()}
})();
