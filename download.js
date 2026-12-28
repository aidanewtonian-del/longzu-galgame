'use strict';

// Serve the same ZIP as Releases while retaining its original Chinese filename.
// layout.bin contains the original ZIP records except for uncompressed media.
// archive.json gives the exact byte offsets of those 79 existing game files.
const save = document.getElementById('save');
const label = document.getElementById('label');
const message = document.getElementById('message');
const progress = document.getElementById('progress');
const sha = document.getElementById('sha').textContent.trim();
const nameOnDisk = '龙族galgame.zip';
const expectedSize = 176174336;
const media = /^game\/(?:art\/(?:[\w-]+\/)?[\w-]+\.png|sound\/[\w-]+\.mp3)$/;
let readyURL;

async function loadPart(path, signal, size) {
  for (let attempt = 0; ; attempt++) {
    const request = new AbortController();
    const abort = () => request.abort();
    signal.addEventListener('abort', abort, {once: true});
    const timer = setTimeout(abort, 45000);
    try {
      if (signal.aborted) throw Error('cancelled');
      const response = await fetch(path, {
        credentials: 'omit', mode: 'same-origin', signal: request.signal,
        cache: attempt ? 'reload' : 'default'
      });
      if (!response.ok) throw Error('HTTP ' + response.status);
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.length !== size) throw Error('unexpected length');
      return bytes;
    } catch (error) {
      if (signal.aborted || attempt >= 2) throw error;
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
    }
  }
}

async function prepare(signal) {
  const meta = await fetch('archive.json', {credentials:'omit', mode:'same-origin', signal,
    cache:'no-cache'}).then(r => {
      if (!r.ok) throw Error('missing archive manifest');
      return r.json();
    });
  if (meta.name !== nameOnDisk || meta.sha256 !== sha || meta.size !== expectedSize ||
      !Array.isArray(meta.parts) || meta.parts.length !== 79) throw Error('wrong archive version');

  let end = 0, remaining = expectedSize;
  for (const [url, position, length] of meta.parts) {
    if (!media.test(url) || !Number.isSafeInteger(position) || !Number.isSafeInteger(length) ||
        length <= 0 || position < end || position + length > expectedSize) throw Error('invalid ZIP layout');
    remaining -= length;
    end = position + length;
  }
  const layout = await loadPart('layout.bin', signal, remaining);
  const result = new Uint8Array(expectedSize);
  let at = 0, offset = 0;
  for (const [, position, length] of meta.parts) {
    const skip = position - at;
    result.set(layout.subarray(offset, offset + skip), at);
    offset += skip;
    at = position + length;
  }
  result.set(layout.subarray(offset), at);
  let next = 0, done = layout.length;
  async function worker() {
    while (next < meta.parts.length && !signal.aborted) {
      const [path, position, length] = meta.parts[next++];
      result.set(await loadPart(path, signal, length), position);
      done += length;
      progress.value = Math.floor(100 * done / expectedSize);
      label.textContent = '正在下载 ' + progress.value + '%';
    }
  }
  await Promise.all(Array.from({length:5}, worker));
  label.textContent = '正在校验文件…';
  const hash = await crypto.subtle.digest('SHA-256', result);
  const actual = Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2,'0')).join('');
  if (sha !== actual) throw Error('archive checksum mismatch');
  return URL.createObjectURL(new Blob([result], {type:'application/zip'}));
}

function download(url) {
  const link = document.createElement('a');
  link.download = nameOnDisk;
  link.href = url;
  document.body.append(link);
  link.click();
  link.remove();
}

if (window.isSecureContext && window.crypto?.subtle && window.fetch && window.AbortController) {
  save.hidden = false;
  message.textContent = '下载后会自动校验文件，请保持页面打开。';
  save.addEventListener('click', async () => {
    if (readyURL) return download(readyURL);
    const cancel = new AbortController();
    save.disabled = true;
    progress.value = 0;
    progress.hidden = false;
    label.textContent = '正在准备下载…';
    message.textContent = '请保持页面打开。网络不稳定时可改用下方 GitHub 直链。';
    const timeout = setTimeout(() => cancel.abort(), 15 * 60 * 1000);
    try {
      readyURL = await prepare(cancel.signal);
      download(readyURL);
      label.textContent = '再次保存 ' + nameOnDisk;
      message.textContent = '校验通过。若浏览器没有开始保存，请再点一次按钮。';
    } catch (error) {
      cancel.abort();
      label.textContent = '重新下载 ' + nameOnDisk;
      message.textContent = '未能完整下载并校验文件。请重试，或使用下方 GitHub 直链。';
    } finally {
      clearTimeout(timeout);
      progress.hidden = true;
      save.disabled = false;
    }
  });
}
