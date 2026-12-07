const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const assert = require("node:assert/strict");
const { app } = require("electron");
const { MacUpdater } = require("electron-updater");
const { ElectronHttpExecutor } = require("electron-updater/out/electronHttpExecutor");
const version = require("../package.json").version;
const root = fs.mkdtempSync(path.join(os.tmpdir(), "oshero-public-update-"));
app.setPath("userData", root);
const output = process.env.OS_HERO_QA_OUTPUT || path.resolve(__dirname, "../review-artifacts/2026-10-06");
fs.mkdirSync(output, {recursive: true});
const { execFileSync } = require("node:child_process");
const previous = process.env.OS_HERO_QA_FROM;
function configFromZip(archive, expected) {
  const entry = name => execFileSync("unzip", ["-p", archive, "OS Hero.app/Contents/" + name]);
  const plistVersion = execFileSync("plutil", ["-extract", "CFBundleShortVersionString", "raw", "-"], {input:entry("Info.plist"), encoding:"utf8"}).trim();
  assert.equal(plistVersion, expected);
  const config = entry("Resources/app-update.yml");
  const feed = require("js-yaml").load(config.toString("utf8"));
  assert.equal(feed.provider, "generic");
  assert.equal(feed.url, "https://os-hero.github.io/updates/");
  const configPath = path.join(root, expected + ".yml");
  fs.writeFileSync(configPath, config);
  return configPath;
}
const report = {version, checks: [], nativeInstallation: "not performed; this test checks discovery and download only", passed: false};
let updater;
const adapter = (current, config) => ({version: current, name: "OS Hero Public Update QA", isPackaged: true,
  appUpdateConfigPath: config,
  userDataPath: root, baseCachePath: root, whenReady: () => app.whenReady(), onQuit() {},
  quit() {throw Error("Public-feed QA must not install");}, relaunch() {throw Error("Public-feed QA must not relaunch");}});
function client(current, config) {
  const value = new MacUpdater(null, adapter(current, config));
  value.httpExecutor = new ElectronHttpExecutor(() => {});
  value.autoDownload = false;
  value.autoInstallOnAppQuit = false;
  value.allowDowngrade = false;
  value.allowPrerelease = false;
  value.logger = {info() {}, debug() {}, warn() {}, error() {}};
  // Load the shipped updater configuration, not a synthetic feed override.
  return value;
}
function hash(file) {return crypto.createHash("sha512").update(fs.readFileSync(file)).digest("hex");}
async function cleanup(code) {
  updater?.closeServerIfExists();
  fs.writeFileSync(path.join(output, `qa-public-update-${version}.json`), JSON.stringify(report, null, 2));
  fs.rmSync(root, {recursive: true, force: true, maxRetries: 3});
  console.log(JSON.stringify({...report, temporaryProfileRemoved: !fs.existsSync(root)}));
  app.exit(code);
}
const timeout = setTimeout(() => {report.error = "Public update timeout"; void cleanup(1);}, 180000);
app.whenReady().then(async () => {
  let code = 0;
  try {
    const previousConfig = configFromZip(process.env.OS_HERO_QA_BASELINE_ZIP, previous);
    const targetConfig = configFromZip(path.resolve(__dirname, `../release/OS-Hero-${version}-arm64.zip`), version);
    report.previousVersion = previous;
    updater = client(previous, previousConfig);
    let previousAvailable = false;
    updater.on("update-available", () => { previousAvailable = true; });
    const result = await updater.checkForUpdates();
    assert.equal(result.updateInfo.version, version);
    assert.ok(previousAvailable);
    report.checks.push("signed previous-version baseline discovers public stable release");
    await updater.downloadUpdate();
    const helper = await updater.getOrCreateDownloadHelper();
    const zip = fs.readdirSync(helper.cacheDirForPendingUpdate).find(file => file.endsWith(".zip"));
    assert.ok(zip);
    assert.equal(hash(path.join(helper.cacheDirForPendingUpdate, zip)), hash(path.resolve(__dirname, `../release/OS-Hero-${version}-arm64.zip`)));
    report.checks.push("real MacUpdater downloads exact published ZIP without installation");
    const current = client(version, targetConfig);
    let latest = false;
    current.on("update-not-available", () => {latest = true;});
    await current.checkForUpdates();
    assert.ok(latest);
    report.checks.push("current version reports up to date");
    report.passed = true;
  } catch (error) {report.error = error.message; code = 1;}
  finally {clearTimeout(timeout); await cleanup(code);}
});
