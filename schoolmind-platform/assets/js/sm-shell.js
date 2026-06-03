/**
 * SchoolMind workspace shell — tabs, views, KPI animations
 */
(function (global) {
  'use strict';

  function $$(sel, root) {
    return [...(root || document).querySelectorAll(sel)];
  }
  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function animateBars(root) {
    $$(
      '.dot-bar i, .card-bar i, .block-bar i, .goal-card-bar i, .lab-meter i, .meter i',
      root
    ).forEach((i) => {
      const w = i.style.width;
      if (!w) return;
      i.style.width = '0';
      requestAnimationFrame(() => setTimeout(() => (i.style.width = w), 80));
    });
  }

  function init(opts) {
    const viewTitles = opts.viewTitles || {};
    const keymap = opts.keymap || {};
    const onView = opts.onView || null;

    function setView(t) {
      const views = $$('[data-view]');
      if (t && !views.some((v) => v.dataset.view === t)) {
        console.warn('[SMShell] view not found:', t);
        return;
      }
      views.forEach((v) =>
        v.classList.toggle('is-active', v.dataset.view === t)
      );
      $$('.nav-item[data-tab]').forEach((b) =>
        b.classList.toggle('is-active', b.dataset.tab === t)
      );
      const crumb = $('#crumbHere');
      if (crumb) crumb.textContent = viewTitles[t] || t;
      if (onView) onView(t, { animateBars });
      else {
        const active = $(`[data-view="${t}"]`);
        if (active) animateBars(active);
      }
    }

    $$('.nav-item[data-tab]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.preventDefault();
        setView(b.dataset.tab);
      });
    });

    $$('.tab-bar').forEach((tb) => {
      tb.querySelectorAll('.tab').forEach((tab) => {
        tab.addEventListener('click', () => {
          tb.querySelectorAll('.tab').forEach((x) =>
            x.classList.remove('is-active')
          );
          tab.classList.add('is-active');
        });
      });
    });

    $$('.lab-tools, .tool-row').forEach((row) => {
      row.querySelectorAll('.lab-chip, .tool-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          row
            .querySelectorAll('.lab-chip, .tool-chip')
            .forEach((x) => x.classList.remove('is-active'));
          chip.classList.add('is-active');
        });
      });
    });

    $$('.group-h').forEach((h) => {
      h.addEventListener('click', () => {
        h.classList.toggle('collapsed');
        const r = h.nextElementSibling;
        if (r) r.style.display = h.classList.contains('collapsed') ? 'none' : '';
      });
    });

    $$('.row').forEach((r) => {
      r.addEventListener('click', () => {
        $$('.row').forEach((x) => x.classList.remove('is-selected'));
        r.classList.add('is-selected');
        const id = r.dataset.task;
        const detailId = $('#detailId');
        if (id && detailId) detailId.textContent = id;
      });
    });

    addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        ($('#topSearch') || $('.top-search input'))?.focus();
      }
      if (e.target.matches('input, textarea, select')) return;
      if (keymap[e.key]) setView(keymap[e.key]);
    });

    window.addEventListener('load', () => animateBars());
    if (opts.defaultView) setView(opts.defaultView);

    return { setView, animateBars };
  }

  /** Mobile bottom tabs */
  function initMobile(opts) {
    const titles = opts.titles || {};
    const panels = $$('[data-mview]');

    function show(id) {
      if (!panels.some((p) => p.dataset.mview === id)) return;
      panels.forEach((p) =>
        p.classList.toggle('is-active', p.dataset.mview === id)
      );
      $$('.tabbar .tab, .m-tab').forEach((t) =>
        t.classList.toggle('is-active', t.dataset.tab === id)
      );
      const h = $('.m-head-title');
      if (h && titles[id]) h.textContent = titles[id];
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    $$('.tabbar .tab, .m-tab').forEach((b) => {
      b.addEventListener('click', () => show(b.dataset.tab));
    });

    if (opts.defaultTab) show(opts.defaultTab);
    return { show };
  }

  global.SMShell = { init, initMobile, animateBars };
})(typeof window !== 'undefined' ? window : global);
