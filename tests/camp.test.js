const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const P = require("../src/shared/progression");
const { migrateCamp } = require("../src/shared/camp");
const { DROP_ITEMS } = require("../src/shared/loot");
const { AppStore } = require("../src/main/store");
const fresh = () => migrateCamp(P.createProgression({gold:17}, null, 42));
const cmd = P.changeProgression;
function nextEnemy(p) {
  let ms = P.battleState(p.expedition.adventure, p.expedition.camp).remainingMs;
  while (ms > 0) {
    const step = Math.min(ms, 10000);
    p = P.advanceProgression(p, step); ms -= step;
  }
  return P.validateProgression(p);
}
test("one departure clears exactly one field, settles its bag and does not mint gold", () => {
  let p = cmd(fresh(), "start");
  for (let i = 0; i < 5; i++) p = nextEnemy(p);
  const e = p.expedition, c = e.camp;
  assert.equal(c.receipt.reason,"clear"); assert.equal(c.field,false);
  assert.deepEqual(c.stock,{ scrap:4, core:1, dust:0 }); assert.deepEqual(c.receipt.bag,c.stock);
  assert.equal(e.adventure.unlocked,1); assert.equal(e.adventure.stage,0);
  assert.equal(e.running,false); assert.equal(e.runIntent,false);
  assert.equal(p.wallet.gold,17); assert.ok(e.adventure.xp > 0);
  assert.equal(P.advanceProgression(p,10000),p);
  assert.throws(()=>cmd(p,"return")); assert.equal(cmd(p,"upgrade").expedition.camp.rank,1);
});
test("paused sorties lock the shop and forge; withdrawing retains only earned loot", () => {
  const p = cmd(nextEnemy(cmd(fresh(),"start")),"pause");
  for (const [a,v] of [["stance","guard"],["upgrade"],["stage",0],["sell","scrap"],["surplus"],["craft"]]) assert.throws(()=>cmd(p,a,v));
  const q = cmd(p,"return");
  assert.equal(q.expedition.camp.stock.scrap,1); assert.equal(q.expedition.camp.receipt.reason,"withdraw");
  assert.equal(q.expedition.adventure.unlocked,0);
  const sold = cmd(q,"sell","scrap"); assert.equal(sold.wallet.gold,19); assert.throws(()=>cmd(sold,"sell","scrap"));
});
test("boss loss settles once and guarding changes real incoming damage", () => {
  let p = fresh(), a = p.expedition.adventure, c = p.expedition.camp;
  a.stage = a.unlocked = 7; a.counts[7] = 4; a.elapsedMs=36000;
  assert.ok(P.battleState(a,{...c,stance:"guard"}).hp > P.battleState(a,c).hp);
  p=cmd(p,"start"); p.expedition.camp.bag.scrap=2;
  const q=nextEnemy(p);
  assert.equal(q.expedition.camp.receipt.reason,"defeat"); assert.equal(q.expedition.camp.stock.scrap,2);
  assert.equal(q.expedition.adventure.stage,7); assert.equal(q.expedition.adventure.cleared[7],false);
  assert.equal(q.wallet.gold,17); assert.equal(q.expedition.runIntent,false);
});
test("rare overflow becomes material, surplus sale protects next recipe, crafts cannot repeat", () => {
  let p=fresh();
  p.expedition.unlocked.push(...DROP_ITEMS.map(i=>i.id)); p.expedition.adventure.pity=79;
  p=cmd(nextEnemy(cmd(p,"start")),"return"); assert.equal(p.expedition.camp.stock.dust,1); assert.equal(p.wallet.gold,17);
  p=fresh(); Object.assign(p.expedition.camp.stock,{scrap:6,core:2,dust:5});
  assert.throws(()=>cmd(p,"craft")); p.expedition.adventure.cleared[1]=true;
  p=cmd(p,"surplus"); assert.equal(p.wallet.gold,33); assert.deepEqual(p.expedition.camp.stock,{scrap:4,core:1,dust:4});
  p=cmd(cmd(p,"upgrade"),"craft");
  assert.equal(p.expedition.camp.rank,1); assert.ok(p.expedition.unlocked.includes("firefly_lantern"));
  assert.throws(()=>cmd(p,"craft")); assert.throws(()=>cmd(p,"upgrade"));
});
test("1.8 save is backed up once; restart does not duplicate or reset camp goods", t => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"oshero-camp-test-"));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const old=P.changeProgression(P.createProgression({gold:123},null,77),"start");
  old.expedition.adventure.counts[0]=2; old.expedition.adventure.pity=77;
  const raw=JSON.stringify(old), store=new AppStore(dir);
  fs.writeFileSync(path.join(dir,"progression.json"),raw);
  const p=store.loadProgression(1);
  assert.equal(p.expedition.camp.field,false); assert.equal(p.expedition.runIntent,false);
  assert.equal(p.expedition.adventure.counts[0],2); assert.equal(p.expedition.adventure.pity,77);
  assert.equal(p.wallet.gold,123); assert.deepEqual(p.expedition.unlocked,old.expedition.unlocked);
  const q=cmd(nextEnemy(cmd(p,"start")),"return"); store.saveProgression(q);
  assert.deepEqual(store.loadProgression(2),q);
  assert.equal(fs.readFileSync(path.join(dir,"backups/pre-basecamp/progression.json"),"utf8"),raw);
});
