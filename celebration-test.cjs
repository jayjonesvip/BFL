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
  const length=resultFrames+(celebrating?90:0);
  for(let i=0;i<length;i++){
   if(mode!=="dead"||g.time!==clock||g.spot!==spot)throw Error("timing "+kind);
   if(kind==="sack"&&(playCutaway(false)==="stop")!==(i>=100))throw Error("cutaway");
   if(i%5===0)render();
   step();
  }
  if(mode==="dead")throw Error("stuck "+kind);
 }
});
console.log("Hard hits, monster hits, ordinary tackles, first downs, sacks, cutaway timing and clock passed");
}finally{await browser.close()}
})();
