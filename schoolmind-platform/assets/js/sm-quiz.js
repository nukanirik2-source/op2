/* ════════════════════════════════════════════════════════════════
   SchoolMind · sm-quiz.js  ·  Student → ЕНТ practice (student/app.html)
   ────────────────────────────────────────────────────────────────
   An interactive Mock-ЕНТ quiz: real multiple-choice questions across
   subjects, instant feedback + explanation, scoring, per-subject
   breakdown, and best-score persistence (localStorage).
   Usage: SMQuiz.render({ root: '#entQuizRoot', toast });
   ════════════════════════════════════════════════════════════════ */
window.SMQuiz = (function () {
  'use strict';
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}

  var BANK = [
    { subj:'Математика', q:'Производная функции f(x) = x²?', opts:['x','2x','x²/2','2'], a:1, ex:'(xⁿ)′ = n·xⁿ⁻¹, значит (x²)′ = 2x.' },
    { subj:'Математика', q:'Решите уравнение 2x + 6 = 0', opts:['x = −3','x = 3','x = −6','x = 6'], a:0, ex:'2x = −6 → x = −3.' },
    { subj:'Математика', q:'Чему равен sin(30°)?', opts:['0','0,5','1','√3/2'], a:1, ex:'sin(30°) = 1/2 = 0,5 — табличное значение.' },
    { subj:'Физика', q:'Закон Ома для участка цепи: I = ?', opts:['U·R','U / R','R / U','U + R'], a:1, ex:'Сила тока I = U/R (напряжение делить на сопротивление).' },
    { subj:'История Казахстана', q:'В каком году Казахстан обрёл независимость?', opts:['1986','1991','1995','2001'], a:1, ex:'16 декабря 1991 года была принята Конституционная независимость РК.' },
    { subj:'История Казахстана', q:'Кто возглавил восстание 1916 года в Семиречье?', opts:['Амангельды Иманов','Кенесары Касымов','Абылай хан','Райымбек батыр'], a:0, ex:'Амангельды Иманов — один из руководителей восстания 1916 года.' },
    { subj:'Қазақ тілі', q:'«Кітап» сөзінің көпше түрі қандай?', opts:['кітап','кітаптар','кітапты','кітапқа'], a:1, ex:'Көптік жалғау -тар: кітап + тар = кітаптар.' },
    { subj:'Биология', q:'В каком органоиде клетки идёт фотосинтез?', opts:['Митохондрия','Хлоропласт','Ядро','Рибосома'], a:1, ex:'Фотосинтез происходит в хлоропластах (содержат хлорофилл).' },
    { subj:'География', q:'Самое большое государство мира по площади?', opts:['Канада','Китай','Россия','США'], a:2, ex:'Россия — ≈17,1 млн км², крупнейшая по площади.' },
    { subj:'Математика', q:'Чему равен log₂(8)?', opts:['2','3','4','8'], a:1, ex:'2³ = 8, значит log₂(8) = 3.' }
  ];
  var N = 6, STORE='sm_quiz_best';

  function injectCss(){
    if(document.getElementById('sm-quiz-css'))return;
    var s=document.createElement('style');s.id='sm-quiz-css';
    s.textContent=[
      '.qz-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px}',
      '.qz-prog{height:6px;background:var(--bg-3);border-radius:50px;overflow:hidden;flex:1;min-width:120px}',
      '.qz-prog i{display:block;height:100%;background:linear-gradient(90deg,#7170ff,#a874ce,#fc7eb6);transition:width .4s}',
      '.qz-meta{font-size:11.5px;color:var(--text-4);font-family:JetBrains Mono,monospace;white-space:nowrap}',
      '.qz-subj{display:inline-block;font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--accent-2,#8a93e6);margin-bottom:8px}',
      '.qz-q{font-size:16px;font-weight:600;color:var(--text);line-height:1.4;margin-bottom:14px}',
      '.qz-opts{display:flex;flex-direction:column;gap:9px}',
      '.qz-opt{display:flex;align-items:center;gap:11px;text-align:left;border:1px solid var(--line-2,var(--line));background:var(--bg-2);color:var(--text-2);font:inherit;font-size:13.5px;padding:12px 14px;border-radius:11px;cursor:pointer;transition:.14s}',
      '.qz-opt:hover:not(:disabled){border-color:var(--accent);color:var(--text);transform:translateX(2px)}',
      '.qz-opt .k{width:24px;height:24px;flex:none;border-radius:7px;background:var(--bg-4);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;font-family:JetBrains Mono,monospace}',
      '.qz-opt.correct{border-color:var(--mint);background:rgba(86,212,168,.12);color:var(--text)}',
      '.qz-opt.correct .k{background:var(--mint);color:#04130d}',
      '.qz-opt.wrong{border-color:var(--rose);background:rgba(247,98,104,.12)}',
      '.qz-opt.wrong .k{background:var(--rose);color:#1a0406}',
      '.qz-opt:disabled{cursor:default}',
      '.qz-ex{margin-top:13px;padding:11px 14px;border-left:3px solid var(--accent);background:var(--accent-soft,rgba(94,106,210,.1));border-radius:0 9px 9px 0;font-size:12.5px;color:var(--text-2);line-height:1.5;display:none}',
      '.qz-ex.on{display:block}',
      '.qz-foot{display:flex;justify-content:flex-end;margin-top:14px}',
      '.qz-btn{background:var(--accent);color:#fff;border:none;font:inherit;font-weight:600;font-size:13px;padding:10px 20px;border-radius:9px;cursor:pointer;transition:.15s}',
      '.qz-btn:hover{filter:brightness(1.1)}.qz-btn.ghost{background:var(--bg-2);color:var(--text-2);border:1px solid var(--line-2,var(--line))}',
      '.qz-res{text-align:center;padding:14px 0}',
      '.qz-score{font-size:46px;font-weight:800;font-family:JetBrains Mono,monospace;letter-spacing:-.02em}',
      '.qz-bars{display:flex;flex-direction:column;gap:8px;margin:16px 0;text-align:left}',
      '.qz-brow{display:grid;grid-template-columns:130px 1fr 40px;gap:10px;align-items:center;font-size:12px;color:var(--text-3)}',
      '.qz-btrack{height:8px;background:var(--bg-3);border-radius:50px;overflow:hidden}',
      '.qz-bfill{height:100%;border-radius:50px}'
    ].join('');document.head.appendChild(s);
  }

  function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}

  function render(opts){
    injectCss();
    var root=typeof opts.root==='string'?document.querySelector(opts.root):opts.root; if(!root)return;
    var toast=opts.toast||function(){};
    var quiz, st;

    function best(){try{return +localStorage.getItem(STORE)||0;}catch(e){return 0;}}
    function setBest(v){try{if(v>best())localStorage.setItem(STORE,v);}catch(e){}}

    function intro(){
      root.innerHTML='<div class="qz-res"><div style="font-size:34px">🎯</div>'+
        '<h3 style="margin:8px 0 4px;color:var(--text);font-size:18px">Mock-ЕНТ · быстрый тест</h3>'+
        '<p style="color:var(--text-3);font-size:13px;max-width:420px;margin:0 auto 6px">'+N+' вопросов из разных предметов с мгновенной проверкой и разбором. Лучший результат: <b style="color:var(--text);font-family:JetBrains Mono,monospace">'+best()+'/'+N+'</b></p>'+
        '<div class="qz-foot" style="justify-content:center;margin-top:14px"><button class="qz-btn" data-act="start">▶ Начать тест</button></div></div>';
      root.querySelector('[data-act="start"]').addEventListener('click',start);
    }

    function start(){
      quiz=shuffle(BANK).slice(0,N);
      st={i:0,score:0,answered:false,bySubj:{}};
      step();
    }

    function step(){
      var q=quiz[st.i];
      root.innerHTML=
        '<div class="qz-head"><div class="qz-prog"><i style="width:'+(st.i/N*100)+'%"></i></div>'+
        '<span class="qz-meta">Вопрос '+(st.i+1)+' / '+N+' · ✓ '+st.score+'</span></div>'+
        '<div class="qz-subj">'+esc(q.subj)+'</div>'+
        '<div class="qz-q">'+esc(q.q)+'</div>'+
        '<div class="qz-opts">'+q.opts.map(function(o,idx){
          return '<button class="qz-opt" data-i="'+idx+'"><span class="k">'+'АБВГ'[idx]+'</span>'+esc(o)+'</button>';
        }).join('')+'</div>'+
        '<div class="qz-ex" id="qzEx"></div>'+
        '<div class="qz-foot"><button class="qz-btn" id="qzNext" style="display:none">'+(st.i<N-1?'Дальше →':'Результат →')+'</button></div>';
      st.answered=false;
      root.querySelectorAll('.qz-opt').forEach(function(b){ b.addEventListener('click',function(){ pick(+b.dataset.i,b); }); });
      root.querySelector('#qzNext').addEventListener('click',next);
    }

    function pick(idx,btn){
      if(st.answered)return; st.answered=true;
      var q=quiz[st.i];
      var opts=root.querySelectorAll('.qz-opt');
      opts.forEach(function(b){ b.disabled=true; });
      st.bySubj[q.subj]=st.bySubj[q.subj]||{ok:0,n:0}; st.bySubj[q.subj].n++;
      if(idx===q.a){ btn.classList.add('correct'); st.score++; st.bySubj[q.subj].ok++; toast('✓ Верно!','ok'); }
      else { btn.classList.add('wrong'); opts[q.a].classList.add('correct'); toast('✗ Неверно','warn'); }
      var ex=root.querySelector('#qzEx'); ex.innerHTML='💡 '+esc(q.ex); ex.classList.add('on');
      root.querySelector('#qzNext').style.display='';
    }

    function next(){ if(st.i<N-1){ st.i++; step(); } else results(); }

    function results(){
      setBest(st.score);
      var pct=Math.round(st.score/N*100);
      var col=pct>=80?'var(--mint)':pct>=50?'var(--gold)':'var(--rose)';
      var msg=pct>=80?'Отличный результат! 🔥':pct>=50?'Неплохо — есть куда расти.':'Стоит повторить темы.';
      var bars=Object.keys(st.bySubj).map(function(s){
        var d=st.bySubj[s], p=Math.round(d.ok/d.n*100), c=p>=67?'var(--mint)':p>=34?'var(--gold)':'var(--rose)';
        return '<div class="qz-brow"><span>'+esc(s)+'</span><div class="qz-btrack"><div class="qz-bfill" style="width:'+p+'%;background:'+c+'"></div></div><span style="font-family:JetBrains Mono,monospace;color:'+c+'">'+d.ok+'/'+d.n+'</span></div>';
      }).join('');
      root.innerHTML='<div class="qz-res"><div class="qz-score" style="color:'+col+'">'+st.score+'<span style="font-size:20px;color:var(--text-4)">/'+N+'</span></div>'+
        '<div style="color:var(--text-2);font-size:14px;margin-top:4px">'+msg+' · '+pct+'%</div>'+
        '<div class="qz-bars">'+bars+'</div>'+
        '<div class="qz-foot" style="justify-content:center;gap:8px"><button class="qz-btn" data-act="retry">↻ Пройти заново</button></div></div>';
      root.querySelector('[data-act="retry"]').addEventListener('click',start);
      toast('Тест завершён: '+st.score+'/'+N+' ('+pct+'%)', pct>=50?'ok':'warn');
    }

    intro();
  }
  return { render: render };
})();
