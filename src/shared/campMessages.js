const { fieldMessages } = require("./fields");
const labels = {
  "town":["베이스캠프","Base camp","大本营"],
  "depart":["출정","Depart","出征"],
  "returned":["탐험 종료 · 마을 귀환","Expedition ended · Back in town","探险结束 · 已回城"],
  "clear":["필드 완주","Field cleared","关卡完成"],
  "defeat":["전투 패배","Defeated","战败"],
  "withdraw":["조기 귀환","Early return","提前回城"],
  "shop":["마을 상점","Town shop","城镇商店"],
  "forge":["대장간","Forge","铁匠铺"],
  "scrap":["고철","Scrap","废铁"],
  "core":["단단한 핵","Hard core","硬核"],
  "dust":["빛가루","Glow dust","萤光粉"],
  "upgrade":["무기 강화","Upgrade weapon","强化武器"],
  "craft":["랜턴 제작","Craft lantern","制作提灯"],
  "diagram":["도안: 1-2 완주","Blueprint: clear 1-2","图纸：完成1-2"],
  "sell":["1개 판매","Sell one","卖出一个"],
  "bag":["출정 가방","Field bag","战利品袋"],
  "stock":["창고","Storage","仓库"],
  "swift":["속공","Swift strike","速攻"],
  "guard":["강타 방어","Guard heavy hits","防御重击"],
  "notify":["탐험 종료 알림","Expedition end notifications","探险结束通知"],
  "townOnly":["장비 정비는 마을에서 가능합니다.","Return to town to change equipment.","请回城后更换装备。"],
  "warn":["강타 준비","Heavy hit incoming","重击蓄力"],
  "blocked":["강타 방어 성공","Heavy hit blocked","重击已防御"],
  "dustField":["반딧불 초소","Firefly outpost","萤火哨所"],
  "scrapField":["대장간 길목","Forge road","锻炉小径"],
  "duplicate":["모두 수집한 뒤 희귀 보상은 빛가루로 지급됩니다.","After completing the collection, rare rolls grant glow dust.","收集齐全后，稀有掉落转换为萤光粉。"],
  "enemy":["맞서는 중","In combat","战斗中"],
  "materials":["주요 전리품","Field loot","主要掉落"],
  "max":["최대 강화","Fully upgraded","已达上限"],
  "surplus":["남는 재료 판매","Sell surplus","出售多余材料"]
};
function campMessages(language) {
  const i = language === 'ko' ? 0 : language === 'zh-CN' ? 2 : 1;
  return { ...fieldMessages(language), ...Object.fromEntries(Object.entries(labels).map(([k, values]) => ['camp.' + k, values[i]])) };
}
module.exports = { campMessages };
