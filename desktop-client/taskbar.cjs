'use strict';
const path = require('node:path');

function createTaskbarControls(window, nativeImage, action, platform = process.platform, messages = {}) {
  let current = { available: false, playing: false, loading: false, title: '' };
  let signature = '';
  let disposed = false;
  const retries = new Set();
  let heartbeat;
  let taskbarReady = false;
  const hasNativeMessage = Number.isInteger(messages.buttonCreated) && typeof window.hookWindowMessage === 'function';
  const icons = Object.fromEntries(['previous', 'play', 'pause', 'next'].map(name =>
    [name, nativeImage.createFromPath(path.join(__dirname, 'taskbar-icons', name + '.png'))]));

  function update(value = {}, force = false) {
    current = {
      available: value.available === true,
      playing: value.playing === true,
      loading: value.loading === true,
      title: typeof value.title === 'string' ? value.title.replace(/[\r\n\t]/g, ' ').slice(0, 120) : ''
    };
    if (disposed || platform !== 'win32' || window.isDestroyed() || !taskbarReady) return;
    const nextSignature = JSON.stringify(current);
    if (!force && signature === nextSignature) return;
    const invoke = command => () => { if (current.available && !window.isDestroyed()) action(command); };
    const center = current.loading ? '取消加载' : current.playing ? '暂停' : '播放';
    const flags = current.available ? [] : ['disabled'];
    try {
      const result = window.setThumbarButtons([
        { tooltip: '上一首', icon: icons.previous, flags, click: invoke('previous') },
        { tooltip: center, icon: current.playing || current.loading ? icons.pause : icons.play, flags, click: invoke('toggle') },
        { tooltip: '下一首', icon: icons.next, flags, click: invoke('next') }
      ]);
      signature = result === false ? '' : nextSignature;
    } catch {
      // Explorer or its taskbar button may not be ready yet. A later retry recovers.
      signature = '';
    }
    try { window.setThumbnailToolTip(current.title ? '听屿 · ' + current.title : '听屿 · 安静听歌'); } catch {}
  }
  function recover() {
    if (disposed || window.isDestroyed()) return;
    for (const timer of retries) clearTimeout(timer);
    retries.clear();
    update(current, true);
    // show can fire before Windows creates its taskbar button. Retry after it settles.
    for (const delay of [250, 1000, 3000]) {
      const timer = setTimeout(() => { retries.delete(timer); update(current, true); }, delay);
      timer.unref?.();
      retries.add(timer);
    }
  }
  function shown() {
    if (hasNativeMessage) {
      if (taskbarReady) recover();
      return;
    }
    // Fallback if the local message-ID lookup is unavailable. Never add while hidden.
    if (!window.isVisible() && !window.isMinimized()) return;
    const timer = setTimeout(() => {
      retries.delete(timer);
      if (!disposed && !window.isDestroyed() && (window.isVisible() || window.isMinimized())) { taskbarReady = true; recover(); }
    }, 1000);
    timer.unref?.(); retries.add(timer);
  }
  function hidden() { taskbarReady = false; signature = ''; }
  function created() {
    taskbarReady = true;
    // Finish handling the Windows message before adding the toolbar for the first time.
    const timer = setTimeout(() => { retries.delete(timer); recover(); }, 0);
    timer.unref?.(); retries.add(timer);
  }
  const events = ['show', 'ready-to-show', 'restore', 'focus'];
  function dispose() {
    disposed = true;
    for (const timer of retries) clearTimeout(timer);
    retries.clear();
    clearInterval(heartbeat);
    for (const event of events) window.removeListener(event, shown);
    window.removeListener('hide', hidden);
    if (hasNativeMessage && !window.isDestroyed()) window.unhookWindowMessage(messages.buttonCreated);
    if (Number.isInteger(messages.taskbarCreated) && !window.isDestroyed()) window.unhookWindowMessage(messages.taskbarCreated);
    window.removeListener('closed', dispose);
  }
  if (platform === 'win32') {
    if (hasNativeMessage) window.hookWindowMessage(messages.buttonCreated, created);
    if (Number.isInteger(messages.taskbarCreated) && typeof window.hookWindowMessage === 'function') window.hookWindowMessage(messages.taskbarCreated, hidden);
    for (const event of events) window.on(event, shown);
    window.on('hide', hidden);
    window.once('closed', dispose);
    // Recreate the toolbar even with no song/state changes after Explorer rebuilds it.
    heartbeat = setInterval(() => {
      if (!window.isDestroyed() && (window.isVisible() || window.isMinimized())) update(current, true);
    }, 15000);
    heartbeat.unref?.();
    // Do not call SetThumbarButtons before TaskbarButtonCreated. Electron may return
    // success then remember a toolbar which Windows discarded before button creation.
    if (!hasNativeMessage) shown();
  }
  return { update, reset: () => update({}), dispose };
}

module.exports = { createTaskbarControls };
