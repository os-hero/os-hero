// Stage indices are persisted. Append new destinations; never reorder existing ones.
const fields = [
  ["meadow","meadow","scrap",12000,0,1,0,0,
    ["이슬 초원","Dewdrop Meadow","晨露草原"],["풀잎 슬라임","Leaf Slime","草叶史莱姆"],["꽃관 슬라임","Bloom Slime","花冠史莱姆"],
    ["느린 박자로 공격합니다. 속공으로 먼저 쓰러뜨리세요.","Slow attacks. Swift strike can finish the fight early.","攻击缓慢。用速攻抢先击倒它。"]],
  ["grove","forest","dust",9500,0,1,0,0,
    ["반딧불 숲","Firefly Grove","萤火森林"],["등불나방","Lantern Moth","灯蛾"],["달무늬 나방","Lunar Moth","月纹蛾"],
    ["날갯짓이 빠릅니다. 초원보다 자주 공격합니다.","Quick wingbeats land hits more often than in the meadow.","振翅迅捷，攻击比草原更频繁。"]],
  ["shore","coast","scrap",11500,2,1,0,0,
    ["유리조개 해안","Shellglass Coast","琉贝海岸"],["조개집게","Shell Crab","贝壳蟹"],["산호 집게왕","Coral King Crab","珊瑚巨蟹"],
    ["단단한 등껍질이 매 타격을 2만큼 줄입니다. 무기 강화가 유리합니다.","The shell absorbs 2 damage per hit. Upgrade your weapon.","甲壳每次抵挡2点伤害，强化武器更有效。"]],
  ["dunes","dunes","dust",12000,0,1,0,0,
    ["모래시계 사구","Hourglass Dunes","沙漏丘陵"],["모래전갈","Sand Scorpion","沙蝎"],["황금꼬리 군주","Goldtail Sovereign","金尾蝎王"],
    ["마지막 전갈은 세 번째 공격마다 꼬리로 강타합니다. 방어 태세가 추가 피해를 막습니다.","The boss strikes with its tail every third hit. Guard blocks the bonus damage.","蝎王每三击甩尾重击，防御姿态可挡住额外伤害。"]],
  ["frost","snow","scrap",11000,0,1.18,0,0,
    ["서리종 고개","Frostbell Pass","霜铃山口"],["서리부엉이","Frost Owl","霜枭"],["빙관 부엉이","Icecrest Owl","冰冠枭"],
    ["서리바람 속에서는 히어로의 공격 간격이 18% 길어집니다.","Frost winds stretch your attack interval by 18%.","霜风使英雄的攻击间隔延长18%。"]],
  ["marsh","moon_lake","dust",10000,0,1,4,4,
    ["달그림자 습지","Moonshadow Marsh","月影湿地"],["도깨비불","Marsh Wisp","泽火灵"],["혼불지기","Soulfire Keeper","魂火守卫"],
    ["네 번째 공격마다 혼불이 피해 4를 더합니다. 방어 태세로 막을 수 있습니다.","Every fourth hit deals 4 extra soul damage. Guard blocks the bonus.","每四击追加4点魂火伤害，防御姿态可抵挡。"]],
  ["forge","volcano","scrap",9000,3,1,0,0,
    ["잿불 제련소","Cinder Foundry","余烬熔炉"],["화로 골렘","Kiln Golem","窑炉魔像"],["용광로 파수꾼","Furnace Sentinel","熔炉哨兵"],
    ["철갑이 피해를 3씩 흡수하고 주먹도 빠릅니다. 강화한 무기를 준비하세요.","Iron plating absorbs 3 damage per hit. Its fists are fast; bring an upgraded weapon.","铁甲每击吸收3点伤害且出拳很快，建议先强化武器。"]],
  ["spire","star_meadow","dust",10000,1,1,3,5,
    ["별무리 첨탑","Starfall Spire","星落尖塔"],["별조각 비룡","Starshard Drake","星屑飞龙"],["일식의 고룡","Eclipse Wyrm","蚀日古龙"],
    ["비늘이 피해 1을 흡수합니다. 세 번째 공격마다 별불을 뿜으며 고룡의 숨결은 더 강합니다.","Scales absorb 1 damage. Every third hit breathes starfire; the wyrm's breath is stronger.","鳞片抵挡1点伤害，每三击喷出星火，古龙的吐息更强。"]]
].map(([id,background,material,attackMs,armor,slow,pulse,bonus,name,normal,final,tip]) =>
  ({id,background,material,attackMs,armor,slow,pulse,bonus,name,normal,final,tip}));

function fieldMessages(language) {
  const i = language === "ko" ? 0 : language === "zh-CN" ? 2 : 1;
  return Object.fromEntries(fields.flatMap(f => ["name","normal","final","tip"].map(k => ["field."+f.id+"."+k,f[k][i]])));
}
const destinations = fields.map(({id,background,material})=>({id,background,material}));
module.exports = { fields, destinations, fieldMessages };
