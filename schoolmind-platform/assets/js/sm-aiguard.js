/* ════════════════════════════════════════════════════════════════
   SchoolMind · sm-aiguard.js  ·  Admin → AI Guard (team.html)
   ────────────────────────────────────────────────────────────────
   Turns the static AI Guard view into a working tool:
   • Toggle rules on/off (live "правил включено N/22" counter).
   • "Изменить" → per-rule sensitivity slider.
   • Working inner tabs: Правила / Логи / Тесты.
   • Тесты: type a message → it's run through the ENABLED rules
     (heuristics) → verdict (чисто / помечено / заблокировано) + which
     rules fired. Each test is written to the live log.
   • "Применить" persists the rule config to localStorage.
   • Add custom keyword rules.
   No deps; self-contained; no-ops if the AI Guard view is absent.
   ════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function ready(fn){ if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',fn); else fn(); }

  ready(function () {
    var view = document.querySelector('[data-view="ai-guard"]');
    if (!view) return;
    var page = view.querySelector('.main-scroll .page');
    var bar  = view.querySelector('.main-bar');
    if (!page || !bar) return;

    function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
    function toast(m,t){ if(typeof window.toast==='function') window.toast(m,t||'ok'); }

    var TOTAL_AVAILABLE = 22;
    var DEFAULT_RULES = [
      { id:'prof',  name:'Профанити (RU + KZ)',                 meta:'claude-3.5-sonnet · prompt v4', on:true,  sev:'block', sens:80 },
      { id:'spam',  name:'Spam · повторяющиеся ссылки',          meta:'heuristic + LLM verify',        on:true,  sev:'flag',  sens:65 },
      { id:'phish', name:'Phishing · клоны доменов',             meta:'domain-similarity + claude',    on:true,  sev:'block', sens:75 },
      { id:'bully', name:'Bullying · детект травли',             meta:'prompt v3 · казахстанский контекст', on:true, sev:'block', sens:70 },
      { id:'pii',   name:'PII · паспорта/телефоны',              meta:'regex + LLM · готовится',       on:false, sev:'flag',  sens:60 }
    ];
    var STORE='sm_aiguard_v1';
    var rules = load();
    function load(){ try{ var s=JSON.parse(localStorage.getItem(STORE)); if(s&&s.length) return s; }catch(e){} return DEFAULT_RULES.map(function(r){return Object.assign({},r);}); }
    function persist(){ try{ localStorage.setItem(STORE, JSON.stringify(rules)); }catch(e){} }

    /* heuristic detectors for the tester */
    var BAD = ['дурак','идиот','тупой','лох','ненавижу','заткнись','ұят','ақымақ'];
    function detect(text, r){
      var t=(text||'').toLowerCase();
      switch(r.id){
        case 'prof': return BAD.some(function(w){return t.indexOf(w)>-1;});
        case 'spam': return ((t.match(/https?:\/\//g)||[]).length>=2) || /t\.me\//.test(t) || /(беспл|free|промокод|казино|ставк)/.test(t);
        case 'phish': return /(парол|логин|войдите|подтвердите аккаунт|verify|\.xyz|\.top|bit\.ly)/.test(t);
        case 'bully': return /(никто тебя|ты неудачник|убей|позор класса|все смеются)/.test(t) || (BAD.filter(function(w){return t.indexOf(w)>-1;}).length>=2);
        case 'pii': return /(\+7\d{10})|(\b\d{3}[\s-]?\d{2}[\s-]?\d{2}\b)|(\b\d{12}\b)/.test(text||'');
        default: return (r.keywords||[]).some(function(w){return w && t.indexOf(w.toLowerCase())>-1;});
      }
    }

    /* ---------- CSS ---------- */
    if(!document.getElementById('sm-aiguard-css')){
      var st=document.createElement('style'); st.id='sm-aiguard-css';
      st.textContent=[
        '.aig-panel{display:none}.aig-panel.on{display:block}',
        '.aig-rule .pill{cursor:pointer;user-select:none}',
        '.aig-edit{margin:2px 0 6px;padding:11px 13px;border:1px solid var(--line);border-radius:9px;background:var(--bg-1);display:none}',
        '.aig-edit.on{display:block}',
        '.aig-edit label{font-size:11px;color:var(--text-3);display:flex;align-items:center;gap:10px}',
        '.aig-edit input[type=range]{flex:1;accent-color:var(--accent)}',
        '.aig-edit .v{font-family:JetBrains Mono,monospace;color:var(--text);min-width:40px;text-align:right}',
        '.aig-add{display:flex;gap:8px;margin-top:12px}',
        '.aig-in{flex:1;background:var(--bg-2);border:1px solid var(--line-2,var(--line));color:var(--text);font:inherit;font-size:12.5px;padding:8px 11px;border-radius:8px;outline:none}',
        '.aig-in:focus{border-color:var(--accent)}',
        '.aig-btn{background:var(--accent);color:#fff;border:none;font:inherit;font-weight:600;font-size:12.5px;padding:8px 15px;border-radius:8px;cursor:pointer}',
        '.aig-btn:hover{filter:brightness(1.1)}',
        '.aig-btn.ghost{background:var(--bg-2);color:var(--text-2);border:1px solid var(--line-2,var(--line))}',
        '.aig-verdict{margin-top:14px;border:1px solid var(--line);border-radius:10px;padding:14px;background:var(--bg-1)}',
        '.aig-badge{display:inline-flex;align-items:center;gap:6px;padding:4px 12px;border-radius:50px;font-weight:700;font-size:12px}',
        '.aig-badge.clean{background:rgba(86,212,168,.14);color:var(--mint)}',
        '.aig-badge.flag{background:rgba(233,179,65,.14);color:var(--gold)}',
        '.aig-badge.block{background:rgba(247,98,104,.14);color:var(--rose)}',
        '.aig-hit{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--text-2);margin-top:8px}',
        '.aig-hit .dot{width:7px;height:7px;border-radius:50%}',
        '.aig-log{display:flex;flex-direction:column;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--bg-1)}',
        '.aig-logrow{display:grid;grid-template-columns:62px auto 1fr;gap:12px;align-items:center;padding:9px 14px;border-bottom:1px solid var(--line);font-size:12px}',
        '.aig-logrow .ts{font-family:JetBrains Mono,monospace;color:var(--text-4);font-size:11px}',
        '.aig-tag{font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;padding:1px 7px;border-radius:4px}',
        '.aig-tag.clean{background:rgba(86,212,168,.14);color:var(--mint)}.aig-tag.flag{background:rgba(233,179,65,.14);color:var(--gold)}.aig-tag.block{background:rgba(247,98,104,.14);color:var(--rose)}',
        '.aig-logrow .msg{color:var(--text-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      ].join('');
      document.head.appendChild(st);
    }

    /* ---------- rules list (re-rendered from model) ---------- */
    var rulesBox = Array.prototype.find.call(page.children, function(d){ return d.querySelector && d.querySelector('.member'); });
    if(!rulesBox){ rulesBox=document.createElement('div'); rulesBox.style.cssText='display:flex;flex-direction:column;gap:8px'; page.appendChild(rulesBox); }
    rulesBox.classList.add('aig-rules');

    function ruleRow(r){
      var pill = r.on ? '<span class="pill online" data-act="toggle">включено</span>'
                      : '<span class="pill offline" data-act="toggle">выключено</span>';
      var avoff = r.on ? '' : ' offline';
      return '<div class="member aig-rule" data-id="'+r.id+'" style="grid-template-columns:auto 1fr auto auto">'+
        '<div class="member-av'+avoff+'" style="--av1:#7170ff;--av2:#5e6ad2;font-size:13px">⌬</div>'+
        '<div class="member-info"><div class="member-name">'+esc(r.name)+'</div><div class="member-handle">'+esc(r.meta||'')+'</div></div>'+
        pill+
        '<label class="filter-btn" data-act="edit">Изменить</label>'+
      '</div>'+
      '<div class="aig-edit" data-edit="'+r.id+'">'+
        '<label>Чувствительность <input type="range" min="0" max="100" value="'+(r.sens||60)+'" data-act="sens"><span class="v">'+(r.sens||60)+'%</span></label>'+
      '</div>';
    }
    function renderRules(){
      rulesBox.innerHTML = rules.map(ruleRow).join('');
      bindRules();
      updateKpi();
    }
    function updateKpi(){
      var n = rules.filter(function(r){return r.on;}).length;
      var kpi = page.querySelector('.kpi-num');
      if(kpi) kpi.textContent = n;
      var meta = kpi && kpi.parentElement.querySelector('.kpi-meta');
      if(meta) meta.textContent = 'из '+TOTAL_AVAILABLE+' доступных';
    }
    function bindRules(){
      rulesBox.querySelectorAll('.aig-rule').forEach(function(row){
        var id=row.dataset.id, r=rules.filter(function(x){return x.id===id;})[0];
        row.querySelector('[data-act="toggle"]').addEventListener('click',function(){
          r.on=!r.on; renderRules(); toast((r.on?'✓ Включено: ':'○ Выключено: ')+r.name, r.on?'ok':'warn');
        });
        row.querySelector('[data-act="edit"]').addEventListener('click',function(){
          var ed=rulesBox.querySelector('.aig-edit[data-edit="'+id+'"]'); ed.classList.toggle('on');
        });
        var ed=rulesBox.querySelector('.aig-edit[data-edit="'+id+'"]');
        if(ed){ var rng=ed.querySelector('[data-act="sens"]'), v=ed.querySelector('.v');
          rng.addEventListener('input',function(){ r.sens=+rng.value; v.textContent=rng.value+'%'; }); }
      });
    }

    /* add-custom-rule control */
    var add=document.createElement('div'); add.className='aig-add';
    add.innerHTML='<input class="aig-in" placeholder="Новое правило: слова через запятую (напр. розыгрыш, дешево)" id="aigAddIn"><button class="aig-btn" id="aigAddBtn">+ Добавить правило</button>';
    rulesBox.parentNode.insertBefore(add, rulesBox.nextSibling);
    add.querySelector('#aigAddBtn').addEventListener('click',function(){
      var inp=add.querySelector('#aigAddIn'), val=(inp.value||'').trim(); if(!val) return;
      var kws=val.split(',').map(function(s){return s.trim();}).filter(Boolean);
      rules.push({ id:'custom'+Date.now(), name:'Кастомное · '+kws.slice(0,2).join(', '), meta:'keywords: '+kws.join(', '), on:true, sev:'flag', sens:60, keywords:kws });
      inp.value=''; renderRules(); toast('✓ Правило добавлено','ok');
    });

    /* ---------- panels: wrap rules as Правила; build Логи & Тесты ---------- */
    var scroll = view.querySelector('.main-scroll');
    var rulesPanel = page;                 // existing page = Правила
    rulesPanel.classList.add('aig-panel','on');

    var logsPanel=document.createElement('div'); logsPanel.className='aig-panel'; logsPanel.innerHTML=
      '<div class="page"><h2 class="page-h2">Логи <em>AI Guard</em></h2><p class="page-sub">Последние решения фильтра в реальном времени · тесты тоже сюда пишутся.</p><div class="aig-log" id="aigLog"></div></div>';
    var testsPanel=document.createElement('div'); testsPanel.className='aig-panel'; testsPanel.innerHTML=
      '<div class="page"><h2 class="page-h2">Тесты <em>фильтра</em></h2><p class="page-sub">Введите сообщение — оно пройдёт через включённые правила, как настоящее.</p>'+
      '<textarea class="aig-in" id="aigTestIn" rows="3" style="width:100%;resize:vertical;font-family:inherit" placeholder="Напр.: Бесплатные баллы ЕНТ! Переходи t.me/promo и введи пароль"></textarea>'+
      '<div style="display:flex;gap:8px;margin-top:10px"><button class="aig-btn" id="aigRun">▶ Проверить</button>'+
      '<button class="aig-btn ghost" id="aigSample1">Пример: спам</button>'+
      '<button class="aig-btn ghost" id="aigSample2">Пример: травля</button></div>'+
      '<div id="aigVerdict"></div></div>';
    scroll.appendChild(logsPanel); scroll.appendChild(testsPanel);

    /* ---------- inner tab switching ---------- */
    var tabs = bar.querySelectorAll('.tab');
    var panels=[rulesPanel,logsPanel,testsPanel];
    tabs.forEach(function(tab,i){
      tab.addEventListener('click',function(){
        tabs.forEach(function(t){t.classList.remove('is-active');}); tab.classList.add('is-active');
        panels.forEach(function(p,j){ p.classList.toggle('on', i===j); });
      });
    });

    /* ---------- Apply ---------- */
    var applyBtn = bar.querySelector('.btn-primary');
    if(applyBtn) applyBtn.addEventListener('click',function(){ persist(); toast('✓ Конфигурация AI Guard применена ('+rules.filter(function(r){return r.on;}).length+' правил)','ok'); });

    /* ---------- Logs ---------- */
    var logs=[
      {ts:'14:42:18',v:'block',msg:'«…» · Phishing · клон домена schoolmind.kz.top'},
      {ts:'14:39:02',v:'flag', msg:'«…» · Spam · 3 одинаковые ссылки t.me'},
      {ts:'14:35:51',v:'clean',msg:'«когда контрольная по алгебре?» · чисто'},
      {ts:'14:31:24',v:'block',msg:'«…» · Профанити (RU+KZ)'}
    ];
    function renderLogs(){
      $log().innerHTML = logs.slice(0,40).map(function(l){
        return '<div class="aig-logrow"><span class="ts">'+esc(l.ts)+'</span><span class="aig-tag '+l.v+'">'+(l.v==='block'?'блок':l.v==='flag'?'флаг':'ок')+'</span><span class="msg">'+esc(l.msg)+'</span></div>';
      }).join('');
    }
    function $log(){ return logsPanel.querySelector('#aigLog'); }
    function nowTs(){ var d=new Date(),p=function(n){return(n<10?'0':'')+n;}; return p(d.getHours())+':'+p(d.getMinutes())+':'+p(d.getSeconds()); }

    /* ---------- Tester ---------- */
    function run(text){
      var enabled=rules.filter(function(r){return r.on;});
      var hits=enabled.filter(function(r){return detect(text,r);});
      var verdict = hits.some(function(h){return h.sev==='block';}) ? 'block'
                   : hits.length ? 'flag' : 'clean';
      var vEl=testsPanel.querySelector('#aigVerdict');
      var label = verdict==='block'?'⛔ Заблокировано':verdict==='flag'?'⚑ Помечено на модерацию':'✓ Чисто — пропущено';
      vEl.innerHTML='<div class="aig-verdict"><span class="aig-badge '+verdict+'">'+label+'</span>'+
        (hits.length? hits.map(function(h){var c=h.sev==='block'?'var(--rose)':'var(--gold)';return '<div class="aig-hit"><span class="dot" style="background:'+c+'"></span>сработало: <b style="color:var(--text)">'+esc(h.name)+'</b> · чувств. '+(h.sens||60)+'%</div>';}).join('')
          : '<div class="aig-hit"><span class="dot" style="background:var(--mint)"></span>ни одно из '+enabled.length+' включённых правил не сработало</div>')+
        '</div>';
      logs.unshift({ts:nowTs(), v:verdict, msg:'ТЕСТ: «'+text.slice(0,48)+(text.length>48?'…':'')+'» · '+(hits.length?hits.map(function(h){return h.name.split(' ')[0];}).join(', '):'чисто')});
      renderLogs();
      toast(verdict==='block'?'⛔ Сообщение заблокировано':verdict==='flag'?'⚑ Помечено на модерацию':'✓ Сообщение чистое', verdict==='block'?'err':verdict==='flag'?'warn':'ok');
    }
    testsPanel.querySelector('#aigRun').addEventListener('click',function(){
      var v=(testsPanel.querySelector('#aigTestIn').value||'').trim(); if(!v){toast('Введите текст для проверки','warn');return;} run(v);
    });
    testsPanel.querySelector('#aigSample1').addEventListener('click',function(){ var i=testsPanel.querySelector('#aigTestIn'); i.value='Бесплатные баллы ЕНТ!! Переходи t.me/promo и https://schoolmind.kz.top — введи пароль'; });
    testsPanel.querySelector('#aigSample2').addEventListener('click',function(){ var i=testsPanel.querySelector('#aigTestIn'); i.value='ты тупой неудачник, никто тебя не любит, позор класса'; });

    renderRules();
    renderLogs();
  });
})();
