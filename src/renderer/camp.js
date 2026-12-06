function renderCamp() {
  const e = state.expedition, c = e.camp, a = e.adventure, id = state.character.identity;
  if (appRoot.querySelector(".companion-dialog[open]")) { updateLootCollection(); return; }
  const label = k => textHtml("camp." + k);
  const field = c.field, cost = e.upgradeCost;
  const button = (action, title, disabled = false, value = "") =>
    `<button data-camp-action="${action}" data-value="${value}" ${disabled ? "disabled" : ""}>${title}</button>`;
  const goods = bag => Object.keys(e.prices).map(k => `${label(k)} ${bag[k]}`).join(" · ");
  const region = e.destinations[a.stage];
  const fieldText = k => textHtml("field."+region.id+"."+k);
  const destination = stage => `1-${stage + 1} · ${textHtml("field."+e.destinations[stage].id+".name")}`;
  const portrait = `<span class="field-habitat"><img class="field-landscape" src="../../public/assets/backgrounds/${region.background}.png" alt="" /><img id="camp-creature" src="../../public/assets/fields/${region.id}${field && e.battle.kind !== "normal" ? "-final" : ""}.png" alt="" /></span>`;
  const receipt = c.receipt;
  const expanded = [".camp-shop", ".camp-forge"].filter(k => appRoot.querySelector(k)?.open);
  appRoot.innerHTML = `<div class="hero-page camp-page" data-camp-panel="${c.revision}">
    <header class="title-row"><h1 class="window-title">${field ? destination(a.stage) : label("town")}</h1><span>${state.wallet.gold} G</span></header>
    <div class="camp-layout"><section class="camp-party">${heroScene("camp-hero")}
    <strong>${escapeHtml(id?.name || text("hero.defaultName"))} · Lv.${e.battle.stats.level}</strong>
    <span>${label("upgrade")} +${c.rank}</span>
    ${field ? '<progress id="camp-player-hp"></progress><span id="camp-player-value"></span>' : ""}
    <button id="adventure-profile">${textHtml("hero.nav")}</button>
    <div class="action-row"><button id="adventure-quests">${textHtml("companion.myQuests")}</button><button class="icon-button" id="companion-add" aria-label="${textHtml("companion.add")}" title="${textHtml("companion.add")}">${uiIcon("plus")}</button></div></section>
    <section class="camp-controls">${field ? `<div class="camp-foe">${portrait}<div><strong id="camp-enemy"></strong><small>${fieldText("tip")}</small></div></div>
      <progress id="camp-enemy-hp"></progress><span id="camp-enemy-value"></span>
      <strong id="camp-encounter"></strong><span id="camp-warning"></span>
      <h2>${label("bag")}</h2><span id="camp-bag"></span><button id="reward-change">${textHtml("loot.open")}</button>
      <div class="action-row"><button id="camp-toggle"></button>${button("return",label("withdraw"))}</div>` :
    `${receipt ? `<p class="camp-receipt" role="status"><strong>${label(receipt.reason)} · ${destination(receipt.stage)}</strong><br>${goods(receipt.bag)}${receipt.items?.length ? "<br>"+receipt.items.map(k=>escapeHtml(itemName({id:k}))).join(" · ") : ""}</p>` : ""}
    <label class="field-title" for="camp-stage">${textHtml("hero.stageChange")}</label><select id="camp-stage" ${!id ? "disabled" : ""}>
    ${Array.from({length:a.unlocked+1},(_,i)=>`<option value="${i}" ${i===a.stage?"selected":""}>${destination(i)}</option>`).join("")}</select>
    <div class="camp-foe">${portrait}<div><strong>${fieldText("normal")}</strong><small>${fieldText("tip")}</small></div></div>
    <small>${label("materials")}: ${label(region.material)} · ${label("core")}</small>
    <div class="segmented">${["swift","guard"].map(k=>`<button data-camp-action="stance" data-value="${k}" aria-pressed="${c.stance===k}" ${!id?"disabled":""}>${label(k)}</button>`).join("")}</div>
    <button id="camp-toggle" class="primary-button">${id ? label("depart") : textHtml("hero.registerFirst")}</button>
    <details class="camp-shop"><summary>${label("shop")} · ${label("stock")}</summary>
    ${Object.entries(e.prices).map(([k,price])=>`<div class="camp-row"><span>${label(k)} ×${c.stock[k]}</span>${button("sell",`${label("sell")} · ${price}G`,!id || !c.stock[k],k)}</div>`).join("")}
    ${e.surplus.gold ? `<div class="camp-row"><span>${goods(e.surplus.bag)}</span>${button("surplus",label("surplus")+" · "+e.surplus.gold+"G",!id)}</div>` : ""}
    <button id="reward-change">${textHtml("loot.open")}</button></details>
    <details class="camp-forge"><summary>${label("forge")} · +${c.rank}</summary>
    <div class="camp-row"><span>${c.rank === 5 ? label("max") : `${label("scrap")} ${c.stock.scrap}/${cost.scrap} · ${label("core")} ${c.stock.core}/${cost.core} · ${cost.gold}G`}</span>
    ${button("upgrade",label("upgrade"),!id||c.rank>=5||c.stock.scrap<cost.scrap||c.stock.core<cost.core||state.wallet.gold<cost.gold)}</div>
    <div class="camp-row"><span>${label("diagram")} · ${label("dust")} ${c.stock.dust}/4</span>
    ${button("craft",label("craft"),!id||!a.cleared[1]||c.stock.dust<4||e.unlocked.includes("firefly_lantern"))}</div></details>`}</section></div>
    <p id="companion-notice" role="status">${e.saveError ? textHtml("loot.saveFailed") : escapeHtml(companionToast)}</p><dialog class="companion-dialog" id="companion-dialog"></dialog></div>`;
  for (const k of expanded) { const d = appRoot.querySelector(k); if (d) d.open = true; }
  startPreviewAnimation(document.getElementById("camp-hero"),()=>state.character);
  const perform = (action,value) => companionAction(async()=>{
    const revision = state.expedition.camp.revision;
    state.expedition = await api.expeditionAction({action,value,revision});
    state = await api.getState();
    if(currentView()==="companion") renderCamp();
  });
  document.getElementById("camp-toggle").onclick = () => id ? perform(state.expedition.running ? "pause":"start") : navigateTray("customization");
  document.getElementById("adventure-profile").onclick = () => navigateTray("customization");
  document.getElementById("adventure-quests").onclick = () => navigateTray("quests");
  document.getElementById("companion-add").onclick = openCompanionQuestForm;
  const stage = document.getElementById("camp-stage");
  if (stage) stage.onchange = () => companionAction(async()=>{state.expedition = await api.selectAdventureStage(Number(stage.value));renderCamp();});
  const loot = document.getElementById("reward-change");
  if (loot) loot.onclick = openLootCollection;
  appRoot.querySelectorAll("[data-camp-action]").forEach(b => b.onclick=()=>perform(b.dataset.campAction,b.dataset.value));
  refreshCamp();
  if (trayUi.dialog === "quest") openCompanionQuestForm();
  if (trayUi.dialog === "loot") openLootCollection();
}

function refreshCamp() {
  const e=state.expedition, c=e.camp, a=e.adventure, b=e.battle;
  const root=appRoot.querySelector("[data-camp-panel]");
  if (!root) return;
  if (root.dataset.campPanel!==String(c.revision)) return renderCamp();
  if (!c.field) {updateLootCollection();return;}
  const put=(k,s)=>{document.getElementById(k).textContent=s;};
  const prev=Number(root.dataset.enemyHp);
  for (const [key,hp,max] of [["player",b.hp,b.maxHp],["enemy",b.enemyHp,b.enemy.hp]]) {
    const bar=document.getElementById("camp-"+key+"-hp");bar.max=max;bar.value=hp;
    put("camp-"+key+"-value",`HP ${hp} / ${max}`);
  }
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduced && prev>b.enemyHp) {
    root.querySelector("#camp-creature").animate([{transform:"translateX(0)"},{transform:"translateX(4px)"},{transform:"translateX(0)"}],180);
    root.querySelector(".hero-scene").animate([{transform:"translateX(-2px)"},{transform:"translateX(4px)"},{transform:"translateX(0)"}],220);
  }
  root.dataset.enemyHp=b.enemyHp;
  const region = e.destinations[a.stage];
  const art = "../../public/assets/fields/"+region.id+(b.kind==="normal"?"":"-final")+".png";
  const sprite = document.getElementById("camp-creature");
  if (sprite.getAttribute("src") !== art) sprite.setAttribute("src",art);
  put("camp-enemy",text("field."+region.id+"."+(b.kind==="normal"?"normal":"final")));
  put("camp-encounter",text("loot.encounter",{value:a.counts[a.stage]+1}));
  put("camp-warning",text(!e.running?"hero.paused":b.windup?"camp.warn":b.guarded?"camp.blocked":"camp.enemy"));
  put("camp-bag",Object.entries(c.bag).map(([k,n])=>`${text("camp."+k)} ${n}`).join(" · "));
  put("camp-toggle",text(e.running?"hero.pause":"hero.start"));
  document.getElementById("camp-toggle").disabled = e.systemPaused;
}
