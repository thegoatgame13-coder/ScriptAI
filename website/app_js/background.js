"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initAnimatedBackground = initAnimatedBackground;
function initAnimatedBackground(getMode) {
    const canvas = document.getElementById("bg-canvas");
    if (!canvas)
        return;
    const ctx = canvas.getContext("2d");
    let w = (canvas.width = window.innerWidth), h = (canvas.height = window.innerHeight);
    let mouse = { x: -999, y: -999 };
    const sparks = [], ripples = [];
    window.addEventListener("resize", () => { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; });
    window.addEventListener("mousemove", (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
        if (getMode() === "creator") {
            for (let k = 0; k < 4; k++)
                sparks.push({ x: e.clientX, y: e.clientY, vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.85) * 5, life: 1 });
        }
    });
    window.addEventListener("mousedown", (e) => { ripples.push({ x: e.clientX, y: e.clientY, r: 10, life: 1 }); });
    const cols = Math.floor(w / 18), drops = Array(cols).fill(1);
    const nodes = Array.from({ length: 65 }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.9, vy: (Math.random() - 0.5) * 0.9, r: Math.random() * 2.2 + 1.5 }));
    function draw() {
        const mode = getMode();
        ctx.fillStyle = mode === "writer" ? "rgba(2, 10, 6, 0.18)" : "rgba(4, 7, 16, 0.24)";
        ctx.fillRect(0, 0, w, h);
        for (let i = ripples.length - 1; i >= 0; i--) {
            const rp = ripples[i];
            rp.r += 14;
            rp.life -= 0.03;
            if (rp.life <= 0) {
                ripples.splice(i, 1);
                continue;
            }
            ctx.strokeStyle = mode === "creator" ? `rgba(251,191,36,${rp.life})` : mode === "writer" ? `rgba(0,255,136,${rp.life})` : `rgba(56,189,248,${rp.life})`;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
            ctx.stroke();
        }
        if (mode === "writer") {
            ctx.font = "bold 16px monospace";
            for (let i = 0; i < drops.length; i++) {
                const ch = Math.random() > 0.5 ? "1" : "0";
                let x = i * 18, y = drops[i] * 18;
                const dx = x - mouse.x, dy = y - mouse.y, d = Math.hypot(dx, dy);
                if (d < 150 && d > 0) {
                    const push = (150 - d) * 0.42;
                    x += (dx / d) * push;
                    y += (dy / d) * push;
                    ctx.shadowBlur = 12;
                    ctx.shadowColor = "#00ff88";
                    ctx.fillStyle = "#ffffff";
                }
                else {
                    ctx.shadowBlur = 0;
                    ctx.fillStyle = drops[i] % 8 === 0 ? "#a7f3d0" : "#00ff88";
                }
                ctx.fillText(ch, x, y);
                ctx.shadowBlur = 0;
                if (y > h && Math.random() > 0.975)
                    drops[i] = 0;
                drops[i] += 1;
            }
        }
        else if (mode === "creator") {
            const step = 42, off = (Date.now() * 0.015) % step;
            for (let x = off - step; x < w; x += step) {
                for (let y = off - step; y < h; y += step) {
                    const d = Math.hypot(x - mouse.x, y - mouse.y);
                    if (d < 150) {
                        ctx.strokeStyle = `rgba(251, 191, 36, ${(1 - d / 150) * 0.55})`;
                        ctx.beginPath();
                        ctx.moveTo(x, y);
                        ctx.lineTo(mouse.x, mouse.y);
                        ctx.stroke();
                    }
                }
            }
            ctx.strokeStyle = "rgba(251, 191, 36, 0.13)";
            ctx.lineWidth = 1;
            for (let x = off; x < w; x += step) {
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x, h);
                ctx.stroke();
            }
            for (let y = off; y < h; y += step) {
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(w, y);
                ctx.stroke();
            }
            for (let i = sparks.length - 1; i >= 0; i--) {
                const s = sparks[i];
                s.x += s.vx;
                s.y += s.vy;
                s.vy += 0.14;
                s.life -= 0.028;
                if (s.life <= 0) {
                    sparks.splice(i, 1);
                    continue;
                }
                ctx.fillStyle = `rgba(251, 191, 36, ${s.life})`;
                ctx.fillRect(s.x, s.y, 4, 4);
            }
        }
        else {
            const rgb = mode === "operator" ? "56, 189, 248" : "168, 85, 247";
            nodes.forEach((n, i) => {
                n.x += n.vx;
                n.y += n.vy;
                if (n.x < 0 || n.x > w)
                    n.vx *= -1;
                if (n.y < 0 || n.y > h)
                    n.vy *= -1;
                ctx.fillStyle = `rgba(${rgb}, 0.9)`;
                ctx.beginPath();
                ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
                ctx.fill();
                const dm = Math.hypot(n.x - mouse.x, n.y - mouse.y);
                if (dm < 180) {
                    ctx.strokeStyle = `rgba(${rgb}, ${1 - dm / 180})`;
                    ctx.lineWidth = 1.3;
                    ctx.beginPath();
                    ctx.moveTo(n.x, n.y);
                    ctx.lineTo(mouse.x, mouse.y);
                    ctx.stroke();
                }
                for (let j = i + 1; j < nodes.length; j++) {
                    const d = Math.hypot(n.x - nodes[j].x, n.y - nodes[j].y);
                    if (d < 130) {
                        ctx.strokeStyle = `rgba(${rgb}, ${(1 - d / 130) * 0.4})`;
                        ctx.lineWidth = 0.8;
                        ctx.beginPath();
                        ctx.moveTo(n.x, n.y);
                        ctx.lineTo(nodes[j].x, nodes[j].y);
                        ctx.stroke();
                    }
                }
            });
        }
        requestAnimationFrame(draw);
    }
    draw();
}
