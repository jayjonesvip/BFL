// One personnel package. Routes and alignments use the same field units as
// the game (eight per yard), measured from the ball toward the opponent.
const plays = [];
const move = (x, y) => ["move", x, y];
const fly = [["move", 80, 0, "relative"], ["repeat", "last"]];
const block = [["protect"]];
function formation(side, gun) {
  // QB, RB, TE, wideouts, left tackle, center and right tackle.
  return [[gun ? -52 : -23, 0], gun ? [-58, -side * 20] : [-62, 0],
    [-13, side * 34], [-12,-65], [-12,65], [-9,-16], [-6,0], [-9,16]];
}
function run(id, name, lane, { pitch, gun, counter, delay } = {}) {
  const side = Math.sign(lane);
  const qb = [["snap", gun ? 1 : 0]];
  if (delay) qb.push(["wait", delay]);
  const back = [];
  if (counter) back.push(move(-49, -side * 12));
  if (pitch) {
    back.push(move(-48, side * 29));
    qb.push(["wait", 7], ["pitch", 1]);
  } else {
    if (gun) back.push(move(-53, 0));
    else back.push(move(-37, side * 5));
    qb.push(["give", 1]);
  }
  // The user gains control just before the hole. CPU runners follow the
  // designed lane to the line, then choose their own path downfield.
  back.push(["receive"], move(gun ? -30 : -22, lane), ["control"], move(6,lane), ["run"]);
  plays[id] = {name, formation:formation(side,gun), runner:2,
    routes:[qb,back,block,[move(24,-62),...block],[move(24,62),...block]]};
}
run(28,"INSIDE LEFT",-8);
run(8,"POWER RIGHT",10);
run(9,"OFF TACKLE L",-25);
run(18,"COUNTER L",-18,{counter:true});
run(1,"SWEEP RIGHT",47,{pitch:true});
run(0,"COUNTER R",20,{counter:true});
run(21,"PITCH LEFT",-48,{pitch:true});
run(30,"SHOTGUN DRAW",8,{gun:true,delay:10});

function pass(id,name,side,gun,readOrder,patterns,wait=46,fake=false) {
  const qb = [["snap",gun ? 1 : 0]];
  if (fake) qb.push(["fake",1]);
  qb.push(["drop",gun ? -60 : -43,0],["control"],["timing",wait,wait+42,195],
    ["reads",...readOrder.map((k,i) => [128,64,48,16][i] | k)]);
  const routes = patterns.map((path,i) => {
    if (!path) return block;
    const route = [["target",readOrder.indexOf(i+1)], ...path];
    if (path.at(-1)[0] !== "repeat") route.push(["wait",0]);
    return route;
  });
  plays[id]={name,formation:formation(side,gun),runner:0,routes:[qb,...routes]};
}
pass(38,"SCREEN LEFT",-1,false,[1,3,4],[
  [["wait",38],move(-18,-48)],null,fly,[move(72,65),move(115,14)]],24);
pass(44,"QUICK SLANTS",1,false,[3,4,2,1],[
  [move(-24,-42),move(10,-61)],[move(43,32),move(43,64)],
  [move(18,-65),move(100,-6)],[move(18,65),move(86,13)]],26);
pass(54,"TE SEAM",1,false,[2,4,3,1],[
  [move(-12,-38),move(30,-58)],[move(36,26),move(116,14)],
  [move(65,-65),move(46,-54)],fly]);
pass(33,"PLAY ACTION",-1,false,[4,2,3,1],[
  [move(-32,0),move(-16,49)],[move(30,-28),move(86,27)],
  fly,[move(84,65),move(152,6)]],56,true);
pass(50,"SHOTGUN DRIVE",-1,true,[3,2,4,1],[
  [move(-10,41),move(23,62)],[move(63,-29),move(63,36)],
  [move(25,-65),move(25,48)],fly],32);
pass(51,"CURL FLAT",1,false,[4,1,3],[
  [move(-15,40),move(12,65)],null,[move(83,-65),move(58,-47)],
  [move(88,65),move(60,43)]]);
pass(62,"DEEP CROSS",1,true,[4,3,2],[
  null,[move(38,35),move(38,66)],fly,[move(75,65),move(115,-40)]],58);
pass(56,"SHOTGUN BOMB",-1,true,[4,3,2,1],[
  [move(-20,44),move(26,56)],[move(42,-34),move(83,18)],fly,fly],66);
module.exports=plays;
