const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d', { alpha: false });

let width = 0;
let height = 0;
let nodes = [];
let edges = [];

const params = {
  size: 85,
  angle: 60,
  delta: 0,
  radius: 80,
  spring: 0.05,
  friction: 0.7,
  repulsion: 15
};

const mouse = { x: -1000, y: -1000 };

class Node {
  constructor(x, y) {
    this.originX = x;
    this.originY = y;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
  }

  update() {
    this.vx += (this.originX - this.x) * params.spring;
    this.vy += (this.originY - this.y) * params.spring;

    const dx = this.x - mouse.x;
    const dy = this.y - mouse.y;
    const r = params.radius;

    if (Math.abs(dx) < r && Math.abs(dy) < r) {
      const distSq = dx * dx + dy * dy;
      if (distSq < r * r) {
        const dist = Math.sqrt(distSq);
        const force = (r - dist) / r;
        const a = Math.atan2(dy, dx);
        this.vx += Math.cos(a) * force * params.repulsion;
        this.vy += Math.sin(a) * force * params.repulsion;
      }
    }

    this.vx *= params.friction;
    this.vy *= params.friction;
    this.x += this.vx;
    this.y += this.vy;
  }
}

function intersect(x1, y1, x2, y2, x3, y3, x4, y4) {
  const denom = (y4 - y3) * (x2 - x1) - (x4 - x3) * (y2 - y1);
  if (denom === 0) return null;
  const ua = ((x4 - x3) * (y1 - y3) - (y4 - y3) * (x1 - x3)) / denom;
  return {
    x: x1 + ua * (x2 - x1),
    y: y1 + ua * (y2 - y1)
  };
}

function buildGrid() {
  const dpr = window.devicePixelRatio || 1;
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = width + 'px';
  canvas.style.height = height + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  nodes = [];
  edges = [];

  const s = params.size;
  const cols = Math.ceil(width / s) + 1;
  const rows = Math.ceil(height / s) + 1;
  const angleRad = (params.angle * Math.PI) / 180;
  const offset = params.delta;
  const rayLen = 2000;

  for (let i = -1; i < cols; i++) {
    for (let j = -1; j < rows; j++) {
      const x = i * s;
      const y = j * s;

      const nTRTop = new Node(x + s / 2 + offset, y);
      const nTRRight = new Node(x + s, y + s / 2 - offset);
      const nBRRight = new Node(x + s, y + s / 2 + offset);
      const nBRBottom = new Node(x + s / 2 + offset, y + s);
      const nBLBottom = new Node(x + s / 2 - offset, y + s);
      const nBLLeft = new Node(x, y + s / 2 + offset);
      const nTLLeft = new Node(x, y + s / 2 - offset);
      const nTLTop = new Node(x + s / 2 - offset, y);

      nodes.push(
        nTRTop, nTRRight,
        nBRRight, nBRBottom,
        nBLBottom, nBLLeft,
        nTLLeft, nTLTop
      );

      const corners = [
        [nTRTop, Math.PI / 2 - angleRad, nTRRight, Math.PI + angleRad],
        [nBRRight, Math.PI - angleRad, nBRBottom, -Math.PI / 2 + angleRad],
        [nBLBottom, -Math.PI / 2 - angleRad, nBLLeft, angleRad],
        [nTLLeft, -angleRad, nTLTop, Math.PI / 2 + angleRad]
      ];

      for (const [n1, a1, n2, a2] of corners) {
        const p = intersect(
          n1.x, n1.y, n1.x + Math.cos(a1) * rayLen, n1.y + Math.sin(a1) * rayLen,
          n2.x, n2.y, n2.x + Math.cos(a2) * rayLen, n2.y + Math.sin(a2) * rayLen
        );
        if (p) {
          const center = new Node(p.x, p.y);
          nodes.push(center);
          edges.push([n1, center], [n2, center]);
        }
      }
    }
  }
}

function animate() {
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, width, height);

  for (let i = 0; i < nodes.length; i++) {
    nodes[i].update();
  }

  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.beginPath();

  const active = [];

  for (let i = 0; i < edges.length; i++) {
    const [p1, p2] = edges[i];
    const d =
      Math.abs(p1.x - p1.originX) + Math.abs(p1.y - p1.originY) +
      Math.abs(p2.x - p2.originX) + Math.abs(p2.y - p2.originY);

    if (d > 0.5) {
      active.push([p1, p2, d]);
    } else {
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
    }
  }
  ctx.stroke();

  for (let i = 0; i < active.length; i++) {
    const [p1, p2, d] = active[i];
    const t = Math.min(d / 12, 1);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.strokeStyle = `rgba(0, 0, 0, ${0.5 + 0.5 * t})`;
    ctx.stroke();
  }

  requestAnimationFrame(animate);
}

const rebuildKeys = new Set(['size', 'angle', 'delta']);

Object.keys(params).forEach((key) => {
  const input = document.getElementById(key);
  const output = document.getElementById(key + '-val');
  input.addEventListener('input', () => {
    const val = parseFloat(input.value);
    params[key] = val;
    output.textContent = val;
    if (rebuildKeys.has(key)) {
      buildGrid();
    }
  });
});

window.addEventListener('mousemove', (e) => {
  if (e.target !== canvas) {
    mouse.x = -1000;
    mouse.y = -1000;
    return;
  }
  mouse.x = e.clientX;
  mouse.y = e.clientY;
});

window.addEventListener('mouseleave', () => {
  mouse.x = -1000;
  mouse.y = -1000;
});

window.addEventListener('touchstart', (e) => {
  if (e.target !== canvas) return;
  const touch = e.touches[0];
  mouse.x = touch.clientX;
  mouse.y = touch.clientY;
});

window.addEventListener('touchmove', (e) => {
  if (e.target !== canvas) return;
  e.preventDefault();
  const touch = e.touches[0];
  mouse.x = touch.clientX;
  mouse.y = touch.clientY;
}, { passive: false });

window.addEventListener('touchend', () => {
  mouse.x = -1000;
  mouse.y = -1000;
});

window.addEventListener('resize', buildGrid);

buildGrid();
animate();
