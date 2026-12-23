// 8.12: «новое» у торговца — личная отметка «прочитано» (в браузере зрителя), а не на весь день
window.__stNew = st => { if (!st || !st.nw) return 0; try { return localStorage.getItem('rpg_stseen') === st.who + ':' + st.nw ? 0 : st.nw; } catch (e) { return st.nw; } };
window.__stSeen = st => { try { if (st && st.nw) localStorage.setItem('rpg_stseen', st.who + ':' + st.nw); } catch (e) { } try { const b = document.querySelector('#bsMerch, .mc-man'); document.querySelectorAll('[data-sig]').forEach(x => { if (x.querySelector && x.querySelector('.mc-man')) x.dataset.sig = ''; }); } catch (e) { } };
/* v42repair: repair action buttons */
// Пульт зрителя, шаг 3 (v7panel3): кнопки-действия. Кнопка → relay → игра выполняет то же, что чат-команда от ВАШЕГО ника (ник relay берёт из Twitch-токена).
// Ответа в чат нет: результат или ошибка показываются здесь, под кнопками.
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SLOT_RU = { weapon: 'оружие', armor: 'броня', offhand: 'щит', trinket: 'амулет' , ring1: 'кольцо', ring2: 'кольцо'};
  const REWARD = 'нужен ход от награды канала';
  const HAIR_AVAILABLE = false; // v7panel10: true — включить кнопку «Парикмахер» (или игра включит сама через ref.hairOn)
  const HAIR_OFF_TEXT = 'Цирюльника пока нет на месте';
  let seq = 0; const pend = {}; let results = [];
  // Каждая кнопка: [иконка, подпись, команда, аргумент|функция-выбор, подсказка, подтверждение?]
  // pick(ctx) → [{label, arg, sub, confirm, dis}] — выбор аргумента в окне
  // бета нового вида может поправить кнопки (window.__betaDefs); на обычном сайте хука нет — всё как было
  function defs(ctx) { const D = defs0(ctx); if (window.__betaDefs) try { window.__betaDefs(D, ctx); } catch (e) { } return D; }
  function defs0(ctx) {
    const me = ctx.me, ref = ctx.ref || {}, gold = me ? me.gold : 0; window.__lastMe = me; window.__lastRef = ref; // 4.12: для окна коллекций с большого экрана
    const eqWorn = id => !!(me && me.eqOn && Object.values(me.eqOn).includes(id)); // v49.8: надето в любом слоте
    // v7panel18: вклад — выбор «Золото» или «Материалы» (материал → количество из сумки или докупить золотом по ref.matP)
    const MN = {}; (ref.mats || []).forEach(([id, n, ic]) => MN[id] = [n, ic]); const mtn = id => (MN[id] || [id])[0], mti = id => id === 'iron' ? '' : (MN[id] || [, ''])[1] || ''; // v7panel20 п.7: у железа вместо цепей — слиток (картинкой на карточке), в текстовых списках без значка
    const bldPick = loc => (ref.bld || []).filter(b => !loc || b[5] === loc).map(([id, name, lv, max, need, , eff, nextEff, ml, eff1, nextEff1, v2]) => { ml = ml || {};
      const now = eff1 || eff || '', nxt = nextEff1 || nextEff || '', fxOn = +(ref.px || 0) >= 497;
      // v49.8 (макет, ждёт «да»): плитка — только название, уровень и остаток; подробности (что даёт сейчас / что даст / сколько осталось / что есть у вас) — в следующем окне
      const info = (top) => ({ note: 1, label: '', lines: [[`Сейчас (ур. ${lv} из ${max})`, now || '—'], ...(top ? [['Дальше', 'это максимальный уровень', 'mx']] : [[`Ур. ${lv + 1} даст`, nxt || '—', 'nx']]), ...(top ? [] : [['Осталось оплатить', leftTxt()], ['У вас', haveTxt()]])] });
      const mlist0 = Object.entries(ml), leftTxt = () => [need ? need + ' з' : ''].concat(mlist0.map(([m, n]) => `${mtn(m)} ${n}`)).filter(Boolean).join(', ') || 'всё собрано',
        haveTxt = () => [`${gold} з`].concat(mlist0.map(([m]) => `${mtn(m)} ${me && me.mt ? +me.mt[m] || 0 : 0}`)).join(', ');
      // fix: постройка на стройке — плитка открывается (видно текущие бонусы), но кнопки вклада неактивны
      const bd = v2 && v2.build ? v2.build : null;
      if (bd) { const k = +bd.left || 0, sw = k % 10 === 1 && k % 100 !== 11 ? 'стрим' : k % 10 >= 2 && k % 10 <= 4 && (k % 100 < 10 || k % 100 >= 20) ? 'стрима' : 'стримов', why = `идёт стройка до ур. ${bd.lv} — вкладывать пока нельзя`;
        return { label: `${name} · 🔨 строится`, sub: `ур. ${lv} → ${bd.lv}: ещё ${k} ${sw}`,
          next: [{ note: 1, label: '', lines: [[`Сейчас (ур. ${lv} из ${max})`, now || '—'], ['🔨 Стройка', `до ур. ${bd.lv}: ещё ${k} ${sw}. Вклад откроется, когда стройка закончится`, 'mx'], [`Ур. ${bd.lv} даст`, nxt || '—', 'nx']] },
            { label: '💰 Золото', sub: why, dis: true }, { label: '🪵 Материалы', sub: why, dis: true }] }; }
      if (need == null) return fxOn ? { label: `${name} · ур. ${lv}/${max}`, sub: 'максимальный уровень', next: [info(true)] } : { label: `${name} (ур. ${lv}, максимум)`, sub: '', dis: true }; // v49.6: при px≥497 показываем, что даёт уровень; старая игра — как раньше
      const mlist = Object.entries(ml), left = [need ? need + ' з' : ''].concat(mlist.map(([m, n]) => `${mti(m)}${mtn(m)} ${n}`)).filter(Boolean).join(', ') || 'готово';
      const fx = fxOn ? `Ур. ${lv}/${max} · сейчас: ${now || '—'} · Улучшение: ${nxt || '—'} · ` : '';
      const put = Math.min(gold, need || 0); // v49.8: «всё» списывает не больше остатка до улучшения — показываем реальную сумму
      const goldOpts = [50, 100, 250, 'всё'].filter(a => a === 'всё' || a < need).map(a => a === 'всё'
        ? { label: gold >= need ? `Вложить ${need} з` : gold > 0 ? `Вложить ${gold} з (всё, что есть)` : `Вложить ${need} з`, sub: gold >= need ? `ровно столько осталось до улучшения · у вас ${gold} з` : gold > 0 ? `до улучшения не хватит ${need - gold} з · больше ${gold} з не спишется` : 'нет золота', arg: `${id} всё`, dis: put < 1, confirm: `Вложить ${put} золота в «${name}»? Спишется ровно ${put} з.` } /* v49.8: остаток до улучшения, считается на лету; больше остатка не списывается */
        : { label: `${a} золота`, arg: `${id} ${a}`, dis: gold < a, confirm: `Вложить ${a} золота в «${name}»?` });
      const matOpts = mlist.map(([m, n]) => { const have = me && me.mt ? +me.mt[m] || 0 : 0, k = Math.min(have, n), price = (ref.matP || {})[m] || 0, buy = n - k;
        return { label: `${mti(m)} ${mtn(m)}`, sub: `нужно ${n}, в сумке ${have}`, next: [1, 5, 10].filter(q => q < k).map(q => ({ label: `${mtn(m)}: ${q} из сумки`, arg: `${id} ${m} ${q}`, confirm: `Вложить ${mtn(m).toLowerCase()} ${q} шт. в «${name}»?` }))
          .concat(k ? [{ label: `${mtn(m)}: ${k} из сумки`, arg: `${id} ${m} ${k}`, confirm: `Вложить ${mtn(m).toLowerCase()} ${k} шт. в «${name}»?` }] : [])
          .concat(buy ? [{ label: `Докупить: ${mtn(m)} ${n}${k ? ` (${k} из сумки + ${buy})` : ''}`, sub: `${buy} × ${price} = ${buy * price} з`, dis: gold < buy * price, arg: `${id} ${m} ${n} золотом`, confirm: `Вложить ${mtn(m).toLowerCase()} ${n} шт. в «${name}», докупив ${buy} за ${buy * price} золота?` }] : []) }; });
      return { label: fxOn ? `${name} · ур. ${lv} → ${lv + 1}` : `${name} (ур. ${lv}→${lv + 1})`, sub: fxOn ? `осталось: ${left}` : `${fx}осталось: ${left}`,
        next: [...(fxOn ? [info(false)] : []), { label: '💰 Золото', sub: need ? `осталось ${need} з, у вас ${gold}` : 'золото собрано', dis: !need, next: goldOpts },
          { label: '🪵 Материалы', sub: mlist.length ? mlist.map(([m, n]) => `${mtn(m)} ${n}`).join(', ') : 'материалы не нужны', dis: !mlist.length, next: matOpts }] }; });
    // v7panel4 п.3: продажа — овощ, затем количество (1/5/10/все)
    const CPR = ref.cpr || {}, cpU = id => CPR[id] ? +CPR[id][0] || 0 : 0, cpF = id => CPR[id] ? +CPR[id][1] || 0 : 0, hasCp = !!ref.cpr; /* 11.12: цены овощей на рынке */
    const cpAll = (ref.crops || []).reduce((a, [id]) => a + (me && me.veg ? (+me.veg[id] || 0) : 0) * cpU(id), 0), fairAny = (ref.crops || []).some(([id]) => cpF(id) > 0);
    const crops = [{ label: 'Все овощи сразу', sub: hasCp && me && me.veg ? `≈ ${cpAll} з${fairAny ? ' + ярмарочная надбавка за выращенные сегодня' : ''}` : '', arg: 'всё', confirm: hasCp && me && me.veg ? `Продать ВСЕ овощи на рынке за ≈ ${cpAll} золота?` : 'Продать ВСЕ овощи на рынке?' }].concat((ref.crops || []).map(([id, n]) => { const have = me && me.veg ? (me.veg[id] || 0) : 0, u = cpU(id), f = cpF(id);
      return { label: n, sub: (me && me.veg ? `есть ${have}` : '') + (hasCp ? `${me && me.veg ? ' · ' : ''}${u} з за шт.${f ? ` (+${f} за выращенные сегодня)` : ''}` : ''), dis: me && me.veg && !(have > 0),
        next: [1, 5, 10].filter(q => q < have).concat(have > 0 ? [have] : []).map(q => ({ label: q === have ? `${n}: все ${q} шт.` : `${n}: ${q} шт.`, sub: hasCp ? `≈ ${q * u} з` : '', arg: `${n.toLowerCase()} ${q}`, confirm: `Продать ${n.toLowerCase()} — ${q} шт.${hasCp ? ` за ≈ ${q * u} золота` : ''}?` }))
          .concat([{ label: `${n}: все (${have} шт.)`, arg: n.toLowerCase(), confirm: `Продать все: ${n.toLowerCase()} (${have} шт.)?` }]) }; }));
    // v7panel4 п.5: выбор рецепта (ref.recipes: [название, вид, что нужно, ур. открытия]; me.rcp[i]: 1 — открыт, 2 — хватает овощей)
    const recipes = () => [{ label: 'Лучшее из доступного', sub: 'игра выберет сама', arg: '' }].concat((ref.recipes || []).map(([n, kind, need, lv, txt], i) => { const f = me && me.rcp ? me.rcp[i] || 0 : 1, open = f & 1, can = f & 2; return {
      label: (kind === 'potion' ? '🧪 ' : '🍲 ') + n, sub: (txt ? txt + '\n' : '') + (!open ? `закрыт: нужен ур. ${lv}` : (can ? 'хватает: ' : 'не хватает: ') + need), dis: !open, arg: String(i + 1) + (ref.bc ? ' 1' : ''), confirm: `${kind === 'potion' ? 'Сварить' : 'Приготовить'} «${n}»?${txt ? '\nЧто даёт: ' + txt : ''}`,
        // v10b: на большом экране тоже можно сразу несколько порций — второй шаг «сколько»
        ...(ref.bc > 1 && open && can ? { next: Array.from({ length: +ref.bc }, (_, k) => ({ label: `${k + 1} ${k ? (k < 4 ? 'порции' : 'порций') : 'порция'}`, sub: k ? 'если овощей не хватит — сколько получится' : '', arg: `${i + 1} ${k + 1}`, confirm: `${kind === 'potion' ? 'Сварить' : 'Приготовить'} «${n}» × ${k + 1}?` })) } : {}) }; }));
    // v49.9 (fs499): цена продажи одной вещи (с учётом заточки / лишней копии) — общая для «Продать вещь» и кузницы
    const sellOffer = (id, n, price) => { const own = me && me.eqOwn || [], worn = Object.values(me && me.eqOn || {}), cnt = own.filter(x => x === id).length, wn = worn.filter(x => x === id).length;
      const can = cnt > wn, e = me && me.esp && me.esp[id], extra = can && wn > 0, lv = e && !extra ? e[1] : 0;
      const pr = e ? (extra ? Math.round((price || 0) * 0.3) : e[0]) : Math.round((price || 0) * 0.3), nm = n + (lv ? ` +${lv}` : '');
      return { can, pr, lv, extra, nm, row: { ic: ref.ic ? (window.__eqIcK ? window.__eqIcK(id) : id) : '', label: nm + (extra ? ' (лишняя копия)' : ''), sub: can ? `кузня · ${pr} з${lv ? ' · с учётом заточки' : ''}` : 'сначала сними вещь', dis: !can, arg: id, cmd: 'продать', confirm: can ? `Продать «${nm}» за ${pr} золота?${lv ? `\nЗаточка +${lv} пропадёт.` : ''}` : '' } }; };
    // 28.11: ауры в кузнице — надеть / снять свои (ауры только из сундуков, не продаются)
    const RAR9 = { rare: 'редкая', epic: 'эпическая', legendary: 'легендарная' };
    const auraShop = () => { const A = ref.au || [], my = (me && me.au) || null; if (!A.length || !my) return [];
      const L = A.filter(a => a[2] > 0 || my.own.includes(a[0])).map(([id, name, price, r]) => { const own = my.own.includes(id), on = my.on === id;
        if (own) return { label: '✨ Аура «' + name + '»', sub: on ? 'надета · нажми, чтобы снять' : 'есть · надеть', arg: on ? 'аура' : id, cmd: on ? 'снять' : 'экип' };
        return { label: '✨ Аура «' + name + '»', rows: [['oeff', '✨ только внешний вид · ' + (RAR9[r] || r)], ['oprice', `Цена: ${price} з`], gold < price ? ['omiss', `Не хватает: ${price - gold} з`] : null].filter(Boolean), dis: gold < price, arg: id, confirm: `Купить ауру «${name}» за ${price} золота? Это только внешний вид.` }; });
      return L.length ? [{ note: 1, label: 'Ауры', sub: 'твои ауры · только вид · редко выпадают из сундуков' }].concat(L) : []; };
    // 3.12: кузница по слотам — заголовок «Оружие / Броня / Левая рука / Амулет / Кольца», у каждой вещи виден слот
    const SLOT_HDR = [['weapon', 'Оружие'], ['armor', 'Броня'], ['offhand', 'Левая рука (щит)'], ['trinket', 'Амулет'], ['ring', 'Кольца (2 слота)']];
    const slotKey = sl => /^ring/.test(sl || '') ? 'ring' : sl;
    const shop = () => { const G = shopGear(), out = []; SLOT_HDR.forEach(([k, t]) => { const L = G.filter(o => slotKey(o._slot) === k); if (L.length) out.push({ hdr: 1, label: t }, ...L); }); const rest = G.filter(o => !SLOT_HDR.some(([k]) => k === slotKey(o._slot))); if (rest.length) out.push({ hdr: 1, label: 'Другое' }, ...rest); const A = auraShop(); if (A.length) out.push({ hdr: 1, label: 'Ауры' }, ...A); return out; };
    const shopGear = () => (ref.eq || []).filter(i => !i[9] && (!i[4] || (me && i[4].includes(me.cls))) && !(i[8] && !(me && (me.eqOwn || []).includes(i[0])))).map( /* 3.12: снятое с продажи видно только владельцам */([id, name, price, slot, , bs, stt]) => { // v7panel20 п.2: + статы вещи; v49.9: у своей вещи — Надеть / Продать
      const own = me && (me.eqOwn || []).includes(id), on = me && eqWorn(id);
      const ic = ref.ic ? (window.__eqIcK ? window.__eqIcK(id) : id) : ''; // v7panel21 п.1: иконка вещи на кнопке
      const so9 = +(me && me.g9 && me.g9.so) || 0, pp = so9 ? Math.round(price * (1 - so9 / 100)) : price; // v9d: скидка гильдии недели
      if (!own) return { _slot: slot, ic, label: name, rows: [stt ? ['oeff', '✨ ' + stt] : null, ['oslot', 'слот: ' + (SLOT_RU[slot] || slot)], ['oprice', so9 ? `Цена: ${price} → ${pp} з (−${so9}%)` : `Цена: ${price} з`], bs > (ref.bsLv || 1) ? ['omiss', `Нужна кузница ${bs} ур.`] : gold < pp ? ['omiss', `Не хватает: ${pp - gold} з`] : null].filter(Boolean), dis: gold < pp || bs > (ref.bsLv || 1), arg: id, confirm: `Купить «${name}» за ${pp} золота?` };
      const s = sellOffer(id, name, price);
      return { _slot: slot, ic, label: name, rows: [['oinf', on ? '✓ надето' : '✓ есть у тебя'], stt ? ['oeff', '✨ ' + stt] : null, s.can ? ['oslot', `продать за ${s.pr} з`] : null].filter(Boolean), next: [
        { ic, label: 'Надеть', sub: on ? 'уже надето' : 'надеть на героя', dis: on, arg: id, cmd: 'экип' },
        Object.assign({}, s.row, { label: 'Продать' + (s.extra ? ' (лишняя копия)' : '') + (s.lv ? ` +${s.lv}` : '') })
      ] }; });
    // v7panel31: «Сделать ход». ref.tb=0 — только подсказка (без запроса: баллы Twitch списывает только Twitch); tb=1 — ход с пульта, лимит ref.tl за стрим
    const tl = ref.tl || 1, tu = me && me.tu || 0, rw0 = me && me.rw || {};
    const cdLine = (sec, ready, busy) => { sec = +sec || 0; if (sec <= 0) return ready; const m = Math.ceil(sec / 60); return m >= 2 ? busy.replace('N', String(m)) : (sec >= 60 ? busy.replace('N', '1') : 'через ' + sec + ' сек'); };
    const turnInfo = () => {
      const url = ref.ch ? 'https://www.twitch.tv/' + ref.ch : '';
      const has9 = me && me.rws === 1; const rows = has9 ? [{ label: '✓ Ход уже есть — до конца стрима', sub: 'Прожимать награду ещё раз не нужно: походы, готовка и квесты открыты до конца стрима.', note: 1 }] : [{ label: `Ход — это награда «${ref.trn || 'Сделать ход'}» за баллы канала`, sub: 'Пульт не может тратить баллы. Откройте чат Twitch → значок баллов под чатом → «' + (ref.trn || 'Сделать ход') + '».', note: 1 }];
      if (me && (me.cd != null || me.ccd != null || (me.rw && me.rw.quest != null))) {
        rows.push({ label: 'Поход — ' + cdLine(me.cd, 'готов', 'через N мин'), note: 1 });
        rows.push({ label: 'Готовка — ' + cdLine(me.ccd, 'готова', 'через N мин'), note: 1 });
        const left = me.rw && me.rw.quest != null ? +me.rw.quest : null;
        if (left != null) rows.push({ label: left > 0 ? 'Квесты — осталось ' + left + ' сегодня' : 'Квесты — на сегодня кончились', note: 1 });
      }
      return rows.concat(url ? [{ label: '↗ Открыть чат канала', sub: 'twitch.tv/' + ref.ch, url }] : []);
    };
    const turnBtn = ref.tb ? ['🎲', 'Сделать ход', 'ход', '', tu >= tl ? `с пульта ${tu}/${tl} — дальше в чате` : `с пульта: ${tl - tu} из ${tl}`, `Сделать ход с пульта? Осталось за стрим: ${tl - tu} из ${tl}.`, tu >= tl ? 1 : 0]
      : ['🎲', 'Сделать ход', 'ход', turnInfo, me && me.rws === 1 ? 'есть на весь стрим ✓' : 'прожми один раз за стрим'];
    if (!ref.tb && me && me.rws === 1) turnBtn._soft = 1; if (!ref.tb && me && me.rws === 0) turnBtn._turnHot = 1; // 3.12: после прожатия кнопка гаснет
    // v49.7 (brb498): цирюльник на готовых спрайтах — у каждого цвета превью своего героя img/h/<me.hk>_<цвет>.webp, только доступные цвета (me.ha). Старая игра (px < 498) — как раньше
    const brb = +(ref.px || 0) >= 498 && ref.hb === 1 && !!(me && me.hk);
    const bd = brb && me.bd ? '_beard' : ''; // v8.4: превью цветов — с бородой, если она есть
    const beardRow = () => { if (!brb || !me.bk) return []; const BP = ref.beardPrice != null ? +ref.beardPrice : (ref.hairPrice || 250), hr = me.hair || 'chestnut', on = !me.bd;
      return [{ pic: /^[a-z0-9_]{3,40}$/.test(me.hk + '_' + hr) ? `img/h/${me.hk}_${hr}${on ? '_beard' : ''}.webp` : '', label: on ? '🧔 Отрастить бороду' : '🪒 Сбрить бороду', sub: `${BP} з`, dis: gold < BP, arg: 'борода', confirm: on ? `Отрастить бороду за ${BP} золота?` : `Сбрить бороду за ${BP} золота?` }]; };
    const hair = () => beardRow().concat((ref.hair || []).filter(([id]) => !brb || !Array.isArray(me.ha) || me.ha.includes(id)).map(([id, n]) => ({ pic: brb && /^[a-z0-9_]{3,40}$/.test(me.hk + '_' + id) ? `img/h/${me.hk}_${id}${bd}.webp` : '', label: n, sub: me && me.hair === id ? 'сейчас' : `${ref.hairPrice || 250} з`, dis: (me && me.hair === id) || gold < (ref.hairPrice || 250), arg: brb ? id : n, confirm: `Покрасить волосы в «${n}» за ${ref.hairPrice || 250} золота?` })));
    const guilds = () => { const G = ref.guilds || [], av = G.map(x => +x[3]).filter(v => !isNaN(v)), gmn = Math.min(...av), gmx = Math.max(...av); const hasF = G.some(x => x.length > 6); return G.map(([id, n, , ga, gt, gd, sjg, udp], i) => ({ label: n, sub: [me && me.gid === id ? 'ваша гильдия' : '', gt != null ? (gd ? `активных ${ga} из ${gt}` : `${gt} чел.`) : '', udp ? `слабая: +${udp}% золота и опыта` : '', !(me && me.gid === id) && (hasF ? sjg > 0 : av.length > 1 && +ga === gmn && gmn < gmx) ? (sjg ? (ref.sjd ? '🎁 подъёмные за вступление' : `🎁 +${sjg} з за вступление`) : '🎁 бонус за вступление') : ''].filter(Boolean).join(' · '), /* v8.7 */ /* v49.8: активные за gd дней */ dis: me && me.gid === id, arg: String(i + 1), confirm: `Вступить в гильдию «${n}»?${sjg && !(me && me.gid === id) ? (ref.sjd ? `\nЭто маленькая гильдия — подъёмные: ${ref.sjd} (раз в 30 дней) и переход без ожидания.` : `\nЭто маленькая гильдия: +${sjg} золота за вступление (раз в 30 дней) и переход без ожидания.`) : ''}` })); };

    // v9: меню гильдии — гильд-мастер, казна, баффы, гильд-поход (если игра прислала ref.g9)
    const G9 = ref.g9, myG = G9 && me && me.gid ? (G9.g || []).find(x => x.id === me.gid) : null, mg9 = (me && me.g9) || {};
    const isMeU = u => me && (String(u).toLowerCase() === String(me.n || '').toLowerCase());
    const fmtD = t => new Date(t).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });
    // v11: все гильдии — сводка (рейтинг недели, гильд-мастер, состав, казна, бафф)
    const allGuilds = () => { const G = ref.guilds || [], GW = ref.gw || null, W = G9 && G9.win;
      const rows = G.map(([id, n, col, ga, gt, , , udp], i) => { const g = G9 ? (G9.g || []).find(x => x.id === id) : null, w = GW && GW[i];
        return { id, n, ga, gt, udp, g, wk: w ? w[0] : null, pa: w ? w[1] : null }; });
      if (GW) rows.sort((a, b) => (b.pa || 0) - (a.pa || 0));
      const head = { note: 1, label: GW ? 'Рейтинг недели — очки на одного активного' : 'Гильдии', sub: W ? `🏆 прошлая неделя: ${(G.find(x => x[0] === W[0]) || [0, W[0]])[1]}` : '' };
      return [head].concat(rows.map((r, k) => ({ label: `${GW ? (k + 1) + '. ' : ''}${r.n}${me && me.gid === r.id ? ' · ваша' : ''}`,
        sub: [r.g && r.g.gm ? '👑 ' + r.g.gm : 'без мастера', r.ga != null ? `${r.ga} активных из ${r.gt}` : '', GW ? `${r.pa} оч./чел.` : '', r.udp ? `+${r.udp}% слабой` : ''].filter(Boolean).join(' · '),
        next: [{ note: 1, label: r.n, lines: [['гильд-мастер', r.g && r.g.gm ? r.g.gm : 'нет'], ['участники', r.ga != null ? `${r.ga} активных, всего ${r.gt}` : '—']]
          .concat(GW ? [['очки недели', `${r.wk} (${r.pa} на активного)`]] : []).concat(r.g ? [['казна', r.g.bank + ' з'], ['бафф', r.g.buff ? `${r.g.buff[1]} (${r.g.buff[2]}) до ${fmtD(r.g.buff[3])}` : 'нет']] : []).concat(r.udp ? [['бонус слабой', `+${r.udp}% золота и опыта`]] : []) }]
          .concat(r.g && (r.g.members || []).length ? [{ note: 1, label: 'Активные участники', lines: r.g.members.map(([u, dn, med, mu]) => [dn + (u === r.g.gmu ? ' 👑' : ''), mu ? `🏅 медаль до ${fmtD(mu)}` : med > 1e12 ? `медаль была · снова с ${fmtD(med)}` : med ? '🏅 медаль' : '']) /* 3.12 */ }] : []).concat(r.g && (r.g.ina || []).length ? [{ note: 1, label: `💤 Не заходили больше недели (${r.g.ina.length})`, lines: r.g.ina.map(([dn, d]) => ['💤 ' + dn, `${d} дн.`, 'mx']) }] : []) }))); };
    const guildMenu = () => {
      const bldAll = { label: '🏗 Постройки', sub: 'прокачать: костёр, палатка, сарай и др.', next: bldPick('') }; // 27.11: рейтинг и постройки — из меню гильдии (окно гильдий убрано с экрана стрима)
      if (!myG) return [{ label: '📊 Рейтинг гильдий', sub: 'очки недели, мастера, состав', next: allGuilds() }, bldAll].concat(guilds());
      const others = (myG.members || []).filter(([u]) => !isMeU(u)), L = [], amGm = isMeU(myG.gmu);
      const elect = G9.elect ? `итоги первых выборов в ${new Date(G9.elect).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}` : 'итоги — в понедельник, в начале стрима';
      L.push({ note: 1, label: `${me.gd}: ${myG.gm ? '👑 гильд-мастер — ' + myG.gm : 'гильд-мастера пока нет'}`, sub: `казна ${myG.bank} з${myG.buff ? ` · 🚩 ${myG.buff[1]} (${myG.buff[2]}) до ${fmtD(myG.buff[3])}` : ''}${mg9.medal ? ` · 🏅 у тебя медаль до ${fmtD(mg9.medal)}` : ''}${mg9.rec ? ` · 🎖 Новобранец до ${fmtD(mg9.rec)}` : ''}` });
      L.push({ label: '📊 Рейтинг гильдий', sub: 'очки недели, мастера, состав', next: allGuilds() }, bldAll);
      if (me.shf) L.push(shelfOpt()); /* 6.12s: полка гильдии */
      if (G9.wk) { const gn = id => ((ref.guilds || []).find(x => x[0] === id) || [0, id])[1], W = G9.win; // v9d: гильдия недели
        L.push({ label: '🏆 Гильдия недели', sub: W ? `${gn(W[0])} — ${W[1]} очков на игрока${W[5] > 1 ? ` · ${W[5]}-я победа подряд` : ''}${me.gid === W[0] ? (W[2] ? ` · твоя! скидка ${W[2]}% в кузнице` : ' · твоя!') : ''}` : 'итоги — в понедельник', next: [{ note: 1, label: 'Как это работает', lines: [['кто побеждает', 'больше всех очков за неделю на одного активного игрока'], ['очки', 'поход, босс, гильд-поход (×3)'], ['награда', `${G9.wk[1]} каждому активному`], ['и ещё', `скидка ${G9.wk[0]}% в кузнице на всю неделю`], ['сундук', 'выдаётся, когда появишься на стриме'], ['минимум', `у гильдии от ${G9.wk[2]} очков`], ['усталость чемпиона', '2-я победа подряд — деревянный сундук и скидка вдвое меньше; 3-я и дальше — деревянный сундук без скидки'], ['обойти чемпиона', 'кто обошёл гильдию с 2+ победами подряд — по 2 сундука']] }] }); }
      if (G9.gm) L.push({ label: 'Выборы гильд-мастера', pic: 'img/g9/guild_vote.png', sub: `${mg9.vote ? 'твой голос: ' + (((myG.members || []).find(([u]) => u === mg9.vote) || [0, mg9.vote])[1]) : 'ты ещё не голосовал'} · ${elect}`,
        next: [{ note: 1, label: 'Как это работает', lines: [['срок', 'неделя стримов, пн–пт'], ['итоги', elect], ['победа', `больше всех голосов, от ${G9.minVotes}`], ['не набралось', 'остаётся прошлый мастер'], ['голос', 'можно менять до итогов'], ['за себя', 'нельзя']] },
          { note: 1, label: 'Сейчас лидируют', lines: (myG.lead || []).length ? myG.lead.map(([dn, n]) => [dn, n + ' гол.']) : [['голосов пока нет', '']] }]
          .concat(others.map(([u, dn]) => ({ label: dn, sub: u === mg9.vote ? 'твой голос' : u === myG.gmu ? 'сейчас гильд-мастер' : '', cmd: 'голос', arg: u, dis: u === mg9.vote })), mg9.vote ? [{ label: 'Отозвать голос', cmd: 'голос', arg: 'снять' }] : []) });
      if (G9.gm && amGm) L.push({ label: 'Наградить игрока', pic: 'img/g9/gm_medal.png', sub: myG.rew ? 'награда гильдии на этой неделе уже выдана' : `+${G9.rewardGold} з и медаль (+5% золота и опыта на ${G9.medalDays} дн.)`, dis: !!myG.rew,
        next: [{ note: 1, label: 'Правила', lines: [['сколько', 'одна награда на гильдию в неделю'], ['кому', 'любому из гильдии, кроме себя'], ['медаль одному', `не чаще раза в ${G9.medalEvery} дн.`], ['смена мастера', 'второй награды не даёт']] }]
          .concat(others.map(([u, dn, had]) => ({ label: dn, sub: had ? (had > 1e12 ? `медаль уже была · снова с ${fmtD(had)}` : 'медаль уже была недавно') : '', dis: !!had, cmd: 'наградить', arg: u, confirm: `Наградить ${dn}? Это единственная награда гильдии на этой неделе.` }))) });
      if (G9.gm && amGm) L.push({ label: 'Уйти с поста гильд-мастера', sub: 'место займёт следующий по голосам', cmd: 'гм', arg: 'уйти', confirm: 'Уйти с поста гильд-мастера?\nМесто займёт следующий по голосам этих выборов (если у него 2+ голоса), иначе до понедельника гильдия без мастера. На этой неделе ты снова мастером не станешь. Награда и бафф этой недели не обновляются.' });
      if (G9.bank) L.push({ label: 'Внести в казну', pic: 'img/g9/guild_bank.png', sub: `в казне ${myG.bank} з · ты внёс ${mg9.dep || 0} из ${G9.maxDep} за неделю`,
        next: [{ note: 1, label: 'Правила', lines: [['лимит', `${G9.maxDep} з в неделю на игрока`], ['возврат', 'нет — золото остаётся гильдии, даже если уйдёшь'], ['на что', 'бафф гильдии на неделю']] }]
          .concat([50, 100, 200, 500].map(v => ({ label: `${v} золота`, cmd: 'казна', arg: String(v), dis: (me.gold || 0) < v || (mg9.dep || 0) >= G9.maxDep, confirm: `Внести ${v} з в казну «${me.gd}»? Золото не возвращается.` }))) });
      if (G9.bank) L.push({ label: 'Бафф гильдии', pic: 'img/g9/buff_gold.png', sub: myG.buff ? `${myG.buff[1]} до ${fmtD(myG.buff[3])}` : myG.bwk ? 'на этой неделе уже был' : 'на 7 дней для всей гильдии, из казны',
        next: [{ note: 1, label: 'Правила', lines: [['кто покупает', myG.gm ? 'гильд-мастер' : `ГМ нет — тот, кто внёс ${G9.noGmMin}+ з на этой неделе`], ['сколько', 'один бафф на гильдию в неделю'], ['срок', '7 дней'], ['цена', 'больше гильдия — дороже']] }]
          .concat((G9.buffs || []).map((b, i) => ({ label: b[1], pic: `img/g9/${b[3]}.png`, rows: [['oeff', '✨ ' + b[2] + ' · 7 дней'], ['oprice', `Цена: ${myG.prices[i]} з из казны`], myG.bank < myG.prices[i] ? ['omiss', `В казне не хватает: ${myG.prices[i] - myG.bank} з`] : null].filter(Boolean), cmd: 'бафф', arg: String(i + 1), dis: !!myG.buff || !!myG.bwk || myG.bank < myG.prices[i], confirm: `Поднять «${b[1]}» (${b[2]}) на 7 дней за ${myG.prices[i]} з из казны? Это бафф гильдии на всю неделю.` }))) });
      if (G9.hike) L.push({ label: '⚔ Гильд-поход', sub: mg9.went ? 'ты уже ходил на этом стриме' : mg9.inQ ? `ты в отряде · ${myG.hq}/${G9.hmax} · старт через ${myG.hleft} мин` : myG.hq ? `идёт сбор: ${myG.hq}/${G9.hmax}, ещё ${myG.hleft} мин` : `${G9.waves} волн и мини-босс`, dis: !!mg9.went || !!mg9.inQ,
        next: [{ note: 1, label: 'Перед записью', lines: [['отряд', `${G9.hmin}–${G9.hmax} игроков твоей гильдии`], ['сбор', `${G9.hwait} мин или пока не наберётся ${G9.hmax}`], ['сколько раз', '1 раз за стрим'], ['бой', `${G9.waves} волн, в конце мини-босс`], ['кнопка «Цель»', 'бей волков / тотем / кожу — урон ×1.5'], ['если погиб', 'часть добычи, как в пати'], ['не собрались', 'попытка не тратится'], ['награда', 'золото и опыт ×2, очки гильдии ×3, сундук']] },
          (mg9.inQ ? { label: 'Ты уже в отряде', sub: 'старт — когда соберутся все или выйдет время', dis: true } : mg9.went ? { label: 'Ты уже ходил на этом стриме', dis: true } : { label: 'Понятно, иду в гильд-поход', cmd: 'гильдпоход' })] });
      L.push({ label: '🏰 Сменить гильдию', next: guilds() });
      return L;
    };
    const g9Fight = me && me.g9 && me.g9.fight; // [имя цели, % HP, бьёшь сейчас, КД]
    const g9FocusBtn = g9Fight ? [['🎯', 'Цель: ' + g9Fight[0], 'цель', '', g9Fight[2] ? 'бьёшь её ×1.5' : g9Fight[3] ? `снова через ${g9Fight[3]} с` : `${g9Fight[1]}% · урон ×1.5`]] : [];
    const quests = () => me && me.q ? [{ label: 'У вас уже есть задание', dis: true }] : (me && me.of || []).map((id, i) => ({ label: `${i + 1}. ${(ref.quests || {})[id] || id}`, sub: (ref.qrw || {})[id] ? 'награда: ' + ref.qrw[id] : '', arg: String(i + 1) })).concat([{ label: 'Показать список (без хода)', arg: '' }]);
    // v49.8: «Надеть» — только то, что лежит в сумке и не надето (кольцо может быть в слоте ring1 или ring2); дубли id не показываем
    const wear = () => { const L = [...new Set(me && me.eqOwn || [])].filter(id => !eqWorn(id)).map(id => (ref.eq || []).find(i => i[0] === id)).filter(Boolean).map(([id, n, , slot, , , stt]) => ({ ic: ref.ic ? (window.__eqIcK ? window.__eqIcK(id) : id) : '', label: n, sub: (SLOT_RU[slot] || slot) + (stt ? ' · ' + stt : ''), arg: id, confirm: `Надеть «${n}»?` }));
      return L.length ? L : [{ label: 'В сумке нет вещей, которые можно надеть', sub: 'всё купленное уже надето', note: 1 }]; };
    const unwear = () => Object.entries(me && me.eqOn || {}).filter(([, v]) => v).map(([slot, id]) => { const i = (ref.eq || []).find(x => x[0] === id); return { label: `${SLOT_RU[slot] || slot}: ${i ? i[1] : id}`, arg: slot, confirm: `Снять ${i ? '«' + i[1] + '»' : SLOT_RU[slot]}?` }; });
    // v7panel42: починка — цены из снимка me.dr (durCost на сервере); кнопок нет если прочность выкл (нет me.dr)
    const repair = () => { const dr = me && me.dr; if (!dr || !Array.isArray(dr.i) || !dr.i.length) return [];
      const SR = SLOT_RU || {};
      const rows = dr.i.map(([s, pct, cost, id]) => ({ label: `${SR[s] || s}: ${pct}%`, sub: `${cost} з`, arg: String(s), dis: me.gold < cost || !dr.ok, confirm: `Починить «${SR[s] || s}» за ${cost} золота?` }));
      rows.unshift({ label: `Починить всё — ${dr.t} з`, sub: dr.w || '', arg: 'всё', dis: me.gold < dr.t || !dr.ok, confirm: `Починить всё снаряжение за ${dr.t} золота?` });
      return rows; };
    window.__repairMenu = () => { const r = repair(); if (r.length) choose(['🔧', 'Починить', 'чинить', '', ''], r, '🔧 Починить у кузницы'); }; // 5.12: из значка поломки у аватарки
    const PETB9 = { hedgehog: 'блюда держатся на 5% дольше', toad: 'зелья лечат на 5% сильнее', mole: 'шанс 5% на лишний овощ', griffin: '+5% опыта', firefly: '+5% золота в походах', pgolem: '+3% к шансу тыквы при сборе — всегда, даже не надетый' }; /* 10.12 */
    const pets = () => (me && me.pt || []).map(([id, n]) => ({ label: n, sub: [me.ptOn === id ? 'с героем' : '', PETB9[id] || ''].filter(Boolean).join(' · '), dis: me.ptOn === id, arg: id, cmd: 'экип', confirm: `Взять питомца «${n}»?` })).concat(me && !(me.pt || []).some(p => p[0] === 'pgolem') ? [{ label: '🎃 Собрать тыквенного голема', sub: `из 5 тыкв (у тебя ${(me.dg && me.dg.pk) || 0}) · +3% к шансу тыквы при сборе — действует всегда`, arg: 'голем', cmd: 'экип', dis: !((me.dg && me.dg.pk) >= 5), confirm: 'Отдать 5 тыкв и собрать тыквенного голема?' }] : [], me && me.ptOn ? [{ label: 'Убрать питомца', arg: 'питомец', cmd: 'снять', confirm: 'Убрать питомца?' }] : []); // v7panel12 п.7
    const titles = () => (me && me.tt || []).map((t, i) => ({ label: t, sub: me.ttOn === t ? 'надет' : '', dis: me.ttOn === t, arg: String(i + 1), confirm: `Надеть титул «${t}»?` })).concat(me && me.ttOn ? [{ label: 'Снять титул', arg: 'снять', confirm: 'Снять титул?' }] : []);
    // v7panel6: подсказки на кнопках «Магия» и «Салат» из снимка игры (me.mg / me.sal)
    const mmss = s => s >= 3600 ? `${Math.floor(s / 3600)} ч ${Math.floor(s % 3600 / 60)} мин` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const dhm = s => s >= 86400 ? `${Math.floor(s / 86400)} дн ${Math.floor(s % 86400 / 3600)} ч` : mmss(s);
    const mg = me && me.mg, sal = me && me.sal;
    const magicSub = !mg ? 'волшебное семечко' : !mg.seeds ? 'нет волшебных семян' : !mg.left ? `0/${mg.max}, завтра` : mg.cd > 0 ? `${mg.left}/${mg.max} · КД ${mmss(mg.cd)}` : `${mg.left}/${mg.max} · готово`;
    const saladSub = !sal ? '🥒5 🍅5 🥕5 🍆5 🎃1' : !sal.left ? `0/${sal.max} · ${dhm(sal.reset)}` : `${sal.left}/${sal.max}${sal.can ? ' · можно' : ' · мало 🥕'}`;
    const saladAsk = 'Приготовить салат? Спишется 🥒5 🍅5 🥕5 🍆5 🎃1' + (sal ? ` (осталось ${sal.left}/${sal.max} за 30 дн.${sal.reset ? ', сброс через ' + dhm(sal.reset) : ''})` : '');
    const hike = me && me.cd > 0 ? `КД ${Math.floor(me.cd / 60)}:${String(me.cd % 60).padStart(2, '0')}` : 'можно';
    // v7panel10: парикмахер виден, но неактивен, пока HAIR_AVAILABLE=false и игра не прислала ref.hairOn (CONFIG.hairRecolor.enabled в игре)
    const hairOk = (HAIR_AVAILABLE || ref.hairOn === true) && (ref.hair || []).length > 0;
    // v7panel44: кузня (eqOwn снятое, 30%) + лут сундука (rpg_gear / me.lgs|lg+ref.gear, 40*tier). Без ref.gear и lgs — старая игра, лут в списке не показываем.
    // v49.8: цена с заточкой и лишние копии — из me.esp {id: [цена, +ур, копий]} (игра ≥ v49.8); иначе старые 30%
    const sellSmith = () => [...new Set(me && me.eqOwn || [])].map(id => { const it = (ref.eq || []).find(i => i[0] === id); return it && !it[9] && sellOffer(it[0], it[1], it[2]); }).filter(s => s && s.can).map(s => s.row);
    const sellLootRows = () => {
      if (!(ref.gear && ref.gear.length) && !(me && me.lgs && me.lgs.length)) return [];
      const rows = (me && me.lgs && me.lgs.length) ? me.lgs : (me && me.lg || []).map(id => { const g = (ref.gear || []).find(x => x[0] === id); return g || null; }).filter(Boolean);
      return rows.map(r => { const id = r[0], n = r[1], price = r[3], bonus = r[4] || 'пассив сундука';
        const t5 = r.length > 5, act = t5 && r[5]; // v49.8: трофей; [5] — активный
        return t5 ? { label: '🏆 Трофей: ' + n, sub: `${price} з · ${act ? 'активный: ' + bonus : 'не действует'}`, arg: 'лут ' + id, confirm: `Продать трофей «${n}» за ${price} золота?${act ? `\nЭто активный трофей: пропадёт ${bonus}, активным станет лучший из оставшихся.` : '\nОн сейчас не действует.'}` }
          : { label: 'лут: ' + n, sub: `пассив · ${price} з · ${bonus}`, arg: 'лут ' + id, confirm: `Продать лут «${n}» за ${price} золота?\nПотеряете пассив: ${bonus}.\nЭто не кузнечная вещь.` }; });
    };
    const sellEq = () => sellSmith().concat(sellLootRows());
    // v49.8: «Трофеи» — отдельно от снаряжения: действует только один, переключение «!экип трофей <id>»
    const trophyList = () => me && me.lgs && me.lgs.length && me.lgs[0].length > 5 ? me.lgs : null;
    const trophies = () => [{ label: 'Действует только один трофей', sub: 'трофеи не надеваются; остальные можно продать («Продать вещь»)', note: 1 }].concat(trophyList().map(r => { const [id, n, , price, bonus, act] = r;
      return { label: (act ? '✓ ' : '') + n, sub: act ? `активный · ${bonus}` : `не действует · дал бы ${bonus} · продажа ${price} з`, arg: 'трофей ' + id, dis: !!act, confirm: `Сделать «${n}» активным трофеем?\nПрежний перестанет действовать.` }; }));
    const trophyBtn = () => { const L = trophyList(); if (!L) return []; const a = L.find(r => r[5]); return [['🏆', 'Трофеи', 'экип', trophies, a ? `активный: ${a[1]}` : `${L.length} шт.`]]; };
    // v8.1: заточка с пульта + справка про осколки и свитки (данные: me.shp из игры ≥ v8.1, ref.sharp)
    const SHS = { weapon: 'Оружие', armor: 'Броня', offhand: 'Левая рука' }, SHA = { weapon: 'оружие', armor: 'броня', offhand: 'левая' };
    const shp = me && (me.shp || (me.sh && typeof me.sh === 'object' ? me.sh : null)), shr = ref.sharp || {};
    const pctS = v => Math.round((+v || 0) * 100) + '%';
    const shardInfo = () => { const d = shr.ds || {}; const L = [];
      if (d.bossWin) L.push(['победа над боссом', '+' + d.bossWin]); if (d.bossTop3) L.push(['топ-3 по урону на боссе', '+' + d.bossTop3]);
      if (d.mimic) L.push(['мимик', 'шанс ' + pctS(d.mimic)]); if (d.legendary) L.push(['легендарный сундук', '+' + d.legendary]); if (d.weeklyParty5) L.push(['недельное «5 пати-походов»', '+' + d.weeklyParty5]);
      return { note: 1, label: '✦ Звёздный осколок — нужен для заточки на +7…+10', lines: L.length ? L : [['падает с боссов, мимиков и легендарных сундуков', '']] }; };
    const luckInfo = () => { const d = shr.dl || {}, cr = shr.cr || [8, 30, 50, 200, 2]; const L = [];
      L.push(['что даёт', `+${pctS(shr.lk || 0.15)} к шансу`]); L.push(['тратится', 'при любой попытке']); L.push(['откат при неудаче', 'не отменяет']);
      if (d.bossTop1) L.push(['1-е место по урону на боссе', 'всегда']); if (d.bossWin) L.push(['победа над боссом', 'шанс ' + pctS(d.bossWin)]);
      if (d.mimic) L.push(['мимик', 'шанс ' + pctS(d.mimic)]); if (d.legendary) L.push(['легендарный сундук', 'шанс ' + pctS(d.legendary)]);
      L.push([`сделать в кузнице ур.${cr[0]}+`, `⛓${cr[1]} 🪵${cr[2]} ${cr[3]} з, ${cr[4]}/нед`]);
      return { note: 1, label: '🍀 Свиток удачи — повышает шанс заточки', lines: L }; };
    const sharpRules = () => ({ note: 1, label: 'Как работает заточка', lines: [['+1…+5', 'всегда успешно'], ['+6…+10', 'шанс, при неудаче откат на +' + (shr.ft || 5)], ['каждая неудача подряд', `+${pctS((shr.pt || [0.1])[0])} к шансу (до ${pctS((shr.pt || [0, 0.3])[1])})`], ['где', 'вне похода и боя с боссом']] });
    // 4.12: что даёт заточка (как в окне заточки из карточки героя, season.js) — «сейчас → станет»
    const shBonus = (slot, id, n) => { const X = shr; if (!n) return 'нет бонуса'; const sum = a => (a || []).slice(0, n).reduce((t, x) => t + x, 0), cnt = a => (a || []).filter(x => x <= n).length;
      if (slot === 'weapon') return `+${sum(X.w)} ${(X.mgI || []).includes(id) ? 'магии' : 'урона'}`;
      if (slot === 'armor') return `+${sum((X.a || [])[0])} HP` + (cnt((X.a || [])[1]) ? `, +${cnt(X.a[1])} защиты` : '');
      if ((X.oaI || []).includes(id)) return cnt(X.oa) ? `+${cnt(X.oa)} ${(X.tmI || []).includes(id) ? 'магии' : 'урона'}` : 'нет бонуса';
      return `+${sum((X.od || [])[0])} HP` + (cnt((X.od || [])[1]) ? `, +${cnt(X.od[1])} защиты` : ''); };
    const shGain = (slot, lv, tgt) => { const id = ((me && me.eqOn) || {})[slot]; if (!id || !shr.w) return ''; const a = shBonus(slot, id, lv), b = shBonus(slot, id, tgt);
      if (a !== b) return `сейчас ${a} → станет ${b}`; let k = tgt + 1; while (k <= 10 && shBonus(slot, id, k) === b) k++;
      return k <= 10 ? `сейчас ${a} · сама прибавки не даёт, но нужна, чтобы дойти до +${k} (${shBonus(slot, id, k)})` : `сейчас ${a} · прибавки не даёт`; };
    const sharpen = () => { if (!shp) return [{ label: 'Заточка пока недоступна', sub: 'начнётся в новом сезоне или нужна новая версия игры', note: 1 }];
      const rows = [{ note: 1, label: `У тебя: ✦ ${shp.s} осколков · 🍀 ${shp.l} свитков`, sub: shp.bz || '' }];
      (shp.q || []).forEach(([s, nm, lv, tgt, ch, chL, g, sh, fe, ft, mx, br]) => {
        if (!nm) { rows.push({ label: `${SHS[s]}: пусто`, sub: 'надень вещь, чтобы точить', dis: true }); return; }
        if (mx) { const id0 = ((me && me.eqOn) || {})[s]; rows.push({ label: `${SHS[s]}: «${nm}» +${lv}`, sub: 'максимум +10' + (id0 && shr.w ? ' · ' + shBonus(s, id0, 10) : ''), dis: true }); return; }
        const cost = `${g} з${sh ? ` · ✦${sh}` : ''}${fe ? ` · ⛓${fe}` : ''}`, lack = (me.gold < g ? 'мало золота' : '') || (shp.s < sh ? 'нужен ✦ осколок' : '') || (((me.mt || {}).iron || 0) < fe && me.mt ? 'мало железа' : '');
        const why = br ? (br === 2 ? 'вещь изношена — точить можно только целую (100%), сначала почини' : 'вещь сломана — сначала почини') : shp.bz || lack; /* 6.12z5 */
        const risk = ft ? `\nПри неудаче заточка откатится на +${ft}.` : '';
        const plain = { label: `Точить без свитка — шанс ${ch}%`, sub: cost, arg: SHA[s], dis: !!why, confirm: `Заточить «${nm}» +${lv} → +${tgt}?${shGain(s, lv, tgt) ? '\n' + shGain(s, lv, tgt) + '.' : ''}\nШанс ${ch}%. Цена: ${cost}.${risk}` };
        const lucky = { label: `Со свитком 🍀 — шанс ${chL}%`, sub: cost + ' · 🍀1', arg: SHA[s] + ' удача', dis: !!why || !(shp.l > 0), confirm: `Заточить «${nm}» +${lv} → +${tgt} со свитком удачи?\nШанс ${chL}%. Цена: ${cost} и 1 свиток (сгорит в любом случае).${risk}` };
        const gn = shGain(s, lv, tgt); const opt = { label: `${SHS[s]}: «${nm}» +${lv} → +${tgt}`, sub: (gn ? gn + '\n' : '') + (why ? why : `шанс ${ch}% · ${cost}`), dis: !!(br || shp.bz) };
        if (ch >= 100 || why) Object.assign(opt, { arg: plain.arg, confirm: plain.confirm, dis: !!why }); else opt.next = shp.l > 0 ? [plain, lucky] : [plain, Object.assign(lucky, { sub: 'нет свитков' })];
        const ML = []; if (!why) [5, 8, 10].filter(t => t > tgt).forEach(t => { const safe = t <= 5, R9 = `При неудаче на +6…+10 заточка откатится на +${ft || 5} и остановится.`; /* 6.12z5: сразу на несколько уровней */
          ML.push({ label: `Сразу до +${t}`, sub: safe ? `+${lv} → +${t} · всегда успешно` : `+${lv} → +${t} · пока не сорвётся`, arg: SHA[s] + ' до ' + t, confirm: `Точить «${nm}» с +${lv} сразу до +${t}?\nКаждая ступень стоит своё (золото${t > 5 ? ', осколки ✦' : ''}, железо). Остановится, если не хватит ресурсов.${safe ? '' : '\n' + R9}` });
          if (!safe && shp.l > 0) ML.push({ label: `До +${t} со свитками 🍀`, sub: 'свиток тратится на каждую ступень с +6', arg: SHA[s] + ' до ' + t + ' удача', confirm: `Точить «${nm}» до +${t} со свитками удачи?\nНа каждую ступень с +6 уйдёт 1 свиток 🍀 (у тебя ${shp.l}).\n${R9}` }); });
        if (ML.length) { const one = Object.assign({}, plain, { label: ch >= 100 ? `+1: +${lv} → +${tgt}` : plain.label }); delete opt.arg; delete opt.confirm; opt.next = [one].concat(ch < 100 ? [shp.l > 0 ? lucky : Object.assign(lucky, { sub: 'нет свитков', dis: true })] : [], ML); }
        rows.push(opt); });
      const lc = shp.lc || [0, 8, 30, 50, 200, 2];
      rows.push({ label: '🍀 Сделать свиток удачи', sub: lc[0] ? `⛓${lc[2]} 🪵${lc[3]} ${lc[4]} з · осталось ${shp.k}/${lc[5]} на неделе` : `нужна кузница ур.${lc[1]}`, arg: 'крафт', dis: !lc[0] || !(shp.k > 0) || !!shp.bz, confirm: `Сделать свиток удачи за ⛓${lc[2]} железа, 🪵${lc[3]} дерева и ${lc[4]} золота?` });
      rows.push({ label: '📖 Что такое осколки и свитки', sub: 'откуда берутся и зачем', next: [sharpRules(), shardInfo(), luckInfo()] });
      return rows; };
    const sharpBtn = () => shp || shr.cost ? [['✨', 'Заточка', 'заточка', sharpen, shp ? `✦${shp.s} 🍀${shp.l}` : 'обновите игру']] : [];
    const px494 = +(ref && ref.px) >= 494; // v49.4: игра понимает «снять квест» и «купить семена N»
    const hairBtn = hairOk ? ['💈', 'Парикмахер', 'парикмахер', hair, `${ref.hairPrice || 250} з`] : ['💈', 'Парикмахер', 'парикмахер', '', HAIR_OFF_TEXT, null, true];
    // 27.11: все новогодние активности — одной кнопкой «🎄 Новый год» в каждой локации (на телефоне не уезжают в «ещё»)
    const xmasBtn = () => { const W = (() => { const xm = me && (me.xm || (/[?&]winter=1/.test(location.search) ? { adv: 0, st: 0, own: [], on: '', gl: 3, gc: 40, sb: 0 } : null)); if (!xm) return []; // v13: зима — подарок дня, наряд, снежок, подарить
          const DS9 = { kolpak: 'колпак', mish: 'мишура', roga: 'рожки', snezh: 'снежинка', venok: 'венок', zvezda: 'звезда' }, DN9 = { kolpak: 'Колпак Деда Мороза', mish: 'Мишура', roga: 'Оленьи рожки', snezh: 'Снежинка-заколка', venok: 'Венок из остролиста', zvezda: 'Звезда над головой' };
          const near = () => { const P = window.__panel, st = P && P.state, mine = String((me && me.n) || '').toLowerCase(), seen = {}, L = [];
            Object.values((st && st.locs) || {}).forEach(arr => (arr || []).forEach(t => { const n = String(t[0]); if (!n || n.toLowerCase() === mine || seen[n.toLowerCase()]) return; seen[n.toLowerCase()] = 1; L.push(n); })); return L.sort((a, b) => a.localeCompare(b)); };
          const adv = ['🎁', 'Подарок дня', 'подарок', '', xm.adv ? `есть · серия ${xm.st}` : `серия ${xm.st}${(xm.st + 1) % 7 === 0 ? ' · ★ легенд.' : (xm.st + 1) % 3 === 0 ? ' · редкий' : ''}`]; if (xm.adv) adv._soft = 1;
          const own = (xm.own || []).map((id, i) => ({ label: (DN9[id] || id) + (xm.on === id ? ' ✓' : ''), sub: xm.on === id ? 'надето' : 'надеть', arg: String(i + 1), dis: xm.on === id }));
          const dress = ['🎀', 'Наряд', 'наряд', () => own.length ? own.concat(xm.on ? [{ label: 'Снять украшение', arg: 'снять' }] : []) : [{ label: 'Украшений пока нет', sub: 'они бывают в новогодних коробках', dis: true }], xm.on ? DS9[xm.on] || xm.on : own.length ? 'не надето' : 'пока нет'];
          const snow = ['❄', 'Снежок', 'снежок', () => [{ label: 'В кого попадётся', sub: 'случайный герой рядом', arg: '' }].concat(near().slice(0, 30).map(n => ({ label: n, sub: 'нужно быть в одной локации', arg: n }))), xm.sb > 0 ? `лепится… ${xm.sb} с` : 'кинуть!']; if (xm.sb > 0) snow._soft = 1;
          const gift = ['🎁', 'Подарить коробку', 'подарить', () => near().slice(0, 40).map(n => ({ label: n, sub: `коробка за ${xm.gc} з`, arg: n, confirm: `Подарить ${n} новогоднюю коробку за ${xm.gc} золота?`, dis: (me.gold || 0) < xm.gc || xm.gl <= 0 })), xm.gl > 0 ? `коробку другому игроку · ${xm.gc} з · можно ещё ${xm.gl}` : 'коробки другим на этот стрим закончились']; if (xm.gl <= 0) gift._soft = 1;
          const wn0 = ref && ref.wn, hor = ['🎶', 'Хоровод', 'хоровод', () => { if (window.__hor) window.__hor.open(); return null; }, xm.hd ? `сегодня ${xm.hd}%` : 'у ёлки, под музыку'];
          const top0 = (wn0 && wn0.top) || (/[?&]winter=1/.test(location.search) ? [['Phacia', 64], ['aascron', 51], ['meyrint', 37]] : []), mp = (wn0 && wn0.mp) || 50, my = xm.pts || 0;
          const rate = ['🏆', 'Рейтинг ивента', '', () => { const td = xm.td || 0, tn = xm.tn || 0, B = [{ note: 1, label: `Твои очки: ${my}` + (my >= mp ? ' ✓' : ` из ${mp}`), lines: [['Подарок под ёлкой 28.12', my >= mp ? 'будет ✓' : `ещё ${mp - my} очк.`, my >= mp ? 'nx' : '']] }]; // 1.12: проще и ровнее
            if (top0.length) B.push({ note: 1, label: 'Лидеры ивента', lines: top0.map((t, i) => [`${['🥇', '🥈', '🥉'][i] || (i + 1) + '.'} ${t[0]}`, `${t[1]} очк.`, i < 3 ? 'nx' : '']) });
            if (tn) B.push({ note: 1, label: 'Реальные призы', lines: [['Дней в чате', `${td} из ${tn}` + (td >= tn ? ' ✓' : ''), td >= tn ? 'nx' : ''], ['Какой день считается', `${xm.tm || 3}+ сообщения, не команды`, '']] });
            B.push({ note: 1, label: 'Как получить очки', lines: [['Подарок дня', '+5', ''], ['Хоровод', 'до +4', ''], ['Подарить коробку', '+3', ''], ['Рыбалка', '+1, редкая рыба +2', ''], ['Уборка после эльфов', '+1…3', ''], ['Украсить Древня', '+2', ''], ['Снежки', 'до +3', '']] }); return B; }, my >= mp ? `${my} ✓` : `${my} из ${mp}`];
          const horOn = (wn0 && wn0.intro) || /[?&]winter=1/.test(location.search);
          const deco = (() => { const wn = ref && ref.wn; if (!wn || !wn.intro) return []; // v12: нарядить Древня
          const full = wn.st >= 5, mine = me ? +me.wd9 || 0 : 0, sh = wn.sh, d = full && sh ? ['✨', 'Огни Древня', 'украсить', '', mine >= wn.per ? 'на этот стрим хватит' : sh[2] ? `сияет! +10% золота и опыта · сегодня ${sh[0]}/${sh[1]}` : `сегодня ${sh[0]}/${sh[1]} · ${wn.cost} з`] : ['🎄', 'Украсить Древня', 'украсить', '', full ? 'наряжен полностью ✨' : mine >= wn.per ? 'на этот стрим хватит' : wn.gt && wn.d >= wn.need ? `этап ${wn.st + 1} — с ${wn.gt} · в запас` : `${wn.d}/${wn.need} · этап ${wn.st}/5 · ${wn.cost} з`]; /* 3.12: этапы по датам и «Сияние» */
          if ((full && !sh) || mine >= wn.per) d._soft = 1;
          { const left9 = Math.max(0, wn.per - mine), info = full && sh ? [{ note: 1, label: sh[2] ? '✨ Древень сияет — бонус уже работает' : '✨ Сияние Древня', sub: sh[2] ? 'Огни горят: у всех игроков +10% к золоту из походов и опыту. Чтобы они не погасли, сегодня тоже нужно собрать норму.' : 'Огни пока не горят.' },
                { note: 1, label: 'Зачем', sub: 'Пока Древень сияет, у всех игроков +10% к золоту из походов и +10% к опыту. Это общий бонус: стараются все, получают все.' },
                { note: 1, label: 'Как поддерживать', sub: `Вешайте украшения на Древня. Когда за день все вместе повесят ${sh[1]}, огни загорятся и будут гореть до конца следующего дня. Каждый день счёт начинается с нуля.`},
                { note: 1, label: 'Если огни погаснут', sub: 'Пропадёт только бонус +10%. Наряд Древня и награды остаются, ничего не сгорает. Соберите норму в любой следующий день — огни зажгутся снова.' },
                { note: 1, label: '', lines: [['Сегодня повешено', `${sh[0]} из ${sh[1]}`, sh[0] >= sh[1] ? 'nx' : '']] }]
              : [{ note: 1, label: 'Как наряжать Древня', sub: `Каждое украшение двигает общий наряд. Когда этап собран, все, кто вешал украшения на этом этапе, получают золото. Этап 4 открывается 14 декабря, этап 5 — 21 декабря; лишние украшения до этого копятся в запасе. После полного наряда начнётся «Сияние».` }];
            d[3] = () => info.concat([{ note: 1, label: '', lines: [['Одно украшение', `${wn.cost} золота`, ''], ['С одного героя', `до ${wn.per} за стрим`, ''], ['Ты сегодня', `осталось ${left9} из ${wn.per}`, left9 ? 'nx' : 'mx']] }, { label: full && sh ? '✨ Поддержать огни' : '🎄 Повесить украшение', sub: `${wn.cost} з`, arg: '', dis: !left9 }]); }
          return [d]; })()[0];
          const it = (b, extra) => Object.assign({ label: b[0] + ' ' + b[1], sub: b[4] || '', cmd: b[2], arg: typeof b[3] === 'string' ? b[3] : '' }, typeof b[3] === 'function' ? { next: b[3]().map(o => Object.assign({ cmd: b[2] }, o)) } : {}, b._soft ? { soft: 1 } : {}, extra || {});
          const L = [it(adv)]; if (horOn) L.push({ label: '🎶 Хоровод', sub: hor[4], fn: () => { if (window.__hor) window.__hor.open(); } }); if (deco) L.push(it(deco));
          if (me && me.xm && me.xm.tg > 0) L.unshift(me.xm.tg === 1 ? { label: '🎄 Подарок под ёлкой', sub: 'итоги ивента — открыть!', cmd: 'ёлка' } : { label: '🎄 Подарок под ёлкой', sub: 'уже открыт ✓', dis: 1, cmd: 'ёлка' }); // 28.11: финал ивента
          if (me && me.xm && me.xm.gq && me.xm.gq.length) L.unshift({ label: '🎁 Открыть подарок', sub: 'от ' + me.xm.gq[0] + (me.xm.gq.length > 1 ? ` · всего ${me.xm.gq.length}` : ''), cmd: 'распаковать' });
          { const gN = gift[3](); L.push(it(snow), gN.length ? it(gift) : { label: '🎁 Подарить', sub: 'рядом никого нет', dis: 1 }); } // 2.12: и на маленьком пульте — снежок и подарок кнопками (на большом экране ещё и нажатием на героя)
          L.push(it(dress), { label: '🏆 Рейтинг ивента', sub: `твои очки: ${my}`, next: rate[3]() });
          return { L, sub: xm.adv ? (xm.hd ? `хоровод ${xm.hd}%` : 'хоровод, ёлка, снежки') : 'подарок дня ждёт!' }; })();
      if (!W || Array.isArray(W)) return []; return [['🎄', 'Новый год', 'подарок', () => W.L, W.sub]]; };
    // 28.11: подарки от других игроков — лежат нераспакованными, открываются отсюда (и из инвентаря)
    // 30.11: набег эльфов — кнопка уборки во всех локациях, открывает мини-игру (elf.js); итог игра получает как «купить уборка <очки> <tok>»
    const dailyBtn = () => { const d = me && me.dl; if (!d) return []; const done = d.l.filter(t => t[1] >= t[2]).length, J = n => n === 1 ? 'жетон' : n < 5 ? 'жетона' : 'жетонов';
      const tr = d.tr.map(t => [`${t[0]} из ${d.l.length}`, (t[3] ? `${t[3]} з` : '') + (t[2] && t[3] ? ' + ' : '') + (t[2] ? String(t[2]).toLowerCase() : '') + (t[4] ? ` + ${t[4]} ${J(t[4])}` : '') + (t[1] ? ' ✓' : ''), t[1] ? 'nx' : '']);
      return [['📋', 'Задания дня', 'задания', () => [{ note: 1, label: `Выполнено ${done} из ${d.l.length}`, lines: d.l.map(t => [t[0], t[1] >= t[2] ? '✓' : `${t[1]}/${t[2]}`, t[1] >= t[2] ? 'nx' : '']) },
        { note: 1, label: 'Награды за рубежи', lines: tr.concat([[`Неделя: все задания ${d.wn} дн.`, d.wg ? 'получено ✓' : `${d.wk}/${d.wn} · золотой сундук + 3 ${J(3)}`, d.wg ? 'nx' : '']]) },
        { note: 1, label: `Жетоны: ${d.tok}`, lines: [['Тратятся у бродячего торговца', 'пн, ср и пт', '']] }], `${done}/${d.l.length}${d.tok ? ` · ${d.tok} ${J(d.tok)}` : ''}`]]; };
    // 4.12: реликвии — создание и улучшение у Бруно, надеть/снять в «Мой герой»
    const REL_IC = { fang: '🦇', coin: '🪙', banner: '🛡', heart: '🌿', horn: '🔥', bell: '🎐', sickle: '🌾', lure: '🎣' };
    const relBruno = () => { const R = ref && ref.rl, r = me && me.rl; if (!R || !r) return [];
      const head = { note: 1, label: '💎 Реликвии', sub: `Бруно выковывает и улучшает реликвии: у каждой своё свойство и 10 уровней, а реликвию 10-го уровня можно пробудить до 11-го за 🌑 камни глубин. Надета может быть одна (сменить — «Мой герой» → «Реликвия»).\nЭссенция чудищ ✧ — с побед над боссами (героический — больше).\nУ тебя: ✧ ${r.e} · ${(me.gold || 0)} з · ${((me.mc || {}).tok) || 0} жет. · 🌑 ${+r.ds || 0}` + (r.ok ? '' : `\nРеликвии открываются с ${R.m} уровня.`) };
      return [head].concat(R.l.map(([id, nm, d1, d10]) => { const L = r.l[id], lv = L ? L[0] : 0, aw = lv === 10 && R.c11, max = lv >= 11 || (lv >= 10 && !aw);
        if (aw) { const ds = +r.ds || 0, miss = ds < R.c11 ? `${R.c11 - ds} 🌑` : ''; return { label: `${REL_IC[id] || '💎'} ${nm} · 10 ур.`, rows: [['oeff', `✨ сейчас: ${L[1]}`], ['oslot', `🌑 пробуждённая, 11 ур.: ${L[2] || ''}`], ['oprice', `Пробудить: ${R.c11} 🌑 камней глубин`]].concat(miss ? [['omiss', 'Не хватает: ' + miss + ' (камни — в подземелье с 5-го этажа)']] : []), arg: 'лавка реликвия ' + id, cls: 'mcit', dis: !r.ok || !!miss, confirm: `Пробудить «${nm}» до 11 ур. за ${R.c11} 🌑 камней глубин?` }; } // 11.12
        const c = R.c[lv];
        const miss = c ? [r.e < c[0] ? (c[0] - r.e) + ' ✧' : '', (me.gold || 0) < c[1] ? (c[1] - (me.gold || 0)) + ' з' : '', c[2] && (((me.mc || {}).tok) || 0) < c[2] ? (c[2] - (((me.mc || {}).tok) || 0)) + ' жет.' : ''].filter(Boolean).join(', ') : '';
        const price = c ? `${c[0]} ✧ + ${c[1]} з` + (c[2] ? ` + ${c[2]} жет.` : '') : '';
        return { label: `${REL_IC[id] || '💎'} ${nm}` + (lv ? ` · ${lv} ур.` : ''), rows: (lv ? [['oeff', `✨ сейчас: ${L[1]}`]].concat(max ? [] : [['oslot', `на ${lv + 1} ур.: ${L[2] || ''}`]]) : [['oeff', `✨ на 1 ур.: ${d1}`], ['oslot', `на 10 ур.: ${d10}`]]).concat(max ? [['oinf', '✓ максимальный уровень']] : [['oprice', `${lv ? 'Улучшить' : 'Выковать'}: ${price}`]].concat(miss ? [['omiss', 'Не хватает: ' + miss]] : [])), arg: 'лавка реликвия ' + id, cls: 'mcit', dis: max || !r.ok || !!miss, confirm: `${lv ? `Улучшить «${nm}» до ${lv + 1} ур.` : `Выковать «${nm}»`} за ${price}?\nНа 10-м уровне: ${d10}.` }; })); };
    const relCost = c => c ? `${c[0]} ✧ + ${c[1]} з` + (c[2] ? ` + ${c[2]} жет.` : '') : '';
    const relMine = () => { const R = ref && ref.rl, r = me && me.rl; if (!R || !r) return [];
      const head = { note: 1, label: '💎 Реликвии', sub: `Надета может быть одна — нажми, чтобы надеть. Улучшает и выковывает новые Старьёвщик Бруно в свой день («Торговец» → «💎 Реликвии»), у каждой 10 уровней, 10-й можно пробудить до 11-го за 🌑 камни глубин.\nЭссенция ✧ — с побед над боссами. У тебя: ✧ ${r.e} · 🌑 ${+r.ds || 0}.` + (r.ok ? '' : ` Реликвии — с ${R.m} уровня.`) + (r.br ? ' Бруно сегодня здесь!' : '') };
      const own = R.l.filter(x => r.l[x[0]]).map(([id, nm, , d10]) => { const L = r.l[id], lv = L[0], c = R.c[lv];
        return { label: `${REL_IC[id] || '💎'} ${nm} · ${lv} ур.${lv >= 11 ? ' · 🌑 пробуждённая' : ''}`, rows: [r.on === id ? ['oinf', '✓ надета'] : null, ['oeff', `✨ сейчас: ${L[1]}`]].concat(lv < 10 ? [['oslot', `на ${lv + 1} ур.: ${L[2] || ''}`], ['oprice', `Улучшить у Бруно: ${relCost(c)}`]] : lv === 10 && R.c11 ? [['oslot', `🌑 на 11 ур.: ${L[2] || ''}`], ['oprice', `Пробудить у Бруно: ${R.c11} 🌑 камней глубин`]] : [['oinf', '✓ максимальный уровень']]).filter(Boolean), arg: 'реликвия ' + id, cmd: 'купить', dis: r.on === id, confirm: `Надеть «${nm}»? Надета может быть только одна реликвия.` }; });
      const rest = R.l.filter(x => !r.l[x[0]]).map(([id, nm, d1, d10]) => ({ label: `${REL_IC[id] || '💎'} ${nm}`, rows: [['olim', 'ещё нет'], ['oeff', `✨ на 1 ур.: ${d1}`], ['oslot', `на 10 ур.: ${d10}`], ['oprice', `Выковать у Бруно: ${relCost(R.c[0])}`]], dis: true }));
      return [head].concat(own).concat(r.on ? [{ label: 'Снять реликвию', arg: 'реликвия снять', cmd: 'купить', confirm: 'Снять реликвию?' }] : []).concat(rest); };
    const relBtn = () => { const r = me && me.rl; if (!r || !(r.ok || Object.keys(r.l).length)) return []; const on = r.on && ((ref && ref.rl && ref.rl.l.find(x => x[0] === r.on)) || [])[1];
      return [['💎', 'Реликвия', 'реликвия', relMine, on ? `${REL_IC[r.on] || ''} ${on} · ${r.l[r.on][0]} ур.` : `не надета · ✧ ${r.e}`]]; };
    // 7.12: ⚜ легендарные сеты — части своего класса, бонусы 2/4, осколки, выбор части с доски почёта
    const lgBtn = () => { const L = me && me.lgx, S = ref && ref.lgs; if (!L || !S || !L.s.length) return []; const own = new Set(L.own || []), icK = id => ref.ic ? (window.__eqIcK ? window.__eqIcK(id) : id) : '';
      const best = L.s.reduce((a, x) => x[1] > a[1] ? x : a, ['', 0]), bd = S.find(x => x[0] === best[0]);
      const list = () => { const out = [{ note: 1, label: '⚜ Легендарные сеты', sub: `4 части: оружие, броня, левая рука, амулет. Бонус — за 2 и за 4 надетые части одного сета.\nГде взять: стражи подземелья с 7 этажа, победа на доске почёта 3 недели подряд (часть на выбор), героический босс (топ-3 по урону, редко).\nПовтор — осколок легенды ✦; 5 осколков → любая недостающая часть у кузнеца. Часть приходит +0 — точить с нуля; +6…+10 ещё и за 🌑 камни глубин.\nУ тебя: ✦ ${L.sh}/5` + (L.pk ? ` · можно взять часть: ${L.pk}` : '') }];
        if (best[1] >= 2 && me.au && me.au.on) { const an = (((ref.au || []).find(a => a[0] === me.au.on)) || [])[1] || me.au.on; out.push({ label: '✨ Показать ауру сета', rows: [['oeff', `сейчас видна твоя аура «${an}» — аура сета скрыта`], ['oslot', 'снимет декоративную ауру; надеть её снова — «Аура»']], cmd: 'снять', arg: 'аура', confirm: `Снять ауру «${an}», чтобы была видна аура сета?` }); } /* 8.12: либо своя аура, либо аура сета */
        L.s.forEach(([k, n]) => { const d = S.find(x => x[0] === k); if (!d) return; const parts = (ref.eq || []).filter(i => i[9] === k && (!i[4] || i[4].includes(me.cls)));
          out.push({ note: 1, label: `${d[2]} ${d[1]} · надето ${n}/4`, sub: `2 части: ${d[4]}${n >= 2 ? ' ✓' : ''} · 4 части: ${d[5]}${n >= 4 ? ' ✓' : ''}` });
          parts.forEach(i => { const has = own.has(i[0]), on = Object.values(me.eqOn || {}).includes(i[0]), slot = (SLOT_RU[i[3]] || i[3]) + (i[6] ? ' · ' + i[6] : '');
            if (has) out.push({ ic: icK(i[0]), label: i[1] + (on ? ' · надето' : ''), sub: slot, arg: i[0], dis: on, confirm: `Надеть «${i[1]}»?` });
            else if (L.pk) out.push({ ic: icK(i[0]), label: i[1] + ' — взять', sub: slot + '\nнаграда доски почёта', arg: 'легенда взять ' + i[1], confirm: `Взять «${i[1]}» как награду доски почёта?` });
            else if (L.sh >= 5) out.push({ ic: icK(i[0]), label: i[1] + ' — выковать', sub: slot + '\nкузнец: 5 осколков ✦', arg: 'легенда ковать ' + i[1], confirm: `Выковать «${i[1]}» за 5 осколков?` });
            else out.push({ ic: icK(i[0]), label: i[1] + ' — ещё нет', sub: slot, dis: true }); }); });
        return out; };
      return [['⚜', 'Легенд. сеты', 'экип', list, best[1] >= 2 && bd ? `${bd[2]} ${bd[1]} · ${best[1]}/4` : `✦ ${L.sh}/5` + (L.pk ? ' · выбор!' : '')]]; };
    // 10.12: 🌟 мастерство — после 40 уровня опыт идёт в очки, +0,5% за очко (до 20)
    const mastBtn = () => { const m = me && me.ms; if (!m) return []; const [pts, a, hp, hl, mx] = m, used = a + hp + hl;
      const list = () => [{ note: 1, label: '🌟 Мастерство', sub: `Уровень 40 — максимум. Дальше опыт копится в очки мастерства: одно очко — +0,5% навсегда к атаке, здоровью или получаемому лечению. Всего можно получить ${mx}.\nПолучено ${used + pts}/${mx} · вложено ${used} · свободных ${pts}` },
        { label: `⚔ Атака +${(a * 0.5).toFixed(1)}%`, sub: pts > 0 ? 'вложить очко: +0,5% к урону' : 'нет свободных очков', arg: 'мастерство атака', dis: !(pts > 0) },
        { label: `❤ Здоровье +${(hp * 0.5).toFixed(1)}%`, sub: pts > 0 ? 'вложить очко: +0,5% к здоровью' : 'нет свободных очков', arg: 'мастерство здоровье', dis: !(pts > 0) },
        { label: `✚ Лечение +${(hl * 0.5).toFixed(1)}%`, sub: pts > 0 ? 'вложить очко: +0,5% ко всему лечению, которое получаешь: от союзников, зелий, костра, передышки, Клыка вампира' : 'нет свободных очков', arg: 'мастерство лечение', dis: !(pts > 0) }];
      return [['🌟', 'Мастерство', 'экип', list, pts > 0 ? `свободно: ${pts}` : `${used + pts}/${mx}`]]; };
    // 10.12: ⭐ перерождение — с 40 ур.; звезда +2% атаки и здоровья, +3% золота; лесенка по мастерству
    const rebBtn = () => { const r = me && me.rb; if (!r) return []; const [n, need, cap, have] = r, lv = +me.lv || 1; if (lv < cap && !(n > 0)) return [];
      const ready = need >= 0 && lv >= cap && have >= need, stars = n ? '★'.repeat(n) : 'пока нет';
      const req = need < 0 ? 'У тебя все 5 звёзд — это максимум.' : `Звезда ${n + 1}: нужен ${cap} уровень${need ? ` и ${need} ${need === 4 ? 'очка' : 'очков'} мастерства (у тебя ${have})` : ''}.`;
      const list = () => [{ note: 1, label: '⭐ Перерождение', sub: `Уровень и опыт сбрасываются на 1, всё остальное остаётся: снаряжение, реликвии, питомцы, золото и мастерство. За каждое перерождение — звезда (+2% атаки и здоровья, +3% золота навсегда, до 5 звёзд) и золотой сундук. На 3-й звезде над героем идёт серебряный звездопад, на 5-й — золотой.\nТвои звёзды: ${stars}${n ? ` · сейчас +${n * 2}% атаки и здоровья, +${n * 3}% золота` : ''}. ${req}` },
        ...(need < 0 ? [] : [{ label: `⭐ Переродиться — звезда ${n + 1}`, sub: ready ? 'уровень станет 1 — герой будет слабее, пока снова не прокачается' : 'пока нельзя: ' + req, arg: 'перерождение да', dis: !ready, confirm: `Переродиться? Уровень станет 1, опыт обнулится. Взамен — звезда ${n + 1}/5 и золотой сундук.` }])];
      return [['⭐', 'Перерождение', 'экип', list, need < 0 ? '★★★★★' : ready ? 'можно!' : (n ? '★'.repeat(n) : `${lv}/${cap}`)]]; };
    // 4.12: 🎡 колесо фермы (бустеры)
    const wheelBtn = () => { const w = me && me.wh; if (!w) return []; const R = (ref && ref.wh) || {}, TN = ['', 'Садовник', 'Фермер', 'Меценат'];
      const list = () => [{ note: 1, label: '🎡 Колесо фермы', sub: (w.t ? `Ты ${TN[w.t]} на Бусти: ${w.t} ${w.t === 1 ? 'вращение' : 'вращения'} в неделю (копится максимум за 2 недели) и +1 за салат раз в неделю.` : 'Подписка закончилась — можно докрутить оставшиеся вращения.') + ` Сейчас вращений: ${w.n}. Колода фермы: ${w.d}/12 карточек.` },
        { label: '🎡 Крутить колесо', sub: w.n > 0 ? `осталось вращений: ${w.n}` : 'вращений пока нет', arg: 'колесо', cmd: 'купить', dis: !(w.n > 0) },
        { note: 1, label: 'Что может выпасть', lines: (w.s || R.s || []).map(x => [x[0], '', '']) }];
      return [['🎡', 'Колесо', 'колесо', list, w.n > 0 ? `вращений: ${w.n}` : 'вращений нет']]; };
    // 5.12: 👑 раздел «Бусти» — все функции бустеров в одной кнопке с сиянием, на каждой локации (кроме босса)
    const dngOpts = () => { const d = me && me.dg; if (!d) return []; let L = []; // 5.12: 🗝 подземелье
      const bag = d.r && d.r[11], bagTx = bag ? [bag[0] ? `💰 ${bag[0]}` : '', bag[1] ? `✧ ${bag[1]}` : '', bag[2] ? `🌑 ${bag[2]}` : '', bag[3] ? `✦ ${bag[3]}` : '', bag[4] ? `🍀 ${bag[4]}` : '', bag[5] ? `🌟 ${bag[5]}` : '', bag[6] ? `🎁 ${bag[6]}` : '', bag[7] ? `🗝 ${bag[7]}` : ''].filter(Boolean).join(' · ') : ''; /* 10.12: мешок */
      { const W = ref.dwk; if (W) L.push({ note: 1, label: '📅 Неделя: ' + W[1], sub: W[2] + ' · меняется каждый понедельник' }); } /* 11.12: условия недели */
      if (bagTx) L.push({ note: 1, label: '🎒 Твой мешок', sub: `${bagTx} — золото уже с бонусом ×${(bag[8] / 100).toFixed(2)} · погибнешь — мешок пропадёт` });
      L.push({ note: 1, label: '', pre: 1, sub: '⚔ Этаж — от 3 до 5 боёв и иногда особые комнаты, всё в случайном порядке. В конце 🔥 костёр и 💀 страж.\n\n🎲 Этажи выстраиваются случайно — заранее известно только испытание этажа (с 3 этажа, +1 ✧ за него). У каждого зала свои ловушки — смотри по сторонам.\n\n⬇ После стража каждый сам решает: глубже (сложнее и богаче) или выйти с добычей.\n\n🎒 Всё, что падает за этажи, копится в мешке и выдаётся только при выходе. Погиб — мешок пропал. При выходе +5% золота за каждый пройденный этаж и +10% за каждого спутника. В мешке: ✧ эссенция, 💰 золото, 🎁 сундук стража, а глубже — 🌑 камни, ✦ осколки, 🍀 свитки и части сетов.\n\nСоло или отряд до 5 — этаж подстраивается, вместе идти легче.\n\n🎁 Награда — всё в мешке: забираешь, когда выходишь.' });
      L.push({ note: 1, label: '', lines: [['🗝 Ключей', `${d.k}${d.fr ? ' (1 бесплатный на этом стриме)' : ''}`], ['🏆 Твой рекорд', `этаж ${d.b || 0}`], ['✧ Эссенция', `${d.ess}`], ['🌑 Камень глубин', `${d.st}`]].concat(d.wk && d.wk[0] ? [['👥 Неделя, отряд', `этаж ${d.wk[0][0]} — ${d.wk[0][1]}`]] : [], d.wk && d.wk[1] ? [['⚔ Неделя, соло', `этаж ${d.wk[1][0]} — ${d.wk[1][1]}`]] : []) });
      { const T = ref.dtop || []; if (T.length) L.push({ note: 1, label: '🏆 Рейтинг недели', lines: T.map(([n, f, so], i) => [`${['🥇', '🥈', '🥉'][i] || (i + 1) + '.'} ${n}`, `этаж ${f}${so ? ' · соло' : ''}`, '']) }); } /* 6.12d2 */
      L.push({ label: '📖 Как устроено подземелье', sub: 'этажи, ловушки, особые комнаты, награды', fn: () => window.RPGGuide && RPGGuide.open('dng') });
      L.push({ note: 1, label: '', sub: 'Титулы за рекорд: 5 этаж — «Спелеолог», 10 — «Покоритель глубин», 15 — «Владыка подземелий», 20 — «Легенда бездны».' });
      if (!d.ok) return L.concat([{ label: '🗝 Спуститься', sub: `с ${d.mn} уровня`, dis: true }]);
      if (d.r && d.r[1]) { L = L.filter(x => !x.fn); /* 6.12r: во время решения инструкцию не открываем — таймер идёт */ if (d.r[3]) return L.concat([{ note: 1, label: '', sub: d.r[3] === 'down' ? `⬇ Ты идёшь на этаж ${d.r[0] + 1} — ждём остальных (${(d.r[9] ? Math.max(0, Math.ceil((d.r[9] - Date.now()) / 1000)) : d.r[2])} с)` : '🎒 Ты выходишь с добычей' }]);
        return L.concat([{ label: `⬇ Глубже — этаж ${d.r[0] + 1}`, sub: `что там — неизвестно · сложнее и богаче · погибнешь — мешок пропадёт · ${(d.r[9] ? Math.max(0, Math.ceil((d.r[9] - Date.now()) / 1000)) : d.r[2])} с на решение`, cmd: 'купить', arg: 'подземелье глубже' }, { label: '🎒 Выйти с добычей', sub: bagTx ? 'забрать мешок: ' + bagTx : 'забрать мешок', cmd: 'купить', arg: 'подземелье выйти' }]); }
      const ev = d.r && d.r[8]; if (ev) { const [k, t0, my, it, until] = ev, t = until ? Math.max(0, Math.ceil((until - Date.now()) / 1000)) : t0; /* 6.12p: остаток по времени окончания */ // 6.12: встречи на этаже
        if (k === 'camp') { const lg = Array.isArray(it) ? +it[0] || 0 : 0, wd = Array.isArray(it) ? +it[1] || 0 : 0, P = [10, 25, 40]; /* 6.12: костёр горит от брёвен */ return [{ note: 1, label: '', sub: `🔥 Привал у костра · 🪵 в костре ${lg}/3${lg ? ' — отряд +' + P[lg - 1] + '% HP' : ''} · ⏳ осталось ${t} с. Дальше — 💀 страж этажа` }, { label: lg >= 3 ? '🔥 Костёр горит вовсю' : lg ? '🪵 Подкинуть бревно' : '🔥 Зажечь костёр', sub: lg >= 3 ? 'в костре 3 бревна — больше не влезет' : wd < 1 ? 'у тебя нет дерева — его добывают в походах и сундуках' : `у тебя ${wd} дерева · следующее бревно — отряд +${[10, 15, 15][lg]}% HP (всего ${P[lg]}%)`, cmd: 'купить', arg: 'подземелье дерево', dis: lg >= 3 || wd < 1 }].concat(L.filter(x => !x.fn)); } /* 6.12: костёр сверху, инструкцию во время привала не открываем */
        if (k === 'shop') return [].concat(my === 'done' ? [{ note: 1, label: '', sub: `🧙 Ты закончил с покупками — ждём отряд (${t} с)` }] : [{ note: 1, label: '', sub: `🧙 Подземный торговец · ⏳ осталось ${t} с · у тебя ${me.gold != null ? me.gold + ' з' : ''}` }].concat(it.map(x => ({ label: x[1], sub: `${x[2] < 0 ? 'тебе +' + (-x[2]) : x[2]} з · ${x[3]}`, cmd: 'купить', arg: 'подземелье купить ' + x[0] })), [{ label: '✅ Готово', sub: 'больше ничего не нужно', cmd: 'купить', arg: 'подземелье купить готово' }]));
        if (k === 'vault') return [].concat(my ? [{ note: 1, label: '', sub: `💰 Ты открыл сундук №${my} — ждём отряд (${t} с)` }] : [{ note: 1, label: '', sub: `💰 Сокровищница — выбери один сундук · ⏳ осталось ${t} с. Говорят, один может кусаться…` }].concat([1, 2, 3].map(n => ({ label: `💰 Сундук №${n}`, sub: 'золото, ✧ эссенция, может ключ', cmd: 'купить', arg: 'подземелье сундук ' + n }))));
        if (k === 'statue') return [].concat(my ? [{ note: 1, label: '', sub: `🗿 Статуи уже коснулся ${my} — её сила ушла` }] : [{ label: '🗿 Коснуться статуи', sub: `благословение или проклятье достанется лишь одному — кто первый коснётся · ⏳ осталось ${t} с`, cmd: 'купить', arg: 'подземелье статуя' }]); }
      if (d.r && !d.lp && !d.r[1]) L.push({ label: '🎃 Зажечь тыквенный фонарь', sub: `1 тыква (у тебя ${d.pk || 0}) · ${d.nc ? 'на этаже нет костра — перед стражем привал у фонаря, +15% здоровья отряду' : 'покажет, что во всех комнатах этажа'}`, cmd: 'купить', arg: 'подземелье фонарь', dis: !(d.pk > 0), confirm: 'Потратить тыкву на фонарь для этого этажа?' });
      else if (d.r && d.lp) L.push({ note: 1, label: '', sub: '🎃 На этом этаже горит тыквенный фонарь' });
      if (d.r) return L.concat([{ note: 1, label: '', sub: `Ты в подземелье: этаж ${d.r[0]}${d.r[6] ? ' · ' + ({ dark: '🌑 Тьма', rage: '😡 Ярость', nocamp: '🚫 Без костра', traps2: '⚠ Злые ловушки' }[d.r[6]] || '') : ''}, в отряде ${d.r[4]}${d.r[7] ? '\nКарта: ' + d.r[7] : ''}` }]);
      if (d.q) L.push({ label: '🚪 Выйти из очереди', sub: `в отряде ${d.q[0]} из ${d.q[1]} · уходим, как наберётся 5 или через 3 минуты`, cmd: 'купить', arg: 'подземелье отмена' });
      else L.push({ label: '👥 В отряд', sub: d.k ? 'собрать или вступить · до 5 героев, сбор до 3 минут' : 'нет ключа', cmd: 'купить', arg: 'подземелье', dis: !d.k }, { label: '⚔ Соло', sub: d.k ? 'одному — этажи слабее, награда меньше' : 'нет ключа', cmd: 'купить', arg: 'подземелье соло', dis: !d.k, confirm: 'Спуститься в подземелье одному?\nУйдёт 1 ключ.' });
      L.push({ label: '🎃 Тыквенный ключ — 2 тыквы', sub: `у кузнеца · без ограничения в день · у тебя тыкв: ${d.pk || 0}`, cmd: 'купить', arg: 'подземелье тыквенный ключ', dis: !(d.pk >= 2), confirm: 'Отдать 2 тыквы кузнецу за ключ подземелья?' });
      L.push({ label: `🗝 Купить ключ — ${d.kg} з + ${d.kt} жет.`, sub: d.bt ? 'у кузнеца · раз в день' : 'сегодня уже покупал(а)', cmd: 'купить', arg: 'подземелье ключ', dis: !d.bt || (me.gold || 0) < d.kg, confirm: `Купить ключ подземелья за ${d.kg} золота и ${d.kt} жетона?` });
      return L; };
    window.__dailyMenu = () => { const b = dailyBtn(); if (b.length) choose(b[0], b[0][3](), '📋 Задания дня'); }; /* 6.12z6: из блока «Задания» */
    // 21.12: талисманы — все купленные остаются у героя, надет один; сменить — «Мой герой» → «Талисман»
    const charmMine = () => { const L = (me && me.mc && me.mc.chs) || []; if (!L.length) return [];
      const on = L.find(x => x[3]); const head = { note: 1, label: '🔸 Талисманы', sub: 'Все купленные талисманы остаются у тебя — надет может быть один, нажми, чтобы сменить. Новые продаёт Старьёвщик Бруно в свой день.' };
      return [head].concat(L.map(([id, nm, d, isOn]) => ({ label: `🔸 ${nm}`, rows: [isOn ? ['oinf', '✓ надет'] : null, ['oeff', `✨ ${d}`]].filter(Boolean), arg: 'талисман ' + id, cmd: 'купить', dis: !!isOn, confirm: `Надеть «${nm}»? Надет может быть только один талисман.` })))
        .concat(on ? [{ label: 'Снять талисман', arg: 'талисман снять', cmd: 'купить', confirm: 'Снять талисман?' }] : []); };
    window.__charmMenu = () => { const o = charmMine(); if (o.length) choose(['🔸', 'Талисман', 'талисман', '', ''], o, '🔸 Талисман'); };
    window.__relMenu = () => { const o = relMine(); if (o.length) choose(['💎', 'Реликвия', 'реликвия', '', ''], o, '💎 Реликвия'); }; // 8.12: из слота на карточке героя
    window.__petMenu = () => { const o = pets(); if (o.length) choose(['🐾', 'Питомец', 'экип', '', ''], o, '🐾 Питомец'); };
    window.__relIc = id => REL_IC[id] || '💎';
    window.__dngLog = () => { try { const d = me && me.dg, ev = d && d.r && d.r[8]; if (!ev || ev[0] !== 'camp') return; fire('купить', 'подземелье дерево', '🪵 Бревно в костёр'); } catch (e) { } }; // 8.12
    window.__fameOpen = () => { const WL = ref.wall || [], FM = ref.fm || [], IC = { boss: '⚔', season: '🏅', medal: '🏅', trophy: '🏆', ach: '⭐', heroday: '🌟', heroweek: '👑', gm: '👑', build: '🏗', buff: '✨', goal: '🎯', prize: '🎁', cosmetic: '✨' }; /* 11.12: 🏛 Зал славы — отдельная кнопка */
      const dd = ms => { const d = new Date(+ms); return isNaN(d) || !+ms ? '' : d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }); };
      choose(['🏛', 'Зал славы', 'купить', '', ''], [{ note: 1, label: '🏛 Стена славы', sub: 'Герои, которым выпал реальный приз «Имя на стене славы». Ник остаётся здесь навсегда, а когда такой герой приходит на стрим — его торжественно приветствуют.' }, { note: 1, label: '', lines: WL.length ? WL.map(([u, t, n]) => [`🏛 ${u}`, (n > 1 ? `×${n} · ` : '') + dd(t), '']) : [['пока никого — первый ник впереди', '', '']] },
        { note: 1, label: '★ Зал славы — последние подвиги', lines: FM.length ? FM.map(([t, k, x]) => [`${IC[k] || '★'} ${x}`, dd(t), '']) : [['подвиги впереди', '', '']] }], '🏛 Зал славы'); };
    window.__dngMenu = () => { const o = dngOpts(); if (o.length) choose(['🗝', 'Подземелье', 'купить', '', ''], o, '🗝 Подземелье'); };
    const dngBtn = () => { const d = me && me.dg; if (!d) return []; const b = ['🗝', 'Подземелье', 'купить', dngOpts, d.r ? (d.r[1] ? 'решай: глубже или выйти!' : `этаж ${d.r[0]}`) : d.q ? `очередь ${d.q[0]}/${d.q[1]}` : d.ok ? `ключей: ${d.k}` : `с ${d.mn} ур.`]; return [b]; };
    const bstInfo = () => { if (!me) return []; let seen = false; try { seen = localStorage.getItem('bst_info_seen') === '1'; } catch (e) { } // 5.12: для тех, у кого нет Бусти — что даёт подписка (подсвечена, пока не открыли)
      const T = [['🌱', 'Садовник', '199 ₽', 'b1', '', ['🎁 Каждый месяц: 🌱 15 семян, 🪙 10 Meme Coins', '🐞 Сторож гоняет жуков, автосбор и автопосев — даже в походе и без героя', '🎃 Тыквенный обмен раз в месяц', '🎡 Колесо фермы: 1 вращение в неделю', '🦄 Единорог и зелёное свечение у ника, ник в «Спасибо бустерам»', '📝 Девлоги']],
        ['🌾', 'Фермер', '399 ₽', 'b2', 'Всё, что у Садовника, только щедрее', ['🎁 Набор каждый месяц — вместо садовничьего: 🌱 20 семян, ✨ 1 волшебное семечко, 🪙 20 Meme Coins', '🎡 2 вращения колеса в неделю (вместо 1), на колесе призы богаче', '✨ Золотое свечение у ника (вместо зелёного)', '🗳 Голосования за будущее фермы', '⚔️ Скоро: раз в месяц выбор, каким будет следующий героический босс']],
        ['👑', 'Меценат', '999 ₽', 'b3', 'Всё, что у Фермера, только щедрее', ['🎁 Набор каждый месяц — вместо фермерского: 🌱 50 семян, ✨ 3 волшебных семечка, 🪙 40 Meme Coins, 2 тыквенных обмена', '🎡 3 вращения колеса в неделю, самые богатые призы', '💜 Фиолетовое свечение у ника', '🌧 Дождь над всей фермой раз в стрим: всё, что успел полить дождь, растёт 45 минут вместо 60', '🎮 Раз в месяц игра на стрим из списка стримера', '✍️ Твой предмет, блюдо или фраза торговца в игре — под твоим именем']]];
      const card = ([ic, nm, pr, cl, top, L]) => `<div class="btier ${cl}"><div class="bt-h"><span class="bt-ic">${esc(ic)}</span><b>${esc(nm)}</b><span class="bt-pr">${esc(pr)} / мес</span></div>${top ? `<div class="bt-top">${esc(top)}</div>` : ''}<ul>${L.map(x => { const m = /^(\S+)\s+(.*)$/.exec(x) || ['', '•', x]; return `<li><span class="bt-li">${esc(m[1])}</span><span>${esc(m[2])}</span></li>`; }).join('')}</ul></div>`;
      const list = () => { try { localStorage.setItem('bst_info_seen', '1'); } catch (e) { } setTimeout(() => { try { document.querySelectorAll('.bst-new').forEach(x => x.classList.remove('bst-new')); } catch (e) { } }, 0);
        return [{ html: `<div class="bst-info"><div class="bi-top"><b>👑 Бусти-пропуск фермы</b><span>Приятные удобства и красота — но не сила в бою. Без подписки эти функции закрыты.</span></div>${T.map(card).join('')}<div class="bi-foot">🔗 <a class="bi-link" href="https://boosty.to/phacia" target="_blank" rel="noopener">boosty.to/phacia</a> — выбери уровень, а после оплаты напиши стримеру свой ник на Twitch. Спасибо, что поддерживаешь ферму! 🦄</div></div>` }]; };
      const b = ['👑', 'Бусти', 'бусти', list, 'что даёт подписка']; b._bst = 2; if (!seen) b._bstNew = 1; return [b]; };
    const bstBtn = () => { const w = me && me.wh; if (!w) return bstInfo(); const R = (ref && ref.wh) || {}, t = +w.t || 0, TN = ['', 'Садовник', 'Фермер', 'Меценат'];
      const list = () => { const L = [{ note: 1, label: t ? `👑 Бусти · ты ${TN[t]}` : '👑 Бусти · подписка закончилась', sub: t ? 'Спасибо, что поддерживаешь ферму! Здесь все функции бустеров. 🦄 у ника и свечение уже работают на стриме и на сайте.' : 'Можно докрутить оставшиеся вращения колеса. Продлить подписку — boosty.to/phacia' },
        ...(() => { const bp = me.bp; if (!bp) return []; const [sd, pr, mc] = bp.p || [], VN = {}; (ref.crops || []).forEach(([id, n]) => { VN[id] = n; });
          const pk = [{ hdr: 1, label: '🎁 Бусти-набор' }, { note: 1, label: '', sub: `Каждый месяц приходит сам: 🌱 ${sd} семян` + (pr ? `, ✨ ${pr} ${pr === 1 ? 'волшебное семечко' : 'волшебных семечка'}` : '') + `, 🪙 ${mc} Meme Coins (на MemeAlerts) и ${bp.xm} ${bp.xm === 1 ? 'тыквенный обмен' : 'тыквенных обмена'}.` + (bp.nd > 0 ? ` Следующий набор — через ${bp.nd} дн.` : bp.nd === 0 ? ' Следующий набор — сегодня.' : '') },
            { hdr: 1, label: '🎃 Тыквенный обмен' }, { note: 1, label: '', sub: `${bp.n} овощей одной культуры → 1 тыква. В этом месяце осталось обменов: ${bp.x} из ${bp.xm}.` }];
          (ref.crops || []).filter(([id, n]) => id !== 'pumpkin' && id !== 'weed' && !/сорн/i.test(n || '')).forEach(([id, n]) => { const have = me.veg ? (me.veg[id] || 0) : 0;
            pk.push({ label: `🎃 ${bp.n} × ${n} → тыква`, sub: `есть ${have}`, arg: 'тыква ' + id, cmd: 'купить', dis: !(bp.x > 0) || have < bp.n, confirm: `Обменять ${bp.n} шт. «${String(n).toLowerCase()}» на 1 тыкву?` }); });
          return pk; })(),
        { hdr: 1, label: '🎡 Колесо фермы' },
        { note: 1, label: '', sub: `${t || 1} ${t > 1 ? 'вращения' : 'вращение'} в неделю (копится максимум за 2 недели) и +1 за салат раз в неделю. Сейчас вращений: ${w.n}. Колода фермы: ${w.d}/12 карточек.` },
        { label: '🎡 Крутить колесо', sub: w.n > 0 ? `осталось вращений: ${w.n}` : 'вращений пока нет — новые с понедельника', arg: 'колесо', cmd: 'купить', dis: !(w.n > 0) },
        { note: 1, label: 'Что может выпасть', lines: (w.s || R.s || []).map(x => [x[0], '', '']) },
        { hdr: 1, label: '🌧 Дождь для всех' }];
      if (me.rn != null) L.push({ label: '🌧 Вызвать дождь', sub: me.rn ? 'раз в стрим · час над всей фермой грядки растут быстрее' : 'свой дождь на этот стрим ты уже вызвал(а)', arg: 'дождь', cmd: 'купить', dis: !me.rn, confirm: 'Вызвать дождь над всей фермой на 1 час?' });
      else L.push({ label: '🌧 Дождь для всех', sub: 'уровень 👑 Меценат: раз в стрим — час дождя над всей фермой', dis: true });
      if (me.af != null) L.push({ hdr: 1, label: '🌱 Грядка' }, { note: 1, label: '', sub: '🐞 Сторож грядки сам прогоняет жуков. 🌱 Созревший урожай собирается сам, и сразу сажается новое семечко (если есть семена) — что выпало, придёт уведомлением и в журнал.' }, { label: me.af ? '🌱 Автосбор и автопосадка: включены' : '🌱 Автосбор и автопосадка: выключены', sub: me.af ? 'нажми, чтобы выключить' : 'нажми, чтобы включить', arg: 'автосбор', cmd: 'купить' });
      if (me.am != null) { if (me.af == null) L.push({ hdr: 1, label: '🌱 Грядка' }); L.push({ label: me.am ? '✨ Автомагия: включена' : '✨ Автомагия: выключена', sub: me.am ? 'волшебные семена тратятся сами, как только можно · нажми, чтобы выключить' : 'тратить волшебные семена самим, как только можно · нажми, чтобы включить', arg: 'автомагия', cmd: 'купить' }); } /* 6.12w: рядом с автосбором */ // 5.12: по умолчанию выключена
      if (me.bsl) { const v = me.veg || {}, N = me.bsl[1], P = me.bsl[2] || 0, have = ['cucumber', 'tomato', 'carrot', 'eggplant'].map(k => [k, v[k] || 0]), RU = { cucumber: '🥒', tomato: '🍅', carrot: '🥕', eggplant: '🍆' }, ok = have.every(x => x[1] >= N) && (v.pumpkin || 0) >= P; // 5.12: салат бустера и здесь
        L.push({ hdr: 1, label: '🥗 Салат' }, { label: me.bsl[0] ? '🥗 Салат на этой неделе уже был' : '🥗 Нарезать салат → 🎡 +1 вращение', sub: me.bsl[0] ? 'следующий — с понедельника' : have.map(([k, n]) => `${RU[k]} ${n}/${N}`).join(' · ') + (P ? ` · 🎃 ${v.pumpkin || 0}/${P}` : ''), cmd: 'салат', arg: '', dis: !!me.bsl[0] || !ok, confirm: `Нарезать салат?\nУйдёт по ${N} огурцов, помидоров, моркови и баклажанов${P ? ' и ' + P + ' тыква' : ''} — получишь +1 вращение колеса фермы.` }); }
      { const hm = me.hmd; L.push({ hdr: 1, label: '⚔️ Модификатор героического босса' }); // 5.12: Фермер и Меценат — раз в месяц
        if (!hm) L.push({ label: '⚔️ Выбрать модификатор', sub: 'для Фермера и Мецената: раз в месяц — каким будет ближайший героический босс', dis: true });
        else { L.push({ note: 1, label: '', sub: hm.p ? `${hm.p[2] ? 'Сегодняшний' : 'Ближайший'} героический босс: «${(hm.l.find(x => x[0] === hm.p[0]) || [0, hm.p[0]])[1]}» — выбрал(а) ${hm.p[1]}. Победителям +2 жетона.` : hm.used ? 'В этом месяце ты уже выбирал(а). Следующий выбор — в новом месяце.' : 'Раз в месяц выбери, каким будет ближайший героический босс. Он станет сильнее, а все победители получат +2 жетона сверху.' });
          hm.l.forEach(([id, nm, d]) => L.push({ label: nm, sub: d, arg: 'модификатор ' + id, cmd: 'купить', dis: !!(hm.used || hm.p), confirm: `Выбрать модификатор ${nm}?\nБлижайший героический босс: ${d}. Победители получат +2 жетона. Выбор — раз в месяц.` })); } }
      return L; };
      const b = ['👑', 'Бусти', 'бусти', list, t ? (w.n > 0 ? `🎡 ${w.n}` : TN[t]) + (me.rn ? ' · 🌧' : '') : 'вращения: ' + w.n]; b._bst = t || 1; return [b]; };
    const merchBtn = () => { const m = ref && ref.mc; if (!m) return []; const my = (me && me.mc) || {}, gold = (me && me.gold) || 0;
      const pr = it => [it[2] ? `${it[2]} з` : '', it[3] ? `${it[3]} жет.` : '', it[4] ? `${it[4]} рыб` : ''].filter(Boolean).join(' + ');
      const can = it => gold >= it[2] && (my.tok || 0) >= it[3] && (my.fish || 0) >= it[4];
      // 3.12: какой слот займёт покупка — видно на кнопке и в «Купить?»
      const mcSlot = it => ({ charm: '🔸 слот: талисман', pet: '🐾 слот: питомец', scroll: '📜 свиток', bag: '🎁 сразу в руки', trinket: '🍀 мелочь на 1 поход', petbuff: '🐾 бафф питомцу · 2 ч' })[it[8]] || '';
      const mcSlotLong = it => it[8] === 'charm' ? `Слот «Талисман» — отдельный, не кольцо и не амулет кузницы. Талисман у героя один: ${my.ch ? `новый заменит «${my.ch[0]}»` : 'сейчас пусто'}.` : it[8] === 'pet' ? 'Слот «Питомец»: питомец сразу пойдёт с героем, прежний останется в коллекции (сменить — «Мой герой» → «Питомец»).' : it[8] === 'scroll' ? 'Свиток — расходник: действует сразу, слот не занимает.' : it[8] === 'petbuff' ? 'Бафф питомцу: действует 2 часа, пока питомец с тобой. Если питомца нет — купить не получится.' : it[8] === 'trinket' ? 'Мелочь за золото: действует в следующем походе, слот не занимает. Купить можно раз в день — и это засчитывается в задание дня «Купи у торговца».' : 'Открывается сразу, слот не занимает.';
      const st = m.st, stNw = window.__stNew(st), WN = { tamer: 'Тобиас', seer: 'Мирра', dwarf: 'Бруно' }, chat = st ? [{ label: (st.who === 'seer' ? '🔮 Заглянуть в хрустальный шар' : '🔥 Присесть у повозки') + (stNw ? ' •' : ''), sub: stNw ? 'новая история!' : 'поговорить', next: [
          { label: 'Расскажи о себе', next: [{ note: 1, label: m.w, sub: st.bio }] },
          { label: 'Что нового?' + (stNw ? ' • новое' : ''), onOpen: () => window.__stSeen(st), next: (st.quiet || !st.ch.length ? [{ note: 1, label: 'Сегодня', sub: st.quiet || 'Загляни в следующий раз.' }] : []).concat(st.ch.map((t, i) => ({ note: 1, label: `Глава ${i + 1} из 4` + (stNw && st.nw === i + 1 ? ' • новое' : ''), sub: t })).reverse()) },
          ...st.gos.map(g => ({ label: `Что скажешь про ${({ 'Тобиас': 'Тобиаса', 'Мирра': 'Мирру', 'Бруно': 'Бруно' })[String(g[0]).split(' ').slice(-1)[0]] || String(g[0]).split(' ').slice(-1)[0]}?`, next: [{ note: 1, label: m.w, sub: g[1] }] }))] }] : [];
      const q = my.fq || [0], qb = fqBtn(q, m);
      const rb = m.id === 'dwarf' ? [{ label: '💎 Реликвии', sub: 'выковать и улучшить', next: relBruno() }] : []; // 4.12
      return [['🛒', 'Торговец', 'купить', () => chat.concat(qb).concat(rb).concat(m.it.some(it => it[9]) ? [{ note: 1, label: m.w, lines: m.it.filter(it => it[9]).map(it => ['«' + it[9] + '»', '', '']) }] : [])
        .concat(m.it.map((it, i) => { const miss = it[5] > 0 && !can(it) ? [gold < it[2] ? (it[2] - gold) + ' з' : '', (my.tok || 0) < it[3] ? (it[3] - (my.tok || 0)) + ' жет.' : '', (my.fish || 0) < it[4] ? (it[4] - (my.fish || 0)) + ' рыб' : ''].filter(Boolean).join(', ') : ''; /* 8.12: эффект, цена и количество — отдельными строками */
          return { label: (it[7] ? '★ ' : '') + it[0], rows: [['oeff', '✨ ' + it[1]], ['oslot', mcSlot(it)], ['oprice', 'Цена: ' + pr(it)],
            !it[6] ? ['oinf', my.cb ? '✓ сегодня уже куплено (раз в день)' : '♾ не кончается · раз в день'] : it[5] > 0 ? ['olim', `⏳ Ограниченное количество: осталось ${it[5]} из ${it[6]}`] : ['olim', '⛔ Раскупили'],
            miss ? ['omiss', 'Не хватает: ' + miss] : null].filter(Boolean), arg: `лавка ${i + 1}`, confirm: `Купить «${it[0]}» за ${pr(it)}?\nЧто даёт: ${it[1]}.\n${mcSlotLong(it)}`, cls: 'mcit', dis: it[5] <= 0 || !can(it) || (!it[6] && !!my.cb) }; }))
        .concat([{ note: 1, label: 'У тебя', lines: [['золото', String(gold), ''], ['жетоны', String(my.tok || 0), '']] }, { note: 1, label: '', sub: 'Как заработать жетоны: все 7 заданий дня — 2, неделя заданий без пропусков — ещё 3; наставничество (ветеран в походе или на боссе с новичком); доска почёта недели; полные коллекции в альбоме; достижения; подарок другу из сундука.' }]), m.w.split(' ')[0] + ' · ' + m.it.filter(it => it[5] > 0).length + ' товаров']]; };
    // 3.12: квест «Серебряные следы» (лунный лисёнок) — карточка прогресса; сдача шага у нужного торговца в его день
    const fqBtn = (q, m) => { const WN = { tamer: 'Зверолов Тобиас', seer: 'Гадалка Мирра', dwarf: 'Старьёвщик Бруно' };
      if (!q || !q[0]) return m && m.id === 'tamer' ? [{ label: '🦊 Серебряные следы', sub: 'взять квест у Тобиаса', cmd: 'купить', arg: 'лавка квест', confirm: 'Взять квест «Серебряные следы»? Это долгий путь: 7 шагов, рыбалка, походы, боссы и все три торговца.' }] : [];
      if (q[0] >= 8) return [{ note: 1, label: '🦊 Серебряные следы — пройдено', sub: 'Лунный лисёнок с тобой. «Береги его. Я ведь спрошу.»' }];
      const [n, c, need, t, d, here, miss, say, who] = q, card = { note: 1, label: `🦊 Шаг ${n} из 7 · ${t}`, sub: d + (need ? ` — ${c}/${need}` : '') + (who && !here ? ` · к торговцу: ${WN[who]}` : '') };
      return [card].concat(here ? [{ label: '🦊 ' + (n === 7 ? 'Забрать лисёнка' : 'Сдать шаг'), sub: miss ? 'не хватает: ' + miss : 'всё собрано', cmd: 'купить', arg: 'лавка квест', /* 14.12: из «Мой герой» уходило без «купить» → «такой команды нет» */ dis: !!miss, confirm: `Шаг ${n}: ${d}. Сдать?` }] : []); };
    const fqMe = () => { const q = me && me.mc && me.mc.fq; if (!q || !q[0]) return []; return [['🦊', 'Серебряные следы', '', () => fqBtn(q, ref && ref.mc), q[0] >= 8 ? 'пройдено ✓' : `шаг ${q[0]}/7` + (q[2] ? ` · ${q[1]}/${q[2]}` : '') + (q[5] ? ' · можно сдать!' : '')]]; };
    const elfBtn = () => { const e = me && me.el; if (!e) return []; const ok = e.left > 0 && !!window.ElfGames;
      return [['⛺', 'Убрать палатку', 'купить', () => { if (ok) window.ElfGames.open({ g: e.g, tok: e.tok }); return null; }, e.left > 0 ? `эльфы! убрано ${e.pr}%` : 'на этот стрим хватит', null, !ok]]; };
    const giftQ = me && me.xm && me.xm.gq || [], giftBtn = giftQ.length ? [['🎁', 'Подарки', 'распаковать', '', `открыть · от ${giftQ[0]}${giftQ.length > 1 ? ' и ещё ' + (giftQ.length - 1) : ''}`]] : [];
    /* 6.12s: социальное — поделиться, тост, полка гильдии */
    const peopleIn = (only) => { const st = window.__panel && window.__panel.state, L = (st && st.locs) || {}, meL = String((me && me.n) || '').toLowerCase(), out = [], seen = new Set();
      Object.keys(L).forEach(k => { if (only && k !== only) return; (L[k] || []).forEach(t => { const n = String(t[0] || ''); if (!n || n.toLowerCase() === meL || seen.has(n.toLowerCase())) return; seen.add(n.toLowerCase()); out.push([n, k]); }); });
      return out.sort((a, b) => a[0].localeCompare(b[0])).slice(0, 30); };
    const LOCRU = { camp: 'лагерь', town: 'город', garden: 'огород', forest: 'лес', lake: 'озеро', boss: 'босс', dungeon: 'подземелье' };
    const FNM = { karas: 'Карась', okun: 'Окунь', yorsh: 'Ёрш', shuka: 'Щука', som: 'Сом', karp: 'Новогодний карп', zolotaya: 'Золотая рыбка' };
    const shareBtn = () => { if (!me) return []; const left = me.shN != null ? +me.shN : 3, vg = me.veg || {}, fb = (me.fs && me.fs.bag) || {}, iv = me.iv || {};
      const VG = { cucumber: ['🥒', 'Огурец', 'огурец'], tomato: ['🍅', 'Помидор', 'помидор'], carrot: ['🥕', 'Морковь', 'морковь'], eggplant: ['🍆', 'Баклажан', 'баклажан'], pumpkin: ['🎃', 'Тыква', 'тыква'] };
      const to = (arg, what) => { const P = peopleIn(''); return P.length ? P.map(([n, k]) => ({ label: n, sub: LOCRU[k] || k, cmd: 'купить', arg: (() => { /* 14.12: ретранслятор пропускает не длиннее 40 знаков — длинное название обрезаем (игра ищет блюдо по части названия) */ const m = /^(.*)\s(\d+)$/.exec(arg), nm = m ? m[1] : arg, q = m ? ' ' + m[2] : '', head = `поделиться ${n} `, room = 40 - head.length - q.length; return head + (nm.length > room ? nm.slice(0, Math.max(3, room)).trim() : nm) + q; })(), confirm: `Поделиться с ${n}: ${what}?` })) : [{ note: 1, label: '', sub: 'рядом никого нет' }]; };
      const items = [];
      Object.keys(VG).forEach(k => { const n = +vg[k] || 0; if (n > 0) { items.push({ label: `${VG[k][0]} ${VG[k][1]} ×1`, sub: `есть ${n}`, next: to(VG[k][2] + ' 1', VG[k][1].toLowerCase() + ' ×1') }); if (n >= 3) items.push({ label: `${VG[k][0]} ${VG[k][1]} ×3`, sub: `есть ${n}`, next: to(VG[k][2] + ' 3', VG[k][1].toLowerCase() + ' ×3') }); } });
      Object.keys(fb).filter(k => FNM[k] && +fb[k] > 0).forEach(k => items.push({ label: `🐟 ${FNM[k]}`, sub: `есть ${fb[k]}`, next: to(k + ' 1', FNM[k].toLowerCase()) })); /* 14.12: рыба — по коду (karp), «новогодний карп» не влезал в 40 знаков */
      (iv.f || []).filter(x => !x[3] && +x[2] > 0).forEach(x => { const ri = ((ref && ref.recipes) || []).findIndex(r => String(r[0]).slice(0, 28) === String(x[1])); /* 14.12: блюдо — номером рецепта: короче и не путается с овощем («Баклажанная икра» ≠ баклажан) */ items.push({ label: `🍲 ${x[1]}`, sub: `в запасе ${x[2]}`, next: to((ri >= 0 ? String(ri + 1) : String(x[1]).toLowerCase()) + ' 1', '«' + x[1] + '»') }); });
      const list = () => [{ note: 1, label: '', sub: `🎁 Поделись рыбой, овощами или блюдом из запаса с любым героем. Сегодня осталось: ${left} из 3. В чате: !поделиться @ник морковь 3` }].concat(left > 0 ? (items.length ? items : [{ note: 1, label: '', sub: 'делиться пока нечем' }]) : [{ note: 1, label: '', sub: 'на сегодня всё — завтра снова' }]);
      return [['🎁', 'Поделиться', 'купить', list, left > 0 ? `сегодня ${left}/3` : 'завтра снова']]; };
    const toastBtn = () => { if (!me) return []; const ok = me.tst !== 0, list = () => [{ note: 1, label: '', sub: '🍻 Подними кружку за другого героя — раз в стрим. Ему +10 золота, а у кого за неделю больше всех тостов, тот «Душа компании» на доске почёта.' }].concat(ok ? peopleIn('camp').concat(peopleIn('').filter(x => x[1] !== 'camp')).slice(0, 30).map(([n, k]) => ({ label: `🍻 За ${n}!`, sub: LOCRU[k] || k, cmd: 'купить', arg: `тост ${n}` })) : [{ note: 1, label: '', sub: 'тост на этом стриме уже был' }]);
      return [['🍻', 'Тост', 'купить', list, ok ? 'раз в стрим' : 'уже был']]; };
    const shelfOpt = () => { const f = me.shf, it = f.it || [], iv = me.iv || {}, put = [];
      (iv.p || []).forEach(x => put.push({ label: `🧪 ${x[1]}`, sub: `есть ${x[2]}`, cmd: 'купить', arg: 'полка положить ' + String(x[1]).toLowerCase(), dis: it.length >= f.n }));
      (iv.f || []).filter(x => !x[3]).forEach(x => put.push({ label: `🍲 ${x[1]}`, sub: `в запасе ${x[2]}`, cmd: 'купить', arg: 'полка положить ' + String(x[1]).toLowerCase(), dis: it.length >= f.n }));
      return { label: '🗄 Полка гильдии', sub: `зелья и блюда для своих · ${it.length}/${f.n}`, next: [{ note: 1, label: '', sub: `🗄 Общая полка гильдии: кладите лишние зелья и блюда, берите, что нужно — без ограничений, только по числу ячеек (${it.length}/${f.n}).` }]
        .concat(it.length ? it.map((x, i) => ({ label: `${x[0] === 'pot' ? '🧪' : '🍲'} ${x[2]}`, sub: x[3] ? 'положил(а) ' + x[3] : '', cmd: 'купить', arg: 'полка взять ' + (i + 1), confirm: `Взять «${x[2]}» с полки гильдии?` })) : [{ note: 1, label: '', sub: 'на полке пока пусто' }],
          [{ label: '⬆ Положить на полку', sub: it.length >= f.n ? 'полка полна — нужна ячейка' : 'зелье или блюдо из запаса', next: put.length ? put : [{ note: 1, label: '', sub: 'класть пока нечего' }] }],
          [{ label: `➕ Купить ячейку — ${f.pr} з из казны`, sub: f.n >= f.mx ? 'максимум ячеек' : !f.gm ? 'покупает гильд-мастер' : `в казне ${f.bank} з`, cmd: 'купить', arg: 'полка купить', dis: f.n >= f.mx || !f.gm || f.bank < f.pr, confirm: `Купить ещё одну ячейку на полку за ${f.pr} з из казны гильдии?` }]) }; };
    const socBtn = () => { if (!me) return []; const t = toastBtn()[0], h = shareBtn()[0]; const H = ref.hon || {}, K = H.k || {}, row = ([k, n, v]) => [`${(K[k] || [''])[0]} ${(K[k] || ['', k])[1]}`, `${n} · ${v}`, ''];
      const hb = { label: '🏆 Доска почёта', sub: 'лидеры недели', next: [{ note: 1, label: 'Прошлая неделя', lines: (H.last || []).length ? H.last.map(row) : [['итоги — в понедельник', '', '']] }, { note: 1, label: 'Сейчас лидируют', lines: (H.now || []).length ? H.now.map(row) : [['пока никого', '', '']] }, { note: 1, label: '', sub: 'Каждый понедельник лучшим за неделю — 200 золота и 2 жетона: 🍲 больше всех бросков в общий котёл, 🎣 больше всех рыбы, 🍻 больше всех тостов, 🎁 больше всех подарков и вещей на полку гильдии.' }] }; /* 6.12s */
      const WL = ref.wall || [], wd = ms => { const d = new Date(+ms); return isNaN(d) ? '' : d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }); }; /* 11.12: 🏛 стена славы */
      const wb = { label: '🏛 Стена славы', sub: WL.length ? `${WL.length} ${WL.length % 10 === 1 && WL.length % 100 !== 11 ? 'герой' : [2, 3, 4].includes(WL.length % 10) && ![12, 13, 14].includes(WL.length % 100) ? 'героя' : 'героев'} на стене` : 'пока пусто', next: [{ note: 1, label: '🏛 Стена славы', sub: 'Сюда попадают те, кому выпал реальный приз «Имя на стене славы» (за босса, походы и другие награды). Ник остаётся на стене навсегда.' }, { note: 1, label: '', lines: WL.length ? WL.map(([u, tt, n]) => [`🏛 ${u}`, (n > 1 ? `×${n} · ` : '') + wd(tt), '']) : [['пока никого — первый ник впереди', '', '']] }] };
      return [['🤝', 'Друзья', 'купить', () => [{ label: '🍻 Тост', sub: t[4], next: t[3]() }, { label: '🎁 Поделиться', sub: h[4], next: h[3]() }, hb, wb], 'тост · подарки · почёт']]; };
    const potBtn = () => { if (!me) return []; const P = ref.pot, VG = { cucumber: '🥒 Огурец', tomato: '🍅 Помидор', carrot: '🥕 Морковь', eggplant: '🍆 Баклажан', pumpkin: '🎃 Тыква' }, vg = me.veg || {}, fb = (me.fs && me.fs.bag) || {}, JUNK = { boot: 1, hook: 1 }, fn = Object.keys(fb).filter(k => !JUNK[k] && k !== 'zolotaya').reduce((a, k) => a + (+fb[k] || 0), 0), pd = me.pd != null ? +me.pd : 3, no = pd <= 0; /* 6.12z2 */
      const left = P ? Math.max(0, Math.ceil((P[1] - Date.now()) / 1000)) : 0, mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
      const list = () => [{ note: 1, label: '', sub: (P ? `🍲 Котёл варится: ${P[0]} в котле · осталось ${mm}. Сейчас бафф +${P[2]}% урона и здоровья на ${P[3]} волн${P[4] ? ' ✨ (особое блюдо)' : ''}.` : '🍲 Общий котёл: закинь овощ или рыбу — начнётся сбор на 3 минуты.') + ` Твоих бросков сегодня осталось: ${pd} из 3. Когда сварится, бафф получат все, кто закидывал, и все у костра (кто не закидывал — не чаще раза в день). Чем больше вкладов, тем сильнее; 🎃 тыква и легендарная рыба делают блюдо особенным (до +30% на 8 волн). А сорняк или старый сапог его испортят…` }]
        .concat(Object.keys(VG).map(k => ({ label: VG[k] + (k === 'pumpkin' ? ' ✨' : ''), sub: `есть ${+vg[k] || 0}${k === 'pumpkin' ? ' · сильно усиливает' : ''}`, cmd: 'купить', arg: 'котёл ' + VG[k].split(' ')[1].toLowerCase(), dis: no || !(+vg[k] > 0) })),
          [{ label: '🐟 Рыбу', sub: `есть ${fn} · уйдёт самая дешёвая`, cmd: 'купить', arg: 'котёл рыба', dis: no || !(fn > 0) }],
          +fb.zolotaya > 0 ? [{ label: '🐠 Золотую рыбку ✨', sub: `есть ${fb.zolotaya} · легендарная — сильно усиливает`, cmd: 'купить', arg: 'котёл золотая', dis: no }] : [],
          [{ label: '🌿 Сорняк 😈', sub: `есть ${+me.wd || 0} · испортит котёл`, cmd: 'купить', arg: 'котёл сорняк', dis: no || !(+me.wd > 0), confirm: 'Подкинуть сорняк в общий котёл?\nБлюдо испортится, всем у костра — дебафф. Твой ник увидят в журнале 😈' },
           { label: '👢 Старый сапог 😈', sub: `есть ${+fb.boot || 0} · испортит котёл`, cmd: 'купить', arg: 'котёл сапог', dis: no || !(+fb.boot > 0), confirm: 'Подкинуть старый сапог в общий котёл?\nБлюдо испортится, всем у костра — дебафф. Твой ник увидят в журнале 😈' }]);
      return [['🍖', 'Котёл', 'купить', list, P ? `${P[0]} в котле · ${mm}` : no ? 'сегодня 3/3' : 'общий бафф']]; };
    return {
      town: [...bstBtn(), ...elfBtn(), ...merchBtn(), ...dailyBtn(), ...xmasBtn(), ['📜', 'Задание', 'квест', quests, me && me.rw && me.rw.quest > 0 ? `осталось: ${me.rw.quest}` : 'квесты кончились'],
        ['✖', 'Отменить квест', 'снять', 'квест', !px494 ? 'обновите игру до v49.4' : me && me.q ? 'квест сгорит' : 'нет квеста', me && me.q ? 'Отменить квест? Он сгорит.' : null, !px494 || !(me && me.q)], // v49.4: relay не знает «отмена» — шлём «снять квест» (понимает game.js v49.4)
        ['⚒', 'Кузница', 'купить', shop, 'купить / надеть / продать'], ...(me && me.dr && me.dr.i && me.dr.i.length ? [['🔧', 'Починить', 'чинить', repair, 'у кузницы · ' + me.dr.t + ' з']] : []), ...sharpBtn(), hairBtn,
        ['🏗', 'Вклад', 'вклад', () => bldPick('town'), 'в постройку города'], ['💰', 'Продать', 'продать', () => crops, 'овощи на рынке']],
      garden: [...bstBtn(), ...elfBtn(), ...xmasBtn(), ['🌰', 'Семена', 'семена', '', '3 в день'], (px494 ? ['💰', 'Купить семена', 'купить', () => [1, 3, 5].map(k => ({ label: k + ' шт.', sub: k * 150 + ' з', arg: 'семена ' + k, confirm: `Купить ${k} шт. семян за ${k * 150} золота?` })), '150 з/шт'] : ['💰', 'Купить семена', 'купить', '', 'обновите игру до v49.4', null, true]), ['🌱', 'Посадить', 'посадить', '', ''],
        ['🐞', 'Жуки', 'жуки', '', 'отогнать'], ['🧺', 'Собрать', 'собрать', '', 'урожай'],
        ['✨', 'Магия', 'магия', '', magicSub], ['🔁', 'Обмен', 'обмен', '', '10 сорняков → овощ', 'Обменять 10 сорняков на овощ?'], ...(me && me.bsl ? [['🥗', 'Салат', 'салат', '', me.bsl[0] ? 'на этой неделе уже был' : `${me.bsl[1]} каждого овоща${me.bsl[2] ? ' + тыква' : ''} → 🎡 +1`, me.bsl[0] ? null : `Нарезать салат?\nУйдёт по ${me.bsl[1]} огурцов, помидоров, моркови и баклажанов${me.bsl[2] ? ' и ' + me.bsl[2] + ' тыква' : ''} — получишь +1 вращение колеса фермы.`, !!me.bsl[0]]] : []) /* 5.12: салат — только бустерам, раз в неделю */, ['📦', 'Урожай', 'урожай', '', 'что у меня есть'],
        ['💰', 'Продать', 'продать', () => crops, 'овощи'], ['🏗', 'Вклад', 'вклад', () => bldPick('garden'), 'в сарай']],
      lake: (() => { const fs = me && me.fs, FN = { karas: 'карась', okun: 'окунь', yorsh: 'ёрш', shuka: 'щука', som: 'сом', karp: 'нов. карп', zolotaya: 'золотая рыбка', boot: 'сапог', hook: 'крючок' }; // v11: рыбалка
        const sub = !fs ? 'на озеро с удочкой' : fs.ph === 'bite' ? 'КЛЮЁТ! жми' : fs.ph === 'pull' ? 'тянем…' : fs.ph === 'wait' || fs.ph === 'go' ? 'ждём поклёвку…' : fs.cl === 0 ? 'удочка отдыхает' : fs.cd > 0 ? `через ${Math.max(1, Math.ceil(fs.cd / 60))} мин · ещё ${fs.cl}` /* 1.12: минуты — кнопка не перерисовывается каждую секунду */ : `ур. ${fs.lv} · подряд ещё ${fs.cl ?? '?'} из ${fs.cm || 3}`;
        const bag = fs && fs.bag ? Object.entries(fs.bag) : [], nb = bag.reduce((s, x) => s + x[1], 0);
        const r = ['🎣', 'Рыбачить', 'рыбалка', '', sub], sl = ['💰', 'Продать', 'продать', () => { const PR = Object.assign({ karas: 3, okun: 4, yorsh: 5, shuka: 12, som: 22, karp: 60, boot: 1, hook: 1 }, (fs && fs.pr) || {}), it = bag.filter(([k, n]) => n > 0 && PR[k]), tot = it.reduce((s, [k, n]) => s + n * PR[k], 0); /* 5.12: выбор, что продать, с ценой */
          return it.length ? [{ label: `Всё · ${tot} з`, sub: it.map(([k, n]) => `${FN[k] || k} ×${n}`).join(', '), arg: 'рыба', confirm: `Продать всю рыбу за ${tot} золота?` }].concat(it.map(([k, n]) => ({ label: `${FN[k] || k} ×${n} · ${n * PR[k]} з`, sub: `${PR[k]} з за штуку${/^(boot|hook)$/.test(k) ? ' · мусор' : ' · или в котёл'}`, arg: 'рыба ' + k, confirm: `Продать ${FN[k] || k} ×${n} за ${n * PR[k]} золота?` }))) : [{ note: 1, label: 'Сумка пуста', sub: 'сначала поймай рыбу' }]; }, nb ? bag.map(([k, n]) => `${FN[k] || k} ×${n}`).join(', ') : 'сумка пуста'];
        if (fs && fs.ph !== 'bite' && (fs.ph || fs.cd > 0 || fs.cl === 0)) r._soft = 1; if (!nb) sl._soft = 1;
        const tkb = ['🧰', 'Снасти', 'удочка', () => { tackleSheet(); }, fs && fs.luck > 0 ? `🍀 удача ещё ${fs.luck}` : fs && fs.bs ? `наживка: ${({ worm: 'червяк', blood: 'мотыль', spoon: 'блесна' })[fs.bs] || fs.bs} ×${(fs.bt || {})[fs.bs] || 0}` : 'удочки и наживка'];
        return [...bstBtn(), ...elfBtn(), ...xmasBtn(), r, tkb, sl, ['📖', 'Правила', 'рыбалка', () => { if (window.RPGGuide) RPGGuide.open('fish'); return null; }, 'инструкция с картинками']]; })(), // 5.12
      camp: [...bstBtn(), ...elfBtn(), ...dailyBtn(), ...xmasBtn(),
        ['🍲', 'Готовить', 'готовить', recipes, me && me.ccd > 0 ? `КД ${Math.floor(me.ccd / 60)}:${String(me.ccd % 60).padStart(2, '0')}` : 'у котла над костром'], ...potBtn(), /* 6.12z: готовка и общий котёл — в лагере */ ...socBtn(), /* 6.12s */
        ['🏰', 'Гильдия', 'гильдия', guildMenu, me && me.gd ? me.gd : 'выбрать'],
        ['✔', 'Да', 'да', '', 'подтвердить гильдию'], ['✖', 'Нет', 'нет', '', 'отменить выбор'], ['🏗', 'Вклад', 'вклад', () => bldPick('camp'), 'костёр, палатка']],
      forest: [...bstBtn(), ...elfBtn(), ...xmasBtn(), ...g9FocusBtn, ...dngBtn(), ['📖', 'Мини-игры', 'поход', () => { if (window.RPGGuide) RPGGuide.open('hike'); return null; }, 'как играть в походе'], /* 5.12 */ ['⚔', 'В поход', 'поход', '', hike], ...(me ? [turnBtn] : []), ['🛡', 'Пати-поход', 'пати', '', me && me.pty ? 'вы в очереди' : 'вместе с другими']],
      boss: bossOrder(me, [['☠', 'Записаться', 'босс', '', 'в отряд на босса'], ['👊', 'Удар', 'удар', '', 'раз в 60 с'], ['💚', 'Лечить', 'лечить', '', 'раз в 30 с'],
        ['💫', 'Оглушить', 'оглушить', '', 'красный каст'], ['🕸', 'Связать', 'связать', '', 'жёлтый каст'], ['🔮', 'Очистить', 'очистить', '', 'фиолетовый каст'],
        ['🐌', 'Замедлить', 'замедлить', '', 'замедлить каст'], ['🛡', 'Заслон', 'заслон', '', 'щит отряду'], ['🎯', 'Прикрыть', 'прикрыть', '', 'принять удар Метки'], ['✝', 'Воскресить', 'воскресить', '', 'поднять союзника']]),
      me: me ? [...bstBtn(), ...giftBtn, ...fqMe(), turnBtn, ['🔥', 'В лагерь', 'купить', 'лагерь', me.hp != null && me.mhp && me.hp < me.mhp ? 'к костру лечиться' : 'к костру'], /* 9.12: на обычном пульте тоже */ ...(me.col ? [['📚', 'Коллекции', 'коллекции', () => { if (window.Album) Album.open(me, ref); return null; }, window.Album ? Album.summary(me, ref) : '']] : []), ['🎒', 'Надеть', 'экип', wear, 'своё снаряжение'], ['🧤', 'Снять', 'снять', unwear, 'вещь со слота'], ['💰', 'Продать вещь', 'продать', sellEq, 'кузня · трофеи'], ...trophyBtn(), ...relBtn(), ...lgBtn(), ...mastBtn(), ...rebBtn(), ['🏷', 'Титул', 'титул', titles, me.ttOn || 'выбрать'],
        ...(me.pt && me.pt.length ? [['🐾', 'Питомец', 'экип', pets, ((me.pt.find(p => p[0] === me.ptOn) || [])[1]) || 'не взят']] : []),
        ...(me.au && me.au.own && me.au.own.length ? [['✨', 'Аура', 'экип', () => auraShop().filter(o => !o.note), me.au.on ? ((((ref.au || []).find(a => a[0] === me.au.on)) || [])[1] || me.au.on) : 'не надета']] : []), // 28.11
        hairBtn, ['🏰', 'Гильдия', 'гильдия', guildMenu, me.gd || 'выбрать'], ['⚒', 'Кузница', 'купить', shop, 'купить / надеть / продать'], ...(me.dr && me.dr.i && me.dr.i.length ? [['🔧', 'Починить', 'чинить', repair, 'у кузницы · ' + me.dr.t + ' з']] : []), ...sharpBtn()]
        : [['🧙', 'Стать героем', 'вступить', '', 'нужна награда канала']]
    };
  }
  // v7panel22 п.2: босс — кнопки своего класса сверху, чужие ниже группой «Не твой класс» (неактивны). Правила — bosscore.js CC (+ !удар/!лечить/!босс — всем)
  const BOSS_CLS = { оглушить: ['paladin', 'warrior'], связать: ['archer', 'assassin'], очистить: ['priest'], замедлить: ['mage'], заслон: ['paladin'], прикрыть: ['paladin', 'warrior'], воскресить: ['priest'] };
  const CLS_RU = { warrior: 'воин', paladin: 'паладин', archer: 'лучник', assassin: 'ассасин', mage: 'маг', priest: 'жрец' };
  const BOSS_ORD = { priest: ['босс', 'очистить', 'воскресить', 'лечить', 'удар'], paladin: ['босс', 'заслон', 'оглушить', 'прикрыть', 'удар', 'лечить'], warrior: ['босс', 'оглушить', 'прикрыть', 'удар', 'лечить'],
    archer: ['босс', 'связать', 'удар', 'лечить'], assassin: ['босс', 'связать', 'удар', 'лечить'], mage: ['босс', 'замедлить', 'удар', 'лечить'] };
  // 4.12: коллекции и наставничество — окно на пульте (данные — me.col, me.mnt из игры)
  function collSub(me) { const col = me && me.col || []; const dn = col.filter(x => x[2] >= x[3]).length; return dn ? `собрано ${dn} из ${col.length}` : 'рыбы, питомцы, ауры, рецепты'; }
  function collSheet(me) { me = me || {}; const col = me.col || [], m = me.mnt || [];
    const out = col.map(c => { const done = c[2] >= c[3]; return { note: 1, label: `${c[1]} — ${c[2]}/${c[3]}${done ? ' ✓' : ''}`, sub: done ? `собрано! титул «${c[4]}»` : `нет: ${c[5].join(', ')}${c[3] - c[2] > c[5].length ? ' и др.' : ''} · за полный набор: титул «${c[4]}», ${c[6]}` }; });
    const mt = m[1] === 1 ? `Ты ветеран (ур. ${m[3]}+). Ходи в пати-поход, гильд-поход или на босса вместе с новичками (ур. ${m[4]} и ниже): +${m[5]} жетона, ещё ${m[2]} раз за этот стрим. Наставлял: ${m[0]} раз. За 10 — титул «Наставник», за 50 — «Мудрый наставник»`
      : m[1] === -1 ? `Ходи в пати-поход или на босса вместе с ветеранами (ур. ${m[3]}+): +30% опыта за поход, на боссе +100 золота и +60 опыта сверху` : `Ветераны (ур. ${m[3]}+) получают жетоны за походы и боссов с новичками (ур. ${m[4]} и ниже), новички — бонус опыта и золота`;
    return [{ hdr: 1, label: 'Коллекции' }, ...out, { hdr: 1, label: '🎓 Наставничество' }, { note: 1, label: '', sub: mt }]; }
  function bossOrder(me, L) {
    const cls = me && me.cls; if (!cls || !BOSS_ORD[cls]) return L;
    const HINT = {
      paladin: { заслон: 'щит отряду · общий откат с Оглушить', оглушить: 'красный каст · общий откат с Заслоном' },
      priest: { очистить: 'фиолетовый каст · общий откат с Воскресить', воскресить: 'поднять союзника · общий откат с Очистить' }
    };
    const hint = HINT[cls] || {};
    const ord = BOSS_ORD[cls], mine = ord.map(c => L.find(d => d[2] === c)).filter(Boolean).map(d => { const x = d.slice(); if (hint[x[2]]) x[4] = hint[x[2]]; return x; });
    const rest = L.filter(d => !ord.includes(d[2])).map(d => { const w = (BOSS_CLS[d[2]] || []).map(c => CLS_RU[c]).join(', '); const x = d.slice(); x[4] = 'только: ' + w; x[6] = 1; x[7] = 'other'; return x; });
    return mine.concat(rest);
  }
  window.__bossOrder = bossOrder;
  // v49.10: откаты кнопок босса. Игра v49.10+ шлёт me.bk (сек на момент снимка): c — общий КД контроля (один на все умения), l — блок за спам/не то окно,
  // s — !удар, h — !лечить, r — воскрешение/очищение, q — антиспам чата по командам. Старая игра bk не шлёт — тогда берём секунды из ответа игры.
  // Нажатие во время КД/блока игра наказывает блоком 20 с (spamLockout), поэтому кнопка на откате неактивна и показывает отсчёт.
  const CC_CMDS = ['оглушить', 'связать', 'очистить', 'замедлить', 'заслон'], BOSS_CMDS = ['босс', 'удар', 'лечить', 'воскресить', 'прикрыть'].concat(CC_CMDS);
  const LOC = {}; // cmd → [до (ms), предположение?]
  const setLoc = (cmds, sec, guess) => { const t = Date.now() + sec * 1000; cmds.forEach(c => { const o = LOC[c]; if (!o || o[0] < t || (o[1] && !guess)) LOC[c] = [t, !!guess]; }); };
  function bossReply(cmd, m) {
    if (!BOSS_CMDS.includes(cmd)) return; const msg = String(m.msg || ''); let x;
    if ((x = /блок (\d+)\s*с/.exec(msg))) setLoc(CC_CMDS, +x[1]); // блок общий на все умения контроля
    if ((x = /(?:откате|ещё) (\d+)\s*с/.exec(msg))) setLoc(cmd === 'очистить' || cmd === 'воскресить' ? (/откате/.test(msg) ? ['очистить', 'воскресить'] : [cmd]) : [cmd], +x[1]);
    if ((x = /^кулдаун(?: (\d+))?/.exec(msg))) setLoc([cmd], x[1] ? +x[1] : 5, !x[1]);
    if (m.ok) { if (cmd === 'удар') setLoc([cmd], 60, 1); else if (cmd === 'лечить') setLoc([cmd], 30, 1); else if (cmd === 'воскресить') setLoc(['воскресить', 'очистить'], 60, 1);
      else if (CC_CMDS.includes(cmd)) { setLoc(CC_CMDS, 20, 1); if (cmd === 'очистить' && /отброшен/.test(msg)) setLoc(['воскресить'], 60, 1); } }
  }
  function bossKo() {
    const P = window.__panel, st = P && P.state, me = st && st.me, bk = me && me.bk;
    if (!(st && st.boss && st.boss.ph === 'fight' && me)) return false;
    if (bk && +bk.d) return true;
    return (me.hp != null && +me.hp <= 0 && (me.mode === 'boss' || me.loc === 'boss'));
  }
  function bossLeft(cmd) {
    if (!BOSS_CMDS.includes(cmd)) return 0;
    if (cmd !== 'босс' && bossKo()) return 1;
    const P = window.__panel, st = P && P.state, me = st && st.me, bk = me && me.bk, now = Date.now(); let v = 0;
    if (bk && st.boss && st.boss.ph === 'fight') { const age = (now - (st._rx || st.t || now)) / 1000, g = k => Math.max(0, (+bk[k] || 0) - age);
      v = CC_CMDS.includes(cmd) ? Math.max(g('c'), g('l'), cmd === 'очистить' ? g('r') : 0) : cmd === 'удар' ? g('s') : cmd === 'лечить' ? g('h') : cmd === 'воскресить' ? g('r') : 0;
      const q = bk.q && +bk.q[cmd]; if (q) v = Math.max(v, q - age); }
    const o = LOC[cmd]; if (o && o[0] > now && !(bk && o[1])) v = Math.max(v, (o[0] - now) / 1000);
    return v > 0.05 ? Math.ceil(v) : 0;
  }
  function bossLock(cmd) {
    if (!BOSS_CMDS.includes(cmd)) return { n: 0, text: '' };
    const P = window.__panel, st = P && P.state, me = st && st.me, bk = me && me.bk;
    if (cmd !== 'босс' && bossKo()) return { n: 1, text: 'в нокауте' };
    const n = bossLeft(cmd);
    const why = bk && bk.why && bk.why[cmd];
    if (why && n) return { n, text: why };
    if (n) return { n, text: '⏳ откат ' + n + ' с' };
    return { n: 0, text: '' };
  }
  function bossCdTick() {
    document.querySelectorAll('button[data-bc]').forEach(b => { const lock = bossLock(b.dataset.bc), sm = b.querySelector('small');
      if (lock.n) { b.disabled = true; b.classList.add('bcd'); if (sm) sm.textContent = lock.text; }
      else if (b.classList.contains('bcd')) { b.classList.remove('bcd'); if (sm) sm.textContent = b.dataset.sub || ''; if (b.dataset.en === '1') b.disabled = false; } });
    document.querySelectorAll('#castbox button[data-cc]').forEach(b => { const lock = bossLock(b.dataset.cc);
      if (lock.n) { if (!b.disabled || b.dataset.cdx === '1') { b.disabled = true; b.dataset.cdx = '1'; b.dataset.cdt = lock.text; } }
      else if (b.dataset.cdx === '1') { b.disabled = false; delete b.dataset.cdx; delete b.dataset.cdt; } });
  }
  setInterval(bossCdTick, 250);
  window.__bossLeft = bossLeft; window.__bossLock = bossLock;
  let ctxNow = null, curList = [];
  function render(el, ctx) {
    ctxNow = ctx; if (!el) return;
    const on = ctx.online, list = (defs(ctx)[ctx.tab] || []);
    curList = list;
    const title = { town: 'Город', garden: 'Огород', camp: 'Лагерь', forest: 'Лес', boss: 'Босс', me: 'Мой герой' }[ctx.tab] || '';
    const rwn = (ctx.ref && ctx.ref.trn) || 'Сделать ход', rwHint = on && ctx.me && ctx.me.rws === 0 ? `<div class="rwhint">🎲 Вы ещё не прожали «${esc(rwn)}» в этом стриме — прожмите награду за баллы канала${ctx.ref && ctx.ref.tb ? ' или кнопку «Ход»' : ''}</div>` : ''; // v8.1
    const ntN = ctx.me && ctx.me.nt ? ctx.me.nt.filter(n => !(window.__ntRead && window.__ntRead.has(String(n[0])))).length : 0, ntHint = ntN ? `<button type="button" class="nthint" onclick="window.__notesOpen && window.__notesOpen(window.__panel.state.me)">🔔 ${ntN > 1 ? 'Уведомления (' + ntN + ')' : 'Уведомление'}: ${esc((String(ctx.me.nt[ntN - 1][2]).split(':')[0] || '').trim())} <b>открыть</b></button>` : ''; // 5.12
    el.innerHTML = `${ntHint}${rwHint}<h2>Действия: ${esc(title)}</h2>${!on ? '<p class="note">Кнопки работают, когда идёт стрим.</p>' : !ctx.me && ctx.tab !== 'me' ? '<p class="note">У вас пока нет героя — кнопки появятся, когда он будет.</p>' : ''}
      <div class="acts">${list.map((d, i) => { const grp = d[7] === 'other' && (!list[i - 1] || list[i - 1][7] !== 'other') ? '<div class="agrp">Не твой класс</div>' : ''; const busy = Object.values(pend).some(p => p.cmd === d[2]);
        const bc = ctx.tab === 'boss' && !d[6] && BOSS_CMDS.includes(d[2]) ? ` data-bc="${d[2]}" data-sub="${esc(d[4] || '')}" data-en="${!on || (!ctx.me && d[2] !== 'вступить') || busy ? 0 : 1}"` : '';
        return `<button class="act${busy ? ' busy' : ''}${d[6] ? ' off' : ''}${d._bst ? ' bst-btn b' + d._bst : ''}${d._bstNew ? ' bst-new' : ''}" data-a="${i}" data-nk="${esc(d[2] || '')}"${bc}${d[6] ? ' disabled aria-disabled="true" title="' + esc(d[4]) + '"' : !on || (!ctx.me && d[2] !== 'вступить') || busy ? ' disabled' : ''}><span class="ai">${d[0]}</span><span class="al">${esc(d[1])}</span><small>${esc(d[4] || '')}</small></button>`.replace(/^/, grp); }).join('')}</div>
      <div class="cres" aria-live="polite">${results.map(r => `<div class="${r.ok ? 'ok' : r.ok === false ? 'bad' : 'wait'}">${r.ok ? '✔' : r.ok === false ? '✖' : '…'} <b>${esc(r.label)}</b>: ${esc(r.msg)}</div>`).join('')}</div>`;
    bossCdTick();
  }
  // окно выбора/подтверждения
  // 28.11: окно «подарок открыт» (макет A) — коробка раскрывается, лут вылетает карточками. Для !подарок, !распаковать, !ёлка.
  const GR_DECO = { 'Колпак Деда Мороза': 'kolpak', 'Мишура': 'mish', 'Оленьи рожки': 'roga', 'Снежинка-заколка': 'snezh', 'Венок из остролиста': 'venok', 'Звезда над головой': 'zvezda' };
  const GR_VEG = { 'Огурец': 'cucumber', 'Помидор': 'tomato', 'Морковь': 'carrot', 'Баклажан': 'eggplant', 'Золотая тыква': 'pumpkin' };
  function grItem(t) {
    const x = t.trim().replace(/^./, c => c.toUpperCase()), I = (src, cls, tag, hint) => ({ x, ic: `<img src="${src}" alt="">`, cls, tag, hint }), E = (e, cls, tag, hint) => ({ x, ic: `<span>${e}</span>`, cls, tag, hint });
    { const m = /^снаряжение:\s*([^(—]+?)\s*(?:\(([^)]*(?:\([^)]*\)[^)]*)*)\))?\s*(?:—.*)?$/i.exec(x); if (m) return Object.assign(E('🛡️', 'r', 'снаряжение', 'надеть: Мой герой'), { x: m[1], st: m[2] || '' }); }
    { const AU9 = { 'Пламя': 'fire', 'Иней': 'frost', 'Листопад': 'leaf', 'Лунная пыль': 'moon', 'Тень': 'shadow', 'Золотое сияние': 'gold' }, m = /^Аура:\s*(.+)$/.exec(x); if (m && AU9[m[1].trim()]) return Object.assign(I(`img/auras/${AU9[m[1].trim()]}.png?v=6`, m[1].trim() === 'Золотое сияние' ? 'L' : 'r', 'аура', 'надеть: Мой герой → Аура'), { x: m[1].trim(), nw: 1 }); }
    { const m = /^(Аура|Шляпа|Сет|Питомец):\s*(.+)$/.exec(x); if (m) return Object.assign(E({ Аура: '✨', Шляпа: '🎩', Сет: '👘', Питомец: '🐾' }[m[1]], 'r', m[1].toLowerCase(), 'надеть: Мой герой'), { x: m[2] }); }
    if (/золот/i.test(x)) { const m = /^(.*?золот\S*)\s*\((.+)\)$/i.exec(x); return Object.assign(E('🪙', 'g', '', m ? m[2] : ''), { x: m ? m[1] : x }); }
    if (/блесна/i.test(x)) return I('img/fish/spoon.png?v=1', 'r', 'наживка', 'на новогоднего карпа: Озеро → Снасти');
    if (/пряник/i.test(x)) return I('img/ic/pryanik.png?v=1', 'u', 'снек', 'съест сам перед походом');
    if (/эликсир/i.test(x)) return I('img/ic/pot_gold.png', 'r', 'зелье', 'в инвентарь');
    if (/удач/i.test(x)) return I('img/ic/pot_green.png', 'u', 'зелье', 'в инвентарь');
    if (/зелье|отвар/i.test(x)) return I('img/ic/pot_red.png', 'u', 'зелье', 'в инвентарь');
    if (/семен|семя/i.test(x)) return E('🌱', 'r', 'семена', 'посадить на огороде');
    { const m = /украшение «([^»]+)»/i.exec(x); if (m && /^Звезда 2026/.test(m[1])) return Object.assign(I('img/winter/deco_zvezda.png', 'L', 'украшение · эксклюзив', 'уже надето!'), { x: m[1], ic: '<img src="img/winter/deco_zvezda.png" style="filter:hue-rotate(160deg) saturate(1.3)" alt="">' }); if (m) return Object.assign(I(`img/winter/deco_${GR_DECO[m[1]] || 'mish'}.png`, 'r', 'украшение', /надето/.test(x) ? 'уже надето!' : 'надеть: Новый год → Наряд'), { x: m[1], nw: 1 }); }
    if (/аура/i.test(x)) return Object.assign(I('img/auras/xmas.png?v=6', 'L', 'аура', /надета/.test(x) ? 'уже надета!' : 'надеть: Мой герой → Аура'), { x: x.replace(/\s*\(надета\)/, '').replace(/^аура\s*/i, ''), nw: 1 });
    if (/^🎟/u.test(x)) return Object.assign(E('🎟', 'L', 'приз', ''), { x: x.replace(/^🎟\s*/u, '') });
    if (/титул/i.test(x)) return Object.assign(E('👑', 'L', 'титул', ''), { x: x.replace(/^титул\s*/i, ''), nw: 1 });
    if (/место|сертификат|мемкоин|₽/i.test(x)) { const m = /^(?:🏆\s*)?(\d+ место):\s*(.+)$/u.exec(x); return Object.assign(E('🏆', 'L', m ? 'приз · ' + m[1] : 'приз', ''), { x: m ? m[2] : x.replace(/^🏆\s*/u, '') }); }
    { const m = /^([А-ЯЁа-яё ]+?) ×(\d+)$/.exec(x); if (m && GR_VEG[m[1]]) return I(`img/veg/${GR_VEG[m[1]]}.png`, '', 'овощи', 'в амбар'); }
    { const m = /^(Дерево|Камень|Железо)\s*\+(\d+)$/.exec(x); if (m) return I(`img/ic/${{ Дерево: 'wood', Камень: 'stone', Железо: 'iron' }[m[1]]}.png`, '', 'материалы', 'для стройки в городе'); }
    return E('🎁', '', '', '');
  }
  window.__giftReveal = (t, m) => giftReveal(t, m); // тест/макет
  function grSplit(t, sep) { sep = sep || ', '; const o = []; let d = 0, c = ''; for (let k = 0; k < t.length; k++) { const ch = t[k]; if (ch === '(' || ch === '«') d++; else if ((ch === ')' || ch === '»') && d > 0) d--; if (!d && t.startsWith(sep, k)) { o.push(c); c = ''; k += sep.length - 1; continue; } c += ch; } o.push(c); return o.map(z => z.trim()).filter(Boolean); } // запятые внутри (…) и «…» не делят предметы
  function giftReveal(title, msg) {
    let s = String(msg || '').replace(/\s*\(демо\)\s*$/, '').replace(/^[🎁🎄]\s*/u, '');
    const i = s.indexOf(': '), head = i > 0 ? s.slice(0, i) : '', parts = grSplit(i > 0 ? s.slice(i + 2) : s, ' · '), items = grSplit(parts.shift()).map(grItem), notes = [];
    parts.forEach(n => { const m = /^(.*?)\s*★\s*(.+?)!?$/u.exec(n); if (m) { items.unshift({ x: m[2].trim(), ic: '<span>🏆</span>', cls: 'L', tag: 'приз', hint: '' }); if (m[1]) notes.push(m[1]); } else notes.push(n); }); // ★ реальный приз из легендарной коробки — отдельной карточкой
    const sub = /^открывает подарок$/.test(head) ? '' : head.replace(/^подарок от /, 'от ');
    const s0 = document.getElementById('sheet'); s0.hidden = false;
    s0.innerHTML = `<div class="sbox grv"><div class="grv-rw"><div class="grv-rays"></div></div><h3>${esc(title)}</h3><div class="grv-box">${/ёлк/.test(title) ? '🎄' : '🎁'}</div>${sub ? `<div class="grv-sub">${esc(sub)}${notes.filter(n => /^серия/.test(n)).map(n => ' · ' + esc(n) + ' 🔥').join('')}</div>` : ''}
      <div class="grv-row">${items.map((it, k) => `<div class="grv-card ${it.cls}" style="animation-delay:${0.55 + k * 0.18}s">${it.tag ? `<span class="grv-tag">${esc(it.tag)}</span>` : ''}<div class="grv-ic">${it.ic}</div><b${it.nw && it.x.length <= 18 ? ' class="nw"' : ''}>${esc(it.x)}</b>${it.st ? `<small class="grv-st">${esc(it.st)}</small>` : ''}${it.hint ? `<small>${esc(it.hint)}</small>` : ''}</div>`).join('')}</div>
      ${notes.filter(n => !/^серия/.test(n)).map(n => `<div class="grv-note">${/следующем/.test(n) ? '⭐ ' : ''}${esc(n.replace(/^на следующем/, 'На следующем'))}</div>`).join('')}
      <button type="button" class="grv-go" data-o="x">Забрать!</button></div>`;
    s0.onclick = e => { if (e.target === s0 || e.target.closest('.grv-go')) close(); };
  }
  if (!document.getElementById('grv-css')) { const st = document.createElement('style'); st.id = 'grv-css'; st.textContent = `
.sbox.grv{position:relative;overflow-x:hidden;text-align:center;max-width:520px;box-shadow:0 0 40px rgba(255,200,90,.25)}
.grv>*{position:relative}.grv>.grv-rw{position:absolute;inset:0;overflow:hidden;pointer-events:none;border-radius:inherit}.grv h3{font-size:23px;margin:2px 0 0}
.grv .grv-rays{position:absolute;left:50%;top:92px;width:560px;height:560px;margin:-280px 0 0 -280px;background:repeating-conic-gradient(rgba(255,215,120,.17) 0 10deg,transparent 10deg 20deg);border-radius:50%;-webkit-mask:radial-gradient(circle,#000 18%,transparent 62%);mask:radial-gradient(circle,#000 18%,transparent 62%);animation:grvSpin 24s linear infinite,grvFade .5s .35s both;pointer-events:none}
.grv-box{font-size:68px;line-height:1;margin:8px 0 2px;filter:drop-shadow(0 0 18px rgba(255,210,110,.8));animation:grvBox .7s cubic-bezier(.3,1.6,.5,1) both}
.grv-sub{font-size:13px;color:#cdb8e0;animation:grvFade .4s .4s both}
.grv-row{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:12px}
.grv-card{min-width:122px;max-width:190px;box-sizing:border-box;padding:10px 6px 8px;border-radius:12px;background:#3a2c47;border:2px solid #6d5a86;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:13px;line-height:1.2;animation:grvPop .5s cubic-bezier(.3,1.5,.5,1) both}
.grv-card b{font-weight:600}.grv-card b.nw{white-space:nowrap}.grv-card small{font-size:11px;color:#cdb8e0;opacity:.9}
.grv-ic{height:54px;display:flex;align-items:center;justify-content:center;font-size:42px}.grv-ic img{max-height:54px;max-width:84px}
.grv-tag{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;color:#a99bbd}
.grv-card.g{border-color:#f0c060;box-shadow:0 0 14px rgba(240,192,96,.45)}.grv-card.g .grv-tag{color:#f0c060}
.grv-card.u{border-color:#5fc77a;box-shadow:0 0 14px rgba(95,199,122,.45)}.grv-card.u .grv-tag{color:#5fc77a}
.grv-card.r{border-color:#b07cff;box-shadow:0 0 14px rgba(176,124,255,.5)}.grv-card.r .grv-tag{color:#b07cff}
.grv-card.L{border-color:#ffd36b;background:#4a3820;box-shadow:0 0 18px rgba(255,211,107,.6)}.grv-card.L .grv-tag{color:#ffd36b}
.grv-card small.grv-st{color:#e8d9f5;opacity:.75}.grv-note{font-size:13px;color:#e8d9f5;margin-top:10px}
.grv-go{margin-top:14px;width:100%;padding:12px;border-radius:12px;border:2px solid #f0c060;background:linear-gradient(#f6c75a,#c8902e);color:#2a1606;font:inherit;font-weight:800;font-size:17px;cursor:pointer}
@keyframes grvSpin{to{transform:rotate(360deg)}}@keyframes grvFade{from{opacity:0}}
@keyframes grvBox{0%{transform:scale(.3) rotate(-8deg);opacity:0}45%{transform:scale(1.15) rotate(6deg);opacity:1}65%{transform:rotate(-5deg)}100%{transform:none}}
@keyframes grvPop{0%{transform:translateY(-40px) scale(.4);opacity:0}100%{transform:none;opacity:1}}
@media(max-width:480px){.grv-row{gap:8px}.grv-card{min-width:96px;max-width:150px;padding:8px 6px;font-size:12px}.grv-box{font-size:54px}}
@media(prefers-reduced-motion:reduce){.grv *{animation:none!important}}`; document.head.appendChild(st); }
  // 28.11: «Снасти» на озере — удочки (навсегда) и наживка (1 на заброс)
  function tackleSheet() {
    const P9 = window.__panel, me = P9 && P9.state && P9.state.me, fs = (me && me.fs) || {}, tk = fs.tk, lv = +fs.lv || 1, gold = me && me.gold != null ? +me.gold : null, own = fs.rods || [], cur = fs.rod || 'rod0', bt = fs.bt || {}, sel = fs.bs || '';
    if (!tk) return sheet('🧰 Снасти', [{ note: 1, label: 'Снасти появятся, когда игра обновится', sub: 'обнови страницу чуть позже' }]);
    const ri = tk[0].findIndex(r => r[0] === cur), s0 = document.getElementById('sheet'); s0.hidden = false;
    const rods = tk[0].map(([id, nm, price, need, d], i) => { const has = !i || own.includes(id), best = id === cur, worse = i < ri, lock = lv < need;
      return `<div class="tk-row${best ? ' on' : ''}"><img src="img/fish/${id}.png?v=2" alt=""><div class="tk-t"><b>${esc(nm)}</b><small>${esc(d)}${!has && lock ? ` · нужна рыбалка ${need} ур. (у тебя ${lv})` : ''}</small></div>${best ? '<span class="tk-ok">в руках ✓</span>' : has || worse ? '<span class="tk-ok dim">есть</span>' : `<button type="button" class="tk-b" data-c="удочка" data-a="${i}" data-q="Купить «${esc(nm)}» за ${price} з?"${lock ? ' disabled' : ''}>${price} з</button>`}</div>`; }).join('');
    const baits = tk[1].map(([id, nm, price, d]) => { const n = +bt[id] || 0, on = sel === id;
      return `<div class="tk-row${on ? ' on' : ''}"><img src="img/fish/${id}.png?v=2" alt=""><div class="tk-t"><b>${esc(nm)} <span class="tk-n">×${n}</span></b><small>${esc(d)}</small></div><div class="tk-bs">${price ? `<button type="button" class="tk-b" data-c="наживка" data-a="${esc(nm.split(' ')[0].toLowerCase())} 10" data-q="Купить ${esc(nm.toLowerCase())} ×10 за ${price * 10} з?">+10 · ${price * 10} з</button>` : ''}${on ? '<span class="tk-ok">на крючке ✓</span>' : n ? `<button type="button" class="tk-b sec" data-c="наживка" data-a="${esc(nm.split(' ')[0].toLowerCase())}">насадить</button>` : ''}</div></div>`; }).join('');
    s0.innerHTML = `<div class="sbox tk"><h3>🧰 Снасти</h3>${gold != null ? `<div class="tk-g">у тебя ${gold} з · рыбалка ${lv} ур.</div>` : ''}<div class="tk-h">Удочки — навсегда, работает лучшая</div>${rods}<div class="tk-h">Наживка — одна на заброс</div>${baits}${sel ? '<button type="button" class="tk-b sec wide" data-c="наживка" data-a="нет">Рыбачить без наживки</button>' : ''}<button type="button" class="tk-x" data-o="x">Закрыть</button></div>`;
    s0.onclick = e => { if (e.target === s0 || e.target.closest('.tk-x')) return close(); const b = e.target.closest('.tk-b'); if (!b || b.disabled) return;
      const go = () => { close(); fire(b.dataset.c, b.dataset.a, 'Снасти'); }; if (b.dataset.q) sheet(b.dataset.q, [{ label: 'Да', go }]); else go(); };
  }
  if (!document.getElementById('tk-css')) { const st = document.createElement('style'); st.id = 'tk-css'; st.textContent = `
.sbox.tk{max-width:520px}.tk-g{font-size:12px;color:#cdb8e0;margin:-4px 0 6px}.tk-h{font-size:12px;font-weight:700;color:#ffd36b;text-transform:uppercase;letter-spacing:.4px;margin:10px 0 6px}
.tk-row{display:flex;align-items:center;gap:10px;padding:6px 8px;border-radius:12px;background:#3a2c47;border:1px solid #4d3d5f;margin-bottom:6px}.tk-row.on{border-color:#f0c060;box-shadow:0 0 10px rgba(240,192,96,.3)}
.tk-row img{width:46px;height:46px;object-fit:contain;flex:none}.tk-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;font-size:14px}.tk-t small{font-size:11.5px;color:#cdb8e0;line-height:1.25}.tk-n{font-weight:500;color:#cdb8e0}
.tk-bs{display:flex;flex-direction:column;gap:4px;align-items:flex-end}.tk-b{border:1px solid #f0c060;background:linear-gradient(#f6c75a,#c8902e);color:#2a1606;font:inherit;font-weight:700;font-size:13px;border-radius:10px;padding:6px 10px;cursor:pointer;white-space:nowrap}
.tk-b.sec{background:#2a1f33;color:#f3e9d2;border-color:#8a7aa0}.tk-b[disabled]{opacity:.45;cursor:default}.tk-b.wide{width:100%;margin-top:4px}.tk-ok{font-size:12px;color:#9fe0a0;white-space:nowrap}.tk-ok.dim{color:#a99bbd}
.tk-x{margin-top:10px;width:100%;padding:10px;border-radius:12px;border:2px solid #8a7aa0;background:#3a2c47;color:#f3e9d2;font:inherit;font-weight:700;cursor:pointer}`; document.head.appendChild(st); }
  window.__tackle = () => tackleSheet(); // тест
  function sheet(title, opts, back) {
    const s = document.getElementById('sheet'); s.hidden = false;
    const T9 = String(title == null ? '' : title).split('\n'); s.innerHTML = `<div class="sbox"><h3>${esc(T9[0])}</h3>${T9.length > 1 ? `<p class="sdesc">${esc(T9.slice(1).join('\n'))}</p>` : ''}<div class="sopts">${opts.length ? opts.map((o, i) => o.hdr ? `<div class="shdr">${esc(o.label)}</div>` : o.html ? o.html : o.note ? (o.lines ? `<div class="snote sinfo">${o.label ? `<b>${esc(o.label)}</b>` : ''}${o.lines.map(([k, v, c]) => `<div class="sl${c ? ' ' + c : ''}"><span>${esc(k)}</span><span>${esc(v)}</span></div>`).join('')}</div>` : `<p class="snote"${o.pre ? ' style="white-space:pre-line;line-height:1.55"' : ''}>${o.label || !o.pre ? `<b>${esc(o.label)}</b><br>` : ''}${esc(o.sub || '')}</p>`) : `<button data-o="${i}"${o.dis ? ' disabled' : ''}${o.pic ? ' class="hasp"' : ''}>${o.pic ? `<img class="opic" src="${esc(o.pic)}" alt="" onerror="this.remove()"><span class="otx">` : ''}<span class="al">${o.ic ? `<img class="oic" src="img/ic/${esc(String(o.ic).split('~')[0])}.png" alt=""${+String(o.ic).split('~')[1] ? ` style="filter:hue-rotate(${+String(o.ic).split('~')[1]}deg)"` : ''} onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'oic icfb',textContent:'${/^ring/.test(o.ic) ? '💍' : /^(amu|t\d)/.test(o.ic) ? '📿' : '🎒'}'}))">` : ''}${esc(o.label)}</span>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}${o.rows ? `<span class="orows">${o.rows.map(([c, t]) => `<span class="or ${c}">${esc(t)}</span>`).join('')}</span>` : ''}${o.pic ? '</span>' : ''}</button>`).join('') : '<p class="note">Выбрать пока нечего.</p>'}</div>${back ? '<div class="snav"><button class="scancel sback" data-o="b">← Назад</button><button class="scancel" data-o="x">Закрыть</button></div>' : '<button class="scancel" data-o="x">Отмена</button>'}</div>`;
    { clearInterval(window.__sheetTick); const tick = () => { if (s.hidden) return clearInterval(window.__sheetTick); const tw = document.createTreeWalker(s, NodeFilter.SHOW_TEXT); while (tw.nextNode()) { const n = tw.currentNode; if (/осталось \d+ с(?![а-яё])/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/осталось (\d+) с(?![а-яё])/, (m, x) => 'осталось ' + Math.max(0, +x - 1) + ' с'); } }; // 6.12: живой таймер «⏳ осталось N с»
      if (/осталось \d+ с(?![а-яё])/.test(s.textContent)) window.__sheetTick = setInterval(tick, 1000); }
    { const so = s.querySelector('.sopts'); if (so) { let run = []; const flush = () => { if (run.length % 2) run[run.length - 1].classList.add('solo'); run = []; }; [...so.children].forEach(el => { if (el.tagName === 'BUTTON') run.push(el); else flush(); }); flush(); } } // 6.12: одна кнопка в ряду — по центру
    s.onclick = e => { const b = e.target.closest('button'); if (!b && e.target !== s) return; if (e.target === s && back) return back(); if (b && b.dataset.o === 'b' && back) return back(); if (e.target === s || b.dataset.o === 'x') return close(); const o = opts[+b.dataset.o]; if (o && o.go) o.go(); };
  }
  function close() { const s = document.getElementById('sheet'); s.hidden = true; s.innerHTML = ''; }
  // 5.12: уведомления (автосбор и др.) — висят, пока их не открыли; открыл = прочитал (дубль — в журнале)
  function notesOpen(me) { const L = (me && me.nt) || []; if (!L.length) return; const tm = t => { try { return new Date(t).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
    sheet('🔔 Уведомления', L.slice().reverse().map(n => ({ note: 1, label: tm(n[1]), sub: n[2] })).concat([{ note: 1, label: '', sub: 'Они продублированы в журнале.' }]));
    try { const R9 = window.__ntRead || (window.__ntRead = new Set()); L.forEach(n => R9.add(String(n[0]))); localStorage.setItem('rpgNtRead', JSON.stringify([...R9].slice(-60))); } catch (e) {} /* 6.12: прочитанные сразу прячем; 6.12z6: и помним после перезагрузки */
    try { window.__panelSend && window.__panelSend({ type: 'cmd', id: 'nt' + Date.now(), cmd: 'купить', arg: 'прочитано все' }); } catch (e) {} /* 6.12z6: без type игра команду не принимала */
    try { me.nt = []; window.__panel && window.__panel.render(); } catch (e) {} }
  window.__notesOpen = notesOpen;
  // 5.12: трофей из сумки — что даёт, сделать активным или продать
  window.__troMenu = (id, nm, price, bonus, act) => choose(['🏆', 'Трофей', 'экип', '', ''], [{ note: 1, label: nm, sub: act ? `Активный: ${bonus}. Действует только один трофей.` : `Сейчас не действует. Если сделать активным — ${bonus}. Действует только один трофей.` }]
    .concat(act ? [] : [{ label: '✓ Сделать активным', sub: bonus, cmd: 'экип', arg: 'трофей ' + id, confirm: `Сделать «${nm}» активным трофеем?\nПрежний перестанет действовать.` }])
    .concat([{ label: `💰 Продать за ${price} з`, sub: act ? 'активный — пропадёт его бонус' : 'неактивный', cmd: 'продать', arg: 'лут ' + id, confirm: `Продать трофей «${nm}» за ${price} золота?` }]), '🏆 ' + nm);
  // 5.12: плашка «⚔ поход» у аватарки — выбор любого похода с любого экрана
  window.__hikeMenu = () => { try { const P = window.__panel, st = P && P.state; if (!st || !st.me) return; const ctx = { online: st.online, tab: 'forest', me: st.me, ref: st.ref }, D = defs(ctx), F = D.forest || [], opts = [];
    const grp = F.find(x => Array.isArray(x) && x[1] === 'Походы' && typeof x[3] === 'function'); if (grp) return activate(grp); /* бета: все походы уже в одной кнопке */
    const solo = F.find(x => x[2] === 'поход'), party = F.find(x => x[2] === 'пати');
    if (solo) opts.push({ label: '⚔ В поход', sub: solo[4] || 'одиночный поход в лес', cmd: 'поход', arg: '' });
    if (party) opts.push({ label: '🛡 Пати-поход', sub: party[4] || 'вместе с другими', cmd: 'пати', arg: '' });
    const gd = [].concat(D.me || [], D.town || []).find(x => x && x[2] === 'гильдия' && typeof x[3] === 'function'); if (gd) { const gh = (gd[3]() || []).find(o => o && /Гильд-поход/.test(o.label || '')); if (gh) opts.push(gh); }
    if (!opts.length) return; choose(['⚔', 'Поход', 'поход', '', ''], opts, '⚔ Поход'); } catch (e) { console.warn('hikeMenu', e); } };
  function ask(d, arg, label, confirm, cmd) {
    if (confirm && window.__betaNoConfirm && window.__betaNoConfirm(cmd || d[2], arg)) confirm = null; // бета: без «Точно?» на бесплатных действиях
    if (confirm) return sheet(confirm, [{ label: 'Да, выполнить', go: () => { close(); fire(cmd || d[2], arg, label); } }]);
    const c = cmd || d[2], cb = c === 'подарок' || c === 'распаковать' || c === 'ёлка' ? (m => m.ok ? giftReveal(c === 'подарок' ? 'Подарок дня!' : c === 'ёлка' ? 'Подарок под ёлкой!' : 'Подарок!', m.msg) : sheet(m.ok ? (c === 'подарок' ? '🎁 Подарок дня' : c === 'ёлка' ? '🎄 Подарок под ёлкой' : '🎁 Подарок') : (c === 'подарок' ? 'Подарок дня' : 'Подарок'), [{ note: 1, label: m.ok ? (c === 'подарок' ? 'Что внутри:' : 'Ты открываешь подарок…') : 'Не получилось', sub: m.msg || '' }])) : null; // 27.11: что выпало — окном, а не мелкой строкой
    close(); fire(c, arg, label, cb);
  }
  let SH_STACK = []; // 3.12: вложенные окна — «← Назад» к предыдущему, «Закрыть» — совсем; тап мимо окна — назад
  function choose(d, opts, title, nested) {
    if (!opts) return; // v14: кнопка открыла своё окно (хоровод)
    if (!nested) SH_STACK = []; const self = [d, opts, title];
    sheet(title, opts.map(o => Object.assign({}, o, { go: () => o.fn ? (close(), o.fn()) : o.url ? window.open(o.url, '_blank', 'noopener') : o.next ? ((o.onOpen && o.onOpen()), SH_STACK.push(self), choose(d, o.next, o.label, true)) : ask(d, o.arg, d[1] + (o.label ? ' · ' + o.label : ''), o.confirm, o.cmd) })),
      SH_STACK.length ? () => { const p = SH_STACK.pop(); choose(p[0], p[1], p[2], true); } : null);
  }
  function click(i) {
    const d = curList[i]; if (!d || d[6]) return; if (bossLeft(d[2])) return; // v7panel10: выключенная кнопка команду не шлёт
    if (typeof d[3] === 'function') return choose(d, d[3](), d[1]);
    ask(d, d[3] || '', d[1], d[5]);
  }
  function fire(cmd, arg, label, cb) { // v47: cb(ответ) — для кнопок в карточке (сеты)
    if (window.__guideGate && window.__guideGate(cmd, arg, label)) return; // 5.12: перед первой рыбалкой/походом — инструкция
    const id = 'c' + (++seq); pend[id] = { cmd, label, cb };
    push({ id, label, msg: 'отправляю…', ok: null });
    const wrap = ['распаковать', 'удочка', 'наживка', 'желание', 'подарить', 'снежок', 'наряд', 'украсить', 'ёлка', 'подарок'].includes(cmd); // 1.12: relay не знает зимние команды — шлём как «купить <команда> <арг>», игра (≥w32) разворачивает
    window.__panelSend({ type: 'cmd', id, cmd: wrap ? 'купить' : cmd, arg: wrap ? (cmd + ' ' + (arg || '')).trim().slice(0, 40) : arg || '' });
    setTimeout(() => { if (pend[id]) done({ id, ok: false, msg: 'нет ответа — проверьте связь' }); }, 12000);
  }
  const resHooks = [];
  function push(r) { results = [r].concat(results.filter(x => x.id !== r.id)).slice(0, 4); window.__panel && window.__panel.render(); resHooks.forEach(fn => { try { fn(results); } catch (e) {} }); }
  function done(m) { const p = pend[m.id]; if (!p) return; delete pend[m.id]; try { bossReply(p.cmd, m); } catch (e) {} push({ id: m.id, label: p.label, msg: m.msg || (m.ok ? 'готово' : 'не получилось'), ok: !!m.ok }); if (typeof p.cb === 'function') { try { p.cb(m); } catch (e) {} } }
  document.addEventListener('click', e => { const b = e.target.closest('button.act'); if (b && !b.disabled) click(+b.dataset.a); });
  function activate(d) { if (!d || d[6]) return; if (bossLeft(d[2])) return; if (typeof d[3] === 'function') return choose(d, d[3](), d[1]); ask(d, d[3] || '', d[1], d[5]); }
  // 4.12: приглашение на босса — записаться заранее можно с начала стрима, играть это не мешает; при старте — «Сбор»
  function bossInvite(st, big) { const b = st && st.boss, me = st && st.me; if (!b || !me || !st.online || !/^(wait|signup|fight)$/.test(b.ph || '')) return '';
    const E = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const nm = (b.hr ? '♛ ' : '') + E(b.name || 'Босс'), su = !!me.bsu, cls = 'binv' + (b.hr ? ' hr' : '') + (big ? ' big' : '');
    const onBoss9 = big ? window.__bsLocNow === 'boss' : !!(window.__panel && window.__panel.tab === 'boss'); /* 8.12: список записавшихся — только на локации босса */
    const SN = Array.isArray(b.sn) ? b.sn : [], LST = SN.length && b.ph !== 'fight' && onBoss9 ? `<div class="bsn" title="${E(SN.join(', '))}" style="flex-basis:100%;font-size:.82em;opacity:.85;margin-top:4px;line-height:1.35">⚔ Записались (${+b.n || SN.length}): ${E(SN.slice(0, 25).join(', '))}${SN.length > 25 ? ` и ещё ${SN.length - 25}` : ''}</div>` : ''; /* 7.12: ники записавшихся */
    if (b.ph === 'fight') return su ? '' : `<div class="${cls} soft"><span>⚔ Бой с ${nm} идёт — можно вступить в запас</span><button data-binv="in">Вступить</button></div>`;
    if (b.ga != null) return su ? `<div class="${cls} go"><span>📯 <b>Сбор!</b> Твой герой бежит к логову — бой через ${+b.ga} с</span></div>` : `<div class="${cls} go"><span>📯 <b>Сбор на ${nm}!</b> Запишись — ещё успеешь</span><button data-binv="in">Записаться</button></div>`;
    if (su && big) return LST ? `<div class="${cls} slim">${LST}</div>` : ''; // 4.12: на большом экране — маленькая плашка у аватарки (bigscreen.js .ur-b)
    const hk9 = (b.name || '') + '|' + new Date().toDateString(); let hid9 = false; try { hid9 = localStorage.getItem('rpgBinvHide') === hk9; } catch (e) { } /* 11.12: крестик — спрятать «ты записан» до сбора (по просьбе Alex) */
    if (su && hid9) return LST ? `<div class="${cls} slim">${LST}</div>` : '';
    if (su) return `<div class="${cls} ok" style="position:relative;padding-right:34px"><span>✓ Ты записан на ${nm}. <b>Играй как обычно</b> — когда начнётся бой, герой сам прибежит</span><button class="lnk" data-binv="out">Выписаться</button>${LST}<i data-binvx="${E(hk9)}" role="button" title="Скрыть — позовём, когда начнётся сбор" style="position:absolute;top:6px;right:10px;font-style:normal;font-size:1.25em;line-height:1;cursor:pointer;opacity:.75">×</i></div>`;
    const when = b.ph === 'wait' && +b.in ? ` · появится через ${Math.max(1, Math.ceil(+b.in / 60000))} мин` : '';
    if (big && b.ph === 'wait' && +b.in > 60000) return `<div class="${cls} slim"><span><b>${b.hr ? '' : '⚔ '}${nm}</b>${b.hm ? ` ${E(b.hm[0])}` : ''}${E(when)} · запись открыта, играть не мешает</span><button data-binv="in">Записаться</button>${LST}</div>`; // 5.12: на большом экране — узкая полоса, крупно — за минуту до боя
    return `<div class="${cls}"><span><b>${b.hr ? '' : '⚔ '}${nm}${b.hr ? ' — раз в неделю!' : ''}</b>${E(when)}${b.hm ? ` · ${E(b.hm[0])}: ${E(b.hm[2])}` : ''}<br>Запишись заранее — <b>играть это не мешает</b><i class="d">: огород, походы, рыбалка как обычно. Когда начнётся бой, герой сам прибежит, HP восстановится</i></span><button data-binv="in">Записаться</button></div>`; }
  document.addEventListener('click', e => { const b = e.target.closest('[data-binv]'); if (!b) return; e.preventDefault(); e.stopPropagation(); if (b.dataset.binv === 'out') fire('купить', 'босс отмена', 'Выписаться'); else fire('босс', '', 'Записаться на босса'); /* 4.12: relay не пускает «босс отмена» — шлём через «купить» */ }, true);
  document.addEventListener('click', e => { const x = e.target.closest('[data-binvx]'); if (!x) return; e.preventDefault(); e.stopPropagation(); try { localStorage.setItem('rpgBinvHide', x.dataset.binvx); } catch (er) { } const box = x.closest('.binv'); if (box) box.remove(); try { window.__panel && window.__panel.render(); } catch (er) { } }, true);
  window.BossInvite = bossInvite;
  document.addEventListener('click', e => { const b = e.target.closest('[data-pjoin]'); if (!b) return; e.preventDefault(); e.stopPropagation(); const c = b.dataset.pjoin; fire(c, '', c === 'пати' ? 'Пати-поход' : 'Гильд-поход'); b.classList.add('sent'); }, true); // 4.12: «＋ место» — вступить в пати/гильд-поход
  window.__collOpen = () => { const me = window.__lastMe; if (me && me.col && window.Album) Album.open(me, window.__lastRef); };
  window.PanelActions = { render, done, defs, fire, activate, results: () => results.slice(), onResult: fn => { if (typeof fn === 'function') resHooks.push(fn); }, sellList: ctx => { const d = defs(ctx).me || []; const b = d.find(x => x[2] === 'продать'); return b && typeof b[3] === 'function' ? b[3]() : []; } };
})();
setInterval(() => { try { const sh = document.getElementById('sheet'); if (!sh || sh.hidden || !/Подземелье/.test((sh.querySelector('h3') || {}).textContent || '')) return; const P9 = window.__panel, d = P9 && P9.state && P9.state.me && P9.state.me.dg, r = d && d.r; if (!r) return; const u = r[1] ? r[9] : (r[8] && r[8][4]); if (!u) return; const s = Math.max(0, Math.ceil((u - Date.now()) / 1000));
      sh.querySelectorAll('small, p.snote').forEach(el => { const S2 = String(s).padStart(2, '\u2007'), t = el.textContent, n = t.replace(/[\d\u2007]+ с на решение/, S2 + ' с на решение').replace(/осталось [\d\u2007]+ с/, 'осталось ' + S2 + ' с').replace(/\(([\d\u2007]+) с\)/, '(' + S2 + ' с)'); if (n !== t) { el.style.fontVariantNumeric = 'tabular-nums'; el.textContent = n; } /* 6.12z15: ширина не прыгает — подсказка не мигает */ }); } catch (e) {} }, 1000); /* 6.12w: живой таймер в окне подземелья */
try { if (!window.__ntRead) window.__ntRead = new Set(JSON.parse(localStorage.getItem('rpgNtRead') || '[]')); } catch (e) {} /* 6.12z6 */
// 8.12: подземелье — на привале над сценой пульсирующая кнопка «Подкинуть бревно» (не надо искать в меню)
(function () { setInterval(() => { try {
  const st = window.__panel && window.__panel.state, me = st && st.me, d = me && me.dg, ev = d && d.r && d.r[8], it = ev && ev[3];
  const lg = Array.isArray(it) ? +it[0] || 0 : 0, wd = Array.isArray(it) ? +it[1] || 0 : 0, show = !!(ev && ev[0] === 'camp' && lg < 3 && wd > 0);
  let b = document.getElementById('dngLogBtn');
  if (!show) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('button'); b.id = 'dngLogBtn'; b.type = 'button'; b.onclick = () => { b.disabled = true; setTimeout(() => { b.disabled = false; }, 2500); if (window.__dngLog) window.__dngLog(); }; document.body.appendChild(b); }
  const tx = `🔥 Подкинуть бревно в костёр · у тебя ${wd} · в костре ${lg}/3`; if (b.textContent !== tx) b.textContent = tx;
} catch (e) { } }, 500); })();
// 11.12: босс — 🎯 слабое место: пока открыто, над сценой пульсирующая кнопка с отсчётом (бойцам — бить, остальным — подсказка)
(function () { const DPS = ['mage', 'archer', 'assassin']; let sentAt = 0; setInterval(() => { try {
  const st = window.__panel && window.__panel.state, me = st && st.me, B = st && st.boss, bk = me && me.bk;
  const age = st ? (Date.now() - (st._rx || st.t || Date.now())) / 1000 : 0, left = B && B.ph === 'fight' && +B.ws ? Math.ceil(+B.ws - age) : 0;
  let b = document.getElementById('bossWsBtn');
  if (!(left > 0 && bk && !+bk.d)) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('button'); b.id = 'bossWsBtn'; b.type = 'button'; b.onclick = () => { if (b.classList.contains('off')) return; sentAt = Date.now(); b.classList.add('off'); const A = window.PanelActions; if (A && A.fire) A.fire('купить', 'цель', '🎯 Слабое место'); }; document.body.appendChild(b); }
  const dps = DPS.includes(me.cls), hit = +bk.w || Date.now() - sentAt < 3000, off = !dps || hit;
  const tx = !dps ? `🎯 Слабое место открыто · бьют маг, лучник, убийца · ${left} с` : hit ? `✓ Попал в слабое место · ${left} с` : `🎯 В слабое место! · ${left} с`;
  if (b.textContent !== tx) b.textContent = tx; b.classList.toggle('off', off); b.classList.toggle('info', !dps);
} catch (e) { } }, 250); })();
