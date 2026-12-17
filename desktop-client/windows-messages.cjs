'use strict';
const path = require('node:path');
const { execFileSync } = require('node:child_process');
let cached;
function taskbarMessages() {
  if (process.platform !== 'win32') return {};
  if (cached) return cached;
  // These IDs are assigned per Windows session; never persist or hard-code them.
  // Only a fixed local Win32 declaration is executed, with no user/web input.
  const script = "Add-Type -TypeDefinition 'using System.Runtime.InteropServices; public static class TingyuWindowMessages { [DllImport(\"user32.dll\", CharSet=CharSet.Unicode)] public static extern uint RegisterWindowMessage(string name); }'; [TingyuWindowMessages]::RegisterWindowMessage('TaskbarButtonCreated'); [TingyuWindowMessages]::RegisterWindowMessage('TaskbarCreated')";
  try {
    const executable = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
    const output = execFileSync(executable, ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', script], { windowsHide: true, encoding: 'utf8', timeout: 5000, maxBuffer: 4096 });
    const ids = output.trim().split(/\s+/).map(Number);
    if (ids.length !== 2 || ids.some(id => !Number.isInteger(id) || id < 0xc000 || id > 0xffff)) throw new Error('Invalid registered message');
    cached = { buttonCreated: ids[0], taskbarCreated: ids[1] };
  } catch { cached = {}; }
  return cached;
}
module.exports = { taskbarMessages };
