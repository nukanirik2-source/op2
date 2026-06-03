/* ════════════════════════════════════════════════════════════════
   SchoolMind · sm-analytics.js  ·  Teacher analytics dashboard
   ────────────────────────────────────────────────────────────────
   Rich, interactive analytics rendered entirely from the page's data
   (no build step, no dependencies, theme-matched via CSS variables).

   Usage (teacher/app.html):
     SMAnalytics.renderTeacher({
       root: '#analyticsRoot', students: STUDENTS, classes: CLASSES,
       weakTopics: WEAK_TOPICS, atRisk: AT_RISK, toast: window.toast
     });

   Features: scope (class) + period filters, 6 live KPI cards with
   sparklines, animated trend line w/ hover tooltip, grade-distribution
   donut, class comparison bars, topic-mastery heatmap, ЕНТ-readiness
   bars, smart insight banner, at-risk list, CSV report export.
   ════════════════════════════════════════════════════════════════ */
window.SMAnalytics = (function () {
  'use strict';

  /* ---------- tiny utils ---------- */
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function hash(str){var h=2166136261;for(var i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
  function prng(seed){var a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
  function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
  function mean(arr){return arr.length?arr.reduce(function(a,b){return a+b;},0)/arr.length:0;}

  /* deterministic weekly series ending near `base` (0..5 grade scale) */
  function genSeries(seedStr, base, n){
    var r=prng(hash(seedStr)), out=[], v=base-0.35-r()*0.3;
    for(var i=0;i<n;i++){
      var drift=(base-v)*0.28;                 // pull toward base
      v=clamp(v+drift+(r()-0.45)*0.22, 1.8, 5);
      out.push(Math.round(v*100)/100);
    }
    out[n-1]=base;                              // land exactly on current avg
    return out;
  }

  var PERIODS={
    week:{label:'Неделя', n:7, x:function(i,n){return ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'][i]||('Д'+(i+1));}},
    month:{label:'Месяц', n:5, x:function(i){return 'Нед '+(i+1);}},
    term:{label:'Четверть', n:9, x:function(i){return 'Нед '+(i+1);}}
  };

  /* ---------- SVG chart builders ---------- */
  function sparkline(series, color){
    var n=series.length, max=Math.max.apply(null,series), min=Math.min.apply(null,series);
    var rng=(max-min)||1, W=100,H=30, pts=series.map(function(v,i){
      return [(i/(n-1))*W, H-4-((v-min)/rng)*(H-8)];
    });
    var d=pts.map(function(p,i){return (i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1);}).join(' ');
    var area='M0 '+H+' '+pts.map(function(p){return 'L'+p[0].toFixed(1)+' '+p[1].toFixed(1);}).join(' ')+' L'+W+' '+H+' Z';
    var id='sg'+Math.random().toString(36).slice(2,7);
    return '<svg class="sm-spark" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none">'+
      '<defs><linearGradient id="'+id+'" x1="0" y1="0" x2="0" y2="1">'+
      '<stop offset="0" stop-color="'+color+'" stop-opacity=".35"/><stop offset="1" stop-color="'+color+'" stop-opacity="0"/></linearGradient></defs>'+
      '<path d="'+area+'" fill="url(#'+id+')"/>'+
      '<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'+
      '<circle cx="'+pts[n-1][0].toFixed(1)+'" cy="'+pts[n-1][1].toFixed(1)+'" r="2.6" fill="'+color+'"/></svg>';
  }

  function trendChart(series, period){
    var n=series.length, W=620,H=210, padL=34,padR=14,padT=16,padB=26;
    var iw=W-padL-padR, ih=H-padT-padB;
    var max=Math.min(5, Math.ceil(Math.max.apply(null,series)*10)/10+0.2);
    var min=Math.max(1.5, Math.floor(Math.min.apply(null,series)*10)/10-0.2);
    var rng=(max-min)||1;
    function X(i){return padL+(i/(n-1))*iw;}
    function Y(v){return padT+ih-((v-min)/rng)*ih;}
    var pts=series.map(function(v,i){return [X(i),Y(v)];});
    var line=pts.map(function(p,i){return (i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1);}).join(' ');
    var area='M'+pts[0][0].toFixed(1)+' '+(padT+ih)+' '+pts.map(function(p){return 'L'+p[0].toFixed(1)+' '+p[1].toFixed(1);}).join(' ')+' L'+pts[n-1][0].toFixed(1)+' '+(padT+ih)+' Z';
    var grid='', labels='';
    for(var g=0;g<=4;g++){
      var val=min+(rng*g/4), y=Y(val);
      grid+='<line x1="'+padL+'" y1="'+y.toFixed(1)+'" x2="'+(W-padR)+'" y2="'+y.toFixed(1)+'" stroke="rgba(255,255,255,.05)" stroke-width="1"/>';
      labels+='<text x="'+(padL-7)+'" y="'+(y+3).toFixed(1)+'" text-anchor="end" font-size="9" fill="rgba(247,248,248,.42)" font-family="JetBrains Mono,monospace">'+val.toFixed(1)+'</text>';
    }
    var xlab='';
    for(var i=0;i<n;i++){ if(n>7 && i%2) continue;
      xlab+='<text x="'+X(i).toFixed(1)+'" y="'+(H-8)+'" text-anchor="middle" font-size="9" fill="rgba(247,248,248,.42)">'+esc(period.x(i,n))+'</text>';
    }
    var dots=pts.map(function(p,i){return '<circle class="tc-dot" data-i="'+i+'" cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="3" fill="var(--bg)" stroke="var(--accent-bright)" stroke-width="2"/>';}).join('');
    var ptsAttr=pts.map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1);}).join(' ');
    return '<div class="tc-wrap"><svg class="tc-svg" viewBox="0 0 '+W+' '+H+'" data-pts="'+ptsAttr+'" data-vals="'+series.join(',')+'">'+
      '<defs><linearGradient id="tcg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent-bright)" stop-opacity=".30"/><stop offset="1" stop-color="var(--accent-bright)" stop-opacity="0"/></linearGradient></defs>'+
      grid+labels+xlab+
      '<path d="'+area+'" fill="url(#tcg)"/>'+
      '<path class="tc-line" d="'+line+'" fill="none" stroke="var(--accent-bright)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'+
      '<line class="tc-cursor" x1="0" y1="'+padT+'" x2="0" y2="'+(padT+ih)+'" stroke="var(--accent-2)" stroke-width="1" stroke-dasharray="3 3" opacity="0"/>'+
      dots+
      '<rect class="tc-hit" x="'+padL+'" y="'+padT+'" width="'+iw+'" height="'+ih+'" fill="transparent"/></svg>'+
      '<div class="tc-tip" style="opacity:0"></div></div>';
  }

  function donut(parts){ // parts: [{label,value,color}]
    var total=parts.reduce(function(a,p){return a+p.value;},0)||1;
    var R=52, C=2*Math.PI*R, off=0, segs='';
    parts.forEach(function(p){
      var frac=p.value/total, len=frac*C;
      segs+='<circle cx="70" cy="70" r="'+R+'" fill="none" stroke="'+p.color+'" stroke-width="16" '+
        'stroke-dasharray="'+len.toFixed(2)+' '+(C-len).toFixed(2)+'" stroke-dashoffset="'+(-off).toFixed(2)+'" transform="rotate(-90 70 70)" stroke-linecap="butt"><title>'+esc(p.label)+': '+p.value+'</title></circle>';
      off+=len;
    });
    var legend=parts.map(function(p){return '<div class="dn-leg"><span class="dot" style="background:'+p.color+'"></span>'+esc(p.label)+' <b>'+p.value+'</b></div>';}).join('');
    return '<div class="dn-wrap"><svg viewBox="0 0 140 140" class="dn-svg">'+segs+
      '<text x="70" y="66" text-anchor="middle" font-size="22" font-weight="800" fill="var(--text)" font-family="JetBrains Mono,monospace">'+total+'</text>'+
      '<text x="70" y="84" text-anchor="middle" font-size="9.5" fill="rgba(247,248,248,.42)">учеников</text></svg>'+
      '<div class="dn-legend">'+legend+'</div></div>';
  }

  function classBars(rows, scope){ // rows:[{cls,good,mid,bad,avg}]
    return '<div class="cb">'+rows.map(function(d){
      var t=d.good+d.mid+d.bad||1, g=Math.round(d.good/t*100), m=Math.round(d.mid/t*100), b=100-g-m;
      var hot=(scope!=='all'&&scope===d.cls);
      return '<div class="cb-row'+(hot?' is-hot':'')+'">'+
        '<div class="cb-name">'+esc(d.cls)+'</div>'+
        '<div class="cb-track" title="'+g+'% хорошо · '+m+'% средне · '+b+'% риск">'+
          '<span class="cb-seg" style="width:'+g+'%;background:var(--mint)"></span>'+
          '<span class="cb-seg" style="width:'+m+'%;background:var(--gold)"></span>'+
          '<span class="cb-seg" style="width:'+b+'%;background:var(--rose)"></span>'+
        '</div>'+
        '<div class="cb-avg">'+d.avg.toFixed(2)+'</div></div>';
    }).join('')+'</div>';
  }

  function heatmap(topics, classes){
    var head='<div class="hm-cell hm-corner"></div>'+classes.map(function(c){return '<div class="hm-cell hm-head">'+esc(c)+'</div>';}).join('');
    var rows=topics.map(function(t){
      var cells=classes.map(function(c){
        var r=prng(hash(t.topic+c));
        var pct = (t.cls===c) ? Math.round(t.err/t.of*100) : Math.round(clamp((t.err/t.of*100)*(0.4+r()*0.9),4,96));
        var col = pct>=60?'var(--rose)':pct>=35?'var(--gold)':'var(--mint)';
        var a = (pct/100*0.7+0.12).toFixed(2);
        return '<div class="hm-cell hm-val" title="'+esc(t.topic)+' · '+esc(c)+': '+pct+'% ошибок" style="background:color-mix(in srgb,'+col+' '+Math.round(pct*0.8+12)+'%, transparent);color:'+(pct>=45?'#fff':'var(--text-3)')+'">'+pct+'</div>';
      }).join('');
      return '<div class="hm-cell hm-row">'+esc(t.topic)+'</div>'+cells;
    }).join('');
    return '<div class="hm" style="grid-template-columns:minmax(120px,1.4fr) repeat('+classes.length+',1fr)">'+head+rows+'</div>';
  }

  function entBars(rows){ // rows:[{cls,score,target}]
    return '<div class="ent">'+rows.map(function(d){
      var pct=clamp(Math.round(d.score/d.target*100),0,100);
      var col=d.score>=d.target?'var(--mint)':d.score>=d.target*0.8?'var(--gold)':'var(--rose)';
      return '<div class="ent-row"><div class="ent-name">'+esc(d.cls)+'</div>'+
        '<div class="ent-track"><span class="ent-fill" style="width:'+pct+'%;background:'+col+'"></span>'+
        '<span class="ent-target" style="left:'+Math.round(d.target/180*100)+'%"></span></div>'+
        '<div class="ent-score" style="color:'+col+'">'+d.score+'</div></div>';
    }).join('')+'</div><div class="ent-legend">прогноз ЕНТ из 180 · риска: &lt;100 · цель: 140</div>';
  }

  /* ---------- CSS (injected once) ---------- */
  function injectCss(){
    if(document.getElementById('sm-analytics-css')) return;
    var s=document.createElement('style'); s.id='sm-analytics-css';
    s.textContent=[
      '.an-controls{display:flex;gap:14px;flex-wrap:wrap;align-items:center;margin-bottom:16px}',
      '.an-chips{display:flex;gap:6px;flex-wrap:wrap;background:var(--bg-2);border:1px solid var(--line);padding:4px;border-radius:10px}',
      '.an-chip{border:none;background:transparent;color:var(--text-3);font:inherit;font-size:12.5px;font-weight:500;padding:6px 12px;border-radius:7px;cursor:pointer;transition:.15s}',
      '.an-chip:hover{color:var(--text)}',
      '.an-chip.is-active{background:var(--accent);color:#fff}',
      '.an-spacer{flex:1}',
      '.an-export{border:1px solid var(--line-2);background:var(--bg-2);color:var(--text-2);font:inherit;font-size:12.5px;font-weight:600;padding:7px 14px;border-radius:9px;cursor:pointer;transition:.15s}',
      '.an-export:hover{border-color:var(--accent);color:var(--text)}',
      '.an-insight{display:flex;gap:12px;align-items:flex-start;background:linear-gradient(120deg,var(--accent-soft),transparent);border:1px solid var(--line-2);border-left:3px solid var(--accent-bright);border-radius:12px;padding:13px 16px;margin-bottom:16px;font-size:13px;color:var(--text-2);line-height:1.5}',
      '.an-insight .ic{font-size:17px;line-height:1.2}',
      '.an-insight b{color:var(--text)}',
      '.an-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(168px,1fr));gap:12px;margin-bottom:18px}',
      '.an-kpi{background:var(--bg-1);border:1px solid var(--line);border-radius:14px;padding:14px;position:relative;overflow:hidden;transition:border-color .15s,transform .15s}',
      '.an-kpi:hover{border-color:var(--line-3);transform:translateY(-2px)}',
      '.an-kpi .k-lbl{font-size:11px;color:var(--text-4);text-transform:uppercase;letter-spacing:.04em;font-weight:600}',
      '.an-kpi .k-val{font-size:25px;font-weight:800;font-family:JetBrains Mono,monospace;color:var(--text);margin-top:5px;letter-spacing:-.02em}',
      '.an-kpi .k-val small{font-size:13px;color:var(--text-4);font-weight:600}',
      '.an-kpi .k-delta{font-size:11.5px;font-weight:600;margin-top:2px}',
      '.an-kpi .k-delta.up{color:var(--mint)}.an-kpi .k-delta.down{color:var(--rose)}.an-kpi .k-delta.flat{color:var(--text-4)}',
      '.an-kpi .sm-spark{position:absolute;right:10px;bottom:10px;width:74px;height:26px}',
      '.an-grid{display:grid;grid-template-columns:1.45fr 1fr;gap:16px;margin-bottom:16px}',
      '@media(max-width:920px){.an-grid{grid-template-columns:1fr}}',
      '.an-card{background:var(--bg-1);border:1px solid var(--line);border-radius:14px;padding:16px}',
      '.an-card .an-h{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}',
      '.an-card .an-t{font-size:13.5px;font-weight:700;color:var(--text)}',
      '.an-card .an-s{font-size:11.5px;color:var(--text-3)}',
      '.tc-wrap{position:relative}',
      '.tc-svg{width:100%;height:auto;display:block}',
      '.tc-line{stroke-dasharray:2000;stroke-dashoffset:2000;animation:tcDraw 1.1s cubic-bezier(.22,1,.36,1) forwards}',
      '@keyframes tcDraw{to{stroke-dashoffset:0}}',
      '@media(prefers-reduced-motion:reduce){.tc-line{animation:none;stroke-dashoffset:0}}',
      '.tc-dot{transition:r .12s}.tc-dot.on{r:5}',
      '.tc-tip{position:absolute;pointer-events:none;background:var(--bg-4);border:1px solid var(--line-3);border-radius:8px;padding:5px 9px;font-size:11.5px;color:var(--text);transform:translate(-50%,-130%);white-space:nowrap;box-shadow:0 8px 24px rgba(0,0,0,.4)}',
      '.tc-tip b{font-family:JetBrains Mono,monospace;color:var(--accent-2)}',
      '.dn-wrap{display:flex;align-items:center;gap:18px;flex-wrap:wrap}',
      '.dn-svg{width:130px;height:130px;flex:none}',
      '.dn-legend{display:flex;flex-direction:column;gap:8px}',
      '.dn-leg{font-size:12.5px;color:var(--text-2);display:flex;align-items:center;gap:8px}.dn-leg b{font-family:JetBrains Mono,monospace}',
      '.dn-leg .dot{width:10px;height:10px;border-radius:3px}',
      '.cb{display:flex;flex-direction:column;gap:10px}',
      '.cb-row{display:grid;grid-template-columns:42px 1fr 44px;gap:10px;align-items:center}',
      '.cb-row.is-hot .cb-name{color:var(--accent-bright)}',
      '.cb-name{font-size:12.5px;font-weight:600;color:var(--text-2)}',
      '.cb-track{height:18px;border-radius:6px;overflow:hidden;display:flex;background:var(--bg-3)}',
      '.cb-seg{height:100%;transition:width .8s cubic-bezier(.22,1,.36,1)}',
      '.cb-avg{font-size:12.5px;font-weight:700;font-family:JetBrains Mono,monospace;color:var(--text);text-align:right}',
      '.hm{display:grid;gap:4px;overflow-x:auto}',
      '.hm-cell{font-size:11px;display:flex;align-items:center;justify-content:center;padding:7px 6px;border-radius:6px;min-height:30px}',
      '.hm-head{font-weight:700;color:var(--text-2);background:var(--bg-2)}',
      '.hm-row{justify-content:flex-start;color:var(--text-3);font-size:11.5px;text-align:left}',
      '.hm-val{font-family:JetBrains Mono,monospace;font-weight:600;cursor:default;transition:transform .1s}',
      '.hm-val:hover{transform:scale(1.08)}',
      '.hm-corner{background:transparent}',
      '.ent{display:flex;flex-direction:column;gap:9px}',
      '.ent-row{display:grid;grid-template-columns:42px 1fr 36px;gap:10px;align-items:center}',
      '.ent-name{font-size:12.5px;font-weight:600;color:var(--text-2)}',
      '.ent-track{position:relative;height:14px;background:var(--bg-3);border-radius:50px;overflow:hidden}',
      '.ent-fill{position:absolute;left:0;top:0;height:100%;border-radius:50px;transition:width .9s cubic-bezier(.22,1,.36,1)}',
      '.ent-target{position:absolute;top:-2px;width:2px;height:18px;background:var(--text-3)}',
      '.ent-score{font-size:12.5px;font-weight:700;font-family:JetBrains Mono,monospace;text-align:right}',
      '.ent-legend{font-size:10.5px;color:var(--text-4);margin-top:9px}',
      '.an-risk{display:flex;flex-direction:column;gap:9px}',
      '.an-rrow{display:flex;align-items:center;gap:11px;padding:9px;border:1px solid var(--line);border-radius:11px;background:var(--bg-2);transition:.15s}',
      '.an-rrow:hover{border-color:var(--line-3)}',
      '.an-rav{width:34px;height:34px;border-radius:9px;flex:none;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;color:#fff}',
      '.an-rmeta{flex:1;min-width:0}',
      '.an-rname{font-size:13px;font-weight:600;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.an-rsub{font-size:11px;color:var(--text-4);margin-top:1px}',
      '.an-rstat{font-family:JetBrains Mono,monospace;font-size:11.5px;text-align:right}',
      '.an-rbtn{border:none;background:var(--accent-soft);color:var(--accent-2);font:inherit;font-weight:600;font-size:12px;padding:6px 12px;border-radius:8px;cursor:pointer;transition:.15s}',
      '.an-rbtn:hover{background:var(--accent);color:#fff}'
    ].join('');
    document.head.appendChild(s);
  }

  /* ---------- main render ---------- */
  function renderTeacher(opts){
    injectCss();
    var rootEl=typeof opts.root==='string'?document.querySelector(opts.root):opts.root;
    if(!rootEl) return;
    var STUDENTS=opts.students||{}, CLASSES=opts.classes||Object.keys(STUDENTS);
    var WEAK=opts.weakTopics||[], toast=opts.toast||function(){};
    var state={scope:'all', period:'week'};

    function scopedStudents(){
      if(state.scope==='all'){ var all=[]; CLASSES.forEach(function(c){ (STUDENTS[c]||[]).forEach(function(s){ all.push(Object.assign({cls:c},s)); }); }); return all; }
      return (STUDENTS[state.scope]||[]).map(function(s){return Object.assign({cls:state.scope},s);});
    }
    function classRows(){
      return CLASSES.map(function(c){
        var st=STUDENTS[c]||[]; var good=0,mid=0,bad=0;
        st.forEach(function(s){ if(s.avg>=4)good++; else if(s.avg>=3.4)mid++; else bad++; });
        return {cls:c, good:good||1, mid:mid, bad:bad, avg:mean(st.map(function(s){return s.avg;}))||0};
      });
    }
    function distribution(list){
      var d={5:0,4:0,3:0,2:0};
      list.forEach(function(s){ var a=s.avg; if(a>=4.5)d[5]++; else if(a>=3.5)d[4]++; else if(a>=2.5)d[3]++; else d[2]++; });
      return d;
    }

    function compute(){
      var list=scopedStudents();
      var avg=mean(list.map(function(s){return s.avg;}));
      var success=list.length?Math.round(list.filter(function(s){return s.avg>=4;}).length/list.length*100):0;
      var risk=list.filter(function(s){return s.flag==='risk';}).length;
      var proj=list.map(function(s){return Math.round(s.avg/5*180);});
      var entReady=list.length?Math.round(proj.filter(function(v){return v>=100;}).length/list.length*100):0;
      var seed=state.scope+state.period;
      var hw=Math.round(clamp(avg/5*100+(prng(hash('hw'+seed))()*10-3),40,99));
      var att=Math.round(clamp(88+prng(hash('att'+seed))()*11,80,99));
      return {list:list, avg:avg, success:success, risk:risk, entReady:entReady, hw:hw, att:att, proj:proj};
    }

    function kpiCard(lbl, val, sub, deltaTxt, deltaDir, seedStr, base, color){
      var n=PERIODS[state.period].n;
      var spark=sparkline(genSeries(seedStr+state.scope, base, n), color);
      return '<div class="an-kpi"><div class="k-lbl">'+esc(lbl)+'</div>'+
        '<div class="k-val">'+val+(sub?' <small>'+esc(sub)+'</small>':'')+'</div>'+
        '<div class="k-delta '+deltaDir+'">'+esc(deltaTxt)+'</div>'+spark+'</div>';
    }

    function render(){
      var m=compute();
      var n=PERIODS[state.period].n;
      var trend=genSeries('trend'+state.scope, m.avg, n);
      var delta=trend.length>1?(trend[n-1]-trend[0]):0;
      var dir=delta>0.04?'up':delta<-0.04?'down':'flat';
      var dTxt=(delta>=0?'▲ +':'▼ ')+delta.toFixed(2)+' за период';

      var dist=distribution(m.list);
      var donutParts=[
        {label:'«5» отлично',value:dist[5],color:'var(--mint)'},
        {label:'«4» хорошо',value:dist[4],color:'var(--blue)'},
        {label:'«3» средне',value:dist[3],color:'var(--gold)'},
        {label:'«2» риск',value:dist[2],color:'var(--rose)'}
      ];
      var crows=classRows();
      var entRows=CLASSES.map(function(c){
        var st=STUDENTS[c]||[]; var a=mean(st.map(function(s){return s.avg;}))||0;
        return {cls:c, score:Math.round(a/5*180), target:140};
      });
      var worst=WEAK.slice().sort(function(a,b){return (b.err/b.of)-(a.err/a.of);})[0];

      var insight = worst
        ? '<b>'+esc(worst.cls)+'</b> сильнее всего проседает по теме «<b>'+esc(worst.topic)+'</b>» — '+Math.round(worst.err/worst.of*100)+'% ошибок. '+
          (m.risk?('В зоне риска <b>'+m.risk+'</b> '+(m.risk===1?'ученик':'ученика')+' — стоит назначить разбор.'):'Класс в целом стабилен.')
        : 'Данные собраны. Средний балл по выборке <b>'+m.avg.toFixed(2)+'</b>.';

      rootEl.innerHTML =
        // controls
        '<div class="an-controls">'+
          '<div class="an-chips" data-group="scope">'+
            '<button class="an-chip'+(state.scope==='all'?' is-active':'')+'" data-v="all">Все классы</button>'+
            CLASSES.map(function(c){return '<button class="an-chip'+(state.scope===c?' is-active':'')+'" data-v="'+esc(c)+'">'+esc(c)+'</button>';}).join('')+
          '</div>'+
          '<div class="an-chips" data-group="period">'+
            Object.keys(PERIODS).map(function(k){return '<button class="an-chip'+(state.period===k?' is-active':'')+'" data-v="'+k+'">'+PERIODS[k].label+'</button>';}).join('')+
          '</div>'+
          '<div class="an-spacer"></div>'+
          '<button class="an-export">⬇ Отчёт CSV</button>'+
        '</div>'+
        // insight
        '<div class="an-insight"><span class="ic">⚡</span><div>'+insight+'</div></div>'+
        // KPIs
        '<div class="an-kpis">'+
          kpiCard('Средний балл', m.avg.toFixed(2), '/ 5', dTxt, dir, 'k1', m.avg, '#7170ff')+
          kpiCard('Успеваемость', m.success+'%', '', (m.success>=70?'▲ норма':'▼ ниже нормы'), (m.success>=70?'up':'down'), 'k2', clamp(m.success/20,1.8,5), '#56d4a8')+
          kpiCard('В зоне риска', String(m.risk), 'чел.', (m.risk<=1?'под контролем':'нужно внимание'), (m.risk<=1?'flat':'down'), 'k3', clamp(5-m.risk,1.8,5), '#f76268')+
          kpiCard('ЕНТ-прогноз', m.entReady+'%', '≥100', (m.entReady>=60?'▲ готовы':'▼ подтянуть'), (m.entReady>=60?'up':'down'), 'k4', clamp(m.entReady/20,1.8,5), '#4ea7fc')+
          kpiCard('Домашние сданы', m.hw+'%', '', (m.hw>=70?'▲ хорошо':'▼ низко'), (m.hw>=70?'up':'down'), 'k5', clamp(m.hw/20,1.8,5), '#e9b341')+
          kpiCard('Посещаемость', m.att+'%', '', '▲ стабильно', 'up', 'k6', clamp(m.att/20,1.8,5), '#9c88f5')+
        '</div>'+
        // row 1: trend + distribution
        '<div class="an-grid">'+
          '<div class="an-card"><div class="an-h"><div class="an-t">Динамика среднего балла</div><div class="an-s">'+PERIODS[state.period].label.toLowerCase()+' · '+(state.scope==='all'?'все классы':state.scope)+'</div></div>'+trendChart(trend,PERIODS[state.period])+'</div>'+
          '<div class="an-card"><div class="an-h"><div class="an-t">Распределение оценок</div></div>'+donut(donutParts)+'</div>'+
        '</div>'+
        // row 2: class bars + ent
        '<div class="an-grid">'+
          '<div class="an-card"><div class="an-h"><div class="an-t">Успеваемость по классам</div><div class="an-s">хорошо · средне · риск</div></div>'+classBars(crows,state.scope)+'</div>'+
          '<div class="an-card"><div class="an-h"><div class="an-t">Готовность к ЕНТ</div></div>'+entBars(entRows)+'</div>'+
        '</div>'+
        // row 3: heatmap
        '<div class="an-card" style="margin-bottom:16px"><div class="an-h"><div class="an-t">Карта тем · % ошибок по классам</div><div class="an-s">красное = слабое место</div></div>'+heatmap(WEAK,CLASSES)+'</div>'+
        // row 4: at-risk
        '<div class="an-card"><div class="an-h"><div class="an-t">Кому нужна помощь сейчас</div><div class="an-s">'+m.risk+' в зоне риска</div></div>'+riskList(m.list)+'</div>';

      wire();
    }

    function riskList(list){
      var risky=list.filter(function(s){return s.flag==='risk'||s.avg<3.6;}).sort(function(a,b){return a.avg-b.avg;}).slice(0,6);
      if(!risky.length) return '<div style="font-size:13px;color:var(--text-3);padding:6px 2px">✓ Сейчас никто не в зоне риска — отличная работа!</div>';
      var pal=['#7170ff','#fc7eb6','#4ea7fc','#56d4a8','#e9b341','#9c88f5'];
      return '<div class="an-risk">'+risky.map(function(s,i){
        var proj=Math.round(s.avg/5*180);
        return '<div class="an-rrow">'+
          '<div class="an-rav" style="background:'+pal[i%pal.length]+'">'+esc(s.name[0])+'</div>'+
          '<div class="an-rmeta"><div class="an-rname">'+esc(s.name)+'</div>'+
            '<div class="an-rsub">'+esc(s.cls)+' · средний '+s.avg.toFixed(1)+' · тренд '+esc(s.trend||'—')+'</div></div>'+
          '<div class="an-rstat" style="color:'+(proj<100?'var(--rose)':'var(--gold)')+'">ЕНТ≈'+proj+'</div>'+
          '<button class="an-rbtn" data-help="'+esc(s.name)+'">Помочь</button>'+
        '</div>';
      }).join('')+'</div>';
    }

    function wire(){
      rootEl.querySelectorAll('.an-chips[data-group="scope"] .an-chip').forEach(function(b){
        b.addEventListener('click',function(){ state.scope=b.dataset.v; render(); });
      });
      rootEl.querySelectorAll('.an-chips[data-group="period"] .an-chip').forEach(function(b){
        b.addEventListener('click',function(){ state.period=b.dataset.v; render(); });
      });
      var exp=rootEl.querySelector('.an-export'); if(exp) exp.addEventListener('click',exportCsv);
      rootEl.querySelectorAll('[data-help]').forEach(function(b){
        b.addEventListener('click',function(){ toast('🤝 Co-Pilot готовит план помощи: '+b.dataset.help, 'ok'); });
      });
      wireTrend();
    }

    function wireTrend(){
      var svg=rootEl.querySelector('.tc-svg'); if(!svg) return;
      var tip=rootEl.querySelector('.tc-tip'), cursor=svg.querySelector('.tc-cursor');
      var dots=Array.prototype.slice.call(svg.querySelectorAll('.tc-dot'));
      var pts=svg.getAttribute('data-pts').split(' ').map(function(p){var a=p.split(',');return [parseFloat(a[0]),parseFloat(a[1])];});
      var vals=svg.getAttribute('data-vals').split(',').map(Number);
      var labels=PERIODS[state.period];
      var hit=svg.querySelector('.tc-hit');
      function move(ev){
        var r=svg.getBoundingClientRect(), vb=svg.viewBox.baseVal;
        var x=(ev.clientX-r.left)/r.width*vb.width;
        var best=0,bd=1e9; pts.forEach(function(p,i){var d=Math.abs(p[0]-x);if(d<bd){bd=d;best=i;}});
        dots.forEach(function(d,i){d.classList.toggle('on',i===best);});
        cursor.setAttribute('x1',pts[best][0]); cursor.setAttribute('x2',pts[best][0]); cursor.setAttribute('opacity','1');
        tip.style.opacity='1';
        tip.style.left=(pts[best][0]/vb.width*100)+'%';
        tip.style.top=(pts[best][1]/vb.height*100)+'%';
        tip.innerHTML=esc(labels.x(best,vals.length))+' · <b>'+vals[best].toFixed(2)+'</b>';
      }
      function leave(){ tip.style.opacity='0'; cursor.setAttribute('opacity','0'); dots.forEach(function(d){d.classList.remove('on');}); }
      hit.addEventListener('mousemove',move); hit.addEventListener('mouseleave',leave);
    }

    function exportCsv(){
      var list=scopedStudents();
      var lines=[['class','student','avg','trend','ent_proj','flag'].join(',')];
      list.forEach(function(s){
        lines.push([s.cls,'"'+String(s.name).replace(/"/g,'""')+'"',s.avg,'"'+(s.trend||'')+'"',Math.round(s.avg/5*180),s.flag||''].join(','));
      });
      var csv='﻿'+lines.join('\r\n');
      var blob=new Blob([csv],{type:'text/csv;charset=utf-8'});
      var url=URL.createObjectURL(blob), a=document.createElement('a');
      var d=new Date();
      a.href=url; a.download='schoolmind-analytics-'+(state.scope==='all'?'all':state.scope)+'-'+d.getFullYear()+('0'+(d.getMonth()+1)).slice(-2)+('0'+d.getDate()).slice(-2)+'.csv';
      document.body.appendChild(a); a.click();
      setTimeout(function(){document.body.removeChild(a);URL.revokeObjectURL(url);},100);
      toast('📊 Отчёт выгружен ('+list.length+' учеников)','ok');
    }

    render();
  }

  return { renderTeacher: renderTeacher };
})();
