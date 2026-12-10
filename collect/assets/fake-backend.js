/*
 * 收件系統 — 示範版的假後台
 * 在瀏覽器裡模擬試算表與雲端資料夾，不連任何伺服器，上傳的檔案不會離開你的電腦。
 * 示範資料存在這台電腦的瀏覽器（收件端與後台共用），按「重設示範資料」就還原。
 */
(function () {
  'use strict';

  var STORE = 'apo_collect_demo_v1';
  var URL_UPLOAD = 'upload.html';

  var STORES = [
    ['北區', '台北南京店'], ['北區', '台北信義店'], ['北區', '新竹竹北店'],
    ['中區', '台中公益店'], ['中區', '台中文心店'], ['中區', '彰化員林店'],
    ['南區', '台南永康店'], ['南區', '高雄左營店']
  ];
  var DOCS = ['營運月報', '盤點表', '衛生自主檢查表'];
  var MONTH = '2027-01';

  var NOTICE = [
    '【2027 年 1 月 月報繳交說明】',
    '1. 繳交期限',
    '- 每月 5 日前上傳上個月的資料，本月截止 2/5（五）。',
    '- 逾期未交，區經理會在 LINE 群組提醒。',
    '2. 要交哪些',
    '- 營運月報：營收、來客數、損耗。',
    '- 盤點表：月底最後一天盤點。',
    '- 衛生自主檢查表：每週一次，四週合併成一份。',
    '3. 檔案格式',
    '- PDF 或 Word 都可以，交 Word 系統會自動另存一份 PDF。',
    '- 檔名不用改，系統會自動命名。'
  ].join('\n');

  var TEMPLATE = '{群組} 店長好：\n{學期}月報將於 {截止日} 截止，目前尚未收到：\n{名單}\n\n請點下面網址，選自己的分店上傳，謝謝！\n{網址}';

  function initial() {
    var items = [], n = 0;
    STORES.forEach(function (s) {
      DOCS.forEach(function (d) {
        n++;
        items.push({
          id: MONTH + '-' + String(n).padStart(3, '0'), cat: '月報', group: s[0], owner: s[1], domain: s[0], subject: d,
          label: '1月 ' + d, fileBase: MONTH + '_' + s[1] + '_' + d, note: ''
        });
      });
    });
    // 示範：部分分店已經交了，其中幾份是交 Word、系統自動轉 PDF
    var log = [];
    function add(i, ext, time, by) {
      var it = items[i];
      log.push({id: it.id, ext: ext, time: time, by: by || it.owner, name: it.fileBase + '.' + ext});
    }
    add(0, 'pdf', '02/01 09:12'); add(1, 'docx', '02/01 09:15'); add(1, 'pdf', '02/01 09:15', '自動轉檔');
    add(2, 'pdf', '02/01 09:20');
    add(3, 'pdf', '02/02 14:03'); add(5, 'docx', '02/02 14:10'); add(5, 'pdf', '02/02 14:10', '自動轉檔');
    add(9, 'pdf', '02/02 18:41'); add(10, 'pdf', '02/02 18:44'); add(11, 'pdf', '02/02 18:46');
    add(12, 'docx', '02/03 10:05'); add(12, 'pdf', '02/03 10:05', '自動轉檔');
    add(18, 'pdf', '02/03 21:30');
    return {
      conf: {term: MONTH, termName: '2027 年 1 月', deadline: '2027/02/05', deadlineText: '2/5（五）',
        open: true, passcode: '', template: TEMPLATE, notice: NOTICE},
      items: items, log: log
    };
  }

  var S;
  function load() {
    try { S = JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) { S = null; }
    if (!S || !S.items) S = initial();
  }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) {} }
  load();
  // 示範捷徑：upload.html#台中文心店 直接進入該分店
  if (location.hash.length > 1) {
    try { localStorage.setItem('cp_name', decodeURIComponent(location.hash.slice(1))); } catch (e) {}
  }
  window.addEventListener('storage', function (e) { if (e.key === STORE) load(); });

  window.APO_DEMO_RESET = function () {
    try { localStorage.removeItem(STORE); localStorage.removeItem('cp_name'); localStorage.removeItem('cp_pass'); } catch (e) {}
    try { sessionStorage.removeItem('cp_admin'); } catch (e) {}
    location.reload();
  };

  /* ---------- 共用 ---------- */
  function now() {
    var d = new Date(), p = function (x) { return String(x).padStart(2, '0'); };
    return p(d.getMonth() + 1) + '/' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function filesOf(id) {
    return S.log.filter(function (f) { return f.id === id; }).map(function (f) {
      return {name: f.name, ext: f.ext, url: '#demo-file', time: f.time, by: f.by};
    });
  }
  function view(it) {
    var f = filesOf(it.id);
    return {id: it.id, cat: it.cat, grade: '', domain: it.domain, subject: it.subject, owner: it.owner,
      label: it.label, group: it.group, fileBase: it.fileBase, note: it.note, done: f.length > 0, files: f};
  }
  function stats() {
    var done = S.items.filter(function (it) { return filesOf(it.id).length > 0; }).length;
    return {total: S.items.length, done: done};
  }
  function owners() {
    var o = [];
    S.items.forEach(function (it) { if (o.indexOf(it.owner) < 0) o.push(it.owner); });
    return o;
  }
  function keep(it, ext, by) {
    S.log = S.log.filter(function (f) { return !(f.id === it.id && f.ext === ext); });
    S.log.push({id: it.id, ext: ext, time: now(), by: by, name: it.fileBase + '.' + ext});
    save();
  }
  function extOf(name) { return (String(name).match(/\.([a-z0-9]+)$/i) || [, ''])[1].toLowerCase(); }
  function find(id) {
    for (var i = 0; i < S.items.length; i++) if (S.items[i].id === id) return S.items[i];
    throw Error('找不到這個項目，請重新整理');
  }

  /* ---------- 模擬的伺服器函式 ---------- */
  var API = {
    getPublicInfo: function () {
      return {termName: S.conf.termName, deadline: S.conf.deadlineText, open: S.conf.open, needPass: !!S.conf.passcode,
        owners: owners(), maxMb: 25, notice: S.conf.notice, stats: stats(),
        downloads: [
          {id: 'd1', name: '1_營運月報範本.docx'},
          {id: 'd2', name: '2_盤點表範本.xlsx'},
          {id: 'd3', name: '3_衛生自主檢查表.pdf'}
        ]};
    },
    getMyItems: function (name, pass) {
      if (S.conf.passcode && pass !== S.conf.passcode) throw Error('通關碼錯誤');
      var mine = S.items.filter(function (it) { return it.owner === name; });
      if (!mine.length) throw Error('清單中沒有「' + name + '」的項目，請重新選擇');
      return {name: name, termName: S.conf.termName, deadline: S.conf.deadlineText, open: S.conf.open, items: mine.map(view)};
    },
    upload: function (name, pass, itemId, origName) {
      if (!S.conf.open) throw Error('目前已停止收件，如需補交請聯絡總部');
      var it = find(itemId), ext = extOf(origName);
      if (['pdf', 'doc', 'docx', 'odt'].indexOf(ext) < 0) throw Error('只接受 PDF 或 Word 檔');
      keep(it, ext, name);
      var out = API.getMyItems(name, pass);
      out.needPdf = ext !== 'pdf';
      out.stats = stats();
      return out;
    },
    convertPdf: function (name, pass, itemId) {
      keep(find(itemId), 'pdf', '自動轉檔');
      var out = API.getMyItems(name, pass);
      out.pdf = true;
      return out;
    },
    downloadFile: function (id) {
      var name = {d1: '營運月報範本', d2: '盤點表範本', d3: '衛生自主檢查表'}[id] || '範本';
      var text = '這是示範版的下載檔案。\n正式版會直接下載你放在雲端「下載專區」資料夾裡的「' + name + '」。\n— 阿珀開發 APO';
      return {name: name + '（示範）.txt', mime: 'text/plain;charset=utf-8', b64: btoa(unescape(encodeURIComponent(text)))};
    },
    adminGet: function () {
      var list = S.items.map(view), order = [], groups = {};
      list.forEach(function (v) {
        if (!groups[v.group]) { groups[v.group] = []; order.push(v.group); }
        groups[v.group].push(v);
      });
      var st = stats();
      var c = S.conf;
      return {
        conf: {term: c.term, termName: c.termName, deadline: c.deadline, deadlineText: c.deadlineText,
          open: c.open, passcode: c.passcode, template: c.template, notice: c.notice},
        downloads: API.getPublicInfo().downloads,
        dlFolderUrl: '#demo-folder',
        groups: order.map(function (g) {
          var its = groups[g];
          return {name: g, total: its.length, done: its.filter(function (v) { return v.done; }).length, items: its};
        }),
        total: st.total, done: st.done,
        url: new URL(URL_UPLOAD, location.href).href, sheetUrl: '#demo-sheet', folderUrl: '#demo-folder'
      };
    },
    adminSaveConf: function (key, d) {
      var c = S.conf;
      c.open = !!d.open; c.passcode = String(d.passcode || '').trim();
      c.template = String(d.template || '').trim() || TEMPLATE; c.notice = String(d.notice || '').trim();
      var dl = String(d.deadline || '').trim().replace(/-/g, '/');
      if (dl) {
        c.deadline = dl;
        var dt = new Date(dl.replace(/\//g, '-') + 'T00:00:00');
        c.deadlineText = (dt.getMonth() + 1) + '/' + dt.getDate() + '（' + '日一二三四五六'.charAt(dt.getDay()) + '）';
      }
      save();
      return API.adminGet();
    },
    adminUpload: function (key, itemId, origName) {
      var it = find(itemId), ext = extOf(origName);
      if (['pdf', 'doc', 'docx', 'odt'].indexOf(ext) < 0) throw Error('只接受 PDF 或 Word 檔');
      keep(it, ext, '管理員代傳');
      if (ext !== 'pdf') keep(it, 'pdf', '自動轉檔');
      var out = API.adminGet();
      if (ext !== 'pdf') out.pdf = true;
      return out;
    }
  };
  var DELAY = {upload: 900, adminUpload: 1400, convertPdf: 1800, downloadFile: 500};

  function runner() {
    var ok = function () {}, fail = function () {};
    var r = {
      withSuccessHandler: function (f) { ok = f; return r; },
      withFailureHandler: function (f) { fail = f; return r; }
    };
    Object.keys(API).forEach(function (fn) {
      r[fn] = function () {
        var args = arguments;
        setTimeout(function () {
          var res;
          try { res = API[fn].apply(null, args); } catch (e) { fail(e); return; }
          ok(JSON.parse(JSON.stringify(res)));
        }, DELAY[fn] || 250);
      };
    });
    return r;
  }
  window.google = {script: {}};
  Object.defineProperty(window.google.script, 'run', {get: runner});

  /* 示範版：雲端資料夾、試算表、檔案連結改成說明 */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#demo-"]');
    if (!a) return;
    e.preventDefault();
    var what = a.getAttribute('href');
    alert(what === '#demo-file' ? '示範版不保存檔案。正式版點這裡會直接打開雲端上的檔案。'
      : what === '#demo-sheet' ? '示範版沒有試算表。正式版會打開你的 Google 試算表（應交清單、繳交紀錄、設定）。'
      : '示範版沒有雲端資料夾。正式版會打開你的 Google 雲端資料夾，檔案已依規則命名、PDF 和 Word 分兩區。');
  }, true);
})();
