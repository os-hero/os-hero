// Original pixel masks for the field bestiary. One character is one native pixel.
const fs = require("node:fs"), path = require("node:path");
const {PNG} = require("pngjs");
const out = path.join(__dirname,"../public/assets/fields");
const masks = {
  meadow: ["........gg......",".......gg.......",".....xxxxxx.....","...xxhhhhhaxx...","..xhhhhhhaaabx..",".xahaaaahaaaabx.",".xaaaexaaexaaax.",".xaaaxx.aaxaaax.",".xbaaaaccaaaabx.","..xbbbaaaaabbx..","...xxxxxxxxxx..."],
  grove: ["x.....g..g.....x","xx.....xx.....xx","xhhx...xx...xhhx","xahhx.xbbx.xhhax",".xaaaxxbbxxaaax.",".xahhxaeeaxhhax.","..xggaxbbxaggx..","...xxaxbbxaxx...","..xhhaxbbxahhx..",".xahhxxbbxxhhax.",".xggx..xx..xggx.","..xx........xx.."],
  shore: ["x.x..........x.x","xax...x..x...xax","xhx..xe..ex..xhx","xhhx.xxxxx..xhhx",".xaxahhhhaaxaxx.","..xxahhhhaaxx...","...xaaaaaaabx...","..xxaaggggabxx..",".xaaxbbbbbxxaax.","xx.xaxxxxxax..xx","...xx....xx....."],
  dunes: [".........xxx....","........xaghx...",".........xxhx...","..........xax...",".........xax....","x.x......xax....","xhx...xxxax..x.x","xhhxxahhhax..xhx",".xaaxeeaaaxxahhx","...xaaaagabxaax.","..xxbbbbbbxx....",".xaxxxxxxxaax...","xx.xa...xax.xx..","...xx....xx....."],
  frost: [".xx.........xx..",".xax.......xax..",".xahxxxxxxxahx..","..xhhhaaahhhx...","..xheexxheehx...","..xheexxheehx...","..xaahggahaax...","..xxaaggaaaxx...","..xaxhhhhaxax...",".xaxahhahhaxax..",".xaxahhhhaaxax..","..xxabbbbabxx...","...xxbbbbxx.....","....xggxggx....."],
  marsh: [".........gh.....","......g..gh.....","......g.ggh.....",".....ghhgh......","....ghhgh...g...",".g..xhhah..gh...",".ghxhhhahxghh...",".xhhhaaaahhhx...","..xahgeeghax....","..xaaeeaeabx....","...xaaaaabx.....","....xbbabx......",".....xahx.......","......hh........"],
  forge: [".....xxxxxx.....","....xhhhhahx....","....xageegax....","....xbabbabx....","..xxxbbggbbxxx..",".xhhaxxxxxahhhx.","xhhbxhggghxbahhx","xaabxhgcghxbbaax","xbbbxhggghxbbbbx","xxxxxabbbaxxxxxx",".....xxxxx......","...xhhx.xhhx....","...xaxb.xabx....","..xbbbx.xbbbx...","..xxxxx.xxxxx..."],
  spire: ["...g........g...","..xhx..xx..xhx..",".xahxxxhhxxahx..","xahaxhaghaxahax.","xaaaxgeegaxaaax.","xabxahaaahaxbax.","xbx.xahhax..xbx.","xx..xhggax...xx.","...xahhhax....gx","..xahhaabax..xax","..xhhabbbaaxxax.","...xabbbaabbbx..","...xaxxxxaxxx...","..xggx..xggx...."]
};
const palettes = {
  meadow:["416f40","a3e977","6dbd55","e9e645"],grove:["51466f","e2c8ff","9181d2","fff186"],
  shore:["934f4c","ffc7a1","ef8066","d9f6cf"],dunes:["795537","ffce74","ce9043","63dbcd"],
  frost:["55668c","f1fcff","adcfe0","ffd880"],marsh:["544083","b6f8ee","84a5e9","c4ffad"],
  forge:["514250","c3bbc7","817c88","ff974b"],spire:["51375e","d1c0ee","9173be","ffbd77"]
};
const crests = { meadow:["g.g.g","ghghg",".aaa."],grove:["h...h","gh.hg",".ghg."],
  shore:["g...g","gg.gg",".ghg."],dunes:["g.g.g","hghgh","aaaaa"],frost:["..g..",".ghg.","ghhhg"],
  marsh:["..g..","g.h.g",".gag."],forge:["gg.gg","hh.hh","aa.aa"],spire:["g...g","ag.ga","ahgha"] };
fs.mkdirSync(out,{recursive:true});
for (const [id,rows] of Object.entries(masks)) for (const final of [false,true]) {
  const [shadow,light,mid,accent]=palettes[id];
  const colors={x:"282636",e:"251f30",a:mid,b:shadow,h:light,g:accent,c:"fff4e0"};
  const png=new PNG({width:24,height:24}); png.data.fill(0);
  function stamp(lines,left,top) {
    lines.forEach((line,y)=>Array.from(line).forEach((ch,x)=>{
      if(ch===".")return;
      if(!colors[ch])throw new Error(id+": unknown pixel "+ch);
      const i=((y+top)*24+x+left)*4;
      Buffer.from(colors[ch]+"ff","hex").copy(png.data,i);
    }));
  }
  const top=21-rows.length;
  stamp(rows,4,top);
  if(final) {
    stamp(crests[id],9,top-2);
    stamp([".g.","ghg",".g."],19,top+3);
  }
  fs.writeFileSync(path.join(out,id+(final?"-final":"")+".png"),PNG.sync.write(png));
}
