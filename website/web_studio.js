function playDin(){if(!st.soundNotify)return;try{const a=new(window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator(),g=a.createGain();o.type="sine";o.frequency.setValueAtTime(880,a.currentTime);o.frequency.exponentialRampToValueAtTime(1320,a.currentTime+0.12);g.gain.setValueAtTime(0.18,a.currentTime);g.gain.exponentialRampToValueAtTime(0.001,a.currentTime+0.45);o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+0.45);}catch(e){}}
let curMode = "hub", desktopOnline = location.protocol === "file:";
const API_URL = "http://localhost:8765";
const GROQ_CHAT = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODS = "https://api.groq.com/openai/v1/models";

const defSet = {
  apiKey: "", model: "Llama 3.3 70B", folder: "Desktop", askFilePerm: true,
  askCmdPerm: true, antiDelete: true, keepalive: true, language: "Auto-rileva",
  comments: "Solo punti chiave", style: "Moderno e Pulito", autoTerminal: true,
  operatorDetail: "Passo-passo", autoFix: true, creativity: "Bilanciato",
  bgIntensity: "Normale", logoSpeed: "Normale", soundNotify: false, responseLength: "Normale (Bilanciata)"
};
let st = { ...defSet, ...JSON.parse(localStorage.getItem("scriptai_set") || "{}") }; if(!localStorage.getItem("sound_init_v2")){st.soundNotify=false;localStorage.setItem("sound_init_v2","1");saveSt();}

function saveSt() {
  localStorage.setItem("scriptai_set", JSON.stringify(st));
  const l = document.getElementById("logo-spin");
  const sp = { Lenta: "12s", Normale: "6s", Rapida: "3s" };
  if (l) l.style.setProperty("--idle-speed", sp[st.logoSpeed] || "6s");
}

function fmtMd(t) {
  return t
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/^###\s+(.*)$/gm, "<h4 style='color:var(--accent);margin:6px 0'>$1</h4>")
    .replace(/^##\s+(.*)$/gm, "<h3 style='color:var(--accent);margin:8px 0'>$1</h3>")
    .replace(/^#\s+(.*)$/gm, "<h2 style='color:var(--accent);margin:10px 0'>$1</h2>")
    .replace(/\*\*(.*?)\*\*/g, "<b>$1</b>");
}

function sw(m) {
  curMode = m;
  document.body.setAttribute("data-theme", m);
  ["creator", "writer", "operator"].forEach(k => {
    const d = document.getElementById("dot-" + k);
    if (d) d.className = "status-dot" + (k === m ? " active" : "");
  });
  document.querySelectorAll(".mode-btn").forEach(b => b.classList.toggle("active", b.getAttribute("data-mode") === m));
  document.querySelectorAll(".view-panel").forEach(p => p.classList.toggle("active", p.id === "view-" + m));
}

async function askAI(m, ov) {
  const inp = document.getElementById("input-" + m);
  const q = (ov !== undefined ? ov : (inp ? inp.value : "")).trim();
  if (!q) return;
  if (inp && ov === undefined) inp.value = "";
  addMsg(m, "user", q);
  if (!st.apiKey) { addMsg(m, "ai", "Inserisci la tua API Key Groq nelle Impostazioni."); return; }

  document.getElementById("logo-spin")?.classList.add("thinking");
  let cm="openai/gpt-oss-120b";try{const mr=await fetch(GROQ_MODS,{headers:{Authorization:"Bearer "+st.apiKey.trim()}});const md=await mr.json();if(md.data){const valid=md.data.map(x=>x.id).filter(i=>!/orpheus|whisper|guard|tts|playai|distil|compound/i.test(i));if(valid.length)cm=valid[0];}}catch(e){}

  const sys = m === "creator"
    ? "Sei Creatore di ScriptAI. Scrivi SOLO il prompt tecnico diretto (usa # per titoli e ** per grassetto), zero frasi introduttive."
    : m === "writer"
    ? "Sei Scrittore di ScriptAI. Rispondi SOLO con codice puro completo e funzionante senza chiacchiere. Se e un sito web o gioco browser, metti TUTTO (HTML, CSS dentro <style> e JS dentro <script>) in UN UNICO file HTML completo, MAI dividere in file separati."
    : "Sei Operatore di ScriptAI. Spiega comandi e risolvi errori.";

  try {
    const r = await fetch(GROQ_CHAT, {
      method: "POST",
      headers: { Authorization: "Bearer " + st.apiKey.trim(), "Content-Type": "application/json" },
      body: JSON.stringify({ model: cm, messages: [{ role: "system", content: sys }, { role: "user", content: q }], temperature: m === "writer" ? 0.2 : 0.5, max_tokens: 4096})
    });
    const d = await r.json();
    if (d.error) throw new Error(d.error.message);
    addMsg(m, "ai", ((((d.choices[0].message.content || d.choices[0].message.reasoning || "Nessun testo generato")||d.choices[0].message.reasoning||"Errore risposta vuota")||d.choices[0].message.reasoning||"")||d.choices[0].message.reasoning||""));playDin();
    const nxt = m === "creator" ? "writer" : m === "writer" ? "operator" : "";
    if (nxt && st.keepalive) {
      const nd = document.getElementById("dot-" + nxt);
      if (nd) nd.className = "status-dot prewarmed";
    }
  } catch (e) {
    addMsg(m, "ai", "Errore: " + e.message);
  } finally {
    document.getElementById("logo-spin")?.classList.remove("thinking");
  }
}

function codeInfo(c) {
  const l = c.toLowerCase();
  if (l.includes("import ") && l.includes("def ")) return { ext: "py", cmd: "py main.py", lang: "Python" };
  if (l.includes("interface ") || l.includes(": string")) return { ext: "ts", cmd: "npx ts-node index.ts", lang: "TypeScript" };
  if(l.includes("<html")||l.includes("document."))return{ext:"html",cmd:"start chrome %CD%\/main.html",lang:"HTML/JS"};
  if (l.includes("#include")) return { ext: "cpp", cmd: "g++ main.cpp -o app && app.exe", lang: "C++" };
  return { ext: "js", cmd: "node index.js", lang: "JavaScript" };
}

function addMsg(m, role, txt) {
  const b = document.getElementById("chat-" + m);
  if (!b) return;
  const d = document.createElement("div");
  d.className = "msg " + role;

  if (role === "ai" && (m === "writer" || m === "creator")) {
    const p = document.createElement(m === "writer" ? "pre" : "div");
    if (m === "writer") p.textContent = txt; else p.innerHTML = fmtMd(txt);
    d.appendChild(p);

    const ac = document.createElement("div");
    ac.className = "msg-actions";
    const cb = document.createElement("button");
    cb.className = "action-chip";
    cb.textContent = "Copia";
    cb.onclick = () => { navigator.clipboard.writeText(txt); cb.textContent = "Copiato!"; };

    const nb = document.createElement("button");
    nb.className = "action-chip primary";
    nb.textContent = m === "creator" ? "Passa a Scrittore" : "Invia a Operatore";
    nb.onclick = () => {
      if (m === "creator") {
        const clean = txt.replace(/^(Ecco|Certamente|Prompt).*?:\s*/i, "").trim();
        sw("writer");
        askAI("writer", clean);
      } else {
        const inf = codeInfo(txt), fn = "main." + inf.ext;
        sw("operator");
        document.getElementById("op-terminal-drawer")?.classList.add("open");
        const lg = document.getElementById("op-terminal-logs");
        if (lg) lg.innerHTML += `<div>[OP] ${inf.lang} -> ${fn}</div><div>[CMD] ${inf.cmd}</div>`;
        fetch(`${API_URL}/api/create-file`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ folder_choice: st.folder, project_name: "Progetto_ScriptAI", filename: fn, content: txt.replace(/```[a-z]*\n?/gi, "").replace(/```/g, "") })
        })
          .then(r => r.json())
          .then(res => addMsg("operator", "ai", `# File Creato\n**Percorso:** ${res.path}\n**Comando di avvio:** ${inf.cmd}`))
          .catch(() => addMsg("operator", "ai", `# Codice Pronto (${inf.lang})\n**File:** ${fn}\n**Comando di avvio:** ${inf.cmd}`));
      }
    };
    ac.append(cb, nb);
    d.appendChild(ac);
  } else {
    if (role === "ai") d.innerHTML = fmtMd(txt); else d.textContent = txt;
  }
  b.appendChild(d);
  b.scrollTop = b.scrollHeight;
}

addEventListener("DOMContentLoaded", () => {
  saveSt();
  if (typeof initBg === "function") initBg();
  setInterval(() => {
    const cl = document.getElementById("hud-clock");
    if (cl) cl.textContent = new Date().toLocaleTimeString("it-IT");
    fetch(`${API_URL}/api/telemetry`).then(r => r.json()).then(d => {
      desktopOnline = true;
      const rm = document.getElementById("hud-ram");
      if (rm) rm.textContent = d.ram_used_gb + "/" + d.ram_total_gb + " GB";
      const row = document.getElementById("install-desktop-row");
      if (row) row.style.display = "none";
    }).catch(() => {
      const rm = document.getElementById("hud-ram");
      if (rm) rm.textContent = desktopOnline ? "Desktop Ready" : "Web Mode";
      const row = document.getElementById("install-desktop-row");
      if (row) row.style.display = desktopOnline ? "none" : "flex";
    });
  }, 1500);

  document.querySelectorAll(".mode-btn").forEach(b => b.onclick = () => sw(b.getAttribute("data-mode")));
  document.getElementById("btn-settings").onclick = () => document.getElementById("settings-modal").classList.add("open");
  document.getElementById("close-settings").onclick = () => document.getElementById("settings-modal").classList.remove("open");
  document.getElementById("toggle-op-term").onclick = () => document.getElementById("op-terminal-drawer").classList.toggle("open");

  const mp = { "set-apikey": "apiKey", "set-model": "model", "set-folder": "folder", "set-askfile": "askFilePerm", "set-askcmd": "askCmdPerm", "set-antidelete": "antiDelete", "set-keepalive": "keepalive", "set-lang": "language", "set-comments": "comments", "set-style": "style", "set-autoterm": "autoTerminal", "set-opdetail": "operatorDetail", "set-autofix": "autoFix", "set-creativity": "creativity", "set-bg": "bgIntensity", "set-speed": "logoSpeed", "set-sound": "soundNotify", "set-length": "responseLength" };
  Object.keys(mp).forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.type === "checkbox") { el.checked = st[mp[id]]; el.onchange = () => { st[mp[id]] = el.checked; saveSt(); }; }
    else { el.value = st[mp[id]]; el.oninput = el.onchange = () => { st[mp[id]] = el.value; saveSt(); }; }
  });

  ["creator", "writer", "operator"].forEach(m => {
    const sb = document.getElementById("send-" + m), inp = document.getElementById("input-" + m);
    if (sb) sb.onclick = () => askAI(m);
    if (inp) inp.onkeydown = e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); askAI(m); } };
  });
});



(function(){const acts=["Crea un gioco","Sviluppa un bot","Costruisci una dashboard","Programma un tool","Realizza un simulatore","Progetta un'app","Scrivi uno script","Crea un generatore","Sviluppa un editor","Costruisci un tracker"];const objs=["arcade spaziale in HTML/JS","pianoforte neon WebAudio","organizzatore file in Python","orologio cyberpunk con cronometro","generatore password sicure","calcolatore scientifico 3D","snake neon con potenziamenti","convertitore valute e unita","editor markdown in tempo reale","timer pomodoro con suoni"];const all=[];acts.forEach(a=>objs.forEach(o=>all.push(a+" "+o)));let ideaTmr=null;function renderIdeas(){const wrap=document.getElementById("hub-ideas-box"),box=document.getElementById("hub-ideas-list"),bar=document.getElementById("idea-timer-bar");if(!box||!wrap)return;wrap.style.display="block";box.innerHTML="";if(bar){bar.style.transition="none";bar.style.width="100%";setTimeout(()=>{bar.style.transition="width 10s linear";bar.style.width="0%";},30);}clearTimeout(ideaTmr);ideaTmr=setTimeout(()=>{wrap.style.display="none";},10000);const pick=[...all].sort(()=>0.5-Math.random()).slice(0,3);pick.forEach(txt=>{const b=document.createElement("button");b.className="action-chip";b.style.cssText="text-align:left;padding:12px 14px;border-radius:12px;background:rgba(255,255,255,0.04);border:1px solid rgba(251,191,36,0.3);color:#f8fafc;line-height:1.4;transition:0.2s";b.textContent="⚡ "+txt;b.onclick=()=>{sw("creator");const inp=document.getElementById("input-creator");if(inp){inp.value=txt;inp.focus();}};const row=document.createElement("div");row.style.cssText="display:flex;gap:6px;align-items:stretch";b.style.flex="1";const cp=document.createElement("button");cp.style.cssText="padding:0 14px;border-radius:12px;border:none;background:linear-gradient(135deg,#fbbf24,#f59e0b);color:#03050a;font-weight:800;cursor:pointer;box-shadow:0 0 12px rgba(251,191,36,0.35)";cp.textContent="Copia";cp.onclick=()=>{navigator.clipboard.writeText(txt);cp.textContent="Copiato!";setTimeout(()=>cp.textContent="Copia",1400);};row.append(b,cp);box.appendChild(row);});}addEventListener("DOMContentLoaded",()=>{const rb=document.getElementById("btn-roll-ideas");if(rb)rb.onclick=renderIdeas;});})();

addEventListener("DOMContentLoaded",()=>{const tr={it:{hub:"HUB",creator:"Creatore",writer:"Scrittore",operator:"Operatore"},en:{hub:"HUB",creator:"Creator",writer:"Writer",operator:"Operator"}};const apply=l=>{localStorage.setItem("scriptai_lang",l);document.querySelectorAll(".mode-btn").forEach(b=>{const m=b.getAttribute("data-mode");if(tr[l]&&tr[l][m]){const d=b.querySelector(".status-dot");b.innerHTML=(d?d.outerHTML+" ":"")+tr[l][m];}});};const s=document.getElementById("set-uilang"),c=localStorage.getItem("scriptai_lang")||"it";if(s){s.value=c;s.onchange=()=>apply(s.value);}apply(c);});
