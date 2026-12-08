const fs = require("node:fs"), path = require("node:path");
const { Notification } = require("electron");
const P = require("../src/shared/progression");
const { migrateCamp } = require("../src/shared/camp");
let delivered = 0, lastNotification;
function prepare({ write, base, scenario }) {
  write("character.json", { ...base, identity: { id: "12345678-1234-1234-1234-123456789abc", name: "Momo", registeredAt: new Date().toISOString() } });
  const p = P.changeProgression(migrateCamp(P.createProgression({gold:17},null,42)), "start");
  p.expedition.runIntent = p.expedition.running = false;
  p.expedition.adventure.counts[0] = 4; p.expedition.camp.bag.scrap = 4;
  if (scenario === "camp-defeat") {
    const a=p.expedition.adventure;
    a.stage=a.unlocked=7; a.counts[7]=4; a.counts[0]=0;
  }
  p.expedition.adventure.elapsedMs = P.battleState(p.expedition.adventure,p.expedition.camp).remainingMs - 500;
  if (scenario === "camp-market") {
    p.expedition.camp.field = false; p.expedition.camp.bag.scrap = 0;
    p.expedition.camp.stock = {scrap:20,core:4,dust:12};
    p.expedition.adventure.counts[0] = p.expedition.adventure.elapsedMs = 0;
    p.wallet.gold = 120;
  }
  write("progression.json",p);
  Notification.isSupported = () => true;
  Notification.prototype.show = function () { lastNotification=this; delivered++; };
}
async function run({ js, wait, check, scenario, profile, panel, capture }) {
  const get = () => js("window.osHeroApi.getState()");
  const questPath = path.join(profile,"quests.json"), archived = fs.readFileSync(questPath,"utf8");
  await js("navigateTray('settings')");
  check("end notification defaults on",await js("document.getElementById('camp-notify').checked"));
  if (scenario === "camp-off") {
    await js("document.getElementById('camp-notify').click()"); await wait(150);
    check("notification preference persists",JSON.parse(fs.readFileSync(path.join(profile,"settings.json"))).expeditionNotifications===false);
  }
  await js("navigateTray('companion')");
  if (scenario === "camp-market") {
    const click = async selector => { await js(`document.querySelector(${JSON.stringify(selector)}).click()`); await wait(140); };
    await capture(panel,"town-square.png");
    await click("[data-shop=forge]");
    await click("[data-pick=ironMail]");
    await capture(panel,"merchant-forge.png");
    await click("[data-trade]");
    await click("[data-trade]");
    await click("[data-counter=workbench]");
    await click("[data-camp-action=upgradeArmor]");
    await click("[data-camp-action=etchRune][data-value=armor]");
    let now = await get();
    check("metal purchase, forging and rune affect real vitality",now.wallet.gold===100 && now.expedition.battle.stats.vitality===15);
    await click("[data-camp-action=socket][data-value=armor]");
    await click("[data-camp-action=enchant][data-value=armor]");
    now=await get();
    check("gem and enchant change derived stats",now.expedition.battle.stats.dexterity===7 && now.expedition.battle.stats.luck===6);
    const armor = now.hero.frames;
    await click("#merchant-back");
    await click("[data-shop=tailor]"); await click("[data-pick=linen_coat]");
    check("try-on renders without purchasing or changing equipment", await js("document.querySelector('[data-shop-fitting]').naturalWidth>0 && !state.expedition.unlocked.includes('linen_coat') && state.character.equipped.clothes !== 'linen_coat'"));
    await capture(panel,"merchant-tailor.png");
    await click("[data-trade]");
    await js("window.osHeroApi.updateEquipment({action:'equip',itemId:'linen_coat'})");
    now = await get();
    check("fabric overrides metal in every frame without combat effect",now.hero.frames.every((f,i)=>f!==armor[i]) && now.expedition.battle.stats.vitality===15);
    await js("window.osHeroApi.updateEquipment({action:'unequip',slot:'clothes'})");
    now = await get();
    check("clearing fashion restores identical armor frames", JSON.stringify(armor)===JSON.stringify(now.hero.frames));
    await click("[data-counter=sellTab]");
    await click("[data-pick=scrap]");
    const before=await get();
    await click("[data-step='1']"); await click("[data-step='1']");
    await capture(panel,"merchant-sale.png");
    await click("[data-trade]");
    now=await get();
    check("selling three scrap charges stock once and credits six gold",now.wallet.gold===before.wallet.gold+6 && now.expedition.camp.stock.scrap===before.expedition.camp.stock.scrap-3);
    await click("#merchant-back");
    for (const width of [760,390,320]) {
      panel.setSize(width,600); await wait(100);
      for (const shop of ["forge","tailor","shop"]) {
        await click("[data-shop="+shop+"]");
        check("shop fits "+width+" "+shop, await js("appRoot.scrollWidth<=appRoot.clientWidth+1"));
        if (shop==="shop") {
          await click("[data-counter=buy]");
          check("general store respects field unlock at "+width, await js("document.querySelector('[data-trade]').disabled && document.querySelector('.merchant-list').textContent.includes(text('loot.shopLocked'))"));
        }
        check("trade stays inside panel at "+width+" "+shop,await js("(()=>{const b=document.querySelector('[data-trade]').getBoundingClientRect();return b.left>=0 && b.right<=innerWidth && b.bottom<=innerHeight})()"));
        await click("#merchant-back");
      }
    }
    return;
  }
  check("outfit locked while paused in field",await js("window.osHeroApi.setHairColor(null).then(()=>false,()=>true)"));
  await js("document.getElementById('camp-toggle').click()");
  if (scenario === "camp-defeat") {
    await js("navigateTray('settings')"); panel.hide();
  }
  await wait(2200);
  const s=await get();
  if (scenario === "camp-defeat") {
    check("defeat settles while popup hidden", !s.expedition.camp.field && s.expedition.camp.receipt.reason==="defeat" && s.expedition.camp.stock.scrap===4 && s.wallet.gold===17);
    check("defeat notifies once without stealing focus", delivered===1 && !panel.isVisible());
    lastNotification.emit("click"); await wait(200);
    check("notification opens the town receipt",panel.isVisible() && await js("currentView()==='companion' && Boolean(document.querySelector('.camp-receipt'))"));
    panel.setSize(320,600);
    for (let stage=0; stage<8; stage++) {
      await js(`document.getElementById("camp-stage").value="${stage}";document.getElementById("camp-stage").dispatchEvent(new Event("change"))`);
      await wait(100);
      check("field preview "+(stage+1)+" matches selected stage at compact width", await js(`(async()=>{
        const img=document.getElementById("camp-creature"), landscape=document.querySelector(".field-landscape");
        await Promise.all([img.decode(),landscape.decode()]);
        const region=state.expedition.destinations[${stage}];
        return state.expedition.adventure.stage===${stage} && img.src.endsWith("/"+region.id+".png")
          && document.querySelector(".camp-foe strong").textContent===text("field."+region.id+".normal")
          && landscape.src.endsWith("/"+region.background+".png")
          && appRoot.scrollWidth<=appRoot.clientWidth+1;
      })()`));
    }
    return;
  }
  check("clear returns once without gold", !s.expedition.camp.field && !s.expedition.running && !s.expedition.runIntent && s.wallet.gold===17 && s.expedition.camp.stock.core===1 && s.expedition.camp.stock.scrap===4);
  check("notification dispatch respects switch",delivered===(scenario==="camp-off"?0:1));
  await js("document.querySelector('[data-shop=forge]').click();document.querySelector('[data-counter=workbench]').click();document.querySelector('[data-camp-action=upgrade]').click()");
  await wait(200);
  check("forge charges confirmed stock", (await get()).expedition.camp.rank===1 && (await get()).expedition.camp.stock.core===0);
  await js("document.querySelector('#merchant-back').click();document.querySelector('[data-shop=tailor]').click();document.querySelector('[data-pick=linen_coat]').click();document.querySelector('[data-trade]').click()");
  await wait(200);
  check("tailor sells once and keeps shop open", (await get()).wallet.gold === 5 && (await get()).items.some(i=>i.id==="linen_coat") && await js("!!document.querySelector('[data-room=tailor]')"));
  await js("document.querySelector('#merchant-back').click()");
  check("town hero uses transparent canonical frames", await js("document.querySelector('.town-hero').src === state.hero.frames[Number(document.querySelector('.town-hero').dataset.heroFrame)]"));
  check("legacy quests archived, not exposed", archived===fs.readFileSync(questPath,"utf8") && !s.quests && await js("!window.osHeroApi.saveQuest && !document.getElementById('adventure-quests')"));
  check("no notification replay after town action",delivered===(scenario==="camp-off"?0:1));
  await js("document.getElementById('camp-stage').value='1';document.getElementById('camp-stage').dispatchEvent(new Event('change'))");
  await wait(150); await js("document.getElementById('camp-toggle').click()"); await wait(150);
  check("new field requires manual departure",(await get()).expedition.camp.field && (await get()).expedition.adventure.stage===1);
  await js("document.querySelector('[data-camp-action=return]').click()"); await wait(150);
  check("manual return is silent",!(await get()).expedition.camp.field && delivered===(scenario==="camp-off"?0:1));
}
module.exports={prepare,run};
