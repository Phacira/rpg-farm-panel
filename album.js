// 4.12: «Альбом коллекций» — книжка с анимацией открытия. Данные: ref.cl (каталог из игры) + me.col ("1101|0100…") + me.mnt (наставничество)
(function () {
  const E = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const ICON = { fish: '🐟', pet: '🐾', aura: '✨', cook: '🍲', alch: '⚗', garden: '🥕' };
  let root = null, tab = 0, data = null;

  function parse(me, ref) {
    const cl = (ref && ref.cl) || [], bits = String((me && me.col) || '').split('|');
    return cl.map((c, i) => { const b = bits[i] || '', items = c[5].map((it, k) => ({ nm: it[0], img: it[1], flt: it[2], col: it[3], has: b[k] === '1' }));
      const have = items.filter(x => x.has).length; return { id: c[0], nm: c[1], title: c[2], gold: c[3], tok: c[4], items, have, total: items.length, done: items.length > 0 && have === items.length }; });
  }
  function summary(me, ref) { const d = parse(me, ref); const dn = d.filter(c => c.done).length; return d.length ? (dn ? `собрано ${dn} из ${d.length}` : `${d.reduce((a, c) => a + c.have, 0)} из ${d.reduce((a, c) => a + c.total, 0)} предметов`) : ''; }

  function pic(it, big) {
    if (it.img) return `<img src="${E(it.img)}" alt=""${it.flt ? ` style="filter:${E(it.flt)}"` : ''} onerror="this.replaceWith(Object.assign(document.createElement('i'),{className:'alb-orb'}))">`;
    if (it.col) return `<i class="alb-orb" style="--oc:${E(it.col)}"></i>`;
    return '<i class="alb-orb"></i>';
  }
  function leftHtml(me) {
    const m = (me && me.mnt) || [];
    const rows = data.map((c, i) => `<button type="button" class="alb-tab${i === tab ? ' on' : ''}${c.done ? ' done' : ''}" data-tab="${i}">
        <span class="alb-ti">${ICON[c.id] || '📖'}</span><span class="alb-tn"><b>${E(c.nm)}</b><span class="alb-pb"><i style="width:${c.total ? Math.round(100 * c.have / c.total) : 0}%"></i></span></span>
        <span class="alb-tc">${c.done ? '<i class="alb-mini-seal">✓</i>' : `${c.have}/${c.total}`}</span></button>`).join('');
    const mt = m[1] === 1 ? `Ты ветеран. Ходи в пати-поход, гильд-поход или на босса с новичками (ур. ${m[4]} и ниже) — <b>+${m[5]} жетона</b>, ещё ${m[2]} раз за стрим. Наставлял: <b>${m[0]}</b>. За 10 — «Наставник», за 50 — «Мудрый наставник».`
      : m[1] === -1 ? `Ходи в поход или на босса с ветеранами (ур. ${m[3]}+) — <b>+30% опыта</b> за поход, на боссе <b>+100 золота и +60 опыта</b>.`
      : `Ветераны (ур. ${m[3] || 18}+) получают жетоны за походы и боссов вместе с новичками (ур. ${m[4] || 10} и ниже).`;
    return `<h3 class="alb-h">Содержание</h3><div class="alb-tabs">${rows}</div><div class="alb-ment"><b>🎓 Наставничество</b><p>${mt}</p></div>`;
  }
  function rightHtml() {
    const c = data[tab]; if (!c) return '<p class="alb-empty">Альбом пока пуст.</p>';
    const cards = c.items.map((it, k) => `<div class="alb-card${it.has ? ' has' : ''}" style="--d:${k * 45}ms"><div class="alb-pic">${pic(it)}${it.has ? '' : '<span class="alb-q">?</span>'}</div><small>${E(it.nm)}</small></div>`).join('');
    const rw = [+c.gold ? c.gold + ' золота' : '', +c.tok ? c.tok + ' жетонов' : '', c.id === 'deck' ? 'аура «Золотое сияние»' : '', c.id === 'fish' ? 'питомец «Золотая рыбка в пузыре»' : '', ({ cook: 'питомец «Ёжик-пекарь» (блюда держатся на 5% дольше)', alch: 'питомец «Жабка-алхимик» (зелья на 5% сильнее)', garden: 'питомец «Кротик-огородник» (шанс 5% на лишний овощ)', pet: 'питомец «Грифончик» (+5% опыта)', aura: 'питомец «Радужный светлячок» (+5% золота в походах)' })[c.id] || ''].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' и $1'); // 7.12: за рыб — ещё и питомец // 5.12: у колоды награда — аура, а не золото
    const seal = c.done ? `<div class="alb-seal done"><i class="alb-wax">✓</i><span>Собрано! Титул <b>«${E(c.title)}»</b>${rw ? `<br>${rw} — получено` : ''}</span></div>`
      : `<div class="alb-seal"><i class="alb-wax off">?</i><span>Собери все ${c.total} — титул <b>«${E(c.title)}»</b>${rw ? `,<br>${rw}` : ''}</span></div>`;
    return `<h3 class="alb-h">${ICON[c.id] || ''} ${E(c.nm)} <em>${c.have} / ${c.total}</em></h3><div class="alb-grid">${cards}</div>${seal}`;
  }
  function render(me, turn) {
    const L = root.querySelector('.alb-left'), Rt = root.querySelector('.alb-right');
    L.innerHTML = leftHtml(me);
    if (turn) { const sheet = document.createElement('div'); sheet.className = 'alb-flip'; root.querySelector('.alb-pages').appendChild(sheet); setTimeout(() => sheet.remove(), 650); Rt.classList.remove('in'); void Rt.offsetWidth; }
    Rt.innerHTML = rightHtml(); Rt.classList.add('in'); setTimeout(() => Rt.classList.remove('in'), 900); // анимация только при открытии/перелистывании
  }
  const PRE = {}; function preload() { data.forEach(c => c.items.forEach(it => { if (it.img && !PRE[it.img]) { const im = new Image(); im.decoding = 'async'; im.src = it.img; PRE[it.img] = im; } })); }
  function open(me, ref) {
    data = parse(me, ref); if (!data.length) return; preload();
    if (tab >= data.length) tab = 0;
    if (!root) {
      root = document.createElement('div'); root.className = 'alb-ov'; root.hidden = true;
      root.innerHTML = `<div class="alb-book"><button type="button" class="alb-x" aria-label="Закрыть">×</button>
        <div class="alb-pages"><div class="alb-page alb-left"></div><div class="alb-page alb-right"></div></div>
        <div class="alb-cover"><div class="alb-front"><div class="alb-orn"></div><div class="alb-ttl">Альбом<br>коллекций</div><div class="alb-who"></div><div class="alb-clasp"></div></div><div class="alb-back"></div></div></div>`;
      document.body.appendChild(root);
      root.addEventListener('click', e => {
        if (e.target === root || e.target.closest('.alb-x')) return close();
        if (e.target.closest('.alb-cover') && !root.classList.contains('open')) return root.classList.add('open');
        const t = e.target.closest('[data-tab]'); if (t) { const n = +t.dataset.tab; if (n !== tab) { tab = n; render(root._me, true); } }
      });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && root && !root.hidden) close(); });
    }
    root._me = me; root.querySelector('.alb-who').textContent = me && me.n ? me.n : '';
    render(me, false);
    root.hidden = false; root.classList.remove('open', 'out'); void root.offsetWidth; root.classList.add('show');
    setTimeout(() => { if (!root.hidden) root.classList.add('open'); }, 420); // обложка открывается сама
  }
  function close() { if (!root) return; root.classList.add('out'); root.classList.remove('open'); setTimeout(() => { root.hidden = true; root.classList.remove('show', 'out'); }, 520); }
  window.Album = { open, close, summary, parse };
})();
