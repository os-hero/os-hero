const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const yaml = require("js-yaml");
const { feedUrlFromYml } = require("../src/main/updater");

// Compatibility contract with already-installed public clients.
const stable = {provider:"generic",url:"https://os-hero.github.io/updates/",updaterCacheDirName:"os-hero-updater"};
const resource = "Contents/Resources/app-update.yml", product = "OS Hero.app";
function checkConfig(bytes, source) {
  const actual = yaml.load(bytes.toString("utf8"));
  for (const [key, expected] of Object.entries(stable))
    assert.equal(actual?.[key], expected, source + ": invalid " + key);
  assert.equal(actual.channel ?? "latest", "latest", source + ": not the stable channel");
  assert.equal(feedUrlFromYml(bytes.toString("utf8")),stable.url,source + ": unreadable by OS Hero");
}
function checkProduct(read, version, source) {
  const plist = read("Contents/Info.plist");
  for (const [key, expected] of [["CFBundleShortVersionString", version], ["CFBundleIdentifier", "com.themercenary.oshero"]]) {
    const actual = execFileSync("plutil", ["-extract", key, "raw", "-"], { input: plist, encoding: "utf8" }).trim();
    assert.equal(actual, expected, source + ": wrong " + key);
  }
  const config = read(resource);
  checkConfig(config, source);
  return config;
}
const fromBundle = (bundle, version) => checkProduct(name => fs.readFileSync(path.join(bundle,name)), version, bundle);
const fromZip = (zip, version) => checkProduct(name => execFileSync("unzip", ["-p",zip,product+"/"+name]), version, zip);

function verifyDistributables(dir, version) {
  const source = fromBundle(path.join(dir,"mac-arm64",product),version);
  const base = path.join(dir,"OS-Hero-"+version+"-arm64");
  assert.deepEqual(fromZip(base+".zip",version),source,"Updater ZIP differs from staging app");
  const mount = fs.mkdtempSync(path.join(os.tmpdir(),"oshero-channel-"));
  let attached = false;
  try {
    execFileSync("hdiutil",["attach","-readonly","-nobrowse","-mountpoint",mount,base+".dmg"]);
    attached = true;
    assert.deepEqual(fromBundle(path.join(mount,product),version),source,"Installer DMG differs from staging app");
  } finally {
    if (attached) execFileSync("hdiutil",["detach",mount]);
    if (fs.existsSync(mount)) fs.rmdirSync(mount);
  }
  return yaml.load(source.toString("utf8")).url;
}
module.exports = { checkConfig, fromBundle, fromZip, verifyDistributables };
if (require.main === module) {
  fromBundle(process.argv[2],require("../package.json").version);
  console.log("Packaged Mac update channel verified");
}
