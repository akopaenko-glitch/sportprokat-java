"use strict";

var API = 'api/index.php';
var H = 3600000;
var UIKEY = 'sportprokat_ui_v6';

function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function esc(s) {
  var m = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return m[c]; });
}
var nf = new Intl.NumberFormat('ru-RU');
function money(n) { return nf.format(Math.round(Number(n) || 0)) + ' ₽'; }
function num(n) { return nf.format(Math.round(Number(n) || 0)); }
var dtf = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
var dfm = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' });
function dt(s) { return s ? dtf.format(new Date(s)) : '—'; }
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function now() { return new Date(); }
function hours(a, b) { return Math.max(1, Math.ceil((new Date(b) - new Date(a)) / H)); }
function localInput(d) {
  var x = new Date(d);
  x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0, 16);
}
function plural(n, a, b, c) {
  var m = n % 100, k = n % 10;
  if (m > 4 && m < 20) return c;
  if (k === 1) return a;
  if (k > 1 && k < 5) return b;
  return c;
}
function join(list) { return list.join(''); }

/* ---------- векторные изображения (запасной вариант) ---------- */
function art(kind, cls) {
  var S = 'stroke="#1C1C1E" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
  var T = 'stroke="#A1A1AA" fill="none" stroke-width="2" stroke-linecap="round"';
  var R = '#D6202B';
  var g = {};
  g.bike = '<circle cx="108" cy="182" r="54" ' + S + '/><circle cx="108" cy="182" r="42" ' + T + '/>'
    + '<circle cx="292" cy="182" r="54" ' + S + '/><circle cx="292" cy="182" r="42" ' + T + '/>'
    + '<path d="M108 182l62-72h72l50 72M170 110l30 72M200 182l-14-88M186 94h58" ' + S + '/>'
    + '<path d="M242 110l14-24M226 84h44" ' + S + '/><path d="M172 92h30" ' + S + ' stroke-width="7"/>'
    + '<circle cx="200" cy="182" r="11" ' + S + '/><path d="M200 182l18 14" ' + S + '/>'
    + '<path d="M108 182h92" ' + T + '/><circle cx="108" cy="182" r="5" fill="' + R + '"/>';
  g.scooter = '<circle cx="118" cy="196" r="26" ' + S + '/><circle cx="292" cy="196" r="26" ' + S + '/>'
    + '<path d="M118 196h14l16-22h128l16 22" ' + S + '/><path d="M148 174h128" ' + S + ' stroke-width="8"/>'
    + '<path d="M292 196l14-124" ' + S + '/><path d="M272 68h64" ' + S + ' stroke-width="7"/>'
    + '<path d="M300 96c-22 8-34 30-38 54" ' + T + '/><path d="M140 196l-14 22" ' + S + '/>'
    + '<circle cx="292" cy="196" r="5" fill="' + R + '"/>';
  g.ski = '<path d="M118 226c-6-70-8-130-4-176 2-16 16-18 20-4 8 44 12 106 12 180z" ' + S + '/>'
    + '<path d="M182 226c-6-70-8-130-4-176 2-16 16-18 20-4 8 44 12 106 12 180z" ' + S + '/>'
    + '<rect x="112" y="126" width="34" height="26" rx="5" ' + S + '/><rect x="176" y="126" width="34" height="26" rx="5" ' + S + '/>'
    + '<path d="M262 60l30 168M300 60l30 168" ' + T + ' stroke-width="3"/>'
    + '<circle cx="292" cy="216" r="11" ' + T + '/><circle cx="330" cy="216" r="11" ' + T + '/>'
    + '<path d="M256 58h14M294 58h14" ' + S + ' stroke-width="6"/><circle cx="129" cy="139" r="4" fill="' + R + '"/>';
  g.snow = '<path d="M148 34c26-14 52 2 56 30l30 148c6 32-14 52-40 46-22-5-34-22-38-46L128 74c-4-22 4-32 20-40z" ' + S + '/>'
    + '<path d="M150 92l52-12M164 158l52-12" ' + T + '/>'
    + '<rect x="146" y="96" width="62" height="26" rx="7" ' + S + ' transform="rotate(-11 177 109)"/>'
    + '<rect x="160" y="162" width="62" height="26" rx="7" ' + S + ' transform="rotate(-11 191 175)"/>'
    + '<circle cx="177" cy="109" r="4" fill="' + R + '"/>';
  g.helmet = '<path d="M74 176c0-62 52-108 122-108s124 44 124 104c0 12-6 20-18 20H92c-12 0-18-6-18-16z" ' + S + '/>'
    + '<path d="M74 176h246" ' + S + ' stroke-width="7"/>'
    + '<path d="M132 96l16 44M186 78l6 62M242 88l-10 52" ' + T + ' stroke-width="8"/>'
    + '<path d="M104 192l24 34h136l22-34" ' + T + '/><path d="M296 150c14 4 22 12 24 26" ' + S + '/>'
    + '<circle cx="196" cy="176" r="5" fill="' + R + '"/>';
  g.lock = '<path d="M136 132V96a64 64 0 01128 0v36" ' + S + ' stroke-width="14"/>'
    + '<rect x="112" y="130" width="176" height="102" rx="18" ' + S + '/>'
    + '<circle cx="200" cy="172" r="15" ' + S + '/><path d="M200 187v22" ' + S + ' stroke-width="7"/>'
    + '<path d="M132 152h20M248 152h20" ' + T + '/><circle cx="200" cy="172" r="5" fill="' + R + '"/>';
  var body = g[kind] || g.bike;
  return '<svg class="' + (cls || 'art') + '" viewBox="0 0 400 260" xmlns="http://www.w3.org/2000/svg">' + body + '</svg>';
}
function kindOf(e) {
  var s = ((e && e.serial) || '').toUpperCase();
  var m = ((e && e.model) || '').toLowerCase();
  if (s.indexOf('BIKE') === 0) return 'bike';
  if (s.indexOf('SCOOTER') === 0) return 'scooter';
  if (s.indexOf('SKI') === 0) return 'ski';
  if (s.indexOf('SNB') === 0) return 'snow';
  if (s.indexOf('ACC') === 0) return /шлем|helmet/.test(m) ? 'helmet' : 'lock';
  var arr = ['bike', 'scooter', 'ski', 'snow', 'helmet', 'lock'];
  return arr[((e && e.id) || 1) % 6];
}
function catKind(id) {
  var m = { 1: 'bike', 2: 'scooter', 3: 'ski', 4: 'helmet' };
  return m[id] || 'bike';
}

/* ---------- фото-слой ---------- */
window.__phOk = function (img) {
  var p = img.closest('.ph');
  if (p) p.classList.add('has');
};
window.__phFail = function (img) {
  var list = (img.dataset.ladder || '').split('|').filter(Boolean);
  var i = Number(img.dataset.i || 0) + 1;
  if (i < list.length) { img.dataset.i = i; img.src = list[i]; }
  else {
    var p = img.closest('.ph');
    if (p) p.classList.remove('has');
    img.remove();
  }
};
function phInner(sources, kind, extra) {
  var list = (sources || []).filter(Boolean);
  var img = '';
  if (list.length) {
    img = '<img alt="" loading="lazy" decoding="async" data-i="0" data-ladder="' + esc(list.join('|'))
      + '" src="' + esc(list[0]) + '" onload="__phOk(this)" onerror="__phFail(this)">';
  }
  return art(kind) + img + (extra || '');
}
function eqSources(e) {
  var out = [];
  if (e && e.photo) out.push(e.photo);
  var c = e ? cat(e.categoryId) : null;
  if (c && c.photo) out.push(c.photo);
  if (e && e.serial) out.push('img/' + String(e.serial).toLowerCase() + '.jpg');
  out.push('img/' + kindOf(e) + '.jpg');
  return out;
}
function eqPh(e, extra, cls) {
  return '<div class="ph ' + (cls || '') + '">' + phInner(eqSources(e), kindOf(e), extra) + '</div>';
}

/* ---------- состояние ---------- */
var S = {
  db: null, ws: 'client', conn: 'load', liq: null,
  ui: {
    q: '', cat: '', price: '', status: '', season: '', sort: 'pop', den: '2',
    free: false, city: '', opFilter: '', order: [], calc: { cat: 1, step: 6 }, liqDays: 30
  },
  sel: new Set(), cb: [], drag: null, rev: 0
};
function loadUI() {
  try {
    var p = JSON.parse(localStorage.getItem(UIKEY));
    if (p) { Object.assign(S.ui, p.ui || {}); S.cb = p.cb || []; }
  } catch (e) { }
}
function saveUI() {
  try {
    localStorage.setItem(UIKEY, JSON.stringify({
      ui: { den: S.ui.den, order: S.ui.order, sort: S.ui.sort }, cb: S.cb
    }));
  } catch (e) { }
}

var ROLE_RU = { CLIENT: 'Клиент', OPERATOR: 'Оператор', ADMIN: 'Администратор' };
var ROLE_WS = {
  GUEST: ['client'], CLIENT: ['client', 'rentals'],
  OPERATOR: ['client', 'operator'], ADMIN: ['client', 'operator', 'admin']
};
var WS_LABEL = { client: 'Витрина', rentals: 'Мои аренды', operator: 'Оператор', admin: 'Администратор' };
function me() { return (S.db && S.db.me) || null; }
function role() { var u = me(); return u ? u.role : 'GUEST'; }
function allowedWS() { return ROLE_WS[role()] || ['client']; }
function cat(id) { return S.db.categories.find(function (c) { return c.id == id; }); }
function tar(id) { return S.db.tariffs.find(function (t) { return t.id == id; }); }
function eqp(id) { return S.db.equipment.find(function (e) { return e.id == id; }); }
function ren(id) { return S.db.rentals.find(function (r) { return r.id == id; }); }
function cli(id) {
  return S.db.clients.find(function (c) { return c.id == id; })
    || { fullName: '—', phone: '—', passport: '—' };
}
function tOf(e) {
  return tar(e.tariffId) || { hour: 0, day: 0, d1: 0, d2: 0, d3: 0, week: 0, month: 0, deposit: 0 };
}
function names(r) {
  return r.items.map(function (i) { var e = eqp(i.equipmentId); return e ? e.model : '?'; }).join(', ');
}
function serials(r) {
  return r.items.map(function (i) { var e = eqp(i.equipmentId); return e ? e.serial : '?'; }).join(', ');
}
function stockOf(e) {
  var s = (S.db.stock || []).find(function (x) { return x.model === e.model && x.categoryId == e.categoryId; });
  return s || { total: 1, available: e.status === 'AVAILABLE' ? 1 : 0, rented: 0, maintenance: 0, writtenOff: 0 };
}
var EQ = {
  AVAILABLE: ['Доступен', 'b-ok'], RENTED: ['В аренде', 'b-info'],
  MAINTENANCE: ['На обслуживании', 'b-warn'], WRITTEN_OFF: ['Списан', 'b-mut']
};
var RS = {
  NEW: ['Ожидает оплаты', 'b-warn'], PAID: ['Оплачена', 'b-info'], ACTIVE: ['Активна', 'b-ok'],
  OVERDUE: ['Просрочена', 'b-bad'], RETURNED: ['Закрыта', 'b-mut'], CANCELLED: ['Отменена', 'b-mut']
};
var PT = {
  RENT: ['Аренда', '#1C1C1E'], DEPOSIT: ['Залог', '#B4740A'],
  DAMAGE: ['Повреждение', '#D6202B'], PENALTY: ['Просрочка', '#5B4B8A']
};
var PS = { COMPLETED: ['Проведён', 'b-ok'], PENDING: ['Ожидает', 'b-warn'], REFUNDED: ['Возвращён', 'b-mut'] };
var MS = { OPEN: ['Открыта', 'b-warn'], IN_PROGRESS: ['В работе', 'b-info'], DONE: ['Закрыта', 'b-mut'] };
function bdg(map, k) {
  var v = map[k] || [k, 'b-mut'];
  return '<span class="b ' + v[1] + '"><i></i>' + esc(v[0]) + '</span>';
}
function live(r) {
  return (r.status === 'ACTIVE' && new Date(r.plannedEnd) < now()) ? 'OVERDUE' : r.status;
}
function rating(e) { return (4.7 + ((e.id * 7) % 4) * 0.1).toFixed(1).replace('.', ','); }
function revCount(e) { return 2 + ((e.id * 5) % 9); }
function stars(n) {
  var out = [];
  for (var i = 0; i < n; i++) out.push('<svg><use href="#s-star"/></svg>');
  return out.join('');
}

var TIERS = [[720, 'month', 'Месяц'], [168, 'week', 'Неделя'], [72, 'd3', '3 суток'],
[48, 'd2', '2 суток'], [24, 'd1', 'Сутки'], [11, 'day', 'День']];
function priceFor(t, h) {
  var best = (Number(t.hour) || 0) * h;
  TIERS.forEach(function (p) {
    var v = Number(t[p[1]]) || 0;
    if (h >= p[0] && v > 0 && v < best) best = v;
  });
  return best;
}
function bestTier(t, h) {
  var best = (Number(t.hour) || 0) * h, name = 'Почасовой';
  TIERS.forEach(function (p) {
    var v = Number(t[p[1]]) || 0;
    if (h >= p[0] && v > 0 && v < best) { best = v; name = p[2]; }
  });
  return { price: best, name: name };
}
function calcRent(ids, a, b) {
  var h = hours(a, b), c = 0, d = 0;
  ids.forEach(function (i) {
    var e = eqp(i);
    if (!e) return;
    var t = tOf(e);
    c += priceFor(t, h);
    d += Number(t.deposit) || 0;
  });
  return { hours: h, cost: c, deposit: d };
}
var STEPS = [1, 2, 3, 4, 6, 8, 11, 12, 16, 24, 36, 48, 60, 72, 96, 120, 168, 240, 336, 504, 720];
function durLab(h) {
  if (h >= 720) return (h / 720) + ' мес';
  if (h >= 168) return (h / 168) + ' нед';
  if (h >= 24) return (+(h / 24).toFixed(1)) + ' сут';
  return h + ' ч';
}
function season() {
  var m = now().getMonth() + 1;
  return { summer: m >= 3 && m <= 9, winter: m === 12 || m <= 3 };
}
function inSeason(id) {
  var s = season();
  if (id == 3) return s.winter;
  if (id == 1 || id == 2) return s.summer;
  return true;
}

var POINTS = [
  { city: 'Санкт-Петербург', name: 'Озерки', addr: 'пр-т Энгельса, 109к2', metro: 'Озерки', phone: '8 (812) 414-31-01', time: '10:00–20:00' },
  { city: 'Санкт-Петербург', name: 'Меркурий', addr: 'ул. Савушкина, 141', metro: 'Беговая', phone: '8 (812) 414-31-02', time: '10:00–22:00' },
  { city: 'Санкт-Петербург', name: 'Звёздная', addr: 'ул. Звёздная, 1, ТРК «Континент»', metro: 'Звёздная', phone: '8 (812) 414-31-04', time: '10:00–22:00' },
  { city: 'Москва', name: 'Таганская', addr: 'Нижегородская ул., 5', metro: 'Таганская', phone: '8 (495) 179-22-23', time: '10:00–21:00' },
  { city: 'Ижевск', name: 'Пушкинская', addr: 'ул. Пушкинская, 116', metro: '—', phone: '8 (3412) 77-33-95', time: '10:00–19:00' }
];
var REVIEWS = [
  { k: 'bike', n: 'Алексей М.', d: '12 декабря', t: 'Брал велосипед на три часа по набережной. Выдали за десять минут, всё настроено, тормоза в порядке. Залог вернули сразу при сдаче.' },
  { k: 'ski', n: 'Марина К.', d: '8 декабря', t: 'Лыжи в отличном состоянии, палки подобрали по росту. Вернулась на час позже — доплату посчитали прозрачно, без сюрпризов.' },
  { k: 'scooter', n: 'Дмитрий В.', d: '5 декабря', t: 'Электросамокат держал заряд всю поездку. Понравилось, что цена за сутки выгоднее почасовой — система сама предложила пакет.' },
  { k: 'snow', n: 'Ольга С.', d: '2 декабря', t: 'Сноуборд с креплениями, всё отрегулировали под мой размер. Инвентарь чистый, кант наточен. Буду брать ещё.' },
  { k: 'helmet', n: 'Игорь П.', d: '28 ноября', t: 'Взял шлем в дополнение к велосипеду. Сто пятьдесят рублей в час, чистый, по размеру. Мелочь, а важно.' },
  { k: 'bike', n: 'Наталья Р.', d: '24 ноября', t: 'Оформили две единицы одной арендой — велосипед и замок. Удобно, что всё в одном договоре и залог считается автоматически.' }
];

/* ---------- API ---------- */
function api(route, body) {
  var opt = body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {};
  return fetch(API + '?r=' + route, opt).catch(function () {
    throw new Error('Сервер недоступен. Проверьте, что Apache запущен в AMPPS.');
  }).then(function (res) {
    return res.text().then(function (txt) {
      var d;
      try { d = JSON.parse(txt); }
      catch (e) { throw new Error('Ответ сервера не JSON. Проверьте api/index.php: ' + txt.slice(0, 140)); }
      if (!res.ok || d.error) throw new Error(d.error || ('HTTP ' + res.status));
      return d;
    });
  });
}
function apiForm(route, fd) {
  return fetch(API + '?r=' + route, { method: 'POST', body: fd }).catch(function () {
    throw new Error('Сервер недоступен');
  }).then(function (res) {
    return res.text().then(function (txt) {
      var d;
      try { d = JSON.parse(txt); }
      catch (e) { throw new Error('Ответ не JSON: ' + txt.slice(0, 140)); }
      if (!res.ok || d.error) throw new Error(d.error || ('HTTP ' + res.status));
      return d;
    });
  });
}
function setConn(state, text) {
  S.conn = state;
  var cls = state === 'ok' ? '' : (state === 'load' ? 'load' : 'bad');
  $('#conn').innerHTML = '<span class="dot ' + cls + '"></span><span>' + esc(text) + '</span>';
}
function boot(showErr) {
  setConn('load', 'загрузка…');
  return api('bootstrap').then(function (d) {
    S.db = d;
    setConn('ok', 'MySQL · подключено');
    $('#sync').textContent = 'Синхронизация с БД: ' + dtf.format(new Date());
    $('#bootRoot').innerHTML = '';
    render();
    return true;
  }).catch(function (e) {
    setConn('bad', 'нет связи с БД');
    if (showErr !== false) bootError(e.message);
    return false;
  });
}
function mutate(route, body, o) {
  o = o || {};
  var back = S.db;
  if (o.optimistic) { S.db = clone(S.db); o.optimistic(S.db); render(); }
  return api(route, body).then(function (r) {
    return boot(false).then(function () {
      if (o.success) toast(typeof o.success === 'function' ? o.success(r) : o.success, 'ok', o.undo);
      return r;
    });
  }).catch(function (e) {
    S.db = back; render(); toast(e.message, 'bad'); return null;
  });
}

/* ---------- обратная связь ---------- */
function toast(msg, kind, undo) {
  kind = kind || 'info';
  var el = document.createElement('div');
  el.className = 'toast ' + kind;
  var ic = kind === 'ok' ? 's-check' : (kind === 'bad' ? 's-alert' : 's-box');
  el.innerHTML = '<span class="i"><svg><use href="#' + ic + '"/></svg></span><span class="m">' + esc(msg) + '</span>';
  function close() { el.classList.add('out'); setTimeout(function () { el.remove(); }, 200); }
  if (undo) {
    var b = document.createElement('button');
    b.className = 'u'; b.textContent = 'Отменить';
    b.onclick = function () { undo(); close(); };
    el.appendChild(b);
  }
  $('#toasts').appendChild(el);
  var t = setTimeout(close, undo ? 7000 : 4200);
  el.addEventListener('click', function (e) {
    if (e.target === el || e.target.classList.contains('m')) { clearTimeout(t); close(); }
  });
}
var onOk = null;
function modal(title, body, okText, fn, cls) {
  onOk = fn;
  var okBtn = okText ? '<button class="btn ' + (cls || 'btn-ink') + '" id="mOk">' + esc(okText) + '</button>' : '';
  $('#modalRoot').innerHTML = '<div class="scrim" data-scrim><div class="modal" role="dialog" aria-modal="true">'
    + '<div class="modal-h"><h3>' + esc(title) + '</h3>'
    + '<button class="x" data-act="closeModal"><svg><use href="#s-x"/></svg></button></div>'
    + '<div class="modal-b light">' + body + '</div>'
    + '<div class="modal-f"><button class="btn btn-out" data-act="closeModal">Отмена</button>' + okBtn + '</div>'
    + '</div></div>';
  document.body.classList.add('lock');
  if (okText) $('#mOk').onclick = function () { if (onOk) onOk(); };
  var f = $('.modal-b input:not([readonly]),.modal-b select,.modal-b textarea');
  if (f) setTimeout(function () { f.focus(); }, 70);
}
function closeModal() {
  $('#modalRoot').innerHTML = '';
  onOk = null;
  if (!$('#drawerRoot').innerHTML) document.body.classList.remove('lock');
}
function confirmBox(title, text, ok) {
  return new Promise(function (res) {
    modal(title, '<p style="font-size:15px;line-height:1.65;color:var(--muted)">' + esc(text) + '</p>',
      ok || 'Подтвердить', function () { closeModal(); res(true); }, 'btn-red');
    $$('.modal [data-act="closeModal"]').forEach(function (b) {
      b.addEventListener('click', function () { res(false); }, { once: true });
    });
    $('[data-scrim]').addEventListener('click', function (e) {
      if (e.target.hasAttribute('data-scrim')) res(false);
    });
  });
}
function drawer(title, sub, body, foot) {
  var f = foot ? '<div class="drawer-f">' + foot + '</div>' : '';
  $('#drawerRoot').innerHTML = '<div class="dscrim" data-act="closeDrawer"></div>'
    + '<aside class="drawer" role="dialog" aria-modal="true">'
    + '<div class="drawer-h"><div style="flex:1"><h3>' + esc(title) + '</h3>'
    + '<div class="tiny mut" style="margin-top:5px">' + sub + '</div></div>'
    + '<button class="x" data-act="closeDrawer"><svg><use href="#s-x"/></svg></button></div>'
    + '<div class="drawer-b">' + body + '</div>' + f + '</aside>';
  document.body.classList.add('lock');
}
function closeDrawer() {
  $('#drawerRoot').innerHTML = '';
  if (!$('#modalRoot').innerHTML) document.body.classList.remove('lock');
}

/* ---------- авторизация ---------- */
function renderAuth() {
  var u = me(), ws = allowedWS();
  var nav = join(ws.map(function (w) {
    var on = S.ws === w ? ' on' : '';
    return '<button data-act="ws" data-ws="' + w + '" class="' + on.trim() + '">' + WS_LABEL[w] + '</button>';
  }));
  $('#hnav').innerHTML = nav;
  var tail = u
    ? '<button data-act="logout">Выйти · ' + esc(u.login) + '</button>'
    : '<button data-act="login">Войти</button><button data-act="register">Регистрация</button>';
  $('#mmenu').innerHTML = nav + tail;
  $('#authBox').innerHTML = u
    ? '<span class="uchip"><b>' + esc(u.fullName || u.login) + '</b><span class="rb">' + ROLE_RU[u.role] + '</span></span>'
    + '<button class="ic" data-act="logout" title="Выйти"><svg><use href="#s-out"/></svg></button>'
    : '<button class="btn btn-white btn-s" data-act="login">Войти</button>'
    + '<button class="btn btn-red btn-s" data-act="register">Регистрация</button>';
}
function openLogin() {
  modal('Вход в систему',
    '<div class="cform light" style="margin-top:0">'
    + '<div class="fld full"><label>Логин</label><input id="lLogin" autocomplete="username"></div>'
    + '<div class="fld full"><label>Пароль</label><input id="lPass" type="password" autocomplete="current-password"></div></div>'
    + '<div class="note">Демо-доступы: <b>admin / admin123</b> — администратор, <b>operator1 / operator123</b> — оператор.</div>',
    'Войти', function () {
      mutate('auth.login', { login: $('#lLogin').value.trim(), password: $('#lPass').value },
        { success: function (x) { return 'Вы вошли как ' + ROLE_RU[x.role]; } }).then(function (r) {
          if (!r) return;
          closeModal();
          setWS(r.role === 'CLIENT' ? 'rentals' : (r.role === 'OPERATOR' ? 'operator' : 'admin'));
        });
    }, 'btn-red');
}
function openRegister() {
  modal('Регистрация клиента',
    '<div class="cform light" style="margin-top:0">'
    + '<div class="fld full"><label>ФИО</label><input id="rName" placeholder="Иванов Иван Иванович"></div>'
    + '<div class="fld"><label>Логин</label><input id="rLogin" placeholder="ivanov"></div>'
    + '<div class="fld"><label>Телефон</label><input id="rPhone" placeholder="+7 912 345-67-89"></div>'
    + '<div class="fld"><label>Пароль</label><input id="rPass" type="password"></div>'
    + '<div class="fld"><label>Повтор пароля</label><input id="rPass2" type="password"></div>'
    + '<div class="fld"><label>E-mail</label><input id="rEmail" placeholder="mail@example.ru"></div>'
    + '<div class="fld"><label>Паспорт</label><input id="rPassport" placeholder="4010 123456"></div></div>'
    + '<div class="note">Пароль хранится только в виде bcrypt-хэша. После регистрации вы сразу войдёте в личный кабинет.</div>',
    'Создать аккаунт', function () {
      var p = $('#rPass').value, p2 = $('#rPass2').value;
      if (p !== p2) { toast('Пароли не совпадают', 'bad'); return; }
      mutate('auth.register', {
        fullName: $('#rName').value.trim(), login: $('#rLogin').value.trim(), password: p,
        phone: $('#rPhone').value.trim(), email: $('#rEmail').value.trim(), passport: $('#rPassport').value.trim()
      }, { success: 'Аккаунт создан · вы вошли как клиент' }).then(function (r) {
        if (r) { closeModal(); setWS('rentals'); }
      });
    }, 'btn-red');
}

/* ---------- витрина ---------- */
function stats() {
  var eq = S.db.equipment, rs = S.db.rentals;
  function cnt(s) { return eq.filter(function (e) { return e.status === s; }).length; }
  var pay = S.db.payments;
  return {
    total: eq.length, free: cnt('AVAILABLE'), rented: cnt('RENTED'), fix: cnt('MAINTENANCE'),
    active: rs.filter(function (r) { return ['ACTIVE', 'OVERDUE'].indexOf(live(r)) >= 0; }).length,
    over: rs.filter(function (r) { return live(r) === 'OVERDUE'; }).length,
    rev: pay.filter(function (p) { return p.status === 'COMPLETED' && p.type !== 'DEPOSIT'; })
      .reduce(function (s, p) { return s + Number(p.amount); }, 0),
    dep: pay.filter(function (p) { return p.status === 'COMPLETED' && p.type === 'DEPOSIT'; })
      .reduce(function (s, p) { return s + Number(p.amount); }, 0)
  };
}
function renderHero() {
  var st = stats(), s = season();
  var min = Math.min.apply(null, S.db.tariffs.map(function (t) { return Number(t.hour) || 999; }));
  var seasonTxt = s.winter ? 'зимний сезон открыт' : (s.summer ? 'летний сезон открыт' : 'межсезонье');
  $('#heroStats').innerHTML = '<b>' + st.total + '</b> ' + plural(st.total, 'единица', 'единицы', 'единиц')
    + ' <span class="sep">·</span> <b>' + S.db.categories.length + '</b> '
    + plural(S.db.categories.length, 'категория', 'категории', 'категорий')
    + ' <span class="sep">·</span> от <b>' + money(min) + '</b> в час'
    + ' <span class="sep">·</span> <span class="stars" style="display:inline-flex;vertical-align:-3px">' + stars(1) + '</span> <b>5,0</b> (отзывов: 92)'
    + ' <span class="sep">·</span> ' + seasonTxt;

  function white(t) {
    return art(t).replace(/<\/?svg[^>]*>/g, '')
      .replace(/#1C1C1E/g, '#FFFFFF').replace(/#A1A1AA/g, '#8b8b93').replace(/#D6202B/g, '#FFFFFF');
  }
  $('#heroArt').innerHTML = '<svg viewBox="0 0 1440 620" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">'
    + '<g stroke="#FFFFFF" fill="none" stroke-width="2.2" opacity=".55">'
    + '<g transform="translate(880,120) scale(1.35)">' + white('bike') + '</g>'
    + '<g transform="translate(1120,330) scale(.85)">' + white('ski') + '</g>'
    + '<g transform="translate(660,360) scale(.7)">' + white('scooter') + '</g>'
    + '</g></svg>';

  var heroSrc = [];
  var first = S.db.equipment.find(function (e) { return e.photo; });
  if (first) heroSrc.push(first.photo);
  heroSrc.push('img/hero.jpg');
  $('#heroBg').innerHTML = '<img alt="" data-i="0" data-ladder="' + esc(heroSrc.join('|'))
    + '" src="' + esc(heroSrc[0]) + '" onload="__phOk(this)" onerror="__phFail(this)">';
  $('#contactArt').innerHTML = phInner(['img/contact.jpg', 'img/bike.jpg'], 'bike');

  function availOf(cid) {
    return S.db.equipment.filter(function (e) { return e.categoryId == cid && e.status === 'AVAILABLE'; }).length;
  }
  var strip = ['<button class="schip all' + (S.ui.cat ? '' : ' on') + '" data-act="fcat" data-id="">'
    + '<b>Весь инвентарь</b><span class="n">' + st.free + '/' + st.total + '</span></button>'];
  S.db.categories.forEach(function (c) {
    var n = S.db.equipment.filter(function (e) { return e.categoryId == c.id; }).length;
    var src = [c.photo, 'img/' + catKind(c.id) + '.jpg'].filter(Boolean);
    strip.push('<button class="schip' + (S.ui.cat == c.id ? ' on' : '') + '" data-act="fcat" data-id="' + c.id + '">'
      + '<span class="th ph">' + phInner(src, catKind(c.id)) + '</span>'
      + '<b>' + esc(c.name) + '</b><span class="n">' + availOf(c.id) + '/' + n + '</span></button>');
  });
  $('#strip').innerHTML = join(strip);

  var chips = [];
  S.db.categories.forEach(function (c) {
    var n = S.db.equipment.filter(function (e) { return e.categoryId == c.id; }).length;
    chips.push('<button class="gchip' + (S.ui.cat == c.id ? ' on' : '') + '" data-act="fcat" data-id="' + c.id + '">'
      + esc(c.name) + '<span class="n">' + availOf(c.id) + '/' + n + '</span></button>');
  });
  Object.keys(EQ).forEach(function (k) {
    var n = S.db.equipment.filter(function (e) { return e.status === k; }).length;
    chips.push('<button class="gchip' + (S.ui.status === k ? ' on' : '') + '" data-act="fstatus" data-k="' + k + '">'
      + EQ[k][0] + '<span class="n">' + n + '</span></button>');
  });
  $('#typeChips').innerHTML = join(chips);
}

var PRICES = [['', 'Любая'], ['0-200', 'до 200 ₽/ч'], ['200-300', '200–300 ₽/ч'], ['300-400', '300–400 ₽/ч'], ['400-', 'от 400 ₽/ч']];
var SORTS = [['pop', 'Популярные'], ['priceAsc', 'Сначала дешевле'], ['priceDesc', 'Сначала дороже'],
['model', 'По названию'], ['status', 'По статусу'], ['manual', 'Ручной порядок']];
function findIn(list, v) { return list.find(function (x) { return x[0] === v; }); }
function renderDD() {
  function set(k, label, items, cur) {
    var dd = $('.dd[data-dd="' + k + '"]');
    if (!dd) return;
    dd.querySelector('.pill span').textContent = label;
    dd.querySelector('.pill').classList.toggle('active', !!cur);
    dd.querySelector('.dd-panel').innerHTML = join(items.map(function (it) {
      var on = String(cur) === String(it[0]) ? ' class="on"' : '';
      var n = it[2] !== undefined ? '<span class="n">' + it[2] + '</span>' : '';
      return '<button data-act="ddset" data-k="' + k + '" data-v="' + esc(it[0]) + '"' + on + '>' + esc(it[1]) + n + '</button>';
    }));
  }
  var catItems = [['', 'Все категории', S.db.equipment.length]];
  S.db.categories.forEach(function (c) {
    catItems.push([String(c.id), c.name, S.db.equipment.filter(function (e) { return e.categoryId == c.id; }).length]);
  });
  var catLabel = S.ui.cat ? cat(S.ui.cat).name : 'Категория';
  set('cat', catLabel, catItems, S.ui.cat);
  var pr = findIn(PRICES, S.ui.price);
  set('price', S.ui.price && pr ? pr[1] : 'Цена', PRICES, S.ui.price);
  var stItems = [['', 'Все статусы']];
  Object.keys(EQ).forEach(function (k) {
    stItems.push([k, EQ[k][0], S.db.equipment.filter(function (e) { return e.status === k; }).length]);
  });
  set('status', S.ui.status ? EQ[S.ui.status][0] : 'Статус', stItems, S.ui.status);
  var seaLabel = S.ui.season === 'in' ? 'В сезоне' : (S.ui.season === 'off' ? 'Межсезонье' : 'Сезон');
  set('season', seaLabel, [['', 'Любой сезон'], ['in', 'В сезоне'], ['off', 'Межсезонье']], S.ui.season);
  var so = findIn(SORTS, S.ui.sort);
  set('sort', so ? so[1] : 'Популярные', SORTS, S.ui.sort);
}
function ordered() {
  var l = S.db.equipment.slice();
  if (S.ui.order.length) {
    var p = new Map(S.ui.order.map(function (id, i) { return [Number(id), i]; }));
    l.sort(function (a, b) {
      var x = p.has(a.id) ? p.get(a.id) : 900000;
      var y = p.has(b.id) ? p.get(b.id) : 900000;
      return x - y;
    });
  }
  return l;
}
function filtered() {
  var q = S.ui.q.toLowerCase().trim();
  var l = ordered().filter(function (e) {
    var h = Number(tOf(e).hour) || 0;
    if (S.ui.cat && e.categoryId != S.ui.cat) return false;
    if (S.ui.status && e.status !== S.ui.status) return false;
    if (S.ui.free && e.status !== 'AVAILABLE') return false;
    if (S.ui.season === 'in' && !inSeason(e.categoryId)) return false;
    if (S.ui.season === 'off' && inSeason(e.categoryId)) return false;
    if (S.ui.price) {
      var ab = S.ui.price.split('-');
      if (ab[0] && h < Number(ab[0])) return false;
      if (ab[1] && h > Number(ab[1])) return false;
    }
    if (q) {
      var inModel = (e.model || '').toLowerCase().indexOf(q) >= 0;
      var inSerial = (e.serial || '').toLowerCase().indexOf(q) >= 0;
      if (!inModel && !inSerial) return false;
    }
    return true;
  });
  var s = S.ui.sort;
  if (s === 'pop') l.sort(function (a, b) { return Number(rating(b)) - Number(rating(a)) || revCount(b) - revCount(a); });
  else if (s === 'priceAsc') l.sort(function (a, b) { return tOf(a).hour - tOf(b).hour; });
  else if (s === 'priceDesc') l.sort(function (a, b) { return tOf(b).hour - tOf(a).hour; });
  else if (s === 'model') l.sort(function (a, b) { return (a.model || '').localeCompare(b.model || '', 'ru'); });
  else if (s === 'status') {
    var o = { AVAILABLE: 0, RENTED: 1, MAINTENANCE: 2, WRITTEN_OFF: 3 };
    l.sort(function (a, b) { return o[a.status] - o[b.status]; });
  }
  return l;
}
function renderCatalog() {
  renderDD();
  if ($('#q').value !== S.ui.q) $('#q').value = S.ui.q;
  $('#free').checked = S.ui.free;
  $$('.dens button').forEach(function (b) { b.classList.toggle('on', b.dataset.den === S.ui.den); });
  var l = filtered(), st = stats();
  $('#cnt').innerHTML = '<b>' + l.length + '</b> ' + plural(l.length, 'единица', 'единицы', 'единиц');
  $('#stockHint').textContent = 'Свободно ' + st.free + ' из ' + st.total + ' единиц парка';

  var sel = Array.from(S.sel).filter(function (id) { var e = eqp(id); return e && e.status === 'AVAILABLE'; });
  S.sel = new Set(sel);
  $('#selbar').innerHTML = sel.length
    ? '<div class="selbar"><b>Выбрано ' + sel.length + ' ' + plural(sel.length, 'единица', 'единицы', 'единиц') + '</b>'
    + '<span class="tiny">' + sel.map(function (i) { return esc(eqp(i).serial); }).join(' · ') + '</span>'
    + '<button class="btn btn-white btn-s" data-act="bookSel" style="margin-left:auto">Оформить одной арендой</button>'
    + '<button class="btn btn-ghost-d btn-s" data-act="clearSel">Снять</button></div>'
    : '';

  var g = $('#eqGrid');
  g.className = 'grid-eq d' + S.ui.den;
  if (!l.length) {
    g.className = '';
    g.innerHTML = '<div class="empty">' + art('bike') + '<b>Ничего не найдено</b>'
      + '<p>Под текущие фильтры не подходит ни одна единица. Измените запрос или сбросьте фильтры.</p>'
      + '<button class="btn btn-out btn-s" style="margin-top:18px" data-act="resetFilters">Сбросить фильтры</button></div>';
    return;
  }
  g.innerHTML = join(l.map(function (e) {
    var c = cat(e.categoryId), t = tOf(e), free = e.status === 'AVAILABLE';
    var off = !inSeason(e.categoryId), sk = stockOf(e);
    var pct = sk.total ? Math.round(sk.available / sk.total * 100) : 0;
    var tags = '<div class="tags">';
    if (!free) tags += '<span class="tag tag-ink">' + esc(EQ[e.status][0]) + '</span>';
    if (off) tags += '<span class="tag tag-white">межсезонье</span>';
    if (free && Number(t.deposit) === 0) tags += '<span class="tag tag-red">без залога</span>';
    tags += '</div>';
    var check = '';
    if (free) {
      var on = S.sel.has(e.id) ? ' on' : '';
      check = '<button class="eq-check' + on + '" data-act="sel" data-id="' + e.id
        + '" title="Выбрать для групповой аренды"><svg><use href="#s-check"/></svg></button>';
    }
    var note = e.note ? '<div class="eq-note">' + esc(e.note) + '</div>' : '';
    var depTxt = Number(t.deposit) ? num(t.deposit) + ' ₽' : 'нет';
    var btnCls = free ? 'btn-ink' : 'btn-out';
    var btnAct = free ? 'book' : 'eqInfo';
    var btnTxt = free ? 'Забронировать' : 'Подробнее';
    return '<article class="card">'
      + eqPh(e, tags + check, 'eq-pic zoom')
      + '<div class="eq-body">'
      + '<div class="eq-top"><span class="eq-cat">' + esc(c ? c.name : '') + '</span>'
      + '<span class="rate"><svg><use href="#s-star"/></svg><b>' + rating(e) + '</b>'
      + '<span>отзывов: ' + revCount(e) + '</span></span></div>'
      + '<div class="eq-name' + (free ? '' : ' dim') + '">' + esc(e.model || 'Без названия') + '</div>'
      + '<div class="eq-serial">' + esc(e.serial) + '</div>' + note
      + '<div class="stockline' + (sk.available > 0 ? '' : ' zero') + '">В наличии: <b>' + sk.available + '</b> из ' + sk.total
      + '<span class="bar"><i style="width:' + pct + '%"></i></span></div>'
      + '<div class="specs">'
      + '<div class="spec"><div class="l">Сутки</div><div class="v">' + num(t.d1) + ' ₽</div></div>'
      + '<div class="spec"><div class="l">Неделя</div><div class="v">' + num(t.week) + ' ₽</div></div>'
      + '<div class="spec"><div class="l">Залог</div><div class="v">' + depTxt + '</div></div></div>'
      + '<div class="eq-foot"><div class="eq-price">' + num(t.hour) + ' ₽ <small>/ час</small></div>'
      + '<button class="btn ' + btnCls + '" data-act="' + btnAct + '" data-id="' + e.id + '">' + btnTxt + '</button>'
      + '</div></div></article>';
  }));
}
function renderTariffs() {
  var rows = [['1 час', 'hour', 1], ['День', 'day', 11], ['Сутки', 'd1', 24], ['2 суток', 'd2', 48],
  ['3 суток', 'd3', 72], ['Неделя', 'week', 168], ['Месяц', 'month', 720]];
  var cs = S.db.categories;
  var head = '<thead><tr><th>Категория<small>тип инвентаря</small></th>';
  rows.forEach(function (r) { head += '<th class="num">' + r[0] + '<small>в рублях</small></th>'; });
  head += '<th class="num">Залог<small>возвратный</small></th></tr></thead><tbody>';
  var body = '';
  cs.forEach(function (c) {
    var t = S.db.tariffs.find(function (x) { return x.categoryId == c.id; }) || {};
    body += '<tr><td>' + esc(c.name) + '</td>';
    rows.forEach(function (r) {
      var v = Number(t[r[1]]) || 0;
      var win = v > 0 && v === priceFor(t, r[2]) && v < (Number(t.hour) || 0) * r[2];
      body += '<td class="num' + (win ? ' best' : '') + '"><span class="from">от</span>' + (v ? num(v) : '—') + '</td>';
    });
    body += '<td class="num">' + (Number(t.deposit) ? num(t.deposit) : '—') + '</td></tr>';
  });
  body += '<tr class="dep"><td>Условия</td><td colspan="' + rows.length
    + '" style="font-weight:400;color:var(--muted)">Залог возвращается при исправной сдаче. '
    + 'Дополнительный инвентарь выдаётся только вместе с основной единицей.</td><td class="num">—</td></tr></tbody>';
  $('#tarTbl').innerHTML = head + body;
}
function renderCalc() {
  var cs = S.db.categories;
  if (!cs.find(function (c) { return c.id == S.ui.calc.cat; })) S.ui.calc.cat = cs[0] ? cs[0].id : 1;
  $('#calcCats').innerHTML = join(cs.map(function (c) {
    var on = S.ui.calc.cat == c.id ? ' on' : '';
    return '<button class="gchip' + on + '" style="padding:9px 16px;font-size:13.5px" data-act="calcCat" data-id="'
      + c.id + '">' + esc(c.name) + '</button>';
  }));
  var i = S.ui.calc.step, h = STEPS[i], r = $('#calcRange');
  r.max = STEPS.length - 1; r.value = i;
  r.style.setProperty('--pct', (i / (STEPS.length - 1) * 100) + '%');
  $('#calcDur').textContent = durLab(h) + (h >= 24 ? ' · ' + h + ' ч' : '');
  var pre = [[1, '1 ч'], [3, '3 ч'], [11, 'День'], [24, 'Сутки'], [72, '3 сут'], [168, 'Неделя'], [720, 'Месяц']];
  $('#calcPre').innerHTML = join(pre.map(function (p) {
    var k = STEPS.indexOf(p[0]);
    return '<button class="pre' + (k === i ? ' on' : '') + '" data-act="calcStep" data-i="' + k + '">' + p[1] + '</button>';
  }));
  var t = S.db.tariffs.find(function (x) { return x.categoryId == S.ui.calc.cat; }) || {};
  var w = bestTier(t, h), hr = (Number(t.hour) || 0) * h, sv = Math.max(0, hr - w.price), dp = Number(t.deposit) || 0;
  $('#calcOut').innerHTML = '<div class="cl"><span>Почасовой расчёт</span><b>' + money(hr) + '</b></div>'
    + '<div class="cl"><span>Применённый тариф</span><b>' + esc(w.name) + '</b></div>'
    + '<div class="cl"><span>Стоимость аренды</span><b>' + money(w.price) + '</b></div>'
    + '<div class="cl"><span>Залог (возвращается)</span><b>' + (dp ? money(dp) : 'без залога') + '</b></div>'
    + '<div class="ct"><span>Итого</span><span>' + money(w.price + dp) + '</span></div>';
  var hues = ['#2A5F8F', '#1F8A4C', '#5B4B8A', '#B4740A', '#8A6A2F', '#D6202B'];
  var opts = [['Почасовой', hr, '#71717A', true]];
  [[11, 'day', 'День'], [24, 'd1', 'Сутки'], [48, 'd2', '2 суток'], [72, 'd3', '3 суток'],
  [168, 'week', 'Неделя'], [720, 'month', 'Месяц']].forEach(function (p, idx) {
    var v = Number(t[p[1]]) || 0, ok = h >= p[0] && v > 0;
    opts.push([p[2], ok ? v : 0, hues[idx], ok]);
  });
  var mx = Math.max.apply(null, opts.map(function (o) { return o[1]; }).concat([1]));
  $('#calcBars').innerHTML = join(opts.map(function (o) {
    var win = o[3] && o[1] === w.price && o[1] > 0;
    var cls = 'bar-row' + (win ? ' win' : '') + (o[3] ? '' : ' off');
    var width = o[3] ? Math.max(4, o[1] / mx * 100) : 0;
    return '<div class="' + cls + '" style="--hue:' + o[2] + '"><span class="n">' + o[0] + '</span>'
      + '<div class="t"><div class="f" style="width:' + width + '%"></div></div>'
      + '<span class="v">' + (o[3] ? num(o[1]) : 'н/д') + '</span></div>';
  }));
  $('#calcNote').innerHTML = sv > 0
    ? 'Экономия против почасового тарифа: <b>' + money(sv) + '</b> — ' + Math.round(sv / hr * 100) + '% от суммы.'
    : 'Почасовой тариф уже оптимален для длительности ' + durLab(h) + '.';
}
function renderReviews() {
  $('#yaStars').innerHTML = stars(5);
  $('#revTrack').innerHTML = join(REVIEWS.map(function (r, i) {
    var src = ['img/rev-' + (i + 1) + '.jpg', 'img/' + r.k + '.jpg'];
    return '<article class="rev"><div class="ph">'
      + phInner(src, r.k, '<span class="stars">' + stars(5) + '</span>') + '</div>'
      + '<div class="bd"><p>' + esc(r.t) + '</p>'
      + '<div class="who"><b>' + esc(r.n) + '</b><span>' + esc(r.d) + '</span></div></div></article>';
  }));
  moveRev();
}
function revPer() {
  var el = $('.rev-view');
  var w = el ? el.clientWidth : 1200;
  if (w < 640) return 1;
  if (w < 1000) return 2;
  if (w < 1200) return 3;
  return 4;
}
function moveRev() {
  var per = revPer(), max = Math.max(0, REVIEWS.length - per);
  S.rev = Math.min(S.rev, max);
  var tr = $('#revTrack');
  if (!tr) return;
  var card = tr.querySelector('.rev');
  if (!card) return;
  tr.style.transform = 'translateX(' + (-S.rev * (card.getBoundingClientRect().width + 20)) + 'px)';
  $('#revPrev').disabled = S.rev <= 0;
  $('#revNext').disabled = S.rev >= max;
}
function renderPoints() {
  var cities = Array.from(new Set(POINTS.map(function (p) { return p.city; })));
  var chips = ['<button class="gchip' + (S.ui.city ? '' : ' on') + '" data-act="city" data-c="">Все города<span class="n">'
    + POINTS.length + '</span></button>'];
  cities.forEach(function (c) {
    var n = POINTS.filter(function (p) { return p.city === c; }).length;
    chips.push('<button class="gchip' + (S.ui.city === c ? ' on' : '') + '" data-act="city" data-c="' + esc(c) + '">'
      + esc(c) + '<span class="n">' + n + '</span></button>');
  });
  $('#cityChips').innerHTML = join(chips);
  $('#pointGrid').innerHTML = join(POINTS.filter(function (p) { return !S.ui.city || p.city === S.ui.city; })
    .map(function (p) {
      var metro = p.metro !== '—' ? ' · м. ' + esc(p.metro) : '';
      return '<article class="point"><div class="city">' + esc(p.city) + metro + '</div>'
        + '<h3>СпортПрокат — ' + esc(p.name) + '</h3>'
        + '<div class="r"><svg><use href="#s-pin"/></svg><span>' + esc(p.addr) + '</span></div>'
        + '<div class="r"><svg><use href="#s-phone"/></svg><b>' + esc(p.phone) + '</b></div>'
        + '<div class="r"><svg><use href="#s-clock"/></svg><span>' + esc(p.time) + '</span></div></article>';
    }));
  $('#reqPoint').innerHTML = join(POINTS.map(function (p) {
    return '<option>' + esc(p.city + ' — ' + p.name) + '</option>';
  }));
}

/* ---------- кабинет / оператор / админ ---------- */
function kpi(l, v, s, cls) {
  var sub = s ? '<div class="s">' + esc(s) + '</div>' : '';
  return '<div class="kpi ' + (cls || '') + '"><div class="l">' + esc(l) + '</div><div class="v">' + v + '</div>' + sub + '</div>';
}
function payTbl(list) {
  if (!list.length) return '<tbody><tr><td style="text-align:center;color:var(--muted);padding:34px">Платежей нет</td></tr></tbody>';
  var head = '<thead><tr><th>Дата</th><th>Аренда</th><th>Тип</th><th>Способ</th><th class="num">Сумма</th><th>Статус</th></tr></thead><tbody>';
  var body = join(list.map(function (p) {
    var pt = PT[p.type] || [p.type, '#71717A'];
    return '<tr><td class="mono">' + dt(p.createdAt) + '</td>'
      + '<td><button class="btn btn-out btn-xs" data-act="rentInfo" data-id="' + p.rentalId + '">#' + p.rentalId + '</button></td>'
      + '<td><span class="b" style="background:' + pt[1] + '14;color:' + pt[1] + '"><i></i>' + pt[0] + '</span></td>'
      + '<td class="tiny mut">' + (p.method === 'CARD' ? 'Карта' : 'Наличные') + '</td>'
      + '<td class="num"><b>' + money(p.amount) + '</b></td><td>' + bdg(PS, p.status) + '</td></tr>';
  }));
  return head + body + '</tbody>';
}
function actions(r, ctx) {
  var st = live(r), a = '';
  if (st === 'NEW') {
    a += '<button class="btn btn-ink btn-xs" data-act="pay" data-id="' + r.id + '">'
      + (ctx === 'op' ? 'Принять оплату' : 'Оплатить') + '</button>';
  }
  if (st === 'PAID' && ctx === 'op') {
    a += '<button class="btn btn-red btn-xs" data-act="issue" data-id="' + r.id + '">Выдать</button>';
  }
  if (st === 'ACTIVE' || st === 'OVERDUE') {
    if (ctx === 'op') a += '<button class="btn btn-ink btn-xs" data-act="return" data-id="' + r.id + '">Принять возврат</button>';
    a += '<button class="btn btn-out btn-xs" data-act="extend" data-id="' + r.id + '">Продлить</button>';
  }
  if (st === 'NEW' || st === 'PAID') {
    a += '<button class="btn btn-danger btn-xs" data-act="cancel" data-id="' + r.id + '">Отменить</button>';
  }
  return a || '<span class="tiny mut">—</span>';
}
function renderRentals() {
  var my = S.db.rentals.slice().reverse();
  var paid = S.db.payments.filter(function (p) { return p.status === 'COMPLETED' && p.type !== 'DEPOSIT'; })
    .reduce(function (s, p) { return s + Number(p.amount); }, 0);
  var dep = S.db.payments.filter(function (p) { return p.status === 'COMPLETED' && p.type === 'DEPOSIT'; })
    .reduce(function (s, p) { return s + Number(p.amount); }, 0);
  var act = my.filter(function (r) { return ['ACTIVE', 'OVERDUE'].indexOf(live(r)) >= 0; }).length;
  $('#accKpi').innerHTML = kpi('Всего аренд', my.length, 'за всё время', 'ink')
    + kpi('Активных', act, 'в прокате сейчас')
    + kpi('Оплачено за аренду', money(paid), 'без залогов')
    + kpi('Залог удерживается', money(dep), 'вернётся при сдаче', 'acc');
  if (!my.length) {
    $('#accTbl').innerHTML = '<tbody><tr><td style="padding:0"><div class="empty" style="border:0">' + art('bike')
      + '<b>Аренд пока нет</b><p>Выберите инвентарь в каталоге и оформите первую аренду.</p>'
      + '<button class="btn btn-ink btn-s" style="margin-top:18px" data-act="go" data-to="catalog">Перейти в каталог</button>'
      + '</div></td></tr></tbody>';
  } else {
    var head = '<thead><tr><th>№</th><th>Инвентарь</th><th>Начало</th><th>Возврат (план)</th>'
      + '<th class="num">Аренда</th><th class="num">Залог</th><th>Статус</th><th>Действия</th></tr></thead><tbody>';
    var body = join(my.map(function (r) {
      return '<tr class="row-click" data-act="rentInfo" data-id="' + r.id + '"><td><b>#' + r.id + '</b></td>'
        + '<td>' + esc(names(r)) + '<div class="mono mut">' + esc(serials(r)) + '</div></td>'
        + '<td class="mono">' + dt(r.start) + '</td><td class="mono">' + dt(r.plannedEnd) + '</td>'
        + '<td class="num">' + money(r.cost) + '</td><td class="num">' + money(r.deposit) + '</td>'
        + '<td>' + bdg(RS, live(r)) + '</td><td class="acts">' + actions(r, 'client') + '</td></tr>';
    }));
    $('#accTbl').innerHTML = head + body + '</tbody>';
  }
  $('#accPay').innerHTML = payTbl(S.db.payments.slice().reverse());
}
function renderCb() {
  if (!S.cb.length) {
    $('#cbList').innerHTML = '<div class="empty">' + art('helmet') + '<b>Очередь пуста</b>'
      + '<p>Заявки с формы «Нужна помощь с подбором?» появятся здесь.</p></div>';
    return;
  }
  $('#cbList').innerHTML = '<div class="grid-3">' + join(S.cb.map(function (c) {
    var badge = c.done ? '<span class="b b-mut"><i></i>Обработана</span>' : '<span class="b b-warn"><i></i>Ждёт звонка</span>';
    var mail = c.email ? '<div class="r"><span>' + esc(c.email) + '</span></div>' : '';
    var time = c.time ? '<div class="r"><svg><use href="#s-clock"/></svg><span>' + esc(c.time) + '</span></div>' : '';
    return '<article class="point" style="' + (c.done ? 'opacity:.55' : '') + '">'
      + '<div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;margin-bottom:10px">'
      + '<b style="font-size:15px">' + esc(c.name) + '</b>' + badge + '</div>'
      + '<div class="r"><svg><use href="#s-phone"/></svg><b>' + esc(c.phone) + '</b></div>' + mail
      + '<div class="r"><svg><use href="#s-pin"/></svg><span>' + esc(c.point) + '</span></div>' + time
      + '<div class="tiny mut mono" style="margin-top:8px">' + dt(c.at) + ' · №' + c.id + '</div>'
      + '<div style="display:flex;gap:8px;margin-top:14px">'
      + '<button class="btn ' + (c.done ? 'btn-out' : 'btn-ink') + ' btn-xs" data-act="cbToggle" data-id="' + c.id + '">'
      + (c.done ? 'Вернуть в очередь' : 'Позвонил') + '</button>'
      + '<button class="btn btn-danger btn-xs" data-act="cbDel" data-id="' + c.id + '">Удалить</button></div></article>';
  })) + '</div>';
}
function renderOperator() {
  var all = S.db.rentals.slice().reverse();
  function cnt(s) { return all.filter(function (r) { return live(r) === s; }).length; }
  $('#opKpi').innerHTML = kpi('Ожидают оплаты', cnt('NEW'), 'нужно принять оплату', 'ink')
    + kpi('К выдаче', cnt('PAID'), 'оплачены')
    + kpi('В прокате', cnt('ACTIVE'), 'у клиентов')
    + kpi('Просрочено', cnt('OVERDUE'), 'требуют внимания', 'acc');
  var f = [['', 'Все', all.length], ['NEW', 'Ожидают оплаты', cnt('NEW')], ['PAID', 'К выдаче', cnt('PAID')],
  ['ACTIVE', 'Активные', cnt('ACTIVE')], ['OVERDUE', 'Просроченные', cnt('OVERDUE')],
  ['RETURNED', 'Закрытые', cnt('RETURNED')], ['CANCELLED', 'Отменённые', cnt('CANCELLED')]];
  $('#opChips').innerHTML = join(f.map(function (x) {
    return '<button class="gchip' + (S.ui.opFilter === x[0] ? ' on' : '') + '" data-act="opFilter" data-k="' + x[0] + '">'
      + x[1] + '<span class="n">' + x[2] + '</span></button>';
  }));
  var l = all.filter(function (r) { return !S.ui.opFilter || live(r) === S.ui.opFilter; });
  if (!l.length) {
    $('#opTbl').innerHTML = '<tbody><tr><td style="padding:0"><div class="empty" style="border:0">' + art('scooter')
      + '<b>Нет аренд по этому фильтру</b><p>Выберите другой статус очереди.</p></div></td></tr></tbody>';
  } else {
    var head = '<thead><tr><th>№</th><th>Клиент</th><th>Инвентарь</th><th>Начало</th><th>Возврат (план)</th>'
      + '<th class="num">Аренда + залог</th><th>Статус</th><th>Действия</th></tr></thead><tbody>';
    var body = join(l.map(function (r) {
      var c = cli(r.clientId);
      return '<tr class="row-click" data-act="rentInfo" data-id="' + r.id + '"><td><b>#' + r.id + '</b></td>'
        + '<td>' + esc(c.fullName) + '<div class="mono mut">' + esc(c.phone) + '</div></td>'
        + '<td>' + esc(names(r)) + '<div class="mono mut">' + esc(serials(r)) + '</div></td>'
        + '<td class="mono">' + dt(r.start) + '</td><td class="mono">' + dt(r.plannedEnd) + '</td>'
        + '<td class="num"><b>' + money(Number(r.cost) + Number(r.deposit)) + '</b></td>'
        + '<td>' + bdg(RS, live(r)) + '</td><td class="acts">' + actions(r, 'op') + '</td></tr>';
    }));
    $('#opTbl').innerHTML = head + body + '</tbody>';
  }
  renderCb();
}
function renderAdmin() {
  var st = stats();
  $('#admKpi').innerHTML = kpi('Выручка', money(st.rev), 'без залогов', 'ink')
    + kpi('Залоги в кассе', money(st.dep), 'возвратные', 'acc')
    + kpi('Аренд всего', S.db.rentals.length, 'за всё время')
    + kpi('Свободно / в аренде', st.free + ' / ' + st.rented, 'из ' + st.total + ' единиц')
    + kpi('В ремонте', st.fix, 'недоступны')
    + kpi('Просрочено', st.over, 'требуют доплаты');

  var rev = { RENT: 0, PENALTY: 0, DAMAGE: 0 };
  S.db.payments.filter(function (p) { return p.status === 'COMPLETED' && p.type !== 'DEPOSIT'; })
    .forEach(function (p) { rev[p.type] = (rev[p.type] || 0) + Number(p.amount); });
  var keys = Object.keys(rev);
  var tot = keys.reduce(function (a, k) { return a + rev[k]; }, 0);
  var R = 59, C = 2 * Math.PI * R, off = 0, segs = [];
  keys.forEach(function (k) {
    if (rev[k] <= 0) return;
    var len = C * (rev[k] / tot), o = -off;
    off += len;
    segs.push({ d: len + ' ' + (C - len), o: o, hue: PT[k][1] });
  });
  if (tot) {
    var circles = join(segs.map(function (s) {
      return '<circle cx="79" cy="79" r="' + R + '" stroke="' + s.hue + '" stroke-dasharray="' + s.d + '" stroke-dashoffset="' + s.o + '"/>';
    }));
    $('#donut').innerHTML = '<svg viewBox="0 0 158 158" width="158" height="158">'
      + '<circle cx="79" cy="79" r="' + R + '" stroke="#EDEDEF"/>' + circles + '</svg>'
      + '<div class="mid"><b>' + num(tot) + '</b><span>₽ выручка</span></div>';
  } else {
    $('#donut').innerHTML = '<div class="mid" style="position:static;height:158px"><b>0</b><span>нет проведённых платежей</span></div>';
  }
  $('#leg').innerHTML = join(keys.map(function (k) {
    var pc = tot ? Math.round(rev[k] / tot * 100) : 0;
    return '<div class="r"><i style="background:' + PT[k][1] + '"></i><span>' + PT[k][0]
      + '<span class="pc">' + pc + '%</span></span><b>' + num(rev[k]) + ' ₽</b></div>';
  }));

  var days = [];
  for (var i = 6; i >= 0; i--) {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    days.push(d);
  }
  var sums = days.map(function (d) {
    var a = d.getTime(), b = a + 86400000;
    return S.db.payments.filter(function (p) {
      var t = new Date(p.createdAt).getTime();
      return p.status === 'COMPLETED' && p.type !== 'DEPOSIT' && t >= a && t < b;
    }).reduce(function (s, p) { return s + Number(p.amount); }, 0);
  });
  var mx = Math.max.apply(null, sums.concat([1]));
  $('#week').innerHTML = join(days.map(function (d, i) {
    var today = i === 6;
    var val = sums[i] > 0 ? '<span class="val">' + num(sums[i]) + '</span>' : '';
    var lbl = today ? 'сегодня' : dfm.format(d).replace('.', '');
    return '<div class="wcol' + (today ? ' today' : '') + '">'
      + '<div class="c" style="height:' + Math.max(3, sums[i] / mx * 100) + '%">' + val + '</div>'
      + '<span class="d">' + lbl + '</span></div>';
  }));

  $('#admLoad').innerHTML = join(S.db.categories.map(function (c) {
    var all = S.db.equipment.filter(function (e) { return e.categoryId == c.id; });
    var busy = all.filter(function (e) { return e.status === 'RENTED'; }).length;
    var pct = all.length ? Math.round(busy / all.length * 100) : 0;
    return '<div class="load"><div class="h"><span class="ph">'
      + phInner([c.photo, 'img/' + catKind(c.id) + '.jpg'], catKind(c.id)) + '</span><b>' + esc(c.name) + '</b></div>'
      + '<div class="big">' + busy + ' <small>/ ' + all.length + ' в аренде</small></div>'
      + '<div class="track"><i style="width:' + pct + '%"></i></div>'
      + '<div class="ft"><span>Загрузка</span><span>' + pct + '%</span></div></div>';
  }));

  var eqHead = '<thead><tr><th style="width:34px"></th><th>Фото</th><th>Серийный №</th><th>Модель</th><th>Категория</th>'
    + '<th class="num">Тариф</th><th class="num">Залог</th><th>Статус</th><th>Управление</th></tr></thead><tbody>';
  var eqBody = join(ordered().map(function (e) {
    var t = tOf(e), c = cat(e.categoryId), ctrl;
    if (e.status === 'RENTED') {
      ctrl = '<span class="b b-info"><i></i>выдан клиенту</span>';
    } else {
      var opts = ['AVAILABLE', 'MAINTENANCE', 'WRITTEN_OFF'].map(function (s) {
        var sel = e.status === s ? ' selected' : '';
        return '<option value="' + s + '"' + sel + '>' + EQ[s][0] + '</option>';
      }).join('');
      ctrl = '<select data-act="eqStatus" data-id="' + e.id
        + '" style="min-width:170px;padding:9px 13px;border:1px solid var(--line-2);border-radius:8px;background:var(--paper);cursor:pointer">'
        + opts + '</select>';
    }
    return '<tr draggable="true" data-drag="' + e.id + '">'
      + '<td style="cursor:grab;color:var(--muted-2)"><svg style="width:15px;height:15px;stroke:currentColor;fill:none;stroke-width:2"><use href="#s-drag"/></svg></td>'
      + '<td><span class="ph" style="display:block;width:60px;height:42px;border-radius:8px">' + phInner(eqSources(e), kindOf(e)) + '</span></td>'
      + '<td class="mono">' + esc(e.serial) + '</td>'
      + '<td><button class="btn btn-out btn-xs" data-act="eqInfo" data-id="' + e.id + '">' + esc(e.model || '') + '</button></td>'
      + '<td class="tiny">' + esc(c ? c.name : '—') + '</td>'
      + '<td class="num">' + money(t.hour) + '/ч</td>'
      + '<td class="num">' + (Number(t.deposit) ? num(t.deposit) : '—') + '</td>'
      + '<td>' + bdg(EQ, e.status) + '</td><td>' + ctrl + '</td></tr>';
  }));
  $('#admEq').innerHTML = eqHead + eqBody + '</tbody>';

  var ms = S.db.maintenance.slice().reverse();
  if (!ms.length) {
    $('#admMaint').innerHTML = '<tbody><tr><td style="padding:0"><div class="empty" style="border:0">' + art('lock')
      + '<b>Заявок на обслуживание нет</b><p>Заявки создаются при возврате с повреждением или переводе единицы в ремонт.</p>'
      + '</div></td></tr></tbody>';
  } else {
    var mHead = '<thead><tr><th>№</th><th>Инвентарь</th><th>Дефект</th><th class="num">Ремонт</th>'
      + '<th>Создана</th><th>Статус</th><th>Действие</th></tr></thead><tbody>';
    var mBody = join(ms.map(function (m) {
      var e = eqp(m.equipmentId);
      var act = m.status === 'DONE'
        ? '<span class="tiny mut">завершена ' + dt(m.closedAt) + '</span>'
        : '<button class="btn btn-ink btn-xs" data-act="maintDone" data-id="' + m.id + '">Ремонт завершён</button>';
      return '<tr><td><b>#' + m.id + '</b></td>'
        + '<td>' + esc(e ? e.model : '?') + '<div class="mono mut">' + esc(e ? e.serial : '') + '</div></td>'
        + '<td style="white-space:normal;max-width:320px;font-size:13.5px">' + esc(m.description) + '</td>'
        + '<td class="num">' + (Number(m.cost) ? money(m.cost) : '—') + '</td>'
        + '<td class="mono">' + dt(m.createdAt) + '</td>'
        + '<td>' + bdg(MS, m.status) + '</td><td>' + act + '</td></tr>';
    }));
    $('#admMaint').innerHTML = mHead + mBody + '</tbody>';
  }
  $('#admPay').innerHTML = payTbl(S.db.payments.slice().reverse().slice(0, 20));
}
function renderStock() {
  var rows = S.db.stock || [];
  var head = '<thead><tr><th>Модель</th><th>Категория</th><th class="num">Всего</th>'
    + '<th class="num">Доступно</th><th class="num">В аренде</th><th class="num">Ремонт</th>'
    + '<th class="num">Списано</th><th>Готовность к выдаче</th></tr></thead><tbody>';
  var body = join(rows.map(function (r) {
    var c = cat(r.categoryId), pct = r.total ? Math.round(r.available / r.total * 100) : 0;
    var col = r.available > 0 ? 'var(--green)' : 'var(--red)';
    return '<tr><td><b>' + esc(r.model) + '</b></td><td class="tiny">' + esc(c ? c.name : '') + '</td>'
      + '<td class="num">' + r.total + '</td>'
      + '<td class="num"><b style="color:' + col + '">' + r.available + '</b></td>'
      + '<td class="num">' + r.rented + '</td><td class="num">' + r.maintenance + '</td>'
      + '<td class="num">' + r.writtenOff + '</td>'
      + '<td style="min-width:160px"><div class="track"><i style="width:' + pct + '%"></i></div>'
      + '<div class="tiny mut" style="margin-top:5px">' + pct + '% модели доступно</div></td></tr>';
  }));
  $('#stockTbl').innerHTML = head + body + '</tbody>';
}
function renderPhotos() {
  $('#photoGrid').innerHTML = join(ordered().map(function (e) {
    var src = e.photo || '', badge;
    if (!src) badge = '<span class="src">локальный файл или рисунок</span>';
    else if (src.indexOf('img/uploads/') === 0) badge = '<span class="src file">загруженный файл</span>';
    else badge = '<span class="src link">внешняя ссылка</span>';
    var clear = src ? '<button class="btn btn-danger btn-xs" data-act="phClear" data-id="' + e.id + '">Убрать</button>' : '';
    return '<article class="ptile" data-pid="' + e.id + '">'
      + eqPh(e, '<span class="hint">Клик или перетащите файл</span>', 'ptile-ph')
      + '<div class="ptile-b"><b>' + esc(e.model || '') + '</b>'
      + '<div class="mono mut">' + esc(e.serial) + '</div>' + badge
      + '<div class="ptile-act">'
      + '<button class="btn btn-ink btn-xs" data-act="phPick" data-id="' + e.id + '"><svg><use href="#s-up"/></svg>Файл</button>'
      + '<button class="btn btn-out btn-xs" data-act="phUrl" data-id="' + e.id + '"><svg><use href="#s-link"/></svg>Ссылка</button>'
      + clear + '</div></div></article>';
  }));
  $$('.ptile .ph').forEach(function (p) {
    p.onclick = function () { pickPhoto(Number(p.closest('.ptile').dataset.pid)); };
  });
}
function loadLiquidity() {
  return api('liquidity&days=' + S.ui.liqDays).then(function (d) {
    S.liq = d; renderLiquidity();
  }).catch(function () { S.liq = null; renderLiquidity(); });
}
function renderLiquidity() {
  var P = [[30, '30 дней'], [90, '90 дней'], [365, 'Год'], [0, 'Всё время']];
  $('#liqPeriod').innerHTML = join(P.map(function (p) {
    return '<button class="gchip' + (S.ui.liqDays === p[0] ? ' on' : '') + '" data-act="liqDays" data-d="' + p[0] + '">'
      + p[1] + '</button>';
  }));
  var L = S.liq;
  if (!L) {
    $('#liqKpi').innerHTML = '';
    $('#liqSub').textContent = '—';
    $('#liqBars').innerHTML = '<p class="tiny mut">Данные загружаются…</p>';
    $('#liqTbl').innerHTML = '';
    $('#liqDead').innerHTML = '';
    return;
  }
  var units = L.units || [], models = L.models || [];
  var totalOut = units.reduce(function (s, u) { return s + u.rentalsCount; }, 0);
  var dead = units.filter(function (u) { return u.rentalsCount === 0; });
  var top = models[0];
  var avg = units.reduce(function (s, u) { return s + u.utilization; }, 0) / Math.max(1, units.length);
  $('#liqKpi').innerHTML = kpi('Выдач за период', totalOut, 'по всем единицам', 'ink')
    + kpi('Топ-модель', top ? esc(top.model) : '—', top ? top.rentalsCount + ' выдач' : 'нет данных')
    + kpi('Неликвид', dead.length, 'ни разу не выдавались', 'acc')
    + kpi('Средняя загрузка', avg.toFixed(1) + '%', 'времени в прокате');
  $('#liqSub').textContent = L.days > 0 ? ('Период: последние ' + L.days + ' дней') : 'Период: всё время наблюдений';
  var mx = Math.max.apply(null, models.map(function (m) { return m.rentalsCount; }).concat([1]));
  $('#liqBars').innerHTML = models.slice(0, 8).map(function (m, i) {
    return '<div class="liqbar' + (i === 0 ? ' top' : '') + '"><span>' + esc(m.model) + '</span>'
      + '<div class="t"><div class="f" style="width:' + Math.max(3, m.rentalsCount / mx * 100) + '%"></div></div>'
      + '<span class="v">' + m.rentalsCount + ' выдач</span></div>';
  }).join('') || '<p class="tiny mut">Выдач за период не было.</p>';
  var head = '<thead><tr><th>Серийный №</th><th>Модель</th><th>Статус</th>'
    + '<th class="num">Выдач</th><th class="num">Часов в прокате</th><th class="num">Выручка</th>'
    + '<th class="num">Загрузка</th></tr></thead><tbody>';
  var body = join(units.map(function (u) {
    return '<tr><td class="mono">' + esc(u.serial) + '</td><td>' + esc(u.model) + '</td>'
      + '<td>' + bdg(EQ, u.status) + '</td><td class="num"><b>' + u.rentalsCount + '</b></td>'
      + '<td class="num">' + u.hoursTotal + '</td><td class="num">' + money(u.revenue) + '</td>'
      + '<td class="num">' + u.utilization + '%</td></tr>';
  }));
  $('#liqTbl').innerHTML = head + body + '</tbody>';
  $('#liqDead').innerHTML = dead.length
    ? '<div class="note" style="border-left-color:var(--red)"><b>Неликвид (' + dead.length + '):</b> '
    + dead.map(function (d) { return esc(d.serial); }).join(', ')
    + ' — ни одной выдачи за период. Кандидаты на перемещение в другой пункт, акцию или списание.</div>'
    : '<div class="note">Неликвида нет: каждая единица выдавалась хотя бы один раз за период.</div>';
}

/* ---------- фото-операции ---------- */
function pickPhoto(id) {
  var f = $('#phFile');
  f.dataset.id = id;
  f.value = '';
  f.click();
}
function uploadPhoto(id, file) {
  if (!/^image\//.test(file.type)) { toast('Перетащите изображение', 'bad'); return; }
  if (file.size > 5 * 1024 * 1024) { toast('Файл больше 5 МБ', 'bad'); return; }
  var fd = new FormData();
  fd.append('id', id);
  fd.append('photo', file);
  apiForm('equipment.photo', fd).then(function () {
    return boot(false);
  }).then(function () {
    toast('Фотография загружена', 'ok');
  }).catch(function (err) { toast(err.message, 'bad'); });
}
function openPhotoUrl(id) {
  var e = eqp(id);
  if (!e) return;
  modal('Ссылка на фотографию · ' + e.serial,
    '<div class="cform light" style="margin-top:0"><div class="fld full"><label>Адрес изображения</label>'
    + '<input id="pUrl" value="' + esc(e.photo || '') + '" placeholder="https://… или img/bike.jpg"></div></div>'
    + '<div class="note">Подойдёт прямая ссылка на JPG/PNG/WEBP или путь к файлу в папке <code>img/</code>. Пустое поле убирает фото.</div>',
    'Сохранить', function () {
      mutate('equipment.photoUrl', { id: id, url: $('#pUrl').value.trim() },
        { success: 'Фотография обновлена' }).then(function (r) { if (r) closeModal(); });
    });
}
function openPhotoBulk() {
  var opts = join(S.db.categories.map(function (c) {
    return '<option value="' + c.id + '">' + esc(c.name) + '</option>';
  }));
  modal('Фотография на всю категорию',
    '<div class="cform light" style="margin-top:0">'
    + '<div class="fld full"><label>Категория</label><select id="pbCat">' + opts + '</select></div>'
    + '<div class="fld full"><label>Адрес изображения</label><input id="pbUrl" placeholder="https://… или img/bike.jpg"></div>'
    + '<div class="fld full"><label class="chk" style="color:var(--muted)"><input type="checkbox" id="pbAll" checked>'
    + '<span>Применить ко всем единицам категории, а не только к карточке категории</span></label></div></div>'
    + '<div class="note">Быстрый способ накрыть фотографией сразу все велосипеды, самокаты или лыжи. Пустое поле снимает фото с категории.</div>',
    'Применить', function () {
      mutate('photo.bulk', {
        categoryId: Number($('#pbCat').value), url: $('#pbUrl').value.trim(), applyUnits: $('#pbAll').checked
      }, { success: function (x) { return 'Фото применено · обновлено единиц: ' + x.updated; } })
        .then(function (r) { if (r) closeModal(); });
    });
}
function openPhotoHelp() {
  var scheme = 'img/bike-001.jpg   ← по серийному номеру (в нижнем регистре)\n'
    + 'img/bike.jpg       ← общий для всех велосипедов\n'
    + 'img/scooter.jpg    ← самокаты\n'
    + 'img/ski.jpg        ← лыжи\n'
    + 'img/snow.jpg       ← сноуборды\n'
    + 'img/helmet.jpg     ← шлемы\n'
    + 'img/lock.jpg       ← замки\n'
    + 'img/hero.jpg       ← фон главного экрана\n'
    + 'img/contact.jpg    ← фото в блоке консультации\n'
    + 'img/rev-1.jpg … img/rev-6.jpg ← фотографии отзывов';
  modal('Как добавить фотографии',
    '<div style="font-size:14.5px;line-height:1.75">'
    + '<p><b>Способ 1 — загрузка через админку.</b> Нажмите «Файл» на карточке или перетащите изображение прямо на неё. '
    + 'Файл сохранится в <code>img/uploads/</code>, путь запишется в базу.</p>'
    + '<p style="margin-top:14px"><b>Способ 2 — ссылка.</b> Кнопка «Ссылка» на карточке: вставьте прямой адрес изображения. '
    + 'Кнопка «Фото на категорию» применит одну ссылку сразу ко всем единицам категории.</p>'
    + '<p style="margin-top:14px"><b>Способ 3 — файлы в папке.</b> Положите изображения в '
    + '<code>C:/Ampps/www/sportprokat/img/</code>. Система ищет их автоматически в таком порядке:</p>'
    + '<div class="code" style="margin-top:12px">' + esc(scheme) + '</div>'
    + '<p style="margin-top:14px">Если фотографии нет ни в базе, ни в папке — остаётся векторный рисунок. '
    + 'Ничего не ломается и не показывает битую картинку.</p>'
    + '<p style="margin-top:14px">Где брать: Unsplash, Pexels, Pixabay — свободные лицензии. '
    + 'Скачайте, переименуйте по схеме выше и положите в <code>img/</code>.</p></div>', '', null);
}

/* ---------- карточки ---------- */
function openRental(id) {
  var r = ren(id);
  if (!r) return;
  var st = live(r), c = cli(r.clientId);
  var pays = S.db.payments.filter(function (p) { return p.rentalId == r.id; });
  var paid = pays.filter(function (p) { return p.status === 'COMPLETED' && p.type !== 'DEPOSIT'; })
    .reduce(function (s, p) { return s + Number(p.amount); }, 0);
  var h = hours(r.start, r.factEnd || r.plannedEnd);
  var flow = [['NEW', 'Создана'], ['PAID', 'Оплачена'], ['ACTIVE', 'Выдана'], ['RETURNED', 'Закрыта']];
  var ord = { NEW: 0, PAID: 1, ACTIVE: 2, OVERDUE: 2, RETURNED: 3, CANCELLED: 3 };
  var cur = ord[st], tl;
  if (st === 'CANCELLED') {
    tl = '<div class="tl now"><i style="background:var(--red)"></i><div><b>Отменена</b><span>Платежи возвращены</span></div></div>';
  } else {
    tl = join(flow.map(function (f, i) {
      var cls = i < cur ? 'done' : (i === cur ? 'now' : '');
      var over = f[0] === 'ACTIVE' && st === 'OVERDUE' ? ' · просрочена' : '';
      var sub;
      if (i === 0) sub = dt(r.start);
      else if (i === 3) sub = r.factEnd ? dt(r.factEnd) : 'план ' + dt(r.plannedEnd);
      else if (i === 1) sub = pays.length ? 'платежи проведены' : 'ожидает оплаты';
      else sub = 'план ' + dt(r.plannedEnd);
      return '<div class="tl ' + cls + '"><i></i><div><b>' + f[1] + over + '</b><span>' + sub + '</span></div></div>';
    }));
  }
  var items = join(r.items.map(function (i) {
    var e = eqp(i.equipmentId);
    return '<div class="item"><span class="ph">' + phInner(eqSources(e), kindOf(e)) + '</span>'
      + '<div class="t"><b>' + esc(e ? e.model : '?') + '</b>'
      + '<span>' + esc(e ? e.serial : '') + ' · ' + money(i.pricePerHour) + '/ч</span></div>'
      + (e ? bdg(EQ, e.status) : '') + '</div>';
  }));
  var comment = r.comment ? '<div class="r"><span>Комментарий</span><b>' + esc(r.comment) + '</b></div>' : '';
  var payBlock = pays.length
    ? '<div class="dl">' + join(pays.map(function (p) {
      var tn = PT[p.type] ? PT[p.type][0] : p.type;
      return '<div class="r"><span>' + tn + ' · ' + (p.method === 'CARD' ? 'карта' : 'наличные') + '</span>'
        + '<b>' + money(p.amount) + ' ' + bdg(PS, p.status) + '</b></div>';
    })) + '</div>'
    : '<p class="tiny mut">Платежей пока нет.</p>';
  drawer('Аренда #' + r.id, esc(c.fullName) + ' · ' + esc(c.phone),
    '<div class="dsec"><div style="display:flex;gap:9px;flex-wrap:wrap;margin-bottom:16px">' + bdg(RS, st)
    + '<span class="b b-mut"><i></i>' + h + ' ' + plural(h, 'час', 'часа', 'часов') + '</span></div><div>' + tl + '</div></div>'
    + '<div class="dsec"><h4>Состав аренды</h4><div style="display:flex;flex-direction:column;gap:9px">' + items + '</div></div>'
    + '<div class="dsec"><h4>Период и расчёт</h4><div class="dl">'
    + '<div class="r"><span>Начало</span><b>' + dt(r.start) + '</b></div>'
    + '<div class="r"><span>Плановый возврат</span><b>' + dt(r.plannedEnd) + '</b></div>'
    + '<div class="r"><span>Фактический возврат</span><b>' + dt(r.factEnd) + '</b></div>'
    + '<div class="r"><span>Стоимость аренды</span><b>' + money(r.cost) + '</b></div>'
    + '<div class="r"><span>Оплачено без залога</span><b>' + money(paid) + '</b></div>'
    + '<div class="r"><span>Залог</span><b>' + money(r.deposit) + '</b></div>' + comment + '</div></div>'
    + '<div class="dsec"><h4>Платежи (' + pays.length + ')</h4>' + payBlock + '</div>',
    actions(r, S.ws === 'operator' ? 'op' : 'client'));
}
function openEq(id) {
  var e = eqp(id);
  if (!e) return;
  var c = cat(e.categoryId), t = tOf(e), sk = stockOf(e);
  var hist = S.db.rentals.filter(function (r) {
    return r.items.some(function (i) { return i.equipmentId == e.id; });
  }).slice().reverse();
  var ms = S.db.maintenance.filter(function (m) { return m.equipmentId == e.id; }).slice().reverse();
  var rows = [['1 час', 'hour'], ['День', 'day'], ['Сутки', 'd1'], ['2 суток', 'd2'],
  ['3 суток', 'd3'], ['Неделя', 'week'], ['Месяц', 'month']];
  var offBadge = !inSeason(e.categoryId) ? '<span class="b b-warn"><i></i>межсезонье</span>' : '';
  var note = e.note ? '<p class="tiny mut" style="margin-top:11px">' + esc(e.note) + '</p>' : '';
  var col = sk.available > 0 ? 'var(--green)' : 'var(--red)';
  var histBlock = hist.length
    ? '<div style="display:flex;flex-direction:column;gap:9px">' + join(hist.map(function (r) {
      return '<button class="item" data-act="rentInfo" data-id="' + r.id + '"><div class="t"><b>Аренда #' + r.id + '</b>'
        + '<span>' + dt(r.start) + ' → ' + dt(r.factEnd || r.plannedEnd) + '</span></div>' + bdg(RS, live(r)) + '</button>';
    })) + '</div>'
    : '<p class="tiny mut">Единица ещё не выдавалась.</p>';
  var msBlock = ms.length
    ? '<div class="dl">' + join(ms.map(function (m) {
      return '<div class="r"><span>' + esc(m.description) + '</span><b>' + bdg(MS, m.status) + '</b></div>';
    })) + '</div>'
    : '<p class="tiny mut">Заявок на ремонт не было.</p>';
  var foot = e.status === 'AVAILABLE'
    ? '<button class="btn btn-ink" data-act="book" data-id="' + e.id + '">Забронировать</button>' : '';
  drawer(e.model || 'Единица инвентаря', esc(e.serial) + ' · ' + esc(c ? c.name : ''),
    '<div class="dsec">' + eqPh(e, '', 'zoom')
    + '<div style="display:flex;gap:9px;flex-wrap:wrap;margin-top:14px">' + bdg(EQ, e.status)
    + '<span class="b b-mut"><i></i>рейтинг ' + rating(e) + '</span>' + offBadge + '</div>' + note + '</div>'
    + '<div class="dsec"><h4>Остаток по модели</h4><div class="dl">'
    + '<div class="r"><span>Всего единиц модели</span><b>' + sk.total + '</b></div>'
    + '<div class="r"><span>Доступно к выдаче</span><b style="color:' + col + '">' + sk.available + '</b></div>'
    + '<div class="r"><span>В аренде</span><b>' + sk.rented + '</b></div>'
    + '<div class="r"><span>На обслуживании</span><b>' + sk.maintenance + '</b></div>'
    + '<div class="r"><span>Списано</span><b>' + sk.writtenOff + '</b></div></div></div>'
    + '<div class="dsec"><h4>Тарифная сетка</h4><div class="dl">'
    + join(rows.map(function (x) {
      return '<div class="r"><span>' + x[0] + '</span><b>' + (Number(t[x[1]]) ? money(t[x[1]]) : '—') + '</b></div>';
    }))
    + '<div class="r"><span>Залог</span><b>' + (Number(t.deposit) ? money(t.deposit) : 'без залога') + '</b></div></div></div>'
    + '<div class="dsec"><h4>История аренд (' + hist.length + ')</h4>' + histBlock + '</div>'
    + '<div class="dsec"><h4>Обслуживание (' + ms.length + ')</h4>' + msBlock + '</div>', foot);
}

/* ---------- бизнес-операции ---------- */
function openBook(ids) {
  if (!me()) { toast('Войдите или зарегистрируйтесь, чтобы бронировать', 'bad'); openLogin(); return; }
  ids = ids.filter(function (i) { var e = eqp(i); return e && e.status === 'AVAILABLE'; });
  if (!ids.length) { toast('Нет свободных единиц для бронирования', 'bad'); return; }
  var c = S.db.clients[0] || { fullName: '—', phone: '—', passport: '—' };
  var s = new Date();
  s.setMinutes(0, 0, 0);
  s.setHours(s.getHours() + 1);
  var en = new Date(s.getTime() + 3 * H);
  var off = ids.filter(function (i) { return !inSeason(eqp(i).categoryId); });
  var list = join(ids.map(function (i) {
    var e = eqp(i);
    var dep = Number(tOf(e).deposit) ? money(tOf(e).deposit) : 'без залога';
    return '<div class="item"><span class="ph">' + phInner(eqSources(e), kindOf(e)) + '</span>'
      + '<div class="t"><b>' + esc(e.model) + '</b><span>' + esc(e.serial) + ' · ' + money(tOf(e).hour) + '/ч</span></div>'
      + '<b style="white-space:nowrap">' + dep + '</b></div>';
  }));
  var offNote = off.length
    ? '<div class="note" style="border-left-color:var(--red);margin-bottom:18px">' + off.length + ' '
    + plural(off.length, 'единица', 'единицы', 'единиц')
    + ' вне сезона. Бронирование возможно, но пункт может отказать в выдаче.</div>' : '';
  var title = ids.length > 1 ? ('Бронирование · ' + ids.length + ' единицы') : ('Бронирование: ' + eqp(ids[0]).model);
  modal(title,
    '<div style="display:flex;flex-direction:column;gap:9px;margin-bottom:18px">' + list + '</div>' + offNote
    + '<div class="cform light" style="margin-top:0">'
    + '<div class="fld"><label>Начало аренды</label><input type="datetime-local" id="bStart" value="' + localInput(s) + '"></div>'
    + '<div class="fld"><label>Планируемый возврат</label><input type="datetime-local" id="bEnd" value="' + localInput(en) + '"></div>'
    + '<div class="fld"><label>ФИО клиента</label><input value="' + esc(c.fullName) + '" readonly></div>'
    + '<div class="fld"><label>Телефон</label><input value="' + esc(c.phone) + '" readonly></div>'
    + '<div class="fld"><label>Паспорт для залога</label><input value="' + esc(c.passport) + '" readonly></div>'
    + '<div class="fld"><label>Комментарий</label><input id="bComment" placeholder="например, нужен шлем"></div>'
    + '<div class="fld full" id="bCalc"></div></div>',
    'Создать аренду', function () {
      var st = $('#bStart').value, e2 = $('#bEnd').value;
      if (!(new Date(st) < new Date(e2))) { toast('Время возврата должно быть позже начала', 'bad'); return; }
      mutate('rental.create', {
        clientId: me().clientId || 1, employeeId: me().id, start: st, plannedEnd: e2,
        equipmentIds: ids, comment: $('#bComment').value
      }, {
        success: function (x) { return 'Аренда #' + x.id + ' создана · к оплате ' + money(x.cost + x.deposit); }
      }).then(function (r) {
        if (!r) return;
        closeModal(); closeDrawer(); S.sel.clear();
        setWS(role() === 'CLIENT' ? 'rentals' : 'operator');
      });
    });
  function upd() {
    var a = new Date($('#bStart').value), b = new Date($('#bEnd').value);
    if (!(a < b)) {
      $('#bCalc').innerHTML = '<div class="note" style="border-left-color:var(--red)">Укажите корректный период аренды</div>';
      return;
    }
    var cc = calcRent(ids, a, b);
    var parts = join(ids.map(function (i) {
      var e = eqp(i), w = bestTier(tOf(e), cc.hours);
      return '<div class="cl"><span>' + esc(e.serial) + ' · ' + esc(w.name) + '</span><b>' + money(w.price) + '</b></div>';
    }));
    $('#bCalc').innerHTML = '<div style="background:var(--canvas);border-radius:var(--r-m);padding:18px 20px">'
      + '<div class="cl"><span>Длительность</span><b>' + cc.hours + ' ' + plural(cc.hours, 'час', 'часа', 'часов') + '</b></div>'
      + parts
      + '<div class="cl"><span>Аренда итого</span><b>' + money(cc.cost) + '</b></div>'
      + '<div class="cl"><span>Залог (возвращается)</span><b>' + money(cc.deposit) + '</b></div>'
      + '<div class="ct"><span>К оплате</span><span>' + money(cc.cost + cc.deposit) + '</span></div></div>';
  }
  $('#bStart').onchange = upd;
  $('#bEnd').onchange = upd;
  upd();
}
function openPay(id) {
  var r = ren(id);
  if (!r) return;
  modal('Оплата аренды #' + id,
    '<div style="background:var(--canvas);border-radius:var(--r-m);padding:18px 20px">'
    + '<div class="cl"><span>Аренда</span><b>' + money(r.cost) + '</b></div>'
    + '<div class="cl"><span>Залог (наличные)</span><b>' + money(r.deposit) + '</b></div>'
    + '<div class="ct"><span>Итого</span><span>' + money(Number(r.cost) + Number(r.deposit)) + '</span></div></div>'
    + '<div class="cform light" style="margin-top:18px"><div class="fld full"><label>Способ оплаты аренды</label>'
    + '<select id="pMethod"><option value="CARD">Карта</option><option value="CASH">Наличные</option></select></div></div>'
    + '<div class="note">Залог принимается только наличными и возвращается при исправной сдаче инвентаря.</div>',
    'Подтвердить оплату', function () {
      mutate('rental.pay', { id: id, method: $('#pMethod').value }, {
        optimistic: function (d) {
          var y = d.rentals.find(function (v) { return v.id == id; });
          if (y) y.status = 'PAID';
        },
        success: 'Оплата принята · аренда #' + id + ' готова к выдаче'
      }).then(function (x) { if (x) closeModal(); });
    }, 'btn-red');
}
function doIssue(id) {
  mutate('rental.issue', { id: id }, {
    optimistic: function (d) {
      var r = d.rentals.find(function (v) { return v.id == id; });
      if (!r) return;
      r.status = 'ACTIVE';
      r.items.forEach(function (i) {
        var e = d.equipment.find(function (v) { return v.id == i.equipmentId; });
        if (e) e.status = 'RENTED';
      });
    },
    success: 'Инвентарь выдан · аренда #' + id + ' активна'
  }).then(function () { closeDrawer(); });
}
function openReturn(id) {
  var r = ren(id);
  if (!r) return;
  modal('Возврат по аренде #' + id,
    '<div style="background:var(--canvas);border-radius:var(--r-m);padding:18px 20px;margin-bottom:18px">'
    + '<div class="cl"><span>Клиент</span><b>' + esc(cli(r.clientId).fullName) + '</b></div>'
    + '<div class="cl"><span>Инвентарь</span><b>' + esc(serials(r)) + '</b></div>'
    + '<div class="cl"><span>Начало</span><b>' + dt(r.start) + '</b></div>'
    + '<div class="cl"><span>Плановый возврат</span><b>' + dt(r.plannedEnd) + '</b></div></div>'
    + '<div class="cform light" style="margin-top:0">'
    + '<div class="fld"><label>Фактический возврат</label><input type="datetime-local" id="rFact" value="' + localInput(now()) + '"></div>'
    + '<div class="fld"><label>Состояние инвентаря</label><select id="rDmg">'
    + '<option value="0">Без повреждений</option><option value="1">Есть повреждения</option></select></div>'
    + '<div class="fld full"><label>Описание повреждений</label><textarea id="rDesc" rows="2" placeholder="обязательно при повреждении"></textarea></div>'
    + '<div class="fld"><label>Компенсация, ₽</label><input type="number" id="rCost" value="0" min="0" step="50"></div>'
    + '<div class="fld full" id="rCalc"></div></div>',
    'Принять возврат', function () {
      var dmg = $('#rDmg').value === '1', desc = $('#rDesc').value.trim();
      if (dmg && !desc) { toast('Опишите повреждение — это обязательное поле', 'bad'); $('#rDesc').focus(); return; }
      mutate('rental.return', {
        id: id, factEnd: $('#rFact').value, damaged: dmg, description: desc,
        damageCost: Number($('#rCost').value) || 0
      }, {
        success: function (v) {
          return 'Возврат принят · доплата ' + money(v.extra) + (dmg ? ' · единица в ремонт' : ' · залог возвращён');
        }
      }).then(function (x) { if (x) { closeModal(); closeDrawer(); } });
    });
  function upd() {
    var f = new Date($('#rFact').value), h = hours(r.start, f), nc = 0;
    r.items.forEach(function (i) {
      var e = eqp(i.equipmentId);
      if (e) nc += priceFor(tOf(e), h);
    });
    var ex = Math.max(0, nc - Number(r.cost)), late = f > new Date(r.plannedEnd);
    var col = ex > 0 ? 'var(--red)' : 'var(--green)';
    $('#rCalc').innerHTML = '<div style="background:var(--canvas);border-radius:var(--r-m);padding:18px 20px">'
      + '<div class="cl"><span>Фактическая длительность</span><b>' + h + ' ' + plural(h, 'час', 'часа', 'часов') + '</b></div>'
      + '<div class="cl"><span>Стоимость по факту</span><b>' + money(nc) + '</b></div>'
      + '<div class="cl"><span>Оплачено ранее</span><b>' + money(r.cost) + '</b></div>'
      + '<div class="cl"><span>Доплата ' + (late ? '(PENALTY)' : '(RENT)') + '</span><b style="color:' + col + '">' + money(ex) + '</b></div>'
      + '<div class="ct"><span>Залог к возврату</span><span>' + money(r.deposit) + '</span></div></div>';
  }
  $('#rFact').onchange = upd;
  upd();
}
function openExtend(id) {
  var r = ren(id);
  if (!r) return;
  var def = localInput(new Date(new Date(r.plannedEnd).getTime() + 3 * H));
  modal('Продление аренды #' + id,
    '<div class="cform light" style="margin-top:0"><div class="fld full"><label>Новое время возврата</label>'
    + '<input type="datetime-local" id="eEnd" value="' + def + '"></div>'
    + '<div class="fld full" id="eCalc"></div></div>',
    'Продлить', function () {
      mutate('rental.extend', { id: id, plannedEnd: $('#eEnd').value },
        { success: function (v) { return 'Аренда продлена · доплата ' + money(v.diff); } })
        .then(function (x) { if (x) { closeModal(); closeDrawer(); } });
    });
  function upd() {
    var e2 = new Date($('#eEnd').value), nc = 0;
    r.items.forEach(function (i) {
      var e = eqp(i.equipmentId);
      if (e) nc += priceFor(tOf(e), hours(r.start, e2));
    });
    $('#eCalc').innerHTML = '<div style="background:var(--canvas);border-radius:var(--r-m);padding:18px 20px">'
      + '<div class="cl"><span>Новая длительность</span><b>' + hours(r.start, e2) + ' ч</b></div>'
      + '<div class="cl"><span>Новая стоимость</span><b>' + money(nc) + '</b></div>'
      + '<div class="ct"><span>Доплата</span><span>' + money(Math.max(0, nc - Number(r.cost))) + '</span></div></div>';
  }
  $('#eEnd').onchange = upd;
  upd();
}
function doCancel(id) {
  confirmBox('Отменить аренду #' + id + '?',
    'Отмена возможна только до выдачи инвентаря. Все проведённые платежи будут переведены в статус «Возвращён». Действие необратимо.',
    'Отменить аренду').then(function (ok) {
      if (!ok) return;
      mutate('rental.cancel', { id: id }, {
        optimistic: function (d) {
          var r = d.rentals.find(function (v) { return v.id == id; });
          if (r) r.status = 'CANCELLED';
          d.payments.forEach(function (p) {
            if (p.rentalId == id && p.status === 'COMPLETED') p.status = 'REFUNDED';
          });
        },
        success: 'Аренда #' + id + ' отменена · платежи возвращены'
      }).then(function () { closeDrawer(); });
    });
}
function openAdd() {
  var opts = join(S.db.categories.map(function (c) {
    return '<option value="' + c.id + '">' + esc(c.name) + '</option>';
  }));
  modal('Новая единица инвентаря',
    '<div class="cform light" style="margin-top:0">'
    + '<div class="fld"><label>Серийный номер</label><input id="nSerial" placeholder="BIKE-008"></div>'
    + '<div class="fld"><label>Модель</label><input id="nModel" placeholder="Stels Navigator 500"></div>'
    + '<div class="fld"><label>Категория</label><select id="nCat">' + opts + '</select></div>'
    + '<div class="fld"><label>Примечание</label><input id="nNote" placeholder="складной, 3 передачи"></div></div>'
    + '<div class="note">Тариф подставляется автоматически по категории. Если модель уже есть в парке, её остаток увеличится.</div>',
    'Добавить в парк', function () {
      var s = $('#nSerial').value.trim(), m = $('#nModel').value.trim();
      if (!s || !m) { toast('Заполните серийный номер и модель', 'bad'); return; }
      mutate('equipment.add', {
        serial: s, model: m, categoryId: Number($('#nCat').value), note: $('#nNote').value
      }, { success: 'Единица ' + s + ' добавлена в учёт' }).then(function (x) { if (x) closeModal(); });
    });
}
function setEqStatus(id, status) {
  var e = eqp(id);
  if (!e) return;
  var prev = e.status;
  function apply() {
    mutate('equipment.status', { id: id, status: status }, {
      optimistic: function (d) {
        var x = d.equipment.find(function (v) { return v.id == id; });
        if (x) x.status = status;
      },
      success: e.serial + ' → ' + EQ[status][0],
      undo: function () {
        mutate('equipment.status', { id: id, status: prev }, { success: 'Статус возвращён: ' + EQ[prev][0] });
      }
    });
  }
  if (status === 'WRITTEN_OFF') {
    confirmBox('Списать ' + e.serial + '?',
      'Единица будет исключена из оборота и станет недоступна для бронирования. Списание — финальное состояние.',
      'Списать').then(function (ok) { if (ok) apply(); else render(); });
  } else apply();
}
function doReset() {
  confirmBox('Сбросить демо-данные?',
    'Все таблицы будут очищены и заполнены исходным набором: 13 единиц, 3 аренды, 5 платежей. Зарегистрированные аккаунты клиентов и ссылки на фото будут удалены.',
    'Сбросить базу').then(function (ok) {
      if (!ok) return;
      S.sel.clear();
      S.ui.order = [];
      saveUI();
      mutate('demo.reset', {}, { success: 'Демо-данные восстановлены из базы' });
    });
}
function csv(name, head, rows) {
  function q(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }
  var lines = [head.map(q).join(';')];
  rows.forEach(function (r) { lines.push(r.map(q).join(';')); });
  var b = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
  toast('Файл ' + name + ' выгружен', 'ok');
}
function csvEq(l) {
  csv('sportprokat-park.csv',
    ['Серийный номер', 'Модель', 'Категория', 'Статус', 'Цена/час', 'Сутки', 'Залог', 'Примечание', 'Фото'],
    l.map(function (e) {
      var t = tOf(e), c = cat(e.categoryId);
      return [e.serial, e.model, c ? c.name : '', EQ[e.status][0], t.hour, t.d1, t.deposit, e.note || '', e.photo || ''];
    }));
}
function csvPay() {
  csv('sportprokat-payments.csv', ['№', 'Аренда', 'Дата', 'Тип', 'Способ', 'Сумма', 'Статус'],
    S.db.payments.map(function (p) {
      return [p.id, p.rentalId, dt(p.createdAt), PT[p.type] ? PT[p.type][0] : p.type,
      p.method === 'CARD' ? 'Карта' : 'Наличные', p.amount, PS[p.status][0]];
    }));
}

/* ---------- каркас ---------- */
function render() {
  if (!S.db) return;
  if (allowedWS().indexOf(S.ws) < 0) S.ws = 'client';
  renderAuth(); renderHero(); renderCatalog(); renderTariffs(); renderCalc(); renderReviews(); renderPoints();
  if (S.ws === 'rentals') renderRentals();
  if (S.ws === 'operator') renderOperator();
  if (S.ws === 'admin') { renderAdmin(); renderStock(); renderPhotos(); renderLiquidity(); }
  reveal();
}
function setWS(w) {
  if (allowedWS().indexOf(w) < 0) w = 'client';
  S.ws = w;
  ['client', 'rentals', 'operator', 'admin'].forEach(function (x) {
    $('#ws-' + x).classList.toggle('hidden', x !== w);
  });
  $('#mmenu').classList.remove('open');
  render();
  if (w === 'admin') loadLiquidity();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function closeDD() { $$('.dd.open').forEach(function (d) { d.classList.remove('open'); }); }

document.addEventListener('click', function (e) {
  var ddt = e.target.closest('[data-ddt]');
  if (ddt) {
    var dd = ddt.closest('.dd'), was = dd.classList.contains('open');
    closeDD();
    dd.classList.toggle('open', !was);
    return;
  }
  if (!e.target.closest('.dd')) closeDD();
  var sc = e.target.closest('[data-scrim]');
  if (sc && e.target === sc) closeModal();
  var t = e.target.closest('[data-act]');
  if (!t) return;
  var a = t.dataset.act, id = Number(t.dataset.id);
  if (a === 'closeModal') { closeModal(); return; }
  if (a === 'closeDrawer') { closeDrawer(); return; }
  if (a === 'burger') { $('#mmenu').classList.toggle('open'); return; }
  if (a === 'reload') { boot().then(function () { toast('Данные обновлены из MySQL', 'ok'); }); return; }
  if (a === 'ws') { setWS(t.dataset.ws); return; }
  if (a === 'login') { openLogin(); return; }
  if (a === 'register') { openRegister(); return; }
  if (a === 'logout') { mutate('auth.logout', {}, { success: 'Вы вышли из системы' }).then(function () { setWS('client'); }); return; }
  if (a === 'liqDays') { S.ui.liqDays = Number(t.dataset.d); loadLiquidity(); return; }
  if (a === 'phPick') { pickPhoto(id); return; }
  if (a === 'phUrl') { openPhotoUrl(id); return; }
  if (a === 'phClear') { mutate('equipment.photoUrl', { id: id, url: '' }, { success: 'Фотография убрана' }); return; }
  if (a === 'phBulk') { openPhotoBulk(); return; }
  if (a === 'phHelp') { openPhotoHelp(); return; }
  if (a === 'focusSearch') {
    setWS('client');
    setTimeout(function () { $('#catalog').scrollIntoView({ behavior: 'smooth' }); $('#q').focus(); }, 80);
    return;
  }
  if (a === 'go') {
    setWS('client');
    var el = document.getElementById(t.dataset.to);
    if (el) setTimeout(function () { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 70);
    return;
  }
  if (a === 'ddset') {
    var k = t.dataset.k, v = t.dataset.v;
    if (k === 'cat') S.ui.cat = v;
    else if (k === 'price') S.ui.price = v;
    else if (k === 'status') S.ui.status = v;
    else if (k === 'season') S.ui.season = v;
    else if (k === 'sort') { S.ui.sort = v; saveUI(); }
    S.sel.clear(); closeDD(); renderHero(); renderCatalog();
    return;
  }
  if (a === 'fcat') {
    S.ui.cat = t.dataset.id; S.sel.clear(); renderHero(); renderCatalog();
    $('#catalog').scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  if (a === 'fstatus') {
    S.ui.status = S.ui.status === t.dataset.k ? '' : t.dataset.k;
    S.sel.clear(); renderHero(); renderCatalog();
    $('#catalog').scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  if (a === 'city') { S.ui.city = t.dataset.c; renderPoints(); return; }
  if (a === 'opFilter') { S.ui.opFilter = t.dataset.k; renderOperator(); return; }
  if (a === 'calcCat') { S.ui.calc.cat = id; renderCalc(); return; }
  if (a === 'calcStep') { S.ui.calc.step = Number(t.dataset.i); renderCalc(); return; }
  if (a === 'sel') { if (S.sel.has(id)) S.sel.delete(id); else S.sel.add(id); renderCatalog(); return; }
  if (a === 'clearSel') { S.sel.clear(); renderCatalog(); return; }
  if (a === 'book') { openBook([id]); return; }
  if (a === 'bookSel') { openBook(Array.from(S.sel)); return; }
  if (a === 'eqInfo') { openEq(id); return; }
  if (a === 'rentInfo') { openRental(id); return; }
  if (a === 'pay') { openPay(id); return; }
  if (a === 'issue') { doIssue(id); return; }
  if (a === 'return') { openReturn(id); return; }
  if (a === 'extend') { openExtend(id); return; }
  if (a === 'cancel') { doCancel(id); return; }
  if (a === 'maintDone') { mutate('maintenance.close', { id: id }, { success: 'Ремонт закрыт · единица снова доступна' }); return; }
  if (a === 'addUnit') { openAdd(); return; }
  if (a === 'reset') { doReset(); return; }
  if (a === 'resetFilters') {
    S.ui.q = ''; S.ui.cat = ''; S.ui.price = ''; S.ui.status = ''; S.ui.season = '';
    S.ui.free = false; S.ui.sort = 'pop';
    S.sel.clear(); saveUI(); renderHero(); renderCatalog();
    return;
  }
  if (a === 'csvAll') { csvEq(ordered()); return; }
  if (a === 'csvPay') { csvPay(); return; }
  if (a === 'allReviews') {
    modal('Отзывы клиентов', join(REVIEWS.map(function (r) {
      return '<div style="padding:16px 0;border-bottom:1px solid var(--line)">'
        + '<div style="display:flex;justify-content:space-between;gap:12px;margin-bottom:8px">'
        + '<b>' + esc(r.n) + '</b><span class="stars">' + stars(5) + '</span></div>'
        + '<p style="font-size:14px;line-height:1.6">' + esc(r.t) + '</p>'
        + '<div class="tiny mut" style="margin-top:8px">' + esc(r.d) + '</div></div>';
    })), '', null);
    return;
  }
  if (a === 'cbToggle') {
    var c = S.cb.find(function (x) { return x.id == id; });
    if (c) { c.done = !c.done; saveUI(); renderCb(); }
    return;
  }
  if (a === 'cbDel') {
    var i = S.cb.findIndex(function (x) { return x.id == id; });
    if (i < 0) return;
    var rec = S.cb[i];
    S.cb.splice(i, 1); saveUI(); renderCb();
    toast('Заявка удалена', 'info', function () {
      S.cb.splice(i, 0, rec); saveUI(); renderCb();
    });
    return;
  }
});
document.addEventListener('change', function (e) {
  var s = e.target.closest('[data-act="eqStatus"]');
  if (s) { setEqStatus(Number(s.dataset.id), s.value); return; }
  if (e.target.id === 'free') { S.ui.free = e.target.checked; S.sel.clear(); renderCatalog(); }
});
document.addEventListener('input', function (e) {
  if (e.target.id === 'q') { S.ui.q = e.target.value; renderCatalog(); }
  if (e.target.id === 'calcRange') { S.ui.calc.step = Number(e.target.value); renderCalc(); }
});
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') { closeModal(); closeDrawer(); closeDD(); $('#mmenu').classList.remove('open'); }
  if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) {
    e.preventDefault();
    setWS('client');
    setTimeout(function () { $('#catalog').scrollIntoView({ behavior: 'smooth' }); $('#q').focus(); }, 80);
  }
});
document.addEventListener('dragstart', function (e) {
  var tr = e.target.closest('[data-drag]');
  if (!tr) return;
  S.drag = Number(tr.dataset.drag);
  tr.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
  try { e.dataTransfer.setData('text/plain', String(S.drag)); } catch (x) { }
});
document.addEventListener('dragend', function () {
  $$('[data-drag]').forEach(function (t) { t.classList.remove('dragging', 'dtop', 'dbot'); });
  S.drag = null;
});
document.addEventListener('dragover', function (e) {
  var tile = e.target.closest('.ptile');
  var types = e.dataTransfer ? Array.prototype.slice.call(e.dataTransfer.types || []) : [];
  if (tile && types.indexOf('Files') >= 0) {
    e.preventDefault();
    $$('.ptile').forEach(function (t) { t.classList.remove('over'); });
    tile.classList.add('over');
    return;
  }
  var tr = e.target.closest('[data-drag]');
  if (!tr || !S.drag) return;
  e.preventDefault();
  var r = tr.getBoundingClientRect(), after = e.clientY > r.top + r.height / 2;
  $$('[data-drag]').forEach(function (t) { t.classList.remove('dtop', 'dbot'); });
  tr.classList.add(after ? 'dbot' : 'dtop');
});
document.addEventListener('dragleave', function (e) {
  var tile = e.target.closest('.ptile');
  if (tile) tile.classList.remove('over');
});
document.addEventListener('drop', function (e) {
  var tile = e.target.closest('.ptile');
  if (tile && e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
    e.preventDefault();
    tile.classList.remove('over');
    uploadPhoto(Number(tile.dataset.pid), e.dataTransfer.files[0]);
    return;
  }
  var tr = e.target.closest('[data-drag]');
  if (!tr || !S.drag) return;
  e.preventDefault();
  var target = Number(tr.dataset.drag);
  if (target === S.drag) return;
  var r = tr.getBoundingClientRect(), after = e.clientY > r.top + r.height / 2;
  var ids = ordered().map(function (x) { return x.id; });
  var from = ids.indexOf(S.drag);
  ids.splice(from, 1);
  var to = ids.indexOf(target);
  if (after) to++;
  ids.splice(to, 0, S.drag);
  S.ui.order = ids;
  S.ui.sort = 'manual';
  saveUI();
  render();
  toast('Порядок сохранён · сортировка «Ручной порядок»', 'ok');
});

function headerH() {
  document.documentElement.style.setProperty('--hh', $('#hdr').offsetHeight + 'px');
}
var rvObs = null;
function reveal() {
  if (!rvObs) {
    rvObs = new IntersectionObserver(function (es) {
      es.forEach(function (x) {
        if (x.isIntersecting) { x.target.classList.add('in'); rvObs.unobserve(x.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px' });
  }
  $$('[data-rv]:not(.in)').forEach(function (el) { rvObs.observe(el); });
}
function bootError(msg) {
  var isFile = location.protocol === 'file:';
  var head = isFile ? 'Файл открыт напрямую' : 'Нет соединения с сервером';
  var body;
  if (isFile) {
    body = '<p>Страница открыта как <b>file://</b>. Запросы к PHP заблокированы браузером. Откройте проект через Apache:</p>'
      + '<div class="code">http://localhost/sportprokat/</div>';
  } else {
    body = '<p>Проверьте по порядку:</p><ol>'
      + '<li>В <b>AMPPS</b> запущены <b>Apache</b> и <b>MySQL</b>.</li>'
      + '<li>Страница открыта по адресу <b>http://localhost/sportprokat/</b>.</li>'
      + '<li>Файлы <b>api/config.php</b>, <b>api/index.php</b> и <b>app.js</b> лежат на месте.</li>'
      + '<li>В <b>config.php</b> верный пароль MySQL (в AMPPS обычно <b>mysql</b>).</li>'
      + '<li>База <b>sport_prokat</b> импортирована, миграция фото выполнена.</li></ol>'
      + '<div class="code">' + esc(location.origin + location.pathname) + 'api/index.php?r=bootstrap</div>';
  }
  var toLocal = isFile ? '<a class="btn btn-out" href="http://localhost/sportprokat/">Перейти на localhost</a>' : '';
  $('#bootRoot').innerHTML = '<div class="boot"><div class="boot-c"><h2>' + head + '</h2>'
    + '<p>' + esc(msg) + '</p>' + body
    + '<div style="display:flex;gap:11px;flex-wrap:wrap">'
    + '<button class="btn btn-ink" data-act="reload"><svg><use href="#s-refresh"/></svg>Повторить подключение</button>'
    + '<a class="btn btn-out" href="api/index.php?r=bootstrap" target="_blank">Открыть API напрямую</a>'
    + toLocal + '</div></div></div>';
}

function init() {
  loadUI();
  headerH();
  new ResizeObserver(headerH).observe($('#hdr'));
  window.addEventListener('resize', function () { moveRev(); headerH(); });
  $$('.dens button').forEach(function (b) {
    b.onclick = function () { S.ui.den = b.dataset.den; saveUI(); renderCatalog(); };
  });
  $('#revPrev').onclick = function () { S.rev = Math.max(0, S.rev - 1); moveRev(); };
  $('#revNext').onclick = function () {
    S.rev = Math.min(Math.max(0, REVIEWS.length - revPer()), S.rev + 1);
    moveRev();
  };
  $('#phFile').addEventListener('change', function (e) {
    var f = e.target.files[0], id = Number(e.target.dataset.id);
    if (f && id) uploadPhoto(id, f);
  });
  $('#reqForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, el = f.elements;
    $$('.fld', f).forEach(function (x) { x.classList.remove('bad'); });
    var name = el.cname.value.trim(), phone = el.phone.value.trim(), email = el.email.value.trim();
    var bad = false;
    function mark(x) { x.closest('.fld').classList.add('bad'); bad = true; }
    if (name.length < 2) mark(el.cname);
    if ((phone.match(/\d/g) || []).length < 10) mark(el.phone);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) mark(el.email);
    if (!el.agree.checked) { el.agree.closest('.fld').classList.add('bad'); bad = true; }
    if (bad) { toast('Проверьте отмеченные поля', 'bad'); return; }
    var id = (S.cb.reduce(function (m, c) { return Math.max(m, c.id); }, 0) || 100) + 1;
    S.cb.unshift({
      id: id, name: name, phone: phone, email: email, point: el.point.value,
      time: el.time.value.trim(), at: new Date().toISOString(), done: false
    });
    saveUI();
    f.reset();
    toast('Заявка №' + id + ' принята — она в очереди оператора', 'ok');
    renderCb();
  });
  new IntersectionObserver(function (es) {
    $('#fbar').classList.toggle('stuck', !es[0].isIntersecting);
  }, { threshold: 1 }).observe($('#fbar'));
  setWS('client');
  boot();
  setInterval(function () { if (S.db && S.conn === 'ok') render(); }, 60000);
}

init();