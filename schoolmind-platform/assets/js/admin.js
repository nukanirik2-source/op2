const ACCOUNTS={junior:{pass:'junior2024',name:'Младший саппорт',role:'Junior Support',level:1,color:'#fbbf24',av:'JS'},middle:{pass:'middle2024',name:'Средний саппорт',role:'Middle Support',level:2,color:'#60a5fa',av:'MS'},helper:{pass:'helper2024',name:'Хелпер',role:'Helper',level:2,color:'#34d399',av:'HP'},full:{pass:'admin2024',name:'Полный модератор',role:'Full Moderator',level:3,color:'#a78bfa',av:'FM'}};
const PAGES_BY_ROLE={junior:['dashboard','chatmon','violations','escalation'],middle:['dashboard','chatmon','violations','team','escalation','audit'],helper:['dashboard','tickets','faq','feedback'],full:['dashboard','chatmon','violations','team','escalation','audit','aiguard','cybershield','finance','tickets','faq','feedback','settings']};
let currentUser=null,db={};
function initDB(){
db=JSON.parse(localStorage.getItem('smdb')||'null')||{
violations:[
{id:1,user:'Артём К.',type:'L1',reason:'Спам в общем чате',action:'warn',by:'junior',date:'2026-05-04 14:20',status:'active'},
{id:2,user:'Диана М.',type:'L2',reason:'Оскорбление участника',action:'mute',by:'middle',date:'2026-05-04 13:10',status:'active',duration:'2h'},
{id:3,user:'Максим П.',type:'L3',reason:'Буллинг в чате 7Б',action:'ban',by:'full',date:'2026-05-03 18:45',status:'appealed'},
{id:4,user:'Нурлан А.',type:'L1',reason:'Флуд стикерами',action:'warn',by:'junior',date:'2026-05-03 11:00',status:'expired'},
{id:5,user:'Алина Р.',type:'L2',reason:'Токсичное поведение',action:'mute',by:'middle',date:'2026-05-02 16:30',status:'active',duration:'6h'}
],
tickets:[
{id:101,title:'Не могу войти в аккаунт',user:'Камила С.',status:'open',priority:'high',date:'2026-05-04 15:00'},
{id:102,title:'Баг с отображением расписания',user:'Ерлан Т.',status:'pending',priority:'medium',date:'2026-05-04 12:30'},
{id:103,title:'Сброс пароля не работает',user:'Асия Б.',status:'resolved',priority:'low',date:'2026-05-03 09:15'}
],
audit:[
{time:'15:20',who:'junior',action:'warn','target':'Артём К.',detail:'Спам — L1'},
{time:'14:55',who:'middle',action:'mute','target':'Диана М.',detail:'Оскорбление — L2 — 2ч'},
{time:'14:30',who:'full',action:'настройка','target':'AI Guard',detail:'Порог токсичности: 70%→65%'},
{time:'13:10',who:'helper',action:'тикет','target':'#101',detail:'Создан: проблема входа'},
{time:'12:00',who:'full',action:'повышение','target':'user_middle',detail:'Junior→Middle'}
],
chats:[
{name:'Общий чат',members:342,status:'online',messages:28},
{name:'7А Класс',members:31,status:'warning',messages:5},
{name:'7Б Класс',members:29,status:'danger',messages:12},
{name:'Учительская',members:18,status:'online',messages:3},
{name:'Помощь',members:156,status:'online',messages:8}
],
escalations:[
{id:1,from:'junior',reason:'Подозрение на буллинг в 7Б',user:'Максим П.',level:'L3',status:'pending',date:'2026-05-04 14:50'},
{id:2,from:'junior',reason:'Неизвестный контент',user:'Аноним',level:'L2',status:'resolved',date:'2026-05-03 10:20'}
],
faq:[
{q:'Как сбросить пароль?',a:'Перейдите в Настройки → Безопасность → Сброс пароля',views:145},
{q:'Как связаться с учителем?',a:'Откройте чат класса и нажмите на имя учителя',views:98},
{q:'Где найти расписание?',a:'Главная → Расписание или боковое меню',views:203}
],
users:{
'Артём К.':{warns:3,mutes:1,bans:0,notes:'Частый нарушитель L1'},
'Диана М.':{warns:1,mutes:2,bans:0,notes:'Токсичное общение'},
'Максим П.':{warns:2,mutes:1,bans:1,notes:'Буллинг, апелляция подана'}
},
warnCount:0,warnHour:0
};
saveDB();
}
function saveDB(){localStorage.setItem('smdb',JSON.stringify(db));}
function toast(msg,type='info'){
const c=document.getElementById('toasts');
const t=document.createElement('div');
t.className='toast toast-'+type;
t.textContent=msg;
c.appendChild(t);
setTimeout(()=>t.remove(),3500);
}

// LOGIN
function initLogin(){
const wrap=document.getElementById('loginWrap');
const app=document.getElementById('app');
const rolebtns=document.querySelectorAll('.role-btn');
const form=document.getElementById('loginForm');
const err=document.getElementById('loginError');
let selectedRole='';
rolebtns.forEach(b=>{
b.onclick=()=>{
rolebtns.forEach(x=>x.classList.remove('active'));
b.classList.add('active');
selectedRole=b.dataset.role;
err.textContent='';
};
});
form.onsubmit=e=>{
e.preventDefault();
const login=document.getElementById('loginUser').value.trim();
const pass=document.getElementById('loginPass').value;
if(!selectedRole){err.textContent='Выберите роль';return;}
const acc=ACCOUNTS[selectedRole];
if(login===selectedRole&&pass===acc.pass){
currentUser={key:selectedRole,...acc};
wrap.style.display='none';
app.classList.add('visible');
buildApp();
toast('Добро пожаловать, '+acc.name+'!','success');
}else{err.textContent='Неверный логин или пароль';}
};
}

// BUILD APP
function buildApp(){
document.querySelector('.topbar-user .av').style.background=currentUser.color;
document.querySelector('.topbar-user .av').textContent=currentUser.av;
document.querySelector('.topbar-user .name').textContent=currentUser.name;
document.querySelector('.topbar-user .role-tag').textContent=currentUser.role;
const sb=document.getElementById('sidebar');
const allowed=PAGES_BY_ROLE[currentUser.key];
sb.querySelectorAll('.side-item').forEach(it=>{
const pg=it.dataset.page;
it.style.display=allowed.includes(pg)?'flex':'none';
});
document.getElementById('sideLogout').onclick=()=>{
currentUser=null;
document.getElementById('app').classList.remove('visible');
document.getElementById('loginWrap').style.display='flex';
document.getElementById('loginForm').reset();
document.querySelectorAll('.role-btn').forEach(x=>x.classList.remove('active'));
};
sb.querySelectorAll('.side-item').forEach(it=>{
it.onclick=()=>navigateTo(it.dataset.page);
});
navigateTo('dashboard');
}

function navigateTo(page){
document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
document.querySelectorAll('.side-item').forEach(s=>s.classList.remove('active'));
const el=document.getElementById('page-'+page);
if(el){el.classList.add('active');renderPage(page);}
const si=document.querySelector(`.side-item[data-page="${page}"]`);
if(si)si.classList.add('active');
}

function renderPage(page){
switch(page){
case'dashboard':renderDashboard();break;
case'chatmon':renderChats();break;
case'violations':renderViolations();break;
case'team':renderTeam();break;
case'escalation':renderEscalation();break;
case'audit':renderAudit();break;
case'aiguard':renderAIGuard();break;
case'cybershield':renderCyberShield();break;
case'finance':renderFinance();break;
case'tickets':renderTickets();break;
case'faq':renderFAQ();break;
case'feedback':renderFeedback();break;
}
}

function renderDashboard(){
const s=document.getElementById('dash-stats');
const warns=db.violations.filter(v=>v.action==='warn').length;
const mutes=db.violations.filter(v=>v.action==='mute').length;
const bans=db.violations.filter(v=>v.action==='ban').length;
const openTix=db.tickets.filter(t=>t.status!=='resolved').length;
s.innerHTML=`
<div class="stat-card"><div class="label">Варнов</div><div class="value">${warns}</div><div class="change up">↑ сегодня</div></div>
<div class="stat-card"><div class="label">Мутов</div><div class="value">${mutes}</div></div>
<div class="stat-card"><div class="label">Банов</div><div class="value">${bans}</div></div>
<div class="stat-card"><div class="label">Открытых тикетов</div><div class="value">${openTix}</div></div>
<div class="stat-card"><div class="label">Чатов онлайн</div><div class="value">${db.chats.length}</div><div class="change up">● все активны</div></div>
<div class="stat-card"><div class="label">Эскалаций</div><div class="value">${db.escalations.filter(e=>e.status==='pending').length}</div></div>`;
const recent=document.getElementById('dash-recent');
recent.innerHTML=db.audit.slice(0,5).map(a=>`<div class="tl-item ${a.action}"><strong>${a.who}</strong> → ${a.action}: ${a.target} <span style="color:var(--txt4)">— ${a.detail}</span><div class="tl-time">${a.time}</div></div>`).join('');
}

function renderChats(){
const c=document.getElementById('chatList');
c.innerHTML=db.chats.map(ch=>`<div class="chat-item" onclick="toast('Открыт чат: ${ch.name}','info')"><div class="ch-status ${ch.status}"></div><div class="ch-name">${ch.name}</div><div class="ch-count">${ch.members} уч. · ${ch.messages} сообщ.</div></div>`).join('');
}

function renderViolations(){
const canWarn=true;
const canMute=currentUser.level>=2;
const canBan=currentUser.level>=3;
document.getElementById('btnMute').style.display=canMute?'inline-flex':'none';
document.getElementById('btnBan').style.display=canBan?'inline-flex':'none';
const tbody=document.getElementById('violBody');
tbody.innerHTML=db.violations.map(v=>`<tr>
<td>${v.user}</td><td><span class="tag tag-${v.type.toLowerCase()}">${v.type}</span></td>
<td>${v.reason}</td><td><span class="tag tag-${v.action}">${v.action}${v.duration?' ('+v.duration+')':''}</span></td>
<td>${v.by}</td><td>${v.date}</td>
<td><span class="tag tag-${v.status==='active'?'open':v.status==='appealed'?'pending':'ok'}">${v.status}</span></td>
</tr>`).join('');
const hist=document.getElementById('userHistory');
hist.innerHTML=Object.entries(db.users).map(([name,u])=>`<div class="card" style="padding:1rem"><strong>${name}</strong><span style="color:var(--txt4);margin-left:.5rem">${u.notes}</span><div style="margin-top:.5rem;font-size:12px;color:var(--txt3)">Варны: ${u.warns} · Муты: ${u.mutes} · Баны: ${u.bans}</div></div>`).join('');
}

function addViolation(action){
const modal=document.getElementById('violModal');
modal.querySelector('h3').textContent=action==='warn'?'Выдать предупреждение':action==='mute'?'Выдать мут':'Выдать бан';
document.getElementById('violAction').value=action;
document.getElementById('violDuration').parentElement.style.display=action==='mute'?'block':'none';
modal.parentElement.classList.add('visible');
}
function submitViolation(){
const user=document.getElementById('violUser').value.trim();
const level=document.getElementById('violLevel').value;
const reason=document.getElementById('violReason').value.trim();
const action=document.getElementById('violAction').value;
const duration=document.getElementById('violDuration').value;
if(!user||!reason){toast('Заполните все поля','error');return;}
if(!reason){toast('Причина обязательна! (Анти-ошибка)','error');return;}
const now=new Date();
const h=now.getHours();
if(action==='warn'&&currentUser.key==='junior'){
if(db.warnHour!==h){db.warnHour=h;db.warnCount=0;}
db.warnCount++;
if(db.warnCount>5){toast('Лимит: не более 5 варнов в час!','error');return;}
}
const v={id:Date.now(),user,type:level,reason,action,by:currentUser.key,date:now.toISOString().slice(0,16).replace('T',' '),status:'active',duration:action==='mute'?duration:''};
db.violations.unshift(v);
db.audit.unshift({time:now.toTimeString().slice(0,5),who:currentUser.key,action,target:user,detail:reason+' — '+level});
if(!db.users[user])db.users[user]={warns:0,mutes:0,bans:0,notes:''};
if(action==='warn')db.users[user].warns++;
if(action==='mute')db.users[user].mutes++;
if(action==='ban')db.users[user].bans++;
saveDB();
closeModal();
renderViolations();
toast(action.toUpperCase()+' выдан: '+user,'success');
}

function renderTeam(){
const c=document.getElementById('teamList');
const members=[
{name:'Айдана К.',role:'Junior Support',status:'online',warns:12,today:3},
{name:'Бекзат М.',role:'Junior Support',status:'online',warns:8,today:1},
{name:'Сауле Р.',role:'Middle Support',status:'online',warns:24,today:5},
{name:'Тимур А.',role:'Helper',status:'offline',warns:0,today:0}
];
c.innerHTML=members.map(m=>`<tr><td><strong>${m.name}</strong></td><td>${m.role}</td>
<td><span class="ch-status ${m.status}" style="display:inline-block;width:8px;height:8px;border-radius:50%"></span> ${m.status}</td>
<td>${m.warns}</td><td>${m.today}</td></tr>`).join('');
}

function renderEscalation(){
const c=document.getElementById('escList');
c.innerHTML=db.escalations.map(e=>`<div class="card" style="padding:1rem;display:flex;align-items:center;gap:1rem">
<span class="tag tag-${e.level.toLowerCase()}">${e.level}</span>
<div style="flex:1"><strong>${e.reason}</strong><div style="font-size:12px;color:var(--txt4)">Пользователь: ${e.user} · от ${e.from} · ${e.date}</div></div>
<span class="tag tag-${e.status==='pending'?'pending':'resolved'}">${e.status}</span>
${e.status==='pending'&&currentUser.level>=2?'<button class="btn-sm btn-primary" onclick="resolveEsc('+e.id+')">Разрешить</button>':''}
</div>`).join('');
}
function createEscalation(){
const reason=prompt('Причина эскалации:');
if(!reason)return;
const user=prompt('Пользователь:');
db.escalations.unshift({id:Date.now(),from:currentUser.key,reason,user:user||'—',level:'L2',status:'pending',date:new Date().toISOString().slice(0,16).replace('T',' ')});
saveDB();renderEscalation();toast('Эскалация создана','success');
}
function resolveEsc(id){
const e=db.escalations.find(x=>x.id===id);
if(e){e.status='resolved';saveDB();renderEscalation();toast('Эскалация разрешена','success');}
}

function renderAudit(){
const c=document.getElementById('auditBody');
c.innerHTML=db.audit.map(a=>`<tr><td>${a.time}</td><td>${a.who}</td><td>${a.action}</td><td>${a.target}</td><td>${a.detail}</td></tr>`).join('');
}

function renderAIGuard(){
const c=document.getElementById('aiContent');
c.innerHTML=`
<div class="ai-card"><h4>🤖 AI Guard — Статус</h4><p style="color:var(--txt2);font-size:13px;margin-bottom:1rem">Система автоматической фильтрации контента в реальном времени</p>
<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:1rem;margin-bottom:1rem">
<div><div style="font-size:11px;color:var(--txt4)">Токсичность</div><div class="ai-meter"><div class="ai-meter-fill high"></div></div><div style="font-size:20px;font-weight:700;color:var(--rose)">78%</div></div>
<div><div style="font-size:11px;color:var(--txt4)">Спам</div><div class="ai-meter"><div class="ai-meter-fill mid"></div></div><div style="font-size:20px;font-weight:700;color:var(--gold)">45%</div></div>
<div><div style="font-size:11px;color:var(--txt4)">Буллинг</div><div class="ai-meter"><div class="ai-meter-fill low"></div></div><div style="font-size:20px;font-weight:700;color:var(--mint)">12%</div></div>
</div></div>
<div class="ai-card"><h4>📋 Последние срабатывания</h4>
<div class="ai-log"><span class="time">[15:23]</span> <span class="danger">BLOCK</span> Артём К. → "сообщение удалено" <span class="warn">(токсичность: 92%)</span><br>
<span class="time">[15:10]</span> <span class="warn">FLAG</span> Нурлан А. → подозрительная активность <span class="acc">(спам: 67%)</span><br>
<span class="time">[14:45]</span> <span class="ok">PASS</span> Камила С. → нормальное сообщение <span class="ok">(чисто: 98%)</span><br>
<span class="time">[14:20]</span> <span class="danger">ALERT</span> Максим П. → потенциальный буллинг <span class="warn">(L3 рекомендация)</span></div></div>
<div class="card"><h3>Бан-ворд лист</h3><div id="banwords" style="display:flex;flex-wrap:wrap;gap:.5rem;margin-bottom:1rem"></div>
<div style="display:flex;gap:.5rem"><input id="newBanword" placeholder="Добавить слово..." style="flex:1;height:36px;padding:0 12px;border-radius:6px;border:1px solid var(--line2);background:var(--bg3);color:var(--txt);font-size:13px">
<button class="btn-sm btn-primary" onclick="addBanword()">Добавить</button></div></div>`;
renderBanwords();
}
function renderBanwords(){
const words=JSON.parse(localStorage.getItem('banwords')||'["спам","оскорбление","дурак"]');
const c=document.getElementById('banwords');
if(c)c.innerHTML=words.map((w,i)=>`<span class="tag tag-ban" style="cursor:pointer" onclick="removeBanword(${i})">${w} ✕</span>`).join('');
}
function addBanword(){
const inp=document.getElementById('newBanword');
const w=inp.value.trim();if(!w)return;
const words=JSON.parse(localStorage.getItem('banwords')||'[]');
words.push(w);localStorage.setItem('banwords',JSON.stringify(words));
inp.value='';renderBanwords();toast('Слово добавлено в бан-лист','success');
}
function removeBanword(i){
const words=JSON.parse(localStorage.getItem('banwords')||'[]');
words.splice(i,1);localStorage.setItem('banwords',JSON.stringify(words));
renderBanwords();toast('Слово удалено','info');
}

function renderTickets(){
const c=document.getElementById('ticketList');
c.innerHTML=db.tickets.map(t=>`<div class="ticket-card">
<div class="t-id">#${t.id}</div><div class="t-title">${t.title}</div>
<div class="t-user">${t.user}</div><span class="tag tag-${t.status}">${t.status}</span>
${t.status!=='resolved'?`<button class="btn-sm btn-ghost" onclick="resolveTicket(${t.id})">Закрыть</button>`:''}</div>`).join('');
}
function createTicket(){
const title=prompt('Тема тикета:');if(!title)return;
const user=prompt('Пользователь:');
db.tickets.unshift({id:Date.now()%10000,title,user:user||'—',status:'open',priority:'medium',date:new Date().toISOString().slice(0,16).replace('T',' ')});
saveDB();renderTickets();toast('Тикет создан','success');
}
function resolveTicket(id){
const t=db.tickets.find(x=>x.id===id);
if(t){t.status='resolved';saveDB();renderTickets();toast('Тикет закрыт','success');}
}

function renderFAQ(){
const c=document.getElementById('faqList');
c.innerHTML=db.faq.map((f,i)=>`<div class="card" style="padding:1rem"><strong>${f.q}</strong><p style="color:var(--txt3);font-size:13px;margin-top:.5rem">${f.a}</p><div style="font-size:11px;color:var(--txt4);margin-top:.5rem">Просмотров: ${f.views}</div></div>`).join('');
}

function renderFeedback(){
document.getElementById('fbContent').innerHTML=`<div class="empty"><div class="ic">💬</div><p>Обратная связь от пользователей появится здесь</p><button class="btn-sm btn-primary" style="margin-top:1rem" onclick="toast('Функция сбора обратной связи активирована','success')">Активировать сбор</button></div>`;
}

// ==================== CYBERSHIELD ====================
function getSecurityDB(){
if(!db.security){
db.security={
threats:[
{id:1,name:'SQL Injection попытка',severity:'critical',source:'192.168.1.45',target:'/api/users',time:'2026-05-05 09:12',status:'blocked'},
{id:2,name:'Brute-force атака',severity:'high',source:'10.0.0.88',target:'/auth/login',time:'2026-05-05 08:45',status:'blocked'},
{id:3,name:'XSS в комментариях',severity:'high',source:'172.16.0.12',target:'/api/comments',time:'2026-05-05 07:30',status:'mitigated'},
{id:4,name:'DDoS — аномальный трафик',severity:'critical',source:'Множественные',target:'Главный шлюз',time:'2026-05-04 22:15',status:'resolved'},
{id:5,name:'Подозрительный скан портов',severity:'medium',source:'10.0.0.200',target:'Порты 22,80,443',time:'2026-05-04 18:40',status:'watching'},
{id:6,name:'Устаревший SSL-сертификат',severity:'low',source:'Внутренний',target:'api.school.kz',time:'2026-05-04 12:00',status:'resolved'}
],
blockedIPs:['192.168.1.45','10.0.0.88','45.33.12.7','103.21.244.0'],
firewallRules:[
{name:'Блок SQL-инъекций',enabled:true,hits:342},
{name:'Rate-limit /auth',enabled:true,hits:1205},
{name:'WAF фильтр XSS',enabled:true,hits:89},
{name:'Гео-блокировка',enabled:false,hits:0},
{name:'DDoS Protection L7',enabled:true,hits:2840}
],
scanHistory:[
{date:'2026-05-05 06:00',result:'passed',vulns:0},
{date:'2026-05-04 06:00',result:'warning',vulns:2},
{date:'2026-05-03 06:00',result:'passed',vulns:0}
]
};
saveDB();
}
return db.security;
}

function renderCyberShield(){
const sec=getSecurityDB();
const c=document.getElementById('cyberContent');
const activeThreats=sec.threats.filter(t=>t.status==='blocked'||t.status==='watching').length;
const critCount=sec.threats.filter(t=>t.severity==='critical').length;
const blockedCount=sec.blockedIPs.length;
const rulesActive=sec.firewallRules.filter(r=>r.enabled).length;

c.innerHTML=`
<div class="cyber-status-grid">
<div class="cyber-status-card"><div class="cs-icon" style="background:rgba(86,212,168,.1);color:var(--mint)">🛡️</div><div class="cs-label">Статус защиты</div><div class="cs-value cs-ok">Активна</div><div class="cs-sub cs-ok"><span class="live-dot"></span> Мониторинг 24/7</div></div>
<div class="cyber-status-card"><div class="cs-icon" style="background:rgba(247,98,104,.1);color:var(--rose)">⚠️</div><div class="cs-label">Активные угрозы</div><div class="cs-value">${activeThreats}</div><div class="cs-sub ${critCount>0?'cs-danger':'cs-ok'}">${critCount} критических</div></div>
<div class="cyber-status-card"><div class="cs-icon" style="background:rgba(78,167,252,.1);color:var(--blue)">🚫</div><div class="cs-label">Заблокированных IP</div><div class="cs-value">${blockedCount}</div><div class="cs-sub cs-info">↑ +2 за сегодня</div></div>
<div class="cyber-status-card"><div class="cs-icon" style="background:rgba(139,92,246,.1);color:var(--plum)">🔥</div><div class="cs-label">Правил Firewall</div><div class="cs-value">${rulesActive}/${sec.firewallRules.length}</div><div class="cs-sub cs-ok">Активны</div></div>
</div>

<div class="shield-card danger">
<h4>🚨 Обнаруженные угрозы</h4>
<div class="threat-list">
${sec.threats.map(t=>`<div class="threat-item">
<div class="t-sev ${t.severity}"></div>
<div class="t-info"><div class="t-name">${t.name}</div><div class="t-detail">${t.source} → ${t.target}</div></div>
<span class="tag tag-${t.severity}">${t.severity}</span>
<span class="tag tag-${t.status==='blocked'?'ban':t.status==='resolved'?'ok':t.status==='mitigated'?'mute':'pending'}">${t.status}</span>
<div class="t-time">${t.time}</div>
</div>`).join('')}
</div>
</div>

<div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem">
<div class="shield-card purple">
<h4>🔥 Правила Firewall</h4>
${sec.firewallRules.map((r,i)=>`<div style="display:flex;align-items:center;gap:.75rem;padding:.5rem 0;border-bottom:1px solid rgba(255,255,255,.05)">
<div style="width:36px;height:20px;border-radius:10px;background:${r.enabled?'var(--mint)':'rgba(255,255,255,.1)'};cursor:pointer;position:relative;transition:all .2s" onclick="toggleFirewall(${i})"><div style="width:16px;height:16px;border-radius:50%;background:#fff;position:absolute;top:2px;${r.enabled?'right:2px':'left:2px'};transition:all .2s;box-shadow:0 1px 4px rgba(0,0,0,.3)"></div></div>
<span style="flex:1;font-size:13px">${r.name}</span>
<span style="font-size:11px;color:var(--txt4);font-family:'JetBrains Mono',monospace">${r.hits} hits</span>
</div>`).join('')}
</div>

<div class="shield-card">
<h4>🚫 Заблокированные IP</h4>
<table class="ip-table">
<thead><tr><th>IP адрес</th><th>Статус</th><th>Действие</th></tr></thead>
<tbody>
${sec.blockedIPs.map((ip,i)=>`<tr><td>${ip}</td><td class="ip-blocked">Заблокирован</td><td><button class="btn-sm btn-ghost" style="height:24px;padding:0 8px;font-size:10px" onclick="unblockIP(${i})">Разблок.</button></td></tr>`).join('')}
</tbody>
</table>
<div style="display:flex;gap:.5rem;margin-top:.75rem">
<input id="newBlockIP" placeholder="IP адрес..." style="flex:1;height:32px;padding:0 10px;border-radius:6px;border:1px solid var(--line2);background:var(--bg3);color:var(--txt);font-size:12px;font-family:'JetBrains Mono',monospace">
<button class="btn-sm btn-danger" onclick="blockIP()">Блокировать</button>
</div>
</div>
</div>

<div class="shield-card warn">
<h4>📊 Метрики безопасности</h4>
<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:1.5rem">
<div><div style="font-size:11px;color:var(--txt4);margin-bottom:.25rem">SSL шифрование</div><div class="shield-meter"><div class="shield-meter-fill" style="width:100%;background:var(--mint)"></div></div><div style="font-size:13px;font-weight:600;color:var(--mint)">100%</div></div>
<div><div style="font-size:11px;color:var(--txt4);margin-bottom:.25rem">Firewall эффективность</div><div class="shield-meter"><div class="shield-meter-fill" style="width:94%;background:var(--mint)"></div></div><div style="font-size:13px;font-weight:600;color:var(--mint)">94%</div></div>
<div><div style="font-size:11px;color:var(--txt4);margin-bottom:.25rem">Уязвимости</div><div class="shield-meter"><div class="shield-meter-fill" style="width:8%;background:var(--rose)"></div></div><div style="font-size:13px;font-weight:600;color:var(--mint)">Низкий риск</div></div>
</div>
</div>

<div class="shield-card purple" id="scanSection">
<h4>🔍 Последние сканирования</h4>
${sec.scanHistory.map(s=>`<div style="display:flex;align-items:center;gap:1rem;padding:.4rem 0">
<span style="font-size:11px;font-family:'JetBrains Mono',monospace;color:var(--txt4)">${s.date}</span>
<span class="tag tag-${s.result==='passed'?'ok':'pending'}">${s.result==='passed'?'✓ Чисто':'⚠ '+s.vulns+' уязвим.'}</span>
</div>`).join('')}
</div>

<div class="shield-card">
<h4>📋 Лог безопасности (Live)</h4>
<div class="ai-log" id="securityLog">
<span class="time">[09:12]</span> <span class="danger">BLOCK</span> SQL Injection → 192.168.1.45 <span class="warn">(DROP)</span><br>
<span class="time">[08:45]</span> <span class="danger">BLOCK</span> Brute-force → 10.0.0.88 <span class="warn">(5 попыток/сек)</span><br>
<span class="time">[07:30]</span> <span class="warn">MITIGATE</span> XSS фильтр → 172.16.0.12 <span class="acc">(sanitized)</span><br>
<span class="time">[06:00]</span> <span class="ok">SCAN</span> Автосканирование завершено <span class="ok">(0 уязвимостей)</span><br>
<span class="time">[05:15]</span> <span class="ok">UPDATE</span> WAF правила обновлены <span class="ok">(v2.4.1)</span><br>
<span class="time">[03:00]</span> <span class="ok">CERT</span> SSL-сертификат проверен <span class="ok">(valid)</span>
</div>
</div>`;
}

function runSecurityScan(){
toast('Запуск сканирования безопасности...','info');
const sec=getSecurityDB();
sec.scanHistory.unshift({date:new Date().toISOString().slice(0,16).replace('T',' '),result:'passed',vulns:0});
saveDB();
setTimeout(()=>{toast('✓ Сканирование завершено: угроз не обнаружено','success');renderCyberShield();},2000);
}
function exportSecurityReport(){toast('📄 Отчёт безопасности экспортирован','success');}
function toggleFirewall(i){
const sec=getSecurityDB();
sec.firewallRules[i].enabled=!sec.firewallRules[i].enabled;
saveDB();renderCyberShield();
toast(sec.firewallRules[i].name+': '+(sec.firewallRules[i].enabled?'включено':'выключено'),'info');
}
function blockIP(){
const inp=document.getElementById('newBlockIP');
const ip=inp.value.trim();if(!ip)return;
const sec=getSecurityDB();
if(sec.blockedIPs.includes(ip)){toast('IP уже заблокирован','error');return;}
sec.blockedIPs.push(ip);saveDB();inp.value='';renderCyberShield();toast('IP '+ip+' заблокирован','success');
}
function unblockIP(i){
const sec=getSecurityDB();
const ip=sec.blockedIPs[i];
sec.blockedIPs.splice(i,1);saveDB();renderCyberShield();toast('IP '+ip+' разблокирован','info');
}

// ==================== FINANCE ====================
function getFinanceDB(){
if(!db.finance){
db.finance={
transactions:[
{id:1,name:'Оплата подписки Premium',category:'Доход',type:'income',amount:45000,date:'2026-05-05',from:'Школа №15'},
{id:2,name:'Серверная инфраструктура',category:'IT расходы',type:'expense',amount:28000,date:'2026-05-04',from:'AWS'},
{id:3,name:'Зарплата модераторов',category:'Персонал',type:'expense',amount:180000,date:'2026-05-01',from:'Фонд ЗП'},
{id:4,name:'Лицензия SchoolMind Pro',category:'Доход',type:'income',amount:120000,date:'2026-05-01',from:'Школа №7'},
{id:5,name:'Маркетинг — Google Ads',category:'Маркетинг',type:'expense',amount:35000,date:'2026-04-30',from:'Google'},
{id:6,name:'Техподдержка — аутсорс',category:'IT расходы',type:'expense',amount:15000,date:'2026-04-28',from:'Support Co.'},
{id:7,name:'Подписка Школа №22',category:'Доход',type:'income',amount:45000,date:'2026-04-25',from:'Школа №22'},
{id:8,name:'Оплата домена и хостинга',category:'IT расходы',type:'expense',amount:8500,date:'2026-04-20',from:'Reg.ru'}
],
invoices:[
{id:'INV-001',to:'Школа №15',amount:45000,status:'paid',date:'2026-05-05'},
{id:'INV-002',to:'Школа №7',amount:120000,status:'paid',date:'2026-05-01'},
{id:'INV-003',to:'Школа №22',amount:45000,status:'paid',date:'2026-04-25'},
{id:'INV-004',to:'Лицей Назарбаев',amount:85000,status:'unpaid',date:'2026-05-03'},
{id:'INV-005',to:'Гимназия №3',amount:60000,status:'partial',date:'2026-04-28'}
],
budgets:[
{name:'IT инфраструктура',spent:51500,total:80000,color:'var(--blue)'},
{name:'Персонал',spent:180000,total:250000,color:'var(--plum)'},
{name:'Маркетинг',spent:35000,total:50000,color:'var(--gold)'},
{name:'R&D',spent:12000,total:100000,color:'var(--mint)'},
{name:'Офис',spent:22000,total:30000,color:'var(--pink)'}
],
monthlyData:[
{month:'Янв',income:180000,expense:140000},
{month:'Фев',income:195000,expense:155000},
{month:'Мар',income:210000,expense:148000},
{month:'Апр',income:255000,expense:168000},
{month:'Май',income:210000,expense:125000}
]
};
saveDB();
}
return db.finance;
}

function renderFinance(){
const fin=getFinanceDB();
const c=document.getElementById('financeContent');
const totalIncome=fin.transactions.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
const totalExpense=fin.transactions.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);
const balance=totalIncome-totalExpense;
const unpaidInv=fin.invoices.filter(i=>i.status!=='paid').reduce((s,i)=>s+i.amount,0);

const fmt=n=>n.toLocaleString('ru-RU')+'₸';

c.innerHTML=`
<div class="fin-stats-grid">
<div class="fin-stat"><div class="fs-icon" style="background:rgba(86,212,168,.1);color:var(--mint)">💵</div><div class="fs-label">Общий доход</div><div class="fs-value" style="color:var(--mint)">${fmt(totalIncome)}</div><div class="fs-change up">↑ +12% к пред. месяцу</div></div>
<div class="fin-stat"><div class="fs-icon" style="background:rgba(247,98,104,.1);color:var(--rose)">💸</div><div class="fs-label">Расходы</div><div class="fs-value" style="color:var(--rose)">${fmt(totalExpense)}</div><div class="fs-change down">↑ +5% к пред. месяцу</div></div>
<div class="fin-stat"><div class="fs-icon" style="background:rgba(78,167,252,.1);color:var(--blue)">📊</div><div class="fs-label">Баланс</div><div class="fs-value" style="color:${balance>=0?'var(--mint)':'var(--rose)'}">${fmt(balance)}</div><div class="fs-change ${balance>=0?'up':'down'}">${balance>=0?'Прибыль':'Убыток'}</div></div>
<div class="fin-stat"><div class="fs-icon" style="background:rgba(233,179,65,.1);color:var(--gold)">📄</div><div class="fs-label">Неоплаченные счета</div><div class="fs-value" style="color:var(--gold)">${fmt(unpaidInv)}</div><div class="fs-change cs-warn">${fin.invoices.filter(i=>i.status!=='paid').length} счёт(а)</div></div>
</div>

<div class="fin-card-grid">
<div class="fin-card">
<h4>📈 Доходы и расходы по месяцам</h4>
<div style="display:flex;gap:2rem;margin-bottom:.75rem"><div style="display:flex;align-items:center;gap:6px;font-size:11px;color:var(--txt4)"><div style="width:10px;height:10px;border-radius:2px;background:var(--mint)"></div>Доходы</div><div style="display:flex;align-items:center;gap:6px;font-size:11px;color:var(--txt4)"><div style="width:10px;height:10px;border-radius:2px;background:var(--rose)"></div>Расходы</div></div>
<div class="chart-bar-wrap" style="margin-bottom:2rem">
${fin.monthlyData.map(m=>{const maxV=Math.max(...fin.monthlyData.map(d=>Math.max(d.income,d.expense)));return`<div class="chart-bar" style="height:${(m.income/maxV)*100}%;background:var(--mint)"><div class="cb-val">${Math.round(m.income/1000)}k</div><div class="cb-label">${m.month}</div></div><div class="chart-bar" style="height:${(m.expense/maxV)*100}%;background:var(--rose);opacity:.7"><div class="cb-val">${Math.round(m.expense/1000)}k</div></div>`;}).join('')}
</div>
</div>

<div class="fin-card">
<h4>💼 Бюджеты</h4>
${fin.budgets.map(b=>{const pct=Math.round((b.spent/b.total)*100);return`<div class="budget-row">
<div class="br-name">${b.name}</div>
<div class="br-bar"><div class="br-fill" style="width:${pct}%;background:${pct>90?'var(--rose)':pct>70?'var(--gold)':b.color}"></div></div>
<div class="br-amount">${fmt(b.spent)} / ${fmt(b.total)}</div>
</div>`;}).join('')}
</div>
</div>

<div class="fin-card">
<h4>🔄 Последние транзакции</h4>
<div class="tx-list">
${fin.transactions.map(t=>`<div class="tx-item">
<div class="tx-icon" style="background:${t.type==='income'?'rgba(86,212,168,.1)':'rgba(247,98,104,.1)'}">
${t.type==='income'?'📥':'📤'}
</div>
<div class="tx-info"><div class="tx-name">${t.name}</div><div class="tx-cat">${t.category} · ${t.from}</div></div>
<div class="tx-amount ${t.type}">${t.type==='income'?'+':'-'}${fmt(t.amount)}</div>
<div class="tx-date">${t.date}</div>
</div>`).join('')}
</div>
</div>

<div class="fin-card">
<h4>📄 Счета и инвойсы</h4>
${fin.invoices.map(inv=>`<div class="invoice-card">
<div class="inv-id">${inv.id}</div>
<div class="inv-to">${inv.to}</div>
<div class="inv-amount">${fmt(inv.amount)}</div>
<span class="tag tag-${inv.status}">${inv.status==='paid'?'Оплачен':inv.status==='unpaid'?'Не оплачен':'Частично'}</span>
<div class="tx-date">${inv.date}</div>
${inv.status!=='paid'?`<button class="btn-sm btn-primary" style="height:26px;padding:0 10px;font-size:10px" onclick="markInvoicePaid('${inv.id}')">Отметить</button>`:''}
</div>`).join('')}
</div>`;
}

function addTransaction(){
const name=prompt('Название транзакции:');if(!name)return;
const typeStr=prompt('Тип (income/expense):','expense');
const type=(typeStr==='income')?'income':'expense';
const amountStr=prompt('Сумма (₸):','10000');
const amount=parseInt(amountStr)||0;if(!amount)return;
const category=prompt('Категория:',type==='income'?'Доход':'IT расходы');
const fin=getFinanceDB();
fin.transactions.unshift({id:Date.now(),name,category:category||'Другое',type,amount,date:new Date().toISOString().slice(0,10),from:'—'});
saveDB();renderFinance();toast('Транзакция добавлена','success');
}
function exportFinanceReport(){toast('📊 Финансовый отчёт экспортирован','success');}
function markInvoicePaid(id){
const fin=getFinanceDB();
const inv=fin.invoices.find(i=>i.id===id);
if(inv){inv.status='paid';saveDB();renderFinance();toast('Счёт '+id+' отмечен как оплаченный','success');}
}

function closeModal(){document.querySelectorAll('.modal-overlay').forEach(m=>m.classList.remove('visible'));}
document.addEventListener('DOMContentLoaded',()=>{initDB();initLogin();});

