"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const path = __importStar(require("path"));
const child_process_1 = require("child_process");
let mainWindow = null;
let pyProcess = null;
function startPythonBackend() {
    const isPackaged = electron_1.app.isPackaged;
    if (isPackaged) {
        const exePath = path.join(process.resourcesPath, "backend.exe");
        pyProcess = (0, child_process_1.spawn)(exePath, [], { windowsHide: true });
    }
    else {
        const scriptPath = path.join(__dirname, "..", "backend.py");
        pyProcess = (0, child_process_1.spawn)("py", [scriptPath], { windowsHide: true });
    }
}
function createWindow() {
    mainWindow = new electron_1.BrowserWindow({
        width: 1380,
        height: 880,
        minWidth: 1120,
        minHeight: 740,
        backgroundColor: "#03050a",
        autoHideMenuBar: true, icon: path.join(__dirname, "..", "icon.ico"),
        title: "ScriptAI — Multi-Agent Coding Studio",
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });
    mainWindow.loadFile(path.join(__dirname, "..", "index.html"));
    mainWindow.webContents.on("context-menu", (_, params) => {
        const menu = electron_1.Menu.buildFromTemplate([
            { label: "Taglia", role: "cut", enabled: params.editFlags.canCut },
            { label: "Copia", role: "copy", enabled: params.editFlags.canCopy },
            { label: "Incolla", role: "paste", enabled: params.editFlags.canPaste },
            { type: "separator" },
            { label: "Seleziona tutto", role: "selectAll" }
        ]);
        menu.popup();
    });
}
electron_1.app.whenReady().then(() => {
    startPythonBackend();
    setTimeout(createWindow, 900);
});
electron_1.app.on("window-all-closed", () => {
    if (pyProcess)
        pyProcess.kill();
    if (process.platform !== "darwin")
        electron_1.app.quit();
});
