import * as THREE from 'three';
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
  morale:78, reputation:12
};
let career = loadCareer();
let currentPage = 'home';
let feedbackTimer = null;

function loadCareer() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) || 'null');
    return saved ? { ...structuredClone(defaults), ...saved } : structuredClone(defaults);
  } catch { return structuredClone(defaults); }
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
    career.ovr = Math.min(99, career.ovr + 1);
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
  render();
}
function render() {
  const p = career.player;
  app.innerHTML = `
    <div class="app-shell">
      <header class="topbar">
        <div class="brand"><div class="brand-mark">M</div><div>MONTION<small>FOOTBALL CAREER / BETA 0.1</small></div></div>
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
  if(type==='gym') { career.stamina-=18; career.gym++; career.ovr=Math.min(99,career.ovr+(career.gym%3===0?1:0)); addXP(18); }
  if(type==='meal') { career.hunger+=32; career.stamina+=4; career.money-=35; }
  if(type==='drink') { career.hydration+=38; career.stamina+=3; career.money-=10; }
  if(type==='sleep') { career.stamina=100; career.sleep=100; career.hunger-=9; career.hydration-=7; career.day++; }
  if(type==='train') { career.stamina-=22; career.training++; career.ovr=Math.min(99,career.ovr+(career.training%2===0?1:0)); addXP(30); }
  if(type==='rest') { career.stamina+=16; career.morale+=8; career.sleep+=10; }
  career.stamina=clamp(career.stamina,0,100);
  career.hunger=clamp(career.hunger,0,100);
  career.hydration=clamp(career.hydration,0,100);
  career.sleep=clamp(career.sleep,0,100);
  career.morale=clamp(career.morale,0,100);
  career.money=Math.max(0,career.money);
  career.lastActivity=names[type];
  save(); renderPage(); toast(names[type]+' selesai. Kondisi pemain diperbarui.');
}
function clamp(v,a,b) { return Math.max(a,Math.min(b,v)); }

/* -------------------- THREE.JS MATCH ENGINE -------------------- */
let engine=null;
function startMatch() {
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
  // A compact, instanced crowd gives the arena a filled match-day atmosphere.
  const crowdGeo=new THREE.BoxGeometry(.34,.68,.28);
  const crowdMats=[0xe9e5ce,0xd95b46,0x3c75ad,0xd9bd50,0x334b42].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:1}));
  const rng=seeded(4481);
  for(const side of [-1,1]){
    for(let band=0;band<4;band++){
      const mesh=new THREE.InstancedMesh(crowdGeo,crowdMats[band%crowdMats.length],170);
      const dummy=new THREE.Object3D();
      for(let i=0;i<170;i++){
        dummy.position.set((rng()-.5)*110,3.6+band*1.05,side*(40+band*1.45)+(rng()-.5)*1.6);
        dummy.rotation.y=rng()*Math.PI*2;dummy.scale.set(.7+rng()*.4,.7+rng()*.7,.7+rng()*.3);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
        mesh.setColorAt(i,new THREE.Color(crowdMats[Math.floor(rng()*crowdMats.length)].color));
      }
      scene.add(mesh);
    }
  }
  const standMat=new THREE.MeshStandardMaterial({color:0x344c42});
  for(const side of [-1,1]){
    for(let row=0;row<4;row++){
      const stand=new THREE.Mesh(new THREE.BoxGeometry(112,1.1,1.8),standMat);
      stand.position.set(0,2.8+row*1.05,side*(39+row*1.5));scene.add(stand);
    }
  }
  function makePlayer(color,accent=0xffffff) {
    const g=new THREE.Group();
    const shirt=new THREE.Mesh(new THREE.CapsuleGeometry(.38,.54,3,6),new THREE.MeshStandardMaterial({color,roughness:.9}));
    shirt.position.y=1.05;g.add(shirt);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.21,8,7),new THREE.MeshStandardMaterial({color:0xb77a55,roughness:1}));
    head.position.y=1.72;g.add(head);
    const shorts=new THREE.Mesh(new THREE.BoxGeometry(.56,.3,.38),new THREE.MeshStandardMaterial({color:accent}));shorts.position.y=.58;g.add(shorts);
    const legMat=new THREE.MeshStandardMaterial({color:0x202722});
    for(const z of [-.17,.17]){
      const leg=new THREE.Mesh(new THREE.CylinderGeometry(.09,.075,.55,6),legMat);leg.position.set(0,.22,z);g.add(leg);
    }
    return g;
  }
  const player=makePlayer(0x245be2,0x15223c);scene.add(player);
  const ball=new THREE.Mesh(new THREE.SphereGeometry(.34,14,12),new THREE.MeshStandardMaterial({color:0xf4f2df,roughness:.5}));
  ball.position.set(-8,.35,0);scene.add(ball);
  const ballLines=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(.345,1)),new THREE.LineBasicMaterial({color:0x39443c}));ball.add(ballLines);
  const allies=[],opponents=[];
  const formation=[[-20,-22],[-27,-11],[-28,10],[-20,22],[-5,-25],[-7,-12],[-6,12],[-5,25],[11,-12],[12,12]];
  formation.forEach((p,i)=>{const m=makePlayer(0x245be2,0x15223c);m.position.set(p[0],0,p[1]);scene.add(m);allies.push({mesh:m,home:new THREE.Vector3(p[0],0,p[1]),speed:5.5});});
  const enemyFormation=[[25,-20],[26,-10],[28,10],[25,20],[12,-25],[8,-13],[8,13],[12,25],[34,-11],[35,11],[42,0]];
  enemyFormation.forEach((p,i)=>{const m=makePlayer(0xd74b3f,0x4a211c);m.position.set(p[0],0,p[1]);scene.add(m);opponents.push({mesh:m,home:new THREE.Vector3(p[0],0,p[1]),speed:5.0+(i%3)*.5});});
  const clock=new THREE.Clock();
  const state={
    scene,camera,renderer,player,ball,allies,opponents,clock,elapsed:0,matchLength:360,
    home:0,away:0,ballVelocity:new THREE.Vector3(),input:{x:0,y:0},actions:{},
    yaw:-Math.PI/2,pitch:-.035,hasBall:true,ended:false,paused:false,playerSpeed:7.5,
    shotCooldown:0,goalCooldown:0,matchStats:{shots:0,passes:0,tackles:0,passComplete:0},lastPossession:0,
    actionPressed(type){this.perform(type);}
  };
  player.position.set(-12,0,0);
  state.ball.position.set(-10.6,.35,0);
  camera.position.set(-12,1.66,0);camera.rotation.order='YXZ';camera.rotation.set(state.pitch,state.yaw,0);
  // Keep a true first-person viewpoint while touch-dragging the right side of the screen.
  let lookId=null,lastX=0,lastY=0;
  renderer.domElement.addEventListener('pointerdown',e=>{if(e.clientX<innerWidth*.35)return;lookId=e.pointerId;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(lookId);});
  renderer.domElement.addEventListener('pointermove',e=>{
    if(lookId!==e.pointerId)return;
    const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;
    state.yaw-=dx*.0042;state.pitch=clamp(state.pitch-dy*.003,-.65,.45);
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
  function kickPass(isThrough) {
    if(!state.hasBall && ball.position.distanceTo(player.position)>2.3){toastInMatch('Dekati bola untuk mengoper');return;}
    const f=forwardVector();
    let best=null,bestScore=-999;
    allies.forEach(a=>{
      const delta=a.mesh.position.clone().sub(player.position);delta.y=0;
      const dist=delta.length();if(dist<2||dist>39)return;
      const dot=delta.normalize().dot(f);
      const score=dot*2.4-dist*.025+(rng()-.5)*.06;
      if(score>bestScore){bestScore=score;best=a;}
    });
    let target=best?best.mesh.position.clone():player.position.clone().add(f.multiplyScalar(19));
    if(isThrough)target.add(f.clone().multiplyScalar(7));
    const dir=target.sub(ball.position);dir.y=0;dir.normalize();
    ball.position.copy(player.position).add(forwardVector().multiplyScalar(1.2));ball.position.y=.36;
    state.ballVelocity.copy(dir.multiplyScalar(isThrough?21:16));
    state.ballVelocity.y=isThrough?1.6:.7;state.hasBall=false;state.statsPass=true;state.matchStats.passes++;
    state.lastPossession=0;
    if(best)state.matchStats.passComplete++;
  }
  function shootBall() {
    if(!state.hasBall && ball.position.distanceTo(player.position)>2.4){toastInMatch('Bola belum dikuasai');return;}
    const f=forwardVector();
    const goal=new THREE.Vector3(55,0,0);
    const target=new THREE.Vector3(55,0,clamp(player.position.z+f.z*14,-6,6));
    if(f.x<.05)target.set(player.position.x+f.x*40,0,player.position.z+f.z*40);
    const dir=target.sub(ball.position).normalize();
    ball.position.copy(player.position).add(f.clone().multiplyScalar(1.25));ball.position.y=.45;
    state.ballVelocity.copy(dir.multiplyScalar(25));state.ballVelocity.y=5.7;
    state.hasBall=false;state.matchStats.shots++;state.lastPossession=0;
    toastInMatch('SHOT!');
  }
  function tackle() {
    const nearest=opponents.slice().sort((a,b)=>a.mesh.position.distanceTo(player.position)-b.mesh.position.distanceTo(player.position))[0];
    if(nearest && nearest.mesh.position.distanceTo(player.position)<3.5){
      if(Math.random()<.72){state.hasBall=true;state.ballVelocity.set(0,0,0);state.lastPossession=0;career.stamina=Math.max(0,career.stamina-1);state.matchStats.tackles++;toastInMatch('BALL WON!');}
      else toastInMatch('Tackle missed');
    } else toastInMatch('Dekati lawan');
  }
  function toastInMatch(msg) {
    const m=document.querySelector('#matchMessage');if(!m)return;
    m.textContent=msg;m.classList.add('show');clearTimeout(m._t);m._t=setTimeout(()=>m.classList.remove('show'),950);
  }
  function awardGoal(team) {
    if(state.goalCooldown>0)return;
    state.goalCooldown=2.5;
    if(team===0){state.home++;career.goals++;career.fans+=35;career.money+=120;addXP(48);toastInMatch('GOOOAL! '+career.player.name);}
    else {state.away++;toastInMatch('GOAL FOR OPPONENT');}
    state.hasBall=true;state.ballVelocity.set(0,0,0);
    state.player.position.set(-12,0,0);state.ball.position.set(-10.6,.35,0);
    allies.forEach((a,i)=>a.mesh.position.copy(a.home));
    opponents.forEach(a=>a.mesh.position.copy(a.home));
    syncScore();
  }
  function syncScore(){
    const h=document.querySelector('#homeScore'),a=document.querySelector('#awayScore');
    if(h)h.textContent=state.home;if(a)a.textContent=state.away;
  }
  function moveToward(obj,target,speed,dt) {
    const dx=target.x-obj.position.x,dz=target.z-obj.position.z,d=Math.hypot(dx,dz);
    if(d>.05){const step=Math.min(d,speed*dt);obj.position.x+=dx/d*step;obj.position.z+=dz/d*step;obj.rotation.y=Math.atan2(dx,dz);}
  }
  function update(dt) {
    if(state.ended||state.paused)return;
    state.elapsed+=dt;state.goalCooldown=Math.max(0,state.goalCooldown-dt);
    const minute=Math.min(90,Math.floor(state.elapsed/state.matchLength*90));
    const sec=Math.floor((state.elapsed/state.matchLength*90-minute)*60);
    const clockEl=document.querySelector('#matchClock');
    if(clockEl)clockEl.textContent=String(minute).padStart(2,'0')+':'+String(sec).padStart(2,'0');
    if(state.elapsed>=state.matchLength){endMatch(false);return;}
    // Movement relative to the first-person camera, with analog walk/run speeds.
    const f=forwardVector(),right=new THREE.Vector3(Math.cos(state.yaw),0,-Math.sin(state.yaw));
    const wish=right.multiplyScalar(state.input.x).add(f.multiplyScalar(state.input.y));
    const mag=Math.min(1,wish.length());if(mag>0)wish.normalize();
    const sprint=!!state.actions.sprint&&career.stamina>1;
    const speed=state.playerSpeed*(sprint?1.48:1)*(career.stamina<20?.78:1);
    player.position.add(wish.multiplyScalar(speed*dt*mag));
    player.position.x=clamp(player.position.x,-53,53);player.position.z=clamp(player.position.z,-33,33);
    player.rotation.y=state.yaw;
    if(sprint&&mag>.2)career.stamina=Math.max(0,career.stamina-dt*.5);
    camera.position.set(player.position.x,1.66,player.position.z);
    camera.rotation.set(state.pitch,state.yaw,0);
    // Support players return to formation and make simple runs around the ball.
    allies.forEach((a,i)=>{
      const target=a.home.clone();
      if(state.hasBall||state.lastPossession===0){target.x+=clamp(ball.position.x*.12,-7,8);target.z+=clamp(ball.position.z*.18,-7,7);}
      if(i%4===0)target.x+=6;
      moveToward(a.mesh,target,4.2,dt);
    });
    // Opponent AI presses when the player has possession and tracks a loose ball.
    opponents.forEach((a,i)=>{
      const target=ball.position.clone();target.y=0;
      if(state.hasBall){target.x+=i%2===0?1.6:-1.6;target.z+=(i-5)*.55;}
      else {target.x+=a.home.x*.12;target.z+=a.home.z*.12;}
      const d=a.mesh.position.distanceTo(target);
      moveToward(a.mesh,target,a.speed*(d<8?1.15:.82),dt);
      if(d<1.35&&!state.hasBall&&ball.position.y<1.4){
        if(Math.random()<dt*.48){state.lastPossession=1;state.ballVelocity.set(-4,0,(Math.random()-.5)*4);}
      }
      if(d<1.15&&state.hasBall&&Math.random()<dt*.22){state.hasBall=false;state.ballVelocity.set(-5,1,(Math.random()-.5)*7);state.lastPossession=1;}
    });
    // The ball sticks to the controlled player while dribbling; otherwise use gravity and friction.
    if(state.hasBall){
      const ahead=forwardVector();const desired=player.position.clone().add(ahead.multiplyScalar(1.0));
      ball.position.x=THREE.MathUtils.damp(ball.position.x,desired.x,12,dt);
      ball.position.z=THREE.MathUtils.damp(ball.position.z,desired.z,12,dt);ball.position.y=.36;
      ball.rotation.x+=dt*2;ball.rotation.z+=dt*3;
    } else {
      state.ballVelocity.y-=15*dt;
      ball.position.addScaledVector(state.ballVelocity,dt);
      if(ball.position.y<.35){ball.position.y=.35;if(Math.abs(state.ballVelocity.y)>1.1)state.ballVelocity.y*=-.32;else state.ballVelocity.y=0;}
      state.ballVelocity.x*=Math.pow(.986,dt*60);state.ballVelocity.z*=Math.pow(.986,dt*60);
      ball.rotation.x+=state.ballVelocity.z*dt;ball.rotation.z-=state.ballVelocity.x*dt;
      if(ball.position.x>55&&Math.abs(ball.position.z)<3.8&&ball.position.y<2.6)awardGoal(0);
      else if(ball.position.x<-55&&Math.abs(ball.position.z)<3.8&&ball.position.y<2.6)awardGoal(1);
      else if(Math.abs(ball.position.x)>57||Math.abs(ball.position.z)>37){state.ballVelocity.set(0,0,0);ball.position.set(0,.35,0);state.hasBall=false;}
      if(ball.position.distanceTo(player.position)<1.35&&ball.position.y<.9&&state.lastPossession!==1){state.hasBall=true;state.lastPossession=0;}
    }
    if(Math.floor(state.elapsed)%12===0&&state.elapsed>0&&state._lastTick!==Math.floor(state.elapsed)){state._lastTick=Math.floor(state.elapsed);career.stamina=Math.max(0,career.stamina-.12);}
    const pos=document.querySelector('#possessionText');if(pos)pos.textContent=state.hasBall?'BALL CONTROL · '+Math.round((state.home+1)/(state.home+state.away+2)*100)+'%':'FIND THE BALL';
  }
  function animate(){
    if(engine!==state)return;
    const dt=Math.min(.04,clock.getDelta());update(dt);renderer.render(scene,camera);
  }
  state.dispose=()=>{renderer.setAnimationLoop(null);renderer.dispose();scene.traverse(o=>{if(o.geometry)o.geometry.dispose();});};
  renderer.setAnimationLoop(animate);
  const resize=()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);};
  addEventListener('resize',resize);
  state.dispose=(()=>{const old=state.dispose;return()=>{removeEventListener('resize',resize);old();};})();
  engine=state;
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
  career.assists+=Math.max(0,Math.floor(s.matchStats.passComplete/4));
  if(!career.trophies.includes('Debut Profesional'))career.trophies.push('Debut Profesional');
  if(win&&!career.trophies.includes('Man of the Match'))career.trophies.push('Man of the Match');
  if(career.goals>=5&&!career.trophies.includes('Top Scorer'))career.trophies.push('Top Scorer');
  if(win&&career.wins>=5&&!career.trophies.includes('League Champion'))career.trophies.push('League Champion');
  career.matchHistory.push({result,opponent:'Rival FC',score:s.home+' - '+s.away,rating:win?'8.2':draw?'7.1':'6.4',date:'D'+career.day});
  career.stamina=Math.max(0,career.stamina-18);career.hunger=Math.max(0,career.hunger-10);career.hydration=Math.max(0,career.hydration-12);
  save();
  const title=document.querySelector('#endTitle'),score=document.querySelector('#endScore'),sum=document.querySelector('#endSummary');
  if(title)title.textContent=force?'MATCH PAUSED':result==='WIN'?'VICTORY!':result==='DRAW'?'MATCH DRAW':'KEEP FIGHTING';
  if(score)score.textContent=s.home+' - '+s.away;
  if(sum)sum.textContent='Pertandingan selesai. '+career.player.name+' mencatat '+s.matchStats.shots+' tembakan dan '+s.matchStats.passes+' operan. '+(win?'Fans bertambah dan bonus kemenangan masuk!':'Terus berlatih untuk pertandingan berikutnya.');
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
