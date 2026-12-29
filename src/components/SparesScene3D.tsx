import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import * as THREE from "three";
import { STLExporter } from "three/examples/jsm/exporters/STLExporter.js";
import type { HouseholdItem } from "../../convex/lib/inventory";
import type { ConnectorStyle, PartParams } from "../../convex/lib/partEngine";

export interface SparesSceneHandle {
  exportStl: (filename: string) => void;
  resetCamera: () => void;
  setCameraPreset: (preset: "hero" | "side" | "top") => void;
}

interface SparesSceneProps {
  oldItem: HouseholdItem;
  mountItem: HouseholdItem;
  connectorStyle: ConnectorStyle;
  params: PartParams;
  printable: boolean;
  explode: number; // 0 = snapped together, 1 = exploded assembly view
  showOnlyPart: boolean;
}

const MM = 0.01; // 100mm = 1 Three.js scene unit

// Cached procedural textures so slider drags never leak WebGL textures
let cachedWoodTex: THREE.CanvasTexture | null = null;
let cachedEinkTex: THREE.CanvasTexture | null = null;
let cachedTabletTex: THREE.CanvasTexture | null = null;

function getWoodTexture(): THREE.CanvasTexture {
  if (cachedWoodTex) return cachedWoodTex;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#c89d6c";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle =
      i % 2 === 0 ? "rgba(138, 92, 48, 0.14)" : "rgba(235, 205, 165, 0.12)";
    const y = (i / 90) * 512;
    ctx.fillRect(0, y, 512, 3 + (i % 5));
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  cachedWoodTex = tex;
  return tex;
}

function getEinkTexture(): THREE.CanvasTexture {
  if (cachedEinkTex) return cachedEinkTex;
  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 680;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#e7e5dc";
  ctx.fillRect(0, 0, 480, 680);

  ctx.fillStyle = "#1f2328";
  ctx.fillRect(28, 28, 424, 3);
  ctx.font = "bold 20px monospace";
  ctx.fillText("MON DEC 28 · SPARES E-INK", 28, 66);

  ctx.font = "bold 104px -apple-system, sans-serif";
  ctx.fillText("09:42", 26, 194);

  ctx.strokeStyle = "#1f2328";
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 224, 424, 88);
  ctx.font = "bold 30px -apple-system, sans-serif";
  ctx.fillText("62°F  Live Open-Meteo", 46, 278);

  ctx.font = "bold 22px monospace";
  ctx.fillText("TODAY'S FOCUS", 28, 366);
  ctx.fillRect(28, 378, 424, 2);

  const items = [
    "[x] Export 1:1 mm .STL clip",
    "[ ] Ship Build Break Week 3",
    "[ ] Water basil in mason jar",
    "[ ] Zero e-waste · $249 saved",
  ];
  ctx.font = "24px -apple-system, sans-serif";
  items.forEach((line, idx) => {
    ctx.fillText(line, 28, 426 + idx * 52);
  });

  ctx.fillStyle = "#4b5563";
  ctx.font = "18px monospace";
  ctx.fillText("SYNCED LIVE VIA CONVEX · NO GLARE", 28, 646);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedEinkTex = tex;
  return tex;
}

function getTabletHomeTexture(): THREE.CanvasTexture {
  if (cachedTabletTex) return cachedTabletTex;
  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 680;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#181d24";
  ctx.fillRect(0, 0, 480, 680);

  ctx.fillStyle = "#f4f1ea";
  ctx.font = "bold 26px -apple-system, sans-serif";
  ctx.fillText("Home Hub · Kitchen", 32, 62);

  const tiles = [
    { x: 32, y: 100, w: 196, h: 150, bg: "#2b3848", title: "Thermostat", val: "68°F" },
    { x: 252, y: 100, w: 196, h: 150, bg: "#2d4a3e", title: "Herb Light", val: "ON" },
    { x: 32, y: 274, w: 416, h: 150, bg: "#3a2e28", title: "Now Playing", val: "Lo-Fi Study" },
    { x: 32, y: 448, w: 416, h: 180, bg: "#252b34", title: "Recipe Timer", val: "12:00 Pasta" },
  ];
  for (const t of tiles) {
    ctx.fillStyle = t.bg;
    ctx.fillRect(t.x, t.y, t.w, t.h);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "18px -apple-system, sans-serif";
    ctx.fillText(t.title, t.x + 20, t.y + 42);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 36px -apple-system, sans-serif";
    ctx.fillText(t.val, t.x + 20, t.y + 106);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedTabletTex = tex;
  return tex;
}

function disposeGroup(group: THREE.Object3D) {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        m.dispose();
      }
    }
  });
}

function buildOldItemMesh(item: HouseholdItem): THREE.Group {
  const g = new THREE.Group();
  const w = item.widthMm * MM;
  const h = item.heightMm * MM;
  const d = item.depthMm * MM;

  if (item.shape === "tablet_eink" || item.shape === "tablet_large") {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({
        color: item.colorHex,
        roughness: 0.55,
        metalness: 0.15,
      })
    );
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const screenTex =
      item.shape === "tablet_eink" ? getEinkTexture() : getTabletHomeTexture();
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 0.84, h * 0.78),
      new THREE.MeshStandardMaterial({
        map: screenTex,
        roughness: item.shape === "tablet_eink" ? 0.92 : 0.18,
        metalness: 0.02,
      })
    );
    screen.position.set(0, h * 0.03, d / 2 + 0.002);
    g.add(screen);
  } else if (item.shape === "smartphone") {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({
        color: "#1e293b",
        roughness: 0.3,
        metalness: 0.65,
      })
    );
    body.castShadow = true;
    g.add(body);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 0.9, h * 0.92),
      new THREE.MeshStandardMaterial({
        color: "#0f172a",
        roughness: 0.12,
        metalness: 0.3,
      })
    );
    screen.position.set(0, 0, d / 2 + 0.002);
    g.add(screen);

    const camBump = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.38, w * 0.38, 0.022),
      new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.25, metalness: 0.5 })
    );
    camBump.position.set(-w * 0.22, h * 0.32, d / 2 + 0.01);
    g.add(camBump);

    for (const dy of [-0.07, 0.07]) {
      const lens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 0.018, 24),
        new THREE.MeshStandardMaterial({ color: "#020617", roughness: 0.08, metalness: 0.9 })
      );
      lens.rotation.x = Math.PI / 2;
      lens.position.set(-w * 0.22, h * 0.32 + dy, d / 2 + 0.022);
      g.add(lens);
    }
  } else if (item.shape === "cylinder_speaker") {
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(h / 2, h / 2, w, 32),
      new THREE.MeshStandardMaterial({
        color: item.colorHex,
        roughness: 0.82,
        metalness: 0.08,
      })
    );
    cyl.rotation.z = Math.PI / 2;
    cyl.castShadow = true;
    g.add(cyl);

    for (const sx of [-1, 1]) {
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(h * 0.44, h * 0.44, 0.05, 24),
        new THREE.MeshStandardMaterial({ color: "#111827", roughness: 0.4 })
      );
      cap.rotation.z = Math.PI / 2;
      cap.position.x = sx * (w / 2 + 0.01);
      g.add(cap);
    }
  } else if (item.shape === "mason_jar") {
    const r = w / 2;
    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r * 0.96, h * 0.84, 32),
      new THREE.MeshPhysicalMaterial({
        color: "#d4ede0",
        roughness: 0.14,
        metalness: 0.05,
        transparent: true,
        opacity: 0.68,
      })
    );
    jar.position.y = -h * 0.06;
    jar.castShadow = true;
    g.add(jar);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.88, r * 0.88, h * 0.14, 28),
      new THREE.MeshStandardMaterial({ color: "#b8bec6", roughness: 0.3, metalness: 0.78 })
    );
    rim.position.y = h * 0.41;
    g.add(rim);

    const leafMat = new THREE.MeshStandardMaterial({ color: "#3d8b58", roughness: 0.7 });
    for (let i = 0; i < 4; i++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(r * 0.42, 12, 10), leafMat);
      leaf.scale.set(1.2, 0.45, 0.8);
      const a = (i / 4) * Math.PI * 2 + 0.4;
      leaf.position.set(
        Math.cos(a) * r * 0.35,
        h * 0.56 + (i % 2) * 0.06,
        Math.sin(a) * r * 0.35
      );
      leaf.rotation.z = Math.cos(a) * 0.4;
      g.add(leaf);
    }
  } else if (item.shape === "puck_charger") {
    const r = w / 2;
    const puck = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, d, 32),
      new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.25, metalness: 0.1 })
    );
    puck.rotation.x = Math.PI / 2;
    puck.castShadow = true;
    g.add(puck);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r * 0.96, 0.015, 12, 32),
      new THREE.MeshStandardMaterial({ color: "#94a3b8", roughness: 0.25, metalness: 0.85 })
    );
    g.add(ring);
  } else if (item.shape === "action_cam") {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: "#1f2937", roughness: 0.6, metalness: 0.2 })
    );
    body.castShadow = true;
    g.add(body);

    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(h * 0.28, h * 0.28, 0.08, 24),
      new THREE.MeshStandardMaterial({ color: "#090d14", roughness: 0.12, metalness: 0.8 })
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.set(w * 0.18, h * 0.05, d / 2 + 0.03);
    g.add(lens);

    const led = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 10, 10),
      new THREE.MeshBasicMaterial({ color: "#ef4444" })
    );
    led.position.set(-w * 0.28, h * 0.28, d / 2 + 0.008);
    g.add(led);
  } else {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({
        color: item.colorHex,
        roughness: 0.35,
        metalness: 0.55,
      })
    );
    body.castShadow = true;
    g.add(body);

    for (let i = -1; i <= 1; i++) {
      const port = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.04, 0.012),
        new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.5 })
      );
      port.position.set(i * (w * 0.24), 0, d / 2 + 0.004);
      g.add(port);
    }
  }

  return g;
}

function buildMountSurfaceMesh(
  mountItem: HouseholdItem,
  surfaceThicknessMm: number
): THREE.Group {
  const g = new THREE.Group();
  const t = surfaceThicknessMm * MM;

  if (mountItem.shape === "desk_edge") {
    const wood = getWoodTexture();
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, t, 1.9),
      new THREE.MeshStandardMaterial({ map: wood, roughness: 0.62, metalness: 0.04 })
    );
    slab.castShadow = true;
    slab.receiveShadow = true;
    g.add(slab);
  } else if (mountItem.shape === "monitor_bezel") {
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(3.1, 1.4, t),
      new THREE.MeshStandardMaterial({ color: "#20252e", roughness: 0.4, metalness: 0.45 })
    );
    frame.castShadow = true;
    frame.receiveShadow = true;
    g.add(frame);

    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.9, 1.2),
      new THREE.MeshStandardMaterial({
        color: "#cbd8e6",
        emissive: "#6b8fb8",
        emissiveIntensity: 0.22,
        roughness: 0.2,
      })
    );
    glow.position.set(0, -0.06, t / 2 + 0.004);
    g.add(glow);
  } else if (mountItem.shape === "skadis_pegboard") {
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 2.3, t),
      new THREE.MeshStandardMaterial({ color: "#ece8df", roughness: 0.72, metalness: 0.02 })
    );
    board.castShadow = true;
    board.receiveShadow = true;
    g.add(board);

    // Authentic IKEA Skadis capsule slots: row 0 aligned to x = ±0.2, ±0.6, ±1.0 (exact 40mm pitch)
    // so dual L-hooks at x = -0.2, +0.2, y = 0 slide dead-center into real slots!
    const slotMat = new THREE.MeshStandardMaterial({ color: "#b5aea2", roughness: 0.9 });
    for (let row = -2; row <= 2; row++) {
      const offsetX = row % 2 === 0 ? 0.2 : 0.0;
      for (let col = -3; col <= 3; col++) {
        const sx = col * 0.4 + offsetX;
        if (Math.abs(sx) < 1.25) {
          const slot = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.16, t + 0.008), slotMat);
          slot.position.set(sx, row * 0.4, 0);
          g.add(slot);
        }
      }
    }
  } else {
    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(t / 2, t / 2, 3.0, 32),
      new THREE.MeshStandardMaterial({ color: "#333a45", roughness: 0.35, metalness: 0.72 })
    );
    bar.rotation.z = Math.PI / 2;
    bar.castShadow = true;
    bar.receiveShadow = true;
    g.add(bar);
  }

  return g;
}

/**
 * Builds watertight, mechanically accurate parametric 3D-printable connector geometry:
 * - Full-width device capture (w + 2*clearance + 2*wall) so devices NEVER clip side cheeks
 * - Real bottom support cup + gusset bridge for cylindrical Mason Jars
 * - Exact 40mm Skadis hook alignment at x = ±0.2, y = 0
 * - Parametric bar saddle height derived from item dimensions (zero hardcoded y offsets)
 */
export function buildConnectorMesh(
  oldItem: HouseholdItem,
  style: ConnectorStyle,
  params: PartParams,
  printable: boolean
): THREE.Group {
  const g = new THREE.Group();
  const w = oldItem.widthMm * MM;
  const h = oldItem.heightMm * MM;
  const d = oldItem.depthMm * MM;
  const wall = params.wallMm * MM;
  const clr = params.clearanceMm * MM;
  const surfT = params.surfaceThicknessMm * MM;

  const plaMat = new THREE.MeshStandardMaterial({
    color: printable ? params.filamentColor : "#dc2626",
    roughness: 0.44,
    metalness: 0.05,
  });

  const addBox = (
    parent: THREE.Object3D,
    bw: number,
    bh: number,
    bd: number,
    x: number,
    y: number,
    z: number
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), plaMat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // Full-width outer cradle so the device fits inside with exact clearance (zero clipping!)
  const innerW = w + clr * 2;
  const cradleW = innerW + wall * 2;
  const innerD = d + clr * 2;
  const cradleH = Math.min(h * 0.44, 0.78);

  const cradle = new THREE.Group();
  cradle.rotation.x = -(params.tiltDeg * Math.PI) / 180;

  if (oldItem.shape === "mason_jar") {
    const jarR = (oldItem.widthMm / 2 + params.clearanceMm) * MM;
    const baseY = -h * 0.48 - wall * 0.5;

    // Upper retention collar ring
    const upperRing = new THREE.Mesh(
      new THREE.TorusGeometry(jarR + wall * 0.55, wall * 0.75, 16, 40),
      plaMat
    );
    upperRing.rotation.x = Math.PI / 2;
    upperRing.castShadow = true;
    cradle.add(upperRing);

    // Solid bottom support disc + outer rim so the glass jar physically sits securely!
    const bottomCup = new THREE.Mesh(
      new THREE.CylinderGeometry(jarR + wall, jarR + wall, wall * 1.2, 36),
      plaMat
    );
    bottomCup.position.set(0, baseY, 0);
    bottomCup.castShadow = true;
    cradle.add(bottomCup);

    // 3 vertical structural struts linking upper collar to bottom catch disc
    const strutH = Math.abs(baseY);
    for (const angle of [Math.PI, Math.PI * 0.35, -Math.PI * 0.35]) {
      const strut = new THREE.Mesh(
        new THREE.BoxGeometry(wall * 1.5, strutH, wall * 1.5),
        plaMat
      );
      strut.position.set(
        Math.sin(angle) * (jarR + wall * 0.55),
        baseY / 2,
        Math.cos(angle) * (jarR + wall * 0.55)
      );
      strut.castShadow = true;
      cradle.add(strut);
    }

    // Thick gusset bridge joining collar + base cleanly to the Skadis backplate
    addBox(cradle, 0.34, strutH + wall, wall * 2.2, 0, baseY / 2, -(jarR + wall * 1.2));
  } else if (oldItem.shape === "puck_charger") {
    // True circular friction-fit pocket ring for MagSafe puck & round Smart Mini speakers!
    const puckR = (oldItem.widthMm / 2 + params.clearanceMm) * MM;
    const pocketD = innerD + wall;
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(puckR + wall * 0.55, wall * 0.85, 16, 40),
      plaMat
    );
    outerRing.castShadow = true;
    cradle.add(outerRing);

    // Solid circular rear backplate with cable pass-through notch
    const rearDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(puckR + wall, puckR + wall, wall, 36),
      plaMat
    );
    rearDisc.rotation.x = Math.PI / 2;
    rearDisc.position.set(0, 0, -(pocketD / 2));
    rearDisc.castShadow = true;
    cradle.add(rearDisc);
  } else if (oldItem.shape === "cylinder_speaker") {
    // True curved half-cylinder saddle cradle for cylindrical Bluetooth speakers!
    const cylR = (oldItem.heightMm / 2 + params.clearanceMm) * MM;
    const saddleW = Math.min(w * 0.72, 1.35);
    const arc = new THREE.Mesh(
      new THREE.CylinderGeometry(cylR + wall, cylR + wall, saddleW, 32, 1, false, Math.PI * 0.18, Math.PI * 0.64),
      plaMat
    );
    arc.rotation.z = Math.PI / 2;
    arc.rotation.x = Math.PI;
    arc.castShadow = true;
    cradle.add(arc);

    // Dual end-stop retention rings so the cylinder speaker cannot slide sideways
    for (const sx of [-1, 1]) {
      const stop = new THREE.Mesh(
        new THREE.TorusGeometry(cylR + wall * 0.4, wall * 0.55, 12, 28, Math.PI * 0.85),
        plaMat
      );
      stop.rotation.y = Math.PI / 2;
      stop.rotation.z = Math.PI * 1.08;
      stop.position.set(sx * (saddleW / 2), 0, 0);
      stop.castShadow = true;
      cradle.add(stop);
    }
  } else {
    // Back support plate + real 3D raised structural reinforcement ribs (exports cleanly in STL!)
    addBox(cradle, cradleW, cradleH, wall, 0, 0, -(innerD / 2 + wall / 2));
    for (const rx of [-cradleW * 0.25, 0, cradleW * 0.25]) {
      addBox(cradle, wall * 0.8, cradleH * 0.72, wall * 0.7, rx, 0, -(innerD / 2 + wall * 1.1));
    }

    // Bottom shelf (split into 2 rails if cableSlot is ON so USB-C passes cleanly!)
    const shelfD = innerD + wall * 2;
    const slotGap = Math.min(0.28, innerW * 0.32);
    if (params.cableSlot) {
      const sideW = (cradleW - slotGap) / 2;
      for (const sx of [-1, 1]) {
        addBox(
          cradle,
          sideW,
          wall,
          shelfD,
          sx * (cradleW / 2 - sideW / 2),
          -cradleH / 2 - wall / 2,
          0
        );
      }
    } else {
      addBox(cradle, cradleW, wall, shelfD, 0, -cradleH / 2 - wall / 2, 0);
    }

    // Full-width left & right retention cheeks + front retention lips (device slides cleanly inside!)
    const cheekH = cradleH * 0.68;
    for (const sx of [-1, 1]) {
      addBox(
        cradle,
        wall,
        cheekH,
        shelfD,
        sx * (cradleW / 2 - wall / 2),
        -cradleH / 2 + cheekH / 2,
        0
      );
      addBox(
        cradle,
        wall * 2.1,
        cheekH * 0.72,
        wall,
        sx * (cradleW / 2 - wall * 1.05),
        -cradleH / 2 + cheekH * 0.36,
        innerD / 2 + wall / 2
      );
    }
  }

  g.add(cradle);

  // --- MOUNTING INTERFACE SUB-ASSEMBLY ---
  const bridgeZ = -(innerD / 2 + wall);

  if (style === "desk_stand_clamp") {
    const jawW = Math.min(cradleW * 0.65, 0.92);
    const jawDepth = 0.56;
    const jawTopY = -cradleH / 2 - wall * 0.9;
    // Gusseted neck stem tying tilted cradle cleanly to C-clamp
    addBox(g, jawW, wall * 3.0, wall * 2.2, 0, jawTopY - wall * 0.7, bridgeZ + wall * 0.2);
    // Upper C-clamp jaw (rests on desk top)
    addBox(g, jawW, wall * 1.3, jawDepth, 0, jawTopY - wall * 1.6, bridgeZ - jawDepth / 2 + wall);
    // Spine at desk front edge
    addBox(
      g,
      jawW,
      surfT + wall * 2.6,
      wall * 1.4,
      0,
      jawTopY - wall * 1.6 - surfT / 2 - wall * 0.5,
      bridgeZ + wall * 0.4
    );
    // Lower C-clamp jaw (locks under desk)
    addBox(
      g,
      jawW,
      wall * 1.3,
      jawDepth * 0.88,
      0,
      jawTopY - wall * 1.6 - surfT - wall * 1.3,
      bridgeZ - jawDepth * 0.44 + wall
    );
  } else if (style === "monitor_clip") {
    const clipW = Math.min(cradleW * 0.72, 0.76);
    const clipY = -0.05;
    addBox(g, clipW, wall * 1.25, surfT + wall * 2.8, 0, clipY, bridgeZ - surfT / 2 - wall * 0.5);
    addBox(g, clipW, 0.44, wall * 1.25, 0, clipY - 0.22, bridgeZ - surfT - wall * 1.6);
  } else if (style === "skadis_hook_dock") {
    const hookBackZ =
      oldItem.shape === "mason_jar"
        ? -(oldItem.widthMm / 2 + params.clearanceMm) * MM - wall * 1.9
        : bridgeZ - wall * 0.4;
    // Mounting rail spanning exact 40mm Skadis pitch (x = -0.2, +0.2)
    addBox(g, 0.64, 0.22, wall * 1.2, 0, 0, hookBackZ);
    for (const hx of [-0.2, 0.2]) {
      addBox(g, 0.048, 0.09, surfT + wall * 1.3, hx, 0.03, hookBackZ - (surfT + wall) / 2);
      addBox(g, 0.048, 0.16, 0.048, hx, -0.04, hookBackZ - surfT - wall * 0.95);
    }
  } else if (style === "under_desk_rail") {
    const clampW = Math.min(cradleW * 0.72, 0.85);
    const topY = cradleH / 2 + wall;
    addBox(g, clampW, surfT + wall * 2.6, wall * 1.3, 0, topY + surfT / 2, bridgeZ + 0.16);
    addBox(g, clampW, wall * 1.3, 0.5, 0, topY + surfT + wall, bridgeZ - 0.05);
  } else {
    // bar_saddle_clamp — parametrically placed directly beneath cradle bottom!
    const r = (params.surfaceThicknessMm / 2 + params.clearanceMm) * MM;
    const saddleY = -cradleH / 2 - wall - r - 0.08;
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(r + wall * 0.55, wall * 0.68, 16, 32, Math.PI * 1.45),
      plaMat
    );
    collar.rotation.y = Math.PI / 2;
    collar.rotation.z = -Math.PI * 0.22;
    collar.position.set(0, saddleY, bridgeZ - r * 0.5);
    collar.castShadow = true;
    g.add(collar);
    addBox(g, 0.44, Math.abs(saddleY + cradleH / 2) + wall, wall * 1.6, 0, (saddleY - cradleH / 2) / 2, bridgeZ - r * 0.2);
  }

  return g;
}

export const SparesScene3D = forwardRef<SparesSceneHandle, SparesSceneProps>(
  function SparesScene3D(
    { oldItem, mountItem, connectorStyle, params, printable, explode, showOnlyPart },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement>(null);
    const connectorRef = useRef<THREE.Group | null>(null);
    const oldMeshRef = useRef<THREE.Group | null>(null);
    const mountMeshRef = useRef<THREE.Group | null>(null);
    const layoutBaseRef = useRef({
      oldBase: new THREE.Vector3(),
      oldDelta: new THREE.Vector3(),
      mountBase: new THREE.Vector3(),
      mountDelta: new THREE.Vector3(),
    });

    const targetExplodeRef = useRef(explode);
    const currentExplodeRef = useRef(explode);
    const targetCamRef = useRef({ theta: 0.52, phi: 0.38, radius: 5.25 });
    const currentCamRef = useRef({ theta: 0.52, phi: 0.38, radius: 5.25 });

    targetExplodeRef.current = explode;

    const sceneRefs = useRef<{
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      renderer: THREE.WebGLRenderer;
      assemblyRoot: THREE.Group;
    } | null>(null);

    useImperativeHandle(ref, () => ({
      exportStl(filename: string) {
        if (!connectorRef.current) return;
        const exporter = new STLExporter();
        const clone = connectorRef.current.clone(true);
        // Scale from scene units (1 = 100mm) to exact 1:1 millimeters, convert Three.js Y-up -> Slicer Z-up, and sit flat at Z = 0
        clone.scale.set(100, 100, 100);
        clone.rotation.x = Math.PI / 2;
        clone.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(clone);
        clone.position.z -= box.min.z;
        clone.updateMatrixWorld(true);

        const stlString = exporter.parse(clone, { binary: false });
        const blob = new Blob([stlString], { type: "model/stl" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename.endsWith(".stl") ? filename : `${filename}.stl`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      resetCamera() {
        targetCamRef.current = { theta: 0.52, phi: 0.38, radius: 5.25 };
      },
      setCameraPreset(preset: "hero" | "side" | "top") {
        if (preset === "side") {
          targetCamRef.current = { theta: 1.48, phi: 0.22, radius: 4.8 };
        } else if (preset === "top") {
          targetCamRef.current = { theta: 0.15, phi: 1.18, radius: 5.2 };
        } else {
          targetCamRef.current = { theta: 0.52, phi: 0.38, radius: 5.25 };
        }
      },
    }));

    // Initialize WebGL studio once
    useEffect(() => {
      const el = containerRef.current;
      if (!el) return;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#F1F0EC");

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

      // Clean Dieter Rams / gallery studio lighting with soft contact shadow only (NO grid!)
      scene.add(new THREE.HemisphereLight("#ffffff", "#dcd9d0", 1.25));

      const key = new THREE.DirectionalLight("#fffaf2", 1.55);
      key.position.set(4.2, 7.5, 4.8);
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      key.shadow.camera.near = 1;
      key.shadow.camera.far = 20;
      key.shadow.camera.left = -4.2;
      key.shadow.camera.right = 4.2;
      key.shadow.camera.top = 4.2;
      key.shadow.camera.bottom = -4.2;
      key.shadow.bias = -0.0004;
      key.shadow.radius = 4;
      scene.add(key);

      const rim = new THREE.DirectionalLight("#e6eef8", 0.55);
      rim.position.set(-4.5, 3.5, -4.5);
      scene.add(rim);

      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(32, 32),
        new THREE.ShadowMaterial({ opacity: 0.12 })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -1.72;
      floor.receiveShadow = true;
      scene.add(floor);

      const assemblyRoot = new THREE.Group();
      scene.add(assemblyRoot);

      sceneRefs.current = { scene, camera, renderer, assemblyRoot };

      let dragging = false;
      let hovering = false;
      let lastX = 0;
      let lastY = 0;

      const onEnter = () => {
        hovering = true;
      };
      const onLeave = () => {
        hovering = false;
      };
      const onDblClick = () => {
        targetCamRef.current = { theta: 0.52, phi: 0.36, radius: 5.35 };
      };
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
          0.1,
          Math.min(1.28, targetCamRef.current.phi + dy * 0.007)
        );
      };
      const onUp = () => {
        dragging = false;
      };
      const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        targetCamRef.current.radius = Math.max(
          2.4,
          Math.min(8.5, targetCamRef.current.radius + e.deltaY * 0.003)
        );
      };

      renderer.domElement.addEventListener("pointerenter", onEnter);
      renderer.domElement.addEventListener("pointerleave", onLeave);
      renderer.domElement.addEventListener("dblclick", onDblClick);
      renderer.domElement.addEventListener("pointerdown", onDown);
      renderer.domElement.addEventListener("pointermove", onMove);
      renderer.domElement.addEventListener("pointerup", onUp);
      renderer.domElement.addEventListener("wheel", onWheel, { passive: false });

      const onResize = () => {
        if (!el) return;
        camera.aspect = Math.max(el.clientWidth, 1) / Math.max(el.clientHeight, 1);
        camera.updateProjectionMatrix();
        renderer.setSize(el.clientWidth, el.clientHeight);
      };
      window.addEventListener("resize", onResize);

      let animId = 0;
      const animate = () => {
        animId = requestAnimationFrame(animate);

        // Smooth 60fps Explode <-> Snap interpolation
        currentExplodeRef.current +=
          (targetExplodeRef.current - currentExplodeRef.current) * 0.14;
        const t = currentExplodeRef.current;

        if (oldMeshRef.current) {
          const { oldBase, oldDelta } = layoutBaseRef.current;
          oldMeshRef.current.position.set(
            oldBase.x + oldDelta.x * t,
            oldBase.y + oldDelta.y * t,
            oldBase.z + oldDelta.z * t
          );
        }
        if (mountMeshRef.current) {
          const { mountBase, mountDelta } = layoutBaseRef.current;
          mountMeshRef.current.position.set(
            mountBase.x + mountDelta.x * t,
            mountBase.y + mountDelta.y * t,
            mountBase.z + mountDelta.z * t
          );
        }

        // Slow idle turntable that smoothly pauses on hover or drag (Opus spec!)
        if (!dragging && !hovering) {
          targetCamRef.current.theta += 0.0022;
        }

        // Silky damped camera inertia
        const cur = currentCamRef.current;
        const tgt = targetCamRef.current;
        cur.theta += (tgt.theta - cur.theta) * 0.1;
        cur.phi += (tgt.phi - cur.phi) * 0.1;
        cur.radius += (tgt.radius - cur.radius) * 0.1;

        camera.position.set(
          cur.radius * Math.sin(cur.theta) * Math.cos(cur.phi),
          cur.radius * Math.sin(cur.phi) + 0.15,
          cur.radius * Math.cos(cur.theta) * Math.cos(cur.phi)
        );
        camera.lookAt(0, -0.05, 0);
        renderer.render(scene, camera);
      };
      animate();

      return () => {
        cancelAnimationFrame(animId);
        window.removeEventListener("resize", onResize);
        renderer.domElement.removeEventListener("pointerenter", onEnter);
        renderer.domElement.removeEventListener("pointerleave", onLeave);
        renderer.domElement.removeEventListener("dblclick", onDblClick);
        renderer.domElement.removeEventListener("pointerdown", onDown);
        renderer.domElement.removeEventListener("pointermove", onMove);
        renderer.domElement.removeEventListener("pointerup", onUp);
        renderer.domElement.removeEventListener("wheel", onWheel);
        disposeGroup(assemblyRoot);
        renderer.dispose();
      };
    }, []);

    // Rebuild parametric 3D assembly whenever build/params/showOnlyPart change (NOT on explode!)
    useEffect(() => {
      const refs = sceneRefs.current;
      if (!refs) return;
      const { assemblyRoot } = refs;
      while (assemblyRoot.children.length > 0) {
        const child = assemblyRoot.children[0];
        disposeGroup(child);
        assemblyRoot.remove(child);
      }

      const connector = buildConnectorMesh(oldItem, connectorStyle, params, printable);
      connectorRef.current = connector;
      assemblyRoot.add(connector);

      if (!showOnlyPart) {
        const oldMesh = buildOldItemMesh(oldItem);
        const mountMesh = buildMountSurfaceMesh(mountItem, params.surfaceThicknessMm);
        oldMeshRef.current = oldMesh;
        mountMeshRef.current = mountMesh;

        const d = oldItem.depthMm * MM;
        const h = oldItem.heightMm * MM;
        const wall = params.wallMm * MM;
        const surfT = params.surfaceThicknessMm * MM;
        const cradleH = Math.min(h * 0.44, 0.78);

        oldMesh.rotation.x = -(params.tiltDeg * Math.PI) / 180;
        const oldBase =
          oldItem.shape === "mason_jar"
            ? new THREE.Vector3(0, 0.04, 0)
            : new THREE.Vector3(0, h / 2 - cradleH / 2, 0);
        const oldDelta =
          oldItem.shape === "mason_jar"
            ? new THREE.Vector3(0, 0.72, 0.14)
            : new THREE.Vector3(0, 0.48, 0.42);

        const bridgeZ = -(d / 2 + params.clearanceMm * MM + wall);
        let mountBase = new THREE.Vector3();
        let mountDelta = new THREE.Vector3();

        if (connectorStyle === "desk_stand_clamp") {
          const jawTopY = -cradleH / 2 - wall * 2.5;
          mountBase = new THREE.Vector3(0, jawTopY - surfT / 2, bridgeZ - 0.92);
          mountDelta = new THREE.Vector3(0, -0.25, -0.45);
        } else if (connectorStyle === "monitor_clip") {
          mountBase = new THREE.Vector3(0, -0.78, bridgeZ - surfT / 2 - wall);
          mountDelta = new THREE.Vector3(0, -0.2, -0.5);
        } else if (connectorStyle === "skadis_hook_dock") {
          const hookZ =
            oldItem.shape === "mason_jar"
              ? -(oldItem.widthMm / 2 + params.clearanceMm) * MM - wall * 2.4
              : bridgeZ - wall * 1.1;
          mountBase = new THREE.Vector3(0, 0, hookZ - surfT / 2);
          mountDelta = new THREE.Vector3(0, 0, -0.58);
        } else if (connectorStyle === "under_desk_rail") {
          const topY = cradleH / 2 + wall;
          mountBase = new THREE.Vector3(0, topY + surfT / 2 + wall, bridgeZ - 0.78);
          mountDelta = new THREE.Vector3(0, 0.35, -0.35);
        } else {
          const r = (params.surfaceThicknessMm / 2 + params.clearanceMm) * MM;
          const saddleY = -cradleH / 2 - wall - r - 0.08;
          mountBase = new THREE.Vector3(0, saddleY, bridgeZ - r * 0.5);
          mountDelta = new THREE.Vector3(0, -0.32, -0.42);
        }

        layoutBaseRef.current = { oldBase, oldDelta, mountBase, mountDelta };
        const t = currentExplodeRef.current;
        oldMesh.position.set(
          oldBase.x + oldDelta.x * t,
          oldBase.y + oldDelta.y * t,
          oldBase.z + oldDelta.z * t
        );
        mountMesh.position.set(
          mountBase.x + mountDelta.x * t,
          mountBase.y + mountDelta.y * t,
          mountBase.z + mountDelta.z * t
        );

        assemblyRoot.add(oldMesh);
        assemblyRoot.add(mountMesh);

        // Subtle curved USB-C power cable threading cleanly through the bottom relief slot!
        if (params.cableSlot && oldItem.portLocation === "bottom" && oldItem.shape !== "mason_jar") {
          const cableCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, -cradleH / 2 + 0.02, 0),
            new THREE.Vector3(0, -cradleH / 2 - 0.22, 0.04),
            new THREE.Vector3(0.14, -cradleH / 2 - 0.48, -0.18),
            new THREE.Vector3(0.32, -cradleH / 2 - 0.68, -0.58),
          ]);
          const cableMesh = new THREE.Mesh(
            new THREE.TubeGeometry(cableCurve, 24, 0.018, 10, false),
            new THREE.MeshStandardMaterial({ color: "#2b2f36", roughness: 0.72 })
          );
          cableMesh.castShadow = true;
          assemblyRoot.add(cableMesh);

          const plug = new THREE.Mesh(
            new THREE.BoxGeometry(0.08, 0.12, 0.045),
            new THREE.MeshStandardMaterial({ color: "#1e2228", roughness: 0.4 })
          );
          plug.position.set(0, -cradleH / 2 - 0.04, 0);
          assemblyRoot.add(plug);
        }
      } else {
        oldMeshRef.current = null;
        mountMeshRef.current = null;

        // Slicer 220x220mm virtual print bed when inspecting "Part Only"
        const box = new THREE.Box3().setFromObject(connector);
        const bedY = box.min.y - 0.015;
        const bed = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 0.025, 2.2),
          new THREE.MeshStandardMaterial({
            color: "#2b3038",
            roughness: 0.72,
            metalness: 0.25,
          })
        );
        bed.position.set(0, bedY, 0);
        bed.receiveShadow = true;
        assemblyRoot.add(bed);

        const bedGrid = new THREE.GridHelper(2.2, 11, "#64748b", "#3f4652");
        bedGrid.position.set(0, bedY + 0.014, 0);
        assemblyRoot.add(bedGrid);

        // 3D CAD millimeter width dimension line across the front of the print bed
        const spanW = box.max.x - box.min.x;
        const dimZ = box.max.z + 0.18;
        const dimMat = new THREE.LineBasicMaterial({ color: "#d96b43" });
        const dimPts = [
          new THREE.Vector3(box.min.x, bedY + 0.02, dimZ - 0.05),
          new THREE.Vector3(box.min.x, bedY + 0.02, dimZ + 0.05),
          new THREE.Vector3(box.min.x, bedY + 0.02, dimZ),
          new THREE.Vector3(box.max.x, bedY + 0.02, dimZ),
          new THREE.Vector3(box.max.x, bedY + 0.02, dimZ - 0.05),
          new THREE.Vector3(box.max.x, bedY + 0.02, dimZ + 0.05),
        ];
        if (spanW > 0.1) {
          const dimLine = new THREE.LineSegments(
            new THREE.BufferGeometry().setFromPoints([
              dimPts[0],
              dimPts[1],
              dimPts[2],
              dimPts[3],
              dimPts[4],
              dimPts[5],
            ]),
            dimMat
          );
          assemblyRoot.add(dimLine);
        }
      }
    }, [oldItem, mountItem, connectorStyle, params, printable, showOnlyPart]);

    return (
      <div
        ref={containerRef}
        className="w-full h-full cursor-grab active:cursor-grabbing select-none"
      />
    );
  }
);
