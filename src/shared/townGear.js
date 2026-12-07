// Gear and its upgrades live in the progression ledger, never in the appearance save.
const wares = [
  { id: "ironBlade", slot: "weapon", art: "iron_sword", price: 16, bonus: 2 },
  { id: "steelAxe", slot: "weapon", art: "battle_axe", price: 48, bonus: 4 },
  { id: "ironMail", slot: "armor", art: "barbarian_armor", price: 20, bonus: 2 },
  { id: "steelPlate", slot: "armor", art: "knight_armor", price: 56, bonus: 4 },
  { id: "linen_coat", slot: "fashion", art: "linen_coat", price: 12 },
  { id: "silk_mantle", slot: "fashion", art: "silk_mantle", price: 28 }
];
const metal = id => wares.find(w => w.id === id && w.slot !== "fashion");
const gearOf = c => c?.gear ?? { weapon: null, armor: null, armorRank: 0, owned: [] };
const runeOf = (g, slot) => g.runes?.[slot] || { level: 0, points: 0 };
const runeRules = { dust: 2, scrap: 2, chance: 0.5, guarantee: 3, max: 3 };
function validRunes(r) {
  return r && typeof r === "object" && !Array.isArray(r) && Object.entries(r).every(([k,v]) =>
    ["weapon","armor"].includes(k) && v && Number.isInteger(v.level) && v.level >= 1 && v.level <= runeRules.max &&
    Number.isInteger(v.points) && v.points >= 0 && v.points < runeRules.guarantee && (v.level < runeRules.max || !v.points));
}
function etchRune(p, slot, roll) {
  const c = p.expedition.camp, g = gearOf(c), rule = runeRules;
  if (!["weapon","armor"].includes(slot) || !metal(g[slot])) throw new Error("Equip metal gear");
  const { level, points } = runeOf(g,slot);
  if (level >= rule.max || c.stock.dust < rule.dust || c.stock.scrap < rule.scrap) throw new Error("Cannot etch");
  c.stock.dust -= rule.dust; c.stock.scrap -= rule.scrap;
  const success = !level || points + 1 >= rule.guarantee || roll(p.expedition.adventure) < rule.chance;
  g.runes = { ...g.runes, [slot]: success ? {level:level+1,points:0} : {level,points:points+1} };
  c.gear = g;
}
// One permanent socket and enchant per metal slot. Only equipped slots contribute.
const crafts = {
  socket: { core:1, dust:3, max:1, bonus:1 },
  enchant: { core:2, dust:4, max:2, bonus:2 }
};
function craftSlot(p, action, slot) {
  const c=p.expedition.camp, g=gearOf(c), recipe=crafts[action];
  if (!["weapon","armor"].includes(slot) || !metal(g[slot])) throw new Error("Equip metal gear");
  const rank=g[action]?.[slot] || 0;
  if (rank>=recipe.max || c.stock.core<recipe.core || c.stock.dust<recipe.dust) throw new Error("Cannot improve gear");
  c.stock.core-=recipe.core; c.stock.dust-=recipe.dust;
  g[action]={...g[action],[slot]:rank+1}; c.gear=g;
}
const validCrafts = (g,k) => g[k] === undefined || (g[k] && typeof g[k] === "object" && !Array.isArray(g[k]) &&
  Object.entries(g[k]).every(([slot,n])=>["weapon","armor"].includes(slot) && Number.isInteger(n) && n>=1 && n<=crafts[k].max));
function validGear(g) {
  return g && validCrafts(g,"socket") && validCrafts(g,"enchant") && (g.runes === undefined || validRunes(g.runes)) && Array.isArray(g.owned) && g.owned.every(id => metal(id)) && new Set(g.owned).size === g.owned.length &&
    ["weapon","armor"].every(slot => g[slot] === null || (metal(g[slot])?.slot === slot && g.owned.includes(g[slot]))) &&
    Number.isInteger(g.armorRank) && g.armorRank >= 0 && g.armorRank <= 5;
}
function visibleHero(character, camp) {
  const gear = gearOf(camp), wear = character.equipped;
  return { ...character, equipped: { ...wear,
    clothes: ((!wear.clothes || wear.clothes === "default_clothes") && metal(gear.armor)?.art) || wear.clothes,
    tool: wear.tool || metal(gear.weapon)?.art || null } };
}
function tradeGear(p, action, id) {
  const e = p.expedition, c = e.camp, g = gearOf(c);
  if (action === "stowMetal") {
    if (!["weapon","armor"].includes(id) || !g[id]) throw new Error("Not equipped");
    g[id] = null;
  } else {
    const w = wares.find(item => item.id === id);
    if (!w) throw new Error("Unknown goods");
    const owned = w.slot === "fashion" ? e.unlocked : g.owned;
    if (action === "shopBuy") {
      if (owned.includes(id) || p.wallet.gold < w.price) throw new Error("Cannot purchase");
      p.wallet.gold -= w.price;
      owned.push(id);
    } else {
      if (!metal(id) || !owned.includes(id) || g[w.slot] === id) throw new Error("Cannot equip");
      g[w.slot] = id;
    }
  }
  c.gear = g;
}
module.exports = { wares, metal, gearOf, validGear, visibleHero, tradeGear, runeOf, runeRules, etchRune, craftSlot, crafts };
