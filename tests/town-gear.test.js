const test = require("node:test"), assert = require("node:assert/strict");
const P = require("../src/shared/progression"), { migrateCamp } = require("../src/shared/camp");
const { visibleHero, etchRune } = require("../src/shared/townGear");
const { defaultCharacter } = require("../src/shared/catalog");
const { renderCharacterBuffer, renderTrayCharacterBuffer } = require("../src/main/pixelRenderer");
const cmd = P.changeProgression;
const fresh = () => migrateCamp(P.createProgression({gold:180}, null, 17));
test("material sales are atomic, quantity bounded and town only", () => {
  const p=fresh(), sale=quantity=>({material:"scrap",quantity});
  p.expedition.camp.stock.scrap=12;
  const sold=cmd(p,"sell",sale(3));
  assert.equal(sold.wallet.gold,186);
  assert.equal(sold.expedition.camp.stock.scrap,9);
  assert.equal(cmd(p,"sell","scrap").wallet.gold,182);
  for(const n of [0,-1,1.5,"3",13]) assert.throws(()=>cmd(p,"sell",sale(n)));
  assert.throws(()=>cmd(cmd(p,"start"),"sell",sale(1)));
  p.wallet.gold=999999998;
  assert.throws(()=>cmd(p,"sell",sale(1)));
  assert.equal(p.expedition.camp.stock.scrap,12);
});
test("purchases are atomic; only equipped metal changes stats", () => {
  let p = fresh(); p.expedition.camp.rank = 2;
  const stats = s => P.publicProgression(s).battle.stats;
  const base = stats(p);
  for (const id of ["linen_coat","ironMail","steelAxe"]) p = cmd(p,"shopBuy",id);
  assert.equal(p.wallet.gold,100); assert.deepEqual(stats(p),base);
  for (const id of ["ironMail", "linen_coat","typo"]) assert.throws(()=>cmd(p,"shopBuy",id));
  assert.throws(()=>cmd(p,"equipMetal","linen_coat"));
  assert.throws(()=>cmd(p,"equipMetal","steelPlate"));
  p=cmd(cmd(p,"equipMetal","ironMail"),"equipMetal","steelAxe");
  assert.equal(stats(p).vitality,base.vitality+2); assert.equal(stats(p).strength,base.strength+4);
  Object.assign(p.expedition.camp.stock,{scrap:50,core:20,dust:20});
  p=cmd(cmd(p,"upgradeArmor"),"etchRune","armor");
  assert.equal(stats(p).vitality,base.vitality+5);
  const field=cmd(cmd(p,"start"),"pause");
  for(const [a,v] of [["stowMetal","armor"],["shopBuy","silk_mantle"],["etchRune","armor"],["upgradeArmor"]]) assert.throws(()=>cmd(field,a,v));
  p=cmd(p,"stowMetal","armor"); assert.equal(stats(p).vitality,base.vitality);
  assert.deepEqual(P.validateProgression(JSON.parse(JSON.stringify(p))),p);
  const broken=structuredClone(p); broken.expedition.camp.gear.armor="steelPlate"; assert.throws(()=>P.validateProgression(broken));
});
test("gems and enchant amplification require equipped metal, persist on swap and stop at their caps",()=>{
  let p=cmd(cmd(fresh(),"shopBuy","ironBlade"),"equipMetal","ironBlade");
  Object.assign(p.expedition.camp.stock,{core:8,dust:20});
  const base=P.publicProgression(p).battle.stats;
  p=cmd(cmd(cmd(p,"socket","weapon"),"enchant","weapon"),"enchant","weapon");
  assert.equal(P.publicProgression(p).battle.stats.dexterity,base.dexterity+1);
  assert.equal(P.publicProgression(p).battle.stats.luck,base.luck+4);
  assert.throws(()=>cmd(p,"enchant","weapon")); assert.throws(()=>cmd(p,"socket","armor"));
  assert.throws(()=>cmd(p,"socket","weapon"));
  assert.equal(P.publicProgression(cmd(p,"stowMetal","weapon")).battle.stats.luck,base.luck);
  assert.throws(()=>cmd(cmd(p,"start"),"enchant","weapon"));
  assert.equal(P.validateProgression(p).expedition.camp.stock.core,3);
});
test("engraving failure progresses to a guarantee without spending past the cap",()=>{
  let p=cmd(cmd(fresh(),"shopBuy","ironMail"),"equipMetal","ironMail");
  Object.assign(p.expedition.camp.stock,{scrap:40,dust:40});
  for(const expected of [[1,0],[1,1],[1,2],[2,0],[2,1],[2,2],[3,0]]) {
    etchRune(p,"armor",()=>0.99);
    const r=p.expedition.camp.gear.runes.armor;
    assert.deepEqual([r.level,r.points],expected);
  }
  assert.equal(p.expedition.camp.stock.dust,26);
  assert.throws(()=>cmd(p,"etchRune","armor")); assert.equal(p.expedition.camp.stock.dust,26);
});
test("fashion overrides armor; clearing it reveals armor at every idle frame and tray scale",()=>{
  const p=cmd(cmd(fresh(),"shopBuy","ironMail"),"equipMetal","ironMail"), c=p.expedition.camp;
  const hero=defaultCharacter(), appearance=JSON.stringify(hero);
  for(const clothes of ["default_clothes","linen_coat","silk_mantle","princess_dress"]) {
    const draft={...hero,equipped:{...hero.equipped,clothes}};
    const expected={...hero,equipped:{...hero.equipped,clothes:clothes==="default_clothes"?"barbarian_armor":clothes}};
    const visible=visibleHero(draft,c);
    for(let f=0;f<4;f++) {
      assert.deepEqual(renderCharacterBuffer(visible,f,1),renderCharacterBuffer(expected,f,1));
      for(const scaleFactor of [1,2]) assert.deepEqual(renderTrayCharacterBuffer(visible,f,{platform:"darwin",scaleFactor}),renderTrayCharacterBuffer(expected,f,{platform:"darwin",scaleFactor}));
    }
  }
  assert.equal(JSON.stringify(hero),appearance);
});
