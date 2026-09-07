import { useEffect, useRef } from 'react';

type Node = { x: number; y: number; vx: number; vy: number; radius: number; accent: boolean };

function seededRandom(seed: number) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function NetworkField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const random = seededRandom(24071996);
    const nodes: Node[] = [];
    const pointer = { x: -1000, y: -1000, active: false };
    let width = 0;
    let height = 0;
    let animation = 0;
    let deviceScale = 1;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      deviceScale = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * deviceScale);
      canvas.height = Math.round(height * deviceScale);
      context.setTransform(deviceScale, 0, 0, deviceScale, 0, 0);
      const desired = Math.max(26, Math.min(54, Math.floor(width / 24)));
      while (nodes.length < desired) {
        nodes.push({
          x: random() * width,
          y: random() * height,
          vx: (random() - 0.5) * 0.16,
          vy: (random() - 0.5) * 0.16,
          radius: 1 + random() * 1.9,
          accent: random() > 0.87,
        });
      }
      nodes.length = desired;
    };

    const draw = () => {
      context.clearRect(0, 0, width, height);
      const dark = document.documentElement.dataset.theme === 'dark';
      const lineColor = dark ? '116, 196, 219' : '21, 91, 111';
      const nodeColor = dark ? '#bdeff3' : '#0f5363';
      const accentColor = '#e66c4f';

      for (let i = 0; i < nodes.length; i += 1) {
        const node = nodes[i];
        if (!reducedMotion) {
          node.x += node.vx;
          node.y += node.vy;
          if (node.x < -8 || node.x > width + 8) node.vx *= -1;
          if (node.y < -8 || node.y > height + 8) node.vy *= -1;
        }
        if (pointer.active) {
          const dx = node.x - pointer.x;
          const dy = node.y - pointer.y;
          const distance = Math.hypot(dx, dy);
          if (distance < 115 && distance > 0) {
            const strength = (115 - distance) / 115;
            node.x += (dx / distance) * strength * 0.85;
            node.y += (dy / distance) * strength * 0.85;
          }
        }

        for (let j = i + 1; j < nodes.length; j += 1) {
          const other = nodes[j];
          const distance = Math.hypot(node.x - other.x, node.y - other.y);
          if (distance < 128) {
            context.beginPath();
            context.moveTo(node.x, node.y);
            context.lineTo(other.x, other.y);
            context.strokeStyle = `rgba(${lineColor}, ${(1 - distance / 128) * 0.24})`;
            context.lineWidth = 0.75;
            context.stroke();
          }
        }

        context.beginPath();
        context.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        context.fillStyle = node.accent ? accentColor : nodeColor;
        context.globalAlpha = node.accent ? 0.85 : 0.5;
        context.fill();
        context.globalAlpha = 1;
      }

      if (pointer.active) {
        const gradient = context.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 155);
        gradient.addColorStop(0, dark ? 'rgba(125, 226, 228, .10)' : 'rgba(45, 142, 155, .10)');
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        context.fillStyle = gradient;
        context.fillRect(pointer.x - 155, pointer.y - 155, 310, 310);
      }
      if (!reducedMotion) animation = window.requestAnimationFrame(draw);
    };

    const onMove = (event: PointerEvent) => {
      if (!finePointer) return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      pointer.active = true;
    };
    const onLeave = () => { pointer.active = false; };
    const observer = new ResizeObserver(() => {
      resize();
      if (reducedMotion) draw();
    });
    observer.observe(canvas);
    canvas.addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('pointerleave', onLeave);
    resize();
    draw();

    return () => {
      window.cancelAnimationFrame(animation);
      observer.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return <canvas className="network-field" ref={canvasRef} aria-hidden="true" />;
}
