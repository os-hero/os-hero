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
  write("progression.json",p);
  Notification.isSupported = () => true;
  Notification.prototype.show = function () { lastNotification=this; delivered++; };
}
async function run({ js, wait, check, scenario, profile, panel }) {
  const get = () => js("window.osHeroApi.getState()");
  await js("navigateTray('settings')");
  check("end notification defaults on",await js("document.getElementById('camp-notify').checked"));
  if (scenario === "camp-off") {
    await js("document.getElementById('camp-notify').click()"); await wait(150);
    check("notification preference persists",JSON.parse(fs.readFileSync(path.join(profile,"settings.json"))).expeditionNotifications===false);
  }
  await js("navigateTray('companion')");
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
  await js("document.querySelector('.camp-forge').open=true;document.querySelector('[data-camp-action=upgrade]').click()");
  await wait(200);
  check("forge charges confirmed stock", (await get()).expedition.camp.rank===1 && (await get()).expedition.camp.stock.core===0);
  check("no notification replay after town action",delivered===(scenario==="camp-off"?0:1));
  await js("document.getElementById('camp-stage').value='1';document.getElementById('camp-stage').dispatchEvent(new Event('change'))");
  await wait(150); await js("document.getElementById('camp-toggle').click()"); await wait(150);
  check("new field requires manual departure",(await get()).expedition.camp.field && (await get()).expedition.adventure.stage===1);
  await js("document.querySelector('[data-camp-action=return]').click()"); await wait(150);
  check("manual return is silent",!(await get()).expedition.camp.field && delivered===(scenario==="camp-off"?0:1));
}
module.exports={prepare,run};
