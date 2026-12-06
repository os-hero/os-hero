const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const { PNG } = require("pngjs");
const { fields, fieldMessages } = require("../src/shared/fields");
const { migrateCamp } = require("../src/shared/camp");
const P = require("../src/shared/progression");
const assets=path.join(__dirname,"../public/assets");
const fresh=()=>migrateCamp(P.createProgression({gold:0},null,42));

test("eight destinations each resolve distinct native pixel art and translated encounter information",()=>{
  assert.equal(fields.length,8);
  const art=new Set(), backgrounds=new Set();
  for(const f of fields){
    backgrounds.add(f.background);
    assert.ok(fs.existsSync(path.join(assets,"backgrounds",f.background+".png")));
    for(const suffix of ["","-final"]){
      const png=PNG.sync.read(fs.readFileSync(path.join(assets,"fields",f.id+suffix+".png")));
      assert.deepEqual([png.width,png.height],[24,24]);
      assert.ok(png.data.some(n=>n!==0)); art.add(png.data.toString("base64"));
    }
    for(const locale of ["ko","en","zh-CN"]) for(const key of ["name","normal","final","tip"])
      assert.ok(fieldMessages(locale)["field."+f.id+"."+key]);
  }
  assert.equal(art.size,16); assert.equal(backgrounds.size,8);
});

test("terrain traits affect actual damage or timing, including telegraph and guard boundaries",()=>{
  const p=fresh(), a=p.expedition.adventure,c=p.expedition.camp;
  const battle=(stage,elapsedMs=0,stance="swift")=>P.battleState({...a,stage,elapsedMs},{...c,stance});
  assert.ok(battle(1).enemy.attackMs<battle(0).enemy.attackMs);
  assert.equal(battle(2,4500).enemy.hp-battle(2,4500).enemyHp,6);
  assert.equal(battle(4).remainingMs,12*5310);
  assert.equal(battle(5,37000).windup,true);
  assert.equal(battle(5,40000).windup,false);
  assert.equal(battle(5,40000,"guard").hp-battle(5,40000).hp,4);
  assert.ok(battle(6).enemy.attackMs<battle(2).enemy.attackMs);
  assert.equal(battle(7,30000,"guard").hp-battle(7,30000).hp,5);
  for(let i=1;i<8;i++){
    assert.ok(battle(i).enemy.hp>battle(i-1).enemy.hp);
    assert.ok(battle(i).enemy.attack>battle(i-1).enemy.attack);
  }
});

test("a fresh hero can clear all eight fields sequentially without requiring rare drops or combat gold",()=>{
  let p=P.changeProgression(fresh(),"stance","guard");
  for(let i=0;i<8;i++){
    assert.equal(p.expedition.adventure.unlocked,i);
    if(i<7) assert.throws(()=>P.changeProgression(p,"stage",i+1));
    p=P.changeProgression(P.changeProgression(p,"stage",i),"start");
    for(let t=0;p.expedition.running && t<500;t++) p=P.advanceProgression(p,10000);
    const receipt=p.expedition.camp.receipt;
    assert.equal(receipt.reason,"clear"); assert.equal(receipt.stage,i);
    assert.ok(receipt.bag[fields[i].material]>=4); assert.equal(receipt.bag.core,1);
    assert.equal(p.wallet.gold,0); assert.equal(p.expedition.camp.field,false);
    if(!i)p=P.changeProgression(p,"upgrade");
  }
  assert.equal(p.expedition.adventure.victories,40);
  assert.ok(p.expedition.unlocked.includes("meadow_badge"));
});
