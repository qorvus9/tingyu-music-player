'use strict';
const crypto = require('node:crypto');
function readSignedRelease(raw, publicKey) {
  if (typeof raw !== 'string' || Buffer.byteLength(raw) > 64 * 1024) throw new Error('更新信息格式不正确');
  const envelope = JSON.parse(raw);
  if (typeof envelope.payload !== 'string' || typeof envelope.signature !== 'string') throw new Error('更新信息缺少签名');
  const payload = Buffer.from(envelope.payload, 'base64');
  if (!crypto.verify(null, payload, publicKey, Buffer.from(envelope.signature, 'base64'))) throw new Error('更新信息签名校验失败，已停止更新');
  const release = JSON.parse(payload.toString('utf8'));
  if (release.schema !== 1 || !/^\d+\.\d+\.\d+$/.test(release.version)) throw new Error('更新版本格式不正确');
  const file = release.file;
  if (!file || file.name !== `Tingyu-Setup-${release.version}-x64.exe` || typeof file.sha512 !== 'string' || Buffer.from(file.sha512, 'base64').length !== 64 || !Number.isSafeInteger(file.size) || file.size < 1 || file.size > 1024 ** 3) throw new Error('更新安装包信息不正确');
  if (typeof release.notes !== 'string' || release.notes.length > 8000 || !Number.isFinite(Date.parse(release.releaseDate))) throw new Error('更新说明格式不正确');
  return release;
}
module.exports = { readSignedRelease };
