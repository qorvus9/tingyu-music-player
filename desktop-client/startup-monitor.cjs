'use strict';
// Native readiness fallback: the startup overlay must not rely on a renderer animation frame.
function watchStartup(window, screen, allowedOrigin, options = {}) {
  const contents = window.webContents;
  const timeout = options.timeout || 20000;
  const interval = options.interval || 750;
  let generation = 0, active = false, documentReady = false, failed = false, checking = false;
  let deadline, poll;
  const readyScript = `(() => {
    const page = document.querySelector('.layout-page, .mobile-layout, .mini-layout, form[action="/_login"], input[name="password"]');
    if (!page) return false;
    const box = page.getBoundingClientRect();
    return box.width > 0 && box.height > 0;
  })()`;
  function clearDeadline() { clearTimeout(deadline); deadline = undefined; }
  function complete() { active = false; clearDeadline(); screen.hide(); }
  function fail(message) { if (!active) return; failed = true; clearDeadline(); screen.fail(message); }
  async function inspect() {
    if (!active || !documentReady || checking || contents.isDestroyed()) return;
    try { if (new URL(contents.getURL()).origin !== allowedOrigin()) return; } catch { return; }
    checking = true;
    const version = generation;
    try {
      const ready = await contents.executeJavaScript(readyScript);
      if (active && version === generation && ready) complete();
    } catch { /* A navigation can replace the inspected frame. The next document retries. */ }
    finally { checking = false; }
  }
  function begin() {
    ++generation; active = true; documentReady = false; failed = false;
    clearDeadline(); screen.show();
    deadline = setTimeout(() => fail('连接时间较长，请重新连接，或检查音乐站地址。'), timeout);
  }
  contents.on('did-start-navigation', (_event, _url, inPlace, mainFrame) => { if (mainFrame && !inPlace) begin(); });
  contents.on('dom-ready', () => { documentReady = true; if (active && !failed) screen.progress('连接已建立，正在加载音乐界面…'); void inspect(); });
  contents.on('did-finish-load', () => { documentReady = true; void inspect(); });
  contents.on('did-navigate', (_event, _url, status) => { if (status >= 400) fail('音乐站返回 HTTP ' + status + '，请重新连接。'); });
  contents.on('did-fail-load', (_event, code, _description, _url, mainFrame) => { if (mainFrame && code !== -3) fail('暂时连接不上音乐库，请检查网络后重试。'); });
  contents.on('unresponsive', () => fail('音乐界面暂时没有响应，请重新连接。'));
  window.on('unresponsive', () => fail('音乐界面暂时没有响应，请重新连接。'));
  contents.on('render-process-gone', () => { documentReady = false; fail('音乐界面意外退出，请重新连接。'); });
  poll = setInterval(() => { void inspect(); }, interval);
  function dispose() { active = false; ++generation; clearDeadline(); clearInterval(poll); }
  window.once('closed', dispose);
  return { ready: () => { documentReady = true; void inspect(); }, dispose };
}
module.exports = { watchStartup };
