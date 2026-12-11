// 5.12: мини-инструкции с картинками — рыбалка и мини-игры похода.
// Показываются сами перед первой рыбалкой и первым походом (запоминается), потом — кнопкой «📖».
(function () {
  const G = {
    fish: { title: '🎣 Как рыбачить', go: 'Понятно — закинуть удочку', steps: [
      { svg: '<svg viewBox="0 0 150 130" width="150" height="130"><rect width="150" height="130" rx="10" fill="#1f1829"/><text x="75" y="36" text-anchor="middle" font-family="Rubik,sans-serif" font-size="22" font-weight="700" fill="#e8b866">🎣 Клюёт!</text><ellipse cx="75" cy="84" rx="40" ry="12" fill="#0f2a40" stroke="#5d87a6" stroke-width="2"/><path d="M75 50 V82" stroke="#ccc" stroke-width="1.5"/><circle cx="75" cy="82" r="4" fill="#ff5a4a"/><path d="M58 78 q17 -10 34 0" stroke="#8fd8ff" stroke-width="2" fill="none"/><text x="112" y="118" font-size="26">👆</text><text x="10" y="122" font-family="Rubik,sans-serif" font-size="11" fill="#efe6d8">жми куда угодно</text></svg>', t: '1. Ждём поклёвку', d: 'Нажми «🎣 Рыбачить» — герой пойдёт на озеро и закинет удочку. Через 1–3 минуты появится «Клюёт!». Нажми в любом месте экрана, чтобы подсечь. Не успел за 25 секунд — рыба уйдёт.' },
      { svg: '<svg viewBox="0 0 150 150" width="150" height="150"><rect width="150" height="150" rx="10" fill="#1f1829"/><rect x="18" y="10" width="40" height="130" rx="10" fill="#173d5c" stroke="#5d87a6" stroke-width="2"/><rect x="21" y="52" width="34" height="40" rx="8" fill="rgba(126,224,138,.35)" stroke="#7ee08a" stroke-width="2"/><text x="38" y="78" text-anchor="middle" font-size="20">🐟</text><rect x="64" y="10" width="10" height="130" rx="5" fill="#120d18" stroke="#2e2540"/><rect x="65" y="70" width="8" height="69" rx="4" fill="#e8b866"/><text x="80" y="44" font-family="Rubik,sans-serif" font-size="11" fill="#7ee08a">▲ зажми</text><text x="80" y="118" font-family="Rubik,sans-serif" font-size="11" fill="#ff9c7a">▼ отпусти</text><text x="6" y="146" font-family="Rubik,sans-serif" font-size="10" fill="#efe6d8">рыба в зоне → шкала растёт</text></svg>', t: '2. Тяни!', d: 'Зажми мышку или палец — зелёная зона поднимается, отпусти — опускается. Держи рыбку внутри зелёной зоны: шкала справа наполняется. Рыба вне зоны — шкала тает.' },
      { t: '3. Улов', d: 'Шкала полная — рыба твоя. Подряд можно 3 заброса, потом удочка отдыхает 10 минут (время видно у аватарки). Наживка — по одной на заброс, удочки получше — в «🧰 Снастях». Рыбу можно продать или приготовить в котле.' } ] },
    dng: { title: '🗝 Подземелье', go: 'Понятно', steps: [
      { t: 'Вход', d: 'С 15 уровня. В лесу — кнопка «🗝 Подземелье» (или !подземелье). Нужен ключ: 1 бесплатный на стрим после награды «Сделать ход», ещё — у кузнеца (300 з + 2 жетона, раз в день), 🎃 тыквенный ключ из 2 тыкв (без ограничения) и за победу над героическим боссом.' },
      { t: '🎃 Тыквенный фонарь', d: 'На этаже можно зажечь фонарь из 1 тыквы (кнопка в окне подземелья). Он горит весь этаж: видно, что во всех комнатах. А если на этаже нет костра — перед стражем отряд отдыхает у фонаря и восстанавливает 15% здоровья. Один фонарь на этаж на весь отряд.' },
      { t: 'Соло или отряд', d: '«⚔ Соло» — одному: тяжело, эссенции меньше (60%). «👥 В отряд» — до 5 героев: отряд уходит, как наберётся 5, или через 3 минуты. Вместе идти легче — мобы крепнут медленнее, чем растёт отряд, — и мешок богаче: +10% золота за каждого спутника.' },
      { t: 'Этаж', d: 'Этажи выстраиваются случайно. Заранее известно только испытание этажа — оно объявляется при входе. В этаже от 3 до 5 комнат боя (с мини-играми и развилками, как в походе) и иногда особые комнаты — торговец, сокровищница, статуя, всё в случайном порядке. В конце костёр и страж этажа. Костёр горит от брёвен отряда: 1 бревно — +10% здоровья всем, 2 — +25%, 3 — +40%. Дерево добывают в походах и сундуках. Каждый следующий этаж сильнее.' },
      { t: 'Залы и ловушки', d: 'Каждый этаж — случайный зал, и у каждого зала свои ловушки. Какой это зал и чего ждать — понимай сам по тому, что вокруг. На карте видно только костёр 🔥 и стража 💀 — остальные комнаты ❔. Ловушка не убивает, а ловкие, жрецы и паладины умеют от них беречь.' },
      { t: '📅 Условия недели', d: 'Каждый понедельник подземелье меняется на неделю: ☠ Ядовитая неделя, 🌑 неделя Тьмы, 🔥 Огненные глубины, 💰 неделя сокровищ, 💀 стражи-исполины или 🌟 охота за сетами. У каждой недели своя трудность и своя награда — смотри в окне подземелья и на экране стрима.' },
      { t: 'Испытание этажа', d: 'С 3 этажа на весь этаж действует испытание: 🌑 тьма (мобы крепче), 😡 ярость (мобы бьют сильнее), 🚫 без костра или ⚠ злые ловушки. За этаж с испытанием +1 ✧.' },
      { t: 'Особые комнаты', d: '🧙 Подземный торговец — минута на покупки: зелья (не больше 2 в одни руки, действуют только в подземелье — на выходе выдыхаются), жареное мясо, эликсиры против ловушек (действуют до конца этажа) и кое-что за счёт заведения. 💰 Сокровищница — каждый открывает один из трёх сундуков, но один может оказаться мимиком. 🗿 Статуя благословения — достаётся только первому, кто коснётся: исцеление, оберег, эссенция, золото… или проклятие.' },
      { t: '🎒 Мешок', d: 'Всё, что падает за этажи, складывается в мешок — его видно в окне подземелья и под картой этажа, а в журнале после каждого этажа пишется, что упало. Мешок отдаётся только когда выходишь. Погиб — мешок пропал целиком, даже если отряд дошёл до конца. Чем глубже — тем больше в мешке и тем обиднее его потерять.' },
      { t: 'Глубже или выйти', d: 'После стража у каждого 25 секунд: «⬇ Глубже» или «🎒 Выйти с добычей». Каждый решает сам, кто не выбрал — выходит и забирает мешок. Отряд внизу подстраивается под оставшихся. При выходе к золоту в мешке +5% за каждый пройденный этаж.' },
      { t: 'Что в мешке', d: 'За каждый этаж: ✧ эссенция для реликвий, 💰 25 золота × номер этажа, 🎁 сундук стража (до 3 этажа деревянный, 4–6 серебряный, с 7 золотой). Глубже: 🌑 камни глубин (в отряде с 3 этажа, соло с 5-го) — нужны для заточки сетов на +6…+10, ✦ звёздные осколки (с 4 этажа), 🍀 свитки удачи (с 6-го), части легендарных сетов (с 7-го), 🗝 ключ (с 10-го). В отряде камни, осколки и свитки падают чаще. Рекорд недели — в окне подземелья.' } ] },
    hike: { title: '⚔ Мини-игры в походе', go: 'Понятно — в поход!', steps: [
      { t: 'Как это работает', d: 'Во время боя в походе иногда всплывает окошко с заданием на несколько секунд. Полоска снизу — сколько времени осталось. Сделал — отряду бонус, не успел — ничего страшного, бой идёт дальше.' },
      { img: 'fog', t: '😵 Туман', d: 'Союзник в тумане и не может бить. Быстро жми «Трясти!» 6 раз. Если в тумане ты — жди, пока тебя встряхнут.' },
      { img: 'luck', t: '🎲 Бросок удачи', d: 'Кубик крутится — нажми «Стоп!». 20 — тройной урон, 15+ — двойной, 8+ — ×1,3, 1 — промах.' },
      { img: 'flee', t: '😱 Паника', d: 'Союзник хочет сбежать. Зажми «Держать» (или пробел): стрелка идёт вправо, отпусти — падает влево. Держи её в зелёной зоне, пока не заполнится золотая дуга.' },
      { img: 'weak', t: '🎯 Слабое место', d: 'На экране появляется мишень — успей по ней нажать. Чем ближе к центру, тем сильнее удар.' },
      { img: 'fork', t: '🧭 Развилка', d: 'Голосуйте: налево или направо. Один путь — тайник с золотом, другой — засада. «🔎 Разведка» подсказывает, где опасно.' },
      { img: 'trap', t: '🪤 Ловушка', d: 'Нажми стрелки по порядку: клавишами-стрелками, W A S D или мышкой по кнопкам.' } ] }
  };
  const css = `#rgOv{position:fixed;inset:0;z-index:2147483100;background:rgba(10,6,18,.72);display:flex;align-items:center;justify-content:center;padding:12px}
#rgOv .rg{width:min(560px,96vw);max-height:92vh;overflow:auto;background:linear-gradient(#2a1d33,#1d1424);border:2px solid #c99b4a;border-radius:18px;padding:16px 18px;color:#f3ead8;font:400 14px/1.45 Rubik,system-ui,sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.6)}
#rgOv h2{margin:0 0 10px;font:700 20px Rubik,system-ui,sans-serif;color:#ffd27a}
#rgOv .st{display:grid;grid-template-columns:auto 1fr;gap:12px;align-items:center;padding:10px;border-radius:12px;background:rgba(0,0,0,.22);border:1px solid rgba(201,155,74,.25);margin-bottom:8px}
#rgOv .st.noimg{grid-template-columns:1fr}
#rgOv .st img{width:150px;max-height:150px;object-fit:contain;border-radius:8px;background:#120d18}
#rgOv .st b{display:block;color:#ffe08a;font-size:15px;margin-bottom:2px}
#rgOv .bt{display:flex;gap:8px;margin-top:10px}#rgOv .bt button{flex:1;min-height:42px;border-radius:10px;border:1px solid #c99b4a;background:linear-gradient(#7a4b22,#5a3416);color:#fff;font:700 15px Rubik,system-ui,sans-serif;cursor:pointer}
#rgOv .mi{display:flex;gap:12px;align-items:center;width:100%;text-align:left;padding:12px;margin-bottom:8px;border-radius:12px;border:1px solid rgba(201,155,74,.4);background:rgba(0,0,0,.25);color:#f3ead8;cursor:pointer;font:400 14px Rubik,system-ui,sans-serif}#rgOv .mi:hover{border-color:#ffd27a;background:rgba(255,210,122,.08)}#rgOv .mi .mic{font-size:28px}#rgOv .mi b{display:block;color:#ffe08a;font-size:16px}#rgOv .mi small{opacity:.8}
#rgOv .bt button.sec{background:#2a2238;border-color:#5a4c6e;font-weight:600}
@media (max-width:520px){#rgOv .st{grid-template-columns:1fr}#rgOv .st img{width:100%;max-height:180px}}`;
  let ov = null;
  const MENU = [['fish', '🎣', 'Рыбалка', 'как подсечь и вытянуть рыбу'], ['hike', '⚔', 'Мини-игры в походе', 'туман, кубик, паника, мишень, развилка, ловушка'], ['dng', '🗝', 'Подземелье', 'с 15 уровня: этажи, ключи, глубже или выйти']];
  function menu() { close(); if (!document.getElementById('rgCss')) { const s = document.createElement('style'); s.id = 'rgCss'; s.textContent = css; document.head.appendChild(s); }
    ov = document.createElement('div'); ov.id = 'rgOv';
    ov.innerHTML = `<div class="rg"><h2>📖 Как играть</h2>${MENU.map(([k, ic, t, d]) => `<button class="mi" data-k="${k}"><span class="mic">${ic}</span><span><b>${t}</b><small>${d}</small></span></button>`).join('')}<div class="bt"><button data-g="x">Закрыть</button></div></div>`;
    ov.addEventListener('click', e => { const m = e.target.closest('[data-k]'); if (m) return open(m.dataset.k, null, true); const b = e.target.closest('[data-g]'); if (e.target === ov || b) close(); });
    document.body.appendChild(ov); }
  function close() { if (ov) { ov.remove(); ov = null; } }
  function open(k, onGo, back) {
    const g = G[k]; if (!g) return; close();
    if (!document.getElementById('rgCss')) { const s = document.createElement('style'); s.id = 'rgCss'; s.textContent = css; document.head.appendChild(s); }
    try { localStorage.setItem('rpgGuide_' + k, '1'); } catch (e) { }
    ov = document.createElement('div'); ov.id = 'rgOv';
    ov.innerHTML = `<div class="rg"><h2>${g.title}</h2>${g.steps.map(s => `<div class="st${s.img || s.svg ? '' : ' noimg'}">${s.svg ? s.svg : s.img ? `<img src="img/guide/${s.img}.png?v=1" alt="">` : ''}<div><b>${s.t}</b>${s.d}</div></div>`).join('')}<div class="bt">${onGo ? `<button class="sec" data-g="x">Закрыть</button><button data-g="go">${g.go}</button>` : (back ? '<button class="sec" data-g="back">← Все инструкции</button>' : '') + '<button data-g="x">Понятно</button>'}</div></div>`;
    ov.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (e.target === ov || (b && b.dataset.g === 'x')) return close(); if (b && b.dataset.g === 'back') return menu(); if (b && b.dataset.g === 'go') { close(); try { onGo(); } catch (er) { } } });
    document.body.appendChild(ov);
  }
  const seen = k => { try { return localStorage.getItem('rpgGuide_' + k) === '1'; } catch (e) { return true; } };
  window.RPGGuide = { open, seen, menu };
  // кнопка «📖 Как играть» — справа внизу на большом экране (с любой локации)
  setInterval(() => { const mic = document.querySelector('#bsMicro'); if (!mic || mic.querySelector('.rg-btn')) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'rg-btn'; b.title = 'Как играть — инструкции'; b.innerHTML = '<span class="ic">📖</span>'; b.addEventListener('click', e => { e.stopPropagation(); menu(); }); mic.insertBefore(b, mic.firstChild); }, 1000);
  // перед первой рыбалкой и первым походом — сначала инструкция, потом действие (PanelActions.fire → снова сюда, но уже «видел»)
  window.__guideGate = (c, a, l) => { const me = window.__panel && __panel.state && __panel.state.me, fs = me && me.fs, go = () => { if (window.PanelActions) PanelActions.fire(c, a, l); };
    if (c === 'рыбалка' && !seen('fish') && !(fs && fs.ph) && !(fs && +fs.n > 0)) { open('fish', go); return true; } /* сама — только тем, кто ещё не ловил */
    if (c === 'купить' && /^подземелье( соло)?$/.test(String(a || '')) && !seen('dng')) { open('dng', go); return true; } /* 6.12: перед первым входом в подземелье */
    if (/^(поход|пати|гильдпоход)$/.test(c) && !seen('hike') && !(me && +me.xn > 3)) { open('hike', go); return true; } /* сама — только новичкам (до 3 походов) */
    return false; };
})();
