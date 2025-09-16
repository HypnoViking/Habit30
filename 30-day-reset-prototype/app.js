// Simple Rise-like habit tracker (30 days) with flexible tasks.
// Data model is stored in localStorage. No backend needed for prototype.
// Author: ChatGPT

const DAY_MS = 24*60*60*1000;

const DEFAULT_HABITS = [
  { key:'sleep',   name:'Sleep',     type:'number', unit:'hours', dailyTarget:7, category:'health' },
  { key:'water',   name:'Water',     type:'number', unit:'cups',  dailyTarget:8, category:'health' },
  { key:'exercise',name:'Exercise',  type:'number', unit:'mins',  dailyTarget:30,category:'fitness' },
  { key:'mind',    name:'Mind',      type:'checkbox', note:'Meditation / journaling', dailyTarget:1, category:'mind' },
  { key:'screen',  name:'Screen Time',type:'number', unit:'mins', dailyTarget:120, invert:true, category:'digital' },
  { key:'study',   name:'Study',     type:'number', unit:'mins',  dailyTarget:45, category:'learning' },
];

const DB = {
  load(){
    const raw = localStorage.getItem('habitDB_v1');
    if(!raw){
      // initialize fresh 30-day program starting today
      const start = new Date(); start.setHours(0,0,0,0);
      const end = new Date(start.getTime()+29*DAY_MS);
      const data = { start:start.toISOString(), end:end.toISOString(), habits: DEFAULT_HABITS, days:{} };
      localStorage.setItem('habitDB_v1', JSON.stringify(data));
      return data;
    }
    try { return JSON.parse(raw); } catch(e){ console.warn(e); localStorage.removeItem('habitDB_v1'); return DB.load(); }
  },
  save(db){ localStorage.setItem('habitDB_v1', JSON.stringify(db)); }
};

let db = DB.load();

function fmtDate(d){ return d.toISOString().slice(0,10); }

function todayKey(){
  const d = new Date(); d.setHours(0,0,0,0);
  return fmtDate(d);
}

function getDay(key){
  if(!db.days[key]){
    db.days[key] = { entries:{} , note:'' };
  }
  return db.days[key];
}

function percentFor(habit, value){
  if(habit.type==='checkbox'){
    return value ? 100 : 0;
  }
  const target = Number(habit.dailyTarget||0);
  if(target<=0) return 0;
  if(habit.invert){
    // lower is better — 100% when value <= target, linearly decrease afterward until 0 at 2x target
    const v = Number(value||0);
    if(v<=target) return 100;
    const max = target*2;
    const p = 100 * (1 - (Math.min(v,max)-target)/(max-target));
    return Math.max(0, Math.min(100, Math.round(p)));
  }
  const v = Number(value||0);
  return Math.max(0, Math.min(100, Math.round(100*v/target)));
}

function overallPercent(day){
  const values = db.habits.map(h=>percentFor(h, day.entries[h.key]));
  if(values.length===0) return 0;
  return Math.round(values.reduce((a,b)=>a+b,0)/values.length);
}

function navTo(hash){
  document.querySelectorAll('header nav a').forEach(a=>a.classList.remove('active'));
  document.querySelectorAll('.view').forEach(v=>v.style.display='none');
  const id = (hash||'#today').replace('#','');
  document.getElementById('link-'+id)?.classList.add('active');
  document.getElementById(id).style.display='block';
  if(id==='today') renderToday();
  if(id==='progress') renderProgress();
  if(id==='settings') renderSettings();
}

window.addEventListener('hashchange', ()=>navTo(location.hash));
document.addEventListener('DOMContentLoaded', ()=>{
  navTo(location.hash||'#today');
  document.getElementById('donateBtn').addEventListener('click', ()=>{
    // Replace with your Stripe/PayPal link later
    window.open('https://example.com/donate', '_blank');
  });
});

function renderToday(){
  const el = document.getElementById('today');
  const dkey = todayKey();
  const day = getDay(dkey);
  const start = new Date(db.start), end = new Date(db.end);
  const now = new Date(); now.setHours(0,0,0,0);
  const dayIndex = Math.floor((now - start)/DAY_MS)+1;
  const totalDays = Math.floor((end - start)/DAY_MS)+1;

  el.innerHTML = `
    <div class="card">
      <div class="row" style="align-items:baseline">
        <div><div class="pill">Day ${Math.min(Math.max(dayIndex,1), totalDays)} / ${totalDays}</div></div>
        <div style="flex:2;text-align:right"><small>${dkey}</small></div>
      </div>
      <div class="progress" style="margin-top:8px"><span style="width:${overallPercent(day)}%"></span></div>
      <small class="muted">Overall completion</small>
    </div>

    <div id="habitList"></div>

    <div class="card">
      <label for="note">Daily note / reflection</label>
      <textarea id="note" rows="3" placeholder="How did today go? Any blockers or wins?">${day.note||''}</textarea>
      <div style="margin-top:8px;display:flex;gap:8px">
        <button id="saveNote">Save</button>
        <button class="ghost" id="yesterdayBtn">⬅ Yesterday</button>
        <button class="ghost" id="tomorrowBtn">Tomorrow ➡</button>
      </div>
    </div>
  `;

  const list = document.getElementById('habitList');
  list.innerHTML = '';
  db.habits.forEach(habit=>{
    const card = document.createElement('div');
    card.className = 'card';
    const val = day.entries[habit.key] ?? (habit.type==='checkbox'?false:'');
    card.innerHTML = `
      <div class="row" style="align-items:center">
        <strong style="flex:2">${habit.name}</strong>
        <span class="pill">${percentFor(habit,val)}%</span>
      </div>
      <div style="height:8px" class="progress"><span style="width:${percentFor(habit,val)}%"></span></div>
      <div class="row" style="margin-top:8px">
        ${habit.type==='checkbox'
          ? `<label style="flex:none"><input type="checkbox" id="h_${habit.key}" ${val?'checked':''}/> Mark done</label>`
          : `<input type="number" id="h_${habit.key}" inputmode="decimal" placeholder="${habit.dailyTarget} ${habit.unit||''}" value="${val??''}" />`}
        ${habit.type!=='checkbox' ? `<div style="flex:none"><small class="muted">Target: ${habit.dailyTarget} ${habit.unit||''}${habit.invert?' (lower is better)':''}</small></div>` : ''}
      </div>
    `;
    list.appendChild(card);

    const input = card.querySelector('#h_'+habit.key);
    input?.addEventListener(habit.type==='checkbox'?'change':'input', (e)=>{
      day.entries[habit.key] = habit.type==='checkbox' ? e.target.checked : Number(e.target.value||0);
      DB.save(db);
      renderToday(); // re-render to update progress bars
    });
  });

  document.getElementById('saveNote').onclick = ()=>{
    day.note = document.getElementById('note').value;
    DB.save(db);
    alert('Saved');
  };

  document.getElementById('yesterdayBtn').onclick = ()=>{
    const y = new Date(new Date(dkey).getTime()-DAY_MS);
    location.hash = '#today';
    navigateToDate(y);
  };
  document.getElementById('tomorrowBtn').onclick = ()=>{
    const t = new Date(new Date(dkey).getTime()+DAY_MS);
    location.hash = '#today';
    navigateToDate(t);
  };
}

function navigateToDate(date){
  // not exposing arbitrary navigation UI yet; this lets yesterday/tomorrow buttons work.
  const key = fmtDate(date);
  getDay(key); // ensure it exists
  // hack: temporarily set system 'today' by shifting program start/end so the 'today view' renders for this date
  const currentStart = new Date(db.start);
  const shift = date.setHours(0,0,0,0) - new Date().setHours(0,0,0,0);
  const s = new Date(currentStart.getTime()+shift);
  const e = new Date(new Date(db.end).getTime()+shift);
  db.start = s.toISOString();
  db.end = e.toISOString();
  DB.save(db);
  renderToday();
}

function renderProgress(){
  const el = document.getElementById('progress');
  const start = new Date(db.start), end = new Date(db.end);
  const days = Math.floor((end - start)/DAY_MS)+1;
  const rows = [];
  for(let i=0;i<days;i++){
    const d = new Date(start.getTime()+i*DAY_MS);
    const key = fmtDate(d);
    const day = getDay(key);
    rows.push({ key, score: overallPercent(day) });
  }
  const completed = rows.filter(r=>r.score>=100).length;
  const avg = Math.round(rows.reduce((a,b)=>a+b.score,0)/rows.length || 0);

  const habitSummary = db.habits.map(h=>{
    // streak calculation
    let streak=0, maxStreak=0, cur=0;
    for(let i=0;i<rows.length;i++){
      const d = getDay(rows[i].key);
      const p = percentFor(h, d.entries[h.key]);
      if(p>=100){ cur+=1; maxStreak=Math.max(maxStreak,cur); }
      else cur=0;
    }
    return { name:h.name, maxStreak, target:h.dailyTarget, type:h.type };
  });

  el.innerHTML = `
    <div class="card">
      <div class="row">
        <div><strong>Average completion</strong><div class="progress"><span style="width:${avg}%"></span></div><small class="muted">${avg}%</small></div>
        <div><strong>Perfect days</strong><div style="font-size:28px;font-weight:700">${completed}</div><small class="muted">${rows.length} total</small></div>
      </div>
    </div>
    <div class="grid" id="habitStats"></div>
    <div class="card">
      <div class="row">
        <button id="exportBtn">Export Data</button>
        <input type="file" id="importFile" accept="application/json" />
        <button class="ghost danger" id="resetBtn">Reset Program</button>
      </div>
      <small class="muted">Export lets you back up or move your data. Reset starts a new 30‑day cycle.</small>
    </div>
  `;

  const stats = document.getElementById('habitStats');
  habitSummary.forEach(h=>{
    const div = document.createElement('div');
    div.className = 'card';
    div.innerHTML = `<strong>${h.name}</strong><br><small class="muted">Max streak: ${h.maxStreak} days</small>`;
    stats.appendChild(div);
  });

  document.getElementById('exportBtn').onclick = ()=>{
    const blob = new Blob([JSON.stringify(db,null,2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'habit_data_backup.json'; a.click();
    URL.revokeObjectURL(url);
  };

  document.getElementById('importFile').addEventListener('change', (e)=>{
    const f = e.target.files[0];
    if(!f) return;
    const reader = new FileReader();
    reader.onload = ()=>{
      try{
        const data = JSON.parse(reader.result);
        if(!data.start || !data.habits) throw new Error('Invalid file');
        db = data; DB.save(db);
        alert('Imported!'); navTo('#today');
      }catch(err){ alert('Import failed: '+err.message); }
    };
    reader.readAsText(f);
  });

  document.getElementById('resetBtn').onclick = ()=>{
    if(!confirm('Start a fresh 30‑day program starting today? This keeps your backup if you exported.')) return;
    localStorage.removeItem('habitDB_v1'); db = DB.load(); navTo('#today');
  };
}

function renderSettings(){
  const el = document.getElementById('settings');
  const start = new Date(db.start);
  const end = new Date(db.end);
  el.innerHTML = `
    <div class="card">
      <strong>Program Window</strong>
      <div class="row" style="margin-top:8px">
        <label>Start date <input type="date" id="startDate" value="${db.start.slice(0,10)}"/></label>
        <label>Days <input type="number" id="numDays" min="7" max="120" value="${Math.floor((end - start)/DAY_MS)+1}"/></label>
      </div>
      <button id="saveProgram">Save Program</button>
      <small class="muted">Default is 30 days starting today.</small>
    </div>

    <div class="card">
      <strong>Habits</strong>
      <div id="habitEditor"></div>
      <button id="addHabitBtn" class="ghost">+ Add Habit</button>
    </div>
  `;

  const editor = document.getElementById('habitEditor');
  db.habits.forEach((h,i)=>{
    const row = document.createElement('div');
    row.className = 'card';
    row.innerHTML = `
      <div class="row">
        <input type="text" id="name_${i}" value="${h.name}" placeholder="Name"/>
        <select id="type_${i}">
          <option value="number" ${h.type==='number'?'selected':''}>Number</option>
          <option value="checkbox" ${h.type==='checkbox'?'selected':''}>Checkbox</option>
        </select>
      </div>
      <div class="row" style="margin-top:8px">
        <input type="text" id="unit_${i}" value="${h.unit||''}" placeholder="Unit (mins, cups, hours)"/>
        <input type="number" id="target_${i}" value="${h.dailyTarget||0}" placeholder="Daily target"/>
        <label style="flex:none"><input type="checkbox" id="invert_${i}" ${h.invert?'checked':''}/> Lower is better</label>
      </div>
      <div class="row">
        <button class="ghost danger" id="del_${i}">Delete</button>
      </div>
    `;
    editor.appendChild(row);

    row.querySelector('#del_'+i).onclick = ()=>{
      if(confirm('Delete habit "'+h.name+'"?')){
        db.habits.splice(i,1); DB.save(db); renderSettings();
      }
    };
  });

  document.getElementById('addHabitBtn').onclick = ()=>{
    db.habits.push({ key:'custom_'+Date.now(), name:'New Habit', type:'number', unit:'mins', dailyTarget:10 });
    DB.save(db); renderSettings();
  };

  document.getElementById('saveProgram').onclick = ()=>{
    const sd = document.getElementById('startDate').value;
    const nd = Number(document.getElementById('numDays').value||30);
    if(!sd || nd<1) return alert('Please fill out valid values.');
    const s = new Date(sd+'T00:00:00'); const e = new Date(s.getTime()+(nd-1)*DAY_MS);
    db.start = s.toISOString(); db.end = e.toISOString();

    // persist edited habits
    db.habits = db.habits.map((h,i)=>{
      const name = document.getElementById('name_'+i)?.value || h.name;
      const type = document.getElementById('type_'+i)?.value || h.type;
      const unit = document.getElementById('unit_'+i)?.value || '';
      const target = Number(document.getElementById('target_'+i)?.value || 0);
      const invert = document.getElementById('invert_'+i)?.checked || false;
      return { ...h, name, type, unit, dailyTarget:target, invert, key: (h.key||name.toLowerCase().replace(/\s+/g,'_')) };
    });

    DB.save(db);
    alert('Saved');
    navTo('#today');
  };
}
