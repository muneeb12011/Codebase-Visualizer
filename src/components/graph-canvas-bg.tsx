import { useEffect, useRef } from "react";

interface Node3D {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  r: number;
  color: string;
  connections: number[];
  pulse: number;
  pulseSpeed: number;
}

const COLORS = [
  "#6366f1", "#8b5cf6", "#a78bfa", "#818cf8",
  "#34d399", "#22d3ee", "#60a5fa", "#f472b6",
];

function project(x: number, y: number, z: number, cx: number, cy: number, fov: number) {
  const scale = fov / (fov + z);
  return { sx: cx + x * scale, sy: cy + y * scale, scale };
}

export function GraphCanvasBg() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    let width = window.innerWidth;
    let height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    // Generate 3D nodes
    const NODE_COUNT = 60;
    const SPREAD = 350;
    const nodes: Node3D[] = Array.from({ length: NODE_COUNT }, (_, i) => ({
      x: (Math.random() - 0.5) * SPREAD * 2,
      y: (Math.random() - 0.5) * SPREAD * 1.2,
      z: (Math.random() - 0.5) * SPREAD * 2,
      vx: (Math.random() - 0.5) * 0.12,
      vy: (Math.random() - 0.5) * 0.08,
      vz: (Math.random() - 0.5) * 0.12,
      r: 2.5 + Math.random() * 4,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      connections: [],
      pulse: Math.random() * Math.PI * 2,
      pulseSpeed: 0.02 + Math.random() * 0.03,
    }));

    // Build connections (nearby nodes)
    nodes.forEach((n, i) => {
      nodes.forEach((m, j) => {
        if (i >= j) return;
        const dx = n.x - m.x, dy = n.y - m.y, dz = n.z - m.z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist < 140 && n.connections.length < 4 && m.connections.length < 4) {
          n.connections.push(j);
        }
      });
    });

    let rotY = 0;
    let rotX = 0;
    let targetRotY = 0;
    let targetRotX = 0;
    let mouseX = width / 2;
    let mouseY = height / 2;
    let t = 0;

    const onMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    };
    window.addEventListener("mousemove", onMouseMove);

    const onResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };
    window.addEventListener("resize", onResize);

    function draw() {
      frameRef.current = requestAnimationFrame(draw);
      t += 0.005;

      // Smooth mouse parallax + slow auto-rotate
      targetRotY = (mouseX / width - 0.5) * 0.4 + t * 0.12;
      targetRotX = (mouseY / height - 0.5) * 0.25;
      rotY += (targetRotY - rotY) * 0.04;
      rotX += (targetRotX - rotX) * 0.04;

      ctx.fillStyle = "rgba(8,8,15,0.88)";
      ctx.fillRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const FOV = 500;

      // Rotate + project nodes
      const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX), sinX = Math.sin(rotX);

      type Proj = { sx: number; sy: number; scale: number; z: number; idx: number };
      const projected: Proj[] = nodes.map((n, i) => {
        // Move
        n.x += n.vx; n.y += n.vy; n.z += n.vz;
        if (Math.abs(n.x) > SPREAD) n.vx *= -1;
        if (Math.abs(n.y) > SPREAD * 0.7) n.vy *= -1;
        if (Math.abs(n.z) > SPREAD) n.vz *= -1;
        n.pulse += n.pulseSpeed;

        // Rotate Y
        const x1 = n.x * cosY - n.z * sinY;
        const z1 = n.x * sinY + n.z * cosY;
        // Rotate X
        const y2 = n.y * cosX - z1 * sinX;
        const z2 = n.y * sinX + z1 * cosX;

        const p = project(x1, y2, z2, cx, cy, FOV);
        return { ...p, z: z2, idx: i };
      });

      // Sort by z (back to front)
      projected.sort((a, b) => a.z - b.z);

      // Draw edges
      projected.forEach(({ sx, sy, scale, idx }) => {
        const n = nodes[idx];
        n.connections.forEach((j) => {
          const pj = projected.find((p) => p.idx === j);
          if (!pj) return;
          const avgScale = (scale + pj.scale) * 0.5;
          const alpha = Math.max(0, avgScale * 0.35);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(pj.sx, pj.sy);
          const sameColor = n.color === nodes[j].color;
          ctx.strokeStyle = sameColor
            ? n.color + Math.floor(alpha * 255).toString(16).padStart(2, "0")
            : `rgba(99,102,241,${alpha * 0.6})`;
          ctx.lineWidth = avgScale * 0.8;
          ctx.stroke();
        });
      });

      // Draw nodes
      projected.forEach(({ sx, sy, scale, idx }) => {
        const n = nodes[idx];
        const r = n.r * scale * (1 + Math.sin(n.pulse) * 0.15);
        const alpha = Math.min(1, scale * 1.4);

        // Glow
        const grd = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 3.5);
        grd.addColorStop(0, n.color + Math.floor(alpha * 80).toString(16).padStart(2, "0"));
        grd.addColorStop(1, "transparent");
        ctx.beginPath();
        ctx.arc(sx, sy, r * 3.5, 0, Math.PI * 2);
        ctx.fillStyle = grd;
        ctx.fill();

        // Core
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fillStyle = n.color + Math.floor(alpha * 210).toString(16).padStart(2, "0");
        ctx.fill();

        // Highlight
        ctx.beginPath();
        ctx.arc(sx - r * 0.3, sy - r * 0.3, r * 0.35, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${alpha * 0.45})`;
        ctx.fill();
      });
    }

    draw();

    return () => {
      cancelAnimationFrame(frameRef.current);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none"
      style={{ zIndex: 0 }}
    />
  );
}
