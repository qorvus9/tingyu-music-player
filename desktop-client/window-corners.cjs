const os = require('node:os');
function attachWindowCorners(window) {
  if (process.platform !== 'win32' || Number(os.release().split('.')[2]) >= 22000) return;
  let last = '';
  function update() {
    if (window.isDestroyed() || window.isMinimized()) return;
    const [width, height] = window.getSize();
    const radius = window.isMaximized() || window.isFullScreen() ? 0 : 10;
    const signature = [width, height, radius].join(':');
    if (signature === last) return;
    const regions = [];
    if (!radius) regions.push({ x: 0, y: 0, width, height });
    else {
      regions.push({ x: 0, y: radius, width, height: height - 2 * radius });
      for (let y = 0; y < radius; y++) {
        const inset = Math.ceil(radius - Math.sqrt(radius * radius - (radius - y - .5) ** 2));
        regions.push({ x: inset, y, width: width - 2 * inset, height: 1 });
        regions.push({ x: inset, y: height - y - 1, width: width - 2 * inset, height: 1 });
      }
    }
    window.setShape(regions);
    last = signature;
  }
  for (const event of ['resize', 'maximize', 'unmaximize', 'restore', 'show', 'enter-full-screen', 'leave-full-screen']) window.on(event, update);
  update();
}
module.exports = { attachWindowCorners };
