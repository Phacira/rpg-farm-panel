// 29.11: «Набег эльфов» — две мини-игры уборки поверх пульта: «Найди вещи» (поиск в палатке) и «Лови вещи» (корзинка).
// Игра шлёт в снимке героя el: { g: 'hog'|'catch', tok, left } — когда эльфы набедокурили и герою можно убирать. Итог → «!уборка <очки> <tok>».
// Предпросмотр: ?elf=hog или ?elf=catch (&tent=voin|kuhnya|masterskaya|mag).
(function () {
  const TENTS = {"voin":{"t":"Палатка воина","i":[["korona","Корона",[680,470,840,580]],["shar","Снежный шар",[700,664,782,752]],["trost","Леденцовая трость",[490,654,665,850]],["sapog","Сапог",[345,704,572,900]],["varezhka","Варежка",[630,829,770,955]],["chasy","Песочные часы",[1056,554,1150,720]],["skripka","Скрипка",[1196,604,1432,765]],["kukla","Кукла",[896,664,1112,860]],["perchatka","Латная перчатка",[1226,844,1396,985]],["kolokol","Колокольчик",[1436,839,1546,975]],["kluch","Ключ",[1161,904,1228,990]],["ptica","Синяя птица",[500,255,585,325]],["buben","Бубен",[455,415,565,525]],["sani","Сани",[1400,325,1630,560]],["rog","Рог",[1160,455,1255,525]]]},"kuhnya":{"t":"Кухня","i":[["domik","Пряничный домик",[510,345,656,478]],["grib","Гриб",[712,375,795,465]],["limon","Лимон",[705,440,756,486]],["yabloko","Яблоко",[655,412,716,470]],["syr","Сыр",[815,385,965,462]],["pirog","Пирог",[780,679,966,775]],["ryba","Рыба",[790,500,960,610]],["skovoroda","Сковорода",[1151,584,1446,714]],["skalka","Скалка",[1101,714,1446,860]],["yaico","Яйцо",[1231,919,1306,984]],["med","Мёд",[1461,784,1616,955]],["kotel","Котёл",[290,529,550,705]],["solonka","Солонка",[720,709,762,765]]]},"masterskaya":{"t":"Мастерская","i":[["pila","Пила",[380,185,580,365]],["nakovalnya","Наковальня",[220,385,535,505]],["maslenka","Маслёнка",[1236,365,1370,495]],["lupa","Лупа",[620,769,862,900]],["molotok","Молоток",[350,814,500,915]],["shesterenka","Шестерёнка",[440,584,600,705]],["yula","Юла",[1051,564,1152,655]],["pugovica","Пуговица",[1211,564,1282,625]],["naperstok","Напёрсток",[1296,609,1356,680]],["shelkunchik","Щелкунчик",[1371,504,1452,635]],["karmchasy","Карманные часы",[1401,649,1496,715]],["zamok","Замок",[1096,664,1196,765]],["ochki","Очки",[1226,709,1456,795]],["pero","Перо",[971,759,1206,870]],["kompas","Компас",[941,814,1096,930]],["santimetr","Сантиметр",[1186,839,1551,985]],["katushka","Катушка ниток",[990,460,1050,552]]]},"mag":{"t":"Палатка мага","i":[["shar","Хрустальный шар",[455,235,616,395]],["truba","Подзорная труба",[730,185,900,420]],["kolokol","Колокольчик",[1043,70,1130,165]],["shlyapa","Шляпа мага",[1225,30,1490,245]],["sova","Сова",[1430,195,1530,345]],["chasy","Песочные часы",[1070,280,1176,480]],["kot","Кот",[1210,360,1300,510]],["yaico","Яйцо дракона",[1355,400,1495,560]],["mukhomor","Мухомор",[250,574,360,680]],["taro","Карта таро",[685,719,872,850]],["palochka","Волшебная палочка",[370,759,675,950]],["stupka","Ступка",[700,519,896,655]],["lyagushka","Лягушка",[896,604,1021,705]],["amulet","Амулет",[1051,544,1131,655]],["pero","Перо",[996,669,1206,865]],["cherep","Свеча-череп",[1201,564,1396,885]],["magnit","Магнит",[1531,524,1676,635]],["fonar","Синий фонарь",[1441,649,1596,935]],["snezhinka","Снежинка",[1606,794,1741,935]],["svitok","Свиток с печатью",[926,834,1231,1000]]]}};
  const IMG = 'test/img/elf/', Q = new URLSearchParams(location.search);
  const CAT = { food: { n: 'ЕДУ', i: ['ic/pryanik.png', 'veg/carrot.png', 'veg/tomato.png', 'veg/pumpkin.png', 'veg/cucumber.png', 'veg/eggplant.png'] },
    toys: { n: 'ИГРУШКИ', i: ['winter/deco_zvezda.png', 'winter/deco_snezh.png', 'winter/deco_mish.png', 'winter/deco_venok.png', '../test/img/elf/kolpak.png', 'winter/deco_roga.png'] },
    pots: { n: 'ЗЕЛЬЯ', i: ['ic/pot_red.png', 'ic/pot_blue.png', 'ic/pot_green.png', 'ic/pot_purple.png', 'ic/pot_gold.png'] },
    gear: { n: 'СНАРЯЖЕНИЕ', i: ['ic/w1.png', 'ic/w2.png', 'ic/w3.png', 'ic/a1.png', 'ic/a2.png', 'ic/a3.png'] } };
  const CSS = `#elfOv{position:fixed;inset:0;z-index:2147483500;background:radial-gradient(ellipse at 50% 20%,#2a1d14,#0e0906 75%);color:#f3e6c8;font:600 15px Rubik,system-ui,sans-serif;display:none;flex-direction:column;user-select:none;-webkit-user-select:none;touch-action:none}
#elfOv.on{display:flex}#elfOv .top{display:flex;align-items:center;gap:10px;padding:10px 14px;background:linear-gradient(#3a2512,#24160a);border-bottom:2px solid #8a6428}
#elfOv .top b{font:700 19px Georgia,serif;color:#ffd26a;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#elfOv .pill{background:#2a1a0c;border:1px solid #8a6428;border-radius:14px;padding:3px 10px;white-space:nowrap}
#elfOv .x{background:none;border:0;color:#cdb98e;font-size:26px;cursor:pointer;line-height:1}
#elfOv .sc{position:relative;flex:1;overflow:auto;touch-action:pan-x pan-y;-webkit-overflow-scrolling:touch;background:#000}#elfOv .sc img.bg{display:block;height:100%;width:auto;max-width:none;image-rendering:auto}
#elfOv .sc .hit{position:absolute;border-radius:50%;border:3px solid #7fff7a;box-shadow:0 0 14px #7fff7a;pointer-events:none;animation:elfPop .5s}
#elfOv .sc .miss{position:absolute;font:900 20px Georgia,serif;color:#ff8a7a;text-shadow:0 2px 0 #000;pointer-events:none;animation:elfUp .8s forwards}
#elfOv .sc .glow{position:absolute;border-radius:50%;pointer-events:none;box-shadow:0 0 0 3px #ffe08a,0 0 30px 10px rgba(255,224,138,.7);animation:elfBl .5s 3}
@keyframes elfPop{from{transform:scale(1.6);opacity:0}}@keyframes elfUp{to{transform:translateY(-40px);opacity:0}}@keyframes elfBl{50%{opacity:.2}}
#elfOv .list{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:8px 10px;background:#1b120a;border-top:2px solid #8a6428}
#elfOv .li{text-align:center;padding:7px 4px;border-radius:9px;background:#2a1a0c;border:1px solid #6a4a20;font-size:14px}#elfOv .li.ok{opacity:.4;text-decoration:line-through;border-color:#4a8a3a}
#elfOv .bar{display:flex;gap:8px;align-items:center;padding:0 10px 10px;background:#1b120a}#elfOv .bar small{flex:1;color:#cdb98e;font-weight:400}
#elfOv button.b{border-radius:10px;border:1.5px solid #c99b4a;background:linear-gradient(#5a3a20,#3a2414);color:#ffe9b0;font:600 14px Rubik,system-ui,sans-serif;padding:8px 12px;cursor:pointer}#elfOv button.b:disabled{opacity:.4}
#elfOv .sky{position:relative;flex:1;overflow:hidden;background:linear-gradient(#141d36,#2a2f55 55%,#c9d3ea 92%,#eef2fa);touch-action:none}
#elfOv .goal{position:absolute;left:10px;right:10px;top:10px;display:flex;justify-content:space-between;align-items:center;background:rgba(20,12,4,.82);border:2px solid #c9a45a;border-radius:12px;padding:6px 12px;z-index:3}
#elfOv .goal img{height:28px;vertical-align:middle;image-rendering:pixelated}#elfOv .goal .g{font-size:16px}#elfOv .goal .g b{color:#9dff8a}
#elfOv .lives{position:absolute;right:14px;top:64px;font-size:20px;z-index:3}#elfOv .cmb{position:absolute;left:14px;top:60px;font:900 22px Georgia,serif;color:#ffcf4a;text-shadow:0 2px 0 #4a2a00;z-index:3}
#elfOv canvas{position:absolute;inset:0;width:100%;height:100%}
#elfOv .end{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(10,6,2,.75);z-index:9}#elfOv .end.on{display:flex}
#elfOv .end .card{width:min(320px,90vw);background:#24160a;border:2px solid #c99b4a;border-radius:16px;padding:18px;text-align:center;display:flex;flex-direction:column;gap:10px;align-items:center}
#elfOv .end .card img{height:110px;image-rendering:pixelated}#elfOv .end .big{font:900 40px Georgia,serif;color:#ffd04a;text-shadow:0 2px 0 #4a2a00}`;
  let ov, mode = '', tok = '', raf = 0, T0 = 0, LIM = 0, score = 0, done = false, sent = false;
  const $ = s => ov.querySelector(s);
  function el() { if (ov) return ov; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    ov = document.createElement('div'); ov.id = 'elfOv'; document.body.appendChild(ov); return ov; }
  const rnd = a => a[Math.floor(Math.random() * a.length)], shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, '0')}`;
  function close() { cancelAnimationFrame(raf); if (ov) { ov.classList.remove('on'); ov.innerHTML = ''; } document.body.classList.remove('elf-open'); mode = ''; }
  function finish(why) { if (done) return; done = true; cancelAnimationFrame(raf); score = Math.max(0, Math.round(score));
    const e = $('.end'); e.querySelector('.big').textContent = score; e.querySelector('.why').textContent = why; e.classList.add('on');
    if (!sent && tok) { sent = true; try { if (window.PanelActions) PanelActions.fire('купить', `уборка ${score} ${tok}`, 'Уборка'); } catch (x) {} } }
  const END = `<div class="end"><div class="card"><img src="${IMG}elf_2.png" alt=""><div class="why"></div><div>очки за уборку</div><div class="big">0</div><button class="b" data-x>Готово</button></div></div>`;
  // ---------- «Найди вещи» ----------
  function hog(tent) {
    const k = TENTS[tent] ? tent : rnd(Object.keys(TENTS)), T = TENTS[k], pick = shuf(T.i).slice(0, 6), found = new Set(); let hint = 1, missT = 0;
    LIM = 90; score = 0;
    ov.innerHTML = `<div class="top"><b>🧝 ${T.t}: найди вещи</b><span class="pill" id="eT">${fmt(LIM)}</span><button class="x" data-x>×</button></div>
<div class="sc" id="eSc"><img class="bg" src="${IMG}tent_${k}.webp" draggable="false" alt=""></div>
<div class="list">${pick.map((p, i) => `<div class="li" data-i="${i}">${p[1]}</div>`).join('')}</div>
<div class="bar"><small id="eS">Эльфы всё перевернули! Найди и нажми.</small><button class="b" id="eH">💡 Подсказка</button></div>${END}`;
    const sc = $('#eSc'), im = sc.querySelector('img'), K = () => im.clientHeight / 1008;
    im.onload = () => { sc.scrollLeft = (im.clientWidth - sc.clientWidth) / 2; };
    let down = null;
    sc.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
    sc.addEventListener('pointerup', e => { if (done || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 10) return; down = null;
      if (performance.now() < missT) return;
      const r = im.getBoundingClientRect(), k = K(), x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k, pad = 10;
      const i = pick.findIndex((p, j) => !found.has(j) && x >= p[2][0] - pad && x <= p[2][2] + pad && y >= p[2][1] - pad && y <= p[2][3] + pad);
      if (i < 0) { const m = document.createElement('div'); m.className = 'miss'; m.textContent = 'мимо'; m.style.left = (e.clientX - r.left - 20) + 'px'; m.style.top = (e.clientY - r.top - 20) + 'px'; sc.appendChild(m); setTimeout(() => m.remove(), 800); T0 -= 2000; missT = performance.now() + 400; return; }
      found.add(i); const b = pick[i][2], left = LIM - (performance.now() - T0) / 1000; score += 15 + Math.max(0, Math.round(left / 6)) - (pick[i].h ? 8 : 0);
      const c = document.createElement('div'); c.className = 'hit'; const w = (b[2] - b[0]) * k, h = (b[3] - b[1]) * k, s = Math.max(w, h) + 16;
      Object.assign(c.style, { left: (b[0] * k + w / 2 - s / 2) + 'px', top: (b[1] * k + h / 2 - s / 2) + 'px', width: s + 'px', height: s + 'px' }); sc.appendChild(c);
      $(`.li[data-i="${i}"]`).classList.add('ok'); $('#eS').textContent = `Найдено ${found.size} из ${pick.length} · ${Math.round(score)} очков`;
      if (found.size === pick.length) { score += Math.round(left); finish('Всё нашёл! Эльфы посрамлены.'); } });
    $('#eH').onclick = () => { if (!hint || done) return; hint = 0; $('#eH').disabled = true; const i = pick.findIndex((p, j) => !found.has(j)); if (i < 0) return; pick[i].h = 1;
      const b = pick[i][2], k = K(), g = document.createElement('div'); g.className = 'glow'; const w = (b[2] - b[0]) * k, h = (b[3] - b[1]) * k, s = Math.max(w, h) * 2.2;
      Object.assign(g.style, { left: (b[0] * k + w / 2 - s / 2) + 'px', top: (b[1] * k + h / 2 - s / 2) + 'px', width: s + 'px', height: s + 'px' }); sc.appendChild(g); setTimeout(() => g.remove(), 1600);
      sc.scrollTo({ left: b[0] * k + w / 2 - sc.clientWidth / 2, behavior: 'smooth' }); };
    const tick = () => { const left = LIM - (performance.now() - T0) / 1000; $('#eT').textContent = fmt(left); if (left <= 0) return finish(`Время вышло: найдено ${found.size} из ${pick.length}`); raf = requestAnimationFrame(tick); };
    T0 = performance.now(); raf = requestAnimationFrame(tick);
  }
  // ---------- «Лови вещи» ----------
  function cat() {
    LIM = 45; score = 0; let lives = 3, streak = 0, goal = '', goalT = 0, spawnT = 0, bx = 0.5, last = 0; const F = [], P = [], imgs = {};
    const cats = Object.keys(CAT), ld = s => imgs[s] || (imgs[s] = Object.assign(new Image(), { src: 'img/' + s }));
    const elfI = [1, 2].map(j => Object.assign(new Image(), { src: `${IMG}elf_${j}.png` })), bI = Object.assign(new Image(), { src: IMG + 'basket.png' });
    ov.innerHTML = `<div class="top"><b>🧺 Лови вещи</b><span class="pill" id="eT">${fmt(LIM)}</span><button class="x" data-x>×</button></div>
<div class="sky" id="eSky"><canvas id="eC"></canvas><div class="goal"><span class="g" id="eG"></span><span id="eP">⭐ 0</span></div><div class="lives" id="eL">❤️❤️❤️</div><div class="cmb" id="eK"></div></div>${END}`;
    const sky = $('#eSky'), cv = $('#eC'), g = cv.getContext('2d');
    const size = () => { const r = sky.getBoundingClientRect(), d = devicePixelRatio || 1; cv.width = r.width * d; cv.height = r.height * d; g.setTransform(d, 0, 0, d, 0, 0); return r; };
    let R = size(); addEventListener('resize', () => { if (mode === 'catch') R = size(); });
    // 30.11: корзинка шустрее — палец двигает её в 1.8 раза быстрее (не надо водить через весь экран); мышь — как раньше, под курсором
    let px = null; const cl = v => Math.min(1, Math.max(0, v));
    const mv = e => { const r = sky.getBoundingClientRect(); if (e.pointerType === 'mouse') { bx = cl((e.clientX - r.left) / r.width); return; } if (px == null) { px = e.clientX; return; } bx = cl(bx + (e.clientX - px) / r.width * 1.8); px = e.clientX; };
    sky.addEventListener('pointermove', mv); sky.addEventListener('pointerdown', e => { px = null; mv(e); }); sky.addEventListener('pointerup', () => { px = null; }); sky.addEventListener('pointercancel', () => { px = null; });
    addEventListener('keydown', e => { if (mode !== 'catch') return; if (e.key === 'ArrowLeft') bx = Math.max(0, bx - 0.1); if (e.key === 'ArrowRight') bx = Math.min(1, bx + 0.1); });
    const setGoal = () => { goal = rnd(cats.filter(c => c !== goal)); goalT = 15; $('#eG').innerHTML = `Лови только <img src="img/${CAT[goal].i[0]}" alt=""> <b>${CAT[goal].n}</b>`; };
    setGoal(); let elfX = 0.5, elfV = 0.25, elfLaugh = 0;
    const frame = t => { const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t; const el = (t - T0) / 1000, left = LIM - el; if (done) return;
      if (left <= 0) return finish('Время вышло!'); $('#eT').textContent = fmt(left);
      goalT -= dt; if (goalT <= 0) setGoal();
      const W = R.width, H = R.height, sp = 1 + el / 30; elfX += elfV * dt * sp; if (elfX < 0.15) { elfX = 0.15; elfV = Math.abs(elfV); } else if (elfX > 0.85) { elfX = 0.85; elfV = -Math.abs(elfV); } /* 14.12: эльф застревал у края и кидал вещи за экран */ elfLaugh = Math.max(0, elfLaugh - dt);
      spawnT -= dt; if (spawnT <= 0) { spawnT = Math.max(0.35, 0.95 - el / 70); const good = Math.random() < 0.45, c = good ? goal : rnd(cats.filter(x => x !== goal));
        F.push({ x: elfX * W, y: 180, vx: (Math.random() - 0.5) * 60, vy: 40, c, s: rnd(CAT[c].i), r: (Math.random() - 0.5) * 2, a: 0 }); }
      const by = H - 70, bw = Math.min(112, W * 0.27), bxx = bw / 2 + bx * (W - bw);
      g.clearRect(0, 0, W, H);
      for (let i = F.length - 1; i >= 0; i--) { const f = F[i]; f.vy += 260 * sp * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.a += f.r * dt; { const m9 = Math.min(112, W * 0.27) / 2; if (f.x < m9) { f.x = m9; f.vx = Math.abs(f.vx); } else if (f.x > W - m9) { f.x = W - m9; f.vx = -Math.abs(f.vx); } } /* 14.12: вещи не улетают туда, куда корзинка не достаёт */
        if (f.y > by - 10 && f.y < by + 20 && Math.abs(f.x - bxx) < bw / 2) { F.splice(i, 1);
          if (f.c === goal) { streak++; const m = 1 + Math.floor(streak / 5) * 0.5; score += 10 * m; P.push({ x: f.x, y: by - 30, t: 0.8, s: '+' + Math.round(10 * m), c: '#9dff8a' }); }
          else { streak = 0; lives--; elfLaugh = 1.2; P.push({ x: f.x, y: by - 30, t: 0.8, s: 'не то!', c: '#ff8a7a' }); $('#eL').textContent = '❤️'.repeat(Math.max(0, lives)) + '🤍'.repeat(3 - Math.max(0, lives)); if (lives <= 0) { draw(); return finish('Корзинка полна чужого добра!'); } }
          continue; }
        if (f.y > H + 40) { if (f.c === goal) streak = 0; F.splice(i, 1); } }
      $('#eP').textContent = '⭐ ' + Math.round(score); $('#eK').textContent = streak >= 5 ? `×${1 + Math.floor(streak / 5) * 0.5} комбо` : '';
      function draw() { g.imageSmoothingEnabled = false;
        const ei = elfI[elfLaugh > 0 ? 1 : 0]; if (ei.complete && ei.naturalWidth) { const h = 84, w = h * ei.naturalWidth / ei.naturalHeight; g.save(); g.translate(elfX * W, 150); if (elfV < 0) g.scale(-1, 1); g.drawImage(ei, -w / 2, -h / 2 + 4, w, h); g.restore(); }
        for (const f of F) { const im = ld(f.s); if (!im.complete || !im.naturalWidth) continue; const h = 46, w = h * im.naturalWidth / im.naturalHeight; g.save(); g.translate(f.x, f.y); g.rotate(f.a); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); }
        if (bI.complete && bI.naturalWidth) { const h = bw * bI.naturalHeight / bI.naturalWidth; g.drawImage(bI, bxx - bw / 2, by + 40 - h, bw, h); }
        g.font = '900 22px Georgia,serif'; g.textAlign = 'center'; for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t -= dt; p.y -= 40 * dt; if (p.t <= 0) { P.splice(i, 1); continue; } g.globalAlpha = Math.min(1, p.t * 2); g.lineWidth = 4; g.strokeStyle = '#000'; g.strokeText(p.s, p.x, p.y); g.fillStyle = p.c; g.fillText(p.s, p.x, p.y); g.globalAlpha = 1; } }
      draw(); raf = requestAnimationFrame(frame); };
    T0 = performance.now(); raf = requestAnimationFrame(frame);
  }
  function open(o) { o = o || {}; if (document.body.classList.contains('fishing') && !(o._w > 120)) { o._w = (o._w || 0) + 1; return setTimeout(() => open(o), 500); } /* 1.12: сначала доловить рыбу */ el(); cancelAnimationFrame(raf); done = false; sent = false; tok = o.tok || ''; mode = o.g === 'catch' ? 'catch' : 'hog';
    ov.classList.add('on'); document.body.classList.add('elf-open'); if (mode === 'catch') cat(); else hog(o.tent);
    ov.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { if (!done && tok && score > 0) finish('Уборка прервана'); close(); });
    ov.addEventListener('click', e => { if (e.target.matches('.end [data-x]')) close(); }); }
  window.ElfGames = { open, close, tents: TENTS };
  if (Q.get('elf')) addEventListener('load', () => open({ g: Q.get('elf'), tent: Q.get('tent') }));
})();
