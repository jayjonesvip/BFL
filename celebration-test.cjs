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
  const length=kind==="normal"?60:resultFrames+(celebrating?69:kind==="first"?90:0);
  for(let i=0;i<length;i++){
   if(mode!=="dead"||g.time!==clock||g.spot!==spot)throw Error("timing "+kind);
   if(i===45 && !!celebrationCamera()!==(celebrating||kind==="first"))throw Error("defensive zoom "+kind);
   if(kind==="sack"&&fieldResult()?.[0]!=="SACK!")throw Error("sack overlay");
   if(i%5===0)render();
   step();
  }
  if(mode==="dead")throw Error("stuck "+kind);
 }
 for(const off of [0,1])for(const down of [2,3,4])for(const converted of [false,true]){
  newGame();drive(off,400);g.calls=[1,1];lineup();snap();
  g.down=down;g.boothCooldown=4;
  const spot=converted?g.line:400;
  endOfPlay(spot,"");
  if(converted && down===4){
   if(g.stopGroup || g.boothCall?.kind!=="fourthConversion" || g.boothCall.side!==off)throw Error("conversion call");
   if(g.offenseCelebration!=="point" || !fieldResult()[1].includes("4TH DOWN"))throw Error("conversion overlay");
   const group=g.conversionGroup.map(i=>g.actors[i]);
   if(group.length!==4 || group[0]!==g.carrier || group.some(a=>a.i!==off))throw Error("conversion lineup");
   const clock=g.time;
   for(let i=0;i<78;i++)step();
   if(group.slice(1).some(a=>!tacklePose(a)) || g.time!==clock)throw Error("conversion poses");
   render();
   while(mode==="dead" && g.age<205)step();
   if(g.down!==1 || g.off!==off || g.conversionGroup)throw Error("conversion reset");
   continue;
  }
  if(converted || down===2){
   if(g.stopGroup || g.boothCall)throw Error("false defensive stop");
   continue;
  }
  const count=down===4?5:3;
  if(g.stopGroup.players.length!==count || g.boothCall.side!==1-off ||
     g.boothCall.kind!==(down===4?"downs":"thirdStop"))throw Error("missing stop call");
  if(fieldResult()[0]!== (down===4?"TURNOVER ON DOWNS":"4TH DOWN!"))throw Error("wrong stop banner");
  const clock=g.time, players=g.stopGroup.players.map(i=>g.actors[i]);
  if(resultDuration()!==(down===4?198:165))throw Error("stop duration");
  if(players.some(a=>a.i===off))throw Error("offense celebrating stop");
  if(replay.snapshot().stopGroup.players.length!==count)throw Error("missing replay group");
  for(let n=0;n<90;n++)step();
  if(!celebrationCamera() || players.some(a=>!tacklePose(a)) || g.time!==clock)throw Error("group pose");
  render();
  while(mode==="dead" && g.age<205)step();
  if(g.stopGroup || g.boothCall || g.off!==(down===4?1-off:off) || g.down!==(down===4?1:4))throw Error("wrong possession");
 }
 for(const off of [0,1])for(const returning of [false,true]){
  newGame();drive(off,400);g.calls=[1,1];lineup();snap();
  g.down=4;g.returning=g.pickReturn=returning;
  g.carrier.x=coord(100,off);
  endOfPlay(g.carrier.x,"");observePlay(false);
  if(returning){
   if(g.conversionGroup || g.boothCall)throw Error("return counted as conversion");
   continue;
  }
  if(g.offenseCelebration!=="spike" || g.boothCall?.kind!=="fourthScore")throw Error("fourth down TD");
  if(replay.snapshot().conversionGroup.length!==4)throw Error("missing offensive replay group");
  replay.open();replay.key("End");replay.draw();replay.key("Escape");
 }
 for(const off of [0,1])for(const spike of [false,true]){
  newGame();drive(off,coord(spike?85:40,off));g.calls=[1,1];lineup();snap();
  g.injuryAt=0;g.carrier.x=coord(spike?100:52,off);g.cam=g.carrier.x-128;
  defenders().forEach((a,j)=>{a.x=g.carrier.x-dir(off)*(10+j*14);a.y=g.carrier.y;a.fall=j===0?1:0});
  endOfPlay(g.carrier.x,"");observePlay(false);
  const clock=g.time,delay=spike?90:99;
  if(g.offenseCelebration!==(spike?"spike":"point"))throw Error("result "+g.msg);
  if(celebrationCamera())throw Error("early zoom");
  const original=drawOffenseCelebration;
  let last;
  drawOffenseCelebration=(...args)=>{last=[g.offenseCelebration,g.age,celebrationCamera()?.mix];original(...args)};
  replay.open();replay.key("End");replay.draw();
  drawOffenseCelebration=original;
  if(last?.[0]!==g.offenseCelebration||last[1]!==delay-1||last[2]!==1)throw Error("missing replay celebration");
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
   if(mode!=="dead"||g.time!==clock||fieldResult()?.[0]!==(spike?"TOUCHDOWN!":"FIRST DOWN"))throw Error("timing "+i);
   if(i===45 && celebrationCamera()?.mix!==1)throw Error("missing zoom");
   if(i===150 && celebrationCamera())throw Error("camera did not settle");
   if(i>=10&&i<=50)group.forEach((a,j)=>{
    if(disappointedPose(j)!==poses.get(i+":"+j))throw Error("replay mismatch");
   });
   if(i%5===0)render();
   step();
  }
  if(mode==="dead")throw Error("stuck");
 }
 for(const off of [0,1]){
  for(const [aim,detail] of [[0.5,"42 YD FIELD GOAL"],[0.02,off?"WIDE RIGHT":"WIDE LEFT"],[0.98,off?"WIDE LEFT":"WIDE RIGHT"]]){
   newGame();drive(off,coord(75,off));kick(off,"fg");launchAt(aim);land();g.age=42;render();
   const [title,subtitle]=fieldResult();
   if(title!==(aim===0.5?"KICK IS GOOD!":"NO GOOD!")||subtitle!==detail)throw Error(subtitle);
  }
  newGame();drive(off,coord(5,off));g.calls=[1,1];lineup();snap();
  endOfPlay(coord(0,off),"");g.age=40;render();
  if(fieldResult()[0]!=="SAFETY!")throw Error("safety overlay");
 }
 const draw=resultRibbon;
 for(const recovered of [false,true]){
  newGame();drive(0,400);g.calls=[1,1];lineup();snap();
  if(recovered)g.recoveredAt=g.live;
  else startTurnoverReturn(defenders()[0],0,false);
  let seen;
  resultRibbon=(...args)=>{seen=args[0];draw(...args)};
  g.live+=15;render();
  if(seen!==(recovered?"FUMBLE RECOVERED!":"INTERCEPTION!"))throw Error("return overlay");
  const title=seen;
  seen=null;dead("RETURN  0 YDS",()=>{});g.age=5;render();
  if(seen!==title)throw Error("quick tackle lost the turnover banner");
  seen=null;g.age=130;render();
  if(seen===title)throw Error("return overlay stuck");
 }
 resultRibbon=draw;
});
console.log("Hard hits, monster hits, ordinary tackles, first downs, sacks, result overlays and clock passed");
}finally{await browser.close()}
})();
