const { contextBridge, ipcRenderer } = require("electron");

const api = {
  getState: () => ipcRenderer.invoke("state:get"),
  getTraySession: () => ipcRenderer.invoke("tray:get-session"),
  saveTraySession: (session) => ipcRenderer.send("tray:save-session", session),
  quitApp: () => ipcRenderer.invoke("app:quit"),
  onTrayNavigate: (callback) => {
    const listener = (_event, target) => callback(target);
    ipcRenderer.on("tray:navigate", listener);
    return () => { ipcRenderer.removeListener("tray:navigate", listener); };
  },
  onCaptureTraySession: (callback) => {
    const listener = (_event, requestId) => {
      callback();
      if (requestId) ipcRenderer.send("tray:session-captured", requestId);
    };
    ipcRenderer.on("tray:capture-session", listener);
    return () => { ipcRenderer.removeListener("tray:capture-session", listener); };
  },
  expeditionAction: (payload) => ipcRenderer.invoke("expedition:action", payload),
  buyAdventureItem: (id) => ipcRenderer.invoke("adventure:buy", id),
  onExpeditionState: (callback) => {
    const listener = (_event, expedition) => callback(expedition);
    ipcRenderer.on("expedition:changed", listener);
    return () => { ipcRenderer.removeListener("expedition:changed", listener); };
  },
  renderCharacter: (character, frameIndex, scale) =>
    ipcRenderer.invoke("character:render", character, frameIndex, scale),
  renderScene: (character, frameIndex, scale) =>
    ipcRenderer.invoke("character:render-scene", character, frameIndex, scale),
  saveCharacter: (draft) => ipcRenderer.invoke("character:save", draft),
  registerHero: (draft) => ipcRenderer.invoke("hero:register", draft),
  setHairColor: (color) => ipcRenderer.invoke("inventory:set-hair-color", color),
  selectAdventureStage: (stage) => ipcRenderer.invoke("adventure:select-stage", stage),
  cancelCustomization: () => ipcRenderer.invoke("character:cancel-customization"),
  updateEquipment: (payload) => ipcRenderer.invoke("inventory:update-equipment", payload),
  saveQuest: (payload) => ipcRenderer.invoke("quest:save", payload),
  deleteQuest: (id) => ipcRenderer.invoke("quest:delete", id),
  updateQuestStatus: (payload) => ipcRenderer.invoke("quest:update-status", payload),
  openQuestUrl: (id) => ipcRenderer.invoke("quest:open-url", id),
  openQuestDetailWindow: (id) => ipcRenderer.invoke("quest:open-detail-window", id),
  setLaunchAtLogin: (enabled) => ipcRenderer.invoke("settings:set-launch-at-login", enabled),
  setLanguage: (language) => ipcRenderer.invoke("settings:set-language", language),
  setAutoDownloadUpdates: (enabled) => ipcRenderer.invoke("settings:set-auto-download", enabled),
  setExpeditionNotifications: enabled => ipcRenderer.invoke("settings:expedition-notifications", enabled),
  checkForUpdates: () => ipcRenderer.invoke("update:check"),
  downloadUpdate: () => ipcRenderer.invoke("update:download"),
  restartForUpdate: () => ipcRenderer.invoke("update:restart"),
  acknowledgeUpdate: () => ipcRenderer.invoke("update:acknowledge"),
  openUpdateLink: (kind) => ipcRenderer.invoke("update:open-link", kind),
  openTrayView: (view) => ipcRenderer.invoke("tray:open-view", view),
  showTrayMenu: () => ipcRenderer.invoke("tray:show-menu"),
  fitWindowToContent: (size) => ipcRenderer.invoke("window:fit-content", size),
  onAppState: (callback) => {
    const listener = (_event, nextState) => callback(nextState);
    ipcRenderer.on("state:changed", listener);
    return () => { ipcRenderer.removeListener("state:changed", listener); };
  },
  onHeroMotion: (callback) => {
    const listener = (_event, motion) => callback(motion);
    ipcRenderer.on("hero:motion", listener);
    return () => { ipcRenderer.removeListener("hero:motion", listener); };
  },
  onWalletState: (callback) => {
    const listener = (_event, nextWallet) => callback(nextWallet);
    ipcRenderer.on("wallet:changed", listener);
    return () => { ipcRenderer.removeListener("wallet:changed", listener); };
  },
  onUpdateState: (callback) => {
    const listener = (_event, updateState) => callback(updateState);
    ipcRenderer.on("update:state", listener);
    return () => { ipcRenderer.removeListener("update:state", listener); };
  },
  onShowQuestDetail: (callback) => {
    const listener = (_event, questId) => callback(questId);
    ipcRenderer.on("quest:show-detail", listener);
    return () => { ipcRenderer.removeListener("quest:show-detail", listener); };
  },
  closeWindow: () => ipcRenderer.invoke("window:close")
};

contextBridge.exposeInMainWorld("osHeroApi", api);
contextBridge.exposeInMainWorld("osBoyApi", api);
