"use client";

import { transmission } from "./site";

// Draws the explorer's decoded Transmission 001 as a 1200×675 PNG and downloads it.
export async function downloadSignalCard(handle: string) {
  const W = 1200, H = 675;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d")!;
  const css = getComputedStyle(document.documentElement);
  const font = (v: string, fallback: string) => css.getPropertyValue(v).trim() || fallback;
  const mono = font("--font-code", "monospace");
  const comic = font("--font-comic", "sans-serif");
  await document.fonts.ready;

  // space
  ctx.fillStyle = "#07051a";
  ctx.fillRect(0, 0, W, H);
  const neb = (x: number, y: number, r: number, col: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col); g.addColorStop(1, "transparent");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  };
  neb(180, 80, 520, "#5b2bd255"); neb(1100, 600, 520, "#c21fb044"); neb(900, 120, 300, "#0e7fa044");
  for (let i = 0; i < 260; i++) {
    ctx.globalAlpha = Math.random() * 0.8 + 0.2;
    ctx.fillStyle = ["#fff", "#fff", "#3ef2ff", "#ff9cf5"][i % 4];
    ctx.beginPath(); ctx.arc(Math.random() * W, Math.random() * H, Math.random() * 1.4 + 0.3, 0, 6.283); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // header
  ctx.fillStyle = "#3ef2ff";
  ctx.font = `700 22px ${mono}`;
  ctx.fillText(`● NŌMI-TALK · CH ${transmission.id} · ${transmission.frequency.toFixed(1)} MHz`, 60, 70);
  ctx.textAlign = "right";
  ctx.fillStyle = "#ff3df0";
  ctx.fillText(`DECODED BY @${handle.toUpperCase()}`, W - 60, 70);
  ctx.textAlign = "left";

  // paper tape
  const tx = 60, ty = 110, tw = W - 120, th = 400;
  ctx.shadowColor = "#3ef2ff88"; ctx.shadowBlur = 40;
  ctx.fillStyle = "#f4eedc";
  ctx.beginPath();
  ctx.moveTo(tx, ty); ctx.lineTo(tx + tw, ty); ctx.lineTo(tx + tw, ty + th);
  for (let x = tx + tw; x > tx; x -= 24) { ctx.lineTo(x - 12, ty + th + 12); ctx.lineTo(x - 24, ty + th); }
  ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#1a1530";
  ctx.font = `400 26px ${mono}`;
  transmission.lines.forEach((l, i) => ctx.fillText(l, tx + 40, ty + 64 + i * 54, tw - 80));

  // stamp
  ctx.save();
  ctx.translate(W - 250, ty + th - 50);
  ctx.rotate(-0.12);
  ctx.strokeStyle = "#ff3df0"; ctx.lineWidth = 6;
  ctx.strokeRect(-150, -46, 300, 92);
  ctx.fillStyle = "#ff3df0";
  ctx.textAlign = "center";
  ctx.font = `400 34px ${comic}`;
  ctx.fillText(`MEMORY ${transmission.id}`, 0, 0);
  ctx.font = `700 20px ${mono}`;
  ctx.fillText("LOGGED ✓", 0, 30);
  ctx.restore();

  // footer + logo
  ctx.fillStyle = "#ffffff";
  ctx.font = `400 46px ${comic}`;
  ctx.fillText("Something out there is calling.", 60, H - 52);
  const logo = new Image();
  logo.src = "/art/logo.png";
  await logo.decode().catch(() => {});
  if (logo.complete && logo.naturalWidth) {
    ctx.save();
    ctx.beginPath(); ctx.arc(W - 100, H - 70, 44, 0, 6.283); ctx.clip();
    ctx.drawImage(logo, W - 144, H - 114, 88, 88);
    ctx.restore();
  }

  const a = document.createElement("a");
  a.href = c.toDataURL("image/png");
  a.download = `nomi-transmission-${transmission.id}-${handle}.png`;
  a.click();
  return true;
}
