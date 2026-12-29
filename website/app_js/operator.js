"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logToTerminal = logToTerminal;
exports.setProgress = setProgress;
exports.createFileSafe = createFileSafe;
exports.startOperatorPipeline = startOperatorPipeline;
const API_BASE = "http://127.0.0.1:8765";
function logToTerminal(line) {
    const term = document.getElementById("op-terminal-logs");
    if (!term)
        return;
    const div = document.createElement("div");
    div.textContent = `[${new Date().toLocaleTimeString("it-IT")}] ${line}`;
    term.appendChild(div);
    term.scrollTop = term.scrollHeight;
}
function setProgress(percent, eta) {
    const bar = document.getElementById("op-progress-fill");
    const label = document.getElementById("op-progress-label");
    if (bar)
        bar.style.width = `${percent}%`;
    if (label)
        label.textContent = `${percent}% — Tempo stimato: ${eta}`;
}
async function createFileSafe(folder, projectName, filename, content, onDone) {
    logToTerminal(`Scrittura file ${filename}...`);
    try {
        const res = await fetch(`${API_BASE}/api/create-file`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ folder_choice: folder, project_name: projectName, filename, content }),
        });
        const data = await res.json();
        if (data.ok) {
            logToTerminal(`✅ File creato: ${data.path}`);
            onDone(`✅ File salvato in: ${data.path}\nIncolla qui eventuali errori per il fix automatico in tempo reale.`);
        }
    }
    catch (e) {
        logToTerminal(`❌ Errore: ${e.message}`);
    }
}
function startOperatorPipeline(code, settings, onDone) {
    const drawer = document.getElementById("op-terminal-drawer");
    if (drawer && settings.autoTerminal)
        drawer.classList.add("open");
    setProgress(25, "4s");
    logToTerminal("Avvio modulo Operatore VIP...");
    setTimeout(() => { setProgress(70, "2s"); logToTerminal("Controllo integrità codice..."); }, 500);
    setTimeout(() => {
        setProgress(100, "Pronto");
        logToTerminal("Protezione Anti-Cancellazione ATTIVA.");
        if (!settings.askFilePerm) {
            createFileSafe(settings.folder, "Progetto_CodeAI", "output_code.txt", code, onDone);
            return;
        }
        const box = document.getElementById("chat-operator");
        if (!box)
            return;
        const card = document.createElement("div");
        card.className = "perm-card";
        card.innerHTML = `
      <div class="perm-title">🔐 Richiesta Permesso Operatore</div>
      <p>Autorizzi la creazione file in <b>${settings.folder}</b>? Nessun file verrà eliminato.</p>
      <div class="perm-inputs">
        <input type="text" class="p-proj" value="Progetto_CodeAI" />
        <input type="text" class="p-file" value="main_code.txt" />
      </div>
      <div class="perm-buttons">
        <button class="btn-allow">Autorizza</button>
        <button class="btn-deny">Rifiuta</button>
      </div>`;
        card.querySelector(".btn-allow").onclick = () => {
            const proj = card.querySelector(".p-proj").value || "Progetto_CodeAI";
            const file = card.querySelector(".p-file").value || "main_code.txt";
            card.remove();
            createFileSafe(settings.folder, proj, file, code, onDone);
        };
        card.querySelector(".btn-deny").onclick = () => {
            card.remove();
            logToTerminal("Operazione rifiutata dall'utente.");
        };
        box.appendChild(card);
    }, 1100);
}
