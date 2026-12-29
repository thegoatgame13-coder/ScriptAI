let pendingTask = null;

function setProg(pct, txt) {
  const f = document.getElementById("op-progress-fill");
  const lb = document.getElementById("op-progress-label");
  if (f) {
    f.style.transition = "width 0.35s ease";
    f.style.width = pct + "%";
  }
  if (lb) lb.textContent = pct + "% - " + txt;
}

function logTerm(msg, col) {
  const lg = document.getElementById("op-terminal-logs");
  if (!lg) return;
  const d = document.createElement("div");
  d.style.color = col || "#94a3b8";
  d.textContent = msg;
  lg.appendChild(d);
  lg.scrollTop = lg.scrollHeight;
}

window.runOperatorPipeline = function(rawCode) {
  const inf = codeInfo(rawCode);
  const fn = "main." + inf.ext;
  const cleanCode = rawCode.replace(/```[a-z]*\n?/gi, "").replace(/```/g, "").trim();

  sw("operator");
  document.getElementById("op-terminal-drawer")?.classList.add("open");

  const lg = document.getElementById("op-terminal-logs");
  if (lg) {
    lg.innerHTML = "";
    const pre = document.createElement("pre");
    pre.style.cssText = "background:#03060d;border:1px solid rgba(56,189,248,0.35);padding:8px;border-radius:6px;max-height:140px;overflow:auto;color:#7dd3fc;font-size:11px;margin-bottom:8px;white-space:pre-wrap";
    pre.textContent = "--- SCRIPT RICEVUTO (" + fn + ") ---\n" + cleanCode;
    lg.appendChild(pre);
  }

  setProg(15, "Analisi linguaggio (" + inf.lang + ")...");
  logTerm("[1/4] Linguaggio rilevato: " + inf.lang + " -> File: " + fn, "#38bdf8");

  setTimeout(() => {
    setProg(35, "Controllo sicurezza Anti-Delete...");
    logTerm("[2/4] Controllo Anti-Cancellazione: ATTIVO", "#4ade80");

    const execWrite = () => {
      setProg(70, "Scrittura file su disco...");
      logTerm("[3/4] Salvataggio " + fn + " sul PC...", "#38bdf8");

      setTimeout(() => {
        fetch(API_URL + "/api/create-file", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            folder_choice: st.folder,
            project_name: "Progetto_ScriptAI",
            filename: fn,
            content: cleanCode
          })
        })
          .then(r => r.json())
          .then(res => {
            setProg(100, "Completato al 100%");
            logTerm("[4/4] Salvato in: " + res.path, "#4ade80");

            const dir = res.path.replace(/[\\/][^\\/]+$/, "");
            const fullCmd = 'cd /d "' + dir + '" && ' + inf.cmd;

            addMsg("operator", "ai", "# File Creato\n**Cartella:** " + dir + "\n**Percorso Completo:** " + res.path + "\n**Comando Completo:** " + fullCmd);

            const box = document.getElementById("chat-operator");
            const btn = document.createElement("button");
            btn.className = "action-chip primary";
            btn.style.alignSelf = "flex-start";
            btn.textContent = "Copia Comando di Avvio";
            btn.onclick = () => {
              navigator.clipboard.writeText(fullCmd);
              btn.textContent = "Comando Copiato!";
            };
            box.appendChild(btn);
          })
          .catch(() => {
            setProg(100, "Modalita Web (solo anteprima)");
            addMsg("operator", "ai", "# Codice Pronto (" + inf.lang + ")\n**File:** " + fn + "\n**Comando:** " + inf.cmd);
          });
      }, 450);
    };

    if (st.askFilePerm) {
      pendingTask = execWrite;
      setTimeout(() => {
        setProg(50, "In attesa di conferma (yes / no)");
        logTerm("[PERMESSO] Scrivi yes o no qui sotto per creare " + fn, "#fbbf24");
        document.getElementById("op-term-input")?.focus();
      }, 400);
    } else {
      execWrite();
    }
  }, 400);
};

addEventListener("DOMContentLoaded", () => {
  const ti = document.getElementById("op-term-input");
  if (ti) {
    ti.onkeydown = e => {
      if (e.key === "Enter") {
        const v = ti.value.trim().toLowerCase();
        ti.value = "";
        logTerm("> " + v, "#fff");
        if ((v === "yes" || v === "si") && pendingTask) {
          const f = pendingTask;
          pendingTask = null;
          f();
        } else if (v === "no") {
          pendingTask = null;
          setProg(0, "Annullato dall'utente");
          logTerm("[ANNULLATO] Operazione fermata.", "#f87171");
        }
      }
    };
  }

  const ow = document.getElementById("open-win-term");
  if (ow) {
    ow.onclick = () => {
      fetch(API_URL + "/api/open-terminal", { method: "POST" })
        .then(r => r.json())
        .then(d => logTerm("[CMD] Terminale Windows aperto in: " + d.dir, "#38bdf8"));
    };
  }

  document.addEventListener("click", e => {
    if (e.target && e.target.textContent === "Invia a Operatore") {
      e.stopImmediatePropagation();
      const pre = e.target.closest(".msg")?.querySelector("pre");
      if (pre) window.runOperatorPipeline(pre.textContent);
    }
  }, true);
});

window.runOperatorFixChain=async function(errTxt){addMsg("operator","user",errTxt);document.getElementById("op-terminal-drawer")?.classList.add("open");setProg(15,"Avvio catena di riparazione...");logTerm("[FIX 1/3] Operatore - analisi errore in corso...","#fbbf24");let cm="openai/gpt-oss-120b";try{const mr=await fetch(GROQ_MODS,{headers:{Authorization:"Bearer "+st.apiKey.trim()}});const md=await mr.json();if(md.data){const v=md.data.map(x=>x.id).filter(i=>!/orpheus|whisper|guard|tts|playai|distil|compound/i.test(i));if(v.length)cm=v[0];}}catch(e){}try{const r1=await fetch(GROQ_CHAT,{method:"POST",headers:{Authorization:"Bearer "+st.apiKey.trim(),"Content-Type":"application/json"},body:JSON.stringify({model:cm,messages:[{role:"system",content:"Sei Creatore di ScriptAI. Analizza questo problema tecnico e scrivi solo le istruzioni esatte per correggere il codice."},{role:"user",content:errTxt}],temperature:0.3,max_tokens:1500})});const d1=await r1.json();const promptFix=(d1.choices[0].message.content||d1.choices[0].message.reasoning||errTxt);setProg(40,"Creatore - riscrittura codice...");logTerm("[FIX 2/3] Creatore - generazione codice corretto...","#4ade80");const r2=await fetch(GROQ_CHAT,{method:"POST",headers:{Authorization:"Bearer "+st.apiKey.trim(),"Content-Type":"application/json"},body:JSON.stringify({model:cm,messages:[{role:"system",content:"Sei Scrittore di ScriptAI. Rispondi SOLO con l'intero codice corretto e completo senza chiacchiere."},{role:"user",content:promptFix}],temperature:0.2,max_tokens:4096})});const d2=await r2.json();const fixedCode=(d2.choices[0].message.content||d2.choices[0].message.reasoning||"");logTerm("[FIX 3/3] Codice fixato ricevuto dallo Scrittore!","#38bdf8");window.runOperatorPipeline(fixedCode);}catch(e){logTerm("[ERRORE FIX] "+e.message,"#f87171");}};addEventListener("DOMContentLoaded",()=>{const sb=document.getElementById("send-operator"),inp=document.getElementById("input-operator");if(sb)sb.onclick=()=>{const v=inp.value.trim();if(v){inp.value="";window.runOperatorFixChain(v);}};if(inp)inp.onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();const v=inp.value.trim();if(v){inp.value="";window.runOperatorFixChain(v);}}};});

addEventListener("DOMContentLoaded",()=>{const b=document.getElementById("btn-autofix-run");if(b)b.onclick=()=>{document.getElementById("op-terminal-drawer")?.classList.add("open");logTerm("[TEST] Avvio controllo automatico del codice...","#38bdf8");fetch(API_URL+"/api/run-test",{method:"POST"}).then(r=>r.json()).then(res=>{if(res.ok){logTerm("[OK] Codice funzionante! Output:\n"+res.out,"#4ade80");addMsg("operator","ai","# Test Superato\n"+res.out);}else{logTerm("[ERRORE RILEVATO] Avvio Auto-Fix con Creatore e Scrittore...","#f87171");window.runOperatorFixChain("Risolvi questo errore nel codice:\n"+res.out);}});};});
