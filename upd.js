// 1.12: автообновление пульта. Раз в 2 минуты (и при возвращении на вкладку) сверяем версии файлов в index.html на сайте
// с теми, что загружены сейчас. Если вышла новая версия — перезагружаемся, но не посреди мини-игры (рыбалка, уборка, хоровод, событие похода).
(() => {
  if (/[?&]mock=1/.test(location.search)) return;
  const files = root => { const m = {}; root.querySelectorAll('script[src],link[rel=stylesheet][href]').forEach(e => { const u = e.getAttribute('src') || e.getAttribute('href') || ''; const q = /^([^?#]+)\?v=([^&#]+)/.exec(u); if (q) m[q[1]] = q[2]; }); return m; };
  const mine = files(document);
  let pending = false, busyT = 0;
  const busy = () => ['fishing', 'elf-open', 'hor-open', 'hor-play'].some(c => document.body.classList.contains(c)) || (() => { const x = document.getElementById('xeBox'); return !!(x && x.style.display !== 'none' && x.offsetParent); })();
  function toast(t) { let el = document.getElementById('updToast'); if (!el) { el = document.createElement('div'); el.id = 'updToast'; el.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:2147483646;background:#2a1f12;border:1.5px solid #ffd27a;color:#ffe9b8;font:600 14px Rubik,system-ui,sans-serif;padding:8px 14px;border-radius:10px;box-shadow:0 4px 18px rgba(0,0,0,.5);pointer-events:none'; document.body.appendChild(el); } el.textContent = t; }
  function reloadSoon(sig) { if (busy()) { if (!busyT) toast('Вышла новая версия пульта — обновлю после мини-игры'); clearTimeout(busyT); busyT = setTimeout(() => reloadSoon(sig), 4000); return; }
    try { sessionStorage.setItem('rpgUpdSig', sig); } catch (e) {} toast('Вышла новая версия пульта — обновляю…'); setTimeout(() => location.reload(), 1500); }
  async function check() {
    if (pending || document.hidden) return;
    try { const r = await fetch(location.pathname + '?_=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return;
      const doc = new DOMParser().parseFromString(await r.text(), 'text/html'), theirs = files(doc), diff = Object.keys(theirs).filter(f => mine[f] !== theirs[f]);
      if (!diff.length) return; const sig = diff.map(f => f + '=' + theirs[f]).join('|');
      let last = ''; try { last = sessionStorage.getItem('rpgUpdSig') || ''; } catch (e) {} if (last === sig) return; // уже перезагружались ради этой версии — не зацикливаемся
      pending = true; reloadSoon(sig); } catch (e) {}
  }
  setInterval(check, 120000); document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); }); setTimeout(check, 20000);
  window.__updCheck = check;
})();
