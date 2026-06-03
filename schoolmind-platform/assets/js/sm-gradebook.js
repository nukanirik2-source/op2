/* ════════════════════════════════════════════════════════════════
   SchoolMind · sm-gradebook.js  ·  Teacher → Журнал (teacher/app.html)
   ────────────────────────────────────────────────────────────────
   A real, editable, persistent gradebook (replaces the old view that
   regenerated random grades on every open).
   • Click a grade cell to change it (cycles 5→4→3→2→· and back).
   • Per-student average recomputes live; class average in the footer.
   • Switch class (11Б/11А/10А/10В); add assignment columns; export CSV.
   • Everything persists to localStorage.
   Usage: SMGradebook.render({ root, students, classes, toast });
   ════════════════════════════════════════════════════════════════ */
window.SMGradebook = (function () {
  'use strict';
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function hash(str){var h=2166136261;for(var i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
  function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
  var STORE='sm_gradebook_v1';
  var CYCLE=[5,4,3,2,null];
  function color(n){return n>=5?'var(--mint)':n>=4?'var(--blue)':n>=3?'var(--gold)':n>=2?'var(--rose)':'var(--text-4)';}

  function injectCss(){
    if(document.getElementById('sm-gb-css'))return;
    var s=document.createElement('style');s.id='sm-gb-css';
    s.textContent=[
      '.gb-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:12px}',
      '.gb-chips{display:flex;gap:5px;background:var(--bg-2);border:1px solid var(--line);padding:4px;border-radius:9px}',
      '.gb-chip{border:none;background:transparent;color:var(--text-3);font:inherit;font-size:12.5px;font-weight:600;padding:5px 12px;border-radius:6px;cursor:pointer}',
      '.gb-chip.is-active{background:var(--accent);color:#fff}.gb-chip:hover{color:var(--text)}',
      '.gb-sp{flex:1}',
      '.gb-act{border:1px solid var(--line-2,var(--line));background:var(--bg-2);color:var(--text-2);font:inherit;font-size:12px;font-weight:600;padding:6px 12px;border-radius:8px;cursor:pointer}',
      '.gb-act:hover{border-color:var(--accent);color:var(--text)}',
      '.gb-table{width:100%;border-collapse:collapse;font-size:12.5px}',
      '.gb-table th{font-weight:600;color:var(--text-4);font-size:10.5px;text-transform:uppercase;letter-spacing:.03em;padding:7px 6px;text-align:center;border-bottom:1px solid var(--line);white-space:nowrap}',
      '.gb-table th.gb-stu{text-align:left}',
      '.gb-table td{padding:5px 6px;border-bottom:1px solid var(--line);text-align:center}',
      '.gb-stu-name{display:flex;align-items:center;gap:9px;text-align:left;white-space:nowrap}',
      '.gb-av{width:28px;height:28px;border-radius:8px;flex:none;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;color:#fff;background:linear-gradient(135deg,#7170ff,#5e6ad2)}',
      '.gb-cell{display:inline-flex;align-items:center;justify-content:center;min-width:30px;height:28px;padding:0 8px;font-family:JetBrains Mono,monospace;font-weight:700;border-radius:7px;cursor:pointer;user-select:none;transition:transform .08s,background .12s}',
      '.gb-cell:hover{transform:scale(1.12);outline:1px solid var(--line-3)}',
      '.gb-avg{font-family:JetBrains Mono,monospace;font-weight:800;font-size:13px}',
      '.gb-foot{display:flex;justify-content:space-between;align-items:center;margin-top:12px;font-size:12px;color:var(--text-3)}',
      '.gb-foot b{font-family:JetBrains Mono,monospace;color:var(--text)}'
    ].join('');document.head.appendChild(s);
  }

  function render(opts){
    injectCss();
    var root=typeof opts.root==='string'?document.querySelector(opts.root):opts.root; if(!root)return;
    var STUDENTS=opts.students||{}, CLASSES=opts.classes||Object.keys(STUDENTS), toast=opts.toast||function(){};

    var db=load();
    function load(){try{var s=JSON.parse(localStorage.getItem(STORE));if(s&&s.assignments)return s;}catch(e){}
      var a=[]; for(var i=1;i<=8;i++)a.push({id:'a'+i,label:'Р'+i});
      return {cls:CLASSES[0], assignments:a, grades:{}};
    }
    function save(){try{localStorage.setItem(STORE,JSON.stringify(db));}catch(e){}}
    if(CLASSES.indexOf(db.cls)<0)db.cls=CLASSES[0];

    function gradeOf(name,aid){
      db.grades[name]=db.grades[name]||{};
      if(db.grades[name][aid]===undefined){
        var st=(STUDENTS[db.cls]||[]).filter(function(s){return s.name===name;})[0];
        var base=st?st.avg:4;
        var r=(hash(name+aid)%100)/100;
        db.grades[name][aid]=Math.round(clamp(base+(r-0.45)*1.5,2,5));
      }
      return db.grades[name][aid];
    }
    function avgOf(name){
      var vals=db.assignments.map(function(a){return gradeOf(name,a.id);}).filter(function(v){return v!=null;});
      return vals.length?vals.reduce(function(x,y){return x+y;},0)/vals.length:0;
    }

    function draw(){
      var students=STUDENTS[db.cls]||[];
      var head='<th class="gb-stu">Ученик</th>'+db.assignments.map(function(a){return '<th>'+esc(a.label)+'</th>';}).join('')+'<th>Средний</th>';
      var body=students.map(function(s){
        var cells=db.assignments.map(function(a){
          var g=gradeOf(s.name,a.id), c=color(g);
          return '<td><span class="gb-cell" data-stu="'+esc(s.name)+'" data-a="'+a.id+'" style="background:color-mix(in srgb,'+c+' 20%,transparent);color:'+c+'">'+(g==null?'·':g)+'</span></td>';
        }).join('');
        var av=avgOf(s.name);
        return '<tr><td><div class="gb-stu-name"><span class="gb-av">'+esc(s.name[0])+'</span>'+esc(s.name)+'</div></td>'+cells+'<td><span class="gb-avg" style="color:'+color(Math.round(av))+'">'+av.toFixed(2)+'</span></td></tr>';
      }).join('');
      var classAvg=students.length?students.map(function(s){return avgOf(s.name);}).reduce(function(x,y){return x+y;},0)/students.length:0;

      root.innerHTML=
        '<div class="gb-bar">'+
          '<div class="gb-chips">'+CLASSES.map(function(c){return '<button class="gb-chip'+(c===db.cls?' is-active':'')+'" data-cls="'+esc(c)+'">'+esc(c)+'</button>';}).join('')+'</div>'+
          '<div class="gb-sp"></div>'+
          '<button class="gb-act" data-act="add">＋ Колонка</button>'+
          '<button class="gb-act" data-act="csv">⬇ Экспорт CSV</button>'+
        '</div>'+
        '<div style="overflow-x:auto"><table class="gb-table"><thead><tr>'+head+'</tr></thead><tbody>'+body+'</tbody></table></div>'+
        '<div class="gb-foot"><span>👆 кликни оценку, чтобы изменить · сохраняется автоматически</span><span>Средний по классу: <b>'+classAvg.toFixed(2)+'</b> · учеников: <b>'+students.length+'</b></span></div>';
      wire();
    }
    function wire(){
      root.querySelectorAll('.gb-chip').forEach(function(b){b.addEventListener('click',function(){db.cls=b.dataset.cls;save();draw();});});
      root.querySelectorAll('.gb-cell').forEach(function(c){
        c.addEventListener('click',function(){
          var name=c.dataset.stu, aid=c.dataset.a, cur=gradeOf(name,aid);
          var idx=CYCLE.indexOf(cur); var next=CYCLE[(idx+1)%CYCLE.length];
          db.grades[name][aid]=next; save(); draw();
        });
      });
      var add=root.querySelector('[data-act="add"]'); if(add)add.addEventListener('click',function(){
        db.assignments.push({id:'a'+Date.now(),label:'Р'+(db.assignments.length+1)}); save(); draw(); toast('✓ Добавлена колонка','ok');
      });
      var csv=root.querySelector('[data-act="csv"]'); if(csv)csv.addEventListener('click',exportCsv);
    }
    function exportCsv(){
      var students=STUDENTS[db.cls]||[];
      var header=['Ученик'].concat(db.assignments.map(function(a){return a.label;})).concat(['Средний']);
      var lines=[header.join(',')];
      students.forEach(function(s){
        var row=['"'+s.name.replace(/"/g,'""')+'"'].concat(db.assignments.map(function(a){var g=gradeOf(s.name,a.id);return g==null?'':g;})).concat([avgOf(s.name).toFixed(2)]);
        lines.push(row.join(','));
      });
      var blob=new Blob(['﻿'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'});
      var url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download='schoolmind-journal-'+db.cls+'.csv';document.body.appendChild(a);a.click();
      setTimeout(function(){document.body.removeChild(a);URL.revokeObjectURL(url);},100);
      toast('⬇ Журнал '+db.cls+' выгружен','ok');
    }
    draw();
  }
  return { render: render };
})();
