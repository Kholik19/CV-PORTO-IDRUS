(() => {
  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Year
  const y = document.getElementById('y');
  if (y) y.textContent = new Date().getFullYear();

  // Scroll progress
  const bar = document.getElementById('scrollbar');
  const updateScroll = () => {
    if (!bar) return;
    const h = document.documentElement;
    const max = Math.max(1, h.scrollHeight - h.clientHeight);
    const p = h.scrollTop / max;
    bar.style.transform = `scaleX(${Math.min(1, Math.max(0.01, p))})`;
  };
  window.addEventListener('scroll', updateScroll, { passive: true });
  window.addEventListener('resize', updateScroll);
  updateScroll();

  // Reveal on scroll (IntersectionObserver fallback)
  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) e.target.classList.add('is-in');
      }
    }, { threshold: 0.12 });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('is-in'));
  }

  // Cursor trail
  const trailHost = document.querySelector('.trail');
  const dots = [];
  if (trailHost && !prefersReduced) {
    const n = 18;
    for (let i = 0; i < n; i++) {
      const d = document.createElement('div');
      d.className = 'dot';
      d.style.opacity = String(0.85 - i * 0.03);
      d.style.width = d.style.height = `${10 - i * 0.2}px`;
      trailHost.appendChild(d);
      dots.push({ el: d, x: 0, y: 0 });
    }

    let mx = window.innerWidth / 2, my = window.innerHeight / 2;
    window.addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });

    const tick = () => {
      let x = mx, y = my;
      for (let i = 0; i < dots.length; i++) {
        const p = dots[i];
        p.x += (x - p.x) * 0.25;
        p.y += (y - p.y) * 0.25;
        p.el.style.left = p.x + 'px';
        p.el.style.top  = p.y + 'px';
        x = p.x; y = p.y;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // Magnetic hover (subtle)
  if (!prefersReduced) {
    const magnets = document.querySelectorAll('.magnet');
    magnets.forEach(el => {
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width/2)) / r.width;
        const dy = (e.clientY - (r.top + r.height/2)) / r.height;
        el.style.transform = `translate(${dx * 8}px, ${dy * 8}px)`;
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
  }

  // Particle canvas (neon nodes + lines)
  const canvas = document.getElementById('fxCanvas');
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    const state = { w: 0, h: 0, dpr: 1, pts: [], mx: 0, my: 0 };

    const resize = () => {
      state.dpr = Math.min(2, window.devicePixelRatio || 1);
      state.w = canvas.width = Math.floor(window.innerWidth * state.dpr);
      state.h = canvas.height = Math.floor(window.innerHeight * state.dpr);
      canvas.style.width = '100%';
      canvas.style.height = '100%';

      const count = Math.min(90, Math.floor((window.innerWidth * window.innerHeight) / 18000));
      state.pts = [];
      for (let i = 0; i < count; i++) {
        state.pts.push({
          x: Math.random() * state.w,
          y: Math.random() * state.h,
          vx: (Math.random() - 0.5) * 0.35 * state.dpr,
          vy: (Math.random() - 0.5) * 0.35 * state.dpr,
          r: (1.2 + Math.random() * 1.2) * state.dpr,
        });
      }
    };

    const colors = [
      [47, 243, 255],  // cyan
      [47, 123, 255],  // blue
      [162, 0, 255],   // violet
    ];

    const draw = () => {
      ctx.clearRect(0, 0, state.w, state.h);

      // soft fade backdrop
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, 0, state.w, state.h);

      // move points
      for (const p of state.pts) {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < -30) p.x = state.w + 30;
        if (p.x > state.w + 30) p.x = -30;
        if (p.y < -30) p.y = state.h + 30;
        if (p.y > state.h + 30) p.y = -30;
      }

      // lines
      for (let i = 0; i < state.pts.length; i++) {
        const a = state.pts[i];
        for (let j = i + 1; j < state.pts.length; j++) {
          const b = state.pts[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.sqrt(dx*dx + dy*dy);
          const maxDist = 180 * state.dpr;
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * 0.18;
            ctx.strokeStyle = `rgba(160,120,255,${alpha})`;
            ctx.lineWidth = 1 * state.dpr;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // points
      for (let i = 0; i < state.pts.length; i++) {
        const p = state.pts[i];
        const c = colors[i % colors.length];
        ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},0.55)`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
        ctx.fill();
      }

      requestAnimationFrame(draw);
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', (e) => {
      state.mx = e.clientX * state.dpr;
      state.my = e.clientY * state.dpr;
    }, { passive: true });

    resize();
    if (!prefersReduced) {
      requestAnimationFrame(draw);
    } else {
      // single render for reduced motion
      draw();
    }
  }
})();