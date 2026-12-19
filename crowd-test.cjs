const assert = require("node:assert/strict");
const dir = i => 1-2*i;
const cheer = require("node:vm").runInNewContext(
  require("node:fs").readFileSync("crowd-player.js","utf8")+"\nhomeCheer", {dir}
);
for(const home of [0,1]) {
  for(const off of [0,1]) {
    const g={off,age:0,snapX:400,carrier:{x:400+dir(off)*160,i:off}};
    const attacking = off===home;
    for(const msg of ["TOUCHDOWN!","FIELD GOAL GOOD","EXTRA POINT GOOD"])
      assert.equal(cheer({...g,msg},"dead",home,1),attacking?1:0);
    for(const msg of ["SAFETY!","NO GOOD","SACK!","TURNOVER ON DOWNS","INCOMPLETE"])
      assert.equal(cheer({...g,msg},"dead",home)>0,!attacking);
    for(const flag of ["pickReturn","fumbleReturn","returning"])
      assert.equal(cheer({...g,[flag]:true},"live",home)>0,attacking);
    assert.equal(cheer({...g,msg:"FIRST DOWN!",firstDown:{gain:20}},"dead",home)>0,attacking);
    for(const key of ["loose","flight"]) assert.equal(cheer({...g,[key]:true},"live",home),0);
    for(const phase of ["ready","airKick","call","break"]) assert.equal(cheer(g,phase,home,1),0);
  }
}
console.log("Home and visiting crowd reactions passed");

const stadium = require("node:fs").readFileSync("stadium.js","utf8");
const phase = require("node:vm").runInNewContext(
  stadium.slice(stadium.indexOf("function crowdPhase("),stadium.indexOf("function stands("))+"\ncrowdPhase",
  {dir,homeCheer:cheer}
);
for (const home of [0,1]) {
  const game={age:10,off:home,msg:"TOUCHDOWN!",snapX:400,carrier:{x:400+160*dir(home)}};
  for (const state of ["dead","live"]) {
    assert(phase(game,state,12,home)>=4);
    assert(phase(game,state,12,1-home)<4);
  }
  assert(phase({...game,age:120},"dead",12,home)<4);
  assert(phase({...game,msg:"SACK!"},"dead",12,1-home)>=4);
}

// Exercise the gain automation on the same looping sources through the PAT.
for (const home of [0,1]) {
  const gains=[];
  const ac={
    currentTime:0,
    createBuffer:()=>({duration:1,getChannelData:()=>new Float32Array(1)}),
    createBufferSource:()=>({connect:g=>g,start(){},stop(){}}),
    createGain(){
      const events=[];
      gains.push(events);
      return {connect(){},gain:{setTargetAtTime:(...args)=>events.push(args)}};
    }
  };
  const g={off:home,kicker:home,msg:"TOUCHDOWN!",age:0,kind:"scrimmage"};
  const env={dir,ac,g,mode:"dead",homeSide:()=>home,atob:()=>"",sound:true,
    crowdAudio:{},document:{hidden:false},overlay:"",readSetting:()=>100,$:()=>({})};
  const crowd=require("node:vm").runInNewContext(
    require("node:fs").readFileSync("crowd-player.js","utf8")+"\ncreateStadiumCrowd()",env);
  function advance(mode,age,seconds){
    env.mode=mode;g.age=age;ac.currentTime+=seconds;crowd.sync(false);
    return gains[1].at(-1);
  }
  crowd.react("runCrowd");
  assert.equal(advance("dead",0,0)[0],1);
  advance("dead",223,3.72);
  g.kind="pat";
  advance("kick",0,0.02);
  advance("kick",900,15);
  advance("airKick",140,2.34);
  assert(gains[1].every(([value])=>value>0.5));
  assert.equal(gains.length,2);
  g.msg="EXTRA POINT GOOD";env.mode="dead";crowd.react("goodCrowd");
  assert.equal(advance("dead",0,0)[0],1);
  const fade=advance("dead",120,2);
  assert.equal(fade[0],0);
  assert(fade[2]>=0.4);
  g.off=g.kicker=1-home;
  assert.equal(advance("kick",0,1)[0],0);
  assert.equal(advance("airKick",40,1)[0],0);
  g.msg="NO GOOD";
  assert(advance("dead",0,1)[0]>0);
  assert(advance("dead",100,2)[2]>=0.4);
  g.off=g.kicker=home;
  advance("airKick",20,1);
  assert.equal(advance("dead",0,1)[0],0);
}
console.log("Continuous home PAT audio, made and missed kicks, and cheer fades passed");
const pickReaction = require("node:vm").runInNewContext(
  require("node:fs").readFileSync("crowd-player.js","utf8")+"\ncrowdReaction",{dir}
);
for (const home of [0,1]) {
  const away=1-home;
  for (const side of [home,away]) {
    assert.equal(pickReaction({moment:{side}},"live",home,"wowCrowd"), side===home?"wow":"gasp");
  }
  const game={off:away,score:[14,14],q:4,time:300,msg:"TOUCHDOWN!"};
  game.score[away]+=6;
  const cue=(name="passCrowd",phase="dead")=>pickReaction(game,phase,home,name);
  assert.equal(cue(),"awayTD");
  game.time=0;
  assert.equal(cue("runCrowd"),"awayWinner");
  game.score[away]+=7;
  assert.equal(cue(),"awayTD");
  game.q=5;game.score[away]-=7;
  assert.equal(cue(),"awayWinner");
  game.off=home;
  assert.equal(cue(),null);
  game.msg="NO GOOD";game.kind="fg";game.kicker=home;
  assert.equal(cue("whistle"),"missedFG");
  game.kicker=away;
  assert.equal(cue("whistle"),null);
  game.pickReturn=true;
  assert.equal(cue("interception","live"),null);
  game.off=away;
  assert.equal(cue("interception","live"),"awayPick");
  game.pickReturn=false;
  assert.equal(cue("interception","live"),null);
  game.msg="FIRST DOWN!";game.firstDown={gain:24};
  assert.equal(cue(),null);
  game.firstDown.gain++;
  assert.equal(cue(),"awayGain");
  game.firstDown=null;game.msg="RETURN  25 YDS";game.snapX=400;game.carrier={x:400+dir(away)*200};
  assert.equal(cue("runCrowd"),"awayGain");
}
const audio=require("./crowd.cjs");
for(const key of ["awayTD","awayWinner","awayPick","awayGain","missedFG","wow","gasp"]){
  const raw=Buffer.from(audio[key],"base64");
  const rms=b=>Math.sqrt(b.reduce((v,x)=>v+((x-128)/127)**4,0)/b.length);
  assert(rms(raw.subarray(0,audio.rate))>0.03,key);
  assert(rms(raw.subarray(-audio.rate/5))<0.001,key);
}
console.log("All seven crowd reactions and fade tails passed");
