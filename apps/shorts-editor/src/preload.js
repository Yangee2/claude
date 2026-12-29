const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  hasKey: () => ipcRenderer.invoke('key:has'),
  setKey: (k) => ipcRenderer.invoke('key:set', k),
  pickVideo: () => ipcRenderer.invoke('video:pick'),
  makePlan: (args) => ipcRenderer.invoke('plan:make', args),
  asrModels: () => ipcRenderer.invoke('asr:models'),
  transcribe: (args) => ipcRenderer.invoke('asr:run', args),
  saveTranscriptSrt: (args) => ipcRenderer.invoke('asr:save-srt', args),
  alignCaptions: (args) => ipcRenderer.invoke('captions:align', args),
  pickBgm: () => ipcRenderer.invoke('bgm:pick'),
  animList: () => ipcRenderer.invoke('anim:list'),
  sfxList: () => ipcRenderer.invoke('sfx:list'),
  pickSfx: () => ipcRenderer.invoke('sfx:pick'),
  bgList: () => ipcRenderer.invoke('bg:list'),
  pickBg: () => ipcRenderer.invoke('bg:pick'),
  render: (args) => ipcRenderer.invoke('render', args),
  reveal: (p) => ipcRenderer.invoke('reveal', p),
  openExternal: (u) => ipcRenderer.invoke('open-external', u),
  onProgress: (fn) => ipcRenderer.on('progress', (_e, m) => fn(m)),
});
