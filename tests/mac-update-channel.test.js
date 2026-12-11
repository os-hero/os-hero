const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const yaml = require("js-yaml");
const hook = require("../scripts/after-pack-channel");
const { checkConfig } = require("../scripts/mac-update-channel");
const { build, version } = require("../package.json");

const good = { provider:"generic", url:"https://os-hero.github.io/updates/", updaterCacheDirName:"os-hero-updater" };
test("continuity test selects the preceding stable version, not a preview or the newest record", () => {
  const {previousStable} = require("../scripts/verify-published-update");
  const versions=["1.11.0","1.9.0","1.11.0-beta.1","1.10.0","1.12.0"].map(version=>({version}));
  assert.equal(previousStable(versions,"1.11.0"),"1.10.0");
  assert.throws(()=>previousStable(versions,"1.8.0"));
});
test("stable release rejects missing, malformed, incompatible or alternate channels", () => {
  checkConfig(yaml.dump(good),"control");
  for (const change of [{provider:"github"},{url:"https://updates.example.com/os-hero/"},{url:"http://os-hero.github.io/updates/"},{channel:"beta"},{updaterCacheDirName:""},{updaterCacheDirName:undefined}]) {
    assert.throws(()=>checkConfig(yaml.dump({...good,...change}),"fixture"));
  }
  for (const invalid of ["", "provider: [", yaml.dump(good).replace("generic",'"generic"')]) {
    assert.throws(()=>checkConfig(invalid,"fixture"));
  }
});
test("directory-only packaging writes a usable config before signing; preview and other platforms stay isolated", async t => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"oshero-channel-test-"));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const info={id:build.appId,version:"1.11.0",updaterCacheDirName:good.updaterCacheDirName};
  const packager={appInfo:info,config:build,getResourcesDir:()=>dir};
  const ctx={electronPlatformName:"darwin",targets:[{name:"dir"}],packager,appOutDir:dir};
  const file=path.join(dir,"app-update.yml");
  for (const variant of [{electronPlatformName:"win32"},{targets:[{name:"zip"}]},{packager:{...packager,appInfo:{...info,version:version+"-beta.1"}}}]) {
    await hook({...ctx,...variant}); assert.equal(fs.existsSync(file),false);
  }
  await assert.rejects(hook({...ctx,packager:{...packager,config:{}}}));
  await hook(ctx);
  checkConfig(fs.readFileSync(file),"directory build");
});
