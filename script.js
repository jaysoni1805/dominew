document.addEventListener('DOMContentLoaded', () => {

  // ============================
  //  HERO PARTICLE SYSTEM
  // ============================
  const heroCanvas = document.getElementById('hero-particles');
  if (heroCanvas) {
    const ctx = heroCanvas.getContext('2d');
    let particles = [];
    const resize = () => { heroCanvas.width = window.innerWidth; heroCanvas.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);
    for (let i = 0; i < 35; i++) {
      particles.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: Math.random() * 1.4 + 0.3,
        dx: (Math.random() - 0.5) * 0.12,
        dy: (Math.random() - 0.5) * 0.08,
        opacity: Math.random() * 0.35 + 0.08,
        pulse: Math.random() * Math.PI * 2,
      });
    }
    (function drawHero() {
      ctx.clearRect(0, 0, heroCanvas.width, heroCanvas.height);
      particles.forEach(p => {
        p.x += p.dx; p.y += p.dy; p.pulse += 0.007;
        const a = p.opacity * (0.6 + 0.4 * Math.sin(p.pulse));
        if (p.x < 0) p.x = heroCanvas.width;
        if (p.x > heroCanvas.width) p.x = 0;
        if (p.y < 0) p.y = heroCanvas.height;
        if (p.y > heroCanvas.height) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(220,170,120,${a})`;
        ctx.fill();
      });
      requestAnimationFrame(drawHero);
    })();
  }

  // ============================
  //  EARTH — Planet sphere renderer
  //  Renders into a square canvas
  //  CSS handles opacity, sepia, glow
  // ============================
  const earthCanvas = document.getElementById('earth-canvas');
  if (earthCanvas) {
    const c = earthCanvas.getContext('2d');
    let S, cx, cy, R;
    let time = 0;

    // --- Pre-generate planet texture ---
    const TW = 1024, TH = 512;
    const texCvs = document.createElement('canvas');
    texCvs.width = TW; texCvs.height = TH;
    const tc = texCvs.getContext('2d');

    function hash(x, y) {
      let h = x * 374761393 + y * 668265263;
      h = (h ^ (h >> 13)) * 1274126177;
      return ((h ^ (h >> 16)) & 0x7fffffff) / 0x7fffffff;
    }
    function smoothNoise(x, y) {
      const ix = Math.floor(x), iy = Math.floor(y);
      const fx = x - ix, fy = y - iy;
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const a = hash(ix, iy), b = hash(ix + 1, iy);
      const d = hash(ix, iy + 1), e = hash(ix + 1, iy + 1);
      return a + (b - a) * sx + (d - a) * sy + (a - b - d + e) * sx * sy;
    }
    function fbm(x, y, oct) {
      let v = 0, amp = 0.5, freq = 1;
      for (let i = 0; i < oct; i++) {
        v += amp * smoothNoise(x * freq, y * freq);
        amp *= 0.48; freq *= 2.15;
      }
      return v;
    }

    // Build the texture once
    (function buildTexture() {
      const img = tc.createImageData(TW, TH);
      const d = img.data;
      for (let y = 0; y < TH; y++) {
        const lat = y / TH;
        const latDark = 1 - 0.2 * Math.pow(Math.abs(lat - 0.5) * 2, 2);
        for (let x = 0; x < TW; x++) {
          const u = x / TW, v = y / TH;
          const n1 = fbm(u * 6 + 0.5, v * 5 + 0.3, 7);
          const n2 = fbm(u * 12 + 3.7, v * 10 + 1.2, 5);
          const n3 = fbm(u * 3 + 7.1, v * 2.5 + 4.8, 4);
          const val = n1 * 0.55 + n2 * 0.25 + n3 * 0.2;
          let r, g, b;
          if (val < 0.32) {
            const t = val / 0.32;
            r = 20 + t * 35; g = 14 + t * 24; b = 10 + t * 14;
          } else if (val < 0.44) {
            const t = (val - 0.32) / 0.12;
            r = 55 + t * 50; g = 38 + t * 35; b = 24 + t * 20;
          } else if (val < 0.56) {
            const t = (val - 0.44) / 0.12;
            r = 105 + t * 50; g = 73 + t * 38; b = 44 + t * 22;
          } else if (val < 0.68) {
            const t = (val - 0.56) / 0.12;
            r = 155 + t * 35; g = 111 + t * 28; b = 66 + t * 18;
          } else if (val < 0.8) {
            const t = (val - 0.68) / 0.12;
            r = 190 + t * 22; g = 139 + t * 20; b = 84 + t * 14;
          } else {
            const t = (val - 0.8) / 0.2;
            r = 212 + t * 18; g = 159 + t * 16; b = 98 + t * 12;
          }
          r *= latDark; g *= latDark; b *= latDark;
          const micro = (hash(x * 3, y * 3) - 0.5) * 10;
          r += micro; g += micro * 0.7; b += micro * 0.4;
          const i = (y * TW + x) * 4;
          d[i] = Math.max(0, Math.min(255, r));
          d[i + 1] = Math.max(0, Math.min(255, g));
          d[i + 2] = Math.max(0, Math.min(255, b));
          d[i + 3] = 255;
        }
      }
      tc.putImageData(img, 0, 0);
    })();

    // Offscreen sphere buffer
    const sphereBuf = document.createElement('canvas');
    const sCtx = sphereBuf.getContext('2d');

    function resize() {
      const wrap = earthCanvas.parentElement;
      S = wrap.offsetWidth;
      earthCanvas.width = S;
      earthCanvas.height = S;
      cx = S / 2;
      cy = S / 2;
      R = S * 0.46;
    }
    resize();
    window.addEventListener('resize', resize);

    function render() {
      time += 0.002;
      c.clearRect(0, 0, S, S);

      // --- Render sphere onto offscreen buffer ---
      const diam = R * 2;
      sphereBuf.width = diam;
      sphereBuf.height = diam;
      sCtx.clearRect(0, 0, diam, diam);

      // Clip to circle
      sCtx.save();
      sCtx.beginPath();
      sCtx.arc(R, R, R, 0, Math.PI * 2);
      sCtx.clip();

      // Draw scrolling texture (seamless wrap)
      const scrollX = (time * 30) % TW;
      const drawW = diam * 1.1;
      sCtx.drawImage(texCvs, -scrollX, 0, TW, TH, -R * 0.05, 0, drawW, diam);
      sCtx.drawImage(texCvs, TW - scrollX, 0, TW, TH, -R * 0.05 + drawW, 0, drawW, diam);

      // 3D spherical shading — light from upper-center
      const lx = R * 0.55, ly = R * 0.45;
      const shade = sCtx.createRadialGradient(lx, ly, R * 0.05, R, R, R);
      shade.addColorStop(0, 'rgba(255,235,210,0.1)');
      shade.addColorStop(0.2, 'rgba(255,200,160,0.04)');
      shade.addColorStop(0.4, 'rgba(0,0,0,0)');
      shade.addColorStop(0.6, 'rgba(0,0,0,0.15)');
      shade.addColorStop(0.78, 'rgba(0,0,0,0.45)');
      shade.addColorStop(0.9, 'rgba(0,0,0,0.75)');
      shade.addColorStop(1, 'rgba(0,0,0,0.93)');
      sCtx.fillStyle = shade;
      sCtx.fillRect(0, 0, diam, diam);

      // Limb darkening
      const limb = sCtx.createRadialGradient(R, R, R * 0.55, R, R, R);
      limb.addColorStop(0, 'rgba(0,0,0,0)');
      limb.addColorStop(0.75, 'rgba(0,0,0,0)');
      limb.addColorStop(0.9, 'rgba(0,0,0,0.15)');
      limb.addColorStop(0.97, 'rgba(0,0,0,0.4)');
      limb.addColorStop(1, 'rgba(0,0,0,0.65)');
      sCtx.fillStyle = limb;
      sCtx.fillRect(0, 0, diam, diam);

      sCtx.restore();

      // Draw sphere onto main canvas
      c.drawImage(sphereBuf, cx - R, cy - R);

      requestAnimationFrame(render);
    }
    render();
  }

  // ============================
  //  SCROLL REVEAL
  // ============================
  const revealEls = document.querySelectorAll(
    '.service-card, .section-header, .section-title, .earth-text-overlay, .mid-cta .container, .final-cta .container'
  );
  revealEls.forEach(el => el.classList.add('reveal'));

  const observer = new IntersectionObserver(
    entries => entries.forEach(e => {
      if (e.isIntersecting) e.target.classList.add('visible');
    }),
    { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
  );
  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

  document.querySelectorAll('.service-card').forEach((c, i) => {
    c.style.transitionDelay = `${i * 80}ms`;
  });

  // ============================
  //  MARQUEE PAUSE ON HOVER
  // ============================
  document.querySelectorAll('.marquee-wrapper').forEach(w => {
    w.addEventListener('mouseenter', () => {
      w.querySelector('.marquee').style.animationPlayState = 'paused';
    });
    w.addEventListener('mouseleave', () => {
      w.querySelector('.marquee').style.animationPlayState = 'running';
    });
  });

  // ============================
  //  PARALLAX REEL CARDS
  // ============================
  const reels = document.querySelectorAll('.reel-card');
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(() => {
        const y = window.scrollY;
        if (reels.length >= 3 && y < window.innerHeight * 1.5) {
          reels[0].style.transform = `rotate(-6deg) translateY(${24 + y * 0.04}px)`;
          reels[1].style.transform = `rotate(0deg) translateY(${-8 - y * 0.025}px)`;
          reels[2].style.transform = `rotate(6deg) translateY(${24 + y * 0.04}px)`;
        }
        ticking = false;
      });
      ticking = true;
    }
  });

  // ============================
  //  HEADER SCROLL
  // ============================
  const header = document.querySelector('.header');
  window.addEventListener('scroll', () => {
    header.style.background = window.scrollY > 60
      ? 'rgba(8,6,4,.92)'
      : 'rgba(8,6,4,.55)';
  });

  // ============================
  //  BUTTON HOVER RIPPLE
  // ============================
  document.querySelectorAll('.btn-gradient').forEach(btn => {
    btn.addEventListener('mouseenter', function(e) {
      const r = this.getBoundingClientRect();
      this.style.background = `radial-gradient(circle at ${e.clientX - r.left}px ${e.clientY - r.top}px, #f5b880, #e0792e)`;
    });
    btn.addEventListener('mouseleave', function() {
      this.style.background = 'linear-gradient(135deg, #f0a060, #e0792e)';
    });
  });

});
