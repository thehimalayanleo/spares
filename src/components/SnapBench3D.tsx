import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import * as THREE from "three";
import { STLExporter } from "three/examples/jsm/exporters/STLExporter.js";
import type { BrickType, GhostItem } from "../../convex/lib/snapbench";

export interface SnapBench3DHandle {
  exportStl: (filename: string) => void;
  resetCamera: () => void;
}

export type TestPhase = "idle" | "shaking" | "wobble" | "stamped";

interface SnapBench3DProps {
  ghost: GhostItem;
  bricks: BrickType[];
  showScreenSticker: boolean;
  testPhase: TestPhase;
  plaColor: string;
  wallMm?: number;
}

const MM = 0.01; // 100mm = 1 Three.js unit

let cachedMatTex: THREE.CanvasTexture | null = null;
let cachedEinkTex: THREE.CanvasTexture | null = null;
let cachedHubTex: THREE.CanvasTexture | null = null;

function getCuttingMatTexture(): THREE.CanvasTexture {
  if (cachedMatTex) return cachedMatTex;
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext("2d")!;

  // Sunlit sage-cream self-healing cutting mat (Olfa / Teenage Engineering vibe)
  ctx.fillStyle = "#dce3d6";
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle 10mm grid (32 cells across = 320mm mat)
  const step = 1024 / 32;
  for (let i = 0; i <= 32; i++) {
    const pos = Math.round(i * step) + 0.5;
    const major = i % 4 === 0;
    ctx.strokeStyle = major ? "rgba(74, 93, 78, 0.28)" : "rgba(74, 93, 78, 0.12)";
    ctx.lineWidth = major ? 1.8 : 1;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, 1024);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(1024, pos);
    ctx.stroke();
  }

  // Crisp outer border + millimeter ruler labels
  ctx.strokeStyle = "rgba(58, 76, 62, 0.45)";
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 984, 984);

  ctx.fillStyle = "rgba(58, 76, 62, 0.55)";
  ctx.font = "bold 18px monospace";
  ctx.fillText("SPARES SNAPBENCH · 10MM GRID · 1:1 STL", 36, 52);
  for (let cm = 0; cm <= 28; cm += 4) {
    const x = 32 + cm * step;
    ctx.fillText(`${cm * 10}`, x, 992);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  cachedMatTex = tex;
  return tex;
}

function getEinkTex(): THREE.CanvasTexture {
  if (cachedEinkTex) return cachedEinkTex;
  const c = document.createElement("canvas");
  c.width = 420;
  c.height = 600;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#e8e6dd";
  ctx.fillRect(0, 0, 420, 600);
  ctx.fillStyle = "#181a1d";
  ctx.fillRect(24, 24, 372, 3);
  ctx.font = "bold 18px monospace";
  ctx.fillText("SPARES · LIVE E-INK", 24, 58);
  ctx.font = "bold 92px -apple-system, sans-serif";
  ctx.fillText("09:42", 22, 174);
  ctx.strokeStyle = "#181a1d";
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 204, 372, 76);
  ctx.font = "bold 26px -apple-system, sans-serif";
  ctx.fillText("62°F · Partly Cloudy", 44, 252);
  ctx.font = "22px -apple-system, sans-serif";
  ctx.fillText("[x] Snap Hug + Clamp", 24, 344);
  ctx.fillText("[ ] Print 31g PLA ($0.62)", 24, 392);
  ctx.fillText("[ ] Zero e-waste · $249 saved", 24, 440);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedEinkTex = tex;
  return tex;
}

function getHubTex(): THREE.CanvasTexture {
  if (cachedHubTex) return cachedHubTex;
  const c = document.createElement("canvas");
  c.width = 420;
  c.height = 600;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#151a22";
  ctx.fillRect(0, 0, 420, 600);
  ctx.fillStyle = "#f4f1ea";
  ctx.font = "bold 24px -apple-system, sans-serif";
  ctx.fillText("Kitchen & Home Hub", 28, 56);
  ctx.fillStyle = "#21362d";
  ctx.fillRect(28, 92, 364, 150);
  ctx.fillStyle = "#6ee7b7";
  ctx.font = "bold 16px monospace";
  ctx.fillText("PASTA TIMER", 48, 130);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 64px monospace";
  ctx.fillText("12:00", 48, 210);
  ctx.fillStyle = "#222936";
  ctx.fillRect(28, 266, 364, 140);
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "20px -apple-system, sans-serif";
  ctx.fillText("• Water basil in jar", 48, 316);
  ctx.fillText("• Saved $229 reusing iPad", 48, 360);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedHubTex = tex;
  return tex;
}

function disposeObj(root: THREE.Object3D) {
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => m.dispose());
    }
  });
}

function buildGhostMesh(ghost: GhostItem, showScreenSticker: boolean): THREE.Group {
  const g = new THREE.Group();
  const w = ghost.widthMm * MM;
  const h = ghost.heightMm * MM;
  const d = ghost.depthMm * MM;

  // 0. Universal AI-synthesized 3D primitive assembly (works for literally ANY object!)
  if (ghost.customParts && ghost.customParts.length > 0) {
    for (const p of ghost.customParts) {
      let geo: THREE.BufferGeometry;
      if (p.kind === "cylinder") {
        geo = new THREE.CylinderGeometry((p.w * MM) / 2, (p.d * MM) / 2, p.h * MM, 28);
      } else if (p.kind === "sphere") {
        geo = new THREE.SphereGeometry((p.w * MM) / 2, 24, 18);
      } else if (p.kind === "torus") {
        geo = new THREE.TorusGeometry((p.w * MM) / 2, Math.max(0.03, (p.d * MM) / 4), 14, 32);
      } else {
        geo = new THREE.BoxGeometry(p.w * MM, p.h * MM, p.d * MM);
      }
      const mesh = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.45, metalness: 0.15 })
      );
      mesh.position.set(p.x * MM, p.y * MM, p.z * MM);
      if (p.rx) mesh.rotation.x = p.rx;
      if (p.ry) mesh.rotation.y = p.ry;
      if (p.rz) mesh.rotation.z = p.rz;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      g.add(mesh);
    }
    return g;
  }

  if (ghost.shape === "mason_jar") {
    const r = w / 2;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r * 0.96, h * 0.84, 32),
      new THREE.MeshPhysicalMaterial({
        color: "#cde8da",
        roughness: 0.16,
        metalness: 0.04,
        transparent: true,
        opacity: 0.72,
      })
    );
    body.castShadow = true;
    g.add(body);
    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.88, r * 0.88, h * 0.14, 28),
      new THREE.MeshStandardMaterial({ color: "#b6bcc4", roughness: 0.3, metalness: 0.75 })
    );
    lid.position.y = h * 0.45;
    g.add(lid);
    const leafMat = new THREE.MeshStandardMaterial({ color: "#3b8a57", roughness: 0.7 });
    for (let i = 0; i < 4; i++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(r * 0.4, 12, 10), leafMat);
      leaf.scale.set(1.2, 0.45, 0.8);
      const a = (i / 4) * Math.PI * 2 + 0.3;
      leaf.position.set(Math.cos(a) * r * 0.32, h * 0.58, Math.sin(a) * r * 0.32);
      g.add(leaf);
    }
  } else if (ghost.shape === "cylinder_speaker") {
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(h / 2, h / 2, w, 32),
      new THREE.MeshStandardMaterial({ color: "#2b3a4f", roughness: 0.78 })
    );
    cyl.rotation.z = Math.PI / 2;
    cyl.castShadow = true;
    g.add(cyl);
  } else if (ghost.shape === "puck_charger") {
    const r = w / 2;
    const puck = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, d, 32),
      new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.25 })
    );
    puck.rotation.x = Math.PI / 2;
    puck.castShadow = true;
    g.add(puck);
  } else if (ghost.shape === "keyboard") {
    // Sleek anodized mechanical keyboard chassis + tactile rows of keycaps
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d * 0.62),
      new THREE.MeshStandardMaterial({ color: "#2b3038", roughness: 0.35, metalness: 0.45 })
    );
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    g.add(chassis);

    const rows = 5;
    const cols = Math.max(4, Math.round(ghost.widthMm / 21));
    const padX = w * 0.045;
    const padY = h * 0.08;
    const cellW = (w - padX * 2) / cols;
    const cellH = (h - padY * 2) / rows;
    const keyMat = new THREE.MeshStandardMaterial({ color: "#f0eee8", roughness: 0.5 });
    const modMat = new THREE.MeshStandardMaterial({ color: "#cbd2d9", roughness: 0.5 });
    const accentMat = new THREE.MeshStandardMaterial({ color: "#FF5A1F", roughness: 0.42 });

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Spacebar on bottom row
        if (r === rows - 1 && c >= Math.floor(cols * 0.28) && c <= Math.floor(cols * 0.68)) {
          if (c === Math.floor(cols * 0.28)) {
            const span = Math.floor(cols * 0.68) - Math.floor(cols * 0.28) + 1;
            const sb = new THREE.Mesh(
              new THREE.BoxGeometry(cellW * span - 0.018, cellH * 0.78, d * 0.42),
              keyMat
            );
            sb.position.set(
              -w / 2 + padX + (c + span / 2) * cellW,
              h / 2 - padY - (r + 0.5) * cellH,
              d * 0.42
            );
            sb.castShadow = true;
            g.add(sb);
          }
          continue;
        }
        const isEsc = r === 0 && c === 0;
        const isEnter = r === 2 && c === cols - 1;
        const isMod = c === 0 || c === cols - 1 || r === rows - 1;
        const k = new THREE.Mesh(
          new THREE.BoxGeometry(cellW * 0.84, cellH * 0.78, d * 0.42),
          isEsc || isEnter ? accentMat : isMod ? modMat : keyMat
        );
        k.position.set(
          -w / 2 + padX + (c + 0.5) * cellW,
          h / 2 - padY - (r + 0.5) * cellH,
          d * 0.42
        );
        k.castShadow = true;
        g.add(k);
      }
    }
  } else if (ghost.shape === "headphones") {
    const bandMat = new THREE.MeshStandardMaterial({ color: "#262a30", roughness: 0.45, metalness: 0.25 });
    const padMat = new THREE.MeshStandardMaterial({ color: "#3d424a", roughness: 0.75 });
    const arch = new THREE.Mesh(new THREE.TorusGeometry(w * 0.42, 0.075, 16, 36, Math.PI), bandMat);
    arch.position.y = h * 0.08;
    arch.castShadow = true;
    g.add(arch);
    for (const sx of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(d * 0.42, d * 0.42, 0.22, 24), bandMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(sx * w * 0.42, -h * 0.14, 0);
      cup.castShadow = true;
      g.add(cup);
      const pad = new THREE.Mesh(new THREE.TorusGeometry(d * 0.34, 0.055, 12, 24), padMat);
      pad.rotation.y = Math.PI / 2;
      pad.position.set(sx * (w * 0.42 - 0.11), -h * 0.14, 0);
      g.add(pad);
    }
  } else if (ghost.shape === "controller") {
    const shellMat = new THREE.MeshStandardMaterial({ color: "#2a2e35", roughness: 0.4 });
    const stickMat = new THREE.MeshStandardMaterial({ color: "#111317", roughness: 0.6 });
    const center = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, h * 0.56, d * 0.55), shellMat);
    center.castShadow = true;
    g.add(center);
    for (const sx of [-1, 1]) {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(d * 0.28, d * 0.22, h * 0.78, 18), shellMat);
      grip.position.set(sx * w * 0.34, -h * 0.1, 0);
      grip.rotation.z = sx * 0.28;
      grip.castShadow = true;
      g.add(grip);
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.12, 16), stickMat);
      stick.rotation.x = Math.PI / 2;
      stick.position.set(sx * w * 0.16, -h * 0.04, d * 0.32);
      g.add(stick);
    }
  } else if (ghost.shape === "mouse") {
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(w * 0.52, 24, 18),
      new THREE.MeshStandardMaterial({ color: "#2c3138", roughness: 0.35 })
    );
    shell.scale.set(1, h / w, (d / w) * 0.9);
    shell.castShadow = true;
    g.add(shell);
    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.04, 16),
      new THREE.MeshStandardMaterial({ color: "#FF5A1F", roughness: 0.4 })
    );
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(0, h * 0.22, d * 0.36);
    g.add(wheel);
  } else if (ghost.shape === "laptop") {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: "#b8bec6", roughness: 0.28, metalness: 0.72 })
    );
    body.castShadow = true;
    g.add(body);
    const seam = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.004, 0.015, d + 0.004),
      new THREE.MeshStandardMaterial({ color: "#22262c", roughness: 0.6 })
    );
    g.add(seam);
  } else if (ghost.shape === "remote") {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: "#20242a", roughness: 0.45 })
    );
    body.castShadow = true;
    g.add(body);
    const pwr = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.03, 16),
      new THREE.MeshStandardMaterial({ color: "#ef4444", roughness: 0.4 })
    );
    pwr.rotation.x = Math.PI / 2;
    pwr.position.set(-w * 0.22, h * 0.36, d * 0.52);
    g.add(pwr);
  } else if (ghost.shape === "book") {
    const cover = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: "#2f5d50", roughness: 0.65 })
    );
    cover.castShadow = true;
    g.add(cover);
    const pages = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.94, h * 0.95, d * 0.8),
      new THREE.MeshStandardMaterial({ color: "#f3efe4", roughness: 0.9 })
    );
    pages.position.x = w * 0.035;
    g.add(pages);
  } else if (ghost.shape === "custom_box") {
    // Sleek frosted CAD phantom envelope with crisp wireframe + printed item label
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshPhysicalMaterial({
        color: "#e2e6ec",
        roughness: 0.25,
        metalness: 0.05,
        transparent: true,
        opacity: 0.78,
      })
    );
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.004, h + 0.004, d + 0.004)),
      new THREE.LineBasicMaterial({ color: "#475569" })
    );
    g.add(edges);

    const c = document.createElement("canvas");
    c.width = 420;
    c.height = 240;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#f4f6f8";
    ctx.fillRect(0, 0, 420, 240);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, 396, 216);
    ctx.fillStyle = "#FF5A1F";
    ctx.font = "bold 18px monospace";
    ctx.fillText("CUSTOM OBJECT PHANTOM", 32, 54);
    ctx.fillStyle = "#111827";
    ctx.font = "bold 34px -apple-system, sans-serif";
    ctx.fillText(ghost.name.slice(0, 20), 32, 126);
    ctx.fillStyle = "#475569";
    ctx.font = "bold 24px monospace";
    ctx.fillText(`${ghost.widthMm} × ${ghost.heightMm} × ${ghost.depthMm} mm`, 32, 182);
    const labelTex = new THREE.CanvasTexture(c);
    labelTex.colorSpace = THREE.SRGBColorSpace;
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 0.86, Math.min(h * 0.7, w * 0.5)),
      new THREE.MeshBasicMaterial({ map: labelTex })
    );
    plate.position.set(0, 0, d / 2 + 0.005);
    g.add(plate);
  } else {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({
        color: "#22262c",
        roughness: 0.48,
        metalness: 0.2,
      })
    );
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    if (showScreenSticker && (ghost.shape === "tablet_eink" || ghost.shape === "tablet_large" || ghost.shape === "smartphone")) {
      const tex = ghost.screenApp === "hub" ? getHubTex() : getEinkTex();
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(w * 0.85, h * 0.8),
        new THREE.MeshStandardMaterial({
          map: tex,
          roughness: ghost.shape === "tablet_eink" ? 0.9 : 0.2,
        })
      );
      screen.position.set(0, h * 0.02, d / 2 + 0.003);
      g.add(screen);
    }
  }

  return g;
}

/**
 * Builds all snapped auto-hugging bricks around the ghost item in exact real millimeters.
 * Every brick automatically stretches to match ghost.widthMm / heightMm / depthMm (+0.6mm clearance).
 */
export function buildSnappedBricksGroup(
  ghost: GhostItem,
  bricks: BrickType[],
  plaColor: string,
  wallMm = 3.2
): THREE.Group {
  const g = new THREE.Group();
  const w = ghost.widthMm * MM;
  const h = ghost.heightMm * MM;
  const d = ghost.depthMm * MM;
  const wall = Math.max(2.0, Math.min(5.2, wallMm)) * MM; // Parametric structural PLA wall
  const clr = 0.006; // 0.6mm print clearance

  const plaMat = new THREE.MeshStandardMaterial({
    color: plaColor,
    roughness: 0.4,
    metalness: 0.05,
  });

  const addBox = (bw: number, bh: number, bd: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), plaMat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  };

  const innerW = w + clr * 2;
  const cradleW = innerW + wall * 2;
  const innerD = d + clr * 2;
  const cradleH = Math.min(h * 0.44, 0.76);
  const bottomY = -h / 2;
  const backZ = -(innerD / 2 + wall / 2);

  // 1. HUG — Auto-stretching full-width U-cradle with bottom USB-C relief slot
  if (bricks.includes("hug")) {
    const yMid = bottomY + cradleH / 2;
    addBox(cradleW, cradleH, wall, 0, yMid, backZ);
    const shelfD = innerD + wall * 2;
    const slotGap = Math.min(0.24, innerW * 0.3);
    const sideW = (cradleW - slotGap) / 2;
    for (const sx of [-1, 1]) {
      addBox(sideW, wall, shelfD, sx * (cradleW / 2 - sideW / 2), bottomY - wall / 2, 0);
      addBox(wall, cradleH * 0.72, shelfD, sx * (cradleW / 2 - wall / 2), bottomY + cradleH * 0.36, 0);
      addBox(wall * 2.1, cradleH * 0.56, wall, sx * (cradleW / 2 - wall * 1.05), bottomY + cradleH * 0.28, innerD / 2 + wall / 2);
    }
  }

  // 2. COLLAR — Auto-fit cylinder grip ring + solid bottom catch cup + 3 vertical ribs
  if (bricks.includes("collar")) {
    const r = (Math.max(ghost.widthMm, ghost.depthMm) / 2 + 0.6) * MM;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r + wall * 0.55, wall * 0.72, 16, 40),
      plaMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.06;
    ring.castShadow = true;
    g.add(ring);

    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(r + wall, r + wall, wall * 1.2, 36),
      plaMat
    );
    cup.position.y = bottomY - wall * 0.5;
    cup.castShadow = true;
    g.add(cup);

    const strutH = Math.abs(bottomY - 0.06);
    for (const ang of [Math.PI, Math.PI * 0.35, -Math.PI * 0.35]) {
      addBox(
        wall * 1.4,
        strutH,
        wall * 1.4,
        Math.sin(ang) * (r + wall * 0.55),
        (bottomY + 0.06) / 2,
        Math.cos(ang) * (r + wall * 0.55)
      );
    }
  }

  // 3. STAND — Wide angled tabletop foot so the build stands solidly on the mat
  if (bricks.includes("stand")) {
    const footW = Math.min(cradleW * 0.85, 1.3);
    const footD = Math.max(innerD + 0.58, 0.72);
    addBox(footW, wall * 1.35, footD, 0, bottomY - wall * 1.6, -0.14);
    for (const sx of [-1, 1]) {
      addBox(wall * 1.2, 0.28, 0.34, sx * (footW * 0.36), bottomY - wall * 0.6, backZ - 0.14);
    }
  }

  // 4. CLAMP — Desk-edge / rail C-clamp jaw underneath
  if (bricks.includes("clamp")) {
    const jawW = Math.min(cradleW * 0.68, 0.92);
    const surfT = 0.28; // 28mm standard desk edge
    const jawTopY = bottomY - wall * 1.4;
    addBox(jawW, wall * 1.3, 0.54, 0, jawTopY, backZ - 0.24);
    addBox(jawW, surfT + wall * 2.4, wall * 1.35, 0, jawTopY - surfT / 2 - wall * 0.5, backZ + 0.02);
    addBox(jawW, wall * 1.3, 0.46, 0, jawTopY - surfT - wall * 1.2, backZ - 0.2);
  }

  // 5. HOOK — Dual 40mm-pitch IKEA Skadis / wall pegboard L-hooks
  if (bricks.includes("hook")) {
    const hookZ =
      ghost.shape === "mason_jar"
        ? -(ghost.widthMm / 2 + 0.6) * MM - wall * 1.3
        : backZ - wall * 0.5;
    addBox(0.64, 0.22, wall * 1.2, 0, 0.02, hookZ);
    for (const hx of [-0.2, 0.2]) {
      addBox(0.048, 0.09, 0.1, hx, 0.05, hookZ - 0.06);
      addBox(0.048, 0.16, 0.048, hx, -0.02, hookZ - 0.11);
    }
  }

  // 6. BRIDGE — Heavy structural gusset spine reinforcing tall/heavy loads
  if (bricks.includes("bridge")) {
    const spineH = Math.min(h * 0.68, 1.15);
    addBox(0.24, spineH, wall * 2.0, 0, bottomY + spineH / 2 - 0.06, backZ - wall * 1.1);
  }

  return g;
}

export const SnapBench3D = forwardRef<SnapBench3DHandle, SnapBench3DProps>(
  function SnapBench3D({ ghost, bricks, showScreenSticker, testPhase, plaColor, wallMm = 3.2 }, ref) {
    const containerRef = useRef<HTMLDivElement>(null);
    const bricksGroupRef = useRef<THREE.Group | null>(null);
    const assemblyGroupRef = useRef<THREE.Group | null>(null);
    const ghostMeshRef = useRef<THREE.Group | null>(null);
    const pulseRingRef = useRef<THREE.Mesh | null>(null);

    const targetCamRef = useRef({ theta: 0.52, phi: 0.42, radius: 5.2 });
    const currentCamRef = useRef({ theta: 0.52, phi: 0.42, radius: 5.2 });
    const phaseRef = useRef<TestPhase>(testPhase);
    const phaseStartRef = useRef<number>(performance.now());
    const snapBounceRef = useRef<number>(0);

    useEffect(() => {
      phaseRef.current = testPhase;
      phaseStartRef.current = performance.now();
    }, [testPhase]);

    useEffect(() => {
      snapBounceRef.current = 1.0;
    }, [bricks.length, ghost.id]);

    const sceneRefs = useRef<{
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      renderer: THREE.WebGLRenderer;
      stageRoot: THREE.Group;
    } | null>(null);

    useImperativeHandle(ref, () => ({
      exportStl(filename: string) {
        if (!bricksGroupRef.current) return;
        const exporter = new STLExporter();
        const clone = bricksGroupRef.current.clone(true);
        clone.scale.set(100, 100, 100);
        clone.rotation.x = Math.PI / 2;
        clone.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(clone);
        clone.position.z -= box.min.z;
        clone.updateMatrixWorld(true);
        const stl = exporter.parse(clone, { binary: false });
        const blob = new Blob([stl], { type: "model/stl" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename.endsWith(".stl") ? filename : `${filename}.stl`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      resetCamera() {
        targetCamRef.current = { theta: 0.52, phi: 0.42, radius: 5.2 };
      },
    }));

    // Init sunlit cutting-mat studio once
    useEffect(() => {
      const el = containerRef.current;
      if (!el) return;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#f4f1ea");
      scene.fog = new THREE.Fog("#f4f1ea", 9.5, 22);

      const camera = new THREE.PerspectiveCamera(
        34,
        Math.max(el.clientWidth, 1) / Math.max(el.clientHeight, 1),
        0.1,
        80
      );

      const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(el.clientWidth, el.clientHeight);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      el.innerHTML = "";
      el.appendChild(renderer.domElement);

      scene.add(new THREE.HemisphereLight("#ffffff", "#d7d2c6", 1.25));

      const sun = new THREE.DirectionalLight("#fffaf0", 1.55);
      sun.position.set(4.5, 7.8, 4.8);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.near = 1;
      sun.shadow.camera.far = 22;
      sun.shadow.camera.left = -4;
      sun.shadow.camera.right = 4;
      sun.shadow.camera.top = 4;
      sun.shadow.camera.bottom = -4;
      sun.shadow.bias = -0.0004;
      sun.shadow.radius = 3;
      scene.add(sun);

      const rim = new THREE.DirectionalLight("#e0ecff", 0.5);
      rim.position.set(-4, 3, -4);
      scene.add(rim);

      // Sunlit 320x320mm self-healing cutting mat!
      const matMesh = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 0.04, 3.2),
        new THREE.MeshStandardMaterial({
          map: getCuttingMatTexture(),
          roughness: 0.78,
          metalness: 0.02,
        })
      );
      matMesh.position.y = -1.06;
      matMesh.receiveShadow = true;
      scene.add(matMesh);

      const stageRoot = new THREE.Group();
      scene.add(stageRoot);

      sceneRefs.current = { scene, camera, renderer, stageRoot };

      let dragging = false;
      let lastX = 0;
      let lastY = 0;

      const onDown = (e: PointerEvent) => {
        dragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        renderer.domElement.setPointerCapture(e.pointerId);
      };
      const onMove = (e: PointerEvent) => {
        if (!dragging) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        targetCamRef.current.theta -= dx * 0.008;
        targetCamRef.current.phi = Math.max(
          0.16,
          Math.min(1.22, targetCamRef.current.phi + dy * 0.007)
        );
      };
      const onUp = () => {
        dragging = false;
      };
      const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        targetCamRef.current.radius = Math.max(
          2.8,
          Math.min(8.0, targetCamRef.current.radius + e.deltaY * 0.003)
        );
      };
      const onDblClick = () => {
        targetCamRef.current = { theta: 0.52, phi: 0.42, radius: 5.2 };
      };

      renderer.domElement.addEventListener("pointerdown", onDown);
      renderer.domElement.addEventListener("pointermove", onMove);
      renderer.domElement.addEventListener("pointerup", onUp);
      renderer.domElement.addEventListener("wheel", onWheel, { passive: false });
      renderer.domElement.addEventListener("dblclick", onDblClick);

      const onResize = () => {
        if (!el) return;
        camera.aspect = Math.max(el.clientWidth, 1) / Math.max(el.clientHeight, 1);
        camera.updateProjectionMatrix();
        renderer.setSize(el.clientWidth, el.clientHeight);
      };
      window.addEventListener("resize", onResize);

      let animId = 0;
      const animate = (now: number) => {
        animId = requestAnimationFrame(animate);

        // Pulsing magnetic anchor slot ring
        if (pulseRingRef.current) {
          const s = 1 + Math.sin(now * 0.006) * 0.08;
          pulseRingRef.current.scale.set(s, s, 1);
        }

        // Tactile snap spring bounce
        snapBounceRef.current *= 0.86;
        const bounceScale = 1 + snapBounceRef.current * 0.06;

        const asm = assemblyGroupRef.current;
        if (asm) {
          const elapsed = (now - phaseStartRef.current) / 1000;
          if (phaseRef.current === "shaking") {
            asm.rotation.z = Math.sin(elapsed * 32) * 0.085 * Math.max(0, 1 - elapsed * 0.5);
            asm.rotation.x = Math.cos(elapsed * 26) * 0.05;
            if (ghostMeshRef.current) {
              ghostMeshRef.current.position.y = Math.max(0, 0.28 * (1 - elapsed * 2.5));
            }
          } else if (phaseRef.current === "wobble") {
            asm.rotation.z += (0.24 - asm.rotation.z) * 0.14;
            asm.rotation.x += (0.12 - asm.rotation.x) * 0.14;
          } else {
            asm.rotation.z += (0 - asm.rotation.z) * 0.15;
            asm.rotation.x += (0 - asm.rotation.x) * 0.15;
            if (ghostMeshRef.current) {
              ghostMeshRef.current.position.y += (0 - ghostMeshRef.current.position.y) * 0.18;
            }
          }
          asm.scale.setScalar(bounceScale);
        }

        const cur = currentCamRef.current;
        const tgt = targetCamRef.current;
        cur.theta += (tgt.theta - cur.theta) * 0.11;
        cur.phi += (tgt.phi - cur.phi) * 0.11;
        cur.radius += (tgt.radius - cur.radius) * 0.11;

        camera.position.set(
          cur.radius * Math.sin(cur.theta) * Math.cos(cur.phi),
          cur.radius * Math.sin(cur.phi) + 0.2,
          cur.radius * Math.cos(cur.theta) * Math.cos(cur.phi)
        );
        camera.lookAt(0, -0.22, 0);
        renderer.render(scene, camera);
      };
      animId = requestAnimationFrame(animate);

      return () => {
        cancelAnimationFrame(animId);
        window.removeEventListener("resize", onResize);
        renderer.domElement.removeEventListener("pointerdown", onDown);
        renderer.domElement.removeEventListener("pointermove", onMove);
        renderer.domElement.removeEventListener("pointerup", onUp);
        renderer.domElement.removeEventListener("wheel", onWheel);
        renderer.domElement.removeEventListener("dblclick", onDblClick);
        disposeObj(stageRoot);
        renderer.dispose();
      };
    }, []);

    // Rebuild ghost + snapped bricks on the cutting mat
    useEffect(() => {
      const refs = sceneRefs.current;
      if (!refs) return;
      const { stageRoot } = refs;
      while (stageRoot.children.length > 0) {
        const ch = stageRoot.children[0];
        disposeObj(ch);
        stageRoot.remove(ch);
      }

      const asm = new THREE.Group();
      const ghostMesh = buildGhostMesh(ghost, showScreenSticker);
      const effectiveColor = testPhase === "wobble" ? "#f59e0b" : plaColor;
      const bricksGroup = buildSnappedBricksGroup(ghost, bricks, effectiveColor, wallMm);

      asm.add(ghostMesh);
      asm.add(bricksGroup);

      // Seat assembly cleanly onto the cutting mat (y = -1.04)
      const box = new THREE.Box3().setFromObject(asm);
      asm.position.y = -1.04 - box.min.y + 0.01;

      assemblyGroupRef.current = asm;
      ghostMeshRef.current = ghostMesh;
      bricksGroupRef.current = bricksGroup;
      stageRoot.add(asm);

      // Auto-frame camera distance smoothly for wide items like keyboards & laptops
      const maxSpan = Math.max(ghost.widthMm, ghost.heightMm);
      const idealRadius = maxSpan > 220 ? 5.6 : maxSpan > 165 ? 4.8 : 4.25;
      targetCamRef.current.radius = idealRadius;

      // Pulsing magnetic anchor ring on the mat when bricks are missing
      const needsCapture = !bricks.includes("hug") && !bricks.includes("collar");
      const needsAnchor =
        !bricks.includes("stand") && !bricks.includes("clamp") && !bricks.includes("hook");

      if (needsCapture || needsAnchor) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.46, 0.56, 40),
          new THREE.MeshBasicMaterial({
            color: "#FF5A1F",
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.72,
          })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(0, -1.032, 0);
        pulseRingRef.current = ring;
        stageRoot.add(ring);
      } else {
        pulseRingRef.current = null;
      }
    }, [ghost, bricks, showScreenSticker, testPhase, plaColor, wallMm]);

    return (
      <div
        ref={containerRef}
        className="w-full h-full cursor-grab active:cursor-grabbing select-none"
      />
    );
  }
);
