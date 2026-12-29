function initBg() {
  const c = document.getElementById("bg-canvas");
  if (!c) return;
  const ctx = c.getContext("2d");
  let w = (c.width = innerWidth), h = (c.height = innerHeight);
  let ms = { x: -999, y: -999 }, sp = [], rp = [];

  addEventListener("resize", () => { w = c.width = innerWidth; h = c.height = innerHeight; });
  addEventListener("mousemove", e => {
    ms.x = e.clientX; ms.y = e.clientY;
    if (curMode === "creator") {
      for (let k = 0; k < 4; k++) sp.push({ x: e.clientX, y: e.clientY, vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.85) * 5, l: 1 });
    }
  });
  addEventListener("mousedown", e => rp.push({ x: e.clientX, y: e.clientY, r: 10, l: 1 }));

  const drops = Array(Math.floor(w / 18)).fill(1);
  const nodes = Array.from({ length: 65 }, () => ({
    x: Math.random() * w, y: Math.random() * h,
    vx: (Math.random() - 0.5) * 0.9, vy: (Math.random() - 0.5) * 0.9,
    r: Math.random() * 2.2 + 1.5
  }));

  function draw() {
    ctx.fillStyle = curMode === "writer" ? "rgba(2,10,6,0.18)" : "rgba(4,7,16,0.24)";
    ctx.fillRect(0, 0, w, h);

    for (let i = rp.length - 1; i >= 0; i--) {
      const r = rp[i]; r.r += 14; r.l -= 0.03;
      if (r.l <= 0) { rp.splice(i, 1); continue; }
      ctx.strokeStyle = curMode === "creator" ? `rgba(251,191,36,${r.l})` : curMode === "writer" ? `rgba(0,255,136,${r.l})` : `rgba(56,189,248,${r.l})`;
      ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
    }

    if (curMode === "writer") {
      ctx.font = "bold 16px monospace";
      for (let i = 0; i < drops.length; i++) {
        const ch = Math.random() > 0.5 ? "1" : "0";
        let x = i * 18, y = drops[i] * 18, dx = x - ms.x, dy = y - ms.y, d = Math.hypot(dx, dy);
        if (d < 150 && d > 0) { x += (dx / d) * (150 - d) * 0.42; y += (dy / d) * (150 - d) * 0.42; ctx.fillStyle = "#fff"; }
        else ctx.fillStyle = drops[i] % 8 === 0 ? "#a7f3d0" : "#00ff88";
        ctx.fillText(ch, x, y);
        if (y > h && Math.random() > 0.975) drops[i] = 0;
        drops[i]++;
      }
    } else if (curMode === "creator") {
      const step = 42, off = (Date.now() * 0.015) % step;
      for (let x = off - step; x < w; x += step) {
        for (let y = off - step; y < h; y += step) {
          const d = Math.hypot(x - ms.x, y - ms.y);
          if (d < 150) { ctx.strokeStyle = `rgba(251,191,36,${(1 - d / 150) * 0.55})`; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ms.x, ms.y); ctx.stroke(); }
        }
      }
      ctx.strokeStyle = "rgba(251,191,36,0.13)";
      for (let x = off; x < w; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = off; y < h; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      for (let i = sp.length - 1; i >= 0; i--) {
        const s = sp[i]; s.x += s.vx; s.y += s.vy; s.vy += 0.14; s.l -= 0.028;
        if (s.l <= 0) { sp.splice(i, 1); continue; }
        ctx.fillStyle = `rgba(251,191,36,${s.l})`; ctx.fillRect(s.x, s.y, 4, 4);
      }
    } else {
      const rgb = curMode === "operator" ? "56,189,248" : "168,85,247";
      nodes.forEach((n, i) => {
        n.x += n.vx; n.y += n.vy;
        if (n.x < 0 || n.x > w) n.vx *= -1;
        if (n.y < 0 || n.y > h) n.vy *= -1;
        ctx.fillStyle = `rgba(${rgb},0.9)`; ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
        const dm = Math.hypot(n.x - ms.x, n.y - ms.y);
        if (dm < 180) { ctx.strokeStyle = `rgba(${rgb},${1 - dm / 180})`; ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(ms.x, ms.y); ctx.stroke(); }
        for (let j = i + 1; j < nodes.length; j++) {
          const d = Math.hypot(n.x - nodes[j].x, n.y - nodes[j].y);
          if (d < 130) { ctx.strokeStyle = `rgba(${rgb},${(1 - d / 130) * 0.4})`; ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(nodes[j].x, nodes[j].y); ctx.stroke(); }
        }
      });
    }
    requestAnimationFrame(draw);
  }
  draw();
}
