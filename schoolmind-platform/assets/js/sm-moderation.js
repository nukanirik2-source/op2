/* ════════════════════════════════════════════════════════════════
   SchoolMind · sm-moderation.js
   Role-gated moderation console for admin/team.html (Audit log view).

   Adds real, working moderator capabilities on top of the static demo:
   • Quick-action logger (warn / mute / ban / escalate / note / promote /
     resolve) with PER-ROLE permission gating.
   • Live audit log: new actions are timestamped, prepended, and persisted
     to localStorage (last 200), surviving reloads.
   • Working "Экспорт CSV" button (downloads the current log).
   • Text filter + category tabs (Все / Роли / Доступы / Баны).

   No dependencies. Safe to load on any page — it no-ops if the audit
   markup isn't present. All user input is HTML-escaped.
   ════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else { fn(); }
  }

  ready(function () {
    var log = document.getElementById('auditLog');
    var console_ = document.getElementById('modConsole');
    if (!log || !console_) return;   // not the audit page → do nothing

    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

    function esc(s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    function toast(msg, type) {
      if (typeof window.toast === 'function') { window.toast(msg, type || 'ok'); return; }
      try { console.log('[mod]', msg); } catch (e) {}
    }

    /* ---- action catalogue ---- */
    var ACTIONS = {
      warn:     { label: 'Предупреждение',   level: 'warn', cat: 'ban',    verb: 'вынес(ла) предупреждение', target: true },
      mute:     { label: 'Мут · 1 час',      level: 'warn', cat: 'ban',    verb: 'выдал(а) мут (1ч)',        target: true },
      ban:      { label: 'Бан',              level: 'err',  cat: 'ban',    verb: 'забанил(а)',               target: true },
      escalate: { label: 'Эскалация наверх', level: 'info', cat: 'role',   verb: 'эскалировал(а) дело',      target: true },
      note:     { label: 'Заметка',          level: 'info', cat: 'access', verb: 'оставил(а) заметку по',    target: false },
      resolve:  { label: 'Закрыть инцидент', level: 'ok',   cat: 'ban',    verb: 'закрыл(а) инцидент',       target: true },
      promote:  { label: 'Повысить роль',    level: 'ok',   cat: 'role',   verb: 'повысил(а) роль',          target: true }
    };
    var PERMS = {
      junior: ['warn', 'note', 'escalate'],
      helper: ['warn', 'mute', 'note', 'escalate'],
      middle: ['warn', 'mute', 'ban', 'escalate', 'note', 'resolve'],
      full:   ['warn', 'mute', 'ban', 'escalate', 'note', 'resolve', 'promote']
    };
    var ROLE_LABEL = { full: 'full mod', middle: 'middle', helper: 'helper', junior: 'junior' };

    var roleSel = $('#modRole'), actionSel = $('#modAction'), permsEl = $('#modPerms');
    var targetEl = $('#modTarget'), reasonEl = $('#modReason'), submitBtn = $('#modSubmit');
    var filterEl = $('#modFilter'), countEl = $('#modCount');

    /* ---- populate actions for current role ---- */
    function refreshActions() {
      var role = roleSel.value;
      var allowed = PERMS[role] || [];
      actionSel.innerHTML = allowed.map(function (k) {
        return '<option value="' + k + '">' + ACTIONS[k].label + '</option>';
      }).join('');
      permsEl.textContent = '· может: ' + allowed.length + ' действий';
    }
    roleSel.addEventListener('change', refreshActions);
    refreshActions();

    /* ---- persistence ---- */
    var KEY = 'sm_audit_v1';
    function load() {
      try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; }
    }
    function save(arr) {
      try { localStorage.setItem(KEY, JSON.stringify(arr.slice(0, 200))); } catch (e) {}
    }

    function now() {
      var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
      return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
    }

    function rowHtml(e) {
      var msg = '<b>Вы</b> ' + esc(e.verb) +
        (e.target ? ' <span class="acc">' + esc(e.target) + '</span>' : '') +
        (e.reason ? ' · ' + esc(e.reason) : '');
      return '<div class="audit-row" data-cat="' + e.cat + '" data-live="1">' +
        '<span class="ts">' + esc(e.ts) + '</span>' +
        '<span class="lvl ' + e.level + '">' + e.level + '</span>' +
        '<span class="msg">' + msg + '</span>' +
        '<span class="actor">' + esc(e.roleLabel) + '</span></div>';
    }

    /* ---- tag the seeded static rows with a category for filtering ---- */
    function categorize(text) {
      var t = text.toLowerCase();
      if (/мут|бан|блок|предупрежд|удалил|спам|инцидент|жалоб/.test(t)) return 'ban';
      if (/повыс|пониз|mentor|джун|→ middle|helper →|роль|приня/.test(t)) return 'role';
      return 'access';
    }
    $$('.audit-row', log).forEach(function (row) {
      if (!row.getAttribute('data-cat')) {
        row.setAttribute('data-cat', categorize(row.textContent || ''));
      }
    });

    /* ---- render persisted entries on top of the seed ---- */
    (function renderStored() {
      var stored = load();
      // oldest first so that prepending each keeps newest at the very top
      for (var i = stored.length - 1; i >= 0; i--) {
        var tmp = document.createElement('div');
        tmp.innerHTML = rowHtml(stored[i]);
        log.insertBefore(tmp.firstChild, log.firstChild);
      }
    })();

    /* ---- submit a new action ---- */
    function submit() {
      var role = roleSel.value;
      var action = actionSel.value;
      var def = ACTIONS[action];
      if (!def) return;
      if ((PERMS[role] || []).indexOf(action) === -1) {
        toast('Роль ' + (ROLE_LABEL[role] || role) + ' не может выполнять «' + def.label + '»', 'err');
        return;
      }
      var target = (targetEl.value || '').trim();
      if (def.target && !target) {
        toast('Укажите цель (@логин или #чат)', 'warn');
        targetEl.focus();
        return;
      }
      var entry = {
        ts: now(), level: def.level, cat: def.cat, verb: def.verb,
        target: def.target ? target : '', reason: (reasonEl.value || '').trim(),
        roleLabel: ROLE_LABEL[role] || role
      };
      var tmp = document.createElement('div');
      tmp.innerHTML = rowHtml(entry);
      var node = tmp.firstChild;
      log.insertBefore(node, log.firstChild);
      node.style.animation = 'none';
      node.style.background = 'rgba(94,106,210,.10)';
      setTimeout(function () { node.style.transition = 'background .8s'; node.style.background = ''; }, 30);

      var stored = load(); stored.unshift(entry); save(stored);
      toast(def.label + ' записано в audit log', def.level === 'err' ? 'err' : 'ok');
      targetEl.value = ''; reasonEl.value = '';
      applyFilter();
    }
    submitBtn.addEventListener('click', submit);
    reasonEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
    targetEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });

    /* ---- filtering (text + category tabs) ---- */
    var state = { q: '', cat: 'all' };
    function applyFilter() {
      var rows = $$('.audit-row', log), shown = 0;
      rows.forEach(function (r) {
        var okCat = state.cat === 'all' || r.getAttribute('data-cat') === state.cat;
        var okText = !state.q || (r.textContent || '').toLowerCase().indexOf(state.q) !== -1;
        var vis = okCat && okText;
        r.style.display = vis ? '' : 'none';
        if (vis) shown++;
      });
      if (countEl) countEl.textContent = shown + ' / ' + rows.length + ' событий';
    }
    if (filterEl) filterEl.addEventListener('input', function () {
      state.q = (filterEl.value || '').toLowerCase().trim(); applyFilter();
    });
    $$('[data-view="audit"] .tab[data-cat]').forEach(function (tab) {
      tab.addEventListener('click', function () {
        $$('[data-view="audit"] .tab[data-cat]').forEach(function (t) { t.classList.remove('is-active'); });
        tab.classList.add('is-active');
        state.cat = tab.getAttribute('data-cat') || 'all';
        applyFilter();
      });
    });

    /* ---- CSV export ---- */
    function exportCsv() {
      var rows = $$('.audit-row', log).filter(function (r) { return r.style.display !== 'none'; });
      var lines = [['time', 'level', 'message', 'actor'].join(',')];
      rows.forEach(function (r) {
        var cell = function (sel) {
          var el = r.querySelector(sel);
          return '"' + ((el ? el.textContent : '') || '').replace(/"/g, '""').trim() + '"';
        };
        lines.push([cell('.ts'), cell('.lvl'), cell('.msg'), cell('.actor')].join(','));
      });
      var csv = '﻿' + lines.join('\r\n');   // BOM for Excel/Cyrillic
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      var d = new Date();
      a.href = url;
      a.download = 'schoolmind-audit-' + d.getFullYear() +
        ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '.csv';
      document.body.appendChild(a); a.click();
      setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 100);
      toast('Экспортировано ' + rows.length + ' событий', 'ok');
    }
    var exportBtn = document.getElementById('auditExport');
    if (exportBtn) exportBtn.addEventListener('click', exportCsv);

    applyFilter();
  });
})();
