/* Большой экран пульта — opt-in (кнопка «Большой экран» / ?big=1). Обычный вид по умолчанию. Кэш bs526. */
(function () {
  const W = 2560, H = 1440, KEY = 'rpgPanel.bigscreen', SEE_KEY = 'rpgPanel.bsSeen';
  const LOCS = [['town', '🏘', 'Город'], ['garden', '🌱', 'Огород'], ['lake', '🎣', 'Озеро'], ['camp', '🔥', 'Лагерь'], ['forest', '🌲', 'Лес'], ['boss', '👹', 'Босс'], ['dungeon', '🗝', 'Подземелье']];
  const hasLoc = l => l === 'dungeon' ? !!(window.__panel && window.__panel.state && ((window.__panel.state.locs && (window.__panel.state.locs.dungeon || []).length) || (window.__panel.state.me && window.__panel.state.me.loc === 'dungeon'))) : l !== 'lake' || !!(window.__panel && window.__panel.state && window.__panel.state.locs && window.__panel.state.locs.lake); // v11: озеро — только если оно есть в игре
  const LOCN = { camp: 'Лагерь', forest: 'Лес', boss: 'Босс', garden: 'Огород', town: 'Город', lake: 'Озеро', dungeon: 'Подземелье' };
  const CLSN = { warrior: 'Воин', archer: 'Лучник', mage: 'Маг', priest: 'Жрец', paladin: 'Паладин', assassin: 'Ассасин' };
  const MOB_RU = { dng_skel: 'Скелет-воин', dng_slime: 'Кристальная слизь', dng_bats: 'Стая летучих мышей', dng_beetle: 'Каменный жук', dng_ghost: 'Призрак-шахтёр', dng_knight: 'Рыцарь-скелет', dng_golem: 'Кристальный голем', dng_batking: 'Король летучих мышей', wolf: 'Волк', goblin: 'Гоблин', slime: 'Слизень', rat: 'Стая крыс', tree_spirit: 'Дух дерева', mimic: 'Мимик', ogre_boss: 'Огр', queen_boss: 'Королева-Матка', treant_king_boss: 'Король Трентов', goblin_saw: 'Гоблин с пилой', guild_wolf_alpha: 'Вожак стаи', guild_goblin_chief: 'Гоблин-вождь', guild_moss_golem: 'Мшистый голем' }; // 1.12: зимние и гильдейские мобы
  const MOB_H = { dng_skel: 260, /* 6.12z15: был 207 — мелковат рядом с героем */ dng_slime: 105, dng_bats: 125, dng_beetle: 120, dng_ghost: 170, dng_knight: 430, dng_golem: 400, dng_batking: 510, /* 6.12z8: стражи крупнее (были 335/303/380) */ slime: 100, goblin: 150, wolf: 130, rat: 64, tree_spirit: 170, mimic: 120, goblin_saw: 160, guild_wolf_alpha: 300, guild_goblin_chief: 290, guild_moss_golem: 320 };
  const MOB_GROUP = { rat: 3 };
  const MOB_PACK = [[-0.55, -0.34, 0.9], [0.55, -0.34, 0.9], [0, 0, 1]];
  const GUILD_RU = { fire: 'Огненный легион', moon: 'Лунные тени', gold: 'Золотой колос', silver: 'Серебряный лист' };
  const FOLD_KEY = 'rpgPanel.bsFold';
  let fold = { loc: false, bar: false, feed: false, party: false, quests: true }; // 5.12: задания по умолчанию свёрнуты
  try {
    const o = JSON.parse(localStorage.getItem(FOLD_KEY) || '{}');
    if (o && typeof o === 'object') { fold.loc = !!o.loc; fold.bar = !!o.bar; fold.feed = !!o.feed; fold.party = !!o.party; fold.goal = !!o.goal; fold.quests = 'quests' in o ? !!o.quests : true; }
  } catch (e) {}
  (function applyFoldQuery() {
    const m = /[?&]fold=([^&]*)/.exec(location.search);
    if (!m) return;
    const v = decodeURIComponent(m[1] || '');
    if (v === '0' || v === 'off') fold = { loc: false, bar: false, feed: false, party: false };
    else if (v === '1' || v === 'on') fold = { loc: true, bar: true, feed: true, party: true };
    else { const s = new Set(v.split(',').map(x => x.trim()).filter(Boolean)); fold.loc = s.has('loc'); fold.bar = s.has('bar'); fold.feed = s.has('feed'); fold.party = s.has('party'); }
  })();
  const $ = (s, r) => (r || document).querySelector(s);
  const ZOOM_OK = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('zoom', '2');
  const esc = s => window.__panel && __panel.esc ? __panel.esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const wantOn = () => { try { if (/[?&]big=1/.test(location.search)) return true; if (/[?&]big=0/.test(location.search)) return false; return localStorage.getItem(KEY) === '1'; } catch (e) { return /[?&]big=1/.test(location.search); } };

  // как в game.js: ogre/queen нарисованы лицом вправо — зеркалим, голова влево к героям; трент почти анфас.
  const BOSS_MIRROR = { ogre_boss: 1, troll_boss: 1, queen_boss: 1 };
  const BOSS_FILE = { ogre_boss: 'ogre_boss.png', troll_boss: 'ogre_boss.png', queen_boss: 'queen_boss.png', treant_boss: 'treant_king_boss.png', treant_king_boss: 'treant_king_boss.png', zubo_boss: 'zubo_boss.png' };
  // Сцена 2560×1440. Смена фона — правь только эти числа и файл img/<lair>.jpg.
  // floorY0/Y1 — полоса пола (ноги); rows — Y рядов (зад, середина, перед); scale — масштаб ряда (перспектива);
  // x0 — левый край строя; boss — ноги босса; clear — зазор до героев; h — высота спрайта босса.
  const BOSS_LAIR = {
    boss:        { floorY0: 860, floorY1: 1240, rows: [900, 1060, 1220], scale: [0.90, 0.95, 1], x0: 400, boss: [2040, 1140], clear: 420, h: 460 },
    boss_treant: { floorY0: 820, floorY1: 1240, rows: [940, 1080, 1220], scale: [0.86, 0.93, 1], x0: 400, boss: [2020, 1160], clear: 440, h: 500 },
    boss_zubo:   { floorY0: 930, floorY1: 1330, rows: [1000, 1150, 1300], scale: [0.80, 0.92, 1.04], x0: 400, boss: [1990, 1190], clear: 470, h: 520 }, // 30.11: вырубка Зубопила
    boss_queen:  { floorY0: 840, floorY1: 1240, rows: [960, 1090, 1220], scale: [0.86, 0.93, 1], x0: 400, boss: [2020, 1160], clear: 470, h: 460 }
  };
  function lairKeyOf(st) {
    const k = st && st.boss && st.boss.lair;
    if (k && BOSS_LAIR[k]) return k;
    const id = (st && st.boss && st.boss.key) || '';
    if (/zubo/.test(id)) return 'boss_zubo';
    if (/treant/.test(id)) return 'boss_treant';
    if (/queen/.test(id)) return 'boss_queen';
    return 'boss';
  }
  function lairSpotOf(st) { return BOSS_LAIR[lairKeyOf(st)] || BOSS_LAIR.boss; }
  function bossSrc(key) { const f = BOSS_FILE[key] || 'ogre_boss.png'; return 'img/boss/' + f; }
  function layoutBossHeroes(list, L) {
    const rowsY = L.rows, nR = rowsY.length, scales = L.scale || rowsY.map(() => 1);
    const xRight = L.boss[0] - L.clear, xLeft = L.x0 || 400;
    if (!list.length) return [];
    const ys = list.map(t => +t[2]);
    const yMin = Math.min(...ys), yMax = Math.max(...ys);
    const assigned = list.map(t => {
      const r = (yMax === yMin) ? nR - 1 : Math.max(0, Math.min(nR - 1, Math.round((+t[2] - yMin) / (yMax - yMin) * (nR - 1))));
      return { t: t.slice(), r };
    });
    for (let r = 0; r < nR; r++) {
      const row = assigned.filter(a => a.r === r).sort((a, b) => a.t[1] - b.t[1]);
      const n = row.length; if (!n) continue;
      const stagger = (r % 2) ? 50 : 0;
      const left = xLeft + stagger, right = xRight - (r % 2 ? 30 : 0);
      row.forEach((a, i) => {
        a.t[1] = n === 1 ? Math.round((left + right) / 2) : Math.round(left + i * (right - left) / Math.max(1, n - 1));
        a.t[2] = rowsY[r];
        a.t._hs = scales[r] || 1;
      });
    }
    return assigned.map(a => a.t).sort((a, b) => a[2] - b[2] || a[1] - b[1]);
  }
  function dockClassicBars(into) {
    ['castbox', 'rm49', 'tr495'].forEach(id => {
      const n = document.getElementById(id); if (!n || !into) return;
      if (!n._bsHome) n._bsHome = n.parentElement;
      if (n.parentElement !== into) into.appendChild(n);
    });
  }
  function undockClassicBars() {
    ['castbox', 'rm49', 'tr495'].forEach(id => {
      const n = document.getElementById(id);
      if (n && n._bsHome && n.parentElement !== n._bsHome) n._bsHome.appendChild(n);
    });
  }

  let on = false, logMine = false, bsLoc = 'camp', dockTab = 'q', dockOpen = false;
  let actorTween = { loc: '', nodes: Object.create(null), raf: 0, lastAt: 0 };

  function mount() {
    if ($('#bs')) return;
    const el = document.createElement('div');
    el.id = 'bs';
    el.innerHTML = `
      <div class="scene-wrap" id="bsWrap">
        <div class="scene" id="bsScene">
          <img class="bg" id="bsBg" alt="">
          <canvas class="bg live" id="bsLive" width="1920" height="1080" hidden></canvas>
          <div class="glow" id="bsGlow"></div>
          <button type="button" class="dog-hit" id="bsDog" title="Погладить пёсика" aria-label="Погладить пёсика" hidden></button>
          <div id="bsMerch"></div>
          <div id="bsActors"></div>
          <canvas class="bg live top" id="bsLiveTop" width="1920" height="1080" hidden></canvas>
          <div id="bsWalls" aria-hidden="true"></div>
          <div class="fx-layer" id="bsFx"></div>
        </div>
      </div>
      <div class="hud" id="bsHud">
        <button type="button" class="bs-off" id="bsOff">← Обычный пульт</button>
        <div class="loc-chip" id="bsChip"></div>
        <div class="unitframe" id="bsUnit"></div>
        <div class="bossbar" id="bsBoss" hidden></div>
        <div class="bsp-col" id="bsRight">
          <aside class="bsp goal" id="bsGoal" hidden></aside>
          <aside class="bsp quests" id="bsQuests"></aside>
          <aside class="bsp party" id="bsParty" hidden></aside>
          <button type="button" class="fold-tab party-tab" data-bsfold="party" title="Показать очередь">⚔ Очередь</button>
        </div>
        <button type="button" class="party-chip" id="bsPartyChip" hidden></button>
        <aside class="bsp feed" id="bsFeed">
          <header>📜 Журнал <span class="head-btns"><button type="button" class="exp" data-bslog="1">развернуть</button><button type="button" class="fold-chev" data-bsfold="feed" title="Свернуть журнал" aria-label="Свернуть журнал">▾</button></span></header>
          <div class="ftabs" id="bsFtabs"><button type="button" data-ft="all">Всё</button><button type="button" data-ft="me">Моё</button><button type="button" data-ft="fight">Бои</button><button type="button" data-ft="guild">Гильдия</button></div>
          <ul id="bsFeedList"></ul>
        </aside>
        <button type="button" class="fold-tab feed-tab" data-bsfold="feed" title="Показать журнал">📜 Журнал</button>
        <div class="ph-dock" id="bsDock">
          <div class="goal-strip" id="bsGoalStrip" hidden></div>
          <div class="dock-tabs" role="tablist">
            <button type="button" class="on" data-bstab="q">Задания</button>
            <button type="button" data-bstab="l">Журнал</button>
          </div>
          <div class="dock-pane on" id="bsDockQ"></div>
          <div class="dock-pane" id="bsDockL">
            <button type="button" class="exp wide" data-bslog="1">Развернуть журнал</button>
            <ul id="bsDockFeed"></ul>
          </div>
        </div>
        <nav class="micro" id="bsMicro"></nav>
        <button type="button" class="bjoin" id="bsJoin" hidden></button>
        <button type="button" class="fab" id="bsFab" hidden><span class="ic">⚔</span><small>Действия</small><b class="cnt"></b></button>
        <div class="bars-wrap">
          <div class="bar-group" data-grp="loc">
            <button type="button" class="fold-chev" data-bsfold="loc" title="Свернуть локации" aria-label="Свернуть локации">▾</button>
            <nav class="locbar" id="bsLocbar"></nav>
          </div>
          <button type="button" class="fold-tab loc-tab" data-bsfold="loc" title="Показать локации">🗺️ Локации</button>
          <div class="bar-group" data-grp="bar">
            <button type="button" class="fold-chev" data-bsfold="bar" title="Свернуть кнопки" aria-label="Свернуть кнопки">▾</button>
            <nav class="actionbar" id="bsBar"></nav>
          </div>
          <button type="button" class="fold-tab bar-tab" data-bsfold="bar" title="Показать кнопки">⚔️ Кнопки</button>
        </div>
      </div>
      <div class="overlay" id="bsOverlay" hidden>
        <div class="window" role="dialog">
          <header class="win-h"><h2 id="bsInvTitle">Инвентарь</h2><button class="x" id="bsInvX" type="button" aria-label="Закрыть">✕</button></header>
          <div class="inv-body" id="bsInvBody"></div>
        </div>
      </div>
      <div class="overlay sheet" id="bsSheet" hidden>
        <div class="window sheet-win" role="dialog">
          <header class="win-h"><h2 id="bsSheetTitle">Ещё</h2><button class="x" id="bsSheetX" type="button" aria-label="Закрыть">✕</button></header>
          <div class="sheet-body" id="bsSheetBody"></div>
        </div>
      </div>
      <div class="zoom-ctl" id="bsZoom" aria-label="Масштаб сцены">
        <button type="button" data-z="in" title="Приблизить" aria-label="Приблизить">+</button>
        <button type="button" data-z="out" title="Отдалить" aria-label="Отдалить">−</button>
        <button type="button" data-z="reset" title="Сбросить масштаб" aria-label="Сбросить масштаб">1×</button>
        <button type="button" data-z="me" title="Мой герой" aria-label="Мой герой" hidden>🎯</button>
      </div>
      <div class="bs-toasts" id="bsToasts" hidden aria-live="polite"></div>
      <div class="bs-tips" id="bsTips" hidden></div>
      <div class="bs-invite" id="bsInvite" hidden></div>
      <div class="bs-hint" id="bsHint" hidden></div>
      <div class="log-overlay" id="bsLogOv" hidden>
        <div class="log-win" role="dialog">
          <header class="win-h">
            <h2>📜 Журнал (15 мин)</h2>
            <span class="logf"><button type="button" data-bslf="0" class="on">все</button><button type="button" data-bslf="1">мои</button></span>
            <button class="x" id="bsLogX" type="button" aria-label="Закрыть">✕</button>
          </header>
          <div class="log-body" id="bsLogBody"></div>
        </div>
      </div>`;
    document.body.appendChild(el);

    $('#bsOff').onclick = () => setOn(false);
    $('#bsInvX').onclick = () => setInv(false);
    $('#bsOverlay').addEventListener('click', e => { if (e.target.id === 'bsOverlay') setInv(false); });
    $('#bsLogX').onclick = () => setLog(false);
    $('#bsLogOv').addEventListener('click', e => { if (e.target.id === 'bsLogOv') setLog(false); });
    $('#bsSheetX').onclick = () => setSheet(false);
    const pchip = $('#bsPartyChip');
    if (pchip) pchip.onclick = () => { if (pchip.dataset.k === 'dng' && window.__dngMenu) { window.__dngMenu(); return; } setSheet('party'); }; /* 11.12: плашка подземелья открывает подземелье, а не пати-поход */
    $('#bsSheet').addEventListener('click', e => { if (e.target.id === 'bsSheet') setSheet(false); });
    $('#bsLocbar').addEventListener('click', e => {
      const b = e.target.closest('button[data-loc]'); if (!b) return;
      { const r9 = $('#bs'); if (r9.classList.contains('phone-p')) { if (b.classList.contains('on') && !r9.classList.contains('loc-open')) { r9.classList.add('loc-open'); r9.classList.remove('act-open'); return; } r9.classList.remove('loc-open'); } } // 3.12: телефон — локации раскрываются столбиком
      bsLoc = b.dataset.loc; setInv(false); setLog(false); setSheet(false); { const z = camZ; resetCam(); camZ = z; } // зум сохраняется между локациями, сбрасывается только положение камеры
      if (window.__panel && __panel.setTab) __panel.setTab(bsLoc); else sync();
    });
    $('#bsUnit').addEventListener('click', () => { if (on && ctx().me) setInv(true, 'Мой герой'); });
    $('#bsUnit').setAttribute('role', 'button');
    $('#bsUnit').setAttribute('title', 'Открыть карточку героя');
    const onBarClick = e => {
      const b = e.target.closest('button[data-i], button[data-ui]'); if (!b || b.disabled) return;
      if (b.dataset.ui === 'inv') return setInv(true);
      if (b.dataset.ui === 'log') return setLog(true);
      if (b.dataset.ui === 'news') return setNews();
      if (b.dataset.ui === 'fame') { if (window.__fameOpen) window.__fameOpen(); return; } /* 11.12 */
      if (b.dataset.ui === 'quests') return setSheet('quests');
      if (b.dataset.ui === 'more') return setSheet('more');
      const i = +b.dataset.i, defs = lastDefs[i];
      if (!defs) return;
      if (defs._ui === 'inv') return setInv(true);
      if (defs._ui === 'log') return setLog(true);
      if (defs._ui === 'news') return setNews();
      if (defs._ui === 'fame') { if (window.__fameOpen) window.__fameOpen(); return; }
      if (defs[2] && window.__bossLeft && __bossLeft(defs[2])) return;
      if (window.PanelActions && PanelActions.activate) PanelActions.activate(defs);
    };
    $('#bsBar').addEventListener('click', onBarClick);
    $('#bsJoin').addEventListener('click', e => { const i = +$('#bsJoin').dataset.i, d = lastDefs[i]; if (d && window.PanelActions) PanelActions.activate(d); });
    $('#bsFab').addEventListener('click', () => { const r = $('#bs'); r.classList.toggle('act-open'); r.classList.remove('loc-open'); });
    $('#bsBar').addEventListener('click', () => { if ($('#bs').classList.contains('phone-p')) setTimeout(() => $('#bs').classList.remove('act-open'), 50); }, true);
    $('#bsMicro').addEventListener('click', e => { const b = e.target.closest('button[data-ui]'); if (!b) return; if (b.dataset.ui === 'off') return setOn(false); if (b.dataset.ui === 'coll') { if (window.__collOpen) window.__collOpen(); return; } if (b.dataset.ui === 'boo') { try { const P = window.__panel, st = P && P.state, D = PanelActions.defs({ online: st && st.online, tab: 'me', me: st && st.me, ref: st && st.ref }), it = (D.me || []).find(x => x && x._bst); if (it) PanelActions.activate(it); } catch (x) {} return; } if (b.dataset.ui === 'bst') { window.__bstOpen = !window.__bstOpen; fillThanks(); return; } onBarClick(e); }); // 4.12: коллекции
    $('#bsFtabs').addEventListener('click', e => { const b = e.target.closest('button[data-ft]'); if (!b) return; feedTab = b.dataset.ft; try { localStorage.setItem('bs_ftab', feedTab); } catch (x) { } fillFeed(ctx()); });
    $('#bsSheet').addEventListener('click', onBarClick);
    document.addEventListener('click', e => {
      if (e.target.closest('[data-bslog]')) { e.preventDefault(); setLog(true); }
      const lf = e.target.closest('[data-bslf]');
      if (lf) { logMine = lf.dataset.bslf === '1'; fillLog(); }
      const fb = e.target.closest('#bs [data-bsfold]');
      if (fb) {
        const k = fb.dataset.bsfold;
        if (k === 'loc' || k === 'bar' || k === 'feed' || k === 'party' || k === 'goal' || k === 'quests') {
          e.preventDefault();
          fold[k] = !fold[k];
          try { localStorage.setItem(FOLD_KEY, JSON.stringify(fold)); } catch (err) {}
          applyFold();
        }
      }
      const tab = e.target.closest('#bs [data-bstab]');
      if (tab) {
        const id = tab.dataset.bstab;
        if (dockOpen && dockTab === id) dockOpen = false;
        else { dockOpen = true; dockTab = id; }
        applyDock();
      }
    });
    addEventListener('resize', requestLayout);
    if (window.visualViewport) {
      visualViewport.addEventListener('resize', requestLayout);
    }
    document.addEventListener('touchmove', function (e) {
      if (!on) return;
      const ok = e.target.closest && e.target.closest('#bs .dock-pane, #bs .log-body, #bs .inv-body, #bs .sheet-body, #bs .actionbar, #bs .window, #bs .bossbar, #bs .qdone, #bs .bsp-col, #sheet, .sheet, .overlay'); // n2: окна кузницы/пульта и список заданий тоже листаются пальцем
      if (!ok && !scrollUp(e.target)) e.preventDefault(); /* 6.12x: любое окно с прокруткой листается пальцем (гайды, рыбалка, эльфы, бусти и т. д.) */
    }, { passive: false });
    function scrollUp(el) { for (let n = el; n && n !== document.body && n.nodeType === 1; n = n.parentElement) { if (n.id === 'bs' || n.id === 'bsStage') return false; const cs = getComputedStyle(n); if (/(auto|scroll)/.test(cs.overflowY + cs.overflowX) && (n.scrollHeight > n.clientHeight + 1 || n.scrollWidth > n.clientWidth + 1)) return true; } return false; }
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => { if (on) requestLayout(); });
      ['bsBoss', 'bsBar', 'bsDock'].forEach(id => { const n = document.getElementById(id); if (n) ro.observe(n); });
    }
    bindZoom();
    tagKind();
  }

  function applyDock() {
    const dock = $('#bsDock');
    if (dock) dock.classList.toggle('collapsed', !dockOpen);
    document.querySelectorAll('#bs [data-bstab]').forEach(x => x.classList.toggle('on', dockOpen && x.dataset.bstab === dockTab));
    const q = $('#bsDockQ'), l = $('#bsDockL');
    if (q) q.classList.toggle('on', dockOpen && dockTab === 'q');
    if (l) l.classList.toggle('on', dockOpen && dockTab === 'l');
    if (on) layout();
  }
  function applyFold() {
    const root = $('#bs'); if (!root) return;
    root.classList.toggle('fold-loc', !!fold.loc);
    root.classList.toggle('fold-bar', !!fold.bar);
    root.classList.toggle('fold-feed', !!fold.feed);
    root.classList.toggle('fold-party', !!fold.party);
    root.classList.toggle('fold-goal', !!fold.goal); root.classList.toggle('fold-quests', !!fold.quests); // n2
    const lab = { loc: fold.loc ? 'Показать локации' : 'Свернуть локации', bar: fold.bar ? 'Показать кнопки' : 'Свернуть кнопки', feed: fold.feed ? 'Показать журнал' : 'Свернуть журнал', party: fold.party ? 'Показать очередь' : 'Свернуть очередь' };
    root.querySelectorAll('[data-bsfold]').forEach(b => {
      const k = b.dataset.bsfold, a = lab[k];
      if (a) { b.setAttribute('title', a); b.setAttribute('aria-label', a); }
      if (b.classList.contains('fold-chev')) b.textContent = fold[k] ? '▸' : '▾';
    });
    if (on) layout();
  }

  function hasSeen() {
    try {
      if (localStorage.getItem(SEE_KEY) === '1') return true;
      const v = localStorage.getItem(KEY);
      return v === '0' || v === '1';
    } catch (e) { return false; }
  }
  function markSeen() {
    try { localStorage.setItem(SEE_KEY, '1'); } catch (e) {}
    const b = $('#bsEnter');
    if (!b) return;
    b.classList.add('seen');
    b.setAttribute('aria-label', 'Большой экран');
    const badge = b.querySelector('.bs-new');
    if (badge) badge.remove();
  }
  function enterBtn() {
    const h = document.querySelector('#panel h1');
    if (!h || $('#bsEnter')) return;
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'bsEnter';
    b.appendChild(document.createTextNode('🖥 Большой экран'));
    if (hasSeen()) {
      b.classList.add('seen');
      b.setAttribute('aria-label', 'Большой экран');
    } else {
      const s = document.createElement('span');
      s.className = 'bs-new'; s.textContent = 'НОВОЕ';
      b.appendChild(s);
      b.setAttribute('aria-label', 'Большой экран, новый режим');
    }
    b.onclick = () => setOn(true);
    h.appendChild(b);
  }

  const VP_CLASSIC = 'width=device-width,initial-scale=1';
  const VP_BS = 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover';
  function setViewport(bs) {
    let m = document.querySelector('meta[name="viewport"]');
    if (!m) { m = document.createElement('meta'); m.name = 'viewport'; document.head.appendChild(m); }
    m.setAttribute('content', bs ? VP_BS : VP_CLASSIC);
  }
  function clearBsStyles() {
    const root = document.getElementById('bs');
    if (!root || !root.style) return;
    root.style.top = root.style.right = root.style.bottom = root.style.left = '';
    root.style.width = root.style.height = '';
    root.style.removeProperty('--barsH');
    root.style.removeProperty('--unitH');
    root.style.removeProperty('--bossH');
  }

  function setOn(v) {
    on = !!v;
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
    if (on) markSeen();
    if (!on) { undockClassicBars(); setSheet(false); clearBsStyles(); paintToasts([]); }
    document.body.classList.toggle('bs-on', on);
    document.documentElement.classList.toggle('bs-on', on);
    setViewport(on);
    if (on) { actorTween = { loc: '', nodes: Object.create(null), raf: 0, lastAt: 0 }; mount(); applyDock(); applyFold(); const t = window.__panel && __panel.tab; if (t && t !== 'me') bsLoc = t; else if (__panel && __panel.state && __panel.state.me && __panel.state.me.loc) bsLoc = __panel.state.me.loc; sync(); }
    else if (window.__panel) __panel.render();
  }

  function ctx() {
    const P = window.__panel, st = P && P.state, user = P && P.user;
    const online = !!(st && st.online && (st.stream || (st.ref && st.ref.stream)));
    return { online, tab: bsLoc, me: online && st ? st.me : null, ref: st && st.ref, state: st, user };
  }

  const FISHER_OK = /^(archer|assassin|mage|paladin|priest|warrior)$/;
  function fisherUrl(t) { const k6 = String(t[6] || ''), g = t[11] === 'f' || /_f_/.test(k6) ? 'f' : 'm'; return 'img/fish/fisher_' + t[3] + '_' + g + '.png?v=3'; }
  // 1.12: украшения на голове. Точка макушки приходит из игры (t[20] = [id, доля ширины, доля высоты]), но картинки героев на сайте
  // нарисованы иначе, чем в OBS, поэтому для каждого класса/пола — своя подгонка FIT (x, y — сдвиг в долях высоты героя, s — размер).
  const DECO_IMG = { kolpak: { w: 2.35, ay: 0.8, oy: 0.55, flip: 1 }, kolpak_mage: { w: 3.1, ay: 0.82, oy: 0.2, flip: 1 }, mish: { w: 2.25, ay: 0.5, oy: 0.12, sq: 0.52 }, roga: { w: 2.3, ay: 0.92, oy: 0 }, snezh: { w: 0.7, ay: 0.5, oy: 0.3, ox: 0.62 }, venok: { w: 2.3, ay: 0.5, oy: 0.12, sq: 0.52 }, zvezda: { w: 1.2, ay: 0.5, oy: -0.95, bob: 1 } };
  const HAT_PL = { kolpak: { k: 1.6, by: 0.93, bx: 0.6 } }; /* 24.12: колпак по лбу — как в игре; d[3] = ширина головы */
  const hatBox = (d, H, W, flip, ratio) => { const P = HAT_PL[d[0]]; if (!P || !(+d[3])) return null; const rx = flip ? 1 - (+d[1]) : +d[1], cx = -W / 2 + rx * W, by = -H + (+d[2]) * H, w = (+d[3]) * H * P.k, h = w * ratio, bx = flip ? 1 - P.bx : P.bx; return { l: cx - bx * w, t: by - P.by * h, w, h }; };
  const FIT = window.__decoFit = Object.assign({"warrior_m_kolpak": {"x": -0.02, "y": 0.018, "s": 0.93}, "warrior_f_kolpak": {"x": -0.02, "y": 0.018, "s": 1.05}, "priest_m_kolpak": {"x": -0.035, "y": 0.02, "s": 0.85}, "priest_f_kolpak": {"x": -0.015, "y": 0.03, "s": 0.85}, "archer_m_kolpak": {"x": -0.02, "y": 0.018, "s": 0.93}, "archer_f_kolpak": {"x": -0.02, "y": 0.008, "s": 0.92}, "paladin_m_kolpak": {"x": -0.02, "y": 0.018, "s": 0.93}, "paladin_f_kolpak": {"x": -0.02, "y": 0.018, "s": 1.0}, "assassin_m_kolpak": {"x": -0.02, "y": 0.018, "s": 0.93}, "assassin_f_kolpak": {"x": -0.02, "y": 0.018, "s": 1.0}, "mage_m_kolpak": {"x": 0.06, "y": 0.14, "s": 0.95}, "mage_f_kolpak": {"x": 0.06, "y": 0.14, "s": 0.95}, "mage_m_kolpak_mage": {"x": -0.04, "y": -0.03, "s": 0.95}, "mage_f_kolpak_mage": {"x": -0.04, "y": -0.03, "s": 0.95}, "mage_roga_n": {"x": 0.07, "y": 0.11, "s": 0.85}, "mage_roga_g": {"x": -0.02, "y": 0.0, "s": 0.85}, "mage_venok_n": {"x": 0.07, "y": 0.075, "s": 0.9}, "mage_venok_g": {"x": -0.01, "y": -0.04, "s": 0.9}, "mage_mish_n": {"x": 0.07, "y": 0.075, "s": 0.9}, "mage_mish_g": {"x": -0.01, "y": -0.04, "s": 0.9}, "mage_snezh_n": {"x": 0.08, "y": 0.07, "s": 1}, "mage_snezh_g": {"x": 0, "y": 0, "s": 1}, "mage_zvezda_n": {"x": 0.0, "y": 0.17, "s": 0.9}, "mage_zvezda_g": {"x": 0.0, "y": 0.17, "s": 0.9}} /* 1.12: подогнано с Phacia по шагам */, window.__decoFit || {});
  const DECO_DY = { roga: 0.06, mish: 0.025, venok: 0.025, snezh: 0.015, zvezda: 0.03 }; // остальные украшения пока — общий сдвиг вниз (картинки сайта ниже макушки)
  const fitOf = (cls, g, id, gd) => FIT[cls + '_' + g + '_' + id + '_' + gd] || FIT[cls + '_' + id + '_' + gd] || FIT[cls + '_' + g + '_' + id] || FIT[cls + '_' + g] || { x: 0, y: (DECO_DY[id] || 0) * (cls === 'mage' ? 1.6 : 1), s: 1 };
  // 3.12: та же посадка украшения для маленькой карты пульта (координаты от точки ног, вверх — минус)
  window.__decoRect = (cls, sex, gd, d, H, W, flip, dimRatio) => { if (!Array.isArray(d) || !DECO_IMG[d[0]]) return null; const id = d[0], mageK = cls === 'mage' && /^kolpak/.test(id), D = mageK ? DECO_IMG.kolpak_mage : DECO_IMG[id], F = fitOf(cls || '', sex || 'm', id, gd), u = H * 0.13, fl = flip ? -1 : 1;
    { const hb = !mageK && hatBox(d, H, W, flip, dimRatio || 1); if (hb) return Object.assign(hb, { mirror: !!flip, src: 'img/winter/deco_' + id + '.png?v=3' }); }
    const ax = (+d[1] || 0.5) + (F.x || 0) * H / W, rx = flip ? 1 - ax : ax, MO = D.mage && cls === 'mage' ? D.mage : D, hx = -W / 2 + rx * W + fl * (MO.ox || 0) * u, hy = -H + (+d[2] || 0) * H + MO.oy * u + (F.y || 0) * H, w = D.w * u * (F.s || 1), h = w * (dimRatio || 1) * (D.sq || 1);
    return { l: hx - w / 2, t: hy - D.ay * h, w, h, mirror: !!(flip && D.flip), src: 'img/winter/deco_' + String(id).replace('_mage', '') + '.png?v=3' }; };
  window.__sprUrl = t => sprUrl(t);
  function decoApply(el, d, flip) {
    let di = el.querySelector('img.deco'); const D0 = Array.isArray(d) && DECO_IMG[d[0]];
    const im = el.querySelector('img:not(.deco)');
    if (!D0) { if (di) di.remove(); return; }
    if (!im) return;
    if (!di) { di = document.createElement('img'); di.className = 'deco'; di.alt = ''; el.insertBefore(di, im.nextSibling); }
    const src = 'img/winter/deco_' + String(d[0]).replace('_mage', '') + '.png?v=3'; if (di.getAttribute('src') !== src) di.src = src;
    const place = () => { const H = im.offsetHeight || 192, W = im.naturalWidth && im.naturalHeight ? H * im.naturalWidth / im.naturalHeight : H * 0.62, u = H * 0.13, fl = flip ? -1 : 1;
      const id = d[0], mageK = el.dataset.cls === 'mage' && /^kolpak/.test(id), D = mageK ? DECO_IMG.kolpak_mage : DECO_IMG[id], F = fitOf(el.dataset.cls || '', el.dataset.sex || 'm', id, /^none_/.test(im.getAttribute('src').replace(/^.*\//, '')) ? 'n' : 'g'); /* gd: без гильдии (n) и в гильдии (g) — у магов разные шляпы */ // маг: всегда большой колпак поверх шляпы
      const MO = D.mage && el.dataset.cls === 'mage' ? D.mage : D, ax = (+d[1] || 0.5) + (F.x || 0) * H / W, rx = flip ? 1 - ax : ax, hx = -W / 2 + rx * W + fl * (MO.ox || 0) * u, hy = -H + (+d[2] || 0) * H + MO.oy * u + (F.y || 0) * H;
      { const hb = !mageK && di.naturalWidth && hatBox(d, H, W, flip, di.naturalHeight / di.naturalWidth); if (hb) { di.style.cssText = `position:absolute;left:${hb.l.toFixed(1)}px;top:${hb.t.toFixed(1)}px;width:${hb.w.toFixed(1)}px;height:${hb.h.toFixed(1)}px;pointer-events:none;transform:${flip ? 'scaleX(-1)' : 'none'};filter:none;animation:none`; return; } }
      const w = D.w * u * (F.s || 1), h = di.naturalWidth ? w * di.naturalHeight / di.naturalWidth * (D.sq || 1) : w * (D.sq || 1);
      di.style.cssText = `position:absolute;left:${(hx - w / 2).toFixed(1)}px;top:${(hy - D.ay * h).toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;pointer-events:none;transform:${flip && D.flip ? 'scaleX(-1)' : 'none'};filter:none`  + (D.bob ? ';animation:decoBob 3s ease-in-out infinite' : ';animation:none'); };
    place(); if (!im.complete) im.addEventListener('load', place, { once: true }); if (!di.complete) di.addEventListener('load', place, { once: true });
  }
  function sprUrl(t) {
    const k6 = String(t[6] || '').replace(/_sit$/, '');
    const sit = t[5] === 'sleep', hair = t[7] || '';
    // h8: сидячие спрайты убраны — спящие тоже рисуются стоя (новый стиль)
    const key = (hair && k6 && !/_(black|blond|chestnut|red|chestnut_loose)(_beard)?$/.test(k6)) ? k6 + '_' + hair : k6; // v8.6: ключ из игры уже с волосами — не дописываем старый цвет (grey/lightbrown → нет файла → мыльная запасная картинка)
    return key ? 'img/h7/' + key + '.webp?v=' + (/_priest_/.test(key) ? 'h8p' : /_f_assassin_|_paladin_/.test(key) ? 'h8f' : 'h8') : '';
  }
  // v8.8: на ПК сцена мелкая (≈0.45 от 2560) — герои ~115 px, детали теряются. Крупнее на 20%, когда сцена ужата сильнее 0.6.
  // v8.8b: на ПК (мышь) герои на 20% крупнее — постоянно, без пересчёта по размеру экрана (иначе при переносе окна на другой монитор герои «прыгали»)
  const BIGK = (window.matchMedia && matchMedia('(pointer: fine)').matches) ? 1.2 : 1;
  function bigK() { return BIGK; }
  function sprFb(t) {
    const k6 = String(t[6] || '').replace(/_sit$/, '');
    const hair = t[7] || '';
    const key = (hair && k6 && !/_(black|blond|chestnut|red|chestnut_loose)(_beard)?$/.test(k6)) ? k6 + '_' + hair : k6; // v8.6: ключ из игры уже с волосами — не дописываем старый цвет (grey/lightbrown → нет файла → мыльная запасная картинка)
    return key ? 'img/h/' + (key) + '.webp?v=' + (/_priest_/.test(key) ? 'h8p' : /_f_assassin_|_paladin_/.test(key) ? 'h8f' : 'h8') : (k6 ? 'img/h/' + k6 + '.webp' : '');
  }

  const WINTER_BG = { camp: 1, town: 1, garden: 1, forest: 1, boss: 1, boss_queen: 1, boss_treant: 1 }; // v12: зимние фоны (img/winter/)
  const WFORCE = /[?&]winter=1/.test(location.search); // тест: ?winter=1 — зимний вид без зимы в игре
  let WLAST = (() => { try { return localStorage.getItem('bs_winter') === '1'; } catch (e) { return false; } })(); // 5.12: пока снимок не пришёл — помним, была ли зима (раньше на секунду мелькала осень)
  function winterOn(st) { const ref = st && st.ref; if (!ref || (!('wn' in ref) && !('wl' in ref))) return WFORCE || WLAST; const on = !!((ref.wn && ref.wn.on) || ref.wl); /* 22.12: «просто зима» до конца февраля */ if (on !== WLAST) { WLAST = on; try { localStorage.setItem('bs_winter', on ? '1' : '0'); } catch (e) { } } return WFORCE || on; }
  /* 6.12k: в подземелье — только свой отряд: [24] у героя и [5] у моба — номер отряда; без героя в подземелье — отряд, что сейчас в OBS */
  /* 6.12z16: ловушка подземелья — надпись и цветной туман, как в OBS */
  setInterval(() => { try { const bs = document.getElementById('bs'), st = window.__panel && window.__panel.state; if (!bs || !st || (bs.dataset.view || '') !== 'dungeon') return; const T = st.ref && st.ref.dtrap; if (!T) return; const r = dngRunOf(st) || st.drun, k = r && T[r] ? r : Object.keys(T)[0], v = k && T[k]; if (!v || window.__dtrapT === v[3]) return; window.__dtrapT = v[3]; if (Date.now() - v[3] > 6000) return;
    const C = { poison: '156,255,90', spikes: '255,176,138', crystal: '159,232,255', lava: '255,138,58' }[v[0]] || '182,255,122'; let el = document.getElementById('bsTrap'); if (!el) { el = document.createElement('div'); el.id = 'bsTrap'; el.style.cssText = 'position:absolute;inset:0;z-index:4;pointer-events:none;transition:opacity .4s'; bs.appendChild(el); }
    el.innerHTML = '<div style="position:absolute;left:0;right:0;bottom:0;height:55%;background:linear-gradient(to bottom,rgba(' + C + ',0),rgba(' + C + ',.32))"></div><div style="position:absolute;left:50%;top:32%;transform:translateX(-50%);font:800 30px Rubik,system-ui,sans-serif;color:rgb(' + C + ');text-shadow:0 2px 0 #000,0 0 12px rgba(0,0,0,.8);white-space:nowrap">' + v[1] + ' Ловушка: ' + String(v[2]).replace(/[<>&]/g, '') + '!</div>';
    el.style.opacity = '1'; el.hidden = false; clearTimeout(el._t); el._t = setTimeout(() => { el.style.opacity = '0'; setTimeout(() => { el.hidden = true; }, 450); }, 2600); } catch (e) {} }, 400);
  function dngRunOf(st) { const L = (st && st.locs && st.locs.dungeon) || [], me = st && st.me && String(st.me.n || st.me.name || st.me.u || '').toLowerCase(), r = me && L.find(t => String(t[0]).toLowerCase() === me); return (r && r[24]) || (st && st.drun) || ''; }
  function bgOf(l, st) {
    if (l === 'dungeon') { const r9 = dngRunOf(st), R9 = (st && st.ref) || {}, th9 = (st && st.dths && st.dths[r9]) || (R9.dths && R9.dths[r9]) || (st && st.dth) || R9.dth || ''; /* 6.12z15: через ретранслятор зал приходит в ref */ return 'img/dungeon/bg_' + (/^[a-z]{3,10}$/.test(th9) ? th9 : 'crypt') + '.jpg?v=d2'; }
    if (false) return 'img/dungeon/bg_' + (st && /^[a-z]{3,10}$/.test(st.dth || '') ? st.dth : 'crypt') + '.jpg?v=d1'; /* 6.12i: зал подземелья — тот, где идёт поход */
    if (winterOn(st)) { const k = l === 'boss' && st.boss && st.boss.lair && /^boss_[a-z0-9_]{1,24}$/.test(st.boss.lair) ? st.boss.lair : (l || 'camp'); if (WINTER_BG[k]) return 'img/winter/' + k + '.jpg?v=' + (k === 'garden' ? 'w2' : 'w1'); } /* 6.12z: огород без котла */
    if (l === 'boss' && st && st.boss && st.boss.lair && /^boss_[a-z0-9_]{1,24}$/.test(st.boss.lair)) return 'img/' + st.boss.lair + '.jpg?v=live6';
    return 'img/' + (l || 'camp') + '.jpg?v=' + (l === 'camp' || !l ? 'live1' : l === 'garden' ? 'live2b' : l === 'town' ? 'live3' : l === 'forest' ? 'live4' : l === 'boss' ? 'live6' : l === 'lake' ? 'lake1' : 'bs518');
  }

  let lastDefs = [], lastMore = [], sheetKind = '', tipCmds = new Set();

  function barDefs(c) {
    const D = window.PanelActions && PanelActions.defs ? PanelActions.defs(c) : {};
    let list = (D[c.tab === 'dungeon' ? 'forest' : c.tab] || []).slice(); /* 6.12i: в подземелье — те же кнопки, что в лесу (там и «Подземелье») */
    if (c.tab === 'camp') {
      const have = new Set(list.map(d => d[2]));
      (D.forest || []).forEach(d => { if (!Array.isArray(d) || (d[2] === 'поход' && typeof d[3] === 'function')) return; /* «Мини-игры» — инструкция, не поход */ const k = d[1] === 'Походы' ? 'поход' : d[2]; if (/^(поход|пати|ход)$/.test(k) && !have.has(k)) { list.push(d); have.add(k); } }); /* 6.12x: бета собирает походы в одну кнопку «Походы» — в лагере тоже она */
      // «В поход» и «Пати» — в начало, как в макете
      const pri = ['поход', 'пати', 'ход'];
      const pk = d => d[1] === 'Походы' ? 'поход' : d[2]; list = list.slice().sort((a, b) => (pri.indexOf(pk(a)) + 1 || 99) - (pri.indexOf(pk(b)) + 1 || 99));
    }
    list = list.concat([
      { _ui: 'inv', 0: '🎒', 1: 'Инвентарь', 4: '' },
      { _ui: 'log', 0: '📜', 1: 'Журнал', 4: '' },
      { _ui: 'news', 0: '🆕', 1: 'Что нового', 4: window.RPGNews && RPGNews.unseen() ? '● новое' : '' }, // v8.5
      { _ui: 'fame', 0: '🏛', 1: 'Зал славы', 4: '' } // 11.12
    ]);
    // normalize array-like
    const out = list.map(d => Array.isArray(d) ? d : Object.assign([d[0], d[1], d._ui, '', d[4]], d));
    if (layoutKind() === 'pc') { const me9 = c.me; for (let i = out.length - 1; i >= 0; i--) if (out[i][2] === 'ход' && me9 && me9.rws === 1) out.splice(i, 1); } // 3.12: ПК — ход уже прожат: кнопку убираем, видна плашка у героя
    const xi = out.findIndex(d => d[1] === 'Новый год'); if (xi > 0) out.unshift(out.splice(xi, 1)[0]); // 27.11: новогодняя кнопка всегда первая и на виду
    const ei = out.findIndex(d => d[1] === 'Убрать палатку'); if (ei > 0) out.unshift(out.splice(ei, 1)[0]); // 30.11: набег эльфов — самой первой
    return out;
  }

  function btnHtml(d, i, more) {
    const ic = d[0] || '•', lab = d[1] || '', sub = d[4] || '', dis = !!d[6], other = d[7] === 'other';
    const ui = d._ui || '';
    const cmd = ui ? '' : (d[2] || '');
    const lock = cmd && window.__bossLock ? __bossLock(cmd) : { n: (cmd && window.__bossLeft ? __bossLeft(cmd) : 0), text: '' };
    const left = lock.n || 0;
    const tab = (window.__panel && __panel.tab) || bsLoc;
    const off = dis || left;
    const tip = !off && tipCmds.has(cmd);
    const cls = (more ? 'more-btn' : '') + (off ? ' dis' + (left ? ' bcd' : '') : '') + (tip ? ' tip-hot' : '') + (d._soft && !off ? ' soft' : '') + (d._bst ? ' bst-btn b' + d._bst : '') + (d._bstNew ? ' bst-new' : ''); // 5.12: 👑 Бусти — сияние; bst-new — ещё не открывали
    const bc = cmd ? ` data-bc="${esc(cmd)}" data-sub="${esc(sub)}" data-en="${dis ? 0 : 1}"` : '';
    const uiA = ui ? ` data-ui="${esc(ui)}"` : '';
    const subTxt = lock.text || (left ? ('⏳ откат ' + left + ' с') : sub);
    const prog = d._prog != null ? ` style="--prog:${Math.max(0, Math.min(100, d._prog))}%"` : ''; // готовка: полоска прогресса на кнопке
    return `<button type="button" data-i="${i}"${uiA}${bc} title="${esc(lab + (subTxt ? ' — ' + subTxt : ''))}" class="${cls.trim()}${d._prog != null ? ' prog' : ''}"${off ? ' disabled' : ''}${prog}>`
      + (other && !more ? `<span class="grp">не твой класс</span>` : '')
      + `<span class="ic">${ic}</span><span class="lbl">${esc(lab)}</span>`
      + (subTxt ? `<small class="sub">${esc(subTxt)}</small>` : '') + `</button>`;
  }
  function splitPhoneBar(defs, kind) {
    const quest = { _ui: 'quests', 0: '📋', 1: 'Задания', 4: '' };
    const more = { _ui: 'more', 0: '⋯', 1: 'Ещё', 4: '' };
    const isUi = d => d._ui === 'inv' || d._ui === 'log' || d._ui === 'news' || d._ui === 'fame';
    const isOther = d => d[7] === 'other';
    const ui = defs.filter(isUi);
    const others = defs.filter(d => !isUi(d) && isOther(d));
    let important = defs.filter(d => !isUi(d) && !isOther(d)); { const xi = important.findIndex(d => d[1] === 'Новый год'); if (xi > 0) important.unshift(important.splice(xi, 1)[0]); }
    const inBoss = bsLoc === 'boss';
    // v9e: у босса боевые кнопки важнее — Инвентарь/Журнал/Что нового уходят в «Ещё», удар и лечение всегда первыми
    if (inBoss) { const pri = ['удар', 'лечить', 'босс']; important = important.slice().sort((a, b) => (pri.indexOf(a[2]) + 1 || 99) - (pri.indexOf(b[2]) + 1 || 99)); }
    if (kind === 'phone-p') return { main: important.concat(others.length && !inBoss ? [more] : []), more: inBoss ? [] : others }; // у босса чужие скиллы не показываем — «Ещё» не занимает ряд // 3.12: телефон — все действия в списке «Действия», общее — в нижнем меню
    const special = inBoss ? [] : [quest].concat(ui);
    const cap = kind === 'phone-l' ? 9 : 8;
    const reserved = special.length + 1;
    const room = Math.max(1, cap - reserved);
    const shown = important.slice(0, room);
    const rest = important.slice(room).concat(others);
    if (inBoss) rest.push(quest, ...ui);
    const main = shown.concat(special);
    if (rest.length) main.push(more);
    return { main, more: rest };
  }
  function fillBar(c, tips) {
    const kind0 = layoutKind(), defs = barDefs(c).filter(d => !(d && d._bst && (kind0 === 'pc' || kind0 === 'phone-p'))); // 5.12: «👑 Бусти» — не на каждой локации, а одной кнопкой справа внизу
    lastDefs = defs;
    tipCmds = new Set((tips || collectTips(c)).map(x => x.cmd).filter(Boolean));
    const kind = layoutKind();
    const phone = kind === 'phone-p' || kind === 'phone-l';
    const split = phone ? splitPhoneBar(defs, kind) : (window.__betaPcSplit ? __betaPcSplit(defs, bsLoc) : { main: defs, more: [] }); // бета: редкие кнопки в «Ещё»
    lastMore = split.more;
    $('#bsLocbar').innerHTML = LOCS.filter(l => hasLoc(l[0])).map((l, i) => `<button type="button" data-loc="${l[0]}"${l[0] === bsLoc ? ' class="on"' : ''} title="${l[2]} — клавиша ${i + 1}"><sup class="kn">${i + 1}</sup><span class="ic">${l[1]}</span><span class="lbl">${l[2]}</span></button>`).join('');
    // 3.12: ПК — общие кнопки (сумка, журнал, новое, обычный пульт) в маленьком меню справа снизу, в панели только действия локации
    const mic = $('#bsMicro'); if (mic) { const pcK = kind === 'pc' || kind === 'phone-p'; mic.hidden = !pcK;
      if (pcK) { const UI = kind === 'phone-p' ? [['inv', '🎒', 'Сумка'], ['quests', '📋', 'Задания'], ['coll', '📚', 'Альбом'], ['log', '📜', 'Журнал'], ['fame', '🏛', 'Слава'], ['news', '🆕', 'Новое', window.RPGNews && RPGNews.unseen()]].filter(u => u[0] !== 'coll' || (window.__lastMe && window.__lastMe.col)).concat(window.__lastMe ? [['boo', '👑', 'Бусти']] : []) : [['inv', '🎒', 'Сумка'], ['coll', '📚', 'Коллекции'], ['log', '📜', 'Журнал'], ['fame', '🏛', 'Зал славы'], ['news', '🆕', 'Что нового', window.RPGNews && RPGNews.unseen()]].concat(window.__lastMe ? [['boo', '👑', 'Бусти']] : [], [['off', '🔄', 'Обычный пульт']]).filter(u => (u[0] !== 'coll' || (window.__lastMe && window.__lastMe.col)) && (u[0] !== 'bst' || (window.__bstList && window.__bstList.length)));
        const h9 = UI.map(u => `<button type="button" data-ui="${u[0]}" title="${u[2]}"${u[0] === 'boo' ? ' class="bst-btn b' + ((window.__lastMe.wh && +window.__lastMe.wh.t) || 2) + (!window.__lastMe.wh && !(() => { try { return localStorage.getItem('bst_info_seen') === '1'; } catch (e) { return true; } })() ? ' bst-new' : '') + '"' : ''}><span class="ic">${u[1]}</span><small>${u[2]}</small>${u[3] ? '<i class="dot"></i>' : ''}</button>`).join(''); if (mic.dataset.h !== h9) { mic.dataset.h = h9; mic.innerHTML = h9; } } }
    const pp9 = kind === 'phone-p', bj = pp9 && bsLoc === 'boss' && !(window.__lastMe && window.__lastMe.bsu) ? split.main.find(d => d[2] === 'босс') : null; /* 7.12: записан — кнопку не показываем */ // 3.12: телефон — «Записаться» отдельной кнопкой справа снизу
    { const jb = $('#bsJoin'); if (jb) { jb.hidden = !bj; if (bj) { const i9 = defs.indexOf(bj), h9 = btnHtml(bj, i9, false).replace(/^<button[^>]*>/, '').replace(/<\/button>$/, ''); jb.dataset.i = String(i9); jb.disabled = !!bj[6]; if (jb.dataset.h !== h9) { jb.dataset.h = h9; jb.innerHTML = h9; } } } }
    const mainL = split.main.filter(d => d !== bj && !(pp9 && bsLoc === 'boss' && d[2] === 'босс' && window.__lastMe && window.__lastMe.bsu) && !((kind === 'pc' || pp9) && (d._ui === 'inv' || d._ui === 'log' || d._ui === 'news' || d._ui === 'fame' || (pp9 && d._ui === 'quests'))));
    { const fb = $('#bsFab'); if (fb) { fb.hidden = !pp9; const n9 = mainL.filter(d => !d._ui && !d[6]).length; const cn = fb.querySelector('.cnt'); if (cn) { cn.textContent = n9 ? String(n9) : ''; cn.hidden = !n9; } } }
    $('#bsBar').innerHTML = mainL.map(d => btnHtml(d, d._ui ? -1 : defs.indexOf(d), false)).join('');
    if (sheetKind) fillSheet();
  }

  function collectTips(c) {
    const me = c && c.me, ref = (c && c.ref) || {}, tips = [];
    if (!me) return tips;
    const rw = me.rw || {}, stock = (+rw.hike || 0) + (+rw.cook || 0) + (+rw.quest || 0);
    const nm = ref.trn || 'Сделать ход';
    if (me.rws === 0) { // v8.1: игра знает, прожата ли награда в этом стриме — плашка висит, пока не прожмут
      tips.push({ id: 'turn', cmd: 'ход', kind: 'warn', icon: '🎲', text: 'Прожми «' + nm + '» за баллы канала — один раз за стрим. После этого походы, готовка и квесты открыты до конца стрима, ещё раз прожимать не нужно.' });
    } else if (me.rws == null && !ref.tb && !stock) { // старая игра: подсказка только когда ходов в запасе нет
      tips.push({ id: 'turn', cmd: 'ход', kind: 'warn', icon: '🎲', text: 'Прожмите награду «' + nm + '» за баллы канала' });
    }
    if (window.__bldBuildingTxt) __bldBuildingTxt(bsLoc).forEach((t, i) => tips.push({ id: 'bld' + i, cmd: '', kind: 'info', icon: '', text: t })); // fix: стройка на этой локации
    const b = me.bed;
    if (b) {
      if (b.eaten) tips.push({ id: 'bed', cmd: 'грядка', kind: 'warn', icon: '💀', text: b.txt || 'грядку съели' });
      else if (b.bugs) tips.push({ id: 'bed', cmd: 'жуки', kind: 'warn', icon: '🐞', text: b.txt || 'на грядке жуки — отгоните' });
      else if (b.st === 2) tips.push({ id: 'bed', cmd: 'собрать', kind: 'ok', icon: '🧺', text: b.txt || 'урожай готов — соберите' });
      else tips.push({ id: 'bed', cmd: 'грядка', kind: 'info', icon: '⏳', text: b.txt || 'грядка растёт' });
    }
    return tips;
  }
  function fillInvite(c) { const el = $('#bsInvite'); if (!el) return; window.__bsLocNow = bsLoc; const h = window.BossInvite ? window.BossInvite(c && c.state, true) : ''; // 4.12: приглашение на босса
    el.hidden = !h; if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; } }
  function fillTips(tips) {
    const el = $('#bsTips'); if (!el) return;
    if (!tips || !tips.length) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    el.classList.toggle('has-turn', tips.some(t => t.id === 'turn')); el.innerHTML = tips.map(t => '<div class="tip ' + esc(t.kind || '') + (t.id === 'turn' ? ' t-turn' : '') + '">' + esc((t.icon ? t.icon + ' ' : '') + (t.text || '')) + '</div>').join('');
  }
  function setSheet(kind) {
    const ov = $('#bsSheet'); if (!ov) { sheetKind = ''; return; }
    if (!kind) { ov.hidden = true; sheetKind = ''; return; }
    setInv(false); setLog(false);
    if (sheetKind === kind && !ov.hidden) { ov.hidden = true; sheetKind = ''; return; }
    sheetKind = kind;
    ov.hidden = false;
    fillSheet();
  }
  document.addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('[data-join]'); if (!b || b.disabled) return; b.disabled = true; b.textContent = '…'; try { if (window.PanelActions) PanelActions.fire('пати', '', 'Пати-поход', () => setTimeout(fillSheet, 800)); } catch (er) {} });
  function fillSheet() {
    const title = $('#bsSheetTitle'), body = $('#bsSheetBody'); if (!title || !body) return;
    if (sheetKind === 'quests') {
      const q = questBody(ctx());
      title.textContent = q.d ? ('Задания · выполнено ' + q.d) : 'Задания';
      body.innerHTML = q.html;
    } else if (sheetKind === 'party') {
      const cx = ctx(), GH = g9HikeOf(cx), P0 = ptyOf(cx), pq = P0 && (+P0.qn || (P0.q || []).length);
      title.textContent = GH && !pq ? 'Сбор гильд-похода' : 'Очередь на пати-поход';
      const inQ = !!(cx.me && cx.me.pty), joinBtn = cx.me ? '<button class="bsJoin" data-join="1"' + (inQ ? ' disabled' : '') + ' style="width:100%;min-height:46px;margin:2px 0 10px;border-radius:10px;border:1px solid #c99b4a;background:' + (inQ ? '#3a2e44' : 'linear-gradient(#7a4b22,#5a3416)') + ';color:#fff;font:700 16px Rubik,system-ui,sans-serif;cursor:pointer">' + (inQ ? '✓ Ты в очереди' : '⚔ Присоединиться к пати-походу') + '</button>' : ''; // 27.11: вступить прямо из окна очереди
      const PH = window.__panel && window.__panel.partyHtml ? window.__panel.partyHtml() : ''; // 27.11: как в обычном пульте — портреты и пустые места
      if (PH) { body.innerHTML = '<div class="bsPtyFull">' + (GH && GH.hu && cx.me && GH.hu.some(x => String(x[0]).toLowerCase() === String(cx.me.n || '').toLowerCase()) ? '<div class="muted" style="margin-bottom:8px">ты в отряде гильд-похода</div>' : joinBtn) + PH + '</div>'; hiResParty(body, cx); return; }
      body.innerHTML = joinBtn + (pq || !GH ? (partyBoxHtml(cx, true) || '<div class="muted">пока никого</div>') : '') + (GH ? '<h3 style="margin:10px 0 4px">🏰 Гильд-поход · ' + esc(Math.min(+GH.hq, +GH.hmax || 5) + '/' + (+GH.hmax || 5)) + '</h3>' + g9HikeHtml(cx, GH) : '');
    } else {
      title.textContent = 'Ещё';
      const rows = lastMore.map(d => btnHtml(d, d._ui ? -1 : lastDefs.indexOf(d), true)).join('');
      body.innerHTML = rows || '<div class="muted">пусто</div>';
    }
  }

  function sprFromMe(me) {
    if (!me) return '';
    return sprUrl([me.n, 0, 0, me.cls, me.lv, me.mode || me.st, me.k6, me.hair, me.dy || '']);
  }
  const HEAD_CACHE = Object.create(null);
  let unitBuilt = '';
  function paintHead(cv, src) {
    if (!cv || !src) return;
    const box = cv.parentElement, css = Math.max(40, (box && box.clientWidth) || 76);
    const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    const S = Math.round(css * dpr);
    const mark = src + '@' + S;
    if (cv.dataset.mark === mark && cv.width === S) return; // v49.12 / bs526: не трогать canvas, если ключ тот же
    const blit = function (from) {
      if (!cv.isConnected) return;
      if (cv.dataset.mark === mark && cv.width === S) return;
      if (cv.width !== S || cv.height !== S) { cv.width = S; cv.height = S; }
      cv.style.width = css + 'px'; cv.style.height = css + 'px';
      const ctx2 = cv.getContext('2d');
      ctx2.imageSmoothingEnabled = true; ctx2.imageSmoothingQuality = 'high';
      ctx2.clearRect(0, 0, S, S);
      ctx2.drawImage(from, 0, 0, S, S);
      cv.dataset.mark = mark;
    };
    if (HEAD_CACHE[mark]) { blit(HEAD_CACHE[mark]); return; }
    const img = new Image();
    img.onload = function () {
      const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
      const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h;
      const tctx = tmp.getContext('2d'); tctx.drawImage(img, 0, 0);
      let top = 0;
      const full = tctx.getImageData(0, 0, w, h).data;
      for (let y = 0; y < h; y++) { let hit = 0; for (let x = 0; x < w; x++) if (full[(y * w + x) * 4 + 3] > 18) { hit = 1; break; } if (hit) { top = y; break; } }
      const band = Math.max(8, Math.floor(h * 0.30));
      const y1 = Math.min(h, top + band);
      let minx = w, miny = h, maxx = 0, maxy = 0, found = 0;
      for (let y = top; y < y1; y++) for (let x = 0; x < w; x++) {
        if (full[(y * w + x) * 4 + 3] > 18) { found = 1; if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y; }
      }
      if (!found) { minx = Math.floor(w * 0.2); maxx = Math.floor(w * 0.8); miny = top; maxy = y1; }
      const bw = Math.max(8, maxx - minx + 1), bh = Math.max(8, maxy - miny + 1);
      const side = Math.round(Math.max(bw * 1.2, bh * 1.35, h * 0.32));
      let sx = Math.round((minx + maxx) / 2 - side / 2);
      let sy = Math.max(0, miny - Math.round(side * 0.06));
      if (sx < 0) sx = 0; if (sx + side > w) sx = Math.max(0, w - side);
      if (sy + side > h) sy = Math.max(0, h - side);
      const out = document.createElement('canvas'); out.width = S; out.height = S;
      const octx = out.getContext('2d'); octx.imageSmoothingEnabled = true; octx.imageSmoothingQuality = 'high';
      octx.drawImage(img, sx, sy, side, side, 0, 0, S, S);
      HEAD_CACHE[mark] = out;
      blit(out);
    };
    img.src = src;
  }
  function fillUnit(c) {
    const me = c.me, el = $('#bsUnit');
    if (!el) return;
    if (!me) {
      const logged = !!(window.__panel && __panel.user), uk = logged ? 'none' : 'login'; // v11: не вошёл — кнопка входа прямо на большом экране
      if (unitBuilt !== uk) { el.innerHTML = logged ? '<div class="unit-main"><div class="unit-top"><b>Нет героя</b></div><div class="unit-sub">Сначала вступите в игру</div></div>'
        : '<div class="unit-main"><button type="button" class="bs-login" style="width:100%;min-height:40px;border-radius:10px;border:0;background:#9146ff;color:#fff;font:700 15px Rubik,system-ui,sans-serif;cursor:pointer">Войти через Twitch</button><div class="unit-sub" style="margin-top:4px">чтобы найти своего героя и играть кнопками</div></div>';
        const lb = el.querySelector('.bs-login'); if (lb) lb.onclick = () => { try { __panel.login(); } catch (e) {} }; unitBuilt = uk; }
      return;
    }
    const hp = +me.hp || 0, mhp = +me.mhp || 1, xp = +me.xp || 0, xpN = +me.xpN || 1;
    const gtitle = me.gd || GUILD_RU[me.gid] || '';
    const sub = (me.cn || CLSN[me.cls] || me.cls || '') + ' · ур. ' + me.lv + (gtitle ? ' · ' + gtitle : ''); // 3.12: уровень в строке класса
    if (unitBuilt !== 'me' || !el.querySelector('canvas.hpic')) {
      el.innerHTML = '<div class="port"><canvas class="hpic big head" width="0" height="0" aria-hidden="true"></canvas></div><div class="unit-main">'
        + '<div class="unit-top"><b></b><span class="lvl"></span></div>'
        + '<div class="unit-sub"></div>'
        + '<div class="bar hp"><i></i><span></span></div>'
        + '<div class="bar xp"><i></i><span></span></div>'
        + '<div class="unit-res"><span class="ur-g"></span><span class="ur-p"></span><span class="ur-f"></span></div><div class="ur-t" hidden></div>'
        + '</div>';
      unitBuilt = 'me';
    }
    const set = (sel, t) => { const n = el.querySelector(sel); if (n && n.textContent !== t) n.textContent = t; };
    const setW = (sel, pct) => { const n = el.querySelector(sel); if (n) n.style.width = Math.max(0, Math.min(100, pct)) + '%'; };
    set('.unit-top b', '★ ' + me.n);
    set('.unit-top .lvl', '');
    set('.unit-sub', sub);
    setW('.bar.hp i', hp / mhp * 100); set('.bar.hp span', 'HP ' + hp + '/' + mhp);
    setW('.bar.xp i', xp / xpN * 100); set('.bar.xp span', 'Опыт ' + xp + '/' + xpN);
    set('.ur-g', '🪙 ' + (me.gold || 0)); set('.ur-p', '🧪 ' + (me.pot || 0)); set('.ur-f', '🍲 ' + (me.food || 0)); { const f9 = el.querySelector('.ur-f'); if (f9) f9.title = 'Блюда: действующие и в запасе'; }
    paintHead(el.querySelector('canvas'), sprFromMe(me));
    { const r9 = me.rl, on = r9 && r9.on, port = el.querySelector('.port'); let ri = el.querySelector(':scope > .relb'); // 4.12: надетая реликвия — значок на аватарке
      if (port) { if (!on) { if (ri) ri.remove(); } else { const lv = (r9.l[on] || [0])[0], src = 'img/relic/' + on + (lv >= 10 ? '_10' : '') + '.png'; if (!ri) { ri = document.createElement('i'); ri.className = 'relb'; port.after(ri); } const bg = 'url("' + src + '")'; if (ri.style.backgroundImage !== bg) ri.style.backgroundImage = bg; ri.classList.toggle('r11', lv >= 11); /* 11.12: пробуждённая */ const nm = ((c.ref && c.ref.rl && c.ref.rl.l.find(x => x[0] === on)) || [])[1] || ''; ri.title = nm + ' · ' + lv + ' ур.'; const pw = port.offsetWidth || 64, ph = port.offsetHeight || 64, sz = Math.round(Math.max(18, Math.min(30, pw * 0.42))); ri.style.width = ri.style.height = sz + 'px'; ri.style.left = Math.round(port.offsetLeft + pw - sz * 0.72) + 'px'; ri.style.top = Math.round(port.offsetTop + ph - sz * 0.72) + 'px'; /* 11.12: значок — в углу аватарки при любом её размере, не наезжает на плашки */ } } }
    { let hk = el.querySelector('.ur-h'); if (!hk) { hk = document.createElement('div'); hk.className = 'ur-h'; hk.title = 'Выбрать поход'; hk.addEventListener('click', e => { e.stopPropagation(); if (window.__hikeMenu) window.__hikeMenu(); }); /* 5.12: нажимается — выбор похода */ const t0 = el.querySelector('.ur-t'); if (t0) t0.before(hk); else el.appendChild(hk); } // 4.12: откат похода у аватарки
      const st0 = c.state || {}, age = Math.max(0, (Date.now() - (st0._rx || st0.t || Date.now())) / 1000), left = Math.max(0, Math.ceil((+me.cd || 0) - age));
      const tx = left > 0 ? `⚔ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : '⚔ поход ✓'; hk.title = left > 0 ? 'Поход — через ' + tx.slice(2) + '. Нажми — выбрать поход' : 'Поход готов — нажми, чтобы выбрать'; hk.classList.toggle('ready', left <= 0); /* 5.12: коротко, все плашки в одну строку */ if (hk.textContent !== tx) hk.textContent = tx; }
    { const L9 = me.loc || ''; if (L9 && window.__locFol !== L9) { const first = window.__locFol == null; window.__locFol = L9; if (!first && L9 !== bsLoc && L9 !== 'dungeon') setTimeout(() => { const bt = document.querySelector('#bsLocbar button[data-loc="' + L9 + '"]'); if (bt) bt.click(); }, 80); } } /* 6.12s: камера следует за своим героем — сменил локацию, сменилась и вкладка */
    { const inD = me.loc === 'dungeon'; if (inD && !window.__dngFol && bsLoc !== 'dungeon') { window.__dngFol = 1; setTimeout(() => { const bt = document.querySelector('#bsLocbar button[data-loc="dungeon"]'); if (bt) bt.click(); }, 80); } if (!inD) window.__dngFol = 0; } /* 6.12o: спустился в подземелье — сайт сам переключается туда (один раз за спуск) */
    { const d9 = me.dg, r9 = d9 && d9.r; if (r9 && r9[1] && !r9[3]) { window.__dngAsk = window.__dngAsk || {}; const k9 = r9[0] + ':' + (r9[4] || 0); if (!window.__dngAsk[k9] && window.__dngMenu) { window.__dngAsk[k9] = 1; setTimeout(() => window.__dngMenu(), 50); } } if (r9 && r9[8] && !r9[8][2] && r9[8][0] !== 'camp') { /* 6.12j: на привал меню само не открываем */ window.__dngAsk = window.__dngAsk || {}; const k8 = 'e' + r9[0] + ':' + r9[8][0] + ':' + (r9[7] || ''); if (!window.__dngAsk[k8] && window.__dngMenu) { window.__dngAsk[k8] = 1; setTimeout(() => window.__dngMenu(), 50); } } } /* 6.12: торговец/сундуки/статуя — сразу окно */ // 5.12: после стража — сразу спросить «глубже или выйти»
    { const fs = me.fs; let fk = el.querySelector('.ur-fi'); // 5.12: статус рыбалки у аватарки — сколько забросов и когда снова
      if (!fk) { fk = document.createElement('div'); fk.className = 'ur-h ur-fi'; fk.title = 'На рыбалку'; fk.addEventListener('click', e => { e.stopPropagation(); if (window.PanelActions && PanelActions.fire) PanelActions.fire('рыбалка', '', 'Рыбачить'); }); /* 5.12: нажимается — на озеро и закинуть удочку */ const hk0 = el.querySelector('.ur-h'); if (hk0) hk0.after(fk); else el.appendChild(fk); }
      fk.hidden = !fs; if (fs) { const st0 = c.state || {}, age = Math.max(0, (Date.now() - (st0._rx || st0.t || Date.now())) / 1000), left = Math.max(0, Math.ceil((+fs.cd || 0) - age)), cm = fs.cm || 3, cl = left > 0 ? 0 : (fs.cl ?? cm);
        const mm9 = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, tx = fs.ph === 'bite' ? '🎣 клюёт!' : fs.ph === 'pull' ? '🎣 тянем!' : fs.ph === 'wait' || fs.ph === 'go' ? '🎣 ждём поклёвку…' : cl > 0 ? `🎣 ${cl}/${cm}` : `🎣 ${mm9}`; fk.title = cl > 0 && !fs.ph ? `Рыбалка: забросов ${cl} из ${cm} — нажми, чтобы пойти на озеро` : left > 0 && !fs.ph ? `Удочка отдыхает: ${cm} заброса через ${mm9}` : 'Рыбалка'; /* 5.12: короче — влезает в карточку */
        fk.classList.toggle('ready', cl > 0 || fs.ph === 'bite'); if (fk.textContent !== tx) fk.textContent = tx; } }
    { const M9 = me.mc || {}, L = [], T = []; /* 8.12: баффы от торговцев и котла — значком под карточкой */
      if (M9.tr) { L.push('🍀 бонус на поход'); T.push('Мелочь торговца: бонус в следующем походе'); }
      if (M9.pf) { L.push('🧺 ' + M9.pf + ' мин'); T.push('Питомец сыт: +10% золота и опыта, ещё ' + M9.pf + ' мин'); }
      if (M9.xs) { L.push('📜 ' + M9.xs + ' мин'); T.push('Свиток озарения: +25% опыта, ещё ' + M9.xs + ' мин'); }
      if (M9.gs) { L.push('💰 ' + M9.gs + ' мин'); T.push('Свиток удачной сделки: +25% золота, ещё ' + M9.gs + ' мин'); }
      let bk = el.querySelector('.ur-bf'); if (!bk) { bk = document.createElement('div'); bk.className = 'ur-h ur-bf ready'; const fk1 = el.querySelector('.ur-fi'); if (fk1) fk1.after(bk); else el.appendChild(bk); }
      bk.hidden = !L.length; const tx = L.join(' · '); if (bk.textContent !== tx) bk.textContent = tx; bk.title = T.join('\n'); }
    { const it = (me.dr && me.dr.i) || [], by = {}; it.forEach(x => { by[x[0]] = +x[1]; }); const bad = it.filter(x => +x[1] < 30); let dk = el.querySelector('.ur-dur'); // 5.12: поломка снаряжения — человечек как в WoW: жёлтое — сильно изношено, красное — сломано
      if (!dk) { dk = document.createElement('div'); dk.className = 'ur-dur'; dk.title = 'Снаряжение изношено — починить у кузницы'; dk.addEventListener('click', e => { e.stopPropagation(); if (window.__repairMenu) window.__repairMenu(); }); const port = el.querySelector('.port'); (port && port.parentNode ? port.parentNode : el).appendChild(dk); }
      dk.hidden = !bad.length; if (bad.length) { const col = s => { const v = by[s]; return v == null || v >= 30 ? '#3a3340' : v <= 0 ? '#ff4a3a' : '#ffd24a'; };
        const h = `<svg viewBox="0 0 30 36" width="26" height="31"><circle cx="15" cy="5" r="4" fill="#3a3340" stroke="#000" stroke-width="1"/><rect x="10" y="10" width="10" height="13" rx="2" fill="${col('armor')}" stroke="#000" stroke-width="1"/><circle cx="15" cy="12.5" r="2" fill="${col('trinket')}" stroke="#000" stroke-width="0.8"/><rect x="3" y="11" width="6" height="11" rx="2" fill="${col('offhand')}" stroke="#000" stroke-width="1"/><rect x="22" y="7" width="4" height="16" rx="1.5" fill="${col('weapon')}" stroke="#000" stroke-width="1"/><circle cx="5" cy="24.5" r="2" fill="${col('ring1')}" stroke="#000" stroke-width="0.8"/><circle cx="24" cy="24.5" r="2" fill="${col('ring2')}" stroke="#000" stroke-width="0.8"/><rect x="11" y="24" width="3.5" height="11" rx="1.5" fill="#3a3340" stroke="#000" stroke-width="1"/><rect x="15.5" y="24" width="3.5" height="11" rx="1.5" fill="#3a3340" stroke="#000" stroke-width="1"/></svg>`;
        if (dk.dataset.h !== h) { dk.dataset.h = h; dk.innerHTML = h; } dk.classList.toggle('red', bad.some(x => +x[1] <= 0)); dk.title = 'Нужен ремонт: ' + bad.map(x => ({ weapon: 'оружие', armor: 'броня', offhand: 'левая рука', trinket: 'амулет', ring1: 'кольцо 1', ring2: 'кольцо 2' }[x[0]] || x[0]) + ' ' + x[1] + '%').join(', ') + ' — нажми, чтобы починить'; } }
    { const b9 = c.state && c.state.boss, on = !!(me.bsu && b9 && /^(wait|signup)$/.test(b9.ph || '') && b9.ga == null); let u = el.querySelector('.ur-b'); // 4.12: «записан на босса» — маленькая плашка у аватарки
      if (!u) { u = document.createElement('div'); u.className = 'ur-b'; u.hidden = true; const t0 = el.querySelector('.ur-t'); if (t0) t0.after(u); else el.appendChild(u); }
      u.hidden = !on; if (on) { const h = `<span class="urb-t" title="${esc(b9.name || 'Босс')}">${b9.hr ? '♛' : '⚔'} Записан на босса</span><i class="urb-x" data-binv="out" role="button" title="Выписаться">×</i>`; if (u.dataset.h !== h) { u.dataset.h = h; u.innerHTML = h; } } }
    { const t = el.querySelector('.ur-t'), rw = me.rw || {}, stock = (+rw.hike || 0) + (+rw.cook || 0) + (+rw.quest || 0), ok = me.rws === 1 || (me.rws == null && stock > 0), no = me.rws === 0; // 3.12: ход — один раз на весь стрим
      if (t) { t.hidden = !(ok || no); const tx = ok ? '🎲 ✓' : '🎲 нет хода'; t.title = ok ? 'Ход на весь стрим есть — походы, готовка и задания открыты' : 'Хода нет — возьми награду «Сделать ход» один раз за стрим'; if (t.textContent !== tx) t.textContent = tx; t.classList.toggle('no', !!no); } }
  }

  // 3.12: «Заслон» паладина — золотое кольцо у ног и щит с секундами у каждого героя отряда (как в игре), вместо общего купола
  function wallHeroes(arr) { const W = Object.create(null); arr.forEach(w => (w && w.n || []).forEach(n => { W[String(n).toLowerCase()] = Math.max(1, +w.l || 1); }));
    for (const k in actorTween.nodes) { const it = actorTween.nodes[k]; if (it.kind !== 'hero' || !it.el) continue; const n = String(it.el.dataset.n || '').toLowerCase(), l = W[n]; let e = it.el.querySelector(':scope > .wsh');
      if (!l) { if (e) e.remove(); continue; }
      if (!e) { e = document.createElement('div'); e.className = 'wsh'; e.innerHTML = '<i class="wr"></i><b class="wb"><span></span></b>'; it.el.appendChild(e); }
      const sp = e.querySelector('span'); if (sp.textContent !== String(l)) sp.textContent = String(l); } }
  // 3.12: бродячий торговец с повозкой — как в OBS; нажать на него (или повозку) — открыть лавку и разговор
  // 4.12: спасибо бустерам — как в OBS: сама появляется на 40 с каждые 15 мин; на ПК ещё кнопка 🦄 в маленьком меню
  const BST_IC = ['', '🌱', '🚜', '👑'];
  function dngMapBottom(rr) { const mp = document.getElementById('bsDngMap'); if (!mp || mp.hidden || mp.style.display === 'none' || !mp.offsetParent) return 0; const r = mp.getBoundingClientRect(); return r.height ? Math.round(r.bottom - rr.top + 8) : 0; } /* 10.12: плашки не налезают на карту этажа */
  // 5.12: уведомления — плашка под карточкой героя, пока не открыли
  function fillNotes(c) { const root = $('#bs'); if (!root) return; if (c) window.__ntLastC = c; else c = window.__ntLastC; const me = c && c.me, L = ((me && me.nt) || []).filter(n => !(window.__ntRead && window.__ntRead.has(String(n[0])))); /* 6.12: открытые уведомления больше не висят */
    { const R0 = window.__ntRead, all = (me && me.nt) || []; if (R0 && all.length && all.every(n => R0.has(String(n[0]))) && Date.now() - (window.__ntResend || 0) > 20000) { window.__ntResend = Date.now(); try { window.__panelSend && window.__panelSend({ type: 'cmd', id: 'nt' + Date.now(), cmd: 'купить', arg: 'прочитано все' }); } catch (e) {} } } /* 6.12z14: игра ещё помнит прочитанные (команда не дошла — откат команд) — повторяем раз в 20 с */
    { const u0 = $('#bsUnit'); if (u0 && window.ResizeObserver && !u0.__ntRO) { u0.__ntRO = new ResizeObserver(() => { try { fillNotes(); fillThanks(); } catch (e) {} }); u0.__ntRO.observe(u0); } }
    let el = $('#bsNotes'); if (!el) { el = document.createElement('div'); el.id = 'bsNotes'; el.className = 'bst-thx bnt'; el.addEventListener('click', () => { const P = window.__panel; if (window.__notesOpen && P && P.state) window.__notesOpen(P.state.me); el.hidden = true; }); root.appendChild(el); }
    el.hidden = !L.length; if (!L.length) return;
    { const u = $('#bsUnit'), rr = root.getBoundingClientRect(), ur = u && u.getBoundingClientRect(); if (ur && ur.height) { el.style.left = Math.round(ur.left - rr.left) + 'px'; el.style.top = Math.max(Math.round(Math.max(ur.bottom, ...[...u.querySelectorAll('*')].map(x => x.getBoundingClientRect().bottom)) - rr.top + 8), dngMapBottom(rr), (() => { const bb = $('#bsBoss'); if (!bb || bb.hidden || !bb.offsetParent || root.classList.contains('pc')) return 0; const r9 = bb.getBoundingClientRect(); return r9.height ? Math.round(r9.bottom - rr.top + 6) : 0; })() /* 14.12: на телефоне у босса — под плашкой босса, не поверх неё */) + 'px'; el.style.maxWidth = (root.classList.contains('pc') ? Math.max(260, Math.round(ur.width + 140)) : Math.round(ur.width)) + 'px'; } }
    const last = String(L[L.length - 1][2]); let ttl = (last.split(':')[0] || '🔔').trim(); if (ttl.length > 34) ttl = ttl.slice(0, 32).trim() + '…'; /* 6.12: длинный текст — не на весь экран */ // 5.12: компактная плашка — только заголовок и число
    const h9 = esc(ttl) + (L.length > 1 ? ' <b>+' + (L.length - 1) + '</b>' : '') + ' · <u>открыть</u>';
    if (el.dataset.h !== h9) { el.dataset.h = h9; el.innerHTML = h9; } }
  function fillThanks(c) { if (c) window.__bstList = (c.ref && Array.isArray(c.ref.bst)) ? c.ref.bst : []; const L = window.__bstList || [], root = $('#bs'); if (!root) return;
    let el = $('#bsThanks'); if (!el) { el = document.createElement('div'); el.id = 'bsThanks'; el.className = 'bst-thx'; el.addEventListener('click', () => { window.__bstOpen = false; fillThanks(); }); root.appendChild(el); }
    const N = root.classList.contains('pc') ? 8 : 5, pg = Math.ceil(L.length / N), win = Math.min(120000, Math.max(40000, pg * 8000)), ph = Date.now() % 900000, auto = L.length && ph <= win; // как в OBS: по N ников, страницы листаются
    const show = L.length && (window.__bstOpen || auto); el.hidden = !show; el.classList.toggle('full', !!window.__bstOpen); if (!show) return;
    { const u = $('#bsUnit'), rr = root.getBoundingClientRect(), ur = u && u.getBoundingClientRect(); if (ur && ur.height) { const nt9 = $('#bsNotes'), dy = nt9 && !nt9.hidden ? nt9.offsetHeight + 6 : 0; el.style.left = Math.round(ur.left - rr.left) + 'px'; el.style.top = (Math.max(Math.round(ur.bottom - rr.top + 8), dngMapBottom(rr)) + dy) + 'px'; el.style.maxWidth = (root.classList.contains('pc') ? Math.max(260, Math.round(ur.width + 140)) : Math.round(ur.width)) + 'px'; } } // под карточкой героя (и под уведомлением)
    const k = Math.min(pg - 1, Math.floor(ph / (win / pg))), part = window.__bstOpen ? L : L.slice(k * N, k * N + N);
    const h9 = '<b>🦄 Спасибо бустерам' + (window.__bstOpen ? ' (' + L.length + ')' : pg > 1 ? ' (' + (k + 1) + '/' + pg + ')' : '') + ':</b> ' + part.map(x => '<span class="b' + (+x[1]) + '">' + BST_IC[+x[1]] + '\u00a0' + esc(x[0]) + '</span>').join(' · ');
    if (el.dataset.h !== h9) { el.dataset.h = h9; el.innerHTML = h9; } }
  // 4.12: 🎡 колесо фермы — та же анимация, что в OBS: колесо крутится ~5 с и показывает приз
  const WHS = { sid: 0, el: null, end: 0 };
  function fillWheel(c) { const R = c && c.ref && c.ref.wh, root = $('#bs'); if (!root || !R) return; const W = R.c;
    if (W && W[0] !== WHS.sid && (+W[4] || 0) < 5) { WHS.sid = W[0]; const segs = R.s || [], n = segs.length || 8, seg = 360 / n, i = +W[3] || 0;
      let el = $('#bsWheel'); if (!el) { el = document.createElement('div'); el.id = 'bsWheel'; el.className = 'whl'; root.appendChild(el); }
      const grad = segs.map((x, k) => `${x[1]} ${k * seg}deg ${(k + 1) * seg}deg`).join(','), lab = segs.map((x, k) => `<span style="transform:rotate(${k * seg + seg / 2}deg)"><b>${esc(String(x[0]).replace(/^\S+\s+/, ''))}</b></span>`).join('');
      el.innerHTML = `<div class="whl-t">Колесо фермы · ${esc(W[2])}</div><div class="whl-p"></div><div class="whl-box"><div class="whl-w" style="background:conic-gradient(${grad})">${lab}</div><div class="whl-c">🎡</div></div><div class="whl-r" hidden></div>`;
      el.hidden = false; const wh = el.querySelector('.whl-w'), left = Math.max(0.5, 5.2 - (+W[4] || 0)), target = 360 * 5 + (360 - (i * seg + seg / 2));
      wh.style.transition = 'none'; wh.style.transform = 'rotate(0deg)'; void wh.offsetWidth; wh.style.transition = `transform ${left}s cubic-bezier(.12,.72,.18,1)`; wh.style.transform = `rotate(${target}deg)`;
      WHS.el = el; WHS.end = Date.now() + (left + 4.5) * 1000; WHS.i = i; WHS.lbl = (segs[i] || [''])[0]; }
    const el = WHS.el; if (!el) return;
    if (W && W[0] === WHS.sid && W[5]) { const r = el.querySelector('.whl-r'); if (r && r.hidden) { r.hidden = false; r.innerHTML = `<b>${esc(WHS.lbl)}</b><small>${esc(W[5])}</small>`; } }
    if (Date.now() > WHS.end) { el.hidden = true; WHS.el = null; } }
  function fillMerch(c) { const box = $('#bsMerch'); if (!box) return; const st = c && c.state, m = st && st.ref && st.ref.mc, vl = ($('#bs') && $('#bs').dataset.view) || bsLoc;
    const g = m && Array.isArray(m.g) && vl === 'town' ? m.g : null, sig = g ? [m.id, g.join(','), m.w, window.__stNew && window.__stNew(m.st) ? 1 : 0].join('|') : '';
    if (box.dataset.sig === sig) return; box.dataset.sig = sig; if (!g) { box.innerHTML = ''; return; }
    const [cx, cy, cw, ch, mx, my, mh, fl, mw] = g, nw = window.__stNew ? window.__stNew(m.st) : m.st && m.st.nw;
    box.innerHTML = (cw ? `<button type="button" class="mc-cart" data-merch="1" title="Торговец: ${esc(m.w)}" style="left:${cx}px;top:${cy - ch}px;width:${cw}px;height:${ch}px;z-index:${cy}"><i class="mc-sh" style="width:${Math.round(cw * 0.88)}px"></i><img src="img/merch/cart_${esc(m.id)}.png?v=1" alt=""></button>` : '')
      + `<button type="button" class="mc-man" data-merch="1" title="Поговорить: ${esc(m.w)}" style="left:${mx}px;top:${my}px;z-index:${my}"><i class="mc-sh" style="width:${Math.round((mw || mh * 0.6) * 0.84)}px"></i><img src="img/merch/${esc(m.id)}.png?v=1" alt="" style="height:${mh}px${fl ? ';transform:translateX(-50%) scaleX(-1)' : ''}"><span class="mc-nm" style="bottom:${mh + 6}px">${esc(m.w)}</span><span class="mc-talk${nw ? ' nw' : ''}" style="bottom:${mh + 44}px">💬${nw ? '<b>новое</b>' : ''}</span></button>`; }
  { let md = null; document.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('[data-merch]')) md = { x: e.clientX, y: e.clientY, t: Date.now() }; }, true);
    document.addEventListener('pointerup', e => { const b = e.target.closest && e.target.closest('[data-merch]'), d = md; md = null; if (!b || !d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12 || Date.now() - d.t > 800) return; e.preventDefault(); e.stopPropagation();
      try { const P = window.__panel, st = P && P.state, D = window.PanelActions && PanelActions.defs ? PanelActions.defs({ online: st && st.online, tab: 'town', me: st && st.me, ref: st && st.ref }) : {}, it = (D.town || []).find(x => x && x[1] === 'Торговец'); if (it) { md9 = Date.now(); PanelActions.activate(it); } } catch (x) { console.warn('merch', x); } }, true);
    /* 16.12: на телефоне после касания торговца браузер досылает «клик» в ту же точку — он попадал в только что открытый список (на монетку) и сразу спрашивал «Купить?». Глотаем этот клик. */
    let md9 = 0; document.addEventListener('click', e => { if (md9 && Date.now() - md9 < 700) { md9 = 0; e.preventDefault(); e.stopPropagation(); } }, true); }
  function fillWalls(c) {
    const box = $('#bsWalls'); if (!box) return;
    const st = c && c.state;
    const loc = bsLoc;
    const list = (loc === 'boss' && st && ((st.ref && st.ref.wl) || (st.boss && st.boss.wl))) || [];
    const arr = Array.isArray(list) ? list : [];
    wallHeroes(arr);
    const keys = arr.map((w, i) => (w && (w.n && w.n.join(',') || i) + ':' + (w.l || 0) + ':' + (w.x || 0) + ':' + (w.y || 0) + ':' + (w.w || 0) + ':' + (w.h || 0)) || '').join('|');
    if (box.dataset.sig === keys) {
      arr.forEach((w, i) => { const n = box.children[i]; if (n) { const t = n.querySelector('.wt'); if (t) t.textContent = String(w.l || ''); } });
      return;
    }
    box.dataset.sig = keys;
    box.innerHTML = ''; return; // 3.12: купол больше не рисуем — щит у каждого героя (wallHeroes), как в игре
    box.innerHTML = arr.map(w => {
      const x = Math.round(w.x || 0), y = Math.round(w.y || 0), ww = Math.round(w.w || 280), hh = Math.round(w.h || 240);
      return '<div class="wall-dome" style="left:' + x + 'px;top:' + y + 'px;width:' + ww + 'px;height:' + hh + 'px"><span class="wt">' + esc(String(w.l || '')) + '</span></div>';
    }).join('');
  }

  const toastAt = Object.create(null), toastHide = Object.create(null);
  function paintToasts(list) {
    const el = $('#bsToasts'); if (!el) return;
    if (!on) { el.hidden = true; el.innerHTML = ''; const root = $('#bs'); if (root) root.classList.remove('has-toasts'); return; }
    const now = Date.now();
    const show = (list || []).filter(r => {
      if (r.ok == null) { toastAt[r.id] = now; return true; }
      if (!toastAt[r.id]) toastAt[r.id] = now;
      return now - toastAt[r.id] < 5200;
    }).slice(0, 3);
    el.hidden = !show.length;
    const root = $('#bs'); if (root) root.classList.toggle('has-toasts', !!show.length);
    el.innerHTML = show.map(r => {
      const k = r.ok === true ? 'ok' : r.ok === false ? 'bad' : 'wait';
      const mark = r.ok === true ? '✔' : r.ok === false ? '✖' : '…';
      const lab = r.label ? r.label + ': ' : '';
      return '<div class="bs-toast ' + k + '">' + mark + ' <b>' + esc(lab) + '</b>' + esc(r.msg || '') + '</div>';
    }).join('');
    show.forEach(r => {
      if (r.ok == null || toastHide[r.id]) return;
      const left = 5200 - (now - (toastAt[r.id] || now));
      toastHide[r.id] = setTimeout(() => {
        delete toastHide[r.id];
        if (window.PanelActions && PanelActions.results) paintToasts(PanelActions.results());
      }, Math.max(40, left));
    });
  }
  function hookToasts() {
    if (hookToasts.ok || !window.PanelActions || !PanelActions.onResult) return;
    hookToasts.ok = true;
    PanelActions.onResult(paintToasts);
    paintToasts(PanelActions.results ? PanelActions.results() : []);
  }

  function fillGoal(c) {
    const el = $('#bsGoal'), strip = $('#bsGoalStrip');
    const g = c.online && +((c.ref && c.ref.px) || 0) >= 499 && Array.isArray(c.ref.sg) ? c.ref.sg : null;
    el.hidden = !g;
    if (strip) strip.hidden = !g;
    if (!g) return;
    const [t, pr, nd, dn] = g, pc = Math.max(0, Math.min(100, Math.round(100 * pr / (nd || 1))));
    el.innerHTML = `<header data-bsfold="goal" class="foldh">🎯 Цель стрима<button type="button" class="fold-chev" data-bsfold="goal" aria-label="Свернуть">${fold.goal ? '▸' : '▾'}</button></header>
      <div class="goal-title">${esc(t)}</div>
      <div class="bar goalb"><i style="width:${dn ? 100 : pc}%"></i><span>${dn ? '✔ выполнено' : `${pr} / ${nd}`}</span></div>
      ${dn || !g[4] ? '' : `<div class="muted">награда: ${esc(g[4])}</div>`}`;
    if (strip) strip.innerHTML = `<span>🎯 Цель стрима: ${esc(t)}</span><b>${dn ? '✔' : `${pr}/${nd}`}</b><span class="sgb"><i style="width:${dn ? 100 : pc}%"></i></span>`;
  }

  function questBody(c) {
    const me = c.me, qn = (c.ref && c.ref.quests) || {}, of = (me && me.of) || [], qs = me && me.qs;
    if (!qs || typeof qs !== 'object') {
      if (of && of.length) return { d: 0, html: '<ul>' + of.map(id => '<li><i class="qdot"></i>' + esc(qn[id] || id) + '</li>').join('') + '</ul>' };
      return { d: 0, html: '<div class="muted">сейчас нет заданий</div>' };
    }
    const cur = Array.isArray(qs.c) && qs.c[0] ? qs.c : null;
    const done = Array.isArray(qs.l) ? qs.l : [];
    const d = +qs.d || done.length || 0;
    let html = '';
    if (cur) {
      const a = +cur[1] || 0, b = +cur[2] || 1, pc = Math.max(0, Math.min(100, Math.round(100 * a / b)));
      html += '<div class="qcur"><div class="qt">📜 ' + esc(cur[0]) + '</div>'
        + '<div class="bar qp"><i style="width:' + pc + '%"></i><span>' + esc(a) + '/' + esc(b) + '</span></div>'
        + (cur[3] ? '<div class="qrw">награда: ' + esc(cur[3]) + '</div>' : '') + '</div>';
    } else {
      html += '<div class="muted qhint">Текущего задания нет — возьмите в Городе (кнопка «Задание»)</div>';
    }
    if (done.length) {
      html += '<ul class="qdone">' + done.map(r => '<li class="qd"><i class="qok">✔</i><span class="qn">' + esc(r[0] || '')
        + '<span class="qr">выполнено' + (r[1] ? ' · ' + esc(r[1]) : '') + '</span></span></li>').join('') + '</ul>';
    }
    return { d: d, html: html };
  }
  function fillQuests(c) {
    const el = $('#bsQuests'), q = questBody(c);
    const cq = c.me && c.me.qs && Array.isArray(c.me.qs.c) && c.me.qs.c[0] ? c.me.qs.c : null; /* 5.12: в свёрнутом — текущее задание и прогресс одной строкой */
    const head = '📜 Задания' + (fold.quests && cq ? '<small class="qmini">' + esc(cq[0]) + ' · ' + esc(+cq[1] || 0) + '/' + esc(+cq[2] || 1) + '</small>' : q.d ? '<small>выполнено ' + esc(q.d) + '</small>' : '');
    const dl9 = c.me && c.me.dl, dch = dl9 && Array.isArray(dl9.l) ? '<span class="bs-dchip" title="Задания дня — нажми">📋 ' + dl9.l.filter(t => t[1] >= t[2]).length + '/' + dl9.l.length + '</span>' : ''; /* 6.12z6 */
    if (el) el.innerHTML = '<header data-bsfold="quests" class="foldh">' + head + dch + '<button type="button" class="fold-chev" data-bsfold="quests" aria-label="Свернуть">' + (fold.quests ? '▸' : '▾') + '</button></header>' + q.html.replace(/<ul class="qdone">[\s\S]*<\/ul>/, q.d ? '<div class="muted qdn">✔ выполнено сегодня: ' + esc(q.d) + '</div>' : ''); /* 5.12: без списка выполненных — компактнее */
    const dq = $('#bsDockQ'); if (dq) dq.innerHTML = q.html;
    { const d = c.me && c.me.dl; if (el && d && Array.isArray(d.l)) { const dn = d.l.filter(t => t[1] >= t[2]).length, n = d.l.length, nx = d.l.find(t => t[1] < t[2]); /* 6.12z6: задания дня — видно и нажимается */
      const row = document.createElement('button'); row.type = 'button'; row.className = 'bs-daily'; row.title = 'Задания дня — нажми, чтобы открыть';
      row.innerHTML = '<span>📋 Задания дня</span><b>' + dn + '/' + n + (d.tok ? ' · ' + d.tok + ' жет.' : '') + '</b>' + (nx && !fold.quests ? '<small>' + esc(nx[0]) + ' · ' + esc(nx[1]) + '/' + esc(nx[2]) + '</small>' : '') + '<i style="display:block;height:4px;border-radius:3px;background:rgba(255,255,255,.12);margin-top:4px;overflow:hidden"><i style="display:block;height:100%;width:' + Math.round(100 * dn / Math.max(1, n)) + '%;background:linear-gradient(90deg,#9fe07a,#ffd27a)"></i></i>';
      row.addEventListener('click', e => { e.stopPropagation(); if (window.__dailyMenu) window.__dailyMenu(); }); el.appendChild(row); } }
  }
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('#bs .bs-dchip'); if (!t) return; e.stopPropagation(); e.preventDefault(); if (window.__dailyMenu) window.__dailyMenu(); }, true);
  (function () { const c = document.createElement('style'); c.textContent = '#bs .bs-daily{display:block;width:100%;margin:6px 0 0;padding:6px 10px;border-radius:10px;border:1px solid rgba(201,155,74,.5);background:rgba(60,40,20,.55);color:#f3e6c8;text-align:left;cursor:pointer;font:600 13px/1.35 Rubik,system-ui,sans-serif}#bs .bs-daily:hover{background:rgba(90,60,25,.7)}#bs .bs-daily b{float:right;color:#ffd27a}#bs .bs-daily small{display:block;clear:both;font-weight:500;opacity:.8;font-size:12px}#bs .bs-dchip{margin-left:auto;margin-right:6px;padding:1px 8px;border-radius:999px;background:rgba(255,210,122,.16);border:1px solid rgba(255,210,122,.45);color:#ffd27a;font:700 12px/1.5 Rubik,system-ui,sans-serif;cursor:pointer;white-space:nowrap}'; document.head.appendChild(c); })();

  function findHeroTup(st, name) {
    const key = String(name || '').toLowerCase();
    const locs = (st && st.locs) || {};
    for (const L of Object.keys(locs)) {
      const list = locs[L] || [];
      for (let i = 0; i < list.length; i++) if (String(list[i][0]).toLowerCase() === key) return list[i];
    }
    return null;
  }
  function ptyOf(c) { return c && c.ref ? c.ref.pty : undefined; }
  function fmtPtyLeft(sec) {
    sec = +sec || 0;
    if (sec <= 0) return '';
    const m = Math.floor(sec / 60), s = sec % 60;
    return m ? (m + ':' + String(s).padStart(2, '0')) : (s + ' с');
  }
  function ptyStatus(P, qn, sz) {
    if (!P) return '';
    if (P.lane) return 'ждёт свободную тропу';
    if (qn >= sz) return 'отряд собран — уходит';
    const left = fmtPtyLeft(P.left);
    if (left) return 'старт через ' + left;
    return qn ? 'набор идёт' : '';
  }
  function partyRows(c) {
    const P = ptyOf(c), st = c && c.state, me = c && ((c.user && c.user.login) || (c.me && c.me.n) || '');
    const meL = String(me || '').toLowerCase();
    const q = (P && P.q) || [];
    return q.map(n => {
      const t = findHeroTup(st, n);
      const mine = String(n).toLowerCase() === meL;
      const cls = t ? t[3] : '';
      const cn = CLSN[cls] || cls || '';
      const k6 = t ? String(t[6] || '') : '';
      const g = (k6.split('_')[0] || (mine && c.me && c.me.gid) || 'none');
      const gtitle = GUILD_RU[g] || (mine && c.me && c.me.gd) || '';
      return '<li class="g-' + esc(g) + (mine ? ' me' : '') + '">'
        + '<i class="gmark" title="' + esc(gtitle ? ('Гильдия: ' + gtitle) : 'без гильдии') + '"></i>'
        + '<span class="nick">' + (mine ? '★ ' : '') + esc(n) + '</span>'
        + (cn ? '<small>' + esc(cn) + '</small>' : '')
        + '</li>';
    });
  }
  function partyBoxHtml(c, forSheet) {
    const P = ptyOf(c);
    if (P === undefined || !P) return '';
    const q = P.q || [], qn = +P.qn || q.length, sz = +P.sz || 3;
    const stt = ptyStatus(P, qn, sz);
    const rows = partyRows(c);
    let extra = '';
    if (qn > q.length) extra += '<div class="muted">и ещё ' + esc(qn - q.length) + ' в очереди</div>';
    if (!rows.length) return (forSheet ? '<div class="muted">пока никого — нажмите «Пати-поход» (нужно от ' + esc(P.mn || 2) + ' до ' + esc(sz) + ')</div>' : '<div class="muted">пока никого</div>');
    return (stt ? '<div class="ph-sub">' + esc(stt) + '</div>' : '') + '<ul class="qlist">' + rows.join('') + '</ul>' + extra;
  }
  // v9f: сбор гильд-похода своей гильдии — тот же блок, что у пати: кто записан, сколько из скольких, таймер
  function g9HikeOf(c) { const g9 = c && c.ref && c.ref.g9, gid = c && c.me && c.me.gid; if (!g9 || !gid) return null; const g = (g9.g || []).find(x => x.id === gid); return g && +g.hq > 0 ? g : null; }
  function g9HikeHtml(c, G) {
    const meL = String((c.me && c.me.n) || '').toLowerCase(), mx = +G.hmax || 5, mn = +G.hmin || 3, n = +G.hq || 0;
    const rows = (G.hu || []).map(([dn, cls]) => '<li class="g-' + esc(c.me.gid) + (String(dn).toLowerCase() === meL ? ' me' : '') + '"><i class="gmark"></i><span class="nick">' + (String(dn).toLowerCase() === meL ? '★ ' : '') + esc(dn) + '</span>' + (CLSN[cls] ? '<small>' + esc(CLSN[cls]) + '</small>' : '') + '</li>');
    const stt = n >= mx ? 'отряд собран — уходит' : (+G.hsec > 0 ? (n >= mn ? 'старт через ' : 'нужно ещё ' + (mn - n) + ' · сбор ') + fmtPtyLeft(+G.hsec) : 'набор идёт');
    return '<div class="ph-sub">' + esc(stt) + '</div><ul class="qlist">' + rows.join('') + '</ul>';
  }
  function hiResParty(root, c) { // 27.11: в блоке «Пати» — крупные спрайты h7 вместо мелких 64px
    try { root.querySelectorAll('.bsPtyFull .pm[title]').forEach(pm => { const n = String(pm.getAttribute('title') || '').replace(/ — выбыл$/, ''), t = findHeroTup(c && c.state, n); const u = t && sprUrl(t); if (!u) return;
      const old = pm.querySelector('.hpic'); if (!old || old.dataset.hr === u) return; const im = document.createElement('img'); im.className = 'hpic sm'; im.dataset.hr = u; im.src = u; im.alt = ''; old.replaceWith(im); }); } catch (e) {} }
  // 6.12u: очередь в подземелье — тот же вид, что у пати
  function dngQOf(c) { const d = c && c.ref && c.ref.dq; return d && (+d.qn || (d.q || []).length) ? d : null; }
  function dngQHtml(c, D) {
    const sz = +D.sz || 5, qn = +D.qn || (D.q || []).length, stt = qn >= sz ? 'отряд собран — уходит' : (+D.left > 0 ? 'спуск через ' + fmtPtyLeft(+D.left) : 'набор идёт');
    const rows = partyRows({ ref: { pty: { q: D.q || [] } }, state: c.state, user: c.user, me: c.me });
    const cnt = Math.min(qn, sz) + '/' + sz + (qn > sz ? ' +' + (qn - sz) : '') + (qn < sz && +D.left > 0 ? ' · ' + fmtPtyLeft(+D.left) : '');
    return '<header>🗝 Очередь в подземелье<span class="pcnt">' + esc(cnt) + '</span></header><div class="ph-sub">' + esc(stt) + '</div><ul class="qlist">' + rows.join('') + '</ul>';
  }
  function fillParty(c) {
    const el = $('#bsParty'), chip = $('#bsPartyChip');
    const P = ptyOf(c), GH = g9HikeOf(c);
    const inCamp = bsLoc === 'camp';
    const q = (P && P.q) || [], qn = +((P && P.qn) || q.length), sz = +((P && P.sz) || 3);
    const DQ = dngQOf(c);
    const show = !!(P && (qn > 0 || inCamp)) || !!GH || !!DQ;
    if (el) {
      if (!show) { el.hidden = true; el.innerHTML = ''; }
      else {
        el.hidden = false;
        const stt = ptyStatus(P, qn, sz);
        const extra = qn > sz ? ' +' + (qn - sz) : '';
        const cnt = Math.min(qn, sz) + '/' + sz + extra + (stt && P.left > 0 && !P.lane ? ' · ' + fmtPtyLeft(P.left) : '');
        el.innerHTML = '<header>⚔ Очередь на пати-поход'
          + '<span class="pcnt">' + esc(cnt) + '</span>'
          + '<button type="button" class="fold-chev" data-bsfold="party" title="Свернуть очередь" aria-label="Свернуть очередь">▾</button>'
          + '</header>' + (partyBoxHtml(c, false) || '<div class="muted">пока никого</div>');
        const PH = window.__panel && window.__panel.partyHtml ? window.__panel.partyHtml() : ''; // 27.11: как в обычном пульте — портреты и пустые места
        if (PH) { const hd = GH && !qn ? '🏰 Гильд-поход' : '⚔ Очередь на пати-поход'; el.innerHTML = '<header>' + hd + (qn ? '<span class="pcnt">' + esc(cnt) + '</span>' : '') + '<button type="button" class="fold-chev" data-bsfold="party" title="Свернуть" aria-label="Свернуть">▾</button></header><div class="bsPtyFull">' + PH.replace(/<h2>[\s\S]*?<\/h2>/, '') + '</div>';  hiResParty(el, c); }
        else if (GH) { const gc = Math.min(+GH.hq, +GH.hmax || 5) + '/' + (+GH.hmax || 5) + (+GH.hsec > 0 ? ' · ' + fmtPtyLeft(+GH.hsec) : '');
          const hp = '<header>🏰 Гильд-поход<span class="pcnt">' + esc(gc) + '</span></header>' + g9HikeHtml(c, GH);
          el.innerHTML = (P && (qn > 0 || inCamp)) ? el.innerHTML + hp : hp; }
        if (DQ) { const dh = dngQHtml(c, DQ); el.innerHTML = (P && (qn > 0 || inCamp)) || GH ? el.innerHTML + dh : dh; } /* 6.12u */
      }
    }
    const tab = document.querySelector('#bs .party-tab');
    if (tab) tab.hidden = !show;
    if (chip) {
      const phoneShow = !!(P && qn > 0) || !!GH || !!DQ;
      chip.hidden = !phoneShow;
      if (DQ && !(P && qn > 0) && !GH) { const dsz = +DQ.sz || 5, dn = +DQ.qn || 0;
        chip.innerHTML = '<span>🗝 Подземелье</span><b>' + esc(Math.min(dn, dsz) + '/' + dsz + (dn < dsz && +DQ.left > 0 ? ' · ' + fmtPtyLeft(+DQ.left) : '')) + '</b>';
        chip.title = 'Очередь в подземелье'; chip.dataset.k = 'dng';
      } else if (GH && !(P && qn > 0)) {
        chip.innerHTML = '<span>🏰 Гильд-поход</span><b>' + esc(Math.min(+GH.hq, +GH.hmax || 5) + '/' + (+GH.hmax || 5) + (+GH.hsec > 0 ? ' · ' + fmtPtyLeft(+GH.hsec) : '')) + '</b>';
        chip.title = 'Сбор гильд-похода'; chip.dataset.k = 'gh';
      } else if (phoneShow) {
        const extra = qn > sz ? ' +' + (qn - sz) : '';
        const left = (!P.lane && P.left > 0) ? ' · ' + fmtPtyLeft(P.left) : (P.lane ? ' · тропа' : '');
        chip.innerHTML = '<span>⚔ Пати</span><b>' + esc(Math.min(qn, sz) + '/' + sz + extra + left) + '</b>';
        chip.title = 'Очередь на пати-поход'; chip.dataset.k = 'party';
      }
    }
    if (sheetKind === 'party') fillSheet();
  }

  function logRows(c, mine, limit) {
    const L = ((c.ref && c.ref.log) || []), nm = c.me && c.me.n ? String(c.me.n).toLowerCase() : '';
    const src = mine && nm ? L.filter(e => String(e[1]).toLowerCase().includes(nm)) : L;
    const out = [];
    for (const e of src) { const p = out[out.length - 1]; if (p && p.x === e[1]) { p.n += +e[3] || 1; p.t = e[0]; } else out.push({ t: e[0], x: e[1], k: e[2], n: +e[3] || 1, mine: nm && String(e[1]).toLowerCase().includes(nm) }); }
    const hm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
    out.reverse(); /* 5.12: новые сверху */ const rows = limit ? out.slice(0, limit) : out;
    if (!rows.length) return '<div class="muted">за 15 минут событий нет</div>';
    return rows.map(e => `<div class="lg${e.mine ? ' mine' : ''}"><time>${hm(e.t)}</time> ${esc(e.x)}${e.n > 1 ? ` <b>×${e.n}</b>` : ''}</div>`).join('');
  }
  let feedTab = (() => { try { return localStorage.getItem('bs_ftab') || 'all'; } catch (e) { return 'all'; } })();
  function fillFeed(c) {
    const html = logRows(c, false, 5);
    const short = html.replace(/class="lg/g, 'class="x').replace(/<div class="x[^"]*">/g, '<li>').replace(/<\/div>/g, '</li>');
    // simpler:
    const ALL = (c.ref && c.ref.log) || [], nm = c.me && c.me.n ? String(c.me.n).toLowerCase() : '', gd = c.me && (c.me.gd || GUILD_RU[c.me.gid]) ? String(c.me.gd || GUILD_RU[c.me.gid]).toLowerCase() : '';
    const FT = { all: () => true, me: e => nm && String(e[1]).toLowerCase().includes(nm), fight: e => /поход|босс|бой|бо[ея]|выбыл|победил|урон|монстр|волн|воскрес|оглуш|удар|лечит|отряд|гоблин|огр|трент|матк|зубопил/i.test(e[1]), guild: e => /гильди|медал|чемпион|недел|вклад|подъёмн|новобран/i.test(e[1]) || (gd && String(e[1]).toLowerCase().includes(gd)) };
    const ft = FT[feedTab] ? feedTab : 'all'; let L = ALL.filter(FT[ft]).slice(-1); /* 5.12: в свёрнутом — одна последняя строка */ /* 5.12: последние 5, новые сверху (раньше брались 5 самых старых) */
    document.querySelectorAll('#bsFtabs button').forEach(b => b.classList.toggle('on', b.dataset.ft === ft));
    if (ft === 'all' && !document.querySelector('#bs.pc') && window.__betaFeedMine && nm) { const M = ALL.filter(FT.me).slice(-1); if (M.length) L = M; } // телефон: в мини-журнале свои события
    const hm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
    const lis = L.length ? L.map(e => `<li><time>${hm(e[0])}</time> ${esc(e[1])}</li>`).join('') : '<li class="muted">событий пока нет</li>';
    $('#bsFeedList').innerHTML = lis;
    const df = $('#bsDockFeed'); if (df) df.innerHTML = lis;
  }
  function fillLog() {
    const body = $('#bsLogBody'); if (!body) return;
    body.innerHTML = logRows(ctx(), logMine);
    document.querySelectorAll('[data-bslf]').forEach(b => b.classList.toggle('on', (b.dataset.bslf === '1') === logMine));
  }

  function fillBoss(c) {
    const el = $('#bsBoss'), b = c.state && c.state.boss;
    const show = c.tab === 'boss' && b;
    undockClassicBars();
    el.hidden = !show;
    if (!show) { $('#bs').classList.remove('boss-on'); return; }
    const timer = window.__panel && __panel.bossTimerText ? (__panel.bossTimerText() || '') : '';
    const ph = b.ph === 'fight' ? 'в бою' : b.ph === 'signup' ? 'запись' : b.ph === 'wait' ? 'ожидание' : b.ph === 'done' ? (b.win ? 'побеждён' : 'ушёл') : '';
    const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    const pct = b.mhp ? Math.max(0, Math.min(100, b.hp / b.mhp * 100)) : 0;
    const swarm = Array.isArray(b.sw) ? ` · 🐛 личинок ${esc(+b.sw[0] || 0)}, коконов ${esc(+b.sw[1] || 0)}` : '';
    const hp = b.mhp ? `<div class="fight boss"><span class="fmob"><span class="fhp"><i style="width:${pct}%"></i></span><small>${esc(fmt(b.hp))} / ${esc(fmt(b.mhp))} HP${swarm}${window.__zbLine ? window.__zbLine(b) : ''}</small></span></div>` : '';
    el.classList.toggle('hr', !!b.hr); $('#bs').classList.add('boss-on'); // 4.12: героический — золотая полоса и корона
    el.innerHTML = `<div class="bossbar-top"><div class="bossbar-name">${b.hr ? '♛ ' : ''}${esc(b.name || 'Босс')} · ${esc(ph)}${b.n ? ' ' + b.n : ''}${b.hm ? ` · <span title="${esc(b.hm[2] + ' — выбрал(а) ' + b.hm[1])}">${esc(b.hm[0])}</span>` : ''}</div></div>`
      + (timer ? `<div class="bt496" id="bt496c">${esc(timer)}</div>` : '')
      + hp + (b.pl ? `<div class="bossbar-ph">${esc(b.pl)}</div>` : '') /* v8: фаза — Печать / Метки / Ярость */ + `<div class="bs-docks" id="bsDocks"></div>`;
    dockClassicBars($('#bsDocks'));
  }

  // v49.10: в снимке пульта t[5] === 'sleep', если в игре rt.mode === 'sleep' (герой в палатке, в OBS не рисуется).
  // Координаты спящих — вход в палатку Золотого колоса (TENTS.door 1680,600). Дополнительно: ключ спрайта *_sit.
  function isSleeping(t) { return !t ? false : t[5] === 'sleep' || /_sit$/.test(String(t[6] || '')); }
  const TENT_DOOR = [1680, 600];
  function inTentZone(x, y) { return y < 980 || Math.hypot(x - TENT_DOOR[0], y - TENT_DOOR[1]) < 280; }
  const CAMP_FLOOR = [];
  [1080, 1160, 1240, 1320].forEach(y => { for (let x = 480; x <= 2280; x += 200) CAMP_FLOOR.push([x, y]); });
  function spreadVisible(list, loc) {
    const out = list.map(t => t.slice()), minD = loc === 'camp' ? 170 : 150;
    const slots = loc === 'camp' ? CAMP_FLOOR : null;
    const near = (x, y, arr) => arr.some(o => Math.hypot(x - o[1], y - o[2]) < minD);
    const bad = t => (loc === 'camp' && inTentZone(+t[1], +t[2]));
    // сначала оставляем тех, кто уже на свободном месте (чтобы увод от палатки их не сдвигал)
    const kept = [];
    out.forEach(t => { if (!bad(t) && !near(+t[1], +t[2], kept)) kept.push(t); });
    const blocked = (x, y) => (loc === 'camp' && inTentZone(x, y)) || near(x, y, kept);
    out.forEach(t => {
      if (kept.includes(t)) return;
      let x = +t[1], y = +t[2];
      if (slots) {
        let best = null, bd = 1e9;
        for (const s of slots) {
          if (blocked(s[0], s[1])) continue;
          const d = Math.hypot(s[0] - x, s[1] - y);
          if (d < bd) { bd = d; best = s; }
        }
        if (best) { t[1] = best[0]; t[2] = best[1]; }
      } else if (kept.length) {
        let ox = 0, oy = 0, n = 0;
        kept.forEach(o => { const d = Math.hypot(x - o[1], y - o[2]) || 1; if (d < minD) { ox += (x - o[1]) / d; oy += (y - o[2]) / d; n++; } });
        if (n) { const k = (minD + 10) / Math.max(0.2, Math.hypot(ox, oy)); t[1] = Math.round(x + ox * k); t[2] = Math.round(y + oy * k); }
      }
      kept.push(t);
    });
    return out;
  }
  function partyMb(st) {
    const P = st && st.ref && st.ref.pty;
    return (P && Array.isArray(P.mb)) ? P.mb : [];
  }
  function mbTup(m, loc) {
    return [m[0], +m[7] || 900, +m[8] || 970, m[1] || '', m[10], loc, m[9] || '', '', '', 0, 120, m[11] || 'm', '', 0, 0, +m[3] || 0, +m[4] || 0, +m[5] || 0, +m[6] || 0];
  }
  function locActors(st, l) {
    let list = ((st && st.locs && st.locs[l]) || []).filter(t => !isSleeping(t)).map(t => t.slice()).sort((a, b) => a[2] - b[2] || a[1] - b[1]);
    if (l === 'dungeon') { const r9 = dngRunOf(st); if (r9) list = list.filter(t => !t[24] || t[24] === r9); } /* 6.12k: чужие отряды в подземелье не видны */
    if (l === 'forest') { // n2: отряд похода — только в лесу (у босса его не показываем)
      const have = new Set(list.map(t => String(t[0]).toLowerCase()).concat(Object.values((st && st.locs) || {}).flat().map(t => String(t && t[0]).toLowerCase()))); /* 6.12o: кто в подземелье — не в лесу; 8.12: кто ещё идёт из лагеря (или где-то ещё) — тоже не рисуем «призрака» без декораций и питомца */
      partyMb(st).forEach(m => {
        const n = m && m[0]; if (!n || have.has(String(n).toLowerCase())) return;
        list.push(mbTup(m, l));
        have.add(String(n).toLowerCase());
      });
      list.sort((a, b) => a[2] - b[2] || a[1] - b[1]);
    }
    const fight = l === 'boss' && st && st.boss && st.boss.ph === 'fight';
    if (fight) return layoutBossHeroes(list, lairSpotOf(st));
    return spreadVisible(list, l);
  }

  const FOREST_GAP = 240, TWEEN_JUMP = 1300; /* 6.12s: было 420 — длинный переход по лагерю превращался в телепорт */ // как в OBS: MON_X - (HERO_X+40)
  const FACES_RIGHT = ['slime', 'queen_boss']; // как в живом config.js Tim (monFacesRight)

  function facesRightList(st) {
    const src = (st && st.ref && Array.isArray(st.ref.faces) && st.ref.faces)
      || (window.C && window.C.monFacesRight)
      || (window.CFG && window.CFG.monFacesRight)
      || (window.CONFIG && window.CONFIG.monFacesRight);
    return Array.isArray(src) && src.length ? src : FACES_RIGHT;
  }
  function mobFlip(id, st) {
    return facesRightList(st).indexOf(id) >= 0;
  }
  function mobMeta(id, name, st) {
    return { id, name: name || MOB_RU[id] || id, h: MOB_H[id] || 140, group: MOB_GROUP[id] || 1, flip: mobFlip(id, st) };
  }
  // 30.11: свойства мобов (как в игре) — подпись над именем, наведение/тап — описание
  const MOB_AFF = { regen: ['Живучий', '#7dff9a', 'Понемногу лечится — бейте быстрее.'], armor: ['Бронированный', '#c8d0dc', 'Получает на 35% меньше урона. Если в походе выпадет мини-игра «Слабое место» — успей нажать, и броня пробита.'],
    mirror: ['Зеркальный', '#b9a2ff', 'Отражает 25% урона магов обратно в мага.'], rage: ['Бешеный', '#ff8a6a', 'Бьёт на 30% сильнее, но и сам получает на 20% больше урона.'] };
  (function () { const css = document.createElement('style'); css.textContent = '#bs .mob .maff{position:absolute;left:0;bottom:198px;transform:translateX(-50%);font:700 19px Rubik,system-ui,sans-serif;white-space:nowrap;text-shadow:0 2px 4px #000;pointer-events:auto;cursor:help;padding:2px 10px;border-radius:10px;background:rgba(0,0,0,.45);border:1.5px solid currentColor;z-index:5}'
    + '#bs .mob .maff::after{content:" ⓘ";font-size:15px;opacity:.8}#bs .mob .maff .tip{display:none;position:absolute;left:50%;bottom:calc(100% + 8px);transform:translateX(-50%);width:260px;white-space:normal;background:#1e1309;border:2px solid #c99b4a;border-radius:12px;padding:8px 12px;color:#f3e6c8;font:500 17px/1.35 Rubik,system-ui,sans-serif;text-shadow:none}'
    + '#bs .mob .maff:hover .tip,#bs .mob .maff.open .tip{display:block}'; document.head.appendChild(css);
    document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('#bs .mob .maff'); document.querySelectorAll('#bs .mob .maff.open').forEach(x => { if (x !== a) x.classList.remove('open'); }); if (a) { a.classList.toggle('open'); e.stopPropagation(); } }, true); })();
  function mobAffHtml(k) { const A = k && MOB_AFF[k]; return A ? '<div class="maff" style="color:' + A[1] + '" data-a="' + k + '">' + esc(A[0]) + '<div class="tip">' + esc(A[2]) + '</div></div>' : ''; }
  function setMobAff(el, k) { const cur = el.querySelector('.maff'); if ((cur ? cur.dataset.a : '') === (k || '')) return; if (cur) cur.remove(); const h = mobAffHtml(k); if (h) { el.insertAdjacentHTML('beforeend', h); const nm = el.querySelector('.mname'), af = el.querySelector('.maff'), b = nm && parseFloat(nm.style.bottom); if (af && b) af.style.bottom = (b + 30) + 'px'; } }
  function forestMobs(st, list, meName) {
    const names = {};
    const fm = st && st.me && st.me.loc !== 'dungeon' && st.me.fm; /* 6.12o: мой бой в подземелье — не в лесу */
    if (fm && fm[0]) names[fm[0]] = fm[1] || names[fm[0]];
    const raw = (st && Array.isArray(st.mobs) && st.mobs.length) ? st.mobs
      : (st && st.ref && Array.isArray(st.ref.mobs) ? st.ref.mobs : []);
    raw.forEach(m => { if (m && m[0] && m[1] != null) names[m[0]] = names[m[0]] || (MOB_RU[m[0]] || m[0]); });
    const fighters = (list || []).filter(t => t[12]);
    const groups = [];
    fighters.forEach(t => {
      const id = String(t[12]), y = +t[2], x = +t[1];
      let g = groups.find(z => z.id === id && Math.abs(z.y - y) < 100);
      if (!g) { g = { id, heroes: [], y: y, x: x, hp: t[13], owner: t[0] }; groups.push(g); }
      g.heroes.push(t);
      g.y = g.heroes.reduce((s, h) => s + +h[2], 0) / g.heroes.length;
      g.x = Math.max.apply(null, g.heroes.map(h => +h[1]));
      if (t[13] != null) g.hp = t[13];
    });
    if (fm && fm[0] && !groups.some(g => g.id === fm[0])) {
      const me = list.find(t => String(t[0]).toLowerCase() === meName) || list[0];
      const hx = me ? +me[1] : 900, hy = me ? +me[2] : 970;
      const hp = fm[3] ? Math.round((+fm[2] || 0) / (+fm[3] || 1) * 100) : null;
      groups.push({ id: fm[0], heroes: me ? [me] : [], y: hy, x: hx, hp: hp, owner: me ? me[0] : 'me' });
      names[fm[0]] = fm[1] || names[fm[0]];
    }
    return groups.map(g => {
      const key = g.heroes.length > 1 ? ('m:' + g.id + ':' + Math.round(g.y / 50)) : ('m:' + (g.owner || g.id));
      let aff = ''; { let bd = 1e9; raw.forEach(r => { if (r && r[0] === g.id && r[4]) { const d = Math.abs(+r[2] - g.y); if (d < bd && d < 160) { bd = d; aff = r[4]; } } }); }
      return Object.assign(mobMeta(g.id, names[g.id], st), { key: key, x: g.x + FOREST_GAP + ((MOB_H[g.id] || 0) > 300 ? 170 : 0), /* 6.12r: большой страж дальше */ y: g.y, hp: g.hp, owner: g.owner, id: g.id, aff: aff });
    });
  }
  /* 6.12r: мобы подземелья на сайте анимированы — лист кадров [кадров, ширина, высота, доля тела, летает] */
  const DSITE = { dng_bats: [18, 297, 200, 0.75, 1], dng_ghost: [13, 235, 220, 0.96, 1], dng_slime: [24, 218, 150, 0.83, 0], dng_beetle: [13, 320, 170, 0.87, 0], dng_skel: [10, 207, 215, 0.71, 0], dng_knight: [9, 403, 335, 0.63, 0], dng_golem: [14, 316, 303, 0.67, 0], dng_batking: [12, 663, 685, 0.39, 1] };
  setInterval(() => { try { const r = window.__panel && window.__panel.state && window.__panel.state.me && window.__panel.state.me.dg && window.__panel.state.me.dg.r, ev = r && r[8]; document.querySelectorAll('#bs .dprop .dvt').forEach(t => { const s = ev && ev[4] ? Math.max(0, Math.ceil((ev[4] - Date.now()) / 1000)) : 0; t.textContent = s ? ' · ' + s + ' с' : ''; }); } catch (e) {} }, 500); /* 6.12w: таймер костра/встречи на сайте */
  (function () { const c = document.createElement('style'); c.textContent = '@keyframes dspr{from{background-position-x:0%}to{background-position-x:100%}}@keyframes dspra{from{background-position-x:0%}to{background-position-x:100%}}#bs .mob img.dspr{background-repeat:no-repeat;background-size:var(--bsz) 100%;animation:dspr var(--dur) steps(var(--nf),jump-none) infinite;filter:none}#bs .mob.dprop img{filter:none}#bs .mob.atk img.dspr{animation:dspr var(--dur) steps(var(--nf),jump-none) infinite,bs-dlunge .7s ease-out}#bs .mob.flip.atk img.dspr{animation:dspr var(--dur) steps(var(--nf),jump-none) infinite,bs-dlunge-f .7s ease-out}#bs .mob.atk img.dspr.hasatk,#bs .mob.flip.atk img.dspr.hasatk{background-image:var(--atk)!important;background-size:var(--bsza) 100%!important;animation:dspra .7s steps(var(--nfa),jump-none) 1 both!important}#bs .dprop .dfire{position:absolute;left:0;bottom:38px;width:96px;height:112px;transform:translateX(-50%);background:url(img/dungeon/dng_flame.png?v=1) 0 0/1000% 100% no-repeat;animation:dspr 1s steps(10,jump-none) infinite;pointer-events:none}#bs .dprop .dfire-glow{position:absolute;left:0;bottom:-40px;width:520px;height:420px;transform:translateX(-50%);background:radial-gradient(ellipse at 50% 75%,rgba(255,170,80,.38),rgba(255,120,40,0) 65%);pointer-events:none;animation:dfglow 1.3s ease-in-out infinite alternate}@keyframes dfglow{from{opacity:.75}to{opacity:1}}@keyframes bs-dlunge{0%,100%{transform:translateX(-50%)}40%{transform:translateX(-50%) translateX(-70px)}}@keyframes bs-dlunge-f{0%,100%{transform:translateX(-50%) scaleX(-1)}40%{transform:translateX(-50%) scaleX(-1) translateX(70px)}}'; document.head.appendChild(c); })();
  const DATK = { dng_golem: 26, dng_knight: 15, dng_skel: 12, dng_slime: 6, dng_beetle: 12 };
  const DSPR_PX = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  function dsprImg(img, id, mh) { const D = DSITE[id]; if (!D) return false; const [n, fw, fh, bf, fly] = D, w = Math.round(mh * fw / fh);
    img.onerror = null; img.onload = null; img.src = DSPR_PX; img.className = (img.className.replace(/\bdspr\b/, '') + ' dspr').trim();
    img.style.width = w + 'px'; img.style.backgroundImage = 'url(img/mob/' + id + '_s.webp?v=4)'; { const NA = DATK[id]; if (NA) { img.classList.add('hasatk'); img.style.setProperty('--atk', 'url(img/mob/' + id + '_a.webp?v=2)'); img.style.setProperty('--nfa', NA); img.style.setProperty('--bsza', (NA * 100) + '%'); } } /* 6.12z15: свой удар */ img.style.setProperty('--bsz', (n * 100) + '%'); img.style.setProperty('--nf', n); img.style.setProperty('--dur', (n / 12).toFixed(2) + 's');
    if (fly) img.style.bottom = Math.round(mh * bf * 0.45) + 'px';
    const el = img.parentElement; if (el) { el.style.setProperty('--mw', w + 'px'); const top = Math.round(fly ? mh * 0.92 + mh * bf * 0.45 : mh * bf); /* 6.12z8: у летающих подпись над крыльями */ const nm = el.querySelector('.mname'), hp = el.querySelector('.mhp'); if (nm) nm.style.bottom = (top + 30) + 'px'; if (hp) hp.style.bottom = (top + 10) + 'px'; const af = el.querySelector('.maff'); if (af) af.style.bottom = (top + 60) + 'px'; /* 8.12: свойство моба — над именем, не поверх */ }
    return true; }
  function mobSrc(id) {
    if (id === 'mimic') return 'img/mob/mimic.png';
    return 'img/mob/' + id + '.png';
  }
  function mobSrcFb(id) { return id === 'mimic' ? '' : 'img/mob/' + id + '.webp'; }
  function actorNow(it) {
    if (!it.from || !it.start) return { x: it.x, y: it.y };
    const u = Math.min(1, (performance.now() - it.start) / (it.dur || 1));
    if (u >= 1) { it.from = null; return { x: it.x, y: it.y }; }
    const e = u * u * (3 - 2 * u);
    return { x: it.from.x + (it.x - it.from.x) * e, y: it.from.y + (it.y - it.from.y) * e };
  }
  // 27.11: хоровод на сайте — танцующие идут по кругу вокруг Древня плавно (локально), пёсик с ними
  const RING = { x: 1290, y: 1110, rx: 520, ry: 150, list: [], t0: performance.now() };
  function ringNames() { try { const P = window.__panel, wn = P && P.state && P.state.ref && P.state.ref.wn, bs = document.getElementById('bs');
      if (!bs || bs.dataset.view !== 'town') return [];
      const ov = document.getElementById('horOv'), open = ov && ov.style.display === 'block';
      if (window.__horDemo) return Object.keys(actorTween.nodes).filter(k => actorTween.nodes[k].kind === 'hero').map(k => actorTween.nodes[k].el.dataset.n.toLowerCase());
      const out = ((wn && wn.dn) || []).map(x => String(x).toLowerCase()); if (open && +((wn && wn.dc) || 0) > 0) { const me = document.querySelector('#bsActors .hero.me'); if (me && !out.includes(me.dataset.n.toLowerCase())) out.push(me.dataset.n.toLowerCase()); }
      return out; } catch (e) { return []; } }
  function ringPos(i, n) { const a = (performance.now() - RING.t0) / 1000 * 0.32 + i * Math.PI * 2 / n; return { x: RING.x + RING.rx * Math.cos(a), y: RING.y + RING.ry * Math.sin(a), flip: Math.sin(a) < 0 }; }
  let ringLast9 = 0; function ringTick(ts) { requestAnimationFrame(ringTick); if (document.hidden || ts - ringLast9 < (window.__LITE9 ? 50 : 33)) return; ringLast9 = ts; const L = ringNames(); /* 14.12: хоровод — не чаще 30 к/с */ RING.list = RING.list.filter(n => L.includes(n)); L.forEach(n => { if (!RING.list.includes(n)) RING.list.push(n); });
    const n = Math.max(RING.list.length + 1, 6);
    const trD = document.getElementById('bsTreantD'); window.__danceDog = RING.list.length ? () => { const q = ringPos(RING.list.length, n); q.behind = q.y < 1085; return q; } : trD && trD.style.display !== 'none' ? () => ({ idle: 1, behind: 1 }) : null; // Древень на площади — пёсик за ним
    if (!RING.list.length && !RING.was) return; RING.was = RING.list.length > 0;
    for (const k in actorTween.nodes) { const it = actorTween.nodes[k]; if (it.kind === 'hero') applyActorPos(it); } }
  requestAnimationFrame(ringTick);
  function applyActorPos(it) {
    const ri = it.kind === 'hero' && RING.list.length ? RING.list.indexOf(String(it.el.dataset.n).toLowerCase()) : -1;
    if (ri >= 0) { const q = ringPos(ri, Math.max(RING.list.length + 1, 6)), bob = Math.abs(Math.sin(performance.now() / 1000 * 7 + ri)) * 8; it.el.style.left = q.x + 'px'; it.el.style.top = (q.y - bob) + 'px'; it.el.style.zIndex = Math.round(q.y); it.el.classList.add('walk'); it.el.classList.toggle('flip', q.flip); return; }
    const p = actorNow(it);
    it.el.style.left = p.x + 'px';
    it.el.style.top = p.y + 'px';
    it.el.style.zIndex = Math.round(p.y);
    const moving = !!(it.from && (performance.now() - it.start) < (it.dur || 0));
    it.el.classList.toggle('walk', moving && it.kind === 'hero');
  }
  function tickActors() {
    actorTween.raf = 0;
    let more = false;
    const now = performance.now();
    Object.keys(actorTween.nodes).forEach(k => {
      const it = actorTween.nodes[k];
      applyActorPos(it);
      if (it.from && (now - it.start) < (it.dur || 0)) more = true;
      else if (it.from) { it.from = null; it.el.classList.remove('walk'); }
    });
    if (more) actorTween.raf = requestAnimationFrame(tickActors);
  }
  function moveActor(it, x, y, snap, dur) {
    const cur = actorNow(it);
    it.x = x; it.y = y;
    if (snap || Math.hypot(x - cur.x, y - cur.y) > TWEEN_JUMP) {
      it.from = null; it.el.classList.remove('walk'); applyActorPos(it); return;
    }
    if (Math.hypot(x - cur.x, y - cur.y) < 1) { it.from = null; applyActorPos(it); return; }
    it.from = { x: cur.x, y: cur.y }; it.start = performance.now(); it.dur = dur;
    applyActorPos(it);
    if (!actorTween.raf) actorTween.raf = requestAnimationFrame(tickActors);
  }

  // 27.11: ауры героев (как в игре); «чужие ауры» можно скрыть в настройках (колокольчик)
  const AURA9 = { fire: ['fire', 460, 461], frost: ['frost', 474, 451], leaf: ['leaf', 503, 545], moondust: ['moon', 489, 372], gold: ['gold', 496, 355], shadow: ['shadow', 454, 331], xmas: ['xmas', 529, 376] }, AURA_RY = { fire: 332, frost: 354, leaf: 448, moondust: 251, gold: 249, shadow: 195, xmas: 196 }, AURA_OX = { fire: -3, leaf: 4, shadow: 7 };
  /* 11.12: ауры — тем же кодом, что в игре (OBS): картинка + бегущий блик + свои частицы; «пиксельные» ауры тоже */
  const AURA9X = (() => { let ctx = null, tm = 0;
  const AURA_COL = { fire: ['#ff7a2a', '#ffd04a'], frost: ['#7ad8ff', '#e6f8ff'], holy: ['#fff2a0', '#ffffff'], shadow: ['#7a3aff', '#2a0a4a'] };
  // v6.57a: витринные ауры — пиксельные частицы, приглушённые, по прямым линиям (без покачиваний и дрожания)
  const AURA_PX = { ember: { c: ['#d0703a', '#e8b060'], dir: -1, sp: .35, n: 10, s: 8, a: .75 }, leaf: { c: ['#8aaa50', '#c0a858'], dir: 1, sp: .25, n: 9, s: 8, a: .7 },
    moondust: { c: ['#a8b0d8', '#e0e4f4'], dir: -1, sp: .18, n: 14, s: 6, a: .65 }, starcrown: { c: ['#e8d080', '#fff4c0'], ring: 1, n: 9, s: 8, a: .8 } };
  function drawAuraPx(A, x, y, hh, seed) {
    ctx.save();
    for (let k = 0; k < A.n; k++) {
      const s = A.s, col = k % 3 ? A.c[0] : A.c[1];
      if (A.ring) { const a = k / A.n * Math.PI * 2 + seed * 6, tw = (Math.floor(tm * 2 + k * 1.7) % 4) / 3; // звёзды стоят на месте, только мерцают ступенями
        ctx.globalAlpha = A.a * (.35 + .65 * tw); ctx.fillStyle = col; ctx.fillRect(Math.round(x + Math.cos(a) * hh * .3 - s / 2), Math.round(y - hh * 1.1 + Math.sin(a) * hh * .06 - s / 2), s, s); continue; }
      const p = (tm * A.sp + k / A.n + seed) % 1, lane = ((k * 37 + Math.floor(seed * 97)) % 11) / 10 - .5; // фиксированная «дорожка» для каждой частицы
      const px0 = x + lane * hh * .62, py0 = A.dir < 0 ? y - hh * (.1 + p * .95) : y - hh * (1.05 - p * .95);
      ctx.globalAlpha = A.a * Math.sin(p * Math.PI); ctx.fillStyle = col; ctx.fillRect(Math.round(px0 - s / 2), Math.round(py0 - s / 2), s, s);
    }
    ctx.restore();
  }
  const AURA_IMG = { fire: { f: 'fire', rw: 460, ry: 332, ox: -3 }, frost: { f: 'frost', rw: 474, ry: 354 }, leaf: { f: 'leaf', rw: 503, ry: 448, ox: 4 }, moondust: { f: 'moon', rw: 489, ry: 251 }, gold: { f: 'gold', rw: 496, ry: 249 }, shadow: { f: 'shadow', rw: 454, ry: 195, ox: 7 }, xmas: { f: 'xmas', rw: 529, ry: 196, sq: 0.72 } };
  const AURA_IM = {}; function auraIm(f) { if (AURA_IM[f]) return AURA_IM[f]; const im = new Image(); im.onload = () => { im._ok = 1; }; im.src = `img/auras/${f}.png?v=7`; return AURA_IM[f] = im; }
  // 28.11: частицы-фигурки вместо квадратиков. k: вид; dir: -1 вверх / 1 вниз
  const AURA_P2 = { fire: { k: 'spark', c: ['#ff8a2a', '#ffd04a'], dir: -1, sp: .6, n: 9 }, frost: { k: 'flake', c: ['#cdeeff', '#ffffff'], dir: -1, sp: .25, n: 7 }, leaf: { k: 'leaf', c: ['#d9a441', '#c4652e', '#e8c25a'], dir: 1, sp: .16, n: 6 },
    moondust: { k: 'star', c: ['#d8d0ff', '#ffffff'], n: 7 }, gold: { k: 'coin', c: ['#ffd24a', '#c9961e'], dir: -1, sp: .32, n: 6 }, shadow: { k: 'wisp', c: ['#9a5aff', '#c890ff'], dir: -1, sp: .38, n: 9, low: 1 }, xmas: { k: 'flake', c: ['#ffffff', '#ffe9a0'], dir: 1, sp: .14, n: 8 } };
  function auraPart(A, x, y, hh, seed) { ctx.save(); const u = Math.max(1, Math.round(hh / 64));
    for (let k = 0; k < A.n; k++) { const col = A.c[k % A.c.length], lane = ((k * 37 + Math.floor(seed * 97)) % 11) / 10 - .5;
      if (!A.dir) { const a = k / A.n * Math.PI * 2 + seed * 6, tw = .5 + .5 * Math.sin(tm * 3 + k * 2.1), px = Math.round(x + Math.cos(a) * hh * .42), py = Math.round(y - hh * .55 + Math.sin(a) * hh * .45);
        ctx.globalAlpha = .25 + .75 * tw; ctx.fillStyle = col; const r = Math.round((1 + tw) * u); ctx.fillRect(px - r * 2, py, r * 4 + 1, u); ctx.fillRect(px, py - r * 2, u, r * 4 + 1); continue; }
      const p = (tm * A.sp + k / A.n + seed) % 1, sway = Math.sin(tm * 2 + k * 1.7) * hh * (A.k === 'leaf' ? .12 : .04);
      const px = Math.round(x + lane * hh * .7 + sway), py = Math.round(A.dir < 0 ? y - hh * (A.low ? .02 + p * .45 : .05 + p * 1.0) : y - hh * (1.15 - p * 1.1));
      ctx.globalAlpha = .9 * Math.sin(p * Math.PI); ctx.fillStyle = col;
      if (A.k === 'spark') { const r = 2 * u * (1 - p * .6); ctx.beginPath(); ctx.moveTo(px, py - r * 2); ctx.lineTo(px + r, py); ctx.lineTo(px, py + r * 2); ctx.lineTo(px - r, py); ctx.fill(); }
      else if (A.k === 'flake') { const r = 2 * u; ctx.fillRect(px - r, py, r * 2 + u, u); ctx.fillRect(px, py - r, u, r * 2 + u); ctx.globalAlpha *= .7; ctx.fillRect(px - u, py - u, u, u); ctx.fillRect(px + u, py + u, u, u); ctx.fillRect(px + u, py - u, u, u); ctx.fillRect(px - u, py + u, u, u); }
      else if (A.k === 'leaf') { ctx.save(); ctx.translate(px, py); ctx.rotate(Math.sin(tm * 2.5 + k) * 1.1); ctx.beginPath(); ctx.ellipse(0, 0, 4 * u, 2 * u, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(90,50,20,.6)'; ctx.fillRect(-4 * u, 0, 8 * u, Math.max(1, u / 2)); ctx.restore(); }
      else if (A.k === 'coin') { const w = Math.max(1, Math.abs(Math.cos(tm * 4 + k)) * 3 * u); ctx.beginPath(); ctx.ellipse(px, py, w, 3 * u, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fff3b0'; ctx.fillRect(Math.round(px - w / 3), py - u, u, u); }
      else if (A.k === 'wisp') { /* 8.12: вместо кружков — светящиеся язычки пламени в стиле кольца: отрываются от круга, мерцают и тают */
        const L = hh * .09 * (1 - p * .55), wd = L * .38, fl = Math.sin(tm * 11 + k * 2.3), tipx = px + fl * wd * .6;
        ctx.globalAlpha = .9 * Math.sin(Math.min(1, p * 1.25) * Math.PI);
        const gr = ctx.createRadialGradient(px, py - L * .25, 0, px, py - L * .25, L * .9); gr.addColorStop(0, '#e6ccff'); gr.addColorStop(.3, '#b070ff'); gr.addColorStop(.7, 'rgba(110,40,230,.75)'); gr.addColorStop(1, 'rgba(90,30,200,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(tipx, py - L); ctx.quadraticCurveTo(px + wd * 1.3, py - L * .2, px, py + wd * .5); ctx.quadraticCurveTo(px - wd * 1.3, py - L * .2, tipx, py - L); ctx.fill();
        ctx.globalCompositeOperation = 'source-over'; }
      else { ctx.globalAlpha *= .6; ctx.beginPath(); ctx.arc(px, py, (2 + p * 3) * u, 0, 7); ctx.fill(); } }
    ctx.restore(); }
  const AURA_SH = document.createElement('canvas'), AURA_SG = AURA_SH.getContext('2d');
  function drawAuraImg(id, x, y, hh, seed) { const A = AURA_IMG[id], im = auraIm(A.f); if (!im._ok) return false; /* 28.11: статично + перелив (блик бежит по ауре) */
    const s = hh * 1.2 / A.rw, sq = A.sq || 1, w = Math.round(im.width * s), h = Math.round(im.height * s * sq), X = Math.round(x - w / 2 - (A.ox || 0) * s), Y = Math.round(y - 2 - A.ry * s * sq);
    ctx.save(); ctx.globalAlpha = 0.95; ctx.imageSmoothingEnabled = true; ctx.drawImage(im, X, Y, w, h); ctx.restore();
    if (AURA_SH.width < w || AURA_SH.height < h) { AURA_SH.width = Math.max(AURA_SH.width, w); AURA_SH.height = Math.max(AURA_SH.height, h); }
    const g = AURA_SG, ph = ((tm * 0.35 + seed) % 1) * 1.6 - 0.3; g.clearRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; g.drawImage(im, 0, 0, w, h); g.globalCompositeOperation = 'source-atop';
    const gr = g.createLinearGradient(w * ph - w * 0.25, 0, w * ph + w * 0.25, h * 0.6); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,240,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45; ctx.drawImage(AURA_SH, 0, 0, w, h, X, Y, w, h); ctx.restore();
    if (AURA_P2[id]) auraPart(AURA_P2[id], x, y, hh, seed); return true; }
  function drawAura(id, x, y, hh, seed) {
    if (AURA_IMG[id] && drawAuraImg(id, x, y, hh, seed)) return;
    if (AURA_PX[id]) return drawAuraPx(AURA_PX[id], x, y, hh, seed);
    const c = AURA_COL[id]; if (!c) return;
    ctx.save();
    const gr = ctx.createRadialGradient(x, y - hh * .45, 6, x, y - hh * .45, hh * .62);
    gr.addColorStop(0, c[0] + '55'); gr.addColorStop(1, c[0] + '00'); ctx.fillStyle = gr; ctx.fillRect(x - hh, y - hh * 1.2, hh * 2, hh * 1.4);
    for (let k = 0; k < 7; k++) {
      const p = (tm * (id === 'shadow' ? .45 : .7) + k / 7 + seed) % 1, a = k * 2.4 + seed * 9;
      const px0 = x + Math.cos(a) * hh * .32 * (1 - p * .3), py0 = y - p * hh * 1.05;
      ctx.globalAlpha = (1 - p) * .9; ctx.fillStyle = k % 2 ? c[1] : c[0];
      const s = id === 'frost' ? 7 : 9; ctx.fillRect(Math.round(px0 - s / 2), Math.round(py0 - s / 2), s, s);
    }
    ctx.restore();
  }

    return (c, t, id, x, y, hh, seed) => { ctx = c; tm = t; try { drawAura(id, x, y, hh, seed); } catch (e) { } }; })();
  function auraSet(el, id, mine, H6, hs, loc) { let c = el.querySelector(':scope > canvas.aura9'); { const od = el.querySelector(':scope > div.aura9'); if (od) od.remove(); } let others = true; try { others = localStorage.getItem('rpgAuraOthers') !== '0'; } catch (e) {}
    const show = !!(id && (mine || others));
    if (!show) { if (c) { PET9.list.delete(c); c.remove(); } return; }
    const H = +H6 || 192, k = 192 * (hs || 1) / (loc === 'dungeon' || loc === 'forest' ? 192 : H), Wg = Math.round(H * 1.7), Ht = Math.round(H * 1.32), Hb = Math.round(H * 0.45), Hg = Ht + Hb;
    if (!c) { c = document.createElement('canvas'); c.className = 'aura9'; const sh = el.querySelector(':scope > .shadow'); el.insertBefore(c, sh ? sh.nextSibling : el.firstChild); c._seed = Math.random(); }
    if (c.width !== Wg || c.height !== Hg) { c.width = Wg; c.height = Hg; }
    c._aura = id; c._H = H; c._ft = Ht;
    c.style.cssText = `position:absolute;left:0;bottom:${(-Hb * k).toFixed(1)}px;width:${(Wg * k).toFixed(1)}px;height:${(Hg * k).toFixed(1)}px;transform:translateX(-50%);pointer-events:none`;
    PET9.list.add(c); petLoop9(); }
  function auraDraw9(c, t) { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); AURA9X(g, t, c._aura, c.width / 2, c._ft, c._H, c._seed); }
  { const st9 = document.createElement('style'); st9.textContent = '@keyframes aura9{0%,100%{filter:brightness(1) saturate(1)}50%{filter:brightness(1.3) saturate(1.25)}}@keyframes au9u{0%{transform:translateY(0);opacity:0}15%{opacity:1}100%{transform:translateY(-140%);opacity:0}}@keyframes au9d{0%{transform:translateY(-150%) rotate(0);opacity:0}15%{opacity:1}100%{transform:translateY(0) rotate(200deg);opacity:0}}@keyframes au9t{0%,100%{opacity:.2}50%{opacity:1}}.aura9 i{position:absolute;display:block;pointer-events:none}'; document.head.appendChild(st9); }
  window.__auraRefresh = () => { document.querySelectorAll('#bsActors .aura9').forEach(d => { d.dataset.id = ''; }); try { if (window.__panel && __panel.render) __panel.render(); } catch (e) {} };
  /* 3.12: питомцы на большом экране — как в OBS: свой спрайт, у питомцев торговца — свечение и анимированные эффекты */
  const PET9 = { base: { pet_goldcat: 'cat', pet_moonslime: 'slime', pet_owlfairy: 'fairy', pet_firedragon: 'dragon', pet_moonfox: 'moonfox' },
    filt: { slime: 'hue-rotate(150deg) saturate(1.3) brightness(1.1)', pet_goldcat: 'sepia(1) saturate(3) hue-rotate(-12deg) brightness(1.15)', pet_moonslime: 'hue-rotate(-75deg) saturate(0.55) brightness(1.35)', pet_owlfairy: 'hue-rotate(-45deg) saturate(1.4) brightness(0.8)', pet_firedragon: 'hue-rotate(22deg) saturate(1.5) brightness(1.12)' },
    h: { slime: 52, cat: 54, unicorn: 56, fairy: 54, dragon: 54, moonfox: 60, hedgehog: 70, toad: 64, mole: 68, griffin: 66, firefly: 52 }, /* 10.12: питомцы за коллекции */ img: {}, cache: {}, list: new Set() };
  function petImg9(b) { let im = PET9.img[b]; if (!im) { im = PET9.img[b] = new Image(); im.onerror = function () { if (!/img\/pet\//.test(im.src)) im.src = 'img/pet/' + b + '.png'; }; im.src = (/^(cat|dragon|slime|fairy|moonfox)$/.test(b) ? 'img/pet2/' : 'img/pet/') + b + '.png?v=1'; } return im; }
  function petSpr9(id, b, hpx) { /* перекрашенный спрайт заранее (filter у canvas есть не во всех браузерах) */
    const im = petImg9(b); if (!im.complete || !im.naturalWidth) return null; const f = PET9.filt[id] || PET9.filt[b] || '', k = id + '|' + hpx; let c = PET9.cache[k]; if (c) return c;
    const w = Math.max(1, Math.round(hpx * im.naturalWidth / im.naturalHeight)); c = document.createElement('canvas'); c.width = w; c.height = hpx; const x = c.getContext('2d');
    if (f && 'filter' in x) { x.filter = f; x.drawImage(im, 0, 0, w, hpx); } else { x.drawImage(im, 0, 0, w, hpx); if (f) c.style.filter = f; }
    return PET9.cache[k] = c; }
  const MP_FL = [["..1..", ".121.", "12321", "12321", ".121."], ["...1.", "..21.", ".1231", "12321", ".121."], [".1...", ".12..", "1321.", "12321", ".121."]];
  function mpFx9(ctx, id, x, y, h, t, dir, under) { const k = PET9.base[id]; if (!k) return false; ctx.save();
    const mpGlow = (x, y, r, col) => { r = Math.max(3, r); const gr = ctx.createRadialGradient(x, y, 2, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); };
    const mpSpark = (x, y, r, col, a) => { ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, a)); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill(); ctx.restore(); };
    const mpFlame = (x, y, ps, t) => { const f = MP_FL[((Math.floor(t * 10 + x) % 3) + 3) % 3], col = { 1: '#e0401a', 2: '#ff9a2a', 3: '#ffe27a' }; for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) { const v = f[r][c]; if (v === '.') continue; ctx.fillStyle = col[v]; ctx.fillRect(Math.round(x + (c - 2) * ps), Math.round(y + (r - 4) * ps), ps, ps); } };
    if (k === 'cat') { if (under) mpGlow(x, y - h * 0.5, h + 6 * Math.sin(t * 3), 'rgba(255,210,80,.42)'); else {
        const k = h / 48, cx = x - dir * h * 0.12, cy = y - h + h * 0.22; /* 25.12: корона по центру головы котёнка (голова смещена от центра картинки) и под его размер */ ctx.fillStyle = '#ffd23a'; ctx.strokeStyle = '#7a4a00'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 14 * k, cy); ctx.lineTo(cx - 14 * k, cy - 12 * k); ctx.lineTo(cx - 7 * k, cy - 5 * k); ctx.lineTo(cx, cy - 15 * k); ctx.lineTo(cx + 7 * k, cy - 5 * k); ctx.lineTo(cx + 14 * k, cy - 12 * k); ctx.lineTo(cx + 14 * k, cy); ctx.closePath(); ctx.fill(); ctx.stroke();
        const gl = ((t * 0.8) % 1.6) - 0.3; if (gl > 0 && gl < 1) { ctx.save(); ctx.beginPath(); ctx.rect(cx - 14 * k, cy - 15 * k, 28 * k, 15 * k); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(cx - 20 * k + gl * 40 * k, cy - 16 * k, 5 * k, 18 * k); ctx.restore(); }
        [[cx - 14 * k, cy - 12 * k], [cx, cy - 15 * k], [cx + 14 * k, cy - 12 * k]].forEach(([a, b], j) => { ctx.fillStyle = ['#ff4a6a', '#4ad0ff', '#7aff6a'][j]; ctx.beginPath(); ctx.arc(a, b, 2.2 * Math.max(0.8, k), 0, 7); ctx.fill(); });
        for (let j = 0; j < 3; j++) { const p = ((t * 0.7 + j / 3) % 1), X = x + (j - 1) * 30 * p, Y = y - 30 - 120 * p + 150 * p * p, sq = Math.abs(Math.cos(t * 8 + j)); ctx.globalAlpha = p < 0.85 ? 1 : (1 - p) / 0.15; ctx.fillStyle = '#ffcf2a'; ctx.strokeStyle = '#9a6400'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(X, Y, 6 * sq + 1, 6, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1; }
        for (let j = 0; j < 6; j++) { const a = t * 1.5 + j * 1.05, r = 38 + 6 * Math.sin(t * 2 + j); mpSpark(x + Math.cos(a) * r, y - h * 0.55 + Math.sin(a) * r * 0.6, 4 + 2 * Math.sin(t * 6 + j), '#fff3b0', 0.5 + 0.5 * Math.sin(t * 5 + j)); }
        ctx.fillStyle = '#ffcf2a'; ctx.strokeStyle = '#9a6400'; ctx.lineWidth = 2; const my = y - h - 24 + Math.sin(t * 3) * 3; ctx.beginPath(); ctx.arc(x, my, 8, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#9a6400'; ctx.fillRect(x - 1, my - 4, 2, 8); } }
    else if (k === 'slime') { if (under) mpGlow(x, y - h * 0.45, h + 8 * Math.sin(t * 2), 'rgba(160,210,255,.45)'); else {
        mpGlow(x - 6, y - h * 0.47, 16 + 4 * Math.sin(t * 5), 'rgba(255,255,255,.55)');
        for (let j = 0; j < 5; j++) { const a = t * 1.2 + j * 1.256, X = x + Math.cos(a) * 48, Y = y - h * 0.47 + Math.sin(a) * 14, fr = Math.sin(a) > 0; mpSpark(X, Y, fr ? 5 : 3, '#e8f6ff', fr ? 0.95 : 0.45); }
        for (let j = 0; j < 3; j++) { const p = (t * 0.5 + j / 3) % 1; ctx.fillStyle = 'rgba(200,235,255,' + (1 - p) + ')'; ctx.beginPath(); ctx.arc(x - 20 + j * 20, y - 4 + p * 14, 2.5, 0, 7); ctx.fill(); }
        const mx = x, my = y - h - 18 + Math.sin(t * 2) * 3; { const mc = moonC9(), sz = 29; ctx.drawImage(mc, mx - sz / 2, my - sz / 2, sz, sz); } } } /* 8.12: месяц как в игре — без круглого свечения и «диска» */
    else if (k === 'fairy') { if (under) { mpGlow(x, y - h * 0.5, h, 'rgba(70,90,255,.45)'); for (let j = 1; j < 14; j++) { const tt = t - j * 0.06; mpSpark(x - dir * j * 5 + Math.sin(tt * 1.5) * 4, y - h * 0.42 + Math.sin(tt * 3) * 6, 5 - j * 0.3, j % 2 ? '#bcd0ff' : '#fff6b0', 1 - j / 14); } } else {
        const pts = [[-40, -1.15], [-26, -1.4], [-8, -1.28], [30, -1.45], [44, -1.1]].map(([a, b], j) => [x + a, y + b * h + Math.sin(t * 2 + j) * 2]);
        ctx.strokeStyle = 'rgba(190,210,255,.5)'; ctx.lineWidth = 1; ctx.beginPath(); pts.forEach(([a, b], j) => j ? ctx.lineTo(a, b) : ctx.moveTo(a, b)); ctx.stroke(); pts.forEach(([a, b], j) => mpSpark(a, b, 3.5, '#e8eeff', 0.6 + 0.4 * Math.sin(t * 6 + j * 2)));
        const sy = y - h - 12; mpGlow(x, sy, 16, 'rgba(255,240,150,.5)'); mpSpark(x, sy, 9 + Math.sin(t * 4), '#fff3a0', 1); } }
    else if (k === 'moonfox') { if (under) mpGlow(x, y - h * 0.45, h * 1.05 + 6 * Math.sin(t * 2), 'rgba(150,200,255,.7)'); else { /* 3.12: лунный лисёнок — как в игре */
        for (let j = 0; j < 7; j++) { const p = (t * 0.35 + j / 7) % 1, a = j * 0.9 + t * 0.6; mpSpark(x + Math.cos(a) * (26 + p * 22), y - h * 0.2 - p * h * 1.1, 3 + 2 * (1 - p), j % 3 ? '#e8f4ff' : '#bcd8ff', 1 - p); }
        for (let j = 0; j < 3; j++) { const p = (t * 0.5 + j / 3) % 1; ctx.fillStyle = 'rgba(220,238,255,' + (0.8 * (1 - p)) + ')'; ctx.fillRect(Math.round(x - 18 + j * 18), Math.round(y - 2 + p * 6), 3, 3); }
        const mx = x + 2 * dir, my = y - h - 16 + Math.sin(t * 2) * 3; PET9.moon = moonC9(); ctx.save(); ctx.translate(mx, my); ctx.scale(dir < 0 ? -1 : 1, 1); ctx.drawImage(PET9.moon, -11, -11, 22, 22); ctx.restore(); } }
    else if (k === 'dragon') { if (under) mpGlow(x, y - h * 0.45, h * 0.85 + 4 * Math.sin(t * 4), 'rgba(255,130,30,.42)'); else {
        mpFlame(x - dir * h * 0.49, y - h * 0.18, 3, t);
        for (let j = 0; j < 6; j++) { const p = (t * 0.55 + j / 6) % 1, X = x - 22 + j * 7 + Math.sin(t * 2 + j * 1.7) * 5, Y = y - h * 0.5 - p * 70; ctx.globalAlpha = 1 - p; ctx.fillStyle = p < 0.4 ? '#ffe27a' : p < 0.7 ? '#ff9a2a' : '#c8401a'; const s9 = p < 0.5 ? 4 : 3; ctx.fillRect(Math.round(X / 2) * 2, Math.round(Y / 2) * 2, s9, s9); ctx.globalAlpha = 1; }
        const ph = t % 2.4; if (ph < 0.7) { const k2 = ph / 0.7; for (let j = 0; j < 4; j++) { const d = k2 * 46 - j * 9; if (d < 0) continue; ctx.globalAlpha = 1 - k2 * 0.45; mpFlame(x + dir * (h * 0.46 + d), y - h * 0.49 + Math.sin(j * 2 + t * 10) * 2, 2 + (j < 2 ? 1 : 0), t + j); ctx.globalAlpha = 1; } }
        mpFlame(x, y - h - 8, 3, t); } }
    ctx.restore(); return true; }
  /* холст питомца — внутри героя (едет вместе с ним); координаты в единицах игры, 0,0 — ноги героя */
  const PW9 = 420, PT9 = 300, PB9 = 40;
  function starShape(ctx, x, y, r, rot) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); }
  function starAura(ctx, n, x, y, hh, t, front) { if (n < 3) return; const gold = n >= 5, k = gold ? 5 : 4, gap = gold ? 0.62 : 0.85, dur = 1.9, P = k * gap; /* 10.12: перерождение — звездопад по одной звезде: 3★ серебро, 5★ золото */
    ctx.save(); for (let i = 0; i < k; i++) { const u = t - i * gap, cyc = Math.floor(u / P), ph = (u - cyc * P) / dur; if (ph > 1.25) continue; const fr = v => v - Math.floor(v), rx = fr(cyc * 0.618 * k + i * 0.382 + 0.17), ry = fr(cyc * 0.754 + i * 0.29); if ((fr(rx * 7.3) < 0.5) !== front) continue;
      const sx = x + (rx - 0.62) * hh * 0.95, sy = y - hh * (1.12 + ry * 0.12), ey = y - hh * (0.02 + ry * 0.22), dy = ey - sy, dx = dy * 0.36, e = Math.min(1, ph), q = e * e * 0.35 + e * 0.65, px = sx + dx * q, py = sy + dy * q, sp = 0.65 + e * 0.7;
      const r = hh * (gold ? 0.03 : 0.027) * (0.85 + ry * 0.3), a = ph < 0.12 ? ph / 0.12 : ph < 0.9 ? 1 : ph < 1 ? (1 - ph) / 0.1 : 0;
      if (a > 0) { const tl = hh * 0.17 * sp, tx = px - tl * 0.34, ty = py - tl; ctx.globalAlpha = a * 0.5; const g = ctx.createLinearGradient(px, py, tx, ty); g.addColorStop(0, gold ? 'rgba(255,214,90,.95)' : 'rgba(230,238,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.strokeStyle = g; ctx.lineWidth = r * 0.75; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.globalAlpha = a * (front ? 1 : 0.85); starShape(ctx, px, py, r, t * 1.6 + i); ctx.fillStyle = gold ? '#ffd54a' : '#e6edf8'; ctx.strokeStyle = gold ? '#5a3a00' : '#283040'; ctx.lineWidth = Math.max(1.2, r * 0.22); ctx.fill(); ctx.stroke(); }
      if (ph >= 0.9 && ph < 1.25) { const q2 = (ph - 0.9) / 0.35, L = r * (0.8 + q2 * 1.6), lx = sx + dx, ly = ey; ctx.globalAlpha = (1 - q2) * (gold ? 0.95 : 0.7); ctx.strokeStyle = gold ? '#ffe9a0' : '#ffffff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(lx - L, ly); ctx.lineTo(lx + L, ly); ctx.moveTo(lx, ly - L); ctx.lineTo(lx, ly + L); ctx.stroke(); } }
    ctx.restore(); }
  function starSet(el, n, H6, hs, loc) { n = loc === 'lake' ? 0 : Math.min(5, +n || 0); const H = +H6 || 192, k = 192 * hs / (loc === 'dungeon' || loc === 'forest' ? 192 : H);
    ['b', 'f'].forEach(side => { let c = el.querySelector(':scope > canvas.star9' + side); if (n < 3) { if (c) { PET9.list.delete(c); c.remove(); } return; }
      const Wg = Math.round(H * 1.3), Hg = Math.round(H * 1.35) + 8;
      if (!c) { c = document.createElement('canvas'); c.className = 'star9' + side; c.width = Wg; c.height = Hg; if (side === 'b') el.insertBefore(c, el.firstChild); else el.appendChild(c); c._seed = Math.random() * 7; }
      c._star = 1; c._n = n; c._front = side === 'f'; c._H = H; if (c.width !== Wg) { c.width = Wg; c.height = Hg; }
      c.style.cssText = `position:absolute;left:0;bottom:${(-4 * k).toFixed(1)}px;width:${(Wg * k).toFixed(1)}px;height:${(Hg * k).toFixed(1)}px;transform:translateX(-50%);pointer-events:none;z-index:${side === 'f' ? 3 : 0}`;
      PET9.list.add(c); }); petLoop9(); } /* 10.12: звёзды перерождения — как в OBS: задняя половина за героем, передняя перед ним */
  function starDraw9(c, t) { const ctx = c.getContext('2d'); ctx.clearRect(0, 0, c.width, c.height); starAura(ctx, c._n, c.width / 2, c.height - 4, c._H, t + c._seed, c._front); }
  function petSet(el, id, flip, H6, hs, loc) {
    let c = el.querySelector(':scope > canvas.pet9'); id = loc === 'boss' ? '' : String(id || '');
    if (!id) { if (c) { PET9.list.delete(c); c.remove(); } return; }
    if (!c) { c = document.createElement('canvas'); c.className = 'pet9'; c.width = PW9; c.height = PT9 + PB9; el.appendChild(c); c._seed = Math.random() * 7; }
    const k = 192 * hs / (loc === 'dungeon' || loc === 'forest' ? 192 : (+H6 || 192)); c._id = id; c._flip = !!flip; /* 6.12z15: в подземелье/лесу питомец был в 1,6 раза больше */
    c.style.cssText = `position:absolute;left:0;bottom:${(-PB9 * k).toFixed(1)}px;width:${(PW9 * k).toFixed(1)}px;height:${((PT9 + PB9) * k).toFixed(1)}px;transform:translateX(-50%);pointer-events:none;z-index:2`;
    PET9.list.add(c); petLoop9(); }
  let petRaf9 = 0, petLast9 = 0;
  function petLoop9() { if (petRaf9) return; const step = ts => { petRaf9 = 0; if (!PET9.list.size) return; if (!document.hidden && ts - petLast9 >= (window.__LITE9 ? 50 : 33)) { petLast9 = ts; const t = ts / 1000;
      PET9.list.forEach(c => { if (!c.isConnected) { PET9.list.delete(c); return; } try { if (c._aura) auraDraw9(c, t); else if (c._star) starDraw9(c, t); else petDraw9(c, t + c._seed); } catch (e) { PET9.list.delete(c); } }); }
    petRaf9 = requestAnimationFrame(step); }; petRaf9 = requestAnimationFrame(step); }
  /* облачко под единорожкой: задний слой (fr=0) и передние клубы поверх копыт (fr=1) */
  function uniCloud9(ctx, x, y, t, fr) { const P = fr ? [[-26, 6, 15], [0, 9, 17], [26, 6, 15]] : [[-40, 0, 16], [-18, -6, 20], [8, -8, 22], [32, -3, 18], [46, 3, 13]];
    ctx.save(); P.forEach(([dx, dy, r], k) => { const cx = x + dx + Math.sin(t * 0.9 + k) * 1.5, cy = y + dy + Math.cos(t * 1.1 + k * 1.7) * 1.2, g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.4, r * 0.15, cx, cy, r);
      g.addColorStop(0, 'rgba(255,255,255,.98)'); g.addColorStop(0.55, 'rgba(236,224,255,.96)'); g.addColorStop(0.85, 'rgba(196,176,240,.9)'); g.addColorStop(1, 'rgba(170,150,230,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); });
    if (!fr) { ctx.fillStyle = 'rgba(205,188,245,.92)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 8, 50, 10, 0, 0, 7); ctx.fill(); }
    ctx.restore(); }
  const UNI_POSES9 = ['idle', 'rear', 'jump', 'bow', 'sleep'], UNI_H9 = { idle: 110, rear: 132, jump: 118, bow: 112, sleep: 74 };
  function uniPose9(fx, quiet) { const n = Date.now(); if (fx && fx.p && n - (fx.t || 0) < 5000) return fx.p; return quiet ? 'sleep' : 'idle'; }
  function uniDraw9(ctx, x, cy, t, flip, fx, imOf, quiet) { const nowS = Date.now(), dir = flip ? -1 : 1, pose = uniPose9(fx, quiet), im = imOf(pose), H = UNI_H9[pose] || 110; ctx.save();
    const age = fx && fx.p === pose && pose !== 'idle' && pose !== 'sleep' ? (nowS - (fx.t || 0)) / 5000 : -1, pop = age >= 0 && age < 0.12 ? age / 0.12 : 1;
    const y = cy - (pose === 'jump' && age >= 0 ? Math.abs(Math.sin(age * Math.PI * 4)) * 22 : 0) , br = Math.sin(t * (pose === 'sleep' ? 1.1 : 2.1));
    uniCloud9(ctx, x, y + 12, t, 0);
    const g2 = ctx.createRadialGradient(x, y - 30, 4, x, y - 30, 60); g2.addColorStop(0, 'rgba(255,200,245,.22)'); g2.addColorStop(1, 'rgba(255,200,245,0)'); ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(x, y - 30, 60, 0, 7); ctx.fill();
    if (pose !== 'sleep') for (let j = 0; j < 9; j++) { const p = (t * 0.35 + j / 9) % 1, ang = j * 2.4 + t * 0.6, px = x - dir * (18 + p * 46) + Math.sin(ang) * 10, py = y - 30 - p * 34 + Math.cos(ang * 1.3) * 8, r = 2.2 + (j % 3) * 1.3, a = p < 0.15 ? p / 0.15 : (1 - p) / 0.85;
      ctx.globalAlpha = Math.max(0, a) * 0.95; ctx.fillStyle = `hsl(${(j * 40 + t * 90) % 360},95%,82%)`; ctx.beginPath(); ctx.moveTo(px, py - r * 1.8); ctx.quadraticCurveTo(px, py, px + r * 1.8, py); ctx.quadraticCurveTo(px, py, px, py + r * 1.8); ctx.quadraticCurveTo(px, py, px - r * 1.8, py); ctx.quadraticCurveTo(px, py, px, py - r * 1.8); ctx.fill(); }
    ctx.globalAlpha = 1;
    if (im && (im._ok || im.complete && im.naturalWidth)) { const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, w = H * iw / ih; ctx.save(); ctx.translate(x, y + 12); ctx.scale(dir * (1 - br * 0.01) * (0.85 + 0.15 * pop), (1 + br * (pose === 'sleep' ? 0.03 : 0.022)) * (0.85 + 0.15 * pop)); ctx.drawImage(im, -w / 2, -H, w, H); ctx.restore(); }
    uniCloud9(ctx, x, y + 12, t, 1);
    if (pose === 'sleep') { for (let j = 0; j < 3; j++) { const q = (t * 0.25 + j / 3) % 1; ctx.globalAlpha = q < 0.2 ? q / 0.2 : 1 - (q - 0.2) / 0.8; ctx.fillStyle = '#e8e0ff'; ctx.font = `700 ${14 + j * 4}px sans-serif`; ctx.fillText('z', x + dir * (30 + q * 18), y - 40 - q * 40 - j * 6); } ctx.globalAlpha = 1; }
    const hh9 = fx && fx.h && nowS - fx.h < 1800 ? fx.h : (age >= 0 && age < 0.4 ? fx.t : 0); if (hh9) { const q = (nowS - hh9) / 1800; if (q < 1) for (let j = 0; j < 5; j++) { const hx = x + (j - 2) * 13 + Math.sin(q * 6 + j) * 5, hy = y - H - 10 - q * 50 - (j % 2) * 10, s = 7 + (j % 2) * 2; ctx.globalAlpha = q < 0.2 ? q / 0.2 : 1 - (q - 0.2) / 0.8; ctx.fillStyle = j % 2 ? '#ff8ac8' : '#ff5a8a'; ctx.beginPath(); ctx.moveTo(hx, hy + s * 0.9); ctx.bezierCurveTo(hx - s * 1.4, hy - s * 0.2, hx - s * 0.6, hy - s * 1.2, hx, hy - s * 0.4); ctx.bezierCurveTo(hx + s * 0.6, hy - s * 1.2, hx + s * 1.4, hy - s * 0.2, hx, hy + s * 0.9); ctx.fill(); } ctx.globalAlpha = 1; }
    ctx.restore(); }
  /* 8.12: легендарные сеты на сайте — тем же рисованием, что в OBS (v3): кольцо на полу, клинки Зари, пузыри Стража, нимб и перья Рассвета, полумесяц Луны; 4 части — ещё свечение контура.
     Надета своя декоративная аура — эффектов сета нет (только знак у ника). */
  const LGC9 = { guard: '#3fd6c8', dawn: '#ffb53a', song: '#ff9fd0', moon: '#8fb4ff' }, LGE9 = new Set();
  function lgHazeSet(el, m, calm) {
    const on = !!(m && !calm), img = el.querySelector(':scope > img:not(.deco)');
    if (!on) { el._lg = null; if (img) img.style.removeProperty('--lgglow'); el.classList.remove('lgfull'); fxCv9(el); return; }
    el._lg = { id: m[1], f: m[2] === '4', seed: (String(el.dataset.n || '').length * 7.3) % 9 }; fxCv9(el);
    el.classList.toggle('lgfull', m[2] === '4'); if (img) img.style.setProperty('--lgglow', LGC9[m[1]] || '#fff'); lgLoop9(); }
  function fxCv9(el) { const need = !!(el._lg || el._hw), img = el.querySelector(':scope > img:not(.deco)'); let b = el.querySelector(':scope > canvas.lgb'), f = el.querySelector(':scope > canvas.lgf');
    if (!need) { if (b) b.remove(); if (f) f.remove(); LGE9.delete(el); return; }
    if (!b) { b = document.createElement('canvas'); b.className = 'lgb'; if (img) img.before(b); else el.prepend(b); }
    if (!f) { f = document.createElement('canvas'); f.className = 'lgf'; el.appendChild(f); } LGE9.add(el); lgLoop9(); }
  function hwSet9(el, on) { if (!!el._hw === !!on) return; el._hw = !!on; fxCv9(el); }
  function hwRing9(ctx, x, y, hh, t) { /* как в OBS: тонкое золотое кольцо и две искорки по кругу */ const k = hh / 240, RX = 52 * k, RY = 14 * k, cy = y + 3 * k, br = 0.75 + 0.25 * Math.sin(t * 2.2);
    ctx.save(); ctx.lineWidth = 2.5 * Math.max(0.6, k); ctx.strokeStyle = 'rgba(240,180,40,' + (0.85 * br).toFixed(3) + ')'; ctx.shadowColor = '#ffb820'; ctx.shadowBlur = 12; ctx.beginPath(); ctx.ellipse(x, cy, RX, RY, 0, 0, 7); ctx.stroke(); ctx.shadowBlur = 0;
    ctx.lineWidth = Math.max(0.6, k); ctx.strokeStyle = 'rgba(255,226,140,' + (0.5 * br).toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(x, cy, RX - 6 * k, RY - 2 * k, 0, 0, 7); ctx.stroke();
    for (let j = 0; j < 2; j++) { const a = t * 0.9 + j * Math.PI, sx = x + Math.cos(a) * RX, sy = cy + Math.sin(a) * RY, r = 5.5 * Math.max(0.6, k) * (0.6 + 0.4 * Math.sin(t * 7 + j * 2)); ctx.globalAlpha = 0.95; ctx.fillStyle = '#fff4c8'; ctx.shadowColor = '#ffd24a'; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.moveTo(sx, sy - r); ctx.lineTo(sx + r * 0.3, sy - r * 0.3); ctx.lineTo(sx + r, sy); ctx.lineTo(sx + r * 0.3, sy + r * 0.3); ctx.lineTo(sx, sy + r); ctx.lineTo(sx - r * 0.3, sy + r * 0.3); ctx.lineTo(sx - r, sy); ctx.lineTo(sx - r * 0.3, sy - r * 0.3); ctx.closePath(); ctx.fill(); } ctx.restore(); }
  const LGCR9 = {}; function lgCres9(R, glow) { const k = Math.round(R) + (glow ? 'g' : ''); let c = LGCR9[k]; if (c) return c; const P = Math.ceil(R * 0.6) + 14, S = Math.ceil(R * 2 + P * 2); const c0 = document.createElement('canvas'); c0.width = c0.height = S; const g0 = c0.getContext('2d'), m = S / 2;
    g0.fillStyle = '#e4ecff'; g0.beginPath(); g0.arc(m, m, R, 0, 7); g0.fill(); g0.globalCompositeOperation = 'destination-out'; g0.beginPath(); g0.arc(m + R * 0.45, m - R * 0.2, R * 0.85, 0, 7); g0.fill();
    c = LGCR9[k] = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.shadowColor = '#8fb4ff'; g.shadowBlur = glow ? 18 : 8; g.drawImage(c0, 0, 0); return c; }
  function lgRing9(ctx, id, x, y, hh, t, f) { const C = LGC9[id], rx = Math.max(30, hh * 0.36), ry = rx * 0.3; ctx.save(); ctx.translate(x, y); ctx.shadowColor = C; ctx.shadowBlur = 7; ctx.lineCap = 'round';
    const ring = (sc, a, w) => { ctx.globalAlpha = a; ctx.strokeStyle = C; ctx.lineWidth = w; ctx.beginPath(); ctx.ellipse(0, 0, rx * sc, ry * sc, 0, 0, 7); ctx.stroke(); };
    if (id === 'guard') { for (let k = 0; k < (f ? 3 : 2); k++) { const p = (t * 0.32 + k / (f ? 3 : 2)) % 1; ring(0.45 + p * 0.75, (1 - p) * (f ? 0.8 : 0.55), 1.8); } }
    else { ring(1, f ? 0.75 : 0.45, f ? 2 : 1.5); if (f) { ring(0.84, 0.28, 1);
      const n = id === 'dawn' ? 16 : id === 'moon' ? 8 : 10, rot = t * (id === 'dawn' ? 0.25 : 0.12) * (id === 'moon' ? -1 : 1);
      for (let i = 0; i < n; i++) { const a = rot + i * Math.PI * 2 / n, cx = Math.cos(a) * rx * 0.92, cy = Math.sin(a) * ry * 0.92; ctx.globalAlpha = 0.55 + 0.35 * Math.sin(a); ctx.fillStyle = C; ctx.strokeStyle = C; ctx.lineWidth = 1.4;
        if (id === 'dawn') { const ox = Math.cos(a), oy = Math.sin(a) * 0.3, l = i % 2 ? 5 : 9; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + ox * l, cy + oy * l); ctx.stroke(); }
        else if (id === 'song') { ctx.save(); ctx.translate(cx, cy); ctx.rotate(a + Math.PI / 2); ctx.beginPath(); ctx.ellipse(0, 0, 2.2, 4.6, 0, 0, 7); ctx.fill(); ctx.restore(); }
        else { const ph = i / n, s = 3.4; ctx.beginPath(); ctx.arc(cx, cy, s, 0, 7); ctx.globalAlpha *= 0.35; ctx.fill(); ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(cx, cy, s, -Math.PI / 2, Math.PI / 2, false); ctx.ellipse(cx, cy, s * Math.abs(Math.cos(ph * Math.PI * 2)), s, 0, Math.PI / 2, -Math.PI / 2, Math.cos(ph * Math.PI * 2) > 0); ctx.fill(); } } } }
    ctx.restore(); }
  function lgBlade9(ctx, x, y, ang, L, alpha, glow) { ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.globalAlpha = alpha; ctx.shadowColor = '#ffb53a'; ctx.shadowBlur = glow;
    const g = ctx.createLinearGradient(-L * 0.5, 0, L * 0.5, 0); g.addColorStop(0, '#fff6d8'); g.addColorStop(0.6, '#ffd36a'); g.addColorStop(1, '#ff9d1a');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(L * 0.5, 0); ctx.lineTo(-L * 0.15, -L * 0.09); ctx.lineTo(-L * 0.15, L * 0.09); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c9861c'; ctx.fillRect(-L * 0.2, -L * 0.16, L * 0.06, L * 0.32); ctx.fillStyle = '#7a4a12'; ctx.fillRect(-L * 0.42, -L * 0.035, L * 0.22, L * 0.07); ctx.restore(); }
  function lgDawn9(ctx, x, y, hh, t, front) { const n = 3, rx = hh * 0.5, ry = hh * 0.12, cy = y - hh * 0.45, L = hh * 0.3;
    for (let i = 0; i < n; i++) { for (let k = 5; k >= 0; k--) { const a = (t - k * 0.045) * 1.6 + i * Math.PI * 2 / n, oc = Math.cos(a), os = Math.sin(a); if ((os > 0) !== front) continue; const px = x + oc * rx, py = cy + os * ry, sc = 0.82 + 0.18 * os;
        lgBlade9(ctx, px, py, Math.atan2(oc * ry, -os * rx), L * sc, k === 0 ? 1 : 0.3 * (1 - k / 6), k === 0 ? 16 : 4); } } }
  function lgBub9(ctx, px, py, r, a) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(90,220,210,.22)'; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(60,230,215,1)'; ctx.lineWidth = 2.4 * Math.min(1, r / 6 + 0.4); ctx.shadowColor = '#3fd6c8'; ctx.shadowBlur = 6; ctx.stroke(); ctx.fillStyle = 'rgba(200,255,250,.85)'; ctx.shadowBlur = 0; ctx.beginPath(); ctx.arc(px - r * 0.35, py - r * 0.35, Math.max(0.8, r * 0.28), 0, 7); ctx.fill(); ctx.restore(); }
  function lgDeep9(ctx, x, y, hh, t, front) { const N = 16, k = hh / 240; for (let i = 0; i < N; i++) { const sp = 0.16 + (i % 4) * 0.03, p = (t * sp + i * 0.618) % 1, side = Math.sin(i * 2.4 + 0.5), z = Math.cos(i * 2.4 + 0.5); if ((z > 0) !== front) continue;
      const px = x + side * hh * 0.34 + Math.sin(t * 1.7 + i) * 6 * k, py = y - 6 * k - p * hh * 1.05, a = (p < 0.12 ? p / 0.12 : 1 - (p - 0.12) / 0.88) * 0.9;
      if (i % 3 === 2) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#7ffff0'; ctx.shadowColor = '#3fd6c8'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(px, py, 2.2 * Math.max(0.6, k), 0, 7); ctx.fill(); ctx.restore(); }
      else lgBub9(ctx, px, py, (6 + (i % 3) * 3 + p * 4) * Math.max(0.55, k), Math.min(1, a * 1.2)); } }
  function lgBack9(ctx, L, x, y, hh, t, flip) { lgRing9(ctx, L.id, x, y, hh, t, L.f);
    if (L.f && L.id === 'guard') lgDeep9(ctx, x, y, hh, t, false);
    if (L.f && L.id === 'dawn') lgDawn9(ctx, x, y, hh, t, false);
    if (L.f && L.id === 'moon') { const cx = x - (flip ? -1 : 1) * hh * 0.18, cy = y - hh * 0.78 + Math.sin(t * 1.3) * 4, cr = lgCres9(hh * 0.2, 1); ctx.save(); ctx.globalAlpha = 0.9; ctx.drawImage(cr, cx - cr.width / 2, cy - cr.height / 2); ctx.restore(); } }
  function lgFront9(ctx, L, x, y, hh, t) { const id = L.id, f = L.f, C = LGC9[id], r = Math.max(24, hh * 0.32), top = y - hh, k = hh / 240; ctx.save();
    if (f && id === 'guard') lgDeep9(ctx, x, y, hh, t, true);
    if (f && id === 'dawn') lgDawn9(ctx, x, y, hh, t, true);
    if (f && id === 'song') { const hy = top + hh * 0.02 + Math.sin(t * 1.6) * 3; ctx.shadowColor = C; ctx.shadowBlur = 16; ctx.strokeStyle = 'rgba(255,240,250,.95)'; ctx.lineWidth = 4 * Math.max(0.6, k); ctx.beginPath(); ctx.ellipse(x, hy, hh * 0.13, hh * 0.035, 0, 0, 7); ctx.stroke(); ctx.strokeStyle = C + 'e6'; ctx.lineWidth = 2 * Math.max(0.6, k); ctx.stroke(); ctx.shadowBlur = 0; }
    const N = f ? 10 : 6, sp = { guard: 0.22, dawn: 0.5, song: 0.18, moon: 0.2 }[id] || 0.3;
    for (let i = 0; i < N; i++) { const p = (t * sp + i / N) % 1, ph = i * 2.39, a = (p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85) * (f ? 1 : 0.75);
      let px = x + Math.sin(ph) * r * 1.1, py = y - p * hh * (f ? 0.95 : 0.7); ctx.globalAlpha = a;
      if (id === 'guard') { if (f) continue; lgBub9(ctx, px, py, (3 + (i % 3)) * Math.max(0.6, k), a); }
      else if (id === 'dawn') { const s = (f ? 6 : 4.5) * Math.max(0.6, k) * (0.7 + 0.3 * Math.sin(t * 12 + i)); px += Math.sin(t * 3 + i) * 4; ctx.fillStyle = i % 3 ? '#ffd87a' : '#fff3c4'; ctx.shadowColor = C; ctx.shadowBlur = 10; ctx.beginPath(); ctx.moveTo(px, py - s); ctx.quadraticCurveTo(px, py, px + s, py); ctx.quadraticCurveTo(px, py, px, py + s); ctx.quadraticCurveTo(px, py, px - s, py); ctx.quadraticCurveTo(px, py, px, py - s); ctx.fill(); }
      else if (id === 'song') { py = y - hh * 1.05 + p * hh * 1.0; px = x + Math.sin(ph) * r * 1.2 + Math.sin(t * 2 + i) * 10 * k; ctx.save(); ctx.translate(px, py); ctx.rotate(Math.sin(t * 2.2 + i) * 0.7); ctx.scale(Math.max(0.6, k), Math.max(0.6, k)); ctx.fillStyle = i % 2 ? '#ffe3f1' : '#ffb8dc'; ctx.shadowColor = C; ctx.shadowBlur = 6; ctx.beginPath(); ctx.ellipse(0, 0, 3.2, 9, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(170,90,130,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, 11); ctx.stroke(); ctx.restore(); }
      else if (id === 'moon') { if (i % 2) continue; /* 8.12: без размытых пятен тумана */ else { const cr = lgCres9(Math.max(4, (f ? 7 : 6) * k), 0); ctx.drawImage(cr, px - cr.width / 2, py - cr.height / 2); } } }
    ctx.restore(); }
  let LGRAF9 = 0, LGLAST9 = 0; function lgLoop9() { if (LGRAF9) return; const step = () => { LGRAF9 = 0; if (!LGE9.size) return; const now9 = performance.now(); if (now9 - LGLAST9 < (window.__LITE9 ? 50 : 33)) { LGRAF9 = requestAnimationFrame(step); return; } LGLAST9 = now9; /* 14.12: не чаще 30 к/с (телефон — 20) */ const t0 = now9 / 1000, dpr = Math.min(window.__LITE9 ? 1.5 : 2, window.devicePixelRatio || 1);
      LGE9.forEach(el => { if (!el.isConnected || !(el._lg || el._hw)) { LGE9.delete(el); return; } const img = el.querySelector(':scope > img:not(.deco)'), hh = img && img.offsetHeight || 150, W = Math.round(hh * 1.5), H = Math.round(hh * 1.35), pad = Math.round(hh * 0.12);
        const t = t0 + (el._lg ? el._lg.seed : 0), flip = el.classList.contains('flip');
        [['lgb', lgBack9], ['lgf', lgFront9]].forEach(([cl, fn]) => { const c = el.querySelector(':scope > canvas.' + cl); if (!c) return; if (c.width !== W * dpr || c.height !== H * dpr) { c.width = W * dpr; c.height = H * dpr; c.style.width = W + 'px'; c.style.height = H + 'px'; c.style.marginBottom = -pad + 'px'; }
          const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); if (cl === 'lgb' && el._hw) hwRing9(g, W / 2, H - pad, hh, t); if (el._lg) fn(g, el._lg, W / 2, H - pad, hh, t, flip); }); });
      if (LGE9.size && !document.hidden) LGRAF9 = requestAnimationFrame(step); else if (LGE9.size) LGRAF9 = setTimeout(step, 500); };
    LGRAF9 = requestAnimationFrame(step); }
  let MOON9 = null; function moonC9() { if (MOON9) return MOON9; const c0 = document.createElement('canvas'); c0.width = c0.height = 44; const g0 = c0.getContext('2d'); g0.fillStyle = '#f2f8ff'; g0.beginPath(); g0.arc(22, 22, 15, 0, 7); g0.fill(); g0.globalCompositeOperation = 'destination-out'; g0.beginPath(); g0.arc(31, 16, 13, 0, 7); g0.fill();
    const c = document.createElement('canvas'); c.width = c.height = 44; const g = c.getContext('2d'); g.shadowColor = '#bcd8ff'; g.shadowBlur = 5; g.drawImage(c0, 0, 0); return (MOON9 = c); }
  function moleDig(t) { const u = ((t % 9) + 9) % 9; if (u < 5.4 || u >= 8.4) return { d: 0, m: 0, b: -1, s: 0 }; if (u < 6) { const k = (u - 5.4) / 0.6; return { d: k * k * 1.1, m: Math.min(1, k * 1.6), b: k, s: Math.max(0, (k - 0.7) / 0.3) * 0.6 }; } if (u < 7.8) { const k = u - 6; return { d: 1.1, m: 1, b: -1, s: 0.6 + 0.4 * Math.abs(Math.sin(k * Math.PI / 0.9)) }; } const k = (u - 7.8) / 0.6; return { d: 1.1 * (1 - k) * (1 - k), m: Math.max(0, 1 - k * 1.3), b: k, s: Math.max(0, 0.6 - k * 2) }; } /* 10.12: кротовина — крот под землёй, из холмика торчит ботва */
  function moleHill(ctx, x, gy, pw, ph, D, front, t) { const mw = pw * 0.42 * D.m, mh = ph * 0.3 * D.m; if (mw > 1) { ctx.save(); ctx.globalAlpha = 1;
      if (!front) { ctx.fillStyle = '#4e3420'; ctx.beginPath(); ctx.ellipse(x, gy, mw, mh * 0.35, 0, Math.PI, Math.PI * 2); ctx.fill(); }
      else { if (D.s > 0) { const sh = ph * 0.42 * D.s, by = gy - mh * 0.45; ctx.save(); ctx.translate(x, by); ctx.rotate(Math.sin((t || 0) * 5) * 0.12); ctx.strokeStyle = '#1e120a'; ctx.lineWidth = 2.2;
          ctx.fillStyle = '#e8741c'; ctx.beginPath(); ctx.ellipse(0, 2, 7, 6, 0, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.stroke();
          [[-0.42, 0.85], [0, 1], [0.42, 0.85]].forEach(([a, l]) => { ctx.save(); ctx.rotate(a); ctx.fillStyle = '#4fa32e'; ctx.beginPath(); ctx.moveTo(0, -2); ctx.quadraticCurveTo(-7, -sh * l * 0.55, 0, -sh * l); ctx.quadraticCurveTo(7, -sh * l * 0.55, 0, -2); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#2f6e1a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(0, -sh * l * 0.85); ctx.stroke(); ctx.restore(); }); ctx.restore(); }
        ctx.fillStyle = '#6b4a2b'; ctx.strokeStyle = '#1e120a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - mw, gy); ctx.quadraticCurveTo(x - mw * 0.75, gy - mh * 0.9, x - mw * 0.3, gy - mh * 0.55); ctx.quadraticCurveTo(x, gy - mh * 0.75, x + mw * 0.3, gy - mh * 0.55); ctx.quadraticCurveTo(x + mw * 0.75, gy - mh * 0.9, x + mw, gy); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#8a6238'; [[-0.55, 0.45, 3.2], [0.15, 0.32, 2.6], [0.5, 0.5, 2.2], [-0.2, 0.2, 2]].forEach(([a, b, r]) => { ctx.beginPath(); ctx.arc(x + a * mw, gy - b * mh, r * Math.min(1, D.m * 1.5), 0, 7); ctx.fill(); }); }
      ctx.restore(); }
    if (front && D.b >= 0 && D.b <= 1) { ctx.save(); for (let j = 0; j < 7; j++) { const a = (j / 6 - 0.5) * 2.4, v = 0.7 + (j % 3) * 0.2, p = D.b, bx = x + Math.sin(a) * (10 + p * 34 * v), by = gy - ph * 0.18 - Math.sin(p * Math.PI) * 26 * v + p * 8; ctx.globalAlpha = 1 - p; ctx.fillStyle = j % 2 ? '#6b4a2b' : '#8a6238'; ctx.strokeStyle = '#1e120a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(bx, by, 2.6 + (j % 2), 0, 7); ctx.fill(); ctx.stroke(); } ctx.restore(); } }
  const CPET9 = { hedgehog: { h: 88 }, toad: { h: 80 }, mole: { h: 84 }, griffin: { h: 82 }, firefly: { h: 60, fly: 1 }, pgolem: { h: 84 } }; /* 10.12: питомцы за коллекции — размеры как в OBS */
  function petDraw9(c, tm) { const ctx = c.getContext('2d'); ctx.clearRect(0, 0, c.width, c.height); ctx.save(); ctx.translate(PW9 / 2, PT9);
    if (c._id === 'unicorn_star') { /* 7.12: Звёздная единорожка стримера — как в OBS */ const U9 = PET9.uni || (PET9.uni = {}), imOf = p => U9[p] || (U9[p] = Object.assign(new Image(), { src: 'img/pet2/uni_' + p + '.png?v=1' })); const R9 = (window.__panel && window.__panel.state && window.__panel.state.ref && window.__panel.state.ref.uni) || [0, 0, '', 0]; uniDraw9(ctx, (c._flip ? 1 : -1) * 96, -28 + Math.sin(tm * 1.6) * 5, tm, c._flip, (() => { const n = Date.now(); if (R9[0] && U9._t0 !== R9[0]) { U9._t0 = R9[0]; U9._tl = n; } if (R9[1] && U9._h0 !== R9[1]) { U9._h0 = R9[1]; U9._hl = n; } return { p: R9[2] || '', t: U9._tl || 0, h: U9._hl || 0 }; })(), imOf, !!R9[3]); ctx.restore(); return; }
    if (c._id === 'goldfish') { /* 6.12g: золотая рыбка в пузыре — как в OBS */ const side = c._flip ? 1 : -1, x = side * 76, cy = -72 + Math.sin(tm * 2.2) * 7, R = 36, t = tm; let im = PET9.gf; if (!im) { im = PET9.gf = new Image(); im.src = 'img/pet2/goldfish.png?v=1'; }
      const gr = ctx.createRadialGradient(x - R * 0.3, cy - R * 0.35, R * 0.1, x, cy, R); gr.addColorStop(0, 'rgba(220,245,255,.30)'); gr.addColorStop(0.75, 'rgba(120,190,255,.18)'); gr.addColorStop(1, 'rgba(140,210,255,.42)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, cy, R, 0, 7); ctx.fill();
      if (im.complete && im.naturalWidth) { const fx = x + Math.sin(t * 1.3) * R * 0.18, fw = R * 1.45, fh = fw * im.naturalHeight / im.naturalWidth; ctx.save(); ctx.beginPath(); ctx.arc(x, cy, R - 2, 0, 7); ctx.clip(); ctx.translate(fx, cy + Math.sin(t * 2.6) * 2); if (Math.cos(t * 1.3) > 0) ctx.scale(-1, 1); ctx.scale(1, 1 + Math.sin(t * 9) * 0.03); ctx.drawImage(im, -fw / 2, -fh / 2, fw, fh); ctx.restore(); }
      for (let j = 0; j < 4; j++) { const p = (t * 0.55 + j / 4) % 1, bx = x + (j - 1.5) * R * 0.32 + Math.sin(t * 3 + j) * 3, by = cy + R * 0.62 - p * R * 1.25; ctx.globalAlpha = p < 0.85 ? 0.9 : (1 - p) / 0.15 * 0.9; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(bx, by, 2 + (j % 2) * 1.5, 0, 7); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, cy, R, 0, 7); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, cy, R * 0.72, Math.PI * 1.12, Math.PI * 1.42); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(x + R * 0.38, cy - R * 0.5, 2.6, 0, 7); ctx.fill();
      ctx.restore(); return; }
    if (CPET9[c._id]) { /* 10.12: питомцы за коллекции — как в OBS: дыхание, свой эффект */ const id = c._id, P = CPET9[id], im = P.im || (P.im = Object.assign(new Image(), { src: 'img/pet2/' + id + '.png?v=2' })); const side = c._flip ? 1 : -1, t = tm, x = side * 84;
      if (im.complete && im.naturalWidth) { const ph = P.h, pw = ph * im.naturalWidth / im.naturalHeight, y = 4 - (P.fly ? 64 + Math.sin(t * 2.4) * 9 : 0), sq = P.fly ? 0 : Math.sin(t * 2.2) * 0.025;
        const MD = id === 'mole' ? moleDig(t) : null, dy = MD ? MD.d * ph : 0; /* 10.12: кротовина */ if (!P.fly && !(MD && MD.m > 0.3)) { ctx.save(); ctx.globalAlpha = .28; ctx.fillStyle = '#1a0e06'; ctx.beginPath(); ctx.ellipse(x, 4, 16, 5, 0, 0, 7); ctx.fill(); ctx.restore(); } if (MD) moleHill(ctx, x, 4, pw, ph, MD, false, t);
        ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; if (MD && MD.d > 0) { ctx.beginPath(); ctx.rect(x - pw * 2, 4 - ph * 3, pw * 4, ph * 3 - ph * 0.3 * MD.m * 0.45); ctx.clip(); } ctx.translate(x, y + dy); if (!c._flip) ctx.scale(-1, 1); ctx.scale(1 - sq, 1 + sq);
        if (id === 'firefly') { const hu = Math.round((t * 40) % 360); if ('filter' in ctx) ctx.filter = `hue-rotate(${hu}deg) saturate(1.15)`; const g = ctx.createRadialGradient(0, -ph * 0.45, 2, 0, -ph * 0.45, ph * 0.9); g.addColorStop(0, `hsla(${hu},90%,75%,.35)`); g.addColorStop(1, 'hsla(0,0%,100%,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -ph * 0.45, ph * 0.9, 0, 7); ctx.fill(); }
        if (id === 'griffin') ctx.rotate(Math.sin(t * 1.7) * 0.03);
        ctx.drawImage(im, -pw / 2, -ph, pw, ph); if ('filter' in ctx) ctx.filter = 'none'; ctx.restore();
        ctx.save();
        if (id === 'hedgehog') for (let j = 0; j < 3; j++) { const p = (t * 0.45 + j / 3) % 1, bx = x - side * 4 + Math.sin(t * 2 + j * 2) * 5, by = y - ph * 0.92 - p * 26; ctx.globalAlpha = (1 - p) * 0.55; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + 5, by - 6, bx, by - 12); ctx.stroke(); }
        if (id === 'toad') for (let j = 0; j < 4; j++) { const p = (t * 0.6 + j / 4) % 1, bx = x - side * pw * 0.28 + Math.sin(t * 3 + j) * 4, by = y - ph * 0.42 - p * 34, r = 2 + (j % 2) * 1.6; ctx.globalAlpha = (1 - p) * 0.85; ctx.strokeStyle = '#d7a8ff'; ctx.fillStyle = 'rgba(190,120,255,.25)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fill(); ctx.stroke(); }
        if (MD) moleHill(ctx, x, 4, pw, ph, MD, true, t);
        if (id === 'griffin') for (let j = 0; j < 2; j++) { const p = (t * 0.25 + j / 2) % 1, bx = x + Math.sin(t * 1.3 + j * 3) * 16 + side * 8, by = y - ph * 0.7 + p * ph * 0.8; ctx.globalAlpha = p < 0.85 ? 0.85 : (1 - p) / 0.15 * 0.85; ctx.save(); ctx.translate(bx, by); ctx.rotate(Math.sin(t * 3 + j) * 0.8); ctx.fillStyle = '#f6e2b0'; ctx.strokeStyle = '#8a6a30'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(0, 0, 2.4, 6, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); }
        if (id === 'pgolem') { const fl = 0.35 + 0.25 * Math.sin(t * 7) + 0.15 * Math.sin(t * 13.3), g = ctx.createRadialGradient(x, y - ph * 0.5, 2, x, y - ph * 0.5, ph * 0.55); g.addColorStop(0, `rgba(255,200,80,${fl.toFixed(2)})`); g.addColorStop(1, 'rgba(255,140,30,0)'); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - ph * 0.5, ph * 0.55, 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
        if (id === 'firefly') for (let j = 0; j < 5; j++) { const p = (t * 0.5 + j / 5) % 1, a = j * 1.26 + t * 0.6, bx = x + Math.cos(a) * ph * 0.75, by = y - ph * 0.5 + Math.sin(a * 1.3) * ph * 0.5 - p * 10; ctx.globalAlpha = Math.sin(p * Math.PI) * 0.9; ctx.fillStyle = `hsl(${Math.round((t * 40 + j * 60) % 360)},90%,78%)`; ctx.beginPath(); ctx.arc(bx, by, 1.8, 0, 7); ctx.fill(); }
        ctx.restore(); }
      ctx.restore(); return; }
    const id = c._id, b = PET9.base[id] || id.replace(/^pet_/, ''), mk = !!PET9.base[id], fly = b === 'fairy' || b === 'dragon', side = c._flip ? 1 : -1, dir = c._flip ? -1 : 1, px = side * 70;
    const py = 4 - (fly ? 70 + Math.sin(tm * 3) * 10 : Math.abs(Math.sin(tm * 4)) * 6), ph0 = PET9.h[b] || (fly ? 54 : 34), ph = mk ? Math.round(ph0 * (b === 'dragon' ? 1.25 : b === 'moonfox' ? 1 : 1.15)) : ph0;
    if (!fly) { ctx.save(); ctx.globalAlpha = .28; ctx.fillStyle = '#1a0e06'; ctx.beginPath(); ctx.ellipse(px, 4, 13, 4, 0, 0, 7); ctx.fill(); ctx.restore(); }
    if (mk) mpFx9(ctx, id, px, py, ph, tm, dir, true);
    const s = petSpr9(id, b, ph); if (s) { ctx.save(); if (b === 'slime' && mk) ctx.globalAlpha = .82; ctx.translate(px, 0); if (!c._flip) ctx.scale(-1, 1); ctx.drawImage(s, -s.width / 2, py - ph); ctx.restore(); }
    if (!(mk && mpFx9(ctx, id, px, py, ph, tm, dir, false))) { ctx.font = 'bold 16px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ff8fb8'; ctx.fillText('♥', px, py - ph - 4); }
    ctx.restore(); }
  function fillActors(c) {
    const box = $('#bsActors'), st = c.state, l = bsLoc;
    if (!box) return;
    const meName = c.user && c.user.login ? String(c.user.login).toLowerCase() : (c.me && String(c.me.n).toLowerCase()) || '';
    let list = locActors(st, l);
    const Lair = (l === 'boss' && st && st.boss) ? lairSpotOf(st) : null;
    const faceRight = l !== 'camp';
    const now = performance.now();
    const dur = Math.max(500, Math.min(1500, actorTween.lastAt ? (now - actorTween.lastAt) : 1000));
    const snapAll = actorTween.loc !== l;
    if (snapAll) {
      box.innerHTML = '';
      actorTween.nodes = Object.create(null);
      actorTween.loc = l;
    }
    actorTween.lastAt = now;
    const seen = new Set();

    for (const t of list) {
      const key = 'h:' + t[0], n = t[0], cls = t[3], lv = t[4], k6 = t[6] || '';
      seen.add(key);
      const mine = String(n).toLowerCase() === meName;
      const g = (k6.split('_')[0] || t[11] || 'none');
      const lake = l === 'lake' && cls && FISHER_OK.test(cls), src = lake ? fisherUrl(t) : sprUrl(t), fb = lake ? sprUrl(t) : sprFb(t); // 1.12: на озере — в тулупе и ушанке, как в OBS
      const flip = l === 'lake' ? +t[9] === 1 : faceRight ? false : +t[1] > 1280; // 1.12: на озере — лицом к лунке, как в игре
      const cn = CLSN[cls] || cls || '';
      const hs = (t._hs || 1) * (l === 'camp' || l === 'town' ? 1.25 : 1) * bigK() * (window.__betaHeroK ? window.__betaHeroK(l) : 1); // v8.6: в лагере/городе герои как в OBS (240 вместо 192) — больше деталей, не мылятся
      const mb = partyMb(st).find(m => String(m[0]).toLowerCase() === String(n).toLowerCase());
      const me = st && st.me;
      let hpN = t.length > 16 ? +t[15] : NaN, hpM = t.length > 16 ? +t[16] : NaN;
      let shN = t.length > 18 ? +t[17] : NaN, shM = t.length > 18 ? +t[18] : NaN;
      if (mb) {
        if (!isFinite(hpN)) hpN = +mb[3]; if (!isFinite(hpM)) hpM = +mb[4];
        if (!isFinite(shN)) shN = +mb[5]; if (!isFinite(shM)) shM = +mb[6];
        if (!cls && mb[1]) t[3] = mb[1];
        if (!k6 && mb[9]) t[6] = mb[9];
        if ((lv == null || lv === '') && mb[10] != null) t[4] = mb[10];
      }
      if (mine && me) {
        if (!isFinite(hpN) && me.hp != null) hpN = +me.hp;
        if (!isFinite(hpM) && me.mhp != null) hpM = +me.mhp;
        if (!isFinite(shN) && (me.sh != null || me.shield != null)) shN = +(me.sh != null ? me.sh : me.shield);
        if (!isFinite(shM) && (me.shm != null || me.shieldMax != null)) shM = +(me.shm != null ? me.shm : me.shieldMax);
      }
      const showHp = hpM > 0 && (l === 'forest' || l === 'dungeon' || l === 'boss' || (isFinite(hpN) && hpN < hpM - 0.5));
      const showSh = (l === 'forest' || l === 'dungeon' || l === 'boss') && shM > 0 && shN > 0;
      const hpPct = showHp ? Math.max(0, Math.min(100, hpN / hpM * 100)) : 0;
      const shPct = showSh ? Math.max(0, Math.min(100, shN / shM * 100)) : 0;
      let it = actorTween.nodes[key];
      const gtitle = GUILD_RU[g] || GUILD_RU[mb && mb[2]] || (mine && me && me.gd) || '';
      const lgT = String(t[25] || ''), lgM = /^(guard|dawn|song|moon)([24])$/.exec(lgT); /* 7.12: легендарный сет — [набор, 2|4] */
      const hw9 = +t[26] === 1; /* 8.12: герой недели — титул и золотое кольцо, как в OBS */
      const nameHtml = (hw9 ? '<b class="hwt">★ Герой недели</b>' : '') + '<i class="gmark" title="' + esc(gtitle ? ('Гильдия: ' + gtitle) : 'без гильдии') + '"></i>'
        + (lgM && lgM[2] === '4' ? '<i class="lgsg" title="Легендарный сет собран" style="background-image:url(img/ic/set_' + lgM[1] + '_t.png?v=1)"></i>' : '')
        + (mine ? '★ ' : '') + '<span class="nick' + (+t[22] ? ' bstn b' + (+t[22]) : '') + '">' + esc(n) + '</span>' + (+t[22] ? '<i class="bstu" title="Бусти">🦄</i>' : '') + (t[23] ? '<i class="relb' + (/\*$/.test(t[23]) ? ' r11' : '') + '" style="background-image:url(img/relic/' + String(t[23]).replace('+', '_10').replace('*', '_10').replace(/[^a-z_0-9]/g, '') + '.png)"></i>' : '') + (t[28] === 1 || (t[28] == null && Array.isArray(t[20]) && t[20][0] === 'topor') ? '<i class="topb" title="Топорик лесоруба — за победу над Зубопилом" style="display:inline-block;width:1.3em;height:1.3em;vertical-align:-0.3em;margin-left:3px;background:url(img/winter/deco_topor.png?v=1) center/contain no-repeat"></i>' : '') /* 24.12: значок-топорик у ника */
        + '<small>' + (+t[27] > 0 ? '<b class="rbst rb' + (+t[27] >= 5 ? 'g' : +t[27] >= 3 ? 's' : 'b') + '"><svg viewBox="0 0 24 24"><path d="M12 2l3 6.9 7.5.7-5.6 5 1.7 7.4L12 18.3 5.4 22l1.7-7.4-5.6-5 7.5-.7z"/></svg>' + Math.min(5, +t[27]) + '</b> ' : '') + esc(cn) + (lv != null && lv !== '' ? ' · ' + esc(lv) : '') + (gtitle && !window.__betaShortName ? ' · ' + esc(gtitle) : '') + '</small>'; // бета: гильдию видно по цвету ника, в подписи не дублируем
      const hpHtml = (showHp ? ('<div class="hhp bar hp' + (hpPct <= 35 ? ' low' : '') + '"><i style="width:' + hpPct + '%"></i></div>') : '')
        + (showSh ? ('<div class="hsh bar sh"><i style="width:' + shPct + '%"></i></div>') : '');
      if (!it) {
        const el = document.createElement('div');
        el.className = 'hero g-' + g + (mine ? ' me' : '') + (flip ? ' flip' : '') + (showHp ? ' has-hp' : '') + (showSh ? ' has-sh' : '');
        el.dataset.n = n;
        el.dataset.cls = cls || ''; el.dataset.sex = t[11] === 'f' ? 'f' : 'm';
        el.style.setProperty('--hs', hs);
        el.innerHTML = '<div class="shadow"></div><div class="ring"></div>'
          + (src ? '<img alt="">' : '')
          + '<div class="name">' + nameHtml + '</div>' + hpHtml;
        const img = el.querySelector('img');
        if (img) {
          img.src = src;
          img.onerror = (fb && fb !== src) ? function () { img.onerror = null; img.dataset.bad = src; img.src = fb; } : function () { img.remove(); };
        }
        box.appendChild(el); decoApply(el, l === 'lake' ? '' : t[20], flip); hwSet9(el, hw9); lgHazeSet(el, lgM, !!(t.length > 19 && t[19]));
        it = actorTween.nodes[key] = { el, kind: 'hero', x: +t[1], y: +t[2], from: null, hp: isFinite(hpN) ? hpN : null, mhp: isFinite(hpM) ? hpM : null, sh: isFinite(shN) ? shN : null };
        applyActorPos(it);
      } else {
        it.el.className = 'hero g-' + g + (mine ? ' me' : '') + (flip ? ' flip' : '') + (showHp ? ' has-hp' : '') + (showSh ? ' has-sh' : '') + (it.el.classList.contains('walk') ? ' walk' : '') + (it.el.classList.contains('lunge') ? ' lunge' : '') + (it.el.classList.contains('hit') ? ' hit' : '');
        it.el.dataset.cls = cls || ''; it.el.dataset.sex = t[11] === 'f' ? 'f' : 'm';
        it.el.style.setProperty('--hs', hs);
        const img = it.el.querySelector('img:not(.deco)');
        if (src && img && (img.dataset.orig || img.getAttribute('src')) !== src && img.dataset.bad !== src) { delete img.dataset.orig; img.src = src; } // v8.1: не возвращаться к картинке, которая не загрузилась (был цикл → герой пропадал)
        decoApply(it.el, l === 'lake' ? '' : t[20], flip); hwSet9(it.el, hw9); lgHazeSet(it.el, lgM, !!(t.length > 19 && t[19]));
        const nm = it.el.querySelector('.name');
        if (nm) nm.innerHTML = nameHtml;
        let bar = it.el.querySelector('.hhp');
        if (showHp) {
          if (!bar) { bar = document.createElement('div'); it.el.appendChild(bar); }
          bar.className = 'hhp bar hp' + (hpPct <= 35 ? ' low' : '');
          bar.innerHTML = '<i style="width:' + hpPct + '%"></i>';
        } else if (bar) bar.remove();
        let shb = it.el.querySelector('.hsh');
        if (showSh) {
          if (!shb) { shb = document.createElement('div'); it.el.appendChild(shb); }
          shb.className = 'hsh bar sh';
          shb.innerHTML = '<i style="width:' + shPct + '%"></i>';
        } else if (shb) shb.remove();
        it.hp = isFinite(hpN) ? hpN : null; it.mhp = isFinite(hpM) ? hpM : null; it.sh = isFinite(shN) ? shN : null;
        moveActor(it, +t[1], +t[2], snapAll, dur);
      }
      auraSet(it.el, t.length > 19 ? t[19] : '', mine, t[10], hs, l); petSet(it.el, t.length > 21 ? t[21] : '', flip, t[10], hs, l); /* 3.12 */ starSet(it.el, t.length > 27 ? t[27] : 0, t[10], hs, l); /* 10.12 */
      { const cu = l === 'boss' && st && st.boss && Array.isArray(st.boss.cu) ? st.boss.cu.find(c => c && String(c[0]).toLowerCase() === String(n).toLowerCase()) : null; let cb = it.el.querySelector('.cursb'); // 3.12: Проклятие над героем, как в OBS
        if (cu) { if (!cb) { cb = document.createElement('div'); cb.className = 'cursb'; it.el.appendChild(cb); } cb.textContent = '☠ Проклятие ' + (+cu[1] || 0) + 'с'; } else if (cb) cb.remove(); }
    }

    if (l === 'forest' || l === 'dungeon') { /* 6.12i: мобы подземелья */
      forestMobs(st, list, meName).forEach(m => {
        const key = m.key || ('m:' + m.id);
        seen.add(key);
        const hp = m.hp, mh = m.h || MOB_H[m.id] || 140, grp = m.group || 1;
        const nm = m.name || MOB_RU[m.id] || m.id;
        let it = actorTween.nodes[key];
        const packHtml = function () {
          const n = Math.max(1, grp);
          const offs = n > 1 ? MOB_PACK.slice(-n) : [[0, 0, 1]];
          return offs.map((o, i) => {
            const img = '<img class="p' + i + '" alt="" style="--ox:' + o[0] + ';--oy:' + o[1] + ';--sc:' + o[2] + '">';
            return img;
          }).join('');
        };
        const bindImg = function (img) {
          if (dsprImg(img, m.id, mh)) return; /* 6.12r */
          const src = mobSrc(m.id), fb = mobSrcFb(m.id);
          img.src = src;
          img.onerror = (fb && fb !== src) ? function () { img.onerror = function () { img.remove(); }; img.src = fb; } : function () { img.remove(); };
          img.onload = function () {
            const natW = img.naturalWidth || 1, natH = img.naturalHeight || 1;
            const mw = Math.round(mh * natW / natH);
            img.parentElement && img.parentElement.style.setProperty('--mw', mw + 'px');
          };
        };
        if (!it) {
          const el = document.createElement('div');
          el.className = 'mob' + (grp > 1 ? ' pack' : '') + (m.flip ? ' flip' : '');
          el.dataset.id = m.id;
          el.style.setProperty('--mh', mh + 'px');
          el.innerHTML = packHtml()
            + '<div class="mname">' + esc(nm) + '</div>'
            + (hp != null ? '<div class="mhp bar hp"><i style="width:' + Math.max(0, Math.min(100, +hp)) + '%"></i><span>' + esc(hp) + '%</span></div>' : '');
          el.querySelectorAll('img').forEach(bindImg); el.querySelectorAll('img.dspr').forEach(im => dsprImg(im, m.id, mh)); setMobAff(el, m.aff);
          box.appendChild(el);
          it = actorTween.nodes[key] = { el, kind: 'mob', id: m.id, owner: m.owner, x: +m.x, y: +m.y, from: null, hp: m.hp };
          if (!snapAll && (l === 'forest' || l === 'dungeon') && !/^dev:/.test(key)) { it.x = +m.x + 520; applyActorPos(it); moveActor(it, +m.x, +m.y, false, 900); } else /* 6.12z8: новый моб подходит справа, как в OBS */
          applyActorPos(it);
        } else {
          it.el.classList.toggle('flip', !!m.flip);
          it.el.classList.toggle('pack', grp > 1);
          it.el.style.setProperty('--mh', mh + 'px');
          const bar = it.el.querySelector('.mhp i'), sp = it.el.querySelector('.mhp span');
          if (bar && hp != null) bar.style.width = Math.max(0, Math.min(100, +hp)) + '%';
          if (sp && hp != null) sp.textContent = hp + '%';
          const lab = it.el.querySelector('.mname'); if (lab) lab.textContent = nm;
          if (it.id !== m.id) { // v9h: моб сменился (волк → крысы) — меняем картинку, а не только подпись
            it.el.dataset.id = m.id; it.el.querySelectorAll('img').forEach(im => im.remove());
            const tmp = document.createElement('div'); tmp.innerHTML = packHtml();
            const first = it.el.firstChild; [...tmp.children].forEach(im => { it.el.insertBefore(im, first); bindImg(im); });
          }
          setMobAff(it.el, m.aff); it.id = m.id; it.owner = m.owner; it.hp = m.hp;
          moveActor(it, +m.x, +m.y, snapAll, dur);
        }
      });
    }

    { /* 6.12r: карта этажа сверху, как в OBS */ const r = l === 'dungeon' && st && st.me && st.me.dg && st.me.dg.r, root = document.getElementById('bs'); let mp = document.getElementById('bsDngMap');
      if (!r || !root) { if (mp) mp.hidden = true; } else {
        if (!mp) { mp = document.createElement('div'); mp.id = 'bsDngMap'; mp.style.cssText = 'position:absolute;left:50%;top:150px;transform:translateX(-50%);z-index:5;background:rgba(18,12,22,.85);border:2px solid #7a5a2e;border-radius:14px;padding:6px 14px 10px;text-align:center;pointer-events:none;font:600 15px Rubik,system-ui,sans-serif;color:#ffd27a'; root.appendChild(mp); }
        const MD = { dark: '🌑 Тьма', rage: '😡 Ярость', nocamp: '🚫 Без костра', traps2: '⚠ Злые ловушки' }, ic = Array.from(String(r[7] || '').replace(/️/g, '')).filter(c => c.trim()), cur = r[10] != null ? Math.min(+r[10], ic.length - 1) : -1; /* 6.12w: текущая комната */
        const h9 = '<div>🗝 Этаж ' + r[0] + (r[6] && MD[r[6]] ? ' · ' + MD[r[6]] : '') + ' · ' + (r[4] > 1 ? 'отряд ' + r[4] : 'соло') + '</div><div style="display:flex;gap:6px;justify-content:center;margin-top:6px">' + ic.map((c, i) => '<span style="display:inline-block;width:34px;height:34px;line-height:34px;border-radius:8px;font-size:20px;' + (i === cur ? 'background:#5a3f18;box-shadow:0 0 0 2px #ffd27a' : 'background:#241a28') + (cur >= 0 && i < cur ? ';opacity:.35' : '') + '">' + c + '</span>').join('') + '</div>' + (r[11] ? '<div style="margin-top:6px;font-size:13px;color:#f3e2b8">🎒 ' + [r[11][0] ? '💰' + r[11][0] : '', r[11][1] ? '✧' + r[11][1] : '', r[11][2] ? '🌑' + r[11][2] : '', r[11][3] ? '✦' + r[11][3] : '', r[11][4] ? '🍀' + r[11][4] : '', r[11][5] ? '🌟' + r[11][5] : '', r[11][6] ? '🎁' + r[11][6] : ''].filter(Boolean).join(' ') + '</div>' : ''); /* 10.12: мешок */
        if (mp.dataset.h !== h9) { mp.dataset.h = h9; mp.innerHTML = h9; } mp.hidden = false;
        { const u = document.getElementById('bsUnit'), rr = root.getBoundingClientRect(), ur = u && u.getBoundingClientRect(), mw = mp.offsetWidth; let t = 150; if (ur && ur.height && rr.width - 2 * (ur.right - rr.left) < mw + 16) t = Math.max(150, Math.round(ur.bottom - rr.top + 8)); if (mp.style.top !== t + 'px') mp.style.top = t + 'px'; } } } /* 10.12: на узком экране карта не залезает на карточку героя */
    if (l === 'dungeon') { /* 6.12r: на сайте — костёр, торговец, сундуки, статуя */
      const ev = st && st.me && st.me.dg && st.me.dg.r && st.me.dg.r[8], k9 = ev ? 'dev:' + ev[0] : '';
      if (k9) { seen.add(k9); let it = actorTween.nodes[k9]; const hx = list.length ? Math.max.apply(null, list.map(t => +t[1])) : 900;
        if (!it) { const el = document.createElement('div'); el.className = 'mob dprop';
          const P = { camp: '<i class="dfire-glow"></i><img src="img/dungeon/dng_campfire.webp?v=1" style="height:300px"><i class="dfire"></i>', /* 6.12z15: живое пламя */ shop: '<img src="img/dungeon/dng_stall.webp?v=1" style="height:300px;left:60px"><img class="dgob" src="img/dungeon/dng_goblin.webp?v=1" style="height:210px;left:-120px">', vault: [0, 1, 2].map(i => '<img src="img/dungeon/dng_chest.webp?v=1" style="height:115px;left:' + (i * 240 - 240) + 'px">').join(''), /* 6.12z9: шире */ statue: '<img src="img/dungeon/dng_statue.webp?v=1" style="height:460px;opacity:.85;filter:brightness(.75)">' }[ev[0]] || '';
          const T = { camp: '🔥 Привал у костра', shop: '🧙 Подземный торговец', vault: '💰 Сокровищница', statue: '🗿 Статуя' }[ev[0]] || '';
          el.innerHTML = P + '<div class="mname" style="bottom:-46px">' + T + '<span class="dvt"></span></div>'; box.appendChild(el);
          it = actorTween.nodes[k9] = { el, kind: 'mob', id: k9, x: ev[0] === 'shop' ? 2080 : ev[0] === 'vault' ? 1280 : hx - 160 + (ev[0] === 'statue' ? 520 : 400) /* 8.12: отряд в игре сдвинут к центру, привал — на прежнем месте */, y: ev[0] === 'statue' ? 1000 : ev[0] === 'vault' ? 795 : 1130 /* 8.12: сундуки — на заднем плане у стены, как в игре */, from: null }; applyActorPos(it); } } /* 6.12z15: торговец справа — окно его не закрывает */
    }
    if (l === 'boss' && st && st.boss && (st.boss.ph === 'fight' || st.boss.ph === 'signup') && st.boss.key) { // v9e: босс виден и во время записи, как на стриме
      const id = st.boss.key, src = bossSrc(id), flip = !!BOSS_MIRROR[id];
      const flt0 = (st.boss.flt || '') + (st.boss.sk ? ' grayscale(1) brightness(1.18) contrast(1.25)' : ''), flt = /^[a-z0-9().,\s-]*$/i.test(flt0) && flt0.trim() ? ' filter:' + esc(flt0.trim()) + ';' : ' filter:none;'; // 3.12: каменная корка
      const h = Lair ? Lair.h : (/treant/.test(id) ? 500 : 460);
      const bx = Lair ? Lair.boss[0] : 2040, by = Lair ? Lair.boss[1] : 1140;
      const key = 'boss';
      seen.add(key);
      let it = actorTween.nodes[key];
      if (!it) {
        const el = document.createElement('div');
        el.className = 'mob boss' + (flip ? ' flip' : ''); el.dataset.idle = /queen/.test(id) ? 'hover' : /treant/.test(id) ? 'sway' : 'breath'; el.dataset.atk = /ogre/.test(id) ? 'stomp' : /treant/.test(id) ? 'slam' : /queen/.test(id) ? 'dive' : 'lunge'; // v9i: огр топает, остальные делают выпад // v8.7: босс «дышит», как на стриме
        el.innerHTML = '<img alt="" style="height:' + h + 'px;' + flt + '" onerror="this.remove()"><div class="mname">' + esc(st.boss.name || '') + '</div>';
        const img = el.querySelector('img'); if (img) img.src = src;
        box.appendChild(el);
        it = actorTween.nodes[key] = { el, kind: 'boss', x: bx, y: by, from: null };
        applyActorPos(it);
      } else {
        it.el.classList.toggle('flip', !!flip);
        const img = it.el.querySelector('img');
        if (img) { if (img.getAttribute('src') !== src) img.src = src; img.style.height = h + 'px'; if (flt) img.style.cssText += flt; }
        const nm = it.el.querySelector('.mname'); if (nm) nm.textContent = st.boss.name || '';
        moveActor(it, bx, by, true, dur);
      }
    }
    // 1.12: набег эльфов, как в OBS — эльф-жонглёр у палатки и табличка «Бардак! Убрано N%»
    { const E = st && ((st.ref && st.ref.el) || st.el), TN = { moon: { x: 400, y: 735 }, fire: { x: 960, y: 695, bx: 900 }, gold: { x: 1590, y: 695 }, silver: { x: 2140, y: 750, jx: -60, jy: 240 } }, T = E && E.gid && TN[E.gid];
      if (l === 'camp' && T) {
        const jk = 'elf:j'; seen.add(jk); let j = actorTween.nodes[jk];
        if (!j) { const el = document.createElement('div'); el.className = 'mob elfj'; el.innerHTML = '<img alt="" src="img/winter/elf_4.png?v=1" style="height:200px" onerror="this.remove()">'; box.appendChild(el); j = actorTween.nodes[jk] = { el, kind: 'elf', x: T.x + (T.jx || 190), y: T.y + (T.jy || 200), from: null }; applyActorPos(j); }
        const bk = 'elf:bar'; seen.add(bk); let bb = actorTween.nodes[bk];
        if (!bb) { const el = document.createElement('div'); el.className = 'mob elfbar'; el.innerHTML = '<div class="eb"><b></b><div class="ebl"><i></i></div><small>сон не лечит · нет щита палатки</small></div>'; box.appendChild(el); bb = actorTween.nodes[bk] = { el, kind: 'elfbar', x: T.bx || T.x, y: T.y - 474, from: null }; applyActorPos(bb); }
        const pr = Math.max(0, Math.min(100, +E.pr || 0)); bb.el.querySelector('b').textContent = 'Бардак! Убрано ' + pr + '%'; bb.el.querySelector('.ebl i').style.width = pr + '%'; if (E.gd) bb.el.title = 'Палатка «' + E.gd + '»';
      } }
    // 1.12: коконы Королевы-Матки, как в OBS. Игра ≥w34 шлёт cc: [[x, y, растёт, hp%]]; старая — только число (sw[1]) → ставим по местам логова
    if (l === 'boss' && st && st.boss && st.boss.ph === 'fight' && /queen/.test(st.boss.key || '')) {
      const QC = [[1130, 800], [1650, 820], [2380, 850]];
      const cc = Array.isArray(st.boss.cc) ? st.boss.cc : (Array.isArray(st.boss.sw) ? QC.slice(0, Math.min(3, +st.boss.sw[1] || 0)).map(p => [p[0], p[1], 1, 100]) : []);
      cc.forEach((c, i) => { if (!c || !+c[2]) return; const key = 'coc:' + i; seen.add(key); let it = actorTween.nodes[key];
        if (!it) { const el = document.createElement('div'); el.className = 'mob coc'; el.innerHTML = '<img alt="" src="img/boss/queen_cocoon.png?v=1" style="height:192px" onerror="this.remove()"><div class="chp"><i></i></div>'; box.appendChild(el); it = actorTween.nodes[key] = { el, kind: 'coc', x: +c[0], y: +c[1], from: null }; applyActorPos(it); }
        const bar = it.el.querySelector('.chp'); if (bar) { const pc = Math.max(0, Math.min(100, +c[3] || 0)); bar.style.display = pc < 100 ? '' : 'none'; bar.firstChild.style.width = pc + '%'; }
        if (it.x !== +c[0] || it.y !== +c[1]) moveActor(it, +c[0], +c[1], true, dur); });
    }

    Object.keys(actorTween.nodes).forEach(k => {
      if (!seen.has(k)) { actorTween.nodes[k].el.remove(); delete actorTween.nodes[k]; }
    });

    { const u = bgOf(l, st), b = $('#bsBg'); if (b.getAttribute('src') !== u) b.src = u; }
    liveKick();
    $('#bs').dataset.view = l;
    const chip = $('#bsChip'); if (chip) chip.textContent = '';
    ingestFx(st, l);
  }

  const seenFx = new Set();
  let inferMem = { hp: {}, gold: null };
  function fxPack(st) { return (st && st.fx) || (st && st.ref && st.ref.fx) || null; }
  function findActors(who) {
    if (who == null || who === '') return [];
    const out = [], seen = new Set();
    const add = it => { if (it && it.el && !seen.has(it)) { seen.add(it); out.push(it); } };
    add(actorTween.nodes['h:' + who]);
    add(actorTween.nodes['m:' + who]);
    const whoL = String(who).toLowerCase();
    Object.keys(actorTween.nodes).forEach(k => {
      const it = actorTween.nodes[k];
      if (!it) return;
      if (k === 'h:' + who || k.toLowerCase() === 'h:' + whoL) add(it);
      else if (it.kind === 'mob' && (it.id === who || it.owner === who)) add(it);
      else if (it.kind === 'hero' && it.el && String(it.el.dataset.n || '').toLowerCase() === whoL) add(it);
    });
    return out;
  }
  function pulseKind(it, kind) {
    if (!it || !it.el) return;
    if (kind === 'l') pulse(it.el, 'lunge', 280);
    else if (kind === 'h' || kind === 'mh') pulse(it.el, 'hit', 220);
    else if (kind === 'ma') pulse(it.el, 'atk', 700);
    else if (kind === 'd' || kind === 'md') it.el.classList.add('dying');
    else if (kind === 'wf') pulse(it.el, 'wall-flash', 700);
  }
  function spawnFloat(x, y, text, color, size) {
    const layer = $('#bsFx'); if (!layer || text == null || text === '') return;
    if (text === '§boom') { for (let j = 0; j < 18; j++) { const d = document.createElement('i'), a9 = j / 18 * Math.PI * 2; d.className = 'boom9'; d.style.left = Math.round(x) + 'px'; d.style.top = Math.round(y) + 'px'; d.style.background = color || '#ffd27a'; d.style.setProperty('--bx', Math.round(Math.cos(a9) * 200) + 'px'); d.style.setProperty('--by', Math.round(Math.sin(a9) * 200 + 60) + 'px'); layer.appendChild(d); setTimeout(() => d.remove(), 1700); } return; } // 5.12: фейерверк с колеса, как в OBS
    const el = document.createElement('div');
    el.className = 'fx';
    el.textContent = String(text);
    el.style.left = Math.round(x) + 'px';
    el.style.top = Math.round(y) + 'px';
    el.style.color = color || '#fff';
    el.style.fontSize = (size || 28) + 'px';
    layer.appendChild(el);
    setTimeout(function () { el.remove(); }, 1700);
  }
  function pulse(sel, cls, ms) {
    const el = typeof sel === 'string' ? (actorTween.nodes[sel] && actorTween.nodes[sel].el) : sel;
    if (!el) return;
    el.classList.add(cls);
    clearTimeout(el._t && el._t[cls]);
    el._t = el._t || {};
    el._t[cls] = setTimeout(function () { el.classList.remove(cls); }, ms || 400);
  }
  function ingestFx(st, loc) {
    const pack = fxPack(st), pending = [], now = Date.now();
    function keep(idk) { if (seenFx.size > 400) { const k = [...seenFx]; k.slice(0, 120).forEach(x => seenFx.delete(x)); } }
    if (pack && Array.isArray(pack.ev)) {
      pack.ev.forEach(function (e) {
        const id = e && e[0]; if (id == null || seenFx.has('e:' + id)) return;
        seenFx.add('e:' + id); keep();
        const eloc = e[3];
        if (eloc && eloc !== loc && eloc !== 'all') return;
        pending.push({ t: +e[1] || now, go: function () { spawnFloat(e[4], e[5], e[6], e[7], e[8]); } });
      });
    }
    if (pack && Array.isArray(pack.an)) {
      pack.an.forEach(function (a) {
        if (!a || !a.length) return;
        let id, who, kind, aloc;
        if (a.length >= 5) { id = a[0]; who = a[2]; kind = a[3]; aloc = a[4]; }
        else { who = a[0]; kind = a[1]; aloc = a[2]; id = null; }
        if (id != null) {
          if (seenFx.has('a:' + id)) return;
          seenFx.add('a:' + id); keep();
        }
        if (aloc && aloc !== loc && aloc !== 'all' && !(aloc === 'dng_off' && loc === 'dungeon')) return; // 6.12: отряд, который OBS сейчас не показывает, шлёт dng_off — на сайте это твой бой, удары мобов нужны
        const want = (kind === 'mh' || kind === 'ma' || kind === 'md') ? 'mob' : (kind === 'l' || kind === 'h' || kind === 'd' || kind === 'wf') ? 'hero' : '';
        pending.push({ t: (id != null && a[1]) ? +a[1] : now, go: function () { findActors(who).filter(it => !want || it.kind === want).forEach(it => pulseKind(it, kind)); bossReact(kind, aloc || loc); } });
      });
    }
    pending.sort((a, b) => a.t - b.t);
    if (pending.length) {
      const t0 = pending[0].t, t1 = pending[pending.length - 1].t, late = now - t1 > 120;
      pending.forEach(function (p) {
        const d = late ? Math.min(450, Math.max(0, p.t - t0)) : Math.max(0, Math.min(500, p.t + 80 - now));
        if (d < 8) p.go(); else setTimeout(p.go, d);
      });
    }
    inferCombat(st, loc);
  }
  // v9i: босс тоже живой — выпад к героям, когда бьёт, и вспышка, когда по нему попадают
  let bossAtkAt = 0;
  function bossReact(kind, aloc) {
    if (aloc !== 'boss') return;
    const b = actorTween.nodes['boss']; if (!b || !b.el) return;
    if (kind === 'l') pulse(b.el, 'bhit', 180);
    else if (kind === 'h') { const t = Date.now(), A = { stomp: [3200, 1000], slam: [3400, 1250], dive: [1300, 650] }[b.el.dataset.atk] || [650, 560]; if (t - bossAtkAt > A[0]) { bossAtkAt = t; pulse(b.el, 'batk', A[1]); } } // огр медленный и топает реже
  }
  function nearestOf(it, kind) {
    let best = null, nd = 1e9;
    Object.keys(actorTween.nodes).forEach(k => {
      const o = actorTween.nodes[k];
      if (!o || o.kind !== kind) return;
      const d = Math.abs((o.y || 0) - (it.y || 0)) + Math.abs((o.x || 0) - (it.x || 0));
      if (d < nd) { nd = d; best = o; }
    });
    return best;
  }
  function inferCombat(st, loc) {
    if (!st) return;
    Object.keys(actorTween.nodes).forEach(k => {
      const it = actorTween.nodes[k];
      if (!it || it.hp == null) return;
      const prev = inferMem.hp[k];
      if (prev != null && it.hp < prev - 0.4) {
        const drop = Math.round(prev - it.hp);
        if (it.kind === 'hero') {
          spawnFloat(it.x - 20, it.y - 90, '-' + drop, '#ff7a6a', 30);
          pulse(it.el, 'hit', 220);
          const m = nearestOf(it, 'mob'); if (m) pulse(m.el, 'atk', 700);
        } else if (it.kind === 'mob') {
          spawnFloat(it.x + 40, it.y, '-' + drop, '#ff7a6a', 30);
          pulse(it.el, 'hit', 220);
          const h = nearestOf(it, 'hero'); if (h) pulse(h.el, 'lunge', 280);
        }
      }
      inferMem.hp[k] = it.hp;
    });
    const me = st.me;
    if (me) {
      const node = actorTween.nodes['h:' + me.n] || actorTween.nodes['h:' + String(me.n || '').toLowerCase()];
      const hx = node ? node.x : 900, hy = node ? node.y : 970;
      if (node && (node.hp == null) && me.hp != null && (loc === 'forest' || loc === 'boss' || loc === 'dungeon')) {
        const pk = 'me:' + me.n;
        if (inferMem.hp[pk] != null && me.hp < inferMem.hp[pk] - 0.4) {
          spawnFloat(hx - 20, hy - 90, '-' + Math.round(inferMem.hp[pk] - me.hp), '#ff7a6a', 30);
          pulse(node.el, 'hit', 220);
          const m = nearestOf(node, 'mob'); if (m) pulse(m.el, 'atk', 700);
        }
        inferMem.hp[pk] = me.hp;
      }
      if (inferMem.gold != null && me.gold > inferMem.gold) spawnFloat(hx, hy - 140, '+' + (me.gold - inferMem.gold) + ' 💰', '#ffd27a', 32);
      inferMem.gold = me.gold;
    }
  }

  function vpSize() {
    const vv = window.visualViewport;
    if (vv && vv.width && vv.height) return { w: vv.width, h: vv.height, x: vv.offsetLeft || 0, y: vv.offsetTop || 0 };
    return { w: innerWidth, h: innerHeight, x: 0, y: 0 };
  }
  function isPhoneDev() {
    const v = vpSize(), minS = Math.min(v.w, v.h), maxS = Math.max(v.w, v.h);
    let coarse = false, noHover = false;
    try { coarse = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches); } catch (e) {}
    try { noHover = !!(window.matchMedia && matchMedia('(hover: none)').matches); } catch (e) {}
    if ((coarse || noHover) && minS <= 720) return true;
    if (minS <= 520) return true;
    if (maxS <= 980 && minS <= 600) return true;
    return false;
  }
  // 3.12: ПК — клавиши 1–6 переключают локации
  document.addEventListener('keydown', e => { if (!on || e.ctrlKey || e.altKey || e.metaKey) return; const t = e.target; if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
    const n = +e.key; if (!(n >= 1 && n <= 9)) return; const bs = document.querySelectorAll('#bsLocbar button[data-loc]'); if (bs[n - 1]) { e.preventDefault(); bs[n - 1].click(); } });
  function layoutKind() {
    const v = vpSize(), w = v.w, h = v.h;
    if (isPhoneDev()) return h > w ? 'phone-p' : 'phone-l';
    if (w <= 520 && h > w) return 'phone-p';
    if (h <= 500 && w > h) return 'phone-l';
    return 'pc';
  }
  function tagKind() {
    const root = $('#bs'); if (!root) return;
    const k = layoutKind();
    root.classList.remove('phone-p', 'phone-l', 'pc');
    root.classList.add(k);
  }

  const ZK9 = 'bs_zoom9'; const zLoad = () => { try { const v = +localStorage.getItem(ZK9); return v > 0.2 && v < 6 ? v : 1; } catch (e) { return 1; } };
  let camZ = zLoad(), camPX = 0, camPY = 0, camFX = null, camFY = null, zMinCur = 1, followMe = true;
  const ZMAX = 3;
  function resetCam() { camZ = 1; camPX = 0; camPY = 0; camFX = null; camFY = null; followMe = true; layout._base = null; }
  function syncFollowBtn() {
    const b = $('#bsZoom [data-z="me"]'); if (!b) return;
    const phone = layoutKind() !== 'pc';
    b.hidden = !phone;
  }
  function zoomLabel(z) {
    if (Math.abs(z - 1) < 0.02) return '1×';
    const r = Math.round(z * 10) / 10;
    return (Math.abs(r - Math.round(r)) < 0.05 ? String(Math.round(r)) : r.toFixed(1)) + '×';
  }
  function setCamZ(z, fx, fy) {
    z = Math.max(zMinCur, Math.min(ZMAX, z));
    if (fx != null) camFX = fx;
    if (fy != null) camFY = fy;
    camZ = z;
    const lab = $('#bsZoom [data-z="reset"]');
    if (lab) lab.textContent = zoomLabel(camZ);
  }
  function snapIfDefault() {
    if (Math.abs(camZ - 1) < 0.03) {
      camZ = 1;
      const lab = $('#bsZoom [data-z="reset"]');
      if (lab) lab.textContent = '1×';
    }
  }
  function canPan() {
    if (layoutKind() !== 'pc') return true;
    return camZ > zMinCur + 0.02;
  }
  function meActor(st, l) {
    const list = locActors(st, l);
    const c = ctx();
    const meName = (c.user && c.user.login ? String(c.user.login) : (c.me && c.me.n) || '').toLowerCase();
    return list.find(t => String(t[0]).toLowerCase() === meName) || list[0] || null;
  }
  function clampCam(ox, oy, s, vw, vh) {
    const minOx = vw - W * s, maxOx = 0, minOy = vh - H * s, maxOy = 0;
    ox = minOx <= maxOx ? Math.max(minOx, Math.min(maxOx, ox)) : (vw - W * s) / 2;
    oy = minOy <= maxOy ? Math.max(minOy, Math.min(maxOy, oy)) : (vh - H * s) / 2;
    return [ox, oy];
  }
  function updateBossHint(s, ox, oy, vw, vh, st) {
    const el = $('#bsHint'); if (!el) return;
    const fight = bsLoc === 'boss' && st && st.boss && st.boss.ph === 'fight' && layoutKind() === 'phone-p';
    if (!fight) { el.hidden = true; return; }
    const L = lairSpotOf(st), bx = L.boss[0], by = L.boss[1] - (L.h || 460) * 0.45;
    const sx = ox + bx * s, sy = oy + by * s;
    const m = 36;
    if (sx > m && sx < vw - m && sy > m && sy < vh - m) { el.hidden = true; return; }
    el.hidden = false;
    el.textContent = (sx >= vw / 2 ? '► Босс' : '◄ Босс');
    el.style.left = Math.max(44, Math.min(vw - 44, sx)) + 'px';
    el.style.top = Math.max(80, Math.min(vh - 110, sy)) + 'px';
  }
  let layoutRaf = 0;
  function requestLayout() {
    if (!on) return;
    if (layoutRaf) return;
    layoutRaf = requestAnimationFrame(function () { layoutRaf = 0; layout(); });
  }
  function layout() {
    if (!on) return;
    const root = $('#bs'), wrap = $('#bsWrap'), scene = $('#bsScene'); if (!root || !wrap || !scene) return;
    const kind = layoutKind();
    if (layout._kind && layout._kind !== kind) { layout._kind = kind; try { fillBar(ctx()); } catch (e) {} }
    layout._kind = kind;
    root.classList.remove('phone-p', 'phone-l', 'pc');
    root.classList.add(kind);
    const bars = $('.bars-wrap', root);
    root.style.setProperty('--barsH', (((bars && bars.offsetHeight) || 110) + 8) + 'px');
    root.classList.toggle('short', kind === 'pc' && (root.clientHeight || innerHeight) <= 860);
    // не подгоняем #bs под visualViewport: на Android это дёргает масштаб при появлении адресной строки и щипке страницы
    root.style.top = root.style.right = root.style.bottom = root.style.left = '';
    root.style.width = root.style.height = '';
    wrap.style.height = '';
    let vw = root.clientWidth || wrap.clientWidth || innerWidth;
    let vh = root.clientHeight || wrap.clientHeight || innerHeight;
    // на телефоне держим большую высоту: короткие скачки (адресная строка Chrome) не меняют масштаб
    if (kind !== 'pc') {
      const key = kind + 'x' + Math.round(vw);
      if (layout._maxKey === key && layout._maxH) {
        if (vh < layout._maxH && layout._maxH - vh < 180) vh = layout._maxH;
        else if (vh > layout._maxH) layout._maxH = vh;
      } else { layout._maxKey = key; layout._maxH = vh; }
    }
    const st = window.__panel && __panel.state;
    let s, ox, oy;
    if (kind === 'phone-p') {
      const bars = $('.bars-wrap', root);
      const unit = $('.unitframe', root);
      const boss = $('#bsBoss');
      const barsH = (bars && bars.offsetHeight) || 110;
      const unitH = (unit && unit.offsetHeight) || 64;
      const bossH = (boss && !boss.hidden) ? boss.offsetHeight : 0;
      root.style.setProperty('--barsH', (barsH + 8) + 'px');
      root.style.setProperty('--unitH', unitH + 'px');
      root.style.setProperty('--bossH', bossH + 'px');
      const me = meActor(st, bsLoc);
      const hx = me ? +me[1] : W / 2, hy = me ? +me[2] : Math.round(H * 0.72);
      const topSafe = 8 + unitH + (bossH ? bossH + 8 : 0);
      const botSafe = 8 + barsH;
      const feetTarget = Math.min(vh - botSafe - 20, vh * 0.72);
      const sFit = Math.max(vw / W, vh / H);
      const sFeet = (H - hy) > 8 ? (vh - feetTarget) / (H - hy) : sFit;
      s = Math.min(Math.max(sFit, sFeet), sFit * 1.6); // 27.11: герой у нижнего края сцены (поход в лес) давал огромный зум — ограничиваем
      ox = vw / 2 - hx * s;
      oy = feetTarget - hy * s;
      [ox, oy] = clampCam(ox, oy, s, vw, vh);
      updateBossHint(s, ox, oy, vw, vh, st);
    } else if (kind === 'phone-l') {
      const unit = $('.unitframe', root);
      const unitH = (unit && unit.offsetHeight) || 64;
      root.style.setProperty('--unitH', unitH + 'px');
      // на весь экран без боковых полей: cover, чуть обрезая край сцены
      s = Math.max(vw / W, vh / H);
      ox = (vw - W * s) / 2;
      oy = (vh - H * s) / 2;
      [ox, oy] = clampCam(ox, oy, s, vw, vh);
    } else {
      s = Math.min(vw / W, vh / H);
      ox = (vw - W * s) / 2;
      oy = (vh - H * s) / 2;
    }
    const sContain = Math.min(vw / W, vh / H) || 1;
    zMinCur = Math.min(1, s > 1e-6 ? sContain / s : 1);
    if (camZ < zMinCur) camZ = zMinCur;
    if (camZ > ZMAX) camZ = ZMAX;
    if (layout._zs !== camZ) { layout._zs = camZ; try { localStorage.setItem(ZK9, String(Math.round(camZ * 100) / 100)); } catch (e) { } { const lb = $('#bsZoom [data-z="reset"]'); if (lb) lb.textContent = zoomLabel(camZ); } } // 3.12: зум помнится и после автообновления страницы
    let s0 = s, ox0 = ox, oy0 = oy;
    if (followMe) layout._base = { s: s0, ox: ox0, oy: oy0 };
    else if (layout._base) { s0 = layout._base.s; ox0 = layout._base.ox; oy0 = layout._base.oy; }
    if (Math.abs(camZ - 1) > 0.001) {
      const fx = camFX != null ? camFX : vw / 2;
      const fy = camFY != null ? camFY : (kind === 'phone-p' ? Math.min(vh * 0.72, vh - 40) : vh / 2);
      const sx = (fx - ox0) / (s0 || 1);
      const sy = (fy - oy0) / (s0 || 1);
      s = s0 * camZ;
      ox = fx - sx * s + camPX;
      oy = fy - sy * s + camPY;
      [ox, oy] = clampCam(ox, oy, s, vw, vh);
    } else if (camPX || camPY || !followMe) {
      s = s0;
      ox = ox0 + camPX;
      oy = oy0 + camPY;
      [ox, oy] = clampCam(ox, oy, s, vw, vh);
    }
    updateBossHint(s, ox, oy, vw, vh, st);
    if (ZOOM_OK) { scene.style.zoom = s; scene.style.transform = 'translate(' + (ox / s) + 'px,' + (oy / s) + 'px)'; } // v8.6: масштаб через zoom — сцена рисуется в реальном размере, без мыла
    else scene.style.transform = 'translate(' + ox + 'px,' + oy + 'px) scale(' + s + ')';
    clipNames();
    const zlab = $('#bsZoom [data-z="reset"]');
    if (zlab && !zlab.matches(':active')) zlab.textContent = zoomLabel(camZ);
    syncFollowBtn();
  }

  function bindZoom() {
    const wrap = $('#bsWrap'), ctl = $('#bsZoom');
    if (!wrap || wrap._zoomBound) return;
    wrap._zoomBound = true;
    let pinch = null, pan = null, lastTap = 0, lastTapX = 0, lastTapY = 0;
    const pt = (t, r) => ({ x: t.clientX - r.left, y: t.clientY - r.top });
    function zoomAt(next, fx, fy) {
      const r = wrap.getBoundingClientRect();
      const vw = r.width, vh = r.height;
      const scene = $('#bsScene'); if (!scene) return;
      const cur = scene.style.transform;
      // use last layout base via cam, then set
      setCamZ(next, fx, fy);
      layout();
    }
    if (ctl) ctl.addEventListener('click', e => {
      const b = e.target.closest('[data-z]'); if (!b) return;
      const r = wrap.getBoundingClientRect();
      const cx = r.width / 2, cy = r.height / 2;
      if (b.dataset.z === 'in') { zoomAt(camZ * 1.25, cx, cy); snapIfDefault(); layout(); }
      else if (b.dataset.z === 'out') { zoomAt(camZ / 1.25, cx, cy); snapIfDefault(); layout(); }
      else if (b.dataset.z === 'me') { resetCam(); layout(); }
      else { camZ = 1; camFX = null; camFY = null; layout(); }
    });
    wrap.addEventListener('wheel', e => {
      if (!on) return;
      e.preventDefault();
      const r = wrap.getBoundingClientRect();
      const fx = e.clientX - r.left, fy = e.clientY - r.top;
      const k = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      zoomAt(camZ * k, fx, fy);
      snapIfDefault();
      layout();
    }, { passive: false });
    function onTouchStart(e) {
      if (!on) return;
      const r = wrap.getBoundingClientRect();
      if (e.touches.length >= 2) {
        e.preventDefault();
        const a = pt(e.touches[0], r), b = pt(e.touches[1], r);
        pinch = { z: camZ, px: camPX, py: camPY, d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
        pan = null;
      } else if (e.touches.length === 1 && canPan()) {
        const a = pt(e.touches[0], r);
        pan = { x: a.x, y: a.y, px: camPX, py: camPY };
        pinch = null;
      }
    }
    function onTouchMove(e) {
      if (!on) return;
      const r = wrap.getBoundingClientRect();
      if (e.touches.length >= 2) {
        e.preventDefault();
        const a = pt(e.touches[0], r), b = pt(e.touches[1], r);
        const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        if (!pinch) {
          pinch = { z: camZ, px: camPX, py: camPY, d: d, mx: mx, my: my };
          pan = null;
          return;
        }
        if (followMe && Math.abs(mx - pinch.mx) + Math.abs(my - pinch.my) > 6) followMe = false;
        camPX = pinch.px + (mx - pinch.mx);
        camPY = pinch.py + (my - pinch.my);
        setCamZ(pinch.z * (d / pinch.d), mx, my);
        layout();
      } else if (e.touches.length === 1 && pan && canPan()) {
        e.preventDefault();
        const a = pt(e.touches[0], r);
        if (followMe && Math.abs(a.x - pan.x) + Math.abs(a.y - pan.y) > 8) followMe = false;
        camPX = pan.px + (a.x - pan.x);
        camPY = pan.py + (a.y - pan.y);
        layout();
      }
    }
    function onTouchEnd(e) {
      if (e.touches.length < 2) {
        if (pinch) { snapIfDefault(); layout(); }
        pinch = null;
      }
      if (e.touches.length < 1) {
        if (pan) { snapIfDefault(); layout(); }
        pan = null;
      }
    }
    wrap.addEventListener('touchstart', onTouchStart, { passive: false, capture: true });
    wrap.addEventListener('touchmove', onTouchMove, { passive: false, capture: true });
    wrap.addEventListener('touchend', onTouchEnd, { capture: true });
    wrap.addEventListener('touchcancel', onTouchEnd, { capture: true });
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(ev => {
      wrap.addEventListener(ev, e => { if (on) e.preventDefault(); }, { passive: false });
    });
    wrap.addEventListener('click', e => {
      if (e.target !== wrap && e.target !== $('#bsScene') && e.target !== $('#bsBg') && !(e.target && e.target.classList && (e.target.classList.contains('bg') || e.target.id === 'bsActors' || e.target.id === 'bsFx' || e.target.id === 'bsGlow'))) {
        /* allow double-tap only on the scene, not on HUD; HUD is outside wrap */
      }
    });
    wrap.addEventListener('pointerdown', e => {
      if (!on || e.pointerType === 'mouse' && e.detail > 1) return;
      if (e.target.closest && e.target.closest('#bsHud, #bsZoom, .overlay, .log-overlay, .window')) return;
    });
    wrap.addEventListener('dblclick', e => {
      if (!on) return;
      if (e.target.closest && e.target.closest('#bsHud, #bsZoom, .overlay, .log-overlay')) return;
      e.preventDefault();
      resetCam(); layout();
    });
    // double-tap for touch (dblclick is unreliable)
    wrap.addEventListener('touchend', e => {
      if (!on || e.touches.length || pinch) return;
      if (e.changedTouches.length !== 1) return;
      const t = e.changedTouches[0], now = Date.now();
      const r = wrap.getBoundingClientRect();
      const x = t.clientX - r.left, y = t.clientY - r.top;
      if (now - lastTap < 300 && Math.hypot(x - lastTapX, y - lastTapY) < 36) {
        lastTap = 0;
        resetCam(); layout();
      } else { lastTap = now; lastTapX = x; lastTapY = y; }
    });
  }

  function clipNames() {
    const wrap = $('#bsWrap'); if (!wrap) return;
    const r = wrap.getBoundingClientRect();
    const blockers = ['.unitframe', '.bossbar:not([hidden])', '.bars-wrap', '#bsGoal:not([hidden])', '#bsGoalStrip:not([hidden])', '#bsQuests', '#bsParty:not([hidden])', '#bsPartyChip:not([hidden])', '#bsFeed', '.bs-off', '.bs-hint:not([hidden])', '.bs-tips:not([hidden])']
      .flatMap(s => [...document.querySelectorAll('#bs ' + s)])
      .map(el => el.getBoundingClientRect())
      .filter(b => b.width > 2 && b.height > 2);
    const names = [...document.querySelectorAll('#bs .hero:not([hidden]) .name')]
      .sort((a, b) => (b.closest('.me') ? 1 : 0) - (a.closest('.me') ? 1 : 0));
    names.forEach(n => { n.style.setProperty('--ny', '0px'); n.style.visibility = ''; });
    const kept = [];
    names.forEach(n => {
      const b = n.getBoundingClientRect();
      const hit = q => b.left < q.right && b.right > q.left && b.top < q.bottom && b.bottom > q.top;
      const cut = b.left < r.left + 2 || b.right > r.right - 2 || b.top < r.top + 2 || b.bottom > r.bottom - 2
        || blockers.some(hit);
      n.style.visibility = cut ? 'hidden' : '';
      if (cut) return;
      let lift = 0;
      while (lift < 48 && kept.some(q => {
        const bb = { left: b.left, right: b.right, top: b.top - lift, bottom: b.bottom - lift };
        return bb.left < q.right && bb.right > q.left && bb.top < q.bottom && bb.bottom > q.top;
      })) lift += 16;
      if (lift) n.style.setProperty('--ny', '-' + lift + 'px');
      kept.push(n.getBoundingClientRect());
    });
  }

  // v8.5: «Что нового» — в том же окне, что инвентарь
  let invMode = 'inv';
  function setNews() {
    const ov = $('#bsOverlay'); if (!ov || !window.RPGNews) return;
    setLog(false); if (sheetKind) setSheet(false);
    invMode = 'news'; ov.hidden = false;
    const ht = $('#bsInvTitle'); if (ht) ht.textContent = '🆕 Что нового';
    $('#bsInvBody').innerHTML = '<div class="news-body bs-news">' + RPGNews.html() + '</div>';
    if (RPGNews.unseen()) { RPGNews.markSeen(); const c = ctx(); fillBar(c); }
  }
  function setInv(show, title) {
    const ov = $('#bsOverlay'); if (!ov) return;
    invMode = 'inv';
    if (show) { setLog(false); if (sheetKind) setSheet(false); }
    ov.hidden = !show;
    const ht = $('#bsInvTitle');
    if (ht) ht.textContent = title || 'Инвентарь';
    if (!show) return;
    const c = ctx(), body = $('#bsInvBody');
    const acts = document.createElement('div'); acts.id = 'bsInvActs'; acts.className = 'actsbox';
    const card = document.createElement('div');
    card.innerHTML = (c.me && window.__panel && __panel.cardHtml) ? __panel.cardHtml(c.me) : '<p class="muted">Нет героя</p>';
    body.innerHTML = ''; body.appendChild(acts); body.appendChild(card);
    if (window.PanelActions) PanelActions.render(acts, { online: c.online, tab: 'me', me: c.me, ref: c.ref });
  }
  function setLog(show) {
    const ov = $('#bsLogOv'); if (!ov) return;
    if (show) { const inv = $('#bsOverlay'); if (inv) inv.hidden = true; if (sheetKind) setSheet(false); }
    ov.hidden = !show;
    if (show) fillLog();
  }

  // v8.6: чёткие герои — браузер плохо уменьшает большие картинки внутри масштабированной сцены (мыло). Каждую картинку героя заранее
  // уменьшаем качественно (createImageBitmap, resizeQuality: 'high') ровно до размера на экране и подставляем — дальше она рисуется 1:1.
  const SHARP = new Map(), SHARP_ORIG = new Map(); let sharpBusy = false;
  const root0 = () => $('#bs') || document.body;
  function origImg(u) { let o = SHARP_ORIG.get(u); if (!o) { o = new Image(); o.decoding = 'async'; o.src = u; SHARP_ORIG.set(u, o); } return o; }
  // уменьшение «как в фоторедакторе»: усреднение по площади (каждый пиксель результата — среднее всех исходных под ним) + лёгкая резкость.
  // Встроенное уменьшение браузера на ПК (масштаб экрана 100%) мылит; на телефоне экран плотнее, поэтому там было чётко.
  function downscale(img, tw, th) {
    const sw = img.naturalWidth, sh = img.naturalHeight, c0 = document.createElement('canvas'); c0.width = sw; c0.height = sh; const g0 = c0.getContext('2d'); g0.drawImage(img, 0, 0);
    const S = g0.getImageData(0, 0, sw, sh).data, out = new Float32Array(tw * th * 4), kx = sw / tw, ky = sh / th;
    for (let y = 0; y < th; y++) { const y0 = y * ky, y1 = y0 + ky;
      for (let x = 0; x < tw; x++) { const x0 = x * kx, x1 = x0 + kx; let r = 0, g = 0, b = 0, a = 0, wsum = 0;
        for (let yy = Math.floor(y0); yy < Math.ceil(y1); yy++) { const wy = Math.min(y1, yy + 1) - Math.max(y0, yy); if (wy <= 0 || yy >= sh) continue;
          for (let xx = Math.floor(x0); xx < Math.ceil(x1); xx++) { const wx = Math.min(x1, xx + 1) - Math.max(x0, xx); if (wx <= 0 || xx >= sw) continue;
            const w = wx * wy, i = (yy * sw + xx) * 4, al = S[i + 3] * w; r += S[i] * al; g += S[i + 1] * al; b += S[i + 2] * al; a += al; wsum += w; } }
        const o = (y * tw + x) * 4; out[o + 3] = a / wsum; if (a > 0) { out[o] = r / a; out[o + 1] = g / a; out[o + 2] = b / a; } } }
    const c = document.createElement('canvas'); c.width = tw; c.height = th; const g = c.getContext('2d'), D = g.createImageData(tw, th), d = D.data, AMT = 0.2; /* v8.8: мягче — без «хруста» на контурах */
    for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { const o = (y * tw + x) * 4;
      for (let ch = 0; ch < 3; ch++) { let s2 = 0, n = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= tw || Y >= th) continue; const q = (Y * tw + X) * 4; if (out[q + 3] < 8) continue; s2 += out[q + ch]; n++; }
        const v = n ? out[o + ch] + AMT * (out[o + ch] - s2 / n) : out[o + ch]; d[o + ch] = v < 0 ? 0 : v > 255 ? 255 : v; }
      d[o + 3] = out[o + 3]; }
    g.putImageData(D, 0, 0); return c;
  }
  async function sharpHeroes() {
    // v10: своё уменьшение спрайтов давало мыло (тонкие черты лица пропадали) — браузер рисует чётче. Возвращаем оригиналы
    if (!window.__sharpOn) { document.querySelectorAll('#bs .hero img:not(.deco)').forEach(img => { if (img.dataset.orig) { img.src = img.dataset.orig; delete img.dataset.orig; img.style.height = ''; img.style.translate = ''; } }); return; }
    if (sharpBusy || !on || !window.createImageBitmap) return; sharpBusy = true;
    try {
      const dpr = window.devicePixelRatio || 1, sc = $('#bsScene'), ss = sc ? (sc.getBoundingClientRect().width / 2560) : 1; if (!ss) return;
      for (const img of document.querySelectorAll('#bs .hero img:not(.deco)')) {
        const orig = img.dataset.orig || img.getAttribute('src'); if (!orig || /^blob:/.test(orig)) continue;
        const o = origImg(orig); if (!o.complete || !o.naturalHeight) continue;
        const hero = img.closest('.hero'), hs = parseFloat(getComputedStyle(hero).getPropertyValue('--hs')) || 1, cssH = 192 * hs;
        const th = Math.max(8, Math.round(cssH * ss * dpr)); // высота на экране в пикселях
        if (th >= o.naturalHeight * 0.92) { if (img.dataset.orig) { img.src = orig; delete img.dataset.orig; img.style.height = ''; img.style.translate = ''; } continue; }
        const tw = Math.max(4, Math.round(o.naturalWidth * th / o.naturalHeight)), key = orig + '|' + th + (root0().classList.contains('live-on') ? '|L' : '');
        let url = SHARP.get(key);
        if (!url) { const bm = await createImageBitmap(downscale(o, tw, th)); const c = document.createElement('canvas'); c.width = tw; c.height = th; const g2 = c.getContext('2d'); g2.drawImage(bm, 0, 0); if (root0().classList.contains('live-on')) { g2.globalCompositeOperation = 'destination-over'; g2.shadowColor = 'rgba(255,236,205,.65)'; g2.shadowBlur = 2.5; g2.drawImage(bm, 0, 0); } bm.close && bm.close(); // светлая кайма — прямо в картинке (CSS-фильтр на масштабированной сцене мылит)
          const b = await new Promise(res => c.toBlob(res)); if (!b) continue; url = URL.createObjectURL(b); if (SHARP.size > 600) { for (const [k, u] of SHARP) { URL.revokeObjectURL(u); SHARP.delete(k); if (SHARP.size < 400) break; } } SHARP.set(key, url); }
        if (img.getAttribute('src') !== url) { img.dataset.orig = orig; img.src = url; }
        img.style.height = (th / (ss * dpr)) + 'px'; // ровно th пикселей экрана
        // привязка к пикселю экрана: дробный сдвиг даёт размытие
        img.style.translate = ''; const r = img.getBoundingClientRect(), dx = Math.round(r.left * dpr) / dpr - r.left, dy = Math.round(r.top * dpr) / dpr - r.top;
        if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) img.style.translate = (dx / ss) + 'px ' + (dy / ss) + 'px';
      }
    } catch (e) { console.warn('sharp', e); } finally { sharpBusy = false; }
  }
  // браузер после зума/сдвига камеры оставляет сцену нарисованной в старом (мелком) масштабе и растягивает — мыло.
  // Когда камера остановилась, просим перерисовать сцену в текущем масштабе.
  let camPrev = '', camDone = '';

  function reraster() { const sc = $('#bsScene'); if (!sc || !on) return; const t = sc.style.transform; if (t === camPrev && t !== camDone) { camDone = t; sc.style.willChange = 'transform'; requestAnimationFrame(() => requestAnimationFrame(() => { sc.style.willChange = 'auto'; })); } camPrev = t; }
  setInterval(() => { sharpHeroes(); reraster(); }, 700);
  // v8.6: живой фон (облака, звёзды, вечер/ночь, костёр, флаги…) — тот же модуль, что в игре (live6.js), рисуется в canvas поверх картинки фона
  const LITE9 = window.__LITE9 = (() => { try { return matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900; } catch (e) { return false; } })(); /* 14.12: телефон — лёгкий режим: живой фон и снег в пониженном разрешении, эффекты реже */
  let liveRaf = 0, liveLast = 0, liveEma = 0, liveSlow = 0; // v8.9: живой фон не чаще 30 к/с; на слабых ПК — 15 к/с, совсем слабым — выключается
  function liveKick() { if (!liveRaf) liveRaf = requestAnimationFrame(liveTick); }
  function liveTick(ts) {
    liveRaf = 0;
    const gap = liveEma > 14 || LITE9 ? 66 : 33; if (ts && ts - liveLast < gap - 4) { liveKick(); return; } liveLast = ts || performance.now();
    if (liveEma > 30 && ++liveSlow > 90) { const cv0 = $('#bsLive'); if (cv0) cv0.hidden = true; const r0 = $('#bs'); if (r0) r0.classList.remove('live-on'); return; } // очень слабый ПК — оставляем статичную картинку
    const __t0 = performance.now();
    const cv = $('#bsLive'), img = $('#bsBg'), root = $('#bs');
    const vw = (root && root.dataset.view) || bsLoc, bm = /\/(boss(?:_[a-z0-9_]+)?)\.jpg/.exec(img ? img.getAttribute('src') || '' : ''), vl = vw === 'boss' && bm ? bm[1] : vw; // v8.7: у логова — свой живой фон
    const ok = on && cv && img && window.LIVE6 && LIVE6.has(vl) && new RegExp('/' + vl + '\\.jpg').test(img.getAttribute('src') || '') && !document.hidden; // v8.6: только для показанной локации
    const cvT = $('#bsLiveTop'); if (LITE9) [cv, cvT].forEach(c9 => { if (c9 && c9.width !== 1280) { c9.width = 1280; c9.height = 720; } });
    if (!ok) { if (cv) cv.hidden = true; if (cvT) cvT.hidden = true; if (root) root.classList.remove('live-on'); return; }
    if (!img.complete || !img.naturalWidth) { cv.hidden = true; if (cvT) cvT.hidden = true; root.classList.remove('live-on'); setTimeout(liveKick, 120); return; } // v8.7: пока грузится новая локация — не держим на экране старый живой фон
    const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(img, 0, 0, cv.width, cv.height);
    const k = cv.width / 2560; g.setTransform(k, 0, 0, k, 0, 0);
    try { LIVE6.draw(g, vl, img, 0, 'img/'); if (LIVE6.drawDogBehind) LIVE6.drawDogBehind(g, vl); } catch (e) { console.warn('live6', e); } // 27.11: пёсик за Древнем — в нижнем слое
    if (cvT && LIVE6.drawTop) { const gt = cvT.getContext('2d'); gt.setTransform(1, 0, 0, 1, 0, 0); gt.clearRect(0, 0, cvT.width, cvT.height); gt.setTransform(k, 0, 0, k, 0, 0); try { LIVE6.drawTop(gt, vl, 'img/'); } catch (e) { console.warn('live6 top', e); } cvT.hidden = false; } // v8.7: пёсик/котик поверх героев
    cv.hidden = false; root.classList.add('live-on');
    liveEma = liveEma * 0.9 + (performance.now() - __t0) * 0.1; if (liveEma <= 30) liveSlow = 0;
    liveKick();
  }
  document.addEventListener('visibilitychange', liveKick);
  // v8.6: пёсик в городе — тап/клик по нему: твой герой идёт гладить (команда уходит в игру)
  let dogLast = 0;
  let dogDown = null;
  document.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('#bsDog')) dogDown = { x: e.clientX, y: e.clientY, t: Date.now() }; }, true);
  document.addEventListener('pointerup', e => { const b = e.target.closest && e.target.closest('#bsDog'); const dd = dogDown; dogDown = null; if (!b || !dd || Math.hypot(e.clientX - dd.x, e.clientY - dd.y) > 12 || Date.now() - dd.t > 600) return; e.preventDefault(); e.stopPropagation();
    if (Date.now() - dogLast < 3000) return; dogLast = Date.now();
    const cat = b.dataset.pet === 'cat';
    if (window.LIVE6) LIVE6.pet(cat ? 'garden' : 'town');
    if (window.PanelActions && PanelActions.fire) { if (cat) PanelActions.fire('парикмахер', 'котик', '🐱 Погладить котика'); else PanelActions.fire('парикмахер', 'погладить', '🐶 Погладить пёсика'); } }, true);
  function dogSpot() { const b = $('#bsDog'); if (!b) return; const vl = ($('#bs') && $('#bs').dataset.view) || bsLoc, L = window.LIVE6;
    const d = L && vl === 'town' && L.dogXY ? L.dogXY('town') : L && vl === 'garden' && L.catXY ? L.catXY('garden') : null; // v8.7: и котика на огороде можно погладить
    b.hidden = !(on && d); if (b.hidden) return; const cat = vl === 'garden'; b.dataset.pet = cat ? 'cat' : 'dog'; b.title = b.ariaLabel = cat ? 'Погладить котика' : 'Погладить пёсика';
    b.style.left = (d.x - 70) + 'px'; b.style.top = (d.y - (cat ? 110 : 130)) + 'px'; }
  setInterval(dogSpot, 500);
  function sync() { return window.__keepScroll ? window.__keepScroll(sync0) : sync0(); } // n3: прокрутка не сбрасывается
  function sync0() {
    enterBtn();
    if (!on) return;
    mount();
    const c = ctx();
    if (window.__panel && __panel.tab && __panel.tab !== 'me') bsLoc = __panel.tab;
    c.tab = bsLoc;
    const tips = collectTips(c);
    hookToasts(); fillUnit(c); fillGoal(c); fillQuests(c); fillParty(c); fillFeed(c); fillBoss(c); fillBar(c, tips); fillActors(c); fillMerch(c); fillNotes(c); fillThanks(c); fillWheel(c); fillInvite(c); fillWalls(c); fillTips(tips); applyFold();
    if (!$('#bsOverlay').hidden && invMode !== 'news') setInv(true);
    if (!$('#bsLogOv').hidden) fillLog();
    requestAnimationFrame(() => { layout(); const imgs = [...document.querySelectorAll('#bs img')].filter(i => !i.complete); if (!imgs.length) { layout(); window.__bsReady = true; return; }
      let n = imgs.length; const done = () => { if (--n <= 0) { layout(); window.__bsReady = true; } };
      imgs.forEach(i => { i.addEventListener('load', done); i.addEventListener('error', done); }); });
  }

  window.BigScreen = { sync, setOn, get on() { return on; }, get loc() { return bsLoc; } };

  function boot() {
    enterBtn();
    hookToasts();
    setViewport(false);
    if (wantOn()) setOn(true);
    if (/[?&]bslog=1/.test(location.search)) setLog(true);
    if (/[?&]bsinv=1/.test(location.search)) setInv(true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
// v12: зима на большом экране — снег поверх сцены, без листопада и летних флагов
(function () {
  let cv = null, flakes = [], raf = 0, last = 0, wasOn = false;
  const WF = /[?&]winter=1/.test(location.search); function on() { const P = window.__panel, st = P && P.state, wn = st && st.ref && st.ref.wn; if ((document.getElementById('bs') || {}).dataset && document.getElementById('bs').dataset.view === 'dungeon') return false; /* 6.12r: в подземелье снега нет */ return WF || !!(wn && wn.on); }
  function ensure() { const sc = document.getElementById('bsScene'); if (!sc) return null; if (!cv || cv.parentNode !== sc) { cv = document.createElement('canvas'); cv.id = 'bsSnow'; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:5'; sc.appendChild(cv); } return cv; }
  function tick(t) { raf = 0; const c = ensure(); if (!c || !on()) { if (c) c.getContext('2d').clearRect(0, 0, c.width, c.height); return; }
    if (t - last < (window.__LITE9 ? 66 : 40) || document.hidden) { raf = requestAnimationFrame(tick); return; } const dt = last ? Math.min(0.1, (t - last) / 1000) : 0.04; last = t;
    const q9 = window.__LITE9 ? 0.5 : 1, W = c.clientWidth, H = c.clientHeight; if (!W || !H) { raf = requestAnimationFrame(tick); return; } if (c.width !== Math.round(W * q9) || c.height !== Math.round(H * q9)) { c.width = Math.round(W * q9); c.height = Math.round(H * q9); } /* 14.12: на телефоне снег в половинном разрешении */
    const n = Math.round(W * H / 9000); while (flakes.length < n) flakes.push({ x: Math.random() * W, y: Math.random() * H, r: 0.8 + Math.random() * 2.2, v: 18 + Math.random() * 40, w: Math.random() * 6.28 }); flakes.length = Math.min(flakes.length, n);
    const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(q9, 0, 0, q9, 0, 0); g.fillStyle = 'rgba(255,255,255,.85)';
    for (const f of flakes) { f.y += f.v * dt; f.w += dt; f.x += Math.sin(f.w) * 12 * dt; if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; } if (f.x < -4) f.x = W + 4; if (f.x > W + 4) f.x = -4; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.29); g.fill(); }
    raf = requestAnimationFrame(tick); }
  setInterval(() => { const o = on(); if (o !== wasOn) { wasOn = o; try { const C0 = window.CONFIG = window.CONFIG || {}; const L = C0.live = C0.live || {}; L.off = (L.off || []).filter(k => k !== 'leaves' && k !== 'flags').concat(o ? ['leaves', 'flags'] : []); } catch (e) {} }
    if (o && !raf) raf = requestAnimationFrame(tick);
    // Древень-ёлка в лагере (пока он в лагере: ref.wn.intro)
    try { const P = window.__panel, wn = P && P.state && P.state.ref && P.state.ref.wn, sc = document.getElementById('bsScene'), bs = document.getElementById('bs'); let im = document.getElementById('bsTreant');
      const dance = !!(o && ((wn && +wn.dc > 0) || window.__horDemo)); // 27.11: хоровод — Древень на городской площади
      const show = !!(o && (WF || (wn && wn.intro)) && sc && bs && bs.dataset.view === 'camp' && !dance);
      let im2 = document.getElementById('bsTreantD'); const showD = !!(dance && sc && bs && bs.dataset.view === 'town');
      if (showD && !im2) { im2 = document.createElement('img'); im2.id = 'bsTreantD'; im2.src = 'img/winter/treant_happy.png?v=2'; im2.alt = 'Древень'; im2.style.cssText = 'position:absolute;left:1290px;top:1084px;height:484px;transform:translate(-50%,-100%);pointer-events:none;z-index:1085;filter:drop-shadow(0 6px 8px rgba(0,0,0,.45));animation:bsTrBob 1.6s ease-in-out infinite'; if (!document.getElementById('bsTrBobCss')) { const st = document.createElement('style'); st.id = 'bsTrBobCss'; st.textContent = '@keyframes bsTrBob{50%{transform:translate(-50%,-100%) translateY(-6px) rotate(1.5deg)}}'; document.head.appendChild(st); } (document.getElementById('bsActors') || sc).appendChild(im2); } // 27.11: в слое героев — кто сзади круга, уходит за Древня
      if (im2) im2.style.display = showD ? '' : 'none';
      if (show && !im) { im = document.createElement('img'); im.id = 'bsTreant'; im.src = 'img/winter/treant.png?v=w1'; im.alt = 'Древень'; im.style.cssText = 'position:absolute;left:93.2%;top:62.5%;height:30.5%;transform:translate(-50%,-100%);pointer-events:none;z-index:3;filter:drop-shadow(0 6px 8px rgba(0,0,0,.45))'; sc.appendChild(im); }
      if (im) im.style.display = show ? '' : 'none';
      { const stg = Math.max(0, Math.min(5, +(wn && wn.st) || 0)); // 27.11: Древень по этапам украшения — отдельные картинки (Grok)
        if (im) { const u = stg ? `img/winter/treant_s${stg}.png?v=2` : 'img/winter/treant.png?v=w1'; if (im.dataset.u !== u) { im.dataset.u = u; im.src = u; } }
        if (im2) { const u2 = `img/winter/treant_h${stg}.png?v=2`; if (im2.dataset.u !== u2) { im2.dataset.u = u2; im2.src = u2; } } }
      if (im && wn) im.title = `Древень · наряжен ${wn.st}/5`; } catch (e) {} }, 1000);
})();

(function () { const st = document.createElement('style'); st.textContent = '#bs.phone-p .actionbar button .sub{white-space:normal!important;display:-webkit-box!important;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.1;padding:0 2px;text-overflow:clip!important;max-width:100%!important;text-align:center}#bs.phone-p .actionbar button .lbl{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'; document.head.appendChild(st); })(); // 27.11: подписи на телефоне в 2 строки, не вылезают за кнопку
/* 6.12x: отдельная кнопка «В лагерь» в карточке героя — с любого экрана, не в панели локации */
setInterval(() => { try { const bs = document.getElementById('bs'), u = document.getElementById('bsUnit'); if (!bs || !u) return; const P = window.__panel, st = P && P.state, me = st && st.me;
  const loc = bs.dataset.view || '', show = !!(me && me.n) && !/^(camp|dungeon|boss)$/.test(loc) && !bs.hidden; let b = document.getElementById('bsCampGo');
  if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'bsCampGo'; b.textContent = '🔥 В лагерь'; b.title = 'отправить героя к костру восстанавливаться';
    if (!document.getElementById('bsCampGoCss')) { const c = document.createElement('style'); c.id = 'bsCampGoCss'; c.textContent = '#bs #bsCampGo{display:inline-block!important;width:auto!important;height:auto!important;min-height:0!important;margin:6px 0 0!important;padding:3px 10px!important;border-radius:999px!important;border:1px solid #c99b4a!important;background:linear-gradient(#7a4b22,#5a3416)!important;color:#fff!important;font:600 12px/1.3 Rubik,system-ui,sans-serif!important;box-shadow:none!important;cursor:pointer}#bs #bsCampGo[hidden]{display:none!important}'; document.head.appendChild(c); }
    ['pointerdown', 'mousedown', 'touchstart'].forEach(ev => b.addEventListener(ev, e => e.stopPropagation())); /* 6.12: карточку героя не открываем */ b.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); if (b.disabled) return; b.disabled = true; b.textContent = '…'; try { if (window.PanelActions) PanelActions.fire('купить', 'лагерь', 'В лагерь'); } catch (e) {} setTimeout(() => { b.disabled = false; b.textContent = '🔥 В лагерь'; }, 2500); }); }
  const host = u.querySelector('.unit-main') || u; if (b.parentElement !== host) host.appendChild(b); b.hidden = !show; } catch (e) {} }, 700);
/* 6.12z: общий котёл — плашка сверху в лагере, как в OBS */
setInterval(() => { try { const bs = document.getElementById('bs'); if (!bs) return; const P = window.__panel, st = P && P.state, pot = st && st.ref && st.ref.pot; let el = document.getElementById('bsPot');
  const show = !!pot && !bs.hidden && (bs.dataset.view || '') === 'camp';
  if (!el) { el = document.createElement('div'); el.id = 'bsPot'; el.style.cssText = 'position:absolute;left:50%;top:150px;transform:translateX(-50%);z-index:5;background:rgba(30,18,10,.85);border:2px solid #c99b4a;border-radius:14px;padding:6px 16px;text-align:center;pointer-events:none;font:600 15px Rubik,system-ui,sans-serif;color:#ffd27a;white-space:nowrap;font-variant-numeric:tabular-nums;min-width:440px'; bs.appendChild(el); }
  el.hidden = !show; if (!show) return; const L = Math.max(0, Math.ceil((pot[1] - Date.now()) / 1000));
  { const ph = bs.classList.contains('phone-p'), u9 = document.getElementById('bsUnit'); let top = 150; /* 9.12: на телефоне — под карточкой героя, не поверх неё */
    if (ph && u9 && !u9.hidden) { const r = u9.getBoundingClientRect(), r0 = bs.getBoundingClientRect(); if (r.height) top = Math.max(top, Math.round(r.bottom - r0.top + 8)); }
    el.style.top = top + 'px'; el.style.minWidth = ph ? '0' : '440px'; el.style.maxWidth = ph ? '94vw' : ''; el.style.whiteSpace = ph ? 'normal' : 'nowrap'; el.style.fontSize = ph ? '13px' : '15px'; el.style.padding = ph ? '4px 10px' : '6px 16px'; }
  const tm9 = Math.floor(L / 60) + ':' + String(L % 60).padStart(2, '0'), h = bs.classList.contains('phone-p') ? '🍲 Котёл · ' + pot[0] + ' в котле · ' + tm9 + '<div style="font-weight:500;font-size:12px;color:#f3e6c8">+' + pot[2] + '% урона и HP на ' + pot[3] + ' волн</div>' : '🍲 Общий котёл · ' + pot[0] + ' в котле · <span style="display:inline-block;min-width:2.6em;text-align:left">' + Math.floor(L / 60) + ':' + String(L % 60).padStart(2, '0') + '</span>' + '<div style="font-weight:500;font-size:13px;color:#f3e6c8">бафф сейчас: +' + pot[2] + '% урона и HP на ' + pot[3] + ' волн · кнопка «Котёл»</div>';
  if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; } } catch (e) {} }, 500);
