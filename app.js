const STORAGE_KEY = 'yantu-study-desk-v1';
const $ = (s, p = document) => p.querySelector(s);
const $$ = (s, p = document) => [...p.querySelectorAll(s)];

const defaultTasks = () => [
  { id: uid(), title: '英语单词 · 词汇记忆与复习', subject: '英语', period: '早间', duration: 1.5, priority: 'high', done: false },
  { id: uid(), title: '408计算机 · 上午学习', subject: '408计算机', period: '上午', duration: 2, priority: 'high', done: false },
  { id: uid(), title: '数学二 · 上午学习', subject: '数学二', period: '上午', duration: 2, priority: 'high', done: false },
  { id: uid(), title: '408计算机 · 下午学习', subject: '408计算机', period: '下午', duration: 2, priority: 'normal', done: false },
  { id: uid(), title: '数学二 · 下午学习', subject: '数学二', period: '下午', duration: 2, priority: 'normal', done: false },
  { id: uid(), title: '机动学习 · 查漏补缺', subject: '机动学习', period: '晚上', duration: 1, priority: 'normal', done: false }
];

function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function localDateKey(date = new Date()) { const y=date.getFullYear(),m=String(date.getMonth()+1).padStart(2,'0'),d=String(date.getDate()).padStart(2,'0'); return `${y}-${m}-${d}`; }
function loadState() { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; } catch { return {}; } }
let state = Object.assign({ tasks:{}, reviews:{}, memos:[], quickMemos:{}, words:{}, english:{}, examDate:'2026-12-19', dark:false }, loadState());
let selectedDate = localDateKey();
let dateAnchor = new Date();
let taskFilter = 'all';
let memoFilter = 'all';
let timer = { total: 5400, remaining: 5400, running: false, id: null };

function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function getTasks(key = selectedDate) { if (!state.tasks[key]) { state.tasks[key] = defaultTasks(); save(); } return state.tasks[key]; }
function formatHours(n) { return Number.isInteger(n) ? `${n}h` : `${n.toFixed(1)}h`; }
function toast(msg) { const el=$('#toast'); el.textContent=msg; el.classList.add('show'); clearTimeout(el._t); el._t=setTimeout(()=>el.classList.remove('show'),1800); }
function openModal(id) { $(`#${id}`).classList.add('open'); $(`#${id}`).setAttribute('aria-hidden','false'); setTimeout(()=>$('input,textarea', $(`#${id}`))?.focus(), 80); }
function closeModal(id) { $(`#${id}`).classList.remove('open'); $(`#${id}`).setAttribute('aria-hidden','true'); }

function initDate() {
  const now = new Date();
  const weeks=['星期日','星期一','星期二','星期三','星期四','星期五','星期六'];
  $('#todayWeek').textContent=weeks[now.getDay()];
  $('#todayDate').textContent=`${now.getFullYear()}年${now.getMonth()+1}月${now.getDate()}日`;
  const h=now.getHours(); $('#greeting').textContent=h<6?'夜深了':h<11?'早上好':h<14?'中午好':h<18?'下午好':'晚上好';
  updateCountdown(); renderDateStrip();
}

function renderDateStrip() {
  const strip=$('#dateStrip'); strip.innerHTML='';
  const center=new Date(dateAnchor); const day=center.getDay(); const mondayOffset=day===0?-6:1-day; center.setDate(center.getDate()+mondayOffset);
  const weeks=['日','一','二','三','四','五','六'];
  for(let i=0;i<7;i++) { const d=new Date(center); d.setDate(center.getDate()+i); const key=localDateKey(d); const b=document.createElement('button'); b.className=`date-chip${key===selectedDate?' active':''}${key===localDateKey()?' today':''}`; b.innerHTML=`<span>周${weeks[d.getDay()]}</span><strong>${d.getDate()}</strong>`; b.onclick=()=>{selectedDate=key; dateAnchor=new Date(d); renderDateStrip(); renderAllForDate();}; strip.appendChild(b); }
}

function tagClass(subject) { if(subject.includes('408')) return 'tag-408'; if(subject.includes('数学')) return 'tag-math'; if(subject.includes('英语')) return 'tag-english'; if(subject.includes('机动')) return 'tag-flex'; return 'tag-other'; }
function renderTasks() {
  const tasks=getTasks(); const visible=tasks.filter(t=>taskFilter==='all'||(taskFilter==='done'?t.done:!t.done)); const list=$('#taskList');
  list.innerHTML=visible.length?'':'<div class="empty-state"><span>☕</span>这里暂时没有任务</div>';
  visible.forEach(t=>{ const item=document.createElement('div'); item.className=`task-item${t.done?' completed':''}`; item.innerHTML=`<input class="task-check" type="checkbox" ${t.done?'checked':''} aria-label="完成任务"><div class="task-content"><strong>${escapeHTML(t.title)}${t.priority==='high'?'<span class="priority-dot">•</span>':''}</strong><small><span>${escapeHTML(t.period)}</span><span>预计 ${formatHours(Number(t.duration))}</span></small></div><span class="subject-tag ${tagClass(t.subject)}">${escapeHTML(t.subject)}</span><button class="task-delete" title="删除任务">×</button>`;
    $('.task-check',item).onchange=e=>{t.done=e.target.checked; save(); renderTasks(); updateDashboard();};
    $('.task-delete',item).onclick=()=>{ if(confirm(`确定删除“${t.title}”吗？`)){state.tasks[selectedDate]=tasks.filter(x=>x.id!==t.id);save();renderTasks();updateDashboard();toast('任务已删除');} };
    list.appendChild(item);
  });
  const done=tasks.filter(t=>t.done).length; $('#taskSummary').textContent=`共 ${tasks.length} 项任务 · 已完成 ${done} 项`;
}

function updateDashboard() {
  const tasks=getTasks(); const done=tasks.filter(t=>t.done).length; const pct=tasks.length?Math.round(done/tasks.length*100):0;
  $('#progressPercent').textContent=`${pct}%`; $('#progressRing').style.setProperty('--progress',pct); $('#progressDetail').textContent=`${done} / ${tasks.length} 项已完成`;
  $('#progressTitle').textContent=pct===100?'今日计划全部完成！':pct>=60?'状态不错，继续保持':pct>0?'已经迈出第一步': '开始今天的学习吧';
  const totals={}; tasks.forEach(t=>totals[t.subject]=(totals[t.subject]||0)+Number(t.duration)); const total=Object.values(totals).reduce((a,b)=>a+b,0); $('#totalHours').textContent=formatHours(total);
  const colors=['#607f99','#d29a55','#608568','#94738e','#7d847b']; $('#subjectBars').innerHTML=Object.entries(totals).map(([name,h],i)=>`<div class="subject-row"><span>${escapeHTML(name)}</span><div class="bar-track"><i style="width:${total?h/total*100:0}%;background:${colors[i%colors.length]}"></i></div><strong>${formatHours(h)}</strong></div>`).join('') || '<div class="empty-state">暂无科目数据</div>';
  $('#streakDays').textContent=calculateStreak();
}

function calculateStreak() { let count=0,d=new Date(); for(let i=0;i<365;i++){const ts=state.tasks[localDateKey(d)];if(ts&&ts.length&&ts.every(t=>t.done))count++;else if(i>0||ts)break;d.setDate(d.getDate()-1);}return count; }
function renderQuickMemo(){ $('#quickMemo').value=state.quickMemos[selectedDate]||''; }
function renderAllForDate(){ renderTasks(); updateDashboard(); renderQuickMemo(); renderReview(); renderEnglish(); }

function updateCountdown(){ const exam=new Date(`${state.examDate}T09:00:00`),now=new Date(); const days=Math.max(0,Math.ceil((exam-now)/86400000));$('#countdownDays').textContent=days;const start=new Date(exam);start.setFullYear(exam.getFullYear()-1);const pct=Math.min(100,Math.max(0,(now-start)/(exam-start)*100));$('#countdownProgress').style.width=`${pct}%`; }

function switchPage(page){ $$('.page').forEach(p=>p.classList.toggle('active',p.id===`page-${page}`)); $$('.nav-item').forEach(n=>n.classList.toggle('active',n.dataset.page===page)); $('#sidebar').classList.remove('open');$('#sidebarMask').classList.remove('open'); window.scrollTo({top:0,behavior:'smooth'}); }

function renderReview(){ const r=state.reviews[selectedDate]||{mood:'',score:7,win:'',block:'',tomorrow:'',knowledge:{'408计算机':60,'数学二':60,'英语':60}}; state.reviews[selectedDate]=r; $$('.review-date-label').forEach(x=>x.textContent=selectedDate); $$('#moodRow button').forEach(b=>b.classList.toggle('active',b.dataset.mood===r.mood)); $$('.review-field').forEach(f=>f.value=r[f.dataset.field]||''); $('#scoreSlider').value=r.score;$('#scoreValue').textContent=r.score; const box=$('#knowledgeSliders');box.innerHTML='';Object.entries(r.knowledge).forEach(([name,val])=>{const row=document.createElement('div');row.className='knowledge-row';row.innerHTML=`<div><span>${name}</span><strong>${val}%</strong></div><input type="range" min="0" max="100" step="10" value="${val}">`;const input=$('input',row);input.oninput=()=>{$('strong',row).textContent=`${input.value}%`;r.knowledge[name]=Number(input.value);save();};box.appendChild(row);});save(); }

function renderMemos(){ const q=$('#memoSearch').value.trim().toLowerCase(); const filtered=state.memos.filter(m=>(memoFilter==='all'||m.category===memoFilter)&&m.content.toLowerCase().includes(q)); const grid=$('#memoGrid');grid.innerHTML='';if(!filtered.length){grid.innerHTML='<div class="empty-memo">还没有符合条件的便签，记下第一个念头吧。</div>';return;} filtered.sort((a,b)=>b.created-a.created).forEach(m=>{const card=document.createElement('article');card.className='memo-card';card.dataset.category=m.category;card.innerHTML=`<div class="memo-card-head"><span class="memo-category">${m.category}</span><button class="memo-delete" title="删除">×</button></div><p>${escapeHTML(m.content)}</p><time>${new Date(m.created).toLocaleString('zh-CN',{month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'})}</time>`;$('.memo-delete',card).onclick=()=>{state.memos=state.memos.filter(x=>x.id!==m.id);save();renderMemos();toast('便签已删除');};grid.appendChild(card);}); }

function englishForDate(){ if(!state.english[selectedDate])state.english[selectedDate]={wordsLearned:0,checks:{}}; return state.english[selectedDate]; }
function renderEnglish(){ const e=englishForDate();$('#wordsLearned').textContent=e.wordsLearned||0;$$('[data-english-check]').forEach(c=>c.checked=!!e.checks[c.dataset.englishCheck]); const words=state.words[selectedDate]||[];$('#wordCount').textContent=`${words.length} 个词`;const list=$('#wordList');list.innerHTML=words.map(w=>`<div class="word-item" data-id="${w.id}"><div><strong>${escapeHTML(w.word)}</strong><small>${escapeHTML(w.meaning)}</small></div><button>×</button></div>`).join('')||'<div class="empty-state">今天还没有记录生词</div>';$$('.word-item button',list).forEach(b=>b.onclick=()=>{const id=b.closest('.word-item').dataset.id;state.words[selectedDate]=words.filter(w=>w.id!==id);save();renderEnglish();}); $('#englishStreak').textContent=calculateEnglishStreak();save(); }
function calculateEnglishStreak(){let c=0,d=new Date();for(let i=0;i<365;i++){const e=state.english[localDateKey(d)];if(e&&(e.wordsLearned>0||Object.values(e.checks||{}).some(Boolean)))c++;else if(i>0||e)break;d.setDate(d.getDate()-1);}return c;}

function escapeHTML(str=''){return String(str).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));}
function updateTimer(){const h=String(Math.floor(timer.remaining/3600)).padStart(2,'0'),m=String(Math.floor(timer.remaining%3600/60)).padStart(2,'0'),s=String(timer.remaining%60).padStart(2,'0');$('#bigTimer').textContent=`${h}:${m}:${s}`;$('#timerProgress').style.width=`${(timer.total-timer.remaining)/timer.total*100}%`;}
function toggleTimer(){timer.running=!timer.running;const btn=$('#timerToggle');btn.innerHTML=timer.running?'<span>Ⅱ</span> 暂停专注':'<span>▶</span> 继续专注';if(timer.running){timer.id=setInterval(()=>{timer.remaining--;updateTimer();if(timer.remaining<=0){clearInterval(timer.id);timer.running=false;btn.innerHTML='<span>✓</span> 已完成';toast('英语专注完成，辛苦啦！');}},1000);}else clearInterval(timer.id);}

function bindEvents(){
  $$('.nav-item').forEach(b=>b.onclick=()=>switchPage(b.dataset.page)); $$('[data-jump]').forEach(b=>b.onclick=()=>switchPage(b.dataset.jump));
  $('#menuButton').onclick=()=>{$('#sidebar').classList.add('open');$('#sidebarMask').classList.add('open');};$('#sidebarClose').onclick=$('#sidebarMask').onclick=()=>{$('#sidebar').classList.remove('open');$('#sidebarMask').classList.remove('open');};
  $('#datePrev').onclick=()=>{dateAnchor.setDate(dateAnchor.getDate()-7);renderDateStrip();};$('#dateNext').onclick=()=>{dateAnchor.setDate(dateAnchor.getDate()+7);renderDateStrip();};
  $$('.filter-tabs button').forEach(b=>b.onclick=()=>{taskFilter=b.dataset.filter;$$('.filter-tabs button').forEach(x=>x.classList.toggle('active',x===b));renderTasks();});
  $('#addTaskTop').onclick=$('#addTaskInline').onclick=()=>openModal('taskModal');$$('[data-close-modal]').forEach(b=>b.onclick=()=>closeModal(b.dataset.closeModal));
  $('#taskForm').onsubmit=e=>{e.preventDefault();getTasks().push({id:uid(),title:$('#taskTitle').value.trim(),subject:$('#taskSubject').value,duration:Number($('#taskDuration').value),period:$('#taskPeriod').value,priority:$('#taskPriority').value,done:false});save();e.target.reset();closeModal('taskModal');renderTasks();updateDashboard();toast('新任务已添加');};
  let memoTimer;$('#quickMemo').oninput=e=>{state.quickMemos[selectedDate]=e.target.value;$('#memoSaveHint').textContent='正在保存…';clearTimeout(memoTimer);memoTimer=setTimeout(()=>{save();$('#memoSaveHint').textContent='已自动保存';},400);};
  $('#editExamDate').onclick=()=>{const d=prompt('请输入考试日期（YYYY-MM-DD）',state.examDate);if(d&&/^\d{4}-\d{2}-\d{2}$/.test(d)){state.examDate=d;save();updateCountdown();toast('考试日期已更新');}};
  $('#themeToggle').onclick=()=>{state.dark=!state.dark;document.body.classList.toggle('dark',state.dark);$('#themeToggle').textContent=state.dark?'☀':'☾';save();};
  $('#resetData').onclick=()=>{if(confirm('确定重置工作台全部数据吗？此操作无法撤销。')){localStorage.removeItem(STORAGE_KEY);location.reload();}};
  $$('#moodRow button').forEach(b=>b.onclick=()=>{state.reviews[selectedDate].mood=b.dataset.mood;save();renderReview();});
  $$('.review-field').forEach(f=>f.oninput=()=>{state.reviews[selectedDate][f.dataset.field]=f.value;save();$('#reviewSaveStatus').textContent='已自动保存';});
  $('#scoreSlider').oninput=e=>{state.reviews[selectedDate].score=Number(e.target.value);$('#scoreValue').textContent=e.target.value;save();};
  $('#saveReview').onclick=()=>{save();$('#reviewSaveStatus').textContent='保存于 '+new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'});toast('今日复盘已保存');};
  $('#copyReview').onclick=async()=>{const r=state.reviews[selectedDate];const text=`【${selectedDate} 学习复盘】\n状态：${r.mood||'未选择'}｜评分：${r.score}/10\n做得最好：${r.win||'—'}\n遇到问题：${r.block||'—'}\n明日重点：${r.tomorrow||'—'}`;try{await navigator.clipboard.writeText(text);toast('复盘内容已复制');}catch{toast('当前浏览器不允许复制');}};
  $('#addMemo').onclick=()=>openModal('memoModal');$('#memoForm').onsubmit=e=>{e.preventDefault();state.memos.push({id:uid(),content:$('#memoContent').value.trim(),category:$('#memoCategory').value,created:Date.now()});save();e.target.reset();closeModal('memoModal');renderMemos();toast('便签已保存');};
  $('#memoSearch').oninput=renderMemos;$$('[data-memo-filter]').forEach(b=>b.onclick=()=>{memoFilter=b.dataset.memoFilter;$$('[data-memo-filter]').forEach(x=>x.classList.toggle('active',x===b));renderMemos();});
  $('#timerToggle').onclick=toggleTimer;$('#timerReset').onclick=()=>{clearInterval(timer.id);timer.running=false;timer.remaining=timer.total;updateTimer();$('#timerToggle').innerHTML='<span>▶</span> 开始专注';};$$('.timer-presets button').forEach(b=>b.onclick=()=>{clearInterval(timer.id);timer.running=false;timer.total=timer.remaining=Number(b.dataset.minutes)*60;$$('.timer-presets button').forEach(x=>x.classList.toggle('active',x===b));updateTimer();$('#timerToggle').innerHTML='<span>▶</span> 开始专注';});
  $('#addWords').onclick=()=>{const e=englishForDate();e.wordsLearned=Math.min(999,(e.wordsLearned||0)+10);save();renderEnglish();};$$('[data-english-check]').forEach(c=>c.onchange=()=>{englishForDate().checks[c.dataset.englishCheck]=c.checked;save();renderEnglish();});
  $('#wordForm').onsubmit=e=>{e.preventDefault();if(!state.words[selectedDate])state.words[selectedDate]=[];state.words[selectedDate].push({id:uid(),word:$('#wordInput').value.trim(),meaning:$('#meaningInput').value.trim()});save();e.target.reset();renderEnglish();toast('生词已加入');};
  document.addEventListener('keydown',e=>{if(e.key==='Escape')$$('.modal.open').forEach(m=>closeModal(m.id));});
}

function init(){document.body.classList.toggle('dark',state.dark);$('#themeToggle').textContent=state.dark?'☀':'☾';initDate();bindEvents();renderAllForDate();renderMemos();updateTimer();}
init();
