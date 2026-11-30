/* 阿珀網路商店 試用版：模擬後端（資料只存在這個瀏覽器的 localStorage，不含正式版程式） */
(function () {
  var KEY = 'apo_shop_demo_v1';
  var H = 3600000, DAY = 86400000;
  var pad = function (n) { return String(n).padStart(2, '0'); };
  function fmt(t, dateOnly) {
    if (!t) return '';
    var d = new Date(t);
    var s = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    return dateOnly ? s : s + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function token() { return Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 8); }
  function phone(v) { var d = String(v || '').replace(/[^\d]/g, ''); return /^9\d{8}$/.test(d) ? '0' + d : d; }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function err(m) { throw new Error(m); }
  var NOT_IN_DEMO = '試用版沒有開放這個功能，正式版可以使用';

  /* ───────── 示範資料 ───────── */
  function img(n) { return 'assets/img/' + n + '.svg'; }
  function seed() {
    var now = Date.now();
    var S = {
      settings: {
        COMPANY_NAME: '好食小農（示範商店）', SENDER_NAME: '', NOTIFY_EMAIL: 'shop@example.com', CONTACT: 'LINE @haoshi（示範）',
        THEME_COLOR: '#24463a', WEB_APP_URL: '', SHOP_OPEN: true,
        SHOP_INTRO: '我們是台南在地的小農商店，堅持產地直送、少量手作。\n這是阿珀網路商店的試用版，可以放心下單、付款回報，資料只存在你的瀏覽器。',
        SHOP_NOTICE: '🎉 試用版：歡迎隨意下單，訂單會出現在「商家後台」。',
        SHOP_TERMS: '1. 下單後請於 48 小時內付款，逾期訂單會自動取消。\n2. 冷凍商品不接受退貨，到貨有問題請 24 小時內拍照聯繫。\n3. 預購商品到貨後另外寄出，運費只收一次。',
        LOGO_URL: img('logo'), COVER_URL: img('cover'), SHIP_NOTE: '確認付款後 3 個工作天內寄出', SHOW_STOCK: true,
        SHIP_METHODS: [
          { id: 'home', name: '宅配到府', type: 'address', fee: 100, free: 1300, note: '', link: '', cod: false },
          { id: 'c711', name: '7-11 取貨（賣貨便）', type: 'cvs', fee: 60, free: 999, note: '請到 7-11 電子地圖查詢店號', link: 'https:/' + '/emap.pcsc.com.tw/', cod: false },
          { id: 'self', name: '門市自取', type: 'pickup', fee: 0, free: 0, note: '台南市歸仁區中山路 1 號（示範地址），平日 10:00–18:00', link: '', cod: true }],
        PAY_FIELDS: [{ label: '戶名', value: '好食小農示範有限公司' }, { label: '銀行', value: '示範銀行' }, { label: '銀行代號', value: '000' }, { label: '帳號', value: '0000-1234-5678' }],
        PAY_QR_URL: img('qr'), PAY_QR_LABEL: 'LINE Pay', PAY_QR_NOTE: '示範收款碼，不能真的付款',
        PAY_DEADLINE_HOURS: 48, PAY_REMIND_HOURS: 12, INVOICE_ENABLED: true, MODULE_ANALYTICS: true,
      },
      items: [
        ['澎湖干貝醬', '220g', '醬料', 380, 450, '小卷與干貝熬煮，拌麵炒飯都好吃', null, 'jar'],
        ['韭菜豬肉水餃', '50 入', '冷凍食品', 320, '', '手工包製，冷凍宅配', null, 'dumpling'],
        ['紅燒牛肉麵', '2 人份', '冷凍食品', 450, '', '牛腱與湯頭分裝，加熱即食', null, 'noodle'],
        ['黑豬香腸', '600g', '冷凍食品', 299, '', '高粱酒口味', 30, 'sausage'],
        ['愛文芒果乾', '200g', '零食', 250, 280, '無添加糖，果香濃郁', null, 'mango'],
        ['手工鳳梨酥', '12 入', '零食', 480, '', '土鳳梨內餡，附禮盒', 40, 'cake'],
        ['有機白米', '2kg', '米糧', 360, '', '花蓮富里產，當季新米', null, 'rice'],
        ['鮮凍白蝦', '1kg', '冷凍食品', 690, 790, '約 40 尾，急速冷凍', 20, 'shrimp']].map(function (c, i) {
        return { id: 'P' + pad(i + 1).padStart(3, '0'), name: c[0], spec: c[1], cat: c[2], price: c[3], list: c[4], desc: c[5], stock: c[6],
                 img: img(c[7]), images: [], detail: c[0] === '鮮凍白蝦' ? '屏東產地直送，捕撈後急速冷凍。\n預購商品，到貨後統一寄出。\n保存方式：冷凍 -18°C，3 個月內食用完畢。' : '',
                 preorder: c[0] === '鮮凍白蝦', status: '上架', sort: i + 1 };
      }),
      orders: [], customers: [], seq: {}, hasDemo: true,
    };
    var people = [['王怡君', '0900111001', '台北市大安區復興南路 1 段 10 號'], ['張家豪', '0900111002', '台北市中山區南京東路 2 段 50 號'],
      ['李佩珊', '0900111003', '新北市永和區中正路 300 號'], ['吳承恩', '0900111004', '桃園市中壢區中央西路 88 號'],
      ['蔡宜庭', '0900111005', '台北市文山區木柵路 3 段 5 號'], ['許志偉', '0900111006', '新竹市東區光復路 2 段 101 號'],
      ['鄭雅文', '0900111007', '台中市北區三民路 3 段 129 號'], ['謝明哲', '0900111008', '高雄市苓雅區四維三路 2 號']];
    // [顧客, 配送, 商品:數量, 幾天前, 狀態]
    var plan = [[0, 0, '0:2,5:1', 70, 'shipped'], [1, 1, '2:2', 40, 'shipped'], [2, 0, '1:1,3:2', 20, 'shipped'], [3, 1, '4:3', 9, 'auto'],
                [4, 0, '5:1,7:1', 3, 'paid'], [5, 1, '0:1', 2, 'reported'], [6, 2, '6:2', 1, 'cod'], [7, 0, '3:1,4:1', 0.2, 'unpaid'],
                [0, 1, '2:1', 0.1, 'qr'], [1, 0, '7:2', 0.05, 'paid']];
    plan.forEach(function (P, n) {
      var p = people[P[0]], m = S.settings.SHIP_METHODS[P[1]], when = now - P[3] * DAY;
      var lines = P[2].split(',').map(function (x) { var q = x.split(':'), it = S.items[Number(q[0])]; return { id: it.id, name: it.name, spec: it.spec, price: it.price, qty: Number(q[1]), sub: it.price * Number(q[1]), pre: it.preorder }; });
      var st = P[4], shipped = st === 'shipped', paid = st === 'paid' || shipped;
      var o = newOrder(S, { name: p[0], phone: p[1], email: '', m: m, address: p[2], storeId: '241359', storeName: '7-11 復興門市', lines: lines, at: when, note: '' });
      if (m.cod) { o.payState = '取貨付款'; o.payMethod = '取貨付款'; o.deadline = ''; }
      if (paid) { o.payState = '已付款'; o.payMethod = '匯款'; o.last5 = String(10000 + n * 731).slice(-5); o.reportedAt = when + H; o.paidAt = when + 2 * H; }
      if (st === 'reported') { o.payState = '已回報'; o.payMethod = '匯款'; o.last5 = '54321'; o.reportedAt = when + H; }
      if (st === 'qr') { o.payState = '已回報'; o.payMethod = 'LINE Pay（掃碼）'; o.reportNote = p[0]; o.reportedAt = when + H / 2; }
      if (st === 'auto') { o.cancelled = true; o.cancelReason = '逾期未付款，系統自動取消'; o.cancelledAt = o.deadline; }
      if (shipped) {
        o.shippedAt = when + 2 * DAY; o.batch = 1; o.tracking = m.type === 'cvs' ? 'F' + (12345678 + n) : 'DEMO' + (800000 + n);
        if (lines.some(function (l) { return l.pre; })) { o.preShippedAt = when + 2 * DAY; o.preBatch = 1; }
      }
    });
    return S;
  }

  /* ───────── 存取 ───────── */
  var S = null;
  function load() {
    try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
    if (!S) { S = seed(); save(); }
    autoCancel();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  function newOrder(St, x) {
    var day = fmt(x.at, true).replace(/-/g, '').slice(2);
    St.seq[day] = (St.seq[day] || 0) + 1;
    var sub = x.lines.reduce(function (a, l) { return a + l.sub; }, 0);
    var fee = x.m.free > 0 && sub >= x.m.free ? 0 : x.m.fee;
    var hours = Number(St.settings.PAY_DEADLINE_HOURS) || 0;
    var o = { id: 'S' + day + '-' + pad(St.seq[day]).padStart(3, '0'), key: token(), name: x.name, phone: x.phone, email: x.email,
              method: x.m.name, type: x.m.type, address: x.m.type === 'address' ? x.address : '', storeId: x.m.type === 'cvs' ? x.storeId : '', storeName: x.m.type === 'cvs' ? x.storeName : '',
              subtotal: sub, fee: fee, total: sub + fee, payState: x.m.cod ? '取貨付款' : '未付款', payMethod: x.m.cod ? '取貨付款' : '',
              deadline: !x.m.cod && hours ? x.at + hours * H : '', last5: '', reportedAt: '', paidAt: '', reportNote: '',
              cancelled: false, cancelReason: '', cancelledAt: '', note: x.note || '', memo: '', at: x.at, lines: x.lines,
              shippedAt: '', batch: 0, tracking: '', preShippedAt: '', preBatch: 0, preTracking: '', invoice: x.invoice || null, source: '', extId: '' };
    St.orders.push(o);
    var c = St.customers.find(function (y) { return y.phone === x.phone; });
    if (!c) St.customers.push({ id: 'C' + pad(St.customers.length + 1).padStart(5, '0'), name: x.name, phone: x.phone, email: x.email, address: o.address,
                                store: o.storeId ? o.storeId + ' ' + o.storeName : '', first: x.at, last: x.at, note: '' });
    else { c.last = Math.max(c.last, x.at); c.first = Math.min(c.first, x.at); if (x.email) c.email = x.email; }
    return o;
  }

  /* 逾期未付款自動取消（正式版是排程每 15 分鐘跑一次） */
  function autoCancel() {
    var now = Date.now(), n = 0;
    S.orders.forEach(function (o) {
      if (!o.cancelled && o.payState === '未付款' && o.deadline && now >= o.deadline) { o.cancelled = true; o.cancelReason = '逾期未付款，系統自動取消'; o.cancelledAt = now; n++; }
    });
    if (n) save();
  }

  /* ───────── 對外的樣子（跟正式版回傳的欄位一樣） ───────── */
  function sold() {
    var m = {};
    S.orders.forEach(function (o) { if (!o.cancelled) o.lines.forEach(function (l) { m[l.id] = (m[l.id] || 0) + l.qty; }); });
    return m;
  }
  function itemPub(p, sd) {
    var left = p.stock === null || p.stock === '' || p.stock === undefined ? null : Math.max(0, p.stock - (sd[p.id] || 0));
    return { id: p.id, name: p.name, spec: p.spec, cat: p.cat, price: p.price, list: p.list, img: p.img, images: p.images || [], desc: p.desc, detail: p.detail,
             preorder: p.preorder, status: p.status, sort: p.sort, sold: sd[p.id] || 0, limited: left !== null, remaining: left === null ? 0 : left };
  }
  function items() {
    var sd = sold();
    return S.items.map(function (p) { return itemPub(p, sd); }).sort(function (a, b) { return ((a.sort === '' ? 1e9 : a.sort) - (b.sort === '' ? 1e9 : b.sort)) || (a.id < b.id ? -1 : 1); });
  }
  function shopItems() {
    return items().filter(function (p) { return p.status !== '下架'; }).map(function (p) {
      return { id: p.id, name: p.name, spec: p.spec, cat: p.cat, price: p.price, list: p.list === '' ? 0 : p.list, img: p.img, images: p.images, desc: p.desc,
               detail: p.detail, preorder: p.preorder, remaining: p.limited ? p.remaining : null, showStock: !!S.settings.SHOW_STOCK };
    });
  }
  function pay() { var s = S.settings; return { fields: s.PAY_FIELDS, linepay: false, qr: s.PAY_QR_URL ? { url: s.PAY_QR_URL, label: s.PAY_QR_LABEL || 'LINE Pay', note: s.PAY_QR_NOTE } : null }; }
  function shopInfo() {
    var s = S.settings;
    return { name: s.COMPANY_NAME, intro: s.SHOP_INTRO, notice: s.SHOP_NOTICE, terms: s.SHOP_TERMS, logo: s.LOGO_URL, cover: s.COVER_URL,
             shipNote: s.SHIP_NOTE, contact: s.CONTACT, deadline: Number(s.PAY_DEADLINE_HOURS) || 0 };
  }
  function status(o) {
    if (o.cancelled) return '已取消';
    if (o.done) return '已出貨';
    if (o.shippedAt || o.preShippedAt) return '部分出貨';
    if (o.paid) return '已付款，準備出貨';
    if (o.cod) return '準備出貨（取貨付款）';
    if (o.payState === '已回報') return '已回報匯款，確認中';
    return '待付款';
  }
  function pub(o) {
    var x = clone(o);
    x.hasPre = o.lines.some(function (l) { return l.pre; }); x.hasStock = o.lines.some(function (l) { return !l.pre; }) || !o.lines.length;
    x.done = (!x.hasStock || !!o.shippedAt) && (!x.hasPre || !!o.preShippedAt);
    x.paid = o.payState === '已付款'; x.cod = o.payState === '取貨付款' || o.payMethod === '取貨付款';
    x.reportVia = /掃碼/.test(o.payMethod) ? 'qr' : o.reportedAt ? 'bank' : '';
    ['at', 'deadline', 'reportedAt', 'paidAt', 'cancelledAt', 'shippedAt', 'preShippedAt'].forEach(function (k) { x[k] = fmt(o[k]); });
    x.t = o.at;
    x.status = status(x);
    x.need = x.cancelled ? [] : [x.hasStock && !o.shippedAt ? 'stock' : '', x.hasPre && !o.preShippedAt ? 'pre' : ''].filter(Boolean);
    x.link = 'order.html?o=' + o.key;
    return x;
  }
  function find(id) { var o = S.orders.find(function (x) { return x.id === id; }); if (!o) err('找不到訂單 ' + id); return o; }
  function byKey(k) { return S.orders.find(function (x) { return x.key === k; }); }

  function dash() {
    var now = Date.now(), today = fmt(now, true), month = today.slice(0, 7);
    var c = { reported: 0, toShip: 0, unpaid: 0, dueSoon: 0, todayOrders: 0, todayRevenue: 0, monthOrders: 0, monthRevenue: 0 };
    S.orders.forEach(function (o) {
      if (o.cancelled) return;
      var p = pub(o), d = fmt(o.at, true);
      if (d === today) { c.todayOrders++; c.todayRevenue += o.total; }
      if (d.slice(0, 7) === month) { c.monthOrders++; c.monthRevenue += o.total; }
      if (o.payState === '已回報') c.reported++;
      if (o.payState === '未付款') { c.unpaid++; if (o.deadline && o.deadline - now <= DAY) c.dueSoon++; }
      if ((p.paid || p.cod) && !p.done) c.toShip++;
    });
    c.low = items().filter(function (p) { return p.status !== '下架' && p.limited && p.remaining <= 5; }).map(function (p) { return { id: p.id, name: p.name, spec: p.spec, remaining: p.remaining }; });
    return c;
  }
  function adminData() {
    return {
      license: { status: 'active', plan: '試用版', expires: '', modules: ['ANALYTICS'], vendor: { name: '阿珀開發', line: '@appdevelop' }, keyHint: '' },
      dash: dash(), items: items(), settings: clone(S.settings), shopLink: new URL('shop.html', location.href).href, adminLink: new URL('admin.html', location.href).href, payReady: true,
      linepay: { channelId: '', hasSecret: false, sandbox: true }, sheetUrl: 'index.html#sheet', hasDemo: S.hasDemo,
      features: { analytics: !!S.settings.MODULE_ANALYTICS, analyticsPurchased: true, analyticsOn: !!S.settings.MODULE_ANALYTICS,
                  linepay: false, linepayPurchased: false, linepayOn: false, linepayReady: false },
    };
  }
  function myOrder(k) {
    var o = byKey(k);
    if (!o) return { state: 'notfound' };
    var p = pub(o), m = S.settings.SHIP_METHODS.find(function (x) { return x.name === o.method; });
    p.phone = p.phone.length > 6 ? p.phone.slice(0, 4) + '***' + p.phone.slice(-3) : p.phone; p.email = ''; p.memo = '';
    p.address = p.address.length > 8 ? p.address.slice(0, 6) + '＊＊＊' : p.address; p.shipNote = m ? m.note : '';
    return { state: 'ok', key: k, shopLink: 'shop.html', shop: { name: S.settings.COMPANY_NAME, contact: S.settings.CONTACT, shipNote: S.settings.SHIP_NOTE },
             order: p, pay: pay(), canReport: !p.cancelled && !p.cod && p.payState !== '已付款' };
  }

  /* ───────── 分析 ───────── */
  function analytics(months) {
    months = [3, 6, 12].indexOf(Number(months)) >= 0 ? Number(months) : 0;
    var now = new Date(), from = months ? new Date(now.getFullYear(), now.getMonth() - months + 1, 1).getTime() : 0;
    var valid = S.orders.filter(function (o) { return !o.cancelled; });
    var life = {};
    valid.forEach(function (o) { var c = life[o.phone] = life[o.phone] || { name: o.name, phone: o.phone, first: o.at, last: o.at, orders: 0, total: 0 }; c.first = Math.min(c.first, o.at); c.last = Math.max(c.last, o.at); c.orders++; c.total += o.total; });
    var inR = valid.filter(function (o) { return o.at >= from; });
    var rev = inR.reduce(function (a, o) { return a + o.total; }, 0);
    var custs = Object.keys(inR.reduce(function (m, o) { m[o.phone] = 1; return m; }, {}));
    var repeat = custs.filter(function (k) { return life[k].orders >= 2; }).length, fresh = custs.filter(function (k) { return !from || life[k].first >= from; }).length;
    var monthly = {}, prod = {}, ship = {};
    inR.forEach(function (o) {
      var m = fmt(o.at, true).slice(0, 7), x = monthly[m] = monthly[m] || { month: m, revenue: 0, orders: 0 }; x.revenue += o.total; x.orders++;
      var s = ship[o.method] = ship[o.method] || { name: o.method, orders: 0, revenue: 0 }; s.orders++; s.revenue += o.total;
      o.lines.forEach(function (l) { var p = prod[l.id || l.name] = prod[l.id || l.name] || { id: l.id, name: l.name, spec: l.spec, qty: 0, revenue: 0, buyers: {} }; p.qty += l.qty; p.revenue += l.sub; p.buyers[o.phone] = 1; });
    });
    var placed = S.orders.filter(function (o) { return o.at >= from; }), auto = placed.filter(function (o) { return o.cancelled && /逾期/.test(o.cancelReason); }).length;
    var it = items();
    return {
      months: months, from: from ? fmt(from, true) : '',
      kpi: { revenue: rev, orders: inR.length, customers: custs.length, aov: inR.length ? Math.round(rev / inR.length) : 0, repeatRate: custs.length ? Math.round(repeat / custs.length * 100) : 0,
             repeat: repeat, fresh: fresh, returning: custs.length - fresh, placed: placed.length, autoCancelled: auto, autoRate: placed.length ? Math.round(auto / placed.length * 100) : 0 },
      monthly: Object.keys(monthly).sort().map(function (k) { return monthly[k]; }),
      products: Object.keys(prod).map(function (k) { var p = prod[k]; p.buyers = Object.keys(p.buyers).length; return p; }).sort(function (a, b) { return b.revenue - a.revenue; }).slice(0, 15),
      ship: Object.keys(ship).map(function (k) { return ship[k]; }).sort(function (a, b) { return b.orders - a.orders; }),
      sleeping: Object.keys(life).map(function (k) { return life[k]; }).filter(function (c) { return (now - c.last) / DAY >= 60; }).sort(function (a, b) { return b.total - a.total; })
        .map(function (c) { return { name: c.name, phone: c.phone, orders: c.orders, total: c.total, last: fmt(c.last, true), days: Math.floor((now - c.last) / DAY) }; }),
      sleepDays: 60,
      slow: it.filter(function (p) { return p.status !== '下架'; }).map(function (p) { return { name: p.name, spec: p.spec, qty: (prod[p.id] || { qty: 0 }).qty }; }).sort(function (a, b) { return a.qty - b.qty; }).slice(0, 10),
      stock: it.filter(function (p) { return p.status !== '下架' && p.limited; }).map(function (p) { var raw = S.items.find(function (x) { return x.id === p.id; }).stock; return { name: p.name, spec: p.spec, total: raw, left: p.remaining, pct: raw ? Math.round(p.remaining / raw * 100) : 0 }; })
        .filter(function (x) { return x.pct <= 30; }),
    };
  }

  /* ───────── 操作 ───────── */
  /* 發票：轉成跟正式版一樣的欄位（type, carrier, title, taxId, email, donate） */
  function invoice(x, email) {
    if (x.type === '捐贈') { if (!/^\d{3,7}$/.test(String(x.code || ''))) err('愛心碼是 3 到 7 位數字'); return { type: '捐贈', carrier: '', title: '', taxId: '', email: '', donate: String(x.code) }; }
    if (x.type === '公司') { if (!x.title || !/^\d{8}$/.test(String(x.taxId || ''))) err('請填寫發票抬頭和 8 碼統一編號'); return { type: '公司', carrier: '', title: x.title, taxId: String(x.taxId), email: x.email || email, donate: '' }; }
    if (x.carrier === '手機條碼') { if (!/^\/[0-9A-Z.+\-]{7}$/.test(String(x.code || '').toUpperCase())) err('手機條碼格式是「/」加 7 碼英數字'); return { type: '個人', carrier: String(x.code).toUpperCase(), title: '', taxId: '', email: '', donate: '' }; }
    return { type: '個人', carrier: '', title: '', taxId: '', email: x.email || email, donate: '' };
  }
  var FILTERS = {
    todo: function (o) { return !o.cancelled && o.payState === '已回報'; },
    unpaid: function (o) { return !o.cancelled && o.payState === '未付款'; },
    ship: function (o) { return !o.cancelled && (o.paid || o.cod) && !o.done; },
    shipped: function (o) { return !o.cancelled && (o.done || !!o.shippedAt || !!o.preShippedAt); },
    cancelled: function (o) { return o.cancelled; },
    all: function () { return true; },
  };
  var A = {
    placeOrder: function (d) {
      var name = String(d.name || '').trim(), ph = phone(d.phone), email = String(d.email || '').trim();
      if (!name) err('請填寫收件人姓名');
      if (ph.length < 8) err('請填寫正確的手機號碼');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) err('請填寫正確的 Email（試用版不會真的寄信）');
      var m = S.settings.SHIP_METHODS.find(function (x) { return x.id === d.ship; });
      if (!m) err('請選擇配送方式');
      if (m.type === 'address' && String(d.address || '').trim().length < 6) err('請填寫完整收件地址');
      if (m.type === 'cvs' && (!String(d.storeId || '').trim() || !String(d.storeName || '').trim())) err('請填寫取貨門市的店號和名稱');
      if (!d.consent) err('請勾選同意個人資料使用說明');
      if (S.settings.SHOP_TERMS && !d.terms) err('請先閱讀並勾選同意購物須知');
      if (!S.settings.SHOP_OPEN) err('商店目前暫停營業');
      var list = shopItems(), lines = [];
      (d.items || []).forEach(function (x) {
        var it = list.find(function (y) { return y.id === x.id; }), q = Math.floor(Number(x.qty) || 0);
        if (!it) err('有商品已下架，請重新整理頁面');
        if (q <= 0) return;
        if (it.remaining !== null && q > it.remaining) err('「' + it.name + '」剩 ' + it.remaining + ' 份，請調整數量');
        lines.push({ id: it.id, name: it.name, spec: it.spec, price: it.price, qty: q, sub: it.price * q, pre: it.preorder });
      });
      if (!lines.length) err('購物車是空的');
      var o = newOrder(S, { name: name, phone: ph, email: email, m: m, address: d.address, storeId: String(d.storeId || '').trim(), storeName: String(d.storeName || '').trim(),
                            lines: lines, at: Date.now(), note: d.note, invoice: d.invoice && S.settings.INVOICE_ENABLED ? invoice(d.invoice, email) : null });
      save();
      return { orderId: o.id, total: o.total, fee: o.fee, subtotal: o.subtotal, key: o.key, link: 'order.html?o=' + o.key, deadline: fmt(o.deadline), cod: m.cod, pay: pay() };
    },
    lookupCustomer: function () { return { found: false }; },
    findOrders: function (d) {
      var ph = phone(d.phone), nm = String(d.name || '').replace(/\s/g, '');
      var mine = S.orders.filter(function (o) { return o.phone === ph && o.name.replace(/\s/g, '') === nm; });
      if (!mine.length) err('查不到訂單，請確認手機和姓名與下單時相同');
      return mine.map(function (o) { return { id: o.id, total: o.total, payState: o.payState, cancelled: o.cancelled, at: fmt(o.at), key: o.key, link: 'order.html?o=' + o.key }; });
    },
    shopMyOrders: function (d) {
      return (d.keys || []).map(byKey).filter(Boolean).map(function (o) {
        var p = pub(o);
        return { id: p.id, key: o.key, at: p.at, total: p.total, status: p.status, cancelled: p.cancelled, items: p.lines.map(function (l) { return l.name + ' ×' + l.qty; }).join('、'),
                 tracking: p.preTracking || p.tracking, deadline: p.payState === '未付款' && !p.cancelled ? p.deadline : '', link: p.link };
      }).sort(function (a, b) { return a.id < b.id ? 1 : -1; });
    },
    reportPayment: function (d) {
      var o = byKey(d.o);
      if (!o) err('找不到這筆訂單');
      if (o.cancelled) err('這筆訂單已取消');
      if (d.via === 'qr') { if (!String(d.note || '').trim()) err('請填付款時的 LINE Pay 名稱'); o.payMethod = (S.settings.PAY_QR_LABEL || 'LINE Pay') + '（掃碼）'; o.last5 = ''; }
      else { if (!/^\d{5}$/.test(String(d.last5 || ''))) err('請輸入 5 位數字的帳號末五碼'); o.payMethod = '匯款'; o.last5 = String(d.last5); }
      o.payState = '已回報'; o.reportedAt = Date.now(); o.reportNote = String(d.note || '');
      save();
      return myOrder(d.o);
    },
    linePayStart: function () { err(NOT_IN_DEMO); },
    adminState: function () { return { needsSetup: false, company: S.settings.COMPANY_NAME }; },
    adminLogin: function () { return { tok: 'demo' }; },
    adminBoot: function () { autoCancel(); return adminData(); },
    adminOrders: function (d) {
      var f = FILTERS[d.filter] ? d.filter : 'all', q = String(d.q || '').toLowerCase().replace(/\s/g, '');
      var rows = S.orders.map(pub).filter(function (o) {
        return FILTERS[f](o) && (!q || [o.id, o.name, o.phone, o.storeName, o.storeId, o.tracking, o.lines.map(function (l) { return l.name; }).join()].join(' ').toLowerCase().replace(/\s/g, '').indexOf(q) >= 0);
      }).sort(function (a, b) { return f === 'unpaid' ? ((a.deadline || '9') < (b.deadline || '9') ? -1 : 1) : a.id < b.id ? 1 : -1; });
      return { filter: f, q: q, total: rows.length, rows: rows, recentDays: 90, max: 300, dash: dash() };
    },
    adminOrder: function (d) { return pub(find(d.id)); },
    setPaid: function (d) {
      var o = find(d.id);
      if (d.paid) { o.payState = '已付款'; o.payMethod = o.payMethod || '匯款'; o.paidAt = o.paidAt || Date.now(); }
      else { o.payState = o.payMethod === '取貨付款' ? '取貨付款' : o.reportedAt ? '已回報' : '未付款'; o.paidAt = ''; }
      save(); return pub(o);
    },
    cancelOrder: function (d) {
      var o = find(d.id);
      if (d.restore) { o.cancelled = false; o.cancelReason = ''; o.cancelledAt = ''; if (o.payState === '未付款') o.deadline = Date.now() + (Number(S.settings.PAY_DEADLINE_HOURS) || 0) * H || ''; }
      else { if (o.shippedAt || o.preShippedAt) err('已出貨的訂單不能取消，請先撤回出貨'); o.cancelled = true; o.cancelReason = d.reason || '商家取消'; o.cancelledAt = Date.now(); }
      save(); var x = pub(o); x.mailed = !d.restore && !!d.notify; return x;
    },
    saveOrderMemo: function (d) { var o = find(d.id); o.memo = String(d.memo || ''); save(); return pub(o); },
    markShipped: function (d) {
      var now = Date.now(), n = 0;
      (d.items || []).forEach(function (x) {
        var o = find(x.id), pre = x.part === 'pre';
        if (x.tracking !== undefined) o[pre ? 'preTracking' : 'tracking'] = String(x.tracking || '');
        if (d.ship && !o[pre ? 'preShippedAt' : 'shippedAt']) { o[pre ? 'preShippedAt' : 'shippedAt'] = now; o[pre ? 'preBatch' : 'batch'] = 1; n++; }
      });
      if (d.ship && !n) err('勾選的訂單都已經出貨了');
      save();
      return { shipped: n, mailed: d.notify ? n : 0, order: (d.items || []).length === 1 ? pub(find(d.items[0].id)) : null, dash: dash() };
    },
    unshipOrder: function (d) { var o = find(d.id), pre = d.part === 'pre'; o[pre ? 'preShippedAt' : 'shippedAt'] = ''; save(); return pub(o); },
    saveItem: function (d) {
      var x = d.item || {};
      if (!String(x.name || '').trim()) err('請填寫品名');
      if (!/^\d+(\.\d+)?$/.test(String(x.price || '').trim())) err('請填寫售價（0 以上的數字）');
      var sd = sold(), p = x.id ? S.items.find(function (y) { return y.id === x.id; }) : null;
      if (!p) { p = { id: 'P' + pad(S.items.length + 1).padStart(3, '0'), images: [] }; S.items.push(p); }
      var stock = String(x.remaining === undefined ? '' : x.remaining).trim();
      Object.assign(p, { name: String(x.name).trim(), spec: x.spec || '', cat: x.cat || '', price: Number(x.price), list: x.list === '' || x.list === undefined ? '' : Number(x.list),
                         img: x.img || p.img || '', images: String(x.images || '').split(/\s+/).filter(Boolean), desc: x.desc || '', detail: x.detail || '', preorder: !!x.preorder,
                         status: x.status === '下架' ? '下架' : '上架', sort: x.sort === '' || x.sort === undefined ? '' : Number(x.sort),
                         stock: stock === '' ? null : Number(stock) + (sd[p.id] || 0) });
      save(); return { items: items() };
    },
    setItemStatus: function (d) { var p = S.items.find(function (y) { return y.id === d.id; }); p.status = d.on ? '上架' : '下架'; save(); return { items: items() }; },
    saveSettings: function (d) {
      var x = d.settings || {};
      Object.keys(x).forEach(function (k) { if (x[k] !== undefined) S.settings[k] = x[k]; });
      if (d.section === 'ship') S.settings.SHIP_METHODS = (x.SHIP_METHODS || []).map(function (m, i) { return Object.assign({}, m, { id: m.id || 'm' + i + token().slice(0, 4), fee: Number(m.fee) || 0, free: Number(m.free) || 0 }); });
      save(); return adminData();
    },
    licenseRefresh: function () { return adminData().license; },
    adminCustomers: function () {
      return S.customers.map(function (c) {
        var mine = S.orders.filter(function (o) { return o.phone === c.phone; }), ok = mine.filter(function (o) { return !o.cancelled; });
        var auto = mine.filter(function (o) { return o.cancelled && /逾期/.test(o.cancelReason); }).length, can = mine.length - ok.length;
        return { id: c.id, name: c.name, phone: c.phone, email: c.email, address: c.address, store: c.store, first: fmt(c.first, true), last: fmt(c.last, true),
                 orders: ok.length, total: ok.reduce(function (a, o) { return a + o.total; }, 0), note: c.note, cancelled: can, auto: auto, watch: auto >= 1 || can >= 2 };
      }).sort(function (a, b) { return a.last < b.last ? 1 : -1; });
    },
    adminCustomerDetail: function (d) {
      var c = S.customers.find(function (x) { return x.id === d.id; }), mine = S.orders.filter(function (o) { return o.phone === c.phone; }).sort(function (a, b) { return b.at - a.at; });
      var fav = {}, methods = {};
      mine.filter(function (o) { return !o.cancelled; }).forEach(function (o) {
        methods[o.method] = (methods[o.method] || 0) + 1;
        o.lines.forEach(function (l) { var f = fav[l.name] = fav[l.name] || { name: l.name, spec: l.spec, qty: 0, times: 0 }; f.qty += l.qty; f.times++; });
      });
      return { id: c.id, name: c.name, phone: c.phone, email: c.email, note: c.note, cancelled: mine.filter(function (o) { return o.cancelled; }).length,
               auto: mine.filter(function (o) { return o.cancelled && /逾期/.test(o.cancelReason); }).length,
               orders: mine.map(function (o) { return { id: o.id, at: fmt(o.at, true), total: o.total, method: o.method, payState: o.payState, cancelled: o.cancelled, reason: o.cancelReason,
                                                         shipped: !!(o.shippedAt || o.preShippedAt), lines: o.lines.map(function (l) { return l.name + ' ×' + l.qty; }).join('、') }; }),
               favorites: Object.keys(fav).map(function (k) { return fav[k]; }).sort(function (a, b) { return b.times - a.times; }).slice(0, 5),
               methods: Object.keys(methods).map(function (k) { return { method: k, count: methods[k] }; }).sort(function (a, b) { return b.count - a.count; }) };
    },
    adminCustomerNote: function (d) { var c = S.customers.find(function (x) { return x.id === d.id; }); c.note = String(d.note || ''); save(); return A.adminCustomers(); },
    adminAnalytics: function (d) { return analytics(d.months); },
    seedDemo: function () { S = seed(); save(); return adminData(); },
    clearDemo: function () { S.orders = []; S.customers = []; S.items = []; S.seq = {}; S.hasDemo = false; save(); return adminData(); },
  };
  ['importItems', 'importOrders', 'uploadImage', 'saveLinePay', 'changeAdminPw', 'activateLicense', 'adminSetup'].forEach(function (k) { A[k] = function () { err(NOT_IN_DEMO); }; });

  /* google.script.run 的替身 */
  function runner(o) {
    return {
      withSuccessHandler: function (f) { return runner(Object.assign({}, o, { s: f })); },
      withFailureHandler: function (f) { return runner(Object.assign({}, o, { f: f })); },
      api: function (action, data) {
        setTimeout(function () {
          try {
            var fn = A[action];
            if (!fn) err(NOT_IN_DEMO);
            var out = fn(clone(data || {}));
            o.s && o.s(out === undefined ? null : clone(out));
          } catch (e) { o.f && o.f(e); }
        }, 120);
      },
    };
  }
  window.google = { script: { run: runner({}) } };

  load();
  try { localStorage.setItem('shop_admin', 'demo'); } catch (e) {}
  window.DEMO = {
    boot: function (page) {
      var base = { company: S.settings.COMPANY_NAME, theme: '#24463a', version: '試用版' };
      if (page === 'Shop') {
        var open = !!S.settings.SHOP_OPEN;
        return Object.assign(base, open ? { state: 'open', shop: shopInfo(), items: shopItems(), ship: clone(S.settings.SHIP_METHODS), invoice: !!S.settings.INVOICE_ENABLED,
                                            pay: Object.assign(pay(), { ready: true }) } : { state: 'closed', shop: shopInfo() });
      }
      if (page === 'MyOrder') return Object.assign(base, myOrder(new URLSearchParams(location.search).get('o') || ''));
      return base;
    },
    reset: function () { S = seed(); save(); ['shop_cart', 'shop_orders', 'shop_ship', 'shop_admin_tab', 'shop_ship_sort'].forEach(function (k) { localStorage.removeItem(k); }); },
  };
})();
