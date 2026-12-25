import * as THREE from 'three';
import { createFootballerModel, animateFootballer } from './player-model.js';
import { createFirstPersonArms, animateFirstPersonArms } from './first-person-arms.js';
import { startCityMode } from './city.js';
import { loadMixamoPack, createMixamoActor } from './mixamo-character.js';
import './style.css';

const app = document.querySelector('#app');
const STORE = 'montion-career-beta-v1';
const countries = ['Indonesia','Brasil','Argentina','Prancis','Inggris','Jepang','Jerman','Spanyol','Portugal','Belanda','Nigeria','Korea Selatan'];
const positions = ['ST','LW','RW','CAM','CM','CDM','CB','LB','RB','GK'];
const paths = [
  ['Terus Berjuang','Mulai dari bawah. Buktikan kemampuanmu lewat kerja keras.'],
  ['Penerus Sang Ayah','Nama keluarga membuka pintu, prestasi menentukan masa depan.'],
  ['Wonderkid Jalanan','Bakat besar ditemukan dari lapangan sederhana.'],
  ['Anak Akademi','Dididik akademi elite dengan target debut profesional.'],
  ['Comeback Story','Bangkit dari cedera dan keraguan semua orang.']
];
const defaults = {
  player:null, level:1, xp:0, ovr:62, stamina:92, hunger:84, hydration:88, sleep:90,
  fans:125, money:2500, goals:0, assists:0, matches:0, wins:0, losses:0,
  training:0, gym:0, day:1, trophies:[], matchHistory:[], lastActivity:'Belum ada aktivitas',
  controlMode:'Pro', club:'Montion United', house:'Rumah keluarga', family:'Ibu, Ayah, dan Adik',
  morale:78, reputation:12,
  attributes:{pace:62,shooting:60,passing:62,dribbling:63,defending:57,physical:62}
};
let career = loadCareer();
let currentPage = 'home';
let feedbackTimer = null;
let introPending = true;
let citySession = null;

function loadCareer() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (!saved) return structuredClone(defaults);
    return {...structuredClone(defaults),...saved,attributes:{...defaults.attributes,...(saved.attributes || {})}};
  } catch { return structuredClone(defaults); }
}
function refreshOverall() {
  const a=career.attributes || defaults.attributes;
  const values=['pace','shooting','passing','dribbling','defending','physical'].map(k=>Number(a[k] || 60));
  const levelBonus=Math.floor(Math.max(0,career.level-1)*.35);
  career.ovr=Math.min(99,Math.max(40,Math.round(values.reduce((x,y)=>x+y,0)/values.length)+levelBonus));
}
function save() { localStorage.setItem(STORE, JSON.stringify(career)); }
function safe(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function initials(s) { return (s || 'M').trim().split(/\s+/).map(x=>x[0]).join('').slice(0,2).toUpperCase(); }
function xpNeed() { return 120 + career.level * 45; }
function addXP(n) {
  career.xp += n;
  while (career.xp >= xpNeed()) {
    career.xp -= xpNeed();
    career.level++;
    refreshOverall();
    career.fans += 60;
    toast('LEVEL UP! Overall meningkat menjadi ' + career.ovr);
  }
}
function toast(message) {
  const el = document.querySelector('#toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(()=>el.classList.remove('show'), 2600);
}
function nav(page) {
  currentPage = page;
  if (page === 'stadium') { startMatch(); return; }
  if (page === 'city') { startCity(); return; }
  render();
}
function dismissIntro(){
  const intro=document.querySelector('#montionIntro');
  if(!intro)return;
  introPending=false;intro.classList.add('leaving');
  setTimeout(()=>intro.remove(),850);
  try{if(screen.orientation?.lock)screen.orientation.lock('landscape').catch(()=>{});}catch{}
}
function startCity(){
  if(!career.player){document.querySelector('#creator')?.classList.remove('hidden');return;}
  currentPage='city';
  document.querySelector('.bottom-nav')?.remove();
  document.querySelector('.app-shell')?.style.setProperty('display','none');
  citySession=startCityMode({
    career,
    onExit:()=>{citySession=null;render();},
    onActivity:(activity)=>doActivity(activity),
    onMatch:()=>{citySession=null;render();startMatch();}
  });
}
function render() {
  const p = career.player;
  app.innerHTML = `
    ${introPending?'<div id="montionIntro"><div class="intro-grid"></div><div class="intro-orbit"></div><div class="intro-logo"><div class="intro-emblem">M</div><div class="intro-word">MONTION</div><div class="intro-rule"></div><div class="intro-sub">FOOTBALL CAREER EXPERIENCE</div></div><button class="intro-enter" id="introEnter">TOUCH TO ENTER</button><div class="intro-version">MONTION STUDIOS · BETA 0.3.0</div></div>':''}
    <div class="landscape-warning hidden" id="landscapeWarning"><strong>ROTATE YOUR DEVICE</strong><span>Montion dirancang untuk dimainkan dalam mode landscape.</span></div>
    <div class="app-shell">
      <header class="topbar">
        <div class="brand"><div class="brand-mark">M</div><div>MONTION<small>FOOTBALL CAREER / BETA 0.3</small></div></div>
        <div class="top-right">
          <div class="pill">🪙 <strong id="moneyText">₡ ${career.money.toLocaleString('id-ID')}</strong></div>
          <div class="pill">⭐ LV. <strong>${career.level}</strong></div>
        </div>
      </header>
      <main id="pageContent" class="page"></main>
    </div>
    <nav class="bottom-nav"><div class="nav-inner">
      <button class="nav-btn ${currentPage==='home'?'active':''}" data-nav="home"><span>⌂</span>BERANDA</button>
      <button class="nav-btn ${currentPage==='career'?'active':''}" data-nav="career"><span>♙</span>KARIER</button>
      <button class="nav-btn ${currentPage==='city'?'active':''}" data-nav="city"><span>⌖</span>KOTA</button>
      <button class="nav-btn ${currentPage==='stadium'?'active':''}" data-nav="stadium"><span>⚽</span>STADION</button>
      <button class="nav-btn ${currentPage==='home'?'':' '}" data-nav="house"><span>⌂</span>RUMAH</button>
    </div></nav>
    <div id="toast" class="toast"></div>
    <div id="creator" class="modal ${p?'hidden':''}">
      <form id="createForm" class="modal-card">
        <div class="eyebrow">YOUR STORY STARTS HERE</div>
        <h2>Ciptakan pemainmu</h2>
        <p>Tentukan identitas, posisi, dan jalan hidup. Perjalanan profesionalmu dimulai dari sini.</p>
        <div class="form-grid">
          <div class="field full"><label>Nama pemain</label><input name="name" maxlength="24" placeholder="Nama lengkap" required /></div>
          <div class="field"><label>Negara asal</label><select name="country">${countries.map(c=>'<option>'+c+'</option>').join('')}</select></div>
          <div class="field"><label>Posisi utama</label><select name="position">${positions.map(c=>'<option>'+c+'</option>').join('')}</select></div>
          <div class="field"><label>Usia</label><input name="age" type="number" min="16" max="38" value="18" /></div>
          <div class="field"><label>Nomor punggung</label><input name="number" type="number" min="1" max="99" value="10" /></div>
          <div class="field full"><label>Pilih jalan hidup</label><select name="path">${paths.map((x,i)=>'<option value="'+i+'">'+x[0]+'</option>').join('')}</select></div>
          <div class="field full"><label>Mode kontrol favorit</label><div class="mode-picker"><button type="button" class="selected" data-mode-choice="Pro">PRO</button><button type="button" data-mode-choice="PS">PLAYSTATION</button><button type="button" data-mode-choice="Casual">CASUAL</button></div><input type="hidden" name="mode" value="Pro" /></div>
        </div>
        <div class="form-actions"><button class="btn" type="submit">MULAI KARIER →</button></div>
      </form>
    </div>`;
  document.querySelectorAll('[data-nav]').forEach(b=>b.addEventListener('click',()=>nav(b.dataset.nav)));
  bindCreator();
  renderPage();
  if(introPending){
    const enter=document.querySelector('#introEnter');
    document.querySelector('#montionIntro')?.addEventListener('click',dismissIntro,{once:true});
    enter?.addEventListener('click',e=>{e.stopPropagation();dismissIntro();});
    setTimeout(()=>{if(introPending)dismissIntro();},5200);
  }
}
function bindCreator() {
  document.querySelectorAll('[data-mode-choice]').forEach(b=>b.addEventListener('click',()=>{
    document.querySelectorAll('[data-mode-choice]').forEach(x=>x.classList.remove('selected'));
    b.classList.add('selected');
    document.querySelector('[name=mode]').value=b.dataset.modeChoice;
  }));
  const form = document.querySelector('#createForm');
  if (!form) return;
  form.addEventListener('submit',e=>{
    e.preventDefault();
    const d = new FormData(form);
    career.player = {
      name:String(d.get('name')).trim(), country:d.get('country'), position:d.get('position'),
      age:Number(d.get('age')), number:Number(d.get('number')), path:paths[Number(d.get('path'))][0]
    };
    career.attributes={...defaults.attributes};
    const pos=career.player.position;
    if(pos==='ST'){career.attributes.shooting+=8;career.attributes.physical+=4;}
    if(pos==='LW'||pos==='RW'){career.attributes.pace+=8;career.attributes.dribbling+=7;}
    if(pos==='CAM'||pos==='CM'){career.attributes.passing+=8;career.attributes.dribbling+=4;}
    if(pos==='CDM'||pos==='CB'){career.attributes.defending+=9;career.attributes.physical+=6;}
    if(pos==='LB'||pos==='RB'){career.attributes.pace+=5;career.attributes.defending+=5;}
    if(pos==='GK'){career.attributes.defending+=8;career.attributes.physical+=7;}
    refreshOverall();
    career.controlMode = d.get('mode');
    save();
    render();
    toast('Karier profesional dimulai. Semangat, ' + career.player.name + '!');
  });
}
function renderPage() {
  const el = document.querySelector('#pageContent');
  if (!el) return;
  if (currentPage === 'career') el.innerHTML = careerPage();
  else if (currentPage === 'house') el.innerHTML = housePage();
  else el.innerHTML = homePage();
  bindPage();
}
function homePage() {
  const p=career.player;
  if (!p) return '<div class="notice">Buat pemain untuk memulai karier.</div>';
  const path=paths.find(x=>x[0]===p.path);
  return `
    <section class="hero">
      <div class="eyebrow">SEASON 01 · DAY ${career.day}</div>
      <h1>JADIKAN MIMPI<br>SEBUAH LEGASI.</h1>
      <p>Setiap sentuhan berarti. Setiap latihan punya harga. Jalani hidup pesepak bola profesional dari sudut pandang pemain.</p>
      <button class="btn" data-action="play">⚽  MASUK KE LAPANGAN</button>
    </section>
    <div class="section-head"><h2>PLAYER HUB</h2><span>PERJALANANMU</span></div>
    <div class="dashboard-grid">
      <section class="card">
        <div class="card-head"><h3>PROFIL PEMAIN</h3><span>SEASON 01</span></div>
        <div class="player-summary">
          <div class="avatar">${initials(p.name)}</div>
          <div><div class="player-name">${safe(p.name)}</div><div class="player-meta">${p.country} · ${p.position} · #${p.number}</div><div class="player-meta">LV ${career.level} · ${career.club}</div></div>
          <div class="ovr"><strong>${career.ovr}</strong><span>OVERALL</span></div>
        </div>
        <div class="statline"><span>PROGRESS LEVEL</span><span>${career.xp} / ${xpNeed()} XP</span></div>
        <div class="bar"><i style="width:${career.xp/xpNeed()*100}%"></i></div>
        <div class="mini-stats">
          <div class="mini-stat"><strong>${career.goals}</strong><span>GOL</span></div>
          <div class="mini-stat"><strong>${career.assists}</strong><span>ASSIST</span></div>
          <div class="mini-stat"><strong>${career.fans.toLocaleString('id-ID')}</strong><span>FANS</span></div>
        </div>
      </section>
      <section class="card">
        <div class="card-head"><h3>KONDISI HARI INI</h3><span>DAY ${career.day}</span></div>
        ${meter('Energi',career.stamina,'⚡')}${meter('Nutrisi',career.hunger,'🍽️')}${meter('Hidrasi',career.hydration,'💧')}${meter('Istirahat',career.sleep,'🌙')}
        <div class="notice" style="margin-top:14px">Aktivitas terakhir: ${safe(career.lastActivity)}</div>
      </section>
    </div>
    <div class="section-head"><h2>DAILY ROUTINE</h2><span>LAKUKAN SECARA MANUAL</span></div>
    <section class="card">
      <div class="activity-grid">
        <button class="activity" data-activity="gym"><span class="emoji">🏋️</span><strong>GYM</strong><span>Strength +3 · Energi -18</span></button>
        <button class="activity" data-activity="meal"><span class="emoji">🍱</span><strong>MAKAN</strong><span>Nutrisi +32</span></button>
        <button class="activity" data-activity="drink"><span class="emoji">🥤</span><strong>MINUM</strong><span>Hidrasi +38</span></button>
        <button class="activity" data-activity="sleep"><span class="emoji">🛌</span><strong>TIDUR</strong><span>Pulihkan energi</span></button>
        <button class="activity" data-activity="train"><span class="emoji">🎯</span><strong>LATIHAN</strong><span>Skill +2 · XP +30</span></button>
        <button class="activity" data-activity="rest"><span class="emoji">🧘</span><strong>RECOVERY</strong><span>Morale +8</span></button>
      </div>
    </section>
    <div class="section-head"><h2>STORYLINE</h2><span>NASIB PILIHANMU</span></div>
    <section class="card">
      <div class="path-row"><div class="path-icon">📖</div><div><strong>${p.path}</strong><span>${path?path[1]:''}</span></div><b>01</b></div>
      <div class="path-row"><div class="path-icon">👨‍👩‍👧</div><div><strong>Keluarga di rumah</strong><span>${career.family}</span></div><b>♥</b></div>
      <div class="path-row"><div class="path-icon">🏟️</div><div><strong>${career.club}</strong><span>Home ground · Montion Arena</span></div><b>★</b></div>
    </section>`;
}
function meter(label,value,icon) {
  const color=value<25?'#ff8b63':'#c8fa63';
  return '<div class="statline"><span>'+icon+' '+label+'</span><span>'+Math.round(value)+'%</span></div><div class="bar"><i style="width:'+value+'%;background:'+color+'"></i></div>';
}
function careerPage() {
  const p=career.player;
  return `
    <div class="subpage-head"><div class="eyebrow">THE ROAD TO GREATNESS</div><h1>MY CAREER</h1><p>Bangun reputasi, kumpulkan statistik, dan ukir sejarah sepanjang musim.</p></div>
    <div class="stat-cards">
      <section class="card big-stat"><strong>${career.matches}</strong><span>PERTANDINGAN</span></section>
      <section class="card big-stat"><strong>${career.wins}</strong><span>KEMENANGAN</span></section>
      <section class="card big-stat"><strong>${career.reputation}</strong><span>REPUTASI</span></section>
    </div>
    <div class="section-head"><h2>PLAYER RECORD</h2><span>SEPANJANG KARIER</span></div>
    <div class="dashboard-grid">
      <section class="card"><div class="card-head"><h3>IDENTITAS</h3><span>PLAYER CARD</span></div>
        <div class="player-summary"><div class="avatar">${initials(p.name)}</div><div><div class="player-name">${safe(p.name)}</div><div class="player-meta">${p.country} · ${p.position} · #${p.number}</div><div class="player-meta">Usia ${p.age} · ${career.club}</div></div><div class="ovr"><strong>${career.ovr}</strong><span>OVR</span></div></div>
        <div class="statline"><span>LEVEL ${career.level}</span><span>${career.xp}/${xpNeed()} XP</span></div><div class="bar"><i style="width:${career.xp/xpNeed()*100}%"></i></div>
      </section>
      <section class="card"><div class="card-head"><h3>PERFORMA</h3><span>CAREER TOTAL</span></div>
        ${meter('Stamina',career.stamina,'⚡')}${meter('Moral',career.morale,'🔥')}
        <div class="mini-stats"><div class="mini-stat"><strong>${career.goals}</strong><span>GOL</span></div><div class="mini-stat"><strong>${career.assists}</strong><span>ASSIST</span></div><div class="mini-stat"><strong>${career.fans}</strong><span>FANS</span></div></div>
      </section>
    </div>
    <div class="section-head"><h2>PLAYER ATTRIBUTES</h2><span>LATIH DAN TINGKATKAN</span></div>
    <section class="card">
      ${[['Pace','pace'],['Shooting','shooting'],['Passing','passing'],['Dribbling','dribbling'],['Defending','defending'],['Physical','physical']].map(([label,key])=>meter(label,career.attributes[key],'◆')).join('')}
    </section>
    <div class="section-head"><h2>HONOURS CABINET</h2><span>${career.trophies.length} TROFI</span></div>
    <section class="card">
      ${['Debut Profesional','Man of the Match','Top Scorer','League Champion','Golden Boot','World Player Award'].map((t,i)=>'<div class="trophy '+(career.trophies.includes(t)?'':'locked')+'"><div class="cup">'+['🏅','⭐','🥇','🏆','👟','👑'][i]+'</div><div><strong>'+t+'</strong><span>'+(career.trophies.includes(t)?'Berhasil diraih':'Belum terbuka · Terus berjuang')+'</span></div></div>').join('')}
    </section>
    <div class="section-head"><h2>RIWAYAT MATCH</h2><span>RECENT FIXTURES</span></div>
    <section class="card">${career.matchHistory.length?career.matchHistory.slice().reverse().slice(0,8).map(m=>'<div class="path-row"><div class="path-icon">⚽</div><div><strong>'+m.result+' vs '+m.opponent+'</strong><span>'+m.score+' · '+m.rating+' rating</span></div><b>'+m.date+'</b></div>').join(''):'<div class="notice">Belum ada pertandingan. Masuk ke stadion untuk menjalani debutmu.</div>'}</section>`;
}
function housePage() {
  return `
    <div class="subpage-head"><div class="eyebrow">LIFE OUTSIDE THE PITCH</div><h1>MY HOME</h1><p>Karier hebat juga membutuhkan rumah yang nyaman, keluarga yang mendukung, dan rutinitas yang seimbang.</p></div>
    <div class="home-grid">
      <section class="card home-tile"><div class="tile-icon">🏡</div><h3>RUMAH KELUARGA</h3><p>${career.house}<br>Tempat pulang setelah latihan dan pertandingan.</p></section>
      <section class="card home-tile"><div class="tile-icon">👨‍👩‍👧</div><h3>KELUARGA</h3><p>${career.family}<br>Mereka selalu mendukung perjalananmu.</p></section>
      <section class="card home-tile"><div class="tile-icon">🚗</div><h3>TRANSPORTASI</h3><p>Bus klub dan kendaraan pribadi sederhana.</p></section>
      <section class="card home-tile"><div class="tile-icon">📱</div><h3>MEDIA SOSIAL</h3><p>${career.fans.toLocaleString('id-ID')} fans mengikuti perjalananmu.</p></section>
    </div>
    <div class="section-head"><h2>PERSONAL ROUTINE</h2><span>MANUAL INTERACTION</span></div>
    <section class="card"><div class="card-head"><h3>JALANI AKTIVITAS</h3><span>SETIAP HARI</span></div><div class="activity-grid">
      <button class="activity" data-activity="gym"><span class="emoji">🏋️</span><strong>GYM</strong><span>Latihan fisik</span></button>
      <button class="activity" data-activity="meal"><span class="emoji">🍲</span><strong>MAKAN</strong><span>Atur nutrisi</span></button>
      <button class="activity" data-activity="drink"><span class="emoji">💧</span><strong>MINUM</strong><span>Jaga hidrasi</span></button>
      <button class="activity" data-activity="sleep"><span class="emoji">🌙</span><strong>TIDUR</strong><span>Istirahat</span></button>
      <button class="activity" data-activity="train"><span class="emoji">⚽</span><strong>LATIHAN</strong><span>Asah skill</span></button>
      <button class="activity" data-activity="rest"><span class="emoji">🧘</span><strong>RECOVERY</strong><span>Pulihkan tubuh</span></button>
    </div></section>`;
}
function bindPage() {
  document.querySelectorAll('[data-action="play"]').forEach(b=>b.addEventListener('click',startMatch));
  document.querySelectorAll('[data-activity]').forEach(b=>b.addEventListener('click',()=>doActivity(b.dataset.activity)));
}
function doActivity(type) {
  const names={gym:'Gym session',meal:'Makan bergizi',drink:'Minum air',sleep:'Tidur malam',train:'Latihan sepak bola',rest:'Recovery'};
  if(type==='gym') {
    career.stamina-=18; career.gym++;
    career.attributes.physical=clamp(career.attributes.physical+1,40,99);
    if(career.gym%3===0)career.attributes.defending=clamp(career.attributes.defending+1,40,99);
    refreshOverall(); addXP(18);
  }
  if(type==='meal') { career.hunger+=32; career.stamina+=7; career.money-=35; career.attributes.physical=clamp(career.attributes.physical+.25,40,99); }
  if(type==='drink') { career.hydration+=38; career.stamina+=5; career.money-=10; }
  if(type==='sleep') { career.stamina=100; career.sleep=100; career.hunger-=9; career.hydration-=7; career.day++; career.morale=clamp(career.morale+6,0,100); }
  if(type==='train') {
    career.stamina-=22; career.training++;
    const pos=career.player?.position || 'CM';
    if(pos==='ST'){career.attributes.shooting=clamp(career.attributes.shooting+1,40,99);career.attributes.dribbling=clamp(career.attributes.dribbling+.35,40,99);}
    else if(pos==='LW'||pos==='RW'){career.attributes.dribbling=clamp(career.attributes.dribbling+1,40,99);career.attributes.pace=clamp(career.attributes.pace+.5,40,99);}
    else if(pos==='CAM'||pos==='CM'){career.attributes.passing=clamp(career.attributes.passing+1,40,99);career.attributes.dribbling=clamp(career.attributes.dribbling+.35,40,99);}
    else if(pos==='CDM'||pos==='CB'||pos==='LB'||pos==='RB'){career.attributes.defending=clamp(career.attributes.defending+1,40,99);career.attributes.physical=clamp(career.attributes.physical+.4,40,99);}
    else {career.attributes.defending=clamp(career.attributes.defending+.5,40,99);career.attributes.physical=clamp(career.attributes.physical+.5,40,99);}
    refreshOverall(); addXP(30);
  }
  if(type==='rest') { career.stamina+=16; career.morale+=8; career.sleep+=10; }
  career.stamina=clamp(career.stamina,0,100);
  career.hunger=clamp(career.hunger,0,100);
  career.hydration=clamp(career.hydration,0,100);
  career.sleep=clamp(career.sleep,0,100);
  career.morale=clamp(career.morale,0,100);
  career.money=Math.max(0,career.money);
  refreshOverall();
  career.lastActivity=names[type];
  save(); renderPage(); toast(names[type]+' selesai. Kondisi pemain diperbarui.');
}
function clamp(v,a,b) { return Math.max(a,Math.min(b,v)); }

/* -------------------- THREE.JS MATCH ENGINE -------------------- */
let engine=null;
async function startMatch() {
  if(!career.player) { document.querySelector('#creator')?.classList.remove('hidden'); return; }
  currentPage='stadium';
  const glyphs=career.controlMode==='PS'?{shoot:'○',pass:'✕',through:'△',tackle:'□'}:career.controlMode==='Casual'?{shoot:'GO',pass:'PASS',through:'THRU',tackle:'DEF'}:{shoot:'B',pass:'A',through:'Y',tackle:'X'};
  document.querySelector('.bottom-nav')?.remove();
  document.querySelector('.app-shell')?.classList.add('match-hidden');
  document.querySelector('#stadiumScreen')?.remove();
  const stadium=document.createElement('div');
  stadium.id='stadiumScreen'; stadium.className='active';
  stadium.innerHTML=`
    <div id="scene"></div>
    <div class="match-top"><div class="team-score"><i class="team-dot"></i><span id="homeScore">0</span></div><div class="match-clock" id="matchClock">00:00</div><div class="team-score"><span id="awayScore">0</span><i class="team-dot away"></i></div></div>
    <div class="match-hud"><strong>${safe(career.player.name)}</strong> · ${career.player.position}<br><span id="possessionText">POSSESSION 50%</span></div>
    <div class="match-message" id="matchMessage">KICK OFF!</div>
    <button class="match-exit" id="exitMatch">Ⅱ  MENU</button>
    <div class="control-layer">
      <div class="joystick" id="joystick"><div class="stick-knob" id="stickKnob"></div></div>
      <div class="action-cluster">
        <button class="action-btn sprint" data-game-action="sprint"><em>»</em>SPRINT</button>
        <button class="action-btn shoot" data-game-action="shoot"><em id="shootSymbol">${glyphs.shoot}</em><span id="shootLabel">SHOOT</span></button>
        <button class="action-btn pass" data-game-action="pass"><em id="passSymbol">${glyphs.pass}</em><span id="passLabel">PASS</span></button>
        <button class="action-btn through" data-game-action="through"><em id="throughSymbol">${glyphs.through}</em>THRU</button>
        <button class="action-btn tackle" data-game-action="tackle"><em id="tackleSymbol">${glyphs.tackle}</em>STEAL</button>
      </div>
      <div class="control-mode">DRAG RIGHT SIDE TO LOOK · ${career.controlMode.toUpperCase()} CONTROLS</div>
    </div>
    <div class="match-end" id="matchEnd"><div class="end-card"><div class="eyebrow">FULL TIME</div><h2 id="endTitle">MATCH COMPLETE</h2><div class="end-score" id="endScore">0 - 0</div><p id="endSummary" style="color:#a9bbae;font-size:11px;line-height:1.6"></p><button class="btn" id="finishMatch">KEMBALI KE KARIER</button></div></div>
  `;
  document.body.appendChild(stadium);
  initEngine();
  document.querySelector('#exitMatch').addEventListener('click',()=>endMatch(true));
  document.querySelector('#finishMatch').addEventListener('click',()=>{stadium.remove();engine?.dispose();engine=null;render();});
  document.querySelectorAll('[data-game-action]').forEach(b=>{
    const act=b.dataset.gameAction;
    const down=e=>{e.preventDefault();if(!engine)return;engine.actions[act]=true;if(act!=='sprint')engine.actionPressed(act);};
    const up=e=>{e.preventDefault();if(engine)engine.actions[act]=false;};
    b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up);
  });
  setupJoystick();
}
function setupJoystick() {
  const joy=document.querySelector('#joystick'),knob=document.querySelector('#stickKnob');
  if(!joy||!engine)return;
  let pointer=null;
  const move=e=>{
    if(pointer!==e.pointerId)return;
    const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
    let dx=e.clientX-cx,dy=e.clientY-cy,dist=Math.hypot(dx,dy),max=r.width*.34;
    if(dist>max){dx=dx/dist*max;dy=dy/dist*max;}
    knob.style.transform='translate('+dx+'px,'+dy+'px)';
    engine.input.x=dx/max;engine.input.y=-dy/max;
  };
  joy.addEventListener('pointerdown',e=>{pointer=e.pointerId;joy.setPointerCapture(pointer);move(e);});
  joy.addEventListener('pointermove',move);
  const end=e=>{if(pointer!==e.pointerId)return;pointer=null;knob.style.transform='';engine.input.x=0;engine.input.y=0;};
  joy.addEventListener('pointerup',end);joy.addEventListener('pointercancel',end);
}
function initEngine() {
  const mount=document.querySelector('#scene');
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0x87b9c1);
  scene.fog=new THREE.Fog(0x87b9c1,85,190);
  const camera=new THREE.PerspectiveCamera(76,innerWidth/innerHeight,.1,260);
  const renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.55));
  renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled=false;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  mount.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xe9f7ff,0x355b32,2.05));
  const sun=new THREE.DirectionalLight(0xffedcf,2.5);sun.position.set(-35,75,35);scene.add(sun);

  const fieldMat=new THREE.MeshStandardMaterial({color:0x3e944b,roughness:1});
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(116,78),fieldMat);ground.rotation.x=-Math.PI/2;ground.position.y=-.08;scene.add(ground);
  const stripeMat=new THREE.MeshStandardMaterial({color:0x4b9d51,roughness:1});
  for(let i=0;i<14;i++){
    const strip=new THREE.Mesh(new THREE.PlaneGeometry(8,72),stripeMat);
    strip.rotation.x=-Math.PI/2;strip.position.set(-52+i*8,0,0);scene.add(strip);
  }
  const white=new THREE.LineBasicMaterial({color:0xf2f5df});
  function line(points,close=false) {
    const geo=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(p[0],.035,p[1])));
    const l=close?new THREE.LineLoop(geo,white):new THREE.Line(geo,white);scene.add(l);return l;
  }
  line([[-55,-35],[55,-35],[55,35],[-55,35]],true);line([[0,-35],[0,35]]);
  const circle=[];for(let i=0;i<64;i++){const a=i/64*Math.PI*2;circle.push([Math.cos(a)*9.15,Math.sin(a)*9.15]);}line(circle,true);
  for(const side of [-1,1]){
    const x=side*55;
    line([[x,-20],[x+side*-16,-20],[x+side*-16,20],[x,20]]);
    line([[x,-9.16],[x+side*-5.5,-9.16],[x+side*-5.5,9.16],[x,9.16]]);
    const spot=new THREE.Mesh(new THREE.CircleGeometry(.18,12),white);spot.rotation.x=-Math.PI/2;spot.position.set(side*44, .04,0);scene.add(spot);
  }
  function addGoal(x,dir) {
    const mat=new THREE.MeshStandardMaterial({color:0xf6f5e7,roughness:.6});
    const postGeo=new THREE.CylinderGeometry(.11,.11,2.45,7);
    for(const z of [-3.66,3.66]){
      const post=new THREE.Mesh(postGeo,mat);post.position.set(x,1.2,z);scene.add(post);
    }
    const cross=new THREE.Mesh(new THREE.CylinderGeometry(.11,.11,7.32,7),mat);cross.rotation.x=Math.PI/2;cross.position.set(x,2.43,0);scene.add(cross);
    const net=new THREE.Mesh(new THREE.BoxGeometry(.15,2.4,7.3),new THREE.MeshBasicMaterial({color:0xffffff,wireframe:true,transparent:true,opacity:.16}));net.position.set(x+dir*1.7,1.2,0);scene.add(net);
  }
  addGoal(55,1);addGoal(-55,-1);
  // Match-day crowd: instanced human silhouettes with separate heads and varied kit colors.
  // The crowd is generated procedurally, so the APK contains no filler images or oversized crowd packs.
  const crowdBodyGeo=new THREE.CapsuleGeometry(.14,.28,3,7);
  const crowdHeadGeo=new THREE.SphereGeometry(.092,8,6);
  const crowdBodyMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1});
  const crowdHeadMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.96});
  const crowdColors=[0xe9e5ce,0xd95b46,0x3c75ad,0xd9bd50,0x334b42,0x6f4b9a,0x6da68a];
  const skinColors=[0xb87b58,0x8d573d,0xd29a72,0x70452f,0xc58d6a];
  const rng=seeded(4481);
  for(const side of [-1,1]){
    for(let band=0;band<4;band++){
      const bodies=new THREE.InstancedMesh(crowdBodyGeo,crowdBodyMat,170);
      const heads=new THREE.InstancedMesh(crowdHeadGeo,crowdHeadMat,170);
      const dummy=new THREE.Object3D(),headDummy=new THREE.Object3D();
      for(let i=0;i<170;i++){
        const x=(rng()-.5)*110,z=side*(40+band*1.45)+(rng()-.5)*1.6;
        const y=3.48+band*1.05;
        const sx=.78+rng()*.34,sy=.82+rng()*.38;
        dummy.position.set(x,y,z);dummy.rotation.y=(rng()-.5)*.55;dummy.scale.set(sx,sy,.8);dummy.updateMatrix();
        bodies.setMatrixAt(i,dummy.matrix);
        bodies.setColorAt(i,new THREE.Color(crowdColors[Math.floor(rng()*crowdColors.length)]));
        headDummy.position.set(x,y+.34*sy,z);headDummy.rotation.y=dummy.rotation.y;
        headDummy.scale.set(sx*.82,sy*.82,.82);headDummy.updateMatrix();
        heads.setMatrixAt(i,headDummy.matrix);
        heads.setColorAt(i,new THREE.Color(skinColors[Math.floor(rng()*skinColors.length)]));
      }
      bodies.instanceMatrix.needsUpdate=true;heads.instanceMatrix.needsUpdate=true;
      scene.add(bodies,heads);
    }
  }
  const standMat=new THREE.MeshStandardMaterial({color:0x344c42});
  for(const side of [-1,1]){
    for(let row=0;row<4;row++){
      const stand=new THREE.Mesh(new THREE.BoxGeometry(112,1.1,1.8),standMat);
      stand.position.set(0,2.8+row*1.05,side*(39+row*1.5));scene.add(stand);
    }
  }
  function makePlayer(color,accent=0xffffff,number=10,goalkeeper=false) {
    return createFootballerModel(color,accent,{number,seed:Number(number),goalkeeper});
  }
  let player=makePlayer(0x245be2,0x15223c,career.player?.number || 10);scene.add(player);
  const povArms=createFirstPersonArms(0x245be2);camera.add(povArms);
  player.visible=false; // The POV camera sits inside the head; first-person arms remain visible.
  function createMatchBallTexture(){
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#f5f2e8';ctx.fillRect(0,0,512,256);
    const radius=25,stepX=radius*1.72,stepY=radius*1.5;
    for(let row=-1;row<9;row++){
      for(let col=-1;col<13;col++){
        const cx=col*stepX+(row%2)*stepX*.5,cy=row*stepY;
        const dark=((row*7+col*5)%5===0)||((row+col*3)%11===0);
        ctx.beginPath();
        for(let p=0;p<6;p++){
          const angle=Math.PI/3*p+Math.PI/6;
          const x=cx+Math.cos(angle)*radius,y=cy+Math.sin(angle)*radius;
          if(p===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
        }
        ctx.closePath();ctx.fillStyle=dark?'#202a29':'#f2efe5';ctx.fill();
        ctx.strokeStyle='#8b938c';ctx.lineWidth=2.2;ctx.stroke();
      }
    }
    const texture=new THREE.CanvasTexture(canvas);
    texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=THREE.RepeatWrapping;
    return texture;
  }
  const ball=new THREE.Mesh(new THREE.SphereGeometry(.34,28,22),new THREE.MeshStandardMaterial({map:createMatchBallTexture(),roughness:.43}));
  ball.position.set(-8,.35,0);scene.add(ball);
  const ballLines=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(.345,1)),new THREE.LineBasicMaterial({color:0x39443c,transparent:true,opacity:.16}));ball.add(ballLines);
  const allies=[],opponents=[];
  const formation=[[-20,-22],[-27,-11],[-28,10],[-20,22],[-5,-25],[-7,-12],[-6,12],[-5,25],[11,-12],[12,12]];
  formation.forEach((p,i)=>{
    const m=makePlayer(0x245be2,0x15223c,i+2);m.position.set(p[0],0,p[1]);scene.add(m);
    allies.push({mesh:m,home:new THREE.Vector3(p[0],0,p[1]),speed:5.5,velocity:new THREE.Vector3(),role:i<4?'DEF':'MID'});
  });
  const enemyFormation=[[25,-20],[26,-10],[28,10],[25,20],[12,-25],[8,-13],[8,13],[12,25],[34,-11],[35,11]];
  enemyFormation.forEach((p,i)=>{
    const m=makePlayer(0xd74b3f,0x4a211c,i+2);m.position.set(p[0],0,p[1]);scene.add(m);
    opponents.push({mesh:m,home:new THREE.Vector3(p[0],0,p[1]),speed:5+(i%3)*.5,velocity:new THREE.Vector3(),role:i<4?'DEF':'MID'});
  });
  let homeKeeper=makePlayer(0xe5c94e,0x28343a,1,true);homeKeeper.position.set(-51,0,0);scene.add(homeKeeper);
  let awayKeeper=makePlayer(0x4dbb87,0x183a38,1,true);awayKeeper.position.set(51,0,0);scene.add(awayKeeper);
  const clock=new THREE.Clock();
  const state={
    scene,camera,renderer,player,ball,allies,opponents,homeKeeper,awayKeeper,povArms,clock,elapsed:0,matchLength:360,
    home:0,away:0,ballVelocity:new THREE.Vector3(),ballSpin:0,input:{x:0,y:0},actions:{},
    yaw:-Math.PI/2,pitch:-.035,hasBall:true,aiCarrier:null,enemyCarrier:null,pendingReceiver:null,pendingTeam:null,
    aiCarrierTime:0,enemyCarrierTime:0,playerPassChain:false,ended:false,paused:false,playerSpeed:7.5,
    shotCooldown:0,goalCooldown:0,keeperSaveCooldown:0,
    matchStats:{shots:0,passes:0,tackles:0,passComplete:0,saves:0,interceptions:0,assists:0},lastPossession:0,
    actionPressed(type){this.perform(type);}
  };
  player.position.set(-12,0,0);player.rotation.y=Math.PI/2;
  state.ball.position.set(-10.6,.35,0);
  camera.position.set(-12,1.66,0);camera.rotation.order='YXZ';camera.rotation.set(state.pitch,state.yaw,0);
  // Keep a true first-person viewpoint while touch-dragging the right side of the screen.
  let lookId=null,lastX=0,lastY=0;
  renderer.domElement.addEventListener('pointerdown',e=>{if(e.clientX<innerWidth*.35)return;lookId=e.pointerId;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(lookId);});
  renderer.domElement.addEventListener('pointermove',e=>{
    if(lookId!==e.pointerId)return;
    const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;
    const lookGain=career.controlMode==='Pro'?.0035:career.controlMode==='PS'?.0042:.005;
    state.yaw-=dx*lookGain;state.pitch=clamp(state.pitch-dy*lookGain*.72,-.58,.38);
  });
  const releaseLook=e=>{if(lookId===e.pointerId)lookId=null;};
  renderer.domElement.addEventListener('pointerup',releaseLook);renderer.domElement.addEventListener('pointercancel',releaseLook);
  state.perform=function(type){
    if(this.ended)return;
    if(type==='pass'||type==='through')kickPass(this,type==='through');
    if(type==='shoot')shootBall();
    if(type==='tackle')tackle();
  };
  function forwardVector(){return new THREE.Vector3(-Math.sin(state.yaw),0,-Math.cos(state.yaw)).normalize();}
  function segmentDistance(point,start,end){
    const line=end.clone().sub(start);const t=clamp(point.clone().sub(start).dot(line)/(line.lengthSq()||1),0,1);
    return point.distanceTo(start.clone().add(line.multiplyScalar(t)));
  }
  function kickPass(isThrough) {
    if(!state.hasBall && ball.position.distanceTo(player.position)>2.3){toastInMatch('Dekati bola untuk mengoper');return;}
    const f=forwardVector(),from=player.position.clone(),passing=career.attributes?.passing || 60;
    let best=null,bestScore=-999;
    allies.forEach(a=>{
      const delta=a.mesh.position.clone().sub(from);delta.y=0;
      const dist=delta.length();if(dist<2.2||dist>42)return;
      const forward=delta.clone().normalize().dot(f);
      let closest=8;opponents.forEach(o=>{closest=Math.min(closest,segmentDistance(o.mesh.position,from,a.mesh.position));});
      const laneSpace=clamp(closest/4,0,1);
      const score=forward*2.8+laneSpace*1.45-dist*.025+(a.role==='MID'?.12:0);
      if(score>bestScore){bestScore=score;best=a;}
    });
    let target=best?best.mesh.position.clone():from.clone().add(f.clone().multiplyScalar(18));
    if(best){target.add(best.velocity.clone().multiplyScalar(isThrough?.55:.25));if(isThrough)target.add(f.clone().multiplyScalar(6.5));}
    const origin=player.position.clone().add(f.clone().multiplyScalar(.92));origin.y=.38;
    const delta=target.sub(origin);delta.y=0;const distance=delta.length(),dir=delta.normalize();
    const accuracy=clamp((passing-45)/75,.2,.72);
    dir.z+=((Math.random()-.5)*(1-accuracy))*.12;dir.normalize();
    ball.position.copy(origin);state.ballVelocity.copy(dir.multiplyScalar((isThrough?17.5:14.5)+Math.min(3,distance*.08)));
    state.ballVelocity.y=isThrough?1.1:.55;state.ballSpin=(Math.random()-.5)*.6;
    state.hasBall=false;state.aiCarrier=null;state.enemyCarrier=null;state.pendingReceiver=best;state.pendingTeam=0;
    state.playerPassChain=true;state.matchStats.passes++;state.lastPossession=0;
    if(!best)toastInMatch('PASS KE AREA KOSONG');
  }
  function shootBall() {
    if(!state.hasBall && ball.position.distanceTo(player.position)>2.4){toastInMatch('Bola belum dikuasai');return;}
    const f=forwardVector(),shooting=career.attributes?.shooting || 60;
    const origin=player.position.clone().add(f.clone().multiplyScalar(1.0));origin.y=.46;
    const toGoal=new THREE.Vector3(55-origin.x,0,-origin.z).normalize();
    const aim=f.clone().multiplyScalar(.68).add(toGoal.multiplyScalar(.32)).normalize();
    const reach=(55-origin.x)/Math.max(.25,aim.x);
    const idealZ=origin.z+aim.z*reach;
    const error=(Math.random()-.5)*(100-shooting)*.075*(career.stamina<25?1.45:1);
    const target=new THREE.Vector3(55,0,clamp(idealZ+error,-3.45,3.45));
    const direction=target.sub(origin).normalize();
    ball.position.copy(origin);state.ballVelocity.copy(direction.multiplyScalar(21.5+shooting*.055));
    state.ballVelocity.y=clamp(3.8+(55-player.position.x)*.035,4.1,6.5);
    state.ballSpin=(Math.random()-.5)*(.45+(100-shooting)*.01);
    state.hasBall=false;state.aiCarrier=null;state.enemyCarrier=null;state.pendingReceiver=null;
    state.matchStats.shots++;state.lastPossession=0;toastInMatch('SHOT!');
  }
  function tackle() {
    const nearest=state.enemyCarrier?.mesh || opponents.slice().sort((a,b)=>a.mesh.position.distanceTo(player.position)-b.mesh.position.distanceTo(player.position))[0]?.mesh;
    if(nearest && nearest.position.distanceTo(player.position)<3.7){
      const defending=career.attributes?.defending || 60;
      const physical=career.attributes?.physical || 60;
      const chance=clamp(.34+defending*.0038+physical*.0018-(career.stamina<20?.16:0),.25,.84);
      if(Math.random()<chance){
        state.hasBall=true;state.enemyCarrier=null;state.pendingReceiver=null;state.pendingTeam=null;
        state.ballVelocity.set(0,0,0);state.lastPossession=0;state.matchStats.tackles++;
        career.stamina=Math.max(0,career.stamina-2);toastInMatch('BALL WON!');
      } else {career.stamina=Math.max(0,career.stamina-1);toastInMatch('TACKLE MISSED');}
    } else if(ball.position.distanceTo(player.position)<2.5 && !state.hasBall){
      state.hasBall=true;state.enemyCarrier=null;state.ballVelocity.set(0,0,0);state.matchStats.interceptions++;state.playerPassChain=false;toastInMatch('INTERCEPTION!');
    } else toastInMatch('DEKATI PEMEGANG BOLA');
  }
  function toastInMatch(msg) {
    const m=document.querySelector('#matchMessage');if(!m)return;
    m.textContent=msg;m.classList.add('show');clearTimeout(m._t);m._t=setTimeout(()=>m.classList.remove('show'),1100);
  }
  function awardGoal(team) {
    if(state.goalCooldown>0)return;
    state.goalCooldown=2.5;
    if(team===0){
      state.home++;career.goals++;career.fans+=35;career.money+=120;career.reputation+=1;addXP(48);
      if(state.playerPassChain){state.matchStats.assists++;toastInMatch('GOAL! ASSIST KAMU!');}
      else toastInMatch('GOOOAL! '+career.player.name);
    } else {state.away++;toastInMatch('GOAL FOR OPPONENT');}
    state.hasBall=true;state.aiCarrier=null;state.enemyCarrier=null;state.pendingReceiver=null;state.pendingTeam=null;
    state.playerPassChain=false;state.ballVelocity.set(0,0,0);state.ballSpin=0;
    player.position.set(-12,0,0);ball.position.set(-10.6,.35,0);
    allies.forEach(a=>a.mesh.position.copy(a.home));opponents.forEach(a=>a.mesh.position.copy(a.home));syncScore();
  }
  function syncScore(){
    const h=document.querySelector('#homeScore'),a=document.querySelector('#awayScore');
    if(h)h.textContent=state.home;if(a)a.textContent=state.away;
  }
  function moveToward(obj,target,speed,dt) {
    const dx=target.x-obj.position.x,dz=target.z-obj.position.z,d=Math.hypot(dx,dz);
    if(d>.05){const step=Math.min(d,speed*dt);obj.position.x+=dx/d*step;obj.position.z+=dz/d*step;obj.rotation.y=Math.atan2(dx,dz);return step/Math.max(dt,.001);}
    return 0;
  }
  function releaseCarrier(team) {
    const carrier=team===0?state.aiCarrier:state.enemyCarrier,squad=team===0?allies:opponents;
    if(!carrier)return;
    const goalX=team===0?55:-55,distance=Math.abs(goalX-carrier.mesh.position.x),origin=carrier.mesh.position.clone();origin.y=.42;
    if(distance<27 || !squad.some(a=>a!==carrier && (team===0?a.mesh.position.x>carrier.mesh.position.x-1:a.mesh.position.x<carrier.mesh.position.x+1))){
      const target=new THREE.Vector3(goalX,0,clamp(-carrier.mesh.position.z*.2,-3.2,3.2));
      const dir=target.sub(origin).normalize();ball.position.copy(origin);state.ballVelocity.copy(dir.multiplyScalar(22));state.ballVelocity.y=4.7;
      state.ballSpin=0;state.pendingReceiver=null;state.pendingTeam=null;
    } else {
      let next=null,score=-999;
      squad.forEach(a=>{
        if(a===carrier)return;
        const delta=a.mesh.position.clone().sub(carrier.mesh.position);
        if(team===0&&delta.x<-2)return;if(team===1&&delta.x>2)return;
        const d=delta.length();if(d>27||d<2)return;
        const v=Math.abs(delta.x)-Math.abs(delta.z)*.35-d*.02;if(v>score){score=v;next=a;}
      });
      if(next){
        const target=next.mesh.position.clone().add(next.velocity.clone().multiplyScalar(.3));
        const dir=target.sub(origin).normalize();ball.position.copy(origin);state.ballVelocity.copy(dir.multiplyScalar(15.5));state.ballVelocity.y=.65;
        state.pendingReceiver=next;state.pendingTeam=team;
      } else {
        const dir=new THREE.Vector3(goalX-origin.x,0,-origin.z).normalize();
        ball.position.copy(origin);state.ballVelocity.copy(dir.multiplyScalar(20));state.ballVelocity.y=4.4;
        state.pendingReceiver=null;state.pendingTeam=null;
      }
    }
    if(team===0){state.aiCarrier=null;state.aiCarrierTime=0;}else{state.enemyCarrier=null;state.enemyCarrierTime=0;}
    state.lastPossession=team;
  }
  function update(dt) {
    if(state.ended||state.paused)return;
    state.elapsed+=dt;state.goalCooldown=Math.max(0,state.goalCooldown-dt);state.keeperSaveCooldown=Math.max(0,state.keeperSaveCooldown-dt);
    const minute=Math.min(90,Math.floor(state.elapsed/state.matchLength*90));
    const sec=Math.floor((state.elapsed/state.matchLength*90-minute)*60);
    const clockEl=document.querySelector('#matchClock');if(clockEl)clockEl.textContent=String(minute).padStart(2,'0')+':'+String(sec).padStart(2,'0');
    if(state.elapsed>=state.matchLength){endMatch(false);return;}

    const f=forwardVector(),right=new THREE.Vector3(Math.cos(state.yaw),0,-Math.sin(state.yaw));
    const wish=right.multiplyScalar(state.input.x).add(f.multiplyScalar(state.input.y));
    const mag=Math.min(1,wish.length());if(mag>0)wish.normalize();
    const attrs=career.attributes||defaults.attributes,sprint=!!state.actions.sprint&&career.stamina>1;
    const pace=6.25+(attrs.pace||60)*.026;
    const fatigue=(career.stamina<20?.78:career.stamina<45?.9:1)
      *(career.hunger<20?.93:1)*(career.hydration<20?.91:1)*(career.sleep<20?.9:1);
    const speed=pace*(sprint?1.43:1)*fatigue,oldPlayer=player.position.clone();
    player.position.add(wish.multiplyScalar(speed*dt*mag));
    player.position.x=clamp(player.position.x,-53,53);player.position.z=clamp(player.position.z,-33,33);player.rotation.y=-state.yaw;
    const physicalRecovery=clamp((attrs.physical||60)/85,.72,1.12);
    if(sprint&&mag>.2)career.stamina=Math.max(0,career.stamina-dt*(2.3/physicalRecovery));
    else career.stamina=Math.min(100,career.stamina+dt*.18*physicalRecovery);
    const actualSpeed=oldPlayer.distanceTo(player.position)/Math.max(dt,.001);
    if(state.mixamoPlayer){state.mixamoPlayer.play(sprint?'Sprint':actualSpeed>.45?'Run':'Idle');state.mixamoPlayer.update(dt);}
    else animateFootballer(player,actualSpeed,state.elapsed,{sprint,carrying:state.hasBall});
    animateFirstPersonArms(povArms,actualSpeed,state.elapsed,sprint,state.hasBall);
    const bob=mag>.08?Math.abs(Math.sin(state.elapsed*(sprint?12:8)))*.025:0;
    camera.position.set(player.position.x,1.66+bob,player.position.z);
    const targetFov=sprint&&mag>.2?82:76;
    if(Math.abs(camera.fov-targetFov)>.08){camera.fov=THREE.MathUtils.damp(camera.fov,targetFov,7,dt);camera.updateProjectionMatrix();}
    camera.rotation.set(state.pitch,state.yaw,0);

    // Support players move into passing lanes instead of orbiting the ball.
    allies.forEach((a,i)=>{
      let target=a.home.clone();
      if(state.hasBall){target.x+=clamp(ball.position.x*.12,-6,9);target.z+=clamp(ball.position.z*.15,-8,8);if(i%3===0)target.x+=7;}
      else if(state.pendingReceiver===a){target.copy(ball.position);target.x+=1.1;}
      else if(state.aiCarrier===a){target.x=Math.min(47,a.mesh.position.x+3.2);target.z=clamp(a.mesh.position.z*.72,-17,17);}
      else if(state.aiCarrier){target.x+=clamp(ball.position.x*.1,-5,8);}
      else if(state.enemyCarrier){if(i<3){target.copy(state.enemyCarrier.mesh.position);target.x+=1.5;}else target.x+=clamp(ball.position.x*.08,-6,3);}
      else target.x+=clamp(ball.position.x*.08,-5,6);
      const before=a.mesh.position.clone(),moved=moveToward(a.mesh,target,a.speed*(state.aiCarrier===a?1.08:1),dt);
      a.velocity.set((a.mesh.position.x-before.x)/Math.max(dt,.001),0,(a.mesh.position.z-before.z)/Math.max(dt,.001));
      if(a.mixamo){a.mixamo.play(moved>.5?'Run':'Idle');a.mixamo.update(dt);}else animateFootballer(a.mesh,moved,state.elapsed,{phase:i*.63,carrying:state.aiCarrier===a});
    });

    // Only the two closest defenders press; the other players protect their lanes.
    const pressers=new Set(opponents.slice().sort((a,b)=>a.mesh.position.distanceTo(ball.position)-b.mesh.position.distanceTo(ball.position)).slice(0,2));
    opponents.forEach((a,i)=>{
      let target=a.home.clone();
      if(state.enemyCarrier===a){target.x=Math.max(-46,a.mesh.position.x-3.1);target.z=clamp(a.mesh.position.z*.75,-17,17);}
      else if(state.pendingReceiver===a){target.copy(ball.position);target.x-=.9;}
      else if(state.hasBall||state.aiCarrier||state.pendingTeam===0){
        if(pressers.has(a)){target.copy(ball.position);target.x+=1.15;target.z+=i%2===0?1.4:-1.4;}
        else{target.x+=clamp(ball.position.x*.06,-2,5);target.z+=clamp(ball.position.z*.1,-5,5);}
      } else if(state.enemyCarrier)target.x+=clamp(ball.position.x*.1,-7,7);
      else if(pressers.has(a))target.copy(ball.position);
      else target.x+=clamp(ball.position.x*.08,-5,4);
      const before=a.mesh.position.clone(),moved=moveToward(a.mesh,target,a.speed*(pressers.has(a)?1.12:.88),dt);
      a.velocity.set((a.mesh.position.x-before.x)/Math.max(dt,.001),0,(a.mesh.position.z-before.z)/Math.max(dt,.001));
      if(a.mixamo){a.mixamo.play(moved>.5?'Run':'Idle');a.mixamo.update(dt);}else animateFootballer(a.mesh,moved,state.elapsed,{phase:i*.79,carrying:state.enemyCarrier===a});
      if(state.hasBall&&a.mesh.position.distanceTo(player.position)<1.35&&Math.random()<dt*.16){
        state.hasBall=false;state.enemyCarrier=a;state.enemyCarrierTime=0;state.playerPassChain=false;state.lastPossession=1;toastInMatch('POSSESSION LOST');
      }
    });

    const homeKeeperTarget=new THREE.Vector3(-51,0,ball.position.x<-30?clamp(ball.position.z*.8,-3.1,3.1):0);
    const awayKeeperTarget=new THREE.Vector3(51,0,ball.position.x>30?clamp(ball.position.z*.8,-3.1,3.1):0);
    const homeKeeperSpeed=moveToward(homeKeeper,homeKeeperTarget,5.4,dt),awayKeeperSpeed=moveToward(awayKeeper,awayKeeperTarget,5.4,dt);
    if(state.homeKeeperMixamo){state.homeKeeperMixamo.play(homeKeeperSpeed>.4?'Run':'Idle');state.homeKeeperMixamo.update(dt);}else animateFootballer(homeKeeper,homeKeeperSpeed,state.elapsed,{phase:1.7});
    if(state.awayKeeperMixamo){state.awayKeeperMixamo.play(awayKeeperSpeed>.4?'Run':'Idle');state.awayKeeperMixamo.update(dt);}else animateFootballer(awayKeeper,awayKeeperSpeed,state.elapsed,{phase:2.4});

    if(state.pendingReceiver&&ball.position.distanceTo(state.pendingReceiver.mesh.position)<1.55&&ball.position.y<1.2){
      if(state.pendingTeam===0){state.aiCarrier=state.pendingReceiver;state.aiCarrierTime=0;state.hasBall=false;state.enemyCarrier=null;state.matchStats.passComplete++;toastInMatch('PASS COMPLETE');}
      else{state.enemyCarrier=state.pendingReceiver;state.enemyCarrierTime=0;state.hasBall=false;state.aiCarrier=null;}
      state.pendingReceiver=null;state.pendingTeam=null;state.ballVelocity.set(0,0,0);
    }
    if(state.aiCarrier){
      state.aiCarrierTime+=dt;
      if(player.position.distanceTo(state.aiCarrier.mesh.position)<1.45&&ball.position.y<1){
        state.hasBall=true;state.aiCarrier=null;state.ballVelocity.set(0,0,0);state.playerPassChain=false;toastInMatch('BALL RECEIVED');
      } else if(state.aiCarrierTime>2.25)releaseCarrier(0);
    }
    if(state.enemyCarrier){
      state.enemyCarrierTime+=dt;
      if(player.position.distanceTo(state.enemyCarrier.mesh.position)<1.75&&state.actions.tackle)tackle();
      else if(state.enemyCarrierTime>2.05)releaseCarrier(1);
    }

    if(state.hasBall){
      const ahead=forwardVector(),side=new THREE.Vector3(Math.cos(state.yaw),0,-Math.sin(state.yaw));
      const dribbling=attrs.dribbling||60;
      const touch=player.position.clone().add(ahead.multiplyScalar(.62+dribbling*.0034)).add(side.multiplyScalar(Math.sin(state.elapsed*8)*(.2-dribbling*.00145)));
      ball.position.x=THREE.MathUtils.damp(ball.position.x,touch.x,13,dt);ball.position.z=THREE.MathUtils.damp(ball.position.z,touch.z,13,dt);
      ball.position.y=.35+Math.abs(Math.sin(state.elapsed*9))*.035;state.ballVelocity.set(0,0,0);ball.rotation.x+=dt*4;ball.rotation.z+=dt*5;
    } else if(state.aiCarrier){
      const touch=state.aiCarrier.mesh.position.clone().add(new THREE.Vector3(.78,0,0));touch.y=.35;
      ball.position.lerp(touch,1-Math.exp(-13*dt));state.ballVelocity.set(0,0,0);ball.rotation.x+=dt*3;ball.rotation.z-=dt*4;
    } else if(state.enemyCarrier){
      const touch=state.enemyCarrier.mesh.position.clone().add(new THREE.Vector3(-.78,0,0));touch.y=.35;
      ball.position.lerp(touch,1-Math.exp(-13*dt));state.ballVelocity.set(0,0,0);ball.rotation.x-=dt*3;ball.rotation.z+=dt*4;
    } else {
      state.ballVelocity.y-=15.2*dt;
      if(Math.abs(state.ballSpin)>.01)state.ballVelocity.z+=state.ballSpin*state.ballVelocity.x*dt*.09;
      ball.position.addScaledVector(state.ballVelocity,dt);
      if(ball.position.y<.35){
        ball.position.y=.35;
        if(Math.abs(state.ballVelocity.y)>1.15)state.ballVelocity.y*=-.34;else state.ballVelocity.y=0;
        state.ballVelocity.x*=Math.exp(-1.35*dt);state.ballVelocity.z*=Math.exp(-1.35*dt);state.ballSpin*=Math.exp(-2.2*dt);
      }
      ball.rotation.x+=state.ballVelocity.z*dt*1.7;ball.rotation.z-=state.ballVelocity.x*dt*1.7;

      // Goalkeepers read the shot line and can parry a ball inside the frame.
      if(state.keeperSaveCooldown<=0&&ball.position.y<2.55&&ball.position.y>.25){
        if(ball.position.x>49&&ball.position.x<55&&state.ballVelocity.x>0&&Math.abs(ball.position.z-awayKeeper.position.z)<1.42){
          ball.position.x=48.7;state.ballVelocity.x=-Math.max(5,Math.abs(state.ballVelocity.x)*.62);
          state.ballVelocity.z+=(Math.random()-.5)*5;state.ballVelocity.y=Math.max(1.8,state.ballVelocity.y);
          state.keeperSaveCooldown=.8;state.matchStats.saves++;toastInMatch('SAVED BY THE KEEPER!');
        } else if(ball.position.x<-49&&ball.position.x>-55&&state.ballVelocity.x<0&&Math.abs(ball.position.z-homeKeeper.position.z)<1.42){
          ball.position.x=-48.7;state.ballVelocity.x=Math.max(5,Math.abs(state.ballVelocity.x)*.62);
          state.ballVelocity.z+=(Math.random()-.5)*5;state.ballVelocity.y=Math.max(1.8,state.ballVelocity.y);
          state.keeperSaveCooldown=.8;state.matchStats.saves++;toastInMatch('GREAT SAVE!');
        }
      }
      if(ball.position.x>55&&Math.abs(ball.position.z)<3.8&&ball.position.y<2.6)awardGoal(0);
      else if(ball.position.x<-55&&Math.abs(ball.position.z)<3.8&&ball.position.y<2.6)awardGoal(1);
      else if(Math.abs(ball.position.x)>57||Math.abs(ball.position.z)>37){
        state.ballVelocity.set(0,0,0);state.pendingReceiver=null;state.pendingTeam=null;
        ball.position.set(clamp(ball.position.x,-54,54),.35,clamp(ball.position.z,-34,34));
      }
      if(!state.pendingReceiver&&ball.position.y<.95){
        if(ball.position.distanceTo(player.position)<1.25){
          state.hasBall=true;state.aiCarrier=null;state.enemyCarrier=null;state.lastPossession=0;state.playerPassChain=false;
        } else {
          const nearest=opponents.slice().sort((a,b)=>a.mesh.position.distanceTo(ball.position)-b.mesh.position.distanceTo(ball.position))[0];
          if(nearest&&nearest.mesh.position.distanceTo(ball.position)<1.05&&Math.random()<dt*1.6){
            state.enemyCarrier=nearest;state.enemyCarrierTime=0;state.aiCarrier=null;state.lastPossession=1;state.playerPassChain=false;
          }
        }
      }
    }
    if(Math.floor(state.elapsed)%5===0&&state.elapsed>0&&state._lastTick!==Math.floor(state.elapsed)){
      state._lastTick=Math.floor(state.elapsed);career.stamina=Math.max(0,career.stamina-.22);
    }
    const pos=document.querySelector('#possessionText');
    if(pos){const possession=state.hasBall||state.aiCarrier?0:state.enemyCarrier?1:state.lastPossession;pos.textContent=possession===0?'HOME POSSESSION · '+(state.aiCarrier?'TEAMMATE ON BALL':'YOU ON BALL'):'OPPONENT POSSESSION';}
  }
  function animate(){
    if(engine!==state)return;
    const dt=Math.min(.04,clock.getDelta());update(dt);renderer.render(scene,camera);
  }
  state.dispose=()=>{renderer.setAnimationLoop(null);renderer.dispose();state.mixamoPlayer?.dispose();state.mixamoActors?.forEach(a=>a.dispose());state.homeKeeperMixamo?.dispose();state.awayKeeperMixamo?.dispose();scene.traverse(o=>{if(o.geometry)o.geometry.dispose();});};
  renderer.setAnimationLoop(animate);
  const resize=()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);};
  addEventListener('resize',resize);
  state.dispose=(()=>{const old=state.dispose;return()=>{removeEventListener('resize',resize);old();};})();
  engine=state;
  loadMixamoPack().then(pack=>{
    if(engine!==state||state.ended)return;
    const replace=(old)=>{
      const actor=createMixamoActor(pack),pos=old.position.clone(),rot=old.rotation.clone();
      scene.remove(old);actor.root.position.copy(pos);actor.root.rotation.copy(rot);scene.add(actor.root);
      return actor;
    };
    state.mixamoPlayer=replace(player);player=state.mixamoPlayer.root;player.visible=false;state.player=player;
    state.mixamoActors=[];
    allies.forEach(a=>{a.mixamo=replace(a.mesh);a.mesh=a.mixamo.root;state.mixamoActors.push(a.mixamo);});
    opponents.forEach(a=>{a.mixamo=replace(a.mesh);a.mesh=a.mixamo.root;state.mixamoActors.push(a.mixamo);});
    state.homeKeeperMixamo=replace(homeKeeper);state.awayKeeperMixamo=replace(awayKeeper);
    homeKeeper=state.homeKeeperMixamo.root;awayKeeper=state.awayKeeperMixamo.root;
    state.homeKeeper=homeKeeper;state.awayKeeper=awayKeeper;
    toastInMatch('MIXAMO CHARACTER & MOTIONS LOADED');
  }).catch(()=>{});
  toastInMatch('KICK OFF! Drag kanan untuk melihat, joystick kiri untuk bergerak.');
  syncScore();
}
function seeded(seed){let s=seed;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
function endMatch(force) {
  if(!engine||engine.ended)return;
  const s=engine; s.ended=true;
  const win=s.home>s.away,draw=s.home===s.away;
  const result=win?'WIN':draw?'DRAW':'LOSS';
  career.matches++;if(win){career.wins++;career.fans+=100;career.money+=450;career.reputation+=3;addXP(80);}
  else if(draw){career.fans+=20;career.money+=180;career.reputation+=1;addXP(45);}
  else {career.losses++;career.money+=80;addXP(20);}
  career.assists+=s.matchStats.assists;
  if(!career.trophies.includes('Debut Profesional'))career.trophies.push('Debut Profesional');
  // Man of the Match is calculated from the match performance below.
  if(career.goals>=5&&!career.trophies.includes('Top Scorer'))career.trophies.push('Top Scorer');
  if(win&&career.wins>=5&&!career.trophies.includes('League Champion'))career.trophies.push('League Champion');
  const rating=clamp(6.0+s.matchStats.assists*.45+s.matchStats.passComplete*.12+s.matchStats.tackles*.3+s.home*.45+s.matchStats.shots*.08-(s.away>s.home?.35:0)+(win?.55:draw?.15:0),4.5,10);
  if(rating>=8.3&&!career.trophies.includes('Man of the Match'))career.trophies.push('Man of the Match');
  career.matchHistory.push({result,opponent:'Rival FC',score:s.home+' - '+s.away,rating:rating.toFixed(1),date:'D'+career.day});
  career.stamina=Math.max(0,career.stamina-18);career.hunger=Math.max(0,career.hunger-10);career.hydration=Math.max(0,career.hydration-12);
  save();
  const title=document.querySelector('#endTitle'),score=document.querySelector('#endScore'),sum=document.querySelector('#endSummary');
  if(title)title.textContent=force?'MATCH PAUSED':result==='WIN'?'VICTORY!':result==='DRAW'?'MATCH DRAW':'KEEP FIGHTING';
  if(score)score.textContent=s.home+' - '+s.away;
  if(sum)sum.textContent='Rating '+rating.toFixed(1)+' · '+s.matchStats.shots+' tembakan · '+s.matchStats.passComplete+'/'+s.matchStats.passes+' operan sukses · '+s.matchStats.tackles+' tekel · '+s.matchStats.saves+' penyelamatan. '+(win?'Fans bertambah dan bonus kemenangan masuk!':'Terus berlatih untuk pertandingan berikutnya.');
  document.querySelector('#matchEnd')?.classList.add('show');
}
window.addEventListener('keydown',e=>{
  if(!engine)return;
  const map={KeyW:[0,1],ArrowUp:[0,1],KeyS:[0,-1],ArrowDown:[0,-1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]};
  if(map[e.code]){engine.input.x=map[e.code][0];engine.input.y=map[e.code][1];}
  if(e.code==='ShiftLeft')engine.actions.sprint=true;
  if(e.code==='KeyJ')engine.perform('pass');
  if(e.code==='KeyK')engine.perform('shoot');
  if(e.code==='KeyL')engine.perform('through');
  if(e.code==='KeyU')engine.perform('tackle');
});
window.addEventListener('keyup',e=>{
  if(!engine)return;
  if(['KeyW','ArrowUp','KeyS','ArrowDown'].includes(e.code))engine.input.y=0;
  if(['KeyA','ArrowLeft','KeyD','ArrowRight'].includes(e.code))engine.input.x=0;
  if(e.code==='ShiftLeft')engine.actions.sprint=false;
});
render();
