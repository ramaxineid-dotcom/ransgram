/* ============================================================
   DATA UPDATE — satu sumber dari Firebase Realtime Database.
   Web ini membaca /updateInfo/current saat dibuka (REST, publik):
   version tampil di semua tempat versi, semua tombol Download
   ke downloadUrl, dan bagian "Apa yang baru" dari notes.
   Diatur lewat dashboard admin di /nsy — tidak perlu edit file ini.

   Nilai bawaan di bawah HANYA fallback kalau Firebase kosong,
   gagal, atau lambat: halaman tetap tampil, tidak blank.
   Ganti DOWNLOAD_LINK bawaan ini kalau mau fallback-nya beda.
   ============================================================ */
const DOWNLOAD_LINK = "https://example.com/GANTI-LINK-DOWNLOAD-RANSGRAM.apk";
const FALLBACK_VERSION = "1.2.0";
const FALLBACK_TITLE = "Update RansGram";
const FALLBACK_NOTES = [
  "Simpan sticker & paket sticker kayak Telegram asli",
  "Bottom nav baru Obrolan - Kontak - Pengaturan - Profil",
  "Mod pindah ke Pengaturan RansGram",
  "Grup & channel baru, pp mentok atas, member/admin + tag terlihat",
  "Tag admin terlihat di chat",
  "Profil pp mentok sampai atas",
  "Tombol @ kalau ditag, notif Menyebut anda",
  "Notif Membalas Anda, pencet replyan langsung lompat",
  "Tap bubble 2x react, react bisa diatur",
  "Info update ngambang Later / Update",
  "Draft chat tidak kehapus",
  "VN kayak WhatsApp",
  "Menu preview chat Liquid Glass",
  "Tema wallpaper suasana game",
  "Kirim file, lokasi, vote & kontak",
  "Telepon & VC grup"
];
const UPDATE_INFO_URL = "https://ransgram-default-rtdb.asia-southeast1.firebasedatabase.app/updateInfo/current.json";

/* Perlindungan anti-copy ringan (mempersulit, bukan mengunci total) */
(function(){
  if (window.top !== window.self) { try { window.top.location = window.self.location; } catch(e){ document.documentElement.style.display="none"; } }
  document.addEventListener("contextmenu", function(e){ e.preventDefault(); });
  document.addEventListener("dragstart", function(e){ if (e.target && (e.target.tagName==="IMG" || e.target.tagName==="SVG")) e.preventDefault(); });
  document.addEventListener("keydown", function(e){
    var k=(e.key||"").toLowerCase();
    if (e.key==="F12" || ((e.ctrlKey||e.metaKey) && e.shiftKey && ["i","j","c"].includes(k)) || ((e.ctrlKey||e.metaKey) && ["u","s"].includes(k))) e.preventDefault();
  });
})();

/* Terapkan info update ke halaman: versi, link download, changelog.
   Dipakai untuk fallback dulu, lalu ditimpa data Firebase bila ada. */
function rgApplyUpdateInfo(info){
  info = info || {};
  var version = (typeof info.version === "string" && info.version.trim()) ? info.version.trim() : FALLBACK_VERSION;
  var url = (typeof info.downloadUrl === "string" && /^https?:\/\/\S+$/i.test(info.downloadUrl.trim()))
    ? info.downloadUrl.trim() : DOWNLOAD_LINK;
  var notes = Array.isArray(info.notes) ? info.notes.filter(function(n){ return typeof n === "string" && n.trim(); })
    : (typeof info.notes === "string" ? info.notes.split("\n").map(function(s){ return s.trim(); }).filter(Boolean) : []);
  if (!notes.length) notes = FALLBACK_NOTES;
  document.querySelectorAll("[data-version]").forEach(function(el){
    var f = el.getAttribute("data-version");
    el.textContent = f === "v" ? "v" + version : f === "ransgram-v" ? "RansGram v" + version : "Versi " + version;
  });
  document.querySelectorAll("[data-download]").forEach(function(a){ a.href = url; });
  var titleEl = document.getElementById("updateTitle");
  if (titleEl) titleEl.textContent = (typeof info.title === "string" && info.title.trim()) ? info.title.trim() : FALLBACK_TITLE;
  var list = document.getElementById("changelogList");
  if (list) {
    list.textContent = "";
    notes.forEach(function(n){
      var li = document.createElement("li");
      li.textContent = n.trim();
      list.appendChild(li);
    });
  }
}
/* Fallback tampil duluan, halaman tidak pernah blank menunggu Firebase. */
rgApplyUpdateInfo(null);
/* Baca data live dari Firebase; gagal/lambat/kosong = tetap fallback. */
(function(){
  var ctrl = ("AbortController" in window) ? new AbortController() : null;
  var timer = ctrl ? setTimeout(function(){ ctrl.abort(); }, 3500) : null;
  fetch(UPDATE_INFO_URL, { cache: "no-store", signal: ctrl ? ctrl.signal : undefined })
    .then(function(r){ if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function(data){ if (data && typeof data === "object") rgApplyUpdateInfo(data); })
    .catch(function(){ /* tetap pakai fallback */ })
    .finally(function(){ if (timer) clearTimeout(timer); });
})();

/* Jam status bar HP: jam asli perangkat pengunjung, format HH.MM.
   Diperbarui tepat saat menit berganti (bukan tiap detik) biar ringan;
   layar 3D Three.js ikut menggambar ulang lewat event "rg-clock". */
function rgClockText(d){
  d=d||new Date();
  return String(d.getHours()).padStart(2,"0")+"."+String(d.getMinutes()).padStart(2,"0");
}
window.__rgClockText=rgClockText;
var rgClockShown=rgClockText(), rgClockTimer=null;
function rgClockTick(){
  var text=rgClockText();
  if(text!==rgClockShown){
    rgClockShown=text;
    document.querySelectorAll("[data-phone-clock]").forEach(function(el){ el.textContent=text; });
    window.dispatchEvent(new CustomEvent("rg-clock",{detail:text}));
  }
  var now=new Date();
  clearTimeout(rgClockTimer);
  rgClockTimer=setTimeout(rgClockTick,60000-(now.getSeconds()*1000+now.getMilliseconds())+60);
}
document.addEventListener("visibilitychange",function(){ if(!document.hidden) rgClockTick(); });

var LOGO = "data:image/webp;base64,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";
var COLORS = ["#4263EB","#FF795B","#A477F5","#24B88A","#F2C94C"];
/* PP ilustrasi potret bergaya foto, khas per nama (bukan foto asli orang).
   Tiap orang: warna latar, rambut, kulit, baju, dan aksesoris sendiri,
   konsisten di cerita, daftar chat, dan isi chat. Tanpa titik online. */
var PEOPLE={
  Maxine:{bg:"#FFE3D8",hair:"#3A2A28",skin:"#F6C9A8",shirt:"#FF795B",acc:"bow",accC:"#FF795B",style:"long"},
  Fera:{bg:"#EFE6FF",hair:"#241E2E",skin:"#EFB894",shirt:"#A477F5",acc:"star",accC:"#F2C94C",style:"bob"},
  Carissa:{bg:"#E1E8FF",hair:"#5A3A22",skin:"#F8D2B0",shirt:"#4263EB",acc:"clip",accC:"#4263EB",style:"pony"},
  Bella:{bg:"#DFF5EC",hair:"#191924",skin:"#D99E73",shirt:"#24B88A",acc:"earring",accC:"#F2C94C",style:"long"},
  Fahira:{bg:"#FFF3CF",hair:"#6B4423",skin:"#F2BE96",shirt:"#E8A90C",acc:"bow",accC:"#24B88A",style:"bob"},
  Rara:{bg:"#FFE7F0",hair:"#2E2A33",skin:"#F6C9A8",shirt:"#E85D8A",acc:"star",accC:"#FF795B",style:"pony"},
  Heidi:{bg:"#E6F2FF",hair:"#8A5A2B",skin:"#FBD8B8",shirt:"#2E8FC9",acc:"clip",accC:"#FF795B",style:"long"},
  Sona:{bg:"#EDEBFF",hair:"#33241F",skin:"#E8A87E",shirt:"#7C5CD6",acc:"earring",accC:"#F2C94C",style:"bob"},
  Jazzy:{bg:"#FFEFE0",hair:"#1F1B26",skin:"#C98A5E",shirt:"#FF9F43",acc:"star",accC:"#4263EB",style:"pony"},
  Ralyne:{bg:"#E2F7F1",hair:"#4A2E1F",skin:"#F2BE96",shirt:"#1FA37A",acc:"bow",accC:"#A477F5",style:"long"}
};
function ppSVG(name){
  var p=PEOPLE[name]||{bg:"#EFEEE7",hair:"#333",skin:"#F2BE96",shirt:"#4263EB",acc:"clip",accC:"#FF795B",style:"long"};
  var backHair = p.style==="bob"
    ? '<path d="M18 92 V44 a32 32 0 0 1 64 0 V92 Z" fill="'+p.hair+'"/>'
    : '<path d="M14 100 V42 a36 36 0 0 1 72 0 V100 Z" fill="'+p.hair+'"/>';
  var pony = p.style==="pony" ? '<path d="M76 26 q18 10 12 40 q-3 14 -12 16 q6 -28 0 -56Z" fill="'+p.hair+'"/>' : '';
  var acc="";
  if(p.acc==="bow") acc='<g fill="'+p.accC+'"><path d="M50 16 L34 7 a6 6 0 0 0 -4 10 L50 24Z"/><path d="M50 16 L66 7 a6 6 0 0 1 4 10 L50 24Z"/><circle cx="50" cy="17" r="5"/></g>';
  if(p.acc==="star") acc='<path d="M72 20 l2.6 5.6 6.1.7 -4.5 4.2 1.2 6 -5.4-3 -5.4 3 1.2-6 -4.5-4.2 6.1-.7Z" fill="'+p.accC+'"/>';
  if(p.acc==="clip") acc='<rect x="24" y="26" width="17" height="6" rx="3" transform="rotate(-24 32 29)" fill="'+p.accC+'"/>';
  if(p.acc==="earring") acc='<circle cx="25" cy="63" r="3.4" fill="'+p.accC+'"/><circle cx="75" cy="63" r="3.4" fill="'+p.accC+'"/>';
  return '<svg viewBox="0 0 100 100" role="img" aria-label="PP '+name+'">'
    +'<rect width="100" height="100" fill="'+p.bg+'"/>'
    +pony+backHair
    +'<path d="M22 100 q4 -22 28 -22 q24 0 28 22Z" fill="'+p.shirt+'"/>'
    +'<rect x="43" y="66" width="14" height="16" rx="6" fill="'+p.skin+'"/>'
    +'<ellipse cx="50" cy="48" rx="23" ry="26" fill="'+p.skin+'"/>'
    +'<path d="M27 46 a23 24 0 0 1 46 0 q-2 -17 -23 -17 q-21 0 -23 17Z" fill="'+p.hair+'"/>'
    +'<ellipse cx="41" cy="50" rx="2.6" ry="3.4" fill="#26222B"/><ellipse cx="59" cy="50" rx="2.6" ry="3.4" fill="#26222B"/>'
    +'<circle cx="42" cy="48.8" r=".9" fill="#fff"/><circle cx="60" cy="48.8" r=".9" fill="#fff"/>'
    +'<path d="M36 43 q5 -3 10 0M54 43 q5 -3 10 0" stroke="#4A3A32" stroke-width="2" fill="none" stroke-linecap="round"/>'
    +'<ellipse cx="34" cy="59" rx="5" ry="3" fill="#FF9D8A" opacity=".65"/><ellipse cx="66" cy="59" rx="5" ry="3" fill="#FF9D8A" opacity=".65"/>'
    +'<path d="M43 61 q7 6 14 0" stroke="#B4553F" stroke-width="2.6" fill="none" stroke-linecap="round"/>'
    +acc
    +'<circle cx="84" cy="84" r="11" fill="#fff"/><text x="84" y="89" text-anchor="middle" font-family="DM Sans,sans-serif" font-size="12" font-weight="800" fill="'+p.shirt+'">'+name.charAt(0)+'</text>'
    +'</svg>';
}
function ava(name,color,size){
  return '<span class="ava"'+(size?' style="width:'+size+'px;height:'+size+'px"':'')+'>'+ppSVG(name)+'</span>';
}
function nav(act){
  var items=[["Obrolan",'<path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.6A8.5 8.5 0 1 1 21 11.5z"/>'],
             ["Pengaturan",'<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>'],
             ["Profil",'<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>'],
             ["Mod",'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.4"/><circle cx="9" cy="17" r="2.4"/>']];
  return '<div class="bottom-nav">'+items.map(function(it,i){
    return '<span class="'+(i===act?'act':'')+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">'+it[1]+'</svg>'+it[0]+'</span>';
  }).join("")+'</div>';
}
var chats=[
  ["Maxine","#FF795B","Kamu: tema Komiknya lucu banget","19.42","2",1],
  ["Fera","#A477F5","nanti kirim stickernya yaa","19.15","",0],
  ["Carissa","#4263EB","album fotonya udah aku simpan semua","18.57","",0],
  ["Bella","#24B88A","panggilan videonya jernih!","18.31","1",0],
  ["Fahira","#F2C94C","emoji-nya resmi Telegram, bukan Android","17.48","",0],
  ["Rara","#4263EB","Jazzy sama Ralyne juga mau tema Komik","17.02","",0],
  ["Heidi","#FF795B","ganti akun gampang banget sekarang","16.20","",0]
];
var stories=[["Maxine","#FF795B"],["Fera","#A477F5"],["Bella","#4263EB"],["Heidi","#24B88A"],["Sona","#F2C94C"]];
var scrList='<div class="scr on"><div class="scr-head"><img src="'+LOGO+'" alt=""><div><b>RansGram</b><small>Obrolan</small></div></div>'
  +'<div class="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>Cari Obrolan</div>'
  +'<div class="stories">'+stories.map(function(s){return '<div class="story"><i><b>'+ppSVG(s[0])+'</b></i>'+s[0]+'</div>';}).join("")+'</div>'
  +chats.map(function(c){return '<div class="chat-row'+(c[5]?' hot':'')+'">'+ava(c[0],c[1])
    +'<div class="tx"><b>'+c[0]+'</b><small>'+c[2]+'</small></div>'
    +'<div class="side">'+c[3]+(c[4]?'<br><span class="unread">'+c[4]+'</span>':'')+'</div></div>';}).join("")
  +nav(0)+'</div>';

var scrChat='<div class="scr"><div class="scr-head">'+ava("Maxine","#FF795B",38)
  +'<div><b style="font-size:16px">Maxine</b><small>online</small></div></div>'
  +'<div class="bub in">brooo tema Komik putih merah hitamnya cakep<small>19.40</small></div>'
  +'<div class="bub out"><div class="reply"><b>Maxine</b><br>tema Komiknya cakep</div>font Jepangnya juga nyatu ke tema<small>19.41 ✓✓</small></div>'
  +'<div class="bub in"><div class="album"><i style="background:#FF795B"></i><i style="background:#4263EB"></i><i style="background:#24B88A"></i><i style="background:#F2C94C"></i></div>albumnya bisa digeser, simpan semua sekaligus<small>19.42</small></div>'
  +'<div class="bub out">sticker juga bisa diatur ukurannya<small>19.42 ✓✓</small></div>'
  +'<div class="composer"><div class="box">Pesan</div><span class="send"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/></svg></span></div></div>';

var themes=[["Komik","font Jepang","#FF795B","#191924"],["Minecraft","pixel","#24B88A","#F2C94C"],
            ["GTA","Pricedown","#F2C94C","#FF795B"],["Roblox","Builder Sans","#4263EB","#A477F5"],
            ["Cewek Bunga Pink","kartun","#FF795B","#A477F5"],["Galaxy","arcade","#A477F5","#4263EB"]];
var scrTema='<div class="scr"><div class="scr-head"><img src="'+LOGO+'" alt=""><div><b>Tema Aplikasi</b><small>font ikut tema</small></div></div>'
  +'<div class="theme-grid">'+themes.map(function(t){
    return '<div class="theme-card"><b>'+t[0]+'</b><small>'+t[1]+'</small>'
      +'<div class="mini" style="background:#EFEEE7"></div><div class="mini2" style="background:'+t[2]+'"></div></div>';
  }).join("")+'</div>'
  +'<div class="toggle-row" style="margin-top:12px"><span class="ic" style="background:#A477F5"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="m5 19 5-5 3 3 3-3 3 3"/></svg></span><div><b>Ukuran Sticker</b><small>Pengaturan Obrolan</small></div></div>'
  +'<div class="slider"><i></i></div>'+nav(1)+'</div>';

var mods=[["Anti Hapus","pesan terhapus tetap terlihat","#FF795B",1],
          ["Ghost Mode","sembunyi online","#4263EB",1],
          ["Baca Tanpa Centang","intip tanpa ketahuan","#24B88A",1],
          ["Kunci PIN","aplikasi terkunci aman","#A477F5",0],
          ["Chat Rahasia","terenkripsi ujung ke ujung","#191924",1]];
var scrMod='<div class="scr"><div class="scr-head"><img src="'+LOGO+'" alt=""><div><b>Mod</b><small>fitur di tanganmu</small></div></div>'
  +mods.map(function(m){
    return '<div class="toggle-row"><span class="ic" style="background:'+m[2]+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.4"/><circle cx="9" cy="17" r="2.4"/></svg></span>'
      +'<div><b>'+m[0]+'</b><small>'+m[1]+'</small></div><span class="switch'+(m[3]?' on':'')+'"></span></div>';
  }).join("")+nav(3)+'</div>';

document.getElementById("phoneMain").innerHTML='<div class="screen"><span class="phone-clock" data-phone-clock aria-hidden="true">'+rgClockText()+'</span><div class="notch"></div>'
  +scrList+scrChat+scrTema+scrMod+'</div>';
rgClockTick(); /* mulai jadwal update jam fallback + layar 3D */

var NOTES=[
  "Semua obrolan satu daftar rapi — arsip, folder chat, semat, cerita, dan pencarian publik.",
  "Chat modern ala iOS — bubble membulat, reply jelas, album bisa digeser, format Bold dan Mono.",
  "Tema mengubah semuanya termasuk bubble dan font — wallpaper APK dan chat terpisah, ukuran sticker bisa diatur.",
  "Anti hapus, ghost mode, baca tanpa centang, kunci PIN — mod dikelompokkan rapi per jenis."
];
var screens=document.querySelectorAll("#phoneMain .scr");
var tabs=document.querySelectorAll(".tab");
var note=document.getElementById("tabNote");
var cur=0,timer=null;
function show(i){
  cur=i;
  screens.forEach(function(s,k){ s.classList.toggle("on",k===i); });
  tabs.forEach(function(t,k){ t.classList.toggle("on",k===i); t.setAttribute("aria-selected",k===i?"true":"false"); });
  note.textContent=NOTES[i];
  if(window.__rgScreen) window.__rgScreen(i);
}
function auto(){
  clearInterval(timer);
  if(window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  timer=setInterval(function(){ show((cur+1)%screens.length); },4200);
}
tabs.forEach(function(t){ t.addEventListener("click",function(){ show(+t.dataset.scr); auto(); }); });
show(0); auto();

/* HP 3D bisa digerakkan: drag mouse/sentuhan memutar HP, lepas = inertia + spring balik.
   touch-action:pan-y membuat scroll vertikal halaman tetap jalan; drag mendatar memutar HP. */
(function(){
  var zone=document.getElementById("phoneZone");
  var phone=zone.querySelector(".phone3d");
  var floor=zone.querySelector(".floor");
  var reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function base(){
    if(reduced) return {y:0,x:0,z:0};
    return window.innerWidth<=640 ? {y:-17,x:5,z:1} : {y:-23,x:7,z:2};
  }
  var B=base(), ry=B.y, rx=B.x;
  var dragging=false, pid=null, sx=0, sy=0, sry=0, srx=0;
  var vy=0, vx=0, lastT=0, lastY=0, lastX=0, raf=null, moved=false;
  function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
  function render(){
    var rz=B.z+(ry-B.y)*0.045;
    phone.style.transform="rotateY("+ry.toFixed(2)+"deg) rotateX("+rx.toFixed(2)+"deg) rotateZ("+rz.toFixed(2)+"deg)";
    if(floor) floor.style.transform="translateX("+(18+(ry-B.y)*1.1).toFixed(1)+"px) scaleX("+(1-Math.abs(ry-B.y)*0.0022).toFixed(3)+")";
  }
  function stopSpring(){ if(raf){ cancelAnimationFrame(raf); raf=null; } zone.classList.remove("springing"); }
  function spring(){
    stopSpring();
    if(reduced){ ry=B.y; rx=B.x; vy=vx=0; render(); return; }
    zone.classList.add("springing");
    var prev=performance.now();
    function step(now){
      var dt=Math.min(0.032,(now-prev)/1000); prev=now;
      var k=95, c=15; /* pegas lembut, sedikit inertia dari kecepatan lepas */
      vy+=(-k*(ry-B.y)-c*vy)*dt;
      vx+=(-k*(rx-B.x)-c*vx)*dt;
      ry+=vy*dt; rx+=vx*dt;
      ry=clamp(ry,-62,34); rx=clamp(rx,-20,30);
      render();
      if(Math.abs(ry-B.y)<0.05 && Math.abs(rx-B.x)<0.05 && Math.abs(vy)<1.2 && Math.abs(vx)<1.2){
        ry=B.y; rx=B.x; vy=vx=0; render(); raf=null; zone.classList.remove("springing"); return;
      }
      raf=requestAnimationFrame(step);
    }
    raf=requestAnimationFrame(step);
  }
  zone.addEventListener("pointerdown",function(e){
    if(zone.classList.contains("gl-on")) return;
    if(e.pointerType==="mouse" && e.button!==0) return;
    stopSpring();
    dragging=true; moved=false; pid=e.pointerId;
    sx=e.clientX; sy=e.clientY; sry=ry; srx=rx;
    lastT=performance.now(); lastY=ry; lastX=rx; vy=vx=0;
    zone.classList.add("dragging","touched");
    try{ zone.setPointerCapture(pid); }catch(_){}
  });
  zone.addEventListener("pointermove",function(e){
    if(!dragging || e.pointerId!==pid) return;
    var dx=e.clientX-sx, dy=e.clientY-sy;
    if(Math.abs(dx)+Math.abs(dy)>4) moved=true;
    ry=clamp(sry+dx*0.26,-62,34);
    rx=clamp(srx-dy*0.20,-20,30);
    var now=performance.now(), dt=(now-lastT)/1000;
    if(dt>0.008){
      vy=clamp((ry-lastY)/dt,-260,260);
      vx=clamp((rx-lastX)/dt,-200,200);
      lastT=now; lastY=ry; lastX=rx;
    }
    render();
  });
  function end(e){
    if(!dragging || (e && e.pointerId!==pid)) return;
    dragging=false; pid=null;
    zone.classList.remove("dragging");
    if(performance.now()-lastT>90){ vy=vx=0; } /* ditahan diam dulu = tanpa lemparan */
    spring();
  }
  zone.addEventListener("pointerup",end);
  zone.addEventListener("pointercancel",function(e){ vy=vx=0; end(e); });
  zone.addEventListener("dragstart",function(e){ e.preventDefault(); });
  zone.addEventListener("keydown",function(e){
    if(zone.classList.contains("gl-on")) return;
    var step=7, used=true;
    if(e.key==="ArrowLeft") ry=clamp(ry-step,-62,34);
    else if(e.key==="ArrowRight") ry=clamp(ry+step,-62,34);
    else if(e.key==="ArrowUp") rx=clamp(rx+step,-20,30);
    else if(e.key==="ArrowDown") rx=clamp(rx-step,-20,30);
    else used=false;
    if(used){ e.preventDefault(); stopSpring(); zone.classList.add("touched"); render(); }
  });
  zone.addEventListener("keyup",function(e){
    if(e.key.indexOf("Arrow")===0){ vy=vx=0; spring(); }
  });
  var rsz=null;
  window.addEventListener("resize",function(){
    clearTimeout(rsz);
    rsz=setTimeout(function(){ B=base(); if(!dragging){ vy=vx=0; spring(); } },160);
  });
})();

var ICONS={
 plane:'<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
 glass:'<rect x="3" y="5" width="18" height="14" rx="5"/><path d="M3 10h18"/>',
 smile:'<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/><circle cx="9" cy="9.5" r=".6" fill="currentColor"/><circle cx="15" cy="9.5" r=".6" fill="currentColor"/>',
 palette:'<circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1" fill="currentColor"/><circle cx="12" cy="7.5" r="1" fill="currentColor"/><circle cx="15.5" cy="10" r="1" fill="currentColor"/><path d="M12 21c-1.2-2 .6-3.4 2.4-3.6C17 17.1 21 15.9 21 12"/>',
 phone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.13.96.36 1.9.7 2.8a2 2 0 0 1-.45 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.25a2 2 0 0 1 2.1-.45c.9.34 1.84.57 2.8.7A2 2 0 0 1 22 16.9z"/>',
 lock:'<rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 5.2a3.5 3.5 0 0 1 0 5.9M18.5 14.3a6.5 6.5 0 0 1 3 5.7"/>',
 shield:'<path d="M12 3 5 5.8v5.4c0 4.6 3 7.8 7 9.8 4-2 7-5.2 7-9.8V5.8z"/><path d="m9 11.6 2.2 2.2L15.4 9.6"/>',
 image:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="m5 19 5-5 3 3 3-3 3 3"/>',
 sticker:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8z"/><path d="M14 3v6a2 2 0 0 0 2 2h4"/><path d="M9 14.5a3.5 3.5 0 0 0 6 0"/>',
 layers:'<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
 drop:'<path d="M12 3.5s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10.5 12 3.5 12 3.5z"/>',
 type:'<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
 bell:'<path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/>',
 eye:'<path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z"/><circle cx="12" cy="12" r="3"/>',
 grid:'<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>'
};
var FEATS=[
 ["plane","Akun Telegram Asli","Login pakai nomor Telegram kamu sendiri, chat dan kontak ikut semua."],
 ["glass","Tampilan iOS Liquid Glass","Navigasi kaca melayang, header transparan, bubble membulat modern."],
 ["smile","Emoji Resmi Telegram","Emoji lengkap gaya Telegram resmi, bukan emoji Android."],
 ["palette","Tema + Font Nyatu","Minecraft, GTA Pricedown, Roblox, Komik font Jepang, dan lainnya."],
 ["phone","Panggilan Suara & Video","Telepon langsung dari chat, lengkap dengan kontrol panggilan."],
 ["lock","Chat Rahasia","Terenkripsi ujung ke ujung, timer hapus otomatis bisa diatur."],
 ["users","Multi Akun Gampang","Tambah dan ganti akun langsung dari Pengaturan."],
 ["shield","Anti Hapus & Ghost","Pesan terhapus tetap terlihat, online bisa disembunyikan."],
 ["image","Album Geser + Simpan Semua","Kirim banyak foto/video, geser albumnya, download sekaligus."],
 ["sticker","Ukuran Sticker Diatur","Kecil sampai besar, diatur di Pengaturan Obrolan."],
 ["layers","Wallpaper Terpisah","Wallpaper APK dan wallpaper chat sendiri-sendiri, foto atau video."],
 ["drop","Warna Sesukamu","Warna bubble, link, dan teks bisa dipilih atau dibuat sendiri."],
 ["type","Format Bold & Mono","Pilih teks lalu format — Bold, Italic, Mono, Spoiler, dan lainnya."],
 ["bell","Notif Tetap Muncul","Pesan masuk tetap bunyi walau aplikasi ditutup."],
 ["eye","Intip Chat","Tekan lama untuk preview setengah layar, tanpa centang biru."],
 ["grid","Fitur Telegram Lengkap","Folder, cerita, reaksi, bot inline, proxy, dan masih banyak lagi."]
];
/* Sisi gelap + warna bayangan untuk extrude ikon 3D, sepasang tiap warna muka */
var ICON_DARK=["#2B44B8","#D94F2E","#7E55D6","#178A67","#C99A1F"];
var ICON_SHADOW=["rgba(66,99,235,.45)","rgba(255,121,91,.45)","rgba(164,119,245,.48)","rgba(36,184,138,.42)","rgba(242,201,76,.55)"];
document.getElementById("featGrid").innerHTML=FEATS.map(function(f,i){
  var k=i%COLORS.length;
  return '<article class="feat reveal"><span class="ic" aria-hidden="true" style="--c:'+COLORS[k]+';--cd:'+ICON_DARK[k]+';--cs:'+ICON_SHADOW[k]+'">'
    +'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">'+ICONS[f[0]]+'</svg></span>'
    +'<h3>'+f[1]+'</h3><p>'+f[2]+'</p></article>';
}).join("");
var io=new IntersectionObserver(function(es){
  es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target); } });
},{threshold:.12});
document.querySelectorAll(".reveal").forEach(function(el){ io.observe(el); });

/* iPhone 18 Pro 3D prosedural (Three.js) — bukan file model resmi Apple.
   Drag memutar 360°, layar = canvas UI RansGram, tab mengganti layar.
   Bila CDN/WebGL gagal, mockup CSS lama tetap tampil (fallback). */
(function(){
  var zone=document.getElementById("phoneZone");
  var wrap=document.getElementById("phoneGL");
  if(!zone||!wrap||typeof THREE==="undefined") return;
  var reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var renderer;
  try{
    renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:"low-power"});
  }catch(e){ return; }
  if(!renderer||!renderer.getContext()) return;

  /* ---------- Layar: canvas UI RansGram ---------- */
  var cv=document.createElement("canvas"); cv.width=540; cv.height=1110;
  var g=cv.getContext("2d");
  var PEOPLE=[
    ["Maxine","online","#A477F5","M","#3B2A20"],
    ["Fera","terakhir dilihat baru saja","#FF795B","F","#241A16"],
    ["Carissa","online","#4263EB","C","#4A2C1A"],
    ["Bella","terakhir dilihat 5 menit lalu","#24B88A","B","#2A1D16"],
    ["Fahira","online","#F2C94C","F","#33231A"],
    ["Rara","terakhir dilihat 1 jam lalu","#E85D9E","R","#241A16"],
    ["Heidi","online","#5B8DEF","H","#5A3A22"],
    ["Sona","terakhir dilihat kemarin","#7C6BD9","S","#2E2018"]
  ];
  function rr(x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
  function pp(cx,cy,r,p){
    g.save();g.beginPath();g.arc(cx,cy,r,0,7);g.clip();
    g.fillStyle=p[2];g.fillRect(cx-r,cy-r,r*2,r*2);
    g.fillStyle=p[4];g.beginPath();g.arc(cx,cy-r*0.28,r*0.72,Math.PI,0);g.fill();
    g.fillRect(cx-r*0.72,cy-r*0.28,r*0.34,r*1.1);g.fillRect(cx+r*0.38,cy-r*0.28,r*0.34,r*1.1);
    g.fillStyle="#F6CFA9";g.beginPath();g.arc(cx,cy-r*0.12,r*0.46,0,7);g.fill();
    g.fillStyle=p[4];g.beginPath();g.arc(cx,cy-r*0.34,r*0.5,Math.PI*1.02,Math.PI*1.98);g.fill();
    g.fillStyle="#B4658F";g.beginPath();g.arc(cx,cy+r*0.92,r*0.62,Math.PI,0);g.fill();
    g.restore();
    g.fillStyle="rgba(255,255,255,.92)";g.beginPath();g.arc(cx+r*0.62,cy+r*0.62,r*0.34,0,7);g.fill();
    g.fillStyle="#191924";g.font="800 "+Math.round(r*0.42)+"px 'DM Sans',sans-serif";
    g.textAlign="center";g.textBaseline="middle";g.fillText(p[3],cx+r*0.62,cy+r*0.64);
  }
  function statusBar(){
    g.fillStyle="#191924";g.font="800 25px 'DM Sans',sans-serif";g.textAlign="left";g.textBaseline="middle";
    g.fillText(window.__rgClockText?window.__rgClockText():"--.--",42,44);
    g.fillStyle="#191924";rr(196,26,148,38,19);g.fill();
    g.fillStyle="#2E2E3A";g.beginPath();g.arc(312,45,9,0,7);g.fill();
    g.strokeStyle="#191924";g.lineWidth=3;rr(452,32,52,26,8);g.stroke();
    g.fillStyle="#191924";rr(457,37,36,16,4);g.fill();
  }
  function bottomNav(act){
    var items=["Obrolan","Pengaturan","Profil","Mod"];
    g.fillStyle="rgba(255,255,255,.94)";rr(28,1006,484,76,38);g.fill();
    g.strokeStyle="#E4E1D6";g.lineWidth=2;rr(28,1006,484,76,38);g.stroke();
    items.forEach(function(t,i){
      var x=88+i*122;
      if(i===act){g.fillStyle="#4263EB";rr(x-52,1020,104,48,24);g.fill();g.fillStyle="#fff";}
      else g.fillStyle="#6E6E7C";
      g.font="800 19px 'DM Sans',sans-serif";g.textAlign="center";g.textBaseline="middle";
      g.fillText(t,x,1045);
    });
  }
  function head(title,sub){
    g.fillStyle="#191924";g.font="800 40px 'Bricolage Grotesque','DM Sans',sans-serif";
    g.textAlign="left";g.textBaseline="middle";g.fillText(title,38,118);
    if(sub){g.fillStyle="#6E6E7C";g.font="700 22px 'DM Sans',sans-serif";g.fillText(sub,38,156);}
  }
  var currentScreen=0;
  function drawScreen(i){
    currentScreen=i;
    g.fillStyle="#FBFAF7";g.fillRect(0,0,540,1110);
    statusBar();
    if(i===0){
      head("RansGram","Obrolan");
      g.fillStyle="#EFEEE7";rr(34,182,472,58,29);g.fill();
      g.fillStyle="#6E6E7C";g.font="600 23px 'DM Sans',sans-serif";g.textAlign="left";
      g.fillText("Cari Obrolan",76,212);
      PEOPLE.slice(0,5).forEach(function(p,k){pp(82+k*96,300,36,p);
        g.fillStyle="#6E6E7C";g.font="700 18px 'DM Sans',sans-serif";g.textAlign="center";
        g.fillText(p[0],82+k*96,356);});
      var msgs=["tema komiknya lucu banget","gas, kirim albumnya ya","emoji telegram resmi nih","nanti video call yaa","stickernya bisa digedein","wallpaper chatnya beda","notif tetap masuk kok","font jepangnya bagus"];
      PEOPLE.forEach(function(p,k){
        var y=408+k*74;
        if(k===0){g.fillStyle="#EEF1FE";rr(24,y-34,492,70,22);g.fill();}
        pp(70,y,27,p);
        g.fillStyle="#191924";g.font="800 25px 'DM Sans',sans-serif";g.textAlign="left";
        g.fillText(p[0],116,y-13);
        g.fillStyle="#6E6E7C";g.font="600 21px 'DM Sans',sans-serif";
        g.fillText(msgs[k],116,y+17);
        g.font="700 18px 'DM Sans',sans-serif";g.textAlign="right";g.fillText("09.4"+k,500,y-13);
        if(k<2){g.fillStyle="#4263EB";g.beginPath();g.arc(484,y+16,15,0,7);g.fill();
          g.fillStyle="#fff";g.font="800 17px 'DM Sans',sans-serif";g.textAlign="center";g.fillText(k+2,484,y+17);}
      });
      bottomNav(0);
    }else if(i===1){
      pp(70,124,30,PEOPLE[0]);
      g.fillStyle="#191924";g.font="800 31px 'DM Sans',sans-serif";g.textAlign="left";
      g.fillText("Maxine",118,112);
      g.fillStyle="#6E6E7C";g.font="700 21px 'DM Sans',sans-serif";g.fillText("online",118,144);
      g.fillStyle="#F3EFE4";g.fillRect(0,182,540,824);
      function bub(txt,y,out,w){
        g.fillStyle=out?"#4263EB":"#FFFFFF";rr(out?540-34-w:34,y,w,86,26);g.fill();
        g.fillStyle=out?"#fff":"#191924";g.font="600 24px 'DM Sans',sans-serif";g.textAlign="left";
        txt.forEach(function(t,k){g.fillText(t,(out?540-34-w:34)+24,y+32+k*32);});
      }
      bub(["haii, RansGram-nya","udah jadi nih"],220,false,300);
      bub(["wah temanya bisa","ganti-ganti ya"],340,true,300);
      bub(["bisa dong, ada Komik","font Jepang juga"],460,false,330);
      var cols=["#A477F5","#FF795B","#4263EB","#24B88A"];
      cols.forEach(function(c,k){g.fillStyle=c;rr(58+(k%2)*176,590+Math.floor(k/2)*118,168,110,18);g.fill();});
      bub(["albumnya bisa digeser","terus Simpan Semua"],852,true,340);
      g.fillStyle="#fff";rr(28,1018,404,62,31);g.fill();
      g.strokeStyle="#E4E1D6";g.lineWidth=2;rr(28,1018,404,62,31);g.stroke();
      g.fillStyle="#6E6E7C";g.font="600 23px 'DM Sans',sans-serif";g.textAlign="left";g.fillText("Pesan",58,1050);
      g.fillStyle="#4263EB";g.beginPath();g.arc(478,1049,33,0,7);g.fill();
      g.fillStyle="#fff";g.font="800 28px 'DM Sans',sans-serif";g.textAlign="center";g.fillText("➤",478,1050);
    }else if(i===2){
      head("Tema Aplikasi","semua ikut berubah");
      var themes=[["Komik","putih · merah · hitam","#D92B2B"],["Minecraft","pixel hijau","#24B88A"],
        ["GTA","Pricedown","#F2C94C"],["Roblox","Builder Sans","#4263EB"],
        ["Cewek Bunga","pink lembut","#E85D9E"],["Galaxy","ungu bintang","#A477F5"]];
      themes.forEach(function(t,k){
        var x=34+(k%2)*246,y=196+Math.floor(k/2)*196;
        g.fillStyle="#fff";rr(x,y,228,176,28);g.fill();
        g.strokeStyle="#E4E1D6";g.lineWidth=2;rr(x,y,228,176,28);g.stroke();
        g.fillStyle="#191924";g.font="800 27px 'DM Sans',sans-serif";g.textAlign="left";
        g.fillText(t[0],x+22,y+42);
        g.fillStyle="#6E6E7C";g.font="700 19px 'DM Sans',sans-serif";g.fillText(t[1],x+22,y+74);
        g.fillStyle="#EFEEE7";rr(x+22,y+102,120,26,13);g.fill();
        g.fillStyle=t[2];rr(x+92,y+136,114,26,13);g.fill();
      });
      g.fillStyle="#fff";rr(34,800,472,104,28);g.fill();
      g.strokeStyle="#E4E1D6";rr(34,800,472,104,28);g.stroke();
      g.fillStyle="#191924";g.font="800 26px 'DM Sans',sans-serif";g.textAlign="left";
      g.fillText("Ukuran Sticker",60,838);
      g.fillStyle="#6E6E7C";g.font="700 20px 'DM Sans',sans-serif";g.fillText("Pengaturan Obrolan",60,870);
      g.fillStyle="#E6E3DA";rr(60,884,420,10,5);g.fill();
      g.fillStyle="#A477F5";rr(60,884,286,10,5);g.fill();
      g.fillStyle="#fff";g.beginPath();g.arc(346,889,17,0,7);g.fill();
      g.strokeStyle="#CFCABB";g.stroke();
      bottomNav(1);
    }else{
      head("Mod","fitur di tanganmu");
      var mods=[["Anti Hapus","pesan terhapus tetap terlihat","#FF795B",1],
        ["Ghost Mode","sembunyi online","#4263EB",1],
        ["Baca Tanpa Centang","intip tanpa ketahuan","#24B88A",1],
        ["Kunci PIN","aplikasi terkunci aman","#A477F5",0],
        ["Chat Rahasia","terenkripsi ujung ke ujung","#191924",1],
        ["Multi Akun","ganti akun gampang","#E85D9E",1]];
      mods.forEach(function(m,k){
        var y=196+k*118;
        g.fillStyle="#fff";rr(34,y,472,100,28);g.fill();
        g.strokeStyle="#E4E1D6";g.lineWidth=2;rr(34,y,472,100,28);g.stroke();
        g.fillStyle=m[2];rr(56,y+22,56,56,18);g.fill();
        g.fillStyle="#191924";g.font="800 26px 'DM Sans',sans-serif";g.textAlign="left";
        g.fillText(m[0],136,y+42);
        g.fillStyle="#6E6E7C";g.font="600 20px 'DM Sans',sans-serif";g.fillText(m[1],136,y+72);
        g.fillStyle=m[3]?"#24B88A":"#DDDAD0";rr(420,y+34,62,34,17);g.fill();
        g.fillStyle="#fff";g.beginPath();g.arc(m[3]?465:437,y+51,13,0,7);g.fill();
      });
      bottomNav(3);
    }
    if(tex) tex.needsUpdate=true;
  }

  /* ---------- Model iPhone 18 Pro prosedural ---------- */
  var scene=new THREE.Scene();
  var camera=new THREE.PerspectiveCamera(34,1,0.1,100);
  camera.position.set(0,0.15,11.4);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  wrap.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0xffffff,0.85));
  var key=new THREE.DirectionalLight(0xffffff,1.6); key.position.set(4,6,7); scene.add(key);
  var rim=new THREE.DirectionalLight(0xA477F5,1.1); rim.position.set(-6,2,-5); scene.add(rim);
  var fill=new THREE.PointLight(0xFF795B,0.55,30); fill.position.set(-5,-4,6); scene.add(fill);

  function roundedShape(w,h,r){
    var s=new THREE.Shape(),x=-w/2,y=-h/2;
    s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);
    s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);
    s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
    return s;
  }
  var phone=new THREE.Group(); scene.add(phone);
  var W=3.02,H=6.2,D=0.34;
  var titanium=new THREE.MeshStandardMaterial({color:0x8E7CC3,metalness:0.88,roughness:0.32});
  var bodyGeo=new THREE.ExtrudeGeometry(roundedShape(W,H,0.46),
    {depth:D-0.1,bevelEnabled:true,bevelThickness:0.05,bevelSize:0.045,bevelSegments:4,curveSegments:24});
  bodyGeo.translate(0,0,-(D-0.1)/2);
  phone.add(new THREE.Mesh(bodyGeo,titanium));

  var tex=new THREE.CanvasTexture(cv);
  tex.anisotropy=8; if(THREE.SRGBColorSpace) tex.colorSpace=THREE.SRGBColorSpace;
  drawScreen(0);
  var screen=new THREE.Mesh(
    new THREE.ShapeGeometry(roundedShape(W-0.17,H-0.17,0.4),24),
    new THREE.MeshBasicMaterial({map:tex}));
  /* ShapeGeometry UVs are in shape coords; remap to 0..1 */
  (function(){
    var uv=screen.geometry.attributes.uv,pos=screen.geometry.attributes.position;
    for(var i=0;i<uv.count;i++){
      uv.setXY(i,(pos.getX(i)+(W-0.17)/2)/(W-0.17),(pos.getY(i)+(H-0.17)/2)/(H-0.17));
    }
    uv.needsUpdate=true;
  })();
  screen.position.z=D/2+0.012; phone.add(screen);

  var back=new THREE.Mesh(
    new THREE.ShapeGeometry(roundedShape(W-0.1,H-0.1,0.43),24),
    new THREE.MeshStandardMaterial({color:0x6D5BA8,metalness:0.55,roughness:0.42,side:THREE.DoubleSide}));
  back.position.z=-D/2-0.006; back.rotation.y=Math.PI; phone.add(back);

  /* camera plateau + 3 lensa */
  var plateau=new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedShape(1.34,1.34,0.34),
      {depth:0.1,bevelEnabled:true,bevelThickness:0.03,bevelSize:0.03,bevelSegments:3,curveSegments:20}),
    new THREE.MeshStandardMaterial({color:0x7D6BB5,metalness:0.8,roughness:0.35}));
  plateau.rotation.y=Math.PI;
  plateau.position.set(-0.72,2.28,-D/2+0.02);
  phone.add(plateau);
  var lensRing=new THREE.MeshStandardMaterial({color:0xD9D2E8,metalness:0.95,roughness:0.22});
  var lensGlass=new THREE.MeshStandardMaterial({color:0x10131F,metalness:0.4,roughness:0.12});
  var lensCore=new THREE.MeshStandardMaterial({color:0x274B8F,metalness:0.3,roughness:0.08,emissive:0x0A1E44});
  [[-1.02,2.62],[-1.02,1.94],[-0.4,2.28]].forEach(function(p){
    var ring=new THREE.Mesh(new THREE.CylinderGeometry(0.27,0.27,0.12,40),lensRing);
    ring.rotation.x=Math.PI/2; ring.position.set(p[0],p[1],-D/2-0.13); phone.add(ring);
    var glass=new THREE.Mesh(new THREE.CylinderGeometry(0.21,0.21,0.13,40),lensGlass);
    glass.rotation.x=Math.PI/2; glass.position.set(p[0],p[1],-D/2-0.14); phone.add(glass);
    var core=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.1,0.14,32),lensCore);
    core.rotation.x=Math.PI/2; core.position.set(p[0],p[1],-D/2-0.145); phone.add(core);
  });
  var flash=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.09,0.06,24),
    new THREE.MeshStandardMaterial({color:0xFFF2C4,emissive:0x665511,roughness:0.4}));
  flash.rotation.x=Math.PI/2; flash.position.set(-0.38,2.72,-D/2-0.1); phone.add(flash);
  var lidar=new THREE.Mesh(new THREE.CylinderGeometry(0.075,0.075,0.06,24),lensGlass);
  lidar.rotation.x=Math.PI/2; lidar.position.set(-0.38,1.86,-D/2-0.1); phone.add(lidar);

  /* logo RansGram di punggung (canvas kecil, bukan logo Apple) */
  var lc=document.createElement("canvas"); lc.width=lc.height=256;
  var lg=lc.getContext("2d");
  lg.fillStyle="rgba(255,255,255,.92)"; lg.beginPath(); lg.arc(128,128,104,0,7); lg.fill();
  lg.fillStyle="#A477F5"; lg.beginPath(); lg.arc(128,128,88,0,7); lg.fill();
  lg.fillStyle="#fff"; lg.beginPath();
  lg.moveTo(196,70); lg.lineTo(72,122); lg.lineTo(116,140); lg.lineTo(128,188); lg.lineTo(152,146); lg.lineTo(196,70); lg.fill();
  var logoTex=new THREE.CanvasTexture(lc);
  var logo=new THREE.Mesh(new THREE.CircleGeometry(0.42,40),
    new THREE.MeshBasicMaterial({map:logoTex,transparent:true}));
  logo.position.set(0,0.35,-D/2-0.014); logo.rotation.y=Math.PI; phone.add(logo);

  /* tombol samping, USB-C, speaker */
  var btnMat=new THREE.MeshStandardMaterial({color:0x7D6BB5,metalness:0.9,roughness:0.3});
  [[-W/2-0.025,1.55,0.5],[-W/2-0.025,0.92,0.34],[-W/2-0.025,0.5,0.34],[W/2+0.025,1.25,0.72]].forEach(function(b){
    var m=new THREE.Mesh(new THREE.BoxGeometry(0.05,b[2],0.14),btnMat);
    m.position.set(b[0],b[1],0); phone.add(m);
  });
  var port=new THREE.Mesh(new THREE.BoxGeometry(0.52,0.05,0.16),
    new THREE.MeshStandardMaterial({color:0x191924,roughness:0.6}));
  port.position.set(0,-H/2-0.01,0); phone.add(port);
  for(var si=0;si<6;si++){
    [-1,1].forEach(function(side){
      var hole=new THREE.Mesh(new THREE.CylinderGeometry(0.028,0.028,0.05,12),
        new THREE.MeshStandardMaterial({color:0x2A2A35,roughness:0.7}));
      hole.position.set(side*(0.62+si*0.13),-H/2-0.01,0); phone.add(hole);
    });
  }

  /* ---------- Putar 360°: drag + inertia + spring ke depan terdekat ---------- */
  var BASE_Y=-0.42, BASE_X=0.1;
  var ry=BASE_Y, rx=BASE_X, vy=0, vx=0;
  var dragging=false,pid=null,sx=0,sy=0,sry=0,srx=0,lastT=0,lastRy=0,lastRx=0;
  var visible=true, raf=null, prev=performance.now(), idleT=0;
  function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
  function size(){
    var w=wrap.clientWidth||340, h=wrap.clientHeight||620;
    renderer.setSize(w,h,false);
    camera.aspect=w/h; camera.updateProjectionMatrix();
  }
  function frame(now){
    raf=requestAnimationFrame(frame);
    var dt=Math.min(0.05,(now-prev)/1000); prev=now;
    if(!visible) return;
    if(!dragging){
      if(Math.abs(vy)>0.02||Math.abs(vx)>0.02){
        ry+=vy*dt; rx=clamp(rx+vx*dt,-0.5,0.55);
        var decay=reduced?Math.pow(0.001,dt):Math.pow(0.12,dt);
        vy*=decay; vx*=decay;
        if(Math.abs(vy)<=0.35){ /* inertia habis: spring halus ke muka terdekat */
          var target=BASE_Y+Math.round((ry-BASE_Y)/(Math.PI*2))*Math.PI*2;
          vy+=(-26*(ry-target)-7.5*vy)*dt;
          vx+=(-26*(rx-BASE_X)-7.5*vx)*dt;
          ry+=vy*dt; rx+=vx*dt;
          if(Math.abs(ry-target)<0.002&&Math.abs(vy)<0.02){ry=target;vy=0;}
          if(Math.abs(rx-BASE_X)<0.002&&Math.abs(vx)<0.02){rx=BASE_X;vx=0;}
        }
      }else if(!reduced){
        idleT+=dt;
        phone.position.y=Math.sin(idleT*1.15)*0.07;
      }
    }
    phone.rotation.y=ry; phone.rotation.x=rx;
    phone.rotation.z=(reduced?0:0.035)+Math.sin(ry)*0.012;
    renderer.render(scene,camera);
  }
  zone.addEventListener("pointerdown",function(e){
    if(e.pointerType==="mouse"&&e.button!==0) return;
    dragging=true; pid=e.pointerId; sx=e.clientX; sy=e.clientY; sry=ry; srx=rx;
    vy=vx=0; lastT=performance.now(); lastRy=ry; lastRx=rx;
    zone.classList.add("dragging","touched");
    try{zone.setPointerCapture(pid);}catch(_){}
  });
  zone.addEventListener("pointermove",function(e){
    if(!dragging||e.pointerId!==pid) return;
    ry=sry+(e.clientX-sx)*0.011;               /* bebas 360°, tanpa clamp */
    rx=clamp(srx+(e.clientY-sy)*0.006,-0.5,0.55);
    var now=performance.now(),dt=(now-lastT)/1000;
    if(dt>0.008){
      vy=clamp((ry-lastRy)/dt,-9,9);
      vx=clamp((rx-lastRx)/dt,-4,4);
      lastT=now; lastRy=ry; lastRx=rx;
    }
  });
  function end(e){
    if(!dragging||(e&&e.pointerId!==pid)) return;
    dragging=false; pid=null; zone.classList.remove("dragging");
    if(performance.now()-lastT>90) vy=vx=0;
    if(reduced) vy=clamp(vy,-1.2,1.2);
  }
  zone.addEventListener("pointerup",end);
  zone.addEventListener("pointercancel",function(e){vy=vx=0;end(e);});
  zone.addEventListener("keydown",function(e){
    if(e.key==="ArrowLeft"){ry-=0.35;vy=0;e.preventDefault();}
    else if(e.key==="ArrowRight"){ry+=0.35;vy=0;e.preventDefault();}
    else if(e.key==="ArrowUp"){rx=clamp(rx-0.12,-0.5,0.55);e.preventDefault();}
    else if(e.key==="ArrowDown"){rx=clamp(rx+0.12,-0.5,0.55);e.preventDefault();}
  });

  window.__rgScreen=function(i){ drawScreen(i); };
  /* menit berganti: gambar ulang layar aktif biar jam status bar ikut hidup */
  window.addEventListener("rg-clock",function(){ drawScreen(currentScreen); });

  size();
  if(window.ResizeObserver) new ResizeObserver(size).observe(wrap);
  window.addEventListener("resize",size);
  if(window.IntersectionObserver){
    new IntersectionObserver(function(es){visible=es[0].isIntersecting;},{threshold:0.02}).observe(zone);
  }
  zone.classList.add("gl-on");
  zone.setAttribute("aria-label","iPhone 18 Pro 3D RansGram, geser untuk memutar 360 derajat");
  phone.rotation.y=ry; phone.rotation.x=rx;
  renderer.render(scene,camera);
  raf=requestAnimationFrame(frame);
})();
