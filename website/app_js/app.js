"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const background_1 = require("./background");
const operator_1 = require("./operator");
const API_BASE = "http://127.0.0.1:8765";
let currentMode = "hub";
const defaultSettings = {
    apiKey: "", model: "Llama 3.3 70B", folder: "Desktop", askFilePerm: true,
    askCmdPerm: true, antiDelete: true, keepalive: true, language: "Auto-rileva",
    comments: "Solo punti chiave", style: "Moderno & Pulito", autoTerminal: true,
    operatorDetail: "Passo-passo", autoFix: true, creativity: "Bilanciato",
    bgIntensity: "Normale", logoSpeed: "Normale", soundNotify: true,
};
let settings = { ...defaultSettings, ...JSON.parse(localStorage.getItem("codeai_settings") || "{}") };
function saveSettings() {
    localStorage.setItem("codeai_settings", JSON.stringify(settings));
    const logo = document.getElementById("logo-spin");
    const speeds = { Lenta: "12s", Normale: "6s", Rapida: "3s" };
    if (logo)
        logo.style.setProperty("--idle-speed", speeds[settings.logoSpeed] || "6s");
}
function switchMode(mode) {
    currentMode = mode;
    document.body.setAttribute("data-theme", mode);
    document.querySelectorAll(".mode-btn").forEach((b) => b.classList.toggle("active", b.getAttribute("data-mode") === mode));
    document.querySelectorAll(".view-panel").forEach((p) => p.classList.toggle("active", p.id === `view-${mode}`));
}
function appendMessage(mode, role, text) {
    const box = document.getElementById(`chat-${mode}`);
    if (!box)
        return;
    const msg = document.createElement("div");
    msg.className = `msg ${role}`;
    if (role === "ai" && (mode === "writer" || mode === "creator")) {
        const contentEl = document.createElement(mode === "writer" ? "pre" : "div");
        contentEl.textContent = text;
        msg.appendChild(contentEl);
        const actions = document.createElement("div");
        actions.className = "msg-actions";
        const copyBtn = document.createElement("button");
        copyBtn.className = "action-chip";
        copyBtn.textContent = "Copia";
        copyBtn.onclick = () => { navigator.clipboard.writeText(text); copyBtn.textContent = "Copiato!"; };
        const nextBtn = document.createElement("button");
        nextBtn.className = "action-chip primary";
        nextBtn.textContent = mode === "creator" ? "Passa a Scrittore →" : "Invia a Operatore →";
        nextBtn.onclick = () => {
            if (mode === "creator") {
                switchMode("writer");
                document.getElementById("input-writer").value = text;
                sendMessage("writer");
            }
            else {
                switchMode("operator");
                (0, operator_1.startOperatorPipeline)(text, settings, (m) => appendMessage("operator", "ai", m));
            }
        };
        actions.append(copyBtn, nextBtn);
        msg.appendChild(actions);
    }
    else {
        msg.textContent = text;
    }
    box.appendChild(msg);
    box.scrollTop = box.scrollHeight;
}
async function sendMessage(mode) {
    const input = document.getElementById(`input-${mode}`);
    if (!input || !input.value.trim())
        return;
    const prompt = input.value.trim();
    input.value = "";
    appendMessage(mode, "user", prompt);
    document.getElementById("logo-spin")?.classList.add("thinking");
    try {
        const res = await fetch(`${API_BASE}/api/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ api_key: settings.apiKey, mode, prompt, settings }),
        });
        const data = await res.json();
        if (!res.ok)
            throw new Error(data.detail || "Errore API");
        appendMessage(mode, "ai", data.reply);
    }
    catch (err) {
        appendMessage(mode, "ai", `⚠️ ${err.message}`);
    }
    finally {
        document.getElementById("logo-spin")?.classList.remove("thinking");
    }
}
window.addEventListener("DOMContentLoaded", () => {
    saveSettings();
    (0, background_1.initAnimatedBackground)(() => currentMode);
    setInterval(() => {
        const clock = document.getElementById("hud-clock");
        if (clock)
            clock.textContent = new Date().toLocaleTimeString("it-IT");
        fetch(`${API_BASE}/api/telemetry`).then((r) => r.json()).then((d) => {
            const ram = document.getElementById("hud-ram");
            if (ram)
                ram.textContent = `${d.ram_used_gb}/${d.ram_total_gb} GB (${d.ram_percent}%)`;
            const mod = document.getElementById("hud-model");
            if (mod)
                mod.textContent = settings.model;
        }).catch(() => { });
    }, 1500);
    document.querySelectorAll(".mode-btn").forEach((b) => b.addEventListener("click", () => switchMode(b.getAttribute("data-mode"))));
    document.getElementById("btn-settings")?.addEventListener("click", () => document.getElementById("settings-modal")?.classList.add("open"));
    document.getElementById("close-settings")?.addEventListener("click", () => document.getElementById("settings-modal")?.classList.remove("open"));
    document.getElementById("toggle-op-term")?.addEventListener("click", () => document.getElementById("op-terminal-drawer")?.classList.toggle("open"));
    document.getElementById("open-win-term")?.addEventListener("click", () => {
        fetch(`${API_BASE}/api/open-terminal`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ folder_choice: settings.folder, project_name: "Progetto_CodeAI" }) });
        (0, operator_1.logToTerminal)("Terminale esterno Windows avviato.");
    });
    const map = { "set-apikey": "apiKey", "set-model": "model", "set-folder": "folder", "set-askfile": "askFilePerm", "set-askcmd": "askCmdPerm", "set-antidelete": "antiDelete", "set-keepalive": "keepalive", "set-lang": "language", "set-comments": "comments", "set-style": "style", "set-autoterm": "autoTerminal", "set-opdetail": "operatorDetail", "set-autofix": "autoFix", "set-creativity": "creativity", "set-bg": "bgIntensity", "set-speed": "logoSpeed", "set-sound": "soundNotify" };
    Object.keys(map).forEach((id) => {
        const el = document.getElementById(id);
        if (!el)
            return;
        if (el.type === "checkbox") {
            el.checked = settings[map[id]];
            el.onchange = () => { settings[map[id]] = el.checked; saveSettings(); };
        }
        else {
            el.value = settings[map[id]];
            el.oninput = el.onchange = () => { settings[map[id]] = el.value; saveSettings(); };
        }
    });
    ["creator", "writer", "operator"].forEach((m) => {
        document.getElementById(`send-${m}`)?.addEventListener("click", () => sendMessage(m));
    });
});
