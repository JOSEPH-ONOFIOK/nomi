"use client";

import { X_HANDLE, nomis, transmission } from "./site";

const W = 1200, H = 675;

// A 1200×675 canvas with the site's fonts ready
async function canvas() {
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d")!;
  const css = getComputedStyle(document.documentElement);
  const font = (v: string, fallback: string) => css.getPropertyValue(v).trim() || fallback;
  await document.fonts.ready;
  return { c, ctx, mono: font("--font-code", "monospace"), comic: font("--font-comic", "sans-serif") };
}

async function loadImage(src: string) {
  const img = new Image();
  img.src = src;
  await img.decode().catch(() => {});
  return img.complete && img.naturalWidth ? img : null;
}

function drawSpace(ctx: CanvasRenderingContext2D) {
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
}

async function drawLogo(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const logo = await loadImage("/art/logo.png");
  if (!logo) return;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.clip();
  ctx.drawImage(logo, x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

function save(c: HTMLCanvasElement, name: string) {
  const a = document.createElement("a");
  a.href = c.toDataURL("image/png");
  a.download = name;
  a.click();
  return true;
}

// Draws the explorer's decoded Transmission 001 as a 1200×675 PNG and downloads it.
export async function downloadSignalCard(handle: string) {
  const { c, ctx, mono, comic } = await canvas();
  drawSpace(ctx);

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
  await drawLogo(ctx, W - 100, H - 70, 44);
  return save(c, `nomi-transmission-${transmission.id}-${handle}.png`);
}

/** The crew Nōmi on someone's Explorer card: picked from their handle, so always the same one. */
export function cardNomi(handle: string) {
  let h = 2166136261;
  for (const ch of handle.toLowerCase()) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return nomis[(h >>> 0) % nomis.length];
}

// Step 5: the explorer's personal Explorer List card, to post on X.
async function renderExplorerCard(handle: string) {
  const { c, ctx, mono, comic } = await canvas();
  drawSpace(ctx);
  const n = cardNomi(handle);

  // the crew Nōmi, on a glowing screen
  const S = 470, sx = 70, sy = (H - S) / 2;
  const art = await loadImage(n.img);
  ctx.save();
  ctx.shadowColor = n.accent; ctx.shadowBlur = 60;
  ctx.fillStyle = "#000";
  ctx.beginPath(); ctx.roundRect(sx, sy, S, S, 36); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.clip();
  if (art) ctx.drawImage(art, sx, sy, S, S);
  ctx.globalAlpha = 0.18; ctx.fillStyle = "#000"; // scanlines
  for (let y = sy; y < sy + S; y += 4) ctx.fillRect(sx, y, S, 2);
  ctx.restore();
  ctx.lineWidth = 6; ctx.strokeStyle = n.accent;
  ctx.beginPath(); ctx.roundRect(sx, sy, S, S, 36); ctx.stroke();
  ctx.fillStyle = "rgba(0,0,0,.7)";
  ctx.beginPath(); ctx.roundRect(sx + 20, sy + 20, 190, 36, 18); ctx.fill();
  ctx.fillStyle = n.accent; ctx.font = `700 18px ${mono}`;
  ctx.fillText(`CREW · ${n.name.toUpperCase()}`, sx + 36, sy + 45, 160);

  // the text side
  const tx = 600, tw = W - tx - 60;
  ctx.fillStyle = "#3ef2ff"; ctx.font = `700 22px ${mono}`;
  ctx.fillText(`● EXPLORER LIST · ${transmission.frequency.toFixed(1)} MHz`, tx, 150);

  // their handle, as big as fits
  const name = `@${handle}`;
  let size = 92;
  ctx.font = `400 ${size}px ${comic}`;
  while (ctx.measureText(name).width > tw && size > 40) ctx.font = `400 ${(size -= 4)}px ${comic}`;
  ctx.lineWidth = 10; ctx.strokeStyle = "#000"; ctx.lineJoin = "round";
  ctx.strokeText(name, tx, 270);
  ctx.fillStyle = "#ffffff"; ctx.fillText(name, tx, 270);

  ctx.font = `400 52px ${comic}`;
  ctx.strokeText("answered the signal.", tx, 345, tw);
  ctx.fillStyle = "#aaff00"; ctx.fillText("answered the signal.", tx, 345, tw);

  ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.font = `400 24px ${mono}`;
  ctx.fillText(`Signal partner: ${n.name}, ${n.cls}.`, tx, 410, tw);

  // footer
  ctx.fillStyle = "#ff3df0"; ctx.font = `700 22px ${mono}`;
  ctx.fillText(`ORIGIN: PAST THE VEIL · ${X_HANDLE || "NŌMI"}`, tx, H - 150, tw);
  await drawLogo(ctx, tx + 40, H - 85, 40);
  ctx.fillStyle = "#ffffff"; ctx.font = `400 34px ${comic}`;
  ctx.fillText("Nōmi", tx + 96, H - 73);
  return c;
}

export async function downloadExplorerCard(handle: string) {
  return save(await renderExplorerCard(handle), `nomi-explorer-${handle}.png`);
}

/** The card as a PNG file, for the phone's share sheet. */
export async function explorerCardFile(handle: string) {
  const c = await renderExplorerCard(handle);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
  return blob ? new File([blob], `nomi-explorer-${handle}.png`, { type: "image/png" }) : null;
}

/** Can this browser share an image file straight into another app (e.g. X)? */
export function canShareFiles() {
  try {
    return typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [new File([""], "x.png", { type: "image/png" })] });
  } catch {
    return false;
  }
}
