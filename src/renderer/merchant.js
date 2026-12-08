let merchantRoom = null;

function openMerchant(shop) {
  merchantRoom = { shop, tab:shop === "shop" ? "sellTab" : "buy", selected:null, quantity:1 };
  renderCamp();
  document.getElementById("merchant-back").focus();
}

function renderMerchant(perform, workshop) {
  const room = merchantRoom, { shop, tab } = room;
  const e = state.expedition, stock = e.camp.stock, gold = state.wallet.gold;
  const registered = Boolean(state.character.identity);
  const label = (key,values) => textHtml("camp."+key,values);
  const tabs = shop === "forge" ? ["buy","sellTab","workbench"] : ["buy","sellTab"];
  const wares = shop === "shop" ? e.rewards.filter(w=>!w.firstClear) : e.wares.filter(w => (w.slot === "fashion") === (shop === "tailor"));
  const owned = w => shop === "shop" || w.slot === "fashion" ? e.unlocked.includes(w.id) : e.gear.owned.includes(w.id);
  const name = key => shop==="shop" && tab==="buy" ? escapeHtml(itemName({id:key})) : label(key);
  const materials = Object.keys(e.prices).filter(k => stock[k] > 0);
  const w = wares.find(w => w.id === room.selected) || wares[0];
  const material = materials.includes(room.selected) ? room.selected : materials[0];
  const fitting = shop === "tailor" && tab === "buy" && room.selected === w.id;
  const row = (key,art,sub,value,selected) => `<button class="merchant-row" data-pick="${key}" aria-pressed="${selected}">${art}<span><strong>${name(key)}</strong><small>${sub}</small></span><b>${value}</b></button>`;
  const img = src => `<img src="${src}" alt="">`;
  const oldList = appRoot.querySelector(".merchant-list");
  const scroll = oldList?.dataset.tab === tab ? oldList.scrollTop : 0;
  let list = "", footer = "", submit = null, disabled = !registered;
  if (tab === "buy") {
    for (const item of wares) {
      const sub = shop==="shop" ? textHtml(e.adventure.cleared[7]?"loot.title":"loot.shopLocked") : item.slot === "fashion" ? label("fashion") : textHtml("hero."+(item.slot==="weapon"?"strength":"vitality"))+" +"+item.bonus;
      const price = owned(item) ? label("owned") : item.price+" G";
      list += row(item.id,img(shop==="shop"?e.thumbnails[item.id]:state.itemThumbnails[item.art]),sub,price+(!owned(item)&&gold<item.price ? "<small>"+label("shortGold",{n:item.price-gold})+"</small>" : ""),item.id===w.id);
    }
    const equipped = e.gear[w.slot] === w.id;
    const action = !owned(w) ? "shopBuy" : equipped ? "stowMetal" : "equipMetal";
    disabled ||= (shop==="shop" && !e.adventure.cleared[7]) || (owned(w) ? shop==="shop" || w.slot==="fashion" : gold<w.price);
    const caption = !owned(w) ? label("buy")+" · "+w.price+" G" : shop==="shop" || w.slot==="fashion" ? label("owned") : equipped ? label(w.slot==="weapon"?"restoreWeapon":"stow") : label("equip");
    footer = `<strong>${name(w.id)}</strong><button class="primary-button" data-trade ${disabled?"disabled":""}>${caption}</button>`;
    submit = shop === "shop" ? () => companionAction(async () => {
      state = await api.buyAdventureItem(w.id);
      if (currentView()==="companion") { renderCamp(); companionNotice(text("loot.purchased")); }
    }) : () => perform(action,action==="stowMetal" ? w.slot : w.id);
  } else if (tab === "sellTab") {
    for (const k of materials) list += row(k,`<i class="ore ore-${k}" aria-hidden="true"></i>`,label("owned")+" ×"+stock[k],label("unitPrice",{n:e.prices[k]}),material===k);
    if (!material) list = `<p>${label("emptyStock")}</p>`;
    else {
      room.quantity = Math.min(stock[material],Math.max(1,room.quantity));
      const n = room.quantity, gain = n*e.prices[material];
      footer = `<div class="sale-stepper"><label for="sale-count">${label("quantity")}</label><button data-step="-1" aria-label="${label("less")}" ${n===1?"disabled":""}>−</button><input id="sale-count" type="number" min="1" max="${stock[material]}" step="1" value="${n}"><button data-step="1" aria-label="${label("more")}" ${n===stock[material]?"disabled":""}>+</button></div>
        <span id="sale-total">${gold} → ${gold+gain} G</span><button class="primary-button" data-trade ${disabled||gold+gain>999999999?"disabled":""}>${label("sellFor",{n:gain})}</button>`;
      submit = () => perform("sell",{material,quantity:room.quantity});
    }
    if (shop==="shop" && e.surplus.gold) list += `<div class="camp-row"><small>${materials.filter(k=>e.surplus.bag[k]).map(k=>label(k)+" ×"+e.surplus.bag[k]).join(" · ")}</small><button data-camp-action="surplus" ${!registered||gold+e.surplus.gold>999999999?"disabled":""}>${label("surplus")} · ${e.surplus.gold} G</button></div>`;
  } else list = workshop();
  const dialog = tab==="sellTab" && shop!=="shop" ? "sellHello" : shop+"Hello";
  appRoot.innerHTML = `<section class="merchant-room camp-page" data-room="${shop}" data-camp-panel="${e.camp.revision}">
    <header class="merchant-heading"><button id="merchant-back">‹ ${label("backTown")}</button><h1>${label(shop)}</h1></header>
    <div class="merchant-stage"><img class="merchant-player" ${fitting?'data-shop-fitting':'data-canonical-hero'} alt="${textHtml("custom.previewAlt")}">${fitting?`<small>${label("fitting")}</small>`:""}</div>
    <p class="merchant-dialogue">${label(dialog)}</p>
    <nav class="merchant-tabs" aria-label="${label(shop)}">${tabs.map(t=>`<button data-counter="${t}" aria-pressed="${tab===t}">${label(t)}</button>`).join("")}</nav>
    <div class="merchant-list" data-tab="${tab}">${list}</div>
    ${footer?`<footer class="merchant-footer">${footer}</footer>`:""}
    <div id="companion-notice" role="status">${e.saveError?textHtml("loot.saveFailed"):escapeHtml(companionToast)}</div></section>`;
  appRoot.querySelector(".merchant-list").scrollTop = scroll;
  const redraw = (selector) => { renderCamp(); appRoot.querySelector(selector)?.focus({preventScroll:true}); };
  document.getElementById("merchant-back").onclick = () => { merchantRoom = null; redraw(`[data-shop="${shop}"]`); };
  for (const b of appRoot.querySelectorAll("[data-counter]")) b.onclick = () => {
    Object.assign(room,{tab:b.dataset.counter,selected:null,quantity:1});
    redraw(`[data-counter="${room.tab}"]`);
  };
  for (const b of appRoot.querySelectorAll("[data-pick]")) b.onclick = () => {
    room.selected = b.dataset.pick; room.quantity = 1; redraw(`[data-pick="${room.selected}"]`);
  };
  const trade = appRoot.querySelector("[data-trade]");
  if (trade) trade.onclick = submit;
  const count = document.getElementById("sale-count");
  if (count) count.oninput = () => {
    const n=count.valueAsNumber, valid=Number.isSafeInteger(n)&&n>=1&&n<=stock[material];
    const gain=n*e.prices[material];
    if (valid) room.quantity=n;
    appRoot.querySelector('[data-step="-1"]').disabled=valid && n===1;
    appRoot.querySelector('[data-step="1"]').disabled=valid && n===stock[material];
    trade.disabled=!registered||!valid||gold+gain>999999999;
    trade.textContent=valid ? text("camp.sellFor",{n:gain}) : text("camp.sellTab");
    document.getElementById("sale-total").textContent=valid ? gold+" → "+(gold+gain)+" G" : "";
  };
  for (const b of appRoot.querySelectorAll("[data-step]")) b.onclick=()=>{
    count.value=Math.min(stock[material],Math.max(1,room.quantity+Number(b.dataset.step)));
    count.dispatchEvent(new Event("input"));
  };
  for (const b of appRoot.querySelectorAll("[data-camp-action]")) b.onclick = () => perform(b.dataset.campAction,b.dataset.value);
  if (fitting) startPreviewAnimation(appRoot.querySelector("[data-shop-fitting]"),()=>({...state.character,equipped:{...state.character.equipped,clothes:w.id}}));
  else paintCanonicalHero();
}
