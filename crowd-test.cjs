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
