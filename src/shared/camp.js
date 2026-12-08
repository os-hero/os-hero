const { gearOf, validGear, tradeGear, etchRune, craftSlot } = require("./townGear");
const prices = Object.freeze({ scrap: 2, core: 8, dust: 4 });
const emptyBag = () => ({ scrap: 0, core: 0, dust: 0 });
const natural = n => Number.isSafeInteger(n) && n >= 0;
const validBag = bag => bag && Object.keys(prices).every(k => natural(bag[k]));

function migrateCamp(p) {
  if (p.schemaVersion === 2) return p;
  const next = structuredClone(p), e = next.expedition, a = e.adventure;
  next.schemaVersion = 2;
  e.running = e.runIntent = false;
  a.elapsedMs = a.restMs = 0;
  a.legacyBattle = null;
  e.camp = { field: false, run: 0, revision: 0, rank: 0, stance: "swift",
    stock: emptyBag(), bag: emptyBag(), items: [], receipt: null };
  return next;
}
function validateCamp(e) {
  const c = e.camp, r = c?.receipt;
  if (!c || typeof c.field !== "boolean" || !natural(c.run) || !natural(c.revision) ||
      (c.gear !== undefined && !validGear(c.gear)) || !natural(c.rank) || c.rank > 5 || !["swift","guard"].includes(c.stance) ||
      !validBag(c.stock) || !validBag(c.bag) || !Array.isArray(c.items) || !c.items.every(k => e.unlocked.includes(k)) || (!c.field && (e.running || e.runIntent || Object.values(c.bag).some(Boolean))) ||
      (r !== null && (!r || !natural(r.run) || r.run > c.run || !natural(r.stage) || r.stage > 7 ||
      !["clear","defeat","withdraw"].includes(r.reason) || !validBag(r.bag) || !Array.isArray(r.items) ||
      !r.items.every(id => e.unlocked.includes(id))))) throw new Error("Invalid camp ledger");
}
function finish(e, reason) {
  const c = e.camp, a = e.adventure;
  if (!c.field) throw new Error("Already in town");
  c.receipt = { run: c.run, stage: a.stage, reason, bag: c.bag, items: c.items };
  c.items = [];
  for (const k of Object.keys(prices)) c.stock[k] += c.bag[k];
  c.bag = emptyBag(); c.field = e.running = e.runIntent = false;
  c.revision++;
  a.counts[a.stage] = a.elapsedMs = a.restMs = 0;
}
function upgradeCost(rank) { return { scrap: 4 * (rank + 1), core: rank + 1, gold: rank * 10 }; }
function surplusQuote(e) {
  const c = e.camp, cost = upgradeCost(c.rank);
  const reserve = { scrap: c.rank < 5 ? cost.scrap : 0, core: c.rank < 5 ? cost.core : 0,
    dust: e.unlocked.includes("firefly_lantern") ? 0 : 4 };
  const gear = gearOf(c);
  if (gear.armor && gear.armorRank < 5) {
    const armor = upgradeCost(gear.armorRank);
    reserve.scrap = Math.max(reserve.scrap, armor.scrap);
    reserve.core = Math.max(reserve.core, armor.core);
  }
  const bag = emptyBag();
  let gold = 0;
  for (const k of Object.keys(prices)) {
    bag[k] = Math.max(0, c.stock[k] - reserve[k]);
    gold += bag[k] * prices[k];
  }
  return { bag, gold };
}
function campCommand(p, action, value, roll) {
  const e = p.expedition, c = e.camp, a = e.adventure;
  if (action === "mode") throw new Error("Expeditions are finite");
  if (action === "start") {
    if (!c.field) { c.field = true; c.run++; }
    else if (e.running) throw new Error("Already running");
    e.running = e.runIntent = true;
  } else if (action === "pause") {
    if (!c.field) throw new Error("Not in field");
    e.running = e.runIntent = false;
  } else if (action === "return") finish(e, "withdraw");
  else if (c.field) throw new Error("Town only");
  else if (action === "stance" && ["swift","guard"].includes(value)) c.stance = value;
  else if (action === "sell") {
    const key = typeof value === "string" ? value : value?.material;
    const count = typeof value === "string" ? 1 : value?.quantity;
    if (typeof key !== "string" || !Object.hasOwn(prices,key) || !Number.isSafeInteger(count) ||
        count < 1 || count > c.stock[key]) throw new Error("Invalid sale");
    const gold = count * prices[key];
    if (p.wallet.gold + gold > 999999999) throw new Error("Wallet full");
    c.stock[key] -= count; p.wallet.gold += gold;
  } else if (action === "surplus") {
    const { bag, gold } = surplusQuote(e);
    if (!gold || p.wallet.gold + gold > 999999999) throw new Error("Cannot sell surplus");
    for (const k of Object.keys(prices)) c.stock[k] -= bag[k];
    p.wallet.gold += gold;
  } else if (["socket","enchant"].includes(action)) craftSlot(p, action, value);
  else if (action === "etchRune") etchRune(p, value, roll);
  else if (["shopBuy","equipMetal","stowMetal"].includes(action)) tradeGear(p, action, value);
  else if (action === "upgrade" || action === "upgradeArmor") {
    const armor = action === "upgradeArmor", g = gearOf(c);
    if (armor && !g.armor) throw new Error("Equip armor first");
    const rank = armor ? g.armorRank : c.rank, cost = upgradeCost(rank);
    if (rank >= 5 || c.stock.scrap < cost.scrap || c.stock.core < cost.core || p.wallet.gold < cost.gold) throw new Error("Cannot upgrade");
    c.stock.scrap -= cost.scrap; c.stock.core -= cost.core; p.wallet.gold -= cost.gold;
    if (armor) { g.armorRank++; c.gear = g; } else c.rank++;
  } else if (action === "craft") {
    if (!a.cleared[1] || e.unlocked.includes("firefly_lantern") || c.stock.dust < 4) throw new Error("Cannot craft");
    c.stock.dust -= 4; e.unlocked.push("firefly_lantern");
  } else return false;
  c.revision++;
  return true;
}
module.exports = { prices, migrateCamp, validateCamp, finish, upgradeCost, surplusQuote, campCommand };
