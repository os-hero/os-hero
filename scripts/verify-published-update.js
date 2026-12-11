const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const semver = require("semver");
const yaml = require("js-yaml");
const { RELEASE_REPO, hash, publicFeed, validateRelease } = require("./release-feed");

const root = path.resolve(__dirname,"..");
function previousStable(records, target) {
  const candidates = records.map(r=>r.version).filter(v=>semver.valid(v) && !semver.prerelease(v) && semver.lt(v,target));
  assert.ok(candidates.length,"No previous stable release in the registry");
  return candidates.sort(semver.rcompare)[0];
}

async function verify() {
  const version = require("../package.json").version;
  const dir = path.join(root,"release"), {info} = validateRelease(dir,version);
  const expected = publicFeed(info);
  // Pages may still serve the previous deployment. Never declare success on old metadata.
  const until = Date.now() + 10*60_000;
  let records;
  while (true) {
    try {
      const read = async name => {
        const res = await fetch("https://os-hero.github.io/"+name,{cache:"no-store",signal:AbortSignal.timeout(15000)});
        assert.ok(res.ok,"Public fetch failed: "+res.status); return res.text();
      };
      const live = yaml.load(await read("updates/latest-mac.yml"));
      assert.equal(live.version,version); assert.equal(live.sha512,expected.sha512);
      assert.deepEqual(live.files,expected.files);
      records = JSON.parse(await read("releases.json"));
      assert.equal(records[0]?.version,version);
      break;
    } catch (err) {
      if (Date.now()>=until) throw err;
      await new Promise(resolve=>setTimeout(resolve,10000));
    }
  }
  const previous = previousStable(records,version);
  const name = "OS-Hero-"+previous+"-arm64.zip";
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(),"oshero-baseline-"));
  try {
    let baseline = path.join(dir,name);
    const gh = args=>execFileSync("gh",["release",...args,"--repo",RELEASE_REPO],{encoding:"utf8"});
    const release = JSON.parse(gh(["view","v"+previous,"--json","assets,isDraft,isPrerelease"]));
    assert.ok(!release.isDraft && !release.isPrerelease);
    if (!fs.existsSync(baseline)) {
      gh(["download","v"+previous,"-p",name,"-D",tmp]);
      baseline = path.join(tmp,name);
    }
    assert.equal("sha256:"+hash(baseline,"sha256","hex"),release.assets.find(a=>a.name===name)?.digest,"Unverified previous installer");
    execFileSync(require("electron"),[path.join(__dirname,"qa-public-update.js")],{cwd:root,stdio:"inherit",
      env:{...process.env,OS_HERO_QA_FROM:previous,OS_HERO_QA_BASELINE_ZIP:baseline,
        OS_HERO_QA_OUTPUT:process.env.OS_HERO_QA_OUTPUT || path.join(root,"review-artifacts","stable-"+version,"public")}});
  } finally { fs.rmSync(tmp,{recursive:true,force:true}); }
}
module.exports = { previousStable };
if (require.main===module) verify().catch(e=>{console.error(e.message);process.exitCode=1;});
