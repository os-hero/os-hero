let registrationBusy = false;
let registrationError = "";

function heroScene(id = "character-preview") {
  return `<div class="hero-scene"><img id="${id}" alt="${textHtml("custom.previewAlt")}" /></div>`;
}

function hairColorOptions(selected) {
  return `<div class="hair-colors" role="group" aria-label="${textHtml("custom.hairColor")}">
    <button class="original-color ${selected === null ? "active" : ""}" data-hair-color="" aria-pressed="${selected === null}">${textHtml("custom.originalHairColor")}</button>
    ${state.hairColors.map((color, i) => `<button class="hair-color ${color === selected ? "active" : ""}" data-hair-color="${color}" title="${textHtml(`hairColor.${i}`)}" aria-label="${textHtml(`hairColor.${i}`)}" aria-pressed="${color === selected}"></button>`).join("")}</div>`;
}

function colorHairButtons(root, onSelect) {
  root.querySelectorAll("[data-hair-color]").forEach(button => {
    if (button.dataset.hairColor) button.style.setProperty("--hair-color", button.dataset.hairColor);
    button.onclick = () => onSelect(button.dataset.hairColor || null);
  });
}

function heroDate(value) {
  return new Date(value).toLocaleDateString(languageLocale(), { year: "numeric", month: "2-digit", day: "2-digit" });
}

function heroBaseDetails(draft) {
  return `<dl class="hero-confirm-details"><dt>${textHtml("custom.gender")}</dt><dd>${escapeHtml(genderName({ id: draft.gender }))}</dd>
    <dt>${textHtml("custom.bodyColor")}</dt><dd>${escapeHtml(draft.bodyColor)}</dd>
    <dt>${textHtml("custom.eyeType")}</dt><dd>${escapeHtml(eyeName({ id: draft.eyeType }))}</dd>
    <dt>${textHtml("custom.hair")}</dt><dd>${draft.equipped.hair ? escapeHtml(itemName({ id: draft.equipped.hair })) : textHtml("custom.noHair")}</dd></dl>`;
}

function renderHeroView() {
  if (state.character.identity) return renderHeroProfile();
  const existing = state.heroRegistrationMode !== "create";
  const registration = trayUi.registration ||= { name: "", confirm: false };
  if (existing) { customizationDraft = null; customizationHairDirty = false; delete trayUi.formValues.customization; }
  const draft = customizationDraft ||= { ...state.character, equipped: { ...state.character.equipped } };
  draft.equipped = { ...state.character.equipped, hair: customizationHairDirty ? draft.equipped.hair : state.character.equipped.hair };
  const confirm = registration.confirm;
  appRoot.innerHTML = `<div class="hero-page" aria-busy="${registrationBusy}">
    <div class="title-row"><h1 class="window-title">${textHtml(confirm ? "hero.confirmTitle" : "hero.register")}</h1><span>${confirm ? 2 : 1} / 2</span></div>
    <div class="hero-columns"><section class="hero-portrait">${heroScene()}<h2 id="hero-preview-name">${escapeHtml(registration.name || text("hero.defaultName"))}</h2><p>${textHtml("hero.preview")}</p></section>
      <section class="hero-fields">
      ${confirm ? `<dl class="hero-confirm-details"><dt>${textHtml("hero.name")}</dt><dd>${escapeHtml(registration.name)}</dd></dl>${heroBaseDetails(draft)}<p class="hero-confirm-note">${textHtml("hero.confirmNote")}</p>` : `
      <label class="hero-field" for="hero-name"><strong>${textHtml("hero.name")}</strong><input id="hero-name" maxlength="24" autocomplete="off" value="${escapeHtml(registration.name)}" /></label>
      ${existing ? `<p class="hero-confirm-note" id="hero-existing-note">${textHtml("hero.existingNote")}</p>${heroBaseDetails(draft)}` : `
      <div class="hero-field"><strong>${textHtml("custom.gender")}</strong><div class="segmented" id="gender-options">${state.genderOptions.map(option => `<button data-gender="${option.id}" class="choice-button ${draft.gender === option.id ? "active" : ""}" aria-pressed="${draft.gender === option.id}">${escapeHtml(genderName(option))}</button>`).join("")}</div></div>
      <div class="hero-field"><label for="body-color">${textHtml("custom.bodyColor")}</label><div class="color-row"><input id="body-color" class="hex-input" value="${escapeHtml(draft.bodyColor)}" maxlength="7" spellcheck="false" /><input id="body-color-picker" class="color-swatch" type="color" value="${draft.bodyColor}" aria-label="${textHtml("custom.bodyColorSwatch")}" /></div></div>
      <label class="hero-field" for="eye-type"><strong>${textHtml("custom.eyeType")}</strong><select id="eye-type">${state.eyeTypes.map(option => `<option value="${option.id}" ${draft.eyeType === option.id ? "selected" : ""}>${escapeHtml(eyeName(option))}</option>`).join("")}</select></label>
      <label class="hero-field" for="hair-style"><strong>${textHtml("custom.hair")}</strong><select id="hair-style"><option value="">${textHtml("custom.noHair")}</option>${state.items.filter(item => item.slot === "hair").map(item => `<option value="${item.id}" ${draft.equipped.hair === item.id ? "selected" : ""}>${escapeHtml(itemName(item))}</option>`).join("")}</select></label>
      <div class="hero-field"><strong>${textHtml("custom.hairColor")}</strong>${hairColorOptions(draft.hairColor)}</div>`}`}
      <p id="registration-error" class="error-text" role="alert">${escapeHtml(registrationError)}</p></section></div>
    <footer class="hero-footer"><button id="registration-back">${textHtml(confirm ? "hero.back" : "hero.later")}</button><span class="hero-lock-note">${textHtml("hero.lock")}</span><button id="save-button" class="primary-button" ${registrationBusy ? "disabled" : ""}>${textHtml(confirm ? "hero.confirm" : "hero.review")}${uiIcon("chevron-right")}</button></footer></div>`;
  const preview = document.getElementById("character-preview");
  startPreviewAnimation(preview, () => draft);
  const error = value => { registrationError = value; document.getElementById("registration-error").textContent = value; };
  const refresh = () => { updatePreview(preview, draft); persistTrayUi(); };
  if (!confirm) {
    document.getElementById("hero-name").oninput = event => {
      registration.name = event.target.value;
      document.getElementById("hero-preview-name").textContent = registration.name || text("hero.defaultName");
      error("");
    };
  }
  if (!confirm && !existing) {
    document.querySelectorAll("[data-gender]").forEach(button => button.onclick = () => { draft.gender = button.dataset.gender; renderHeroView(); persistTrayUi(); });
    document.getElementById("eye-type").onchange = event => { draft.eyeType = event.target.value; refresh(); };
    document.getElementById("hair-style").onchange = event => { draft.equipped.hair = event.target.value || null; customizationHairDirty = true; refresh(); };
    colorHairButtons(appRoot, color => { draft.hairColor = color; renderHeroView(); persistTrayUi(); });
    const color = document.getElementById("body-color");
    const picker = document.getElementById("body-color-picker");
    color.oninput = () => { const valid = isValidHexColor(color.value); document.getElementById("save-button").disabled = !valid || registrationBusy; if (valid) { draft.bodyColor = color.value.toUpperCase(); picker.value = draft.bodyColor; error(""); refresh(); } else error(text("custom.hexError")); };
    picker.oninput = () => { color.value = picker.value; color.dispatchEvent(new Event("input")); };
  }
  document.getElementById("registration-back").onclick = () => {
    if (registrationBusy) return;
    if (confirm) { registration.confirm = false; renderHeroView(); persistTrayUi(); }
    else navigateTray("inventory");
  };
  document.getElementById("save-button").onclick = async () => {
    if (registrationBusy) return;
    const name = registration.name.normalize("NFC").trim();
    if (!name || [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(name)].length > 12 || !/^[\p{L}\p{M}\p{N} ._-]+$/u.test(name)) return error(text("hero.nameError"));
    if (!isValidHexColor(document.getElementById("body-color")?.value || draft.bodyColor)) return error(text("custom.hexError"));
    registration.name = name;
    error("");
    if (!confirm) { registration.confirm = true; renderHeroView(); persistTrayUi(); return; }
    registrationBusy = true;
    document.getElementById("save-button").disabled = true;
    try {
      state = await api.registerHero(existing ? { name } : { name, gender: draft.gender, bodyColor: draft.bodyColor, eyeType: draft.eyeType, hair: draft.equipped.hair, hairColor: draft.hairColor });
      customizationDraft = null; customizationHairDirty = false; trayUi.registration = null;
      delete trayUi.formValues.customization;
      renderCurrentView(); persistTrayUi();
    } catch { error(text("hero.saveError")); }
    finally { registrationBusy = false; const button = document.getElementById("save-button"); if (button) button.disabled = false; }
  };
}

function renderHeroProfile() {
  const identity = state.character.identity;
  const battle = state.expedition.battle;
  const stats = battle.stats;
  const journal = state.expedition.adventure?.journal || [];
  appRoot.innerHTML = `<div class="hero-page"><h1 class="window-title">${textHtml("hero.nav")}</h1>
    <div class="hero-columns"><section class="hero-portrait">${heroScene()}<h2>${escapeHtml(identity.name)} <small>Lv. <span id="hero-level">${stats.level}</span></small></h2>
      <p>${textHtml(stats.level >= 10 ? "hero.master" : stats.level >= 3 ? "hero.explorer" : "hero.rookie")}</p><p>${textHtml("hero.registered")} ${escapeHtml(heroDate(identity.registeredAt))}</p></section>
      <section class="hero-stats"><h2>${textHtml("hero.stats")}</h2><dl>${["strength", "dexterity", "vitality", "luck"].map(key => `<div><dt>${textHtml(`hero.${key}`)}</dt><dd id="stat-${key}">${stats[key]}</dd><dd class="muted">${textHtml(`hero.${key}Hint`)}</dd></div>`).join("")}</dl>
      <div class="hero-xp"><strong>${textHtml("hero.xp")}</strong><span id="hero-xp-value">${stats.nextXp ? `${stats.xp} / ${stats.nextXp}` : textHtml("hero.levelMax")}</span></div><progress id="hero-xp" max="${stats.nextXp || 1}" value="${stats.nextXp ? stats.xp : 1}" aria-label="${textHtml("hero.xp")}"></progress></section></div>
      <section class="hero-journal"><h2>${textHtml("hero.journal")}</h2><ol>${[...journal].reverse().map(entry => `<li><time>${escapeHtml(heroDate(entry.at))}</time><span>${textHtml(entry.kind === "victory" ? "hero.win" : "hero.retreat", { stage: `1-${entry.stage + 1}` })}</span></li>`).join("")}<li><time>${escapeHtml(heroDate(identity.registeredAt))}</time><span>${textHtml("hero.firstMeeting", { name: identity.name })}</span></li></ol></section>
      <footer class="hero-footer"><button id="hero-inventory">${uiIcon("backpack")}${textHtml("tray.inventory")}</button><button id="hero-explore" class="primary-button">${textHtml("hero.toExpedition")}${uiIcon("chevron-right")}</button></footer></div>`;
  startPreviewAnimation(document.getElementById("character-preview"), () => state.character);
  document.getElementById("hero-inventory").onclick = () => navigateTray("inventory");
  document.getElementById("hero-explore").onclick = () => navigateTray("companion");
}

function renderAdventurePanel() { renderCamp(); }
function updateAdventureProgress() { if (state?.expedition?.camp) refreshCamp(); }

function openLootCollection() {
  trayUi.dialog = "loot";
  const dialog = prepareCompanionDialog(text("loot.title"));
  dialog.querySelector("#dialog-content").innerHTML = `<p id="loot-odds"></p><p id="loot-guarantee"></p><div class="loot-collection">${state.expedition.rewards.map(item => `<div class="loot-row"><img src="${state.expedition.thumbnails[item.id]}" alt="" /><div><strong>${escapeHtml(itemName(item))}</strong><small data-loot-description="${item.id}"></small></div><button data-loot-buy="${item.id}"></button></div>`).join("")}</div><p class="muted">${textHtml(state.expedition.camp ? "camp.duplicate" : "loot.duplicate")}</p><p id="loot-error" role="status"></p>`;
  dialog.querySelectorAll("[data-loot-buy]").forEach(button => button.onclick = async () => {
    if (companionBusy) return;
    companionBusy = true; updateLootCollection();
    try { state = await api.buyAdventureItem(button.dataset.lootBuy); document.getElementById("loot-error").textContent = text("loot.purchased"); }
    catch { document.getElementById("loot-error").textContent = text("hero.saveError"); }
    finally { companionBusy = false; updateLootCollection(); }
  });
  updateLootCollection(); dialog.showModal();
}

function updateLootCollection() {
  if (!document.getElementById("loot-odds")) return;
  const e = state.expedition;
  document.getElementById("loot-odds").textContent = text("loot.chance", { value: Math.round(e.rareRate * 10000) / 100 });
  document.getElementById("loot-guarantee").textContent = text("loot.pity", { value: e.pityLimit - e.adventure.pity });
  for (const item of e.rewards) {
    const owned = e.unlocked.includes(item.id), button = document.querySelector(`[data-loot-buy="${item.id}"]`);
    const purchasable = !item.firstClear && !e.camp?.field && e.adventure.cleared[7] && Boolean(state.character.identity);
    document.querySelector(`[data-loot-description="${item.id}"]`).textContent = text(item.firstClear ? "loot.firstClear" : owned ? "loot.owned" : "loot.individual", { value: Math.round(e.rareRate / Math.max(1, e.remainingPool) * 10000) / 100 });
    button.hidden = item.firstClear;
    button.disabled = owned || !purchasable || state.wallet.gold < item.price || companionBusy;
    button.textContent = text(owned ? "loot.owned" : !purchasable ? "loot.shopLocked" : state.wallet.gold < item.price ? "loot.shortGold" : "loot.buy", { value: item.price });
  }
}
