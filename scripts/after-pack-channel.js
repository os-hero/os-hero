const fs = require("node:fs");
const path = require("node:path");
const yaml = require("js-yaml");
const semver = require("semver");
const { checkConfig } = require("./mac-update-channel");

module.exports = async function afterPack({electronPlatformName, packager, targets, appOutDir}) {
  if (electronPlatformName !== "darwin") return;
  const info = packager.appInfo;
  if (info.id !== "com.themercenary.oshero" || semver.prerelease(info.version)) return;
  // electron-builder writes this for DMG/ZIP targets, but skips --dir.
  if (targets.some(t => t.name === "zip" || t.name === "dmg")) return;
  const channel = packager.config.publish;
  const generic = (Array.isArray(channel) ? channel : [channel]).find(p=>p?.provider==="generic");
  const bytes = yaml.dump({...generic, updaterCacheDirName:info.updaterCacheDirName});
  checkConfig(bytes,"pack --dir");
  fs.writeFileSync(path.join(packager.getResourcesDir(appOutDir),"app-update.yml"),bytes);
};
