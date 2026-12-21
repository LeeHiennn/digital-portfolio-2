/* ==========================================================================
   FOLIO 02 — GINGHAM SCRAPBOOK SCROLLYTELLING & OS UTILITIES
   GSAP 3.12 + ScrollTrigger + Lenis Smooth Scroll (fail-safe fallbacks)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer = window.matchMedia('(pointer: fine) and (hover: hover)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const isDesktop = () => window.innerWidth >= 960;

  let lenis = null;

  /* Dynamic Header Height CSS Custom Property */
  const siteHeaderEl = document.querySelector('.site-header');
  const updateHeaderHeightVar = () => {
    if (!siteHeaderEl) return;
    const h = Math.round(siteHeaderEl.getBoundingClientRect().height);
    if (h > 0) document.documentElement.style.setProperty('--header-h', `${h}px`);
  };
  updateHeaderHeightVar();
  if (siteHeaderEl && typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(updateHeaderHeightVar).observe(siteHeaderEl);
  }

  const getTaskScrollOffset = () => {
    const headerH = siteHeaderEl ? siteHeaderEl.getBoundingClientRect().height : 68;
    return -Math.round(headerH + 18);
  };

  if (hasGSAP && !prefersReducedMotion) {
    document.documentElement.classList.add('has-gsap');
  } else {
    document.documentElement.classList.remove('has-gsap');
  }

  /* --------------------------------------------------------------------------
     1. Lenis Smooth Scroll + GSAP ScrollTrigger + Live Progress & Clock
     -------------------------------------------------------------------------- */
  const initSmoothScroll = () => {
    if (prefersReducedMotion || !hasGSAP) return;
    window.gsap.registerPlugin(window.ScrollTrigger);
    window.ScrollTrigger.config({ ignoreMobileResize: true });

    if (typeof window.Lenis !== 'undefined' && isDesktop()) {
      lenis = new window.Lenis({
        duration: 1.08,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });

      lenis.on('scroll', window.ScrollTrigger.update);
      window.gsap.ticker.add((time) => lenis.raf(time * 1000));
      window.gsap.ticker.lagSmoothing(0);
    }
  };

  const initReadingAndClock = () => {
    const bar = document.querySelector('.reading-progress');
    const pctEl = document.getElementById('taskbar-pct');
    const timeEl = document.getElementById('clock-time');
    const dateEl = document.getElementById('clock-date');

    const updateProgress = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
      if (bar) bar.style.transform = `scaleX(${ratio})`;
      if (pctEl) pctEl.textContent = `${String(Math.round(ratio * 100)).padStart(2, '0')}%`;
    };
    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();

    const updateClock = () => {
      const d = new Date();
      if (timeEl) {
        timeEl.textContent = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      }
      if (dateEl) {
        dateEl.textContent = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
      }
    };
    updateClock();
    setInterval(updateClock, 30000);
  };

  /* --------------------------------------------------------------------------
     2. Split Gingham Page Curtain Transition + bfcache Safety
     -------------------------------------------------------------------------- */
  const initPageTransitions = () => {
    const curtain = document.querySelector('.page-curtain');
    const halves = curtain ? curtain.querySelectorAll('.curtain-half') : [];

    const resetCurtain = () => {
      if (hasGSAP && halves.length) {
        window.gsap.set(halves, { scaleY: 0, clearProps: 'transform' });
      }
      if (curtain) curtain.style.pointerEvents = 'none';
    };

    window.addEventListener('pageshow', (e) => {
      if (e.persisted) resetCurtain();
    });

    if (!curtain || !halves.length || prefersReducedMotion || !hasGSAP) {
      resetCurtain();
      return;
    }

    const { gsap } = window;
    gsap.fromTo(
      halves,
      { scaleY: 1 },
      {
        scaleY: 0,
        duration: 0.52,
        stagger: 0.08,
        ease: 'power4.inOut',
        onComplete: () => {
          curtain.style.pointerEvents = 'none';
        },
      }
    );

    document.querySelectorAll('a[data-transition]').forEach((link) => {
      link.addEventListener('click', (e) => {
        const href = link.getAttribute('href');
        if (!href || href.startsWith('#') || link.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
          return;
        }
        e.preventDefault();
        curtain.style.pointerEvents = 'auto';
        gsap.to(halves, {
          scaleY: 1,
          duration: 0.34,
          stagger: 0.06,
          ease: 'power4.inOut',
          onComplete: () => {
            window.location.href = href;
          },
        });
      });
    });
  };

  /* --------------------------------------------------------------------------
     3. Custom Cursor & Magnetic Pull (Desktop pointer: fine)
     -------------------------------------------------------------------------- */
  const initCustomCursor = () => {
    if (!hasFinePointer || prefersReducedMotion || !hasGSAP) return;
    const { gsap } = window;
    const cursor = document.getElementById('custom-cursor');
    const cursorLabel = document.getElementById('custom-cursor-label');

    if (cursor && cursorLabel) {
      const moveX = gsap.quickTo(cursor, 'x', { duration: 0.18, ease: 'power3.out' });
      const moveY = gsap.quickTo(cursor, 'y', { duration: 0.18, ease: 'power3.out' });

      window.addEventListener('mousemove', (e) => {
        cursor.classList.add('is-visible');
        moveX(e.clientX);
        moveY(e.clientY);
      });
      document.addEventListener('mouseleave', () => cursor.classList.remove('is-visible'));

      document.querySelectorAll('[data-cursor]').forEach((el) => {
        el.addEventListener('mouseenter', () => {
          cursorLabel.textContent = el.dataset.cursor || '';
          cursor.classList.add('has-label');
        });
        el.addEventListener('mouseleave', () => {
          cursor.classList.remove('has-label');
          cursorLabel.textContent = '';
        });
      });
    }

    document.querySelectorAll('[data-magnetic]').forEach((btn) => {
      const pullX = gsap.quickTo(btn, 'x', { duration: 0.3, ease: 'power3.out' });
      const pullY = gsap.quickTo(btn, 'y', { duration: 0.3, ease: 'power3.out' });

      btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        pullX(((e.clientX - rect.left) / rect.width - 0.5) * 10);
        pullY(((e.clientY - rect.top) / rect.height - 0.5) * 10);
      });
      btn.addEventListener('mouseleave', () => {
        pullX(0);
        pullY(0);
      });
    });
  };

  /* --------------------------------------------------------------------------
     4. Cover Continuous Live Idle Animations & Multi-Screen Scrollytelling
     -------------------------------------------------------------------------- */
  const initScrollytelling = () => {
    if (prefersReducedMotion || !hasGSAP) return;
    const { gsap, ScrollTrigger } = window;

    // 4.1 Screen 1 Opening Pop-Ins + Continuous Live Idle Loops
    const startCoverIdleLoops = () => {
      gsap.to('[data-idle-script]', {
        y: -6,
        x: 4,
        rotation: -2.4,
        duration: 2.8,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
      gsap.to('[data-idle-bubble]', {
        y: -8,
        scale: 1.032,
        rotation: 1.1,
        duration: 3.3,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
      gsap.to('[data-idle-tape]', {
        y: -5,
        rotation: '+=2.6',
        duration: 2.5,
        stagger: { each: 0.45, repeat: -1, yoyo: true },
        ease: 'sine.inOut',
      });
      gsap.to('[data-idle-stamp-left]', {
        y: -8,
        rotation: -8.8,
        duration: 3.0,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
      gsap.to('[data-idle-stamp-right]', {
        y: 8,
        rotation: 9.6,
        duration: 3.2,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: 0.35,
      });
      gsap.to('[data-idle-doodle]', {
        y: -6,
        rotation: '+=16',
        scale: 1.1,
        duration: 2.6,
        stagger: { each: 0.35, repeat: -1, yoyo: true },
        ease: 'sine.inOut',
      });
      gsap.to('[data-idle-plaque]', {
        y: -4,
        duration: 2.7,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
      gsap.to('[data-idle-plaque] > span', {
        y: -2.5,
        duration: 1.9,
        stagger: { each: 0.14, repeat: -1, yoyo: true },
        ease: 'sine.inOut',
      });
      gsap.to('[data-cover-meta]', {
        y: -3,
        duration: 2.4,
        stagger: { each: 0.4, repeat: -1, yoyo: true },
        ease: 'sine.inOut',
      });
    };

    if (document.querySelector('[data-hero-anim]')) {
      gsap.from('[data-hero-anim]', {
        y: 26,
        scale: 0.9,
        opacity: 0,
        duration: 0.78,
        stagger: 0.08,
        ease: 'back.out(1.55)',
        onComplete: startCoverIdleLoops,
      });
    } else {
      startCoverIdleLoops();
    }

    // 4.2 Cover Scroll Parallax
    const heroStage = document.getElementById('hero-stage');
    if (heroStage && isDesktop()) {
      const coverTl = gsap.timeline({
        scrollTrigger: {
          trigger: heroStage,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.85,
        },
      });
      coverTl
        .to('.cover-center-stack', { yPercent: -18, opacity: 0.25, ease: 'none' }, 0)
        .to('#cover-col-left', { x: -36, y: -24, opacity: 0.25, ease: 'none' }, 0)
        .to('#cover-col-right', { x: 36, y: -24, opacity: 0.25, ease: 'none' }, 0);
    }

    // 4.3 Velocity-Responsive Paper Sheet Skew (signature v3 scroll technique)
    const skewSheets = document.querySelectorAll('[data-scroll-skew]');
    if (skewSheets.length && isDesktop()) {
      const clampSkew = gsap.utils.clamp(-1.8, 1.8);
      ScrollTrigger.create({
        onUpdate: (self) => {
          const vel = clampSkew(self.getVelocity() / -380);
          gsap.to(skewSheets, { skewY: vel, duration: 0.28, ease: 'power2.out', overwrite: 'auto' });
        },
      });
    }

    // 4.4 Section Pop-Ins, Staggers, Count-Up Stats & Stamp Parallax
    document.querySelectorAll('[data-scroll-pop]').forEach((el) => {
      gsap.from(el, {
        y: 24,
        scale: 0.95,
        opacity: 0,
        duration: 0.7,
        ease: 'back.out(1.4)',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      });
    });

    document.querySelectorAll('[data-scroll-stagger]').forEach((wrap) => {
      const items = wrap.children;
      if (!items.length) return;
      gsap.from(items, {
        y: 20,
        opacity: 0,
        duration: 0.58,
        stagger: 0.1,
        ease: 'power3.out',
        scrollTrigger: { trigger: wrap, start: 'top 88%', once: true },
      });
    });

    document.querySelectorAll('[data-sticker-parallax]').forEach((el) => {
      gsap.fromTo(
        el,
        { y: 18, rotation: -1.5 },
        {
          y: -18,
          rotation: 1.5,
          ease: 'none',
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.7 },
        }
      );
    });

    document.querySelectorAll('[data-count]').forEach((el) => {
      const target = parseInt(el.dataset.count || '0', 10);
      const suffix = el.dataset.suffix || '';
      const counter = { val: 0 };
      ScrollTrigger.create({
        trigger: el,
        start: 'top 90%',
        once: true,
        onEnter: () => {
          gsap.to(counter, {
            val: target,
            duration: 1.0,
            ease: 'power2.out',
            onUpdate: () => {
              el.textContent = `${Math.round(counter.val)}${suffix}`;
            },
          });
        },
      });
    });

    // 4.5 Scrubbed Crimson Ink Progress Lines (Index Journey & Reflection Timeline)
    const journeyRail = document.querySelector('#journey-timeline .journey-rail-fill');
    if (journeyRail) {
      gsap.to(journeyRail, {
        scaleY: 1,
        ease: 'none',
        scrollTrigger: { trigger: '#journey-timeline', start: 'top 74%', end: 'bottom 58%', scrub: 0.4 },
      });
    }

    const growthLine = document.querySelector('#growth-timeline .timeline-line');
    if (growthLine) {
      gsap.to(growthLine, {
        scaleY: 1,
        ease: 'none',
        scrollTrigger: { trigger: '#growth-timeline', start: 'top 74%', end: 'bottom 60%', scrub: 0.4 },
      });
    }

    // 4.6 Rotating Colophon Archive Seal & Image Curtain Unveil
    const seal = document.getElementById('archive-seal');
    if (seal) {
      gsap.to(seal, {
        rotation: 120,
        ease: 'none',
        scrollTrigger: { trigger: '#act-4, .colophon-sheet', start: 'top bottom', end: 'bottom top', scrub: 0.6 },
      });
    }

    document.querySelectorAll('[data-anim="curtain"]').forEach((wrap) => {
      const media = wrap.querySelector('.figure-media');
      const img = wrap.querySelector('img');
      if (media) {
        gsap.from(media, {
          clipPath: 'inset(10% 0% 10% 0%)',
          duration: 0.8,
          ease: 'power3.out',
          scrollTrigger: { trigger: wrap, start: 'top 88%', once: true },
        });
      }
      if (img) {
        gsap.fromTo(
          img,
          { scale: 1.07 },
          {
            scale: 1,
            ease: 'none',
            scrollTrigger: { trigger: wrap, start: 'top bottom', end: 'bottom top', scrub: 0.5 },
          }
        );
      }
    });

    // 4.7 Table Rows & 7-P Manifesto Staggers + Task 5 Parallax Zoom
    document.querySelectorAll('table.booktabs tbody').forEach((tbody) => {
      const rows = tbody.querySelectorAll('tr');
      if (!rows.length) return;
      gsap.from(rows, {
        y: 12,
        opacity: 0,
        duration: 0.42,
        stagger: 0.06,
        ease: 'power2.out',
        scrollTrigger: { trigger: tbody, start: 'top 90%', once: true },
      });
    });

    const manifestoItems = document.querySelectorAll('[data-anim="manifesto-row"]');
    if (manifestoItems.length) {
      gsap.from(manifestoItems, {
        x: -16,
        opacity: 0,
        duration: 0.48,
        stagger: 0.07,
        ease: 'power3.out',
        scrollTrigger: { trigger: '.manifesto-list', start: 'top 86%', once: true },
      });
    }

    const exhImg = document.querySelector('[data-anim="exhibition-zoom"]');
    if (exhImg) {
      gsap.fromTo(
        exhImg,
        { scale: 1.09 },
        {
          scale: 1,
          ease: 'none',
          scrollTrigger: { trigger: '#task-5', start: 'top 80%', end: 'bottom 20%', scrub: 0.5 },
        }
      );
    }

    // 4.8 Active Chapter Tracking on projects.html Rail
    const chapterNumEl = document.getElementById('chapter-num');
    const railFillEl = document.getElementById('rail-wire-fill');
    const taskBlocks = Array.from(document.querySelectorAll('.task-block[data-chapter]'));
    if (taskBlocks.length && chapterNumEl) {
      taskBlocks.forEach((blk, index) => {
        ScrollTrigger.create({
          trigger: blk,
          start: 'top 52%',
          end: 'bottom 48%',
          onEnter: () => {
            chapterNumEl.textContent = blk.dataset.chapter || '01';
            if (railFillEl) railFillEl.style.transform = `scaleX(${(index + 1) / taskBlocks.length})`;
          },
          onEnterBack: () => {
            chapterNumEl.textContent = blk.dataset.chapter || '01';
            if (railFillEl) railFillEl.style.transform = `scaleX(${(index + 1) / taskBlocks.length})`;
          },
        });
      });
    }
  };

  /* --------------------------------------------------------------------------
     5. Ambient Particle Canvas for Task 5 Dark Exhibition
     -------------------------------------------------------------------------- */
  const initAmbientCanvas = () => {
    const canvas = document.getElementById('fireflies-canvas');
    const triggerEl = document.getElementById('task-5');
    if (!canvas || !triggerEl || prefersReducedMotion) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = ['rgba(251, 241, 147, ALPHA)', 'rgba(214, 228, 250, ALPHA)'];
    let rafId = null;
    let isVisible = false;

    const resize = () => {
      const rect = triggerEl.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const particles = Array.from({ length: 18 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1 + Math.random() * 1.7,
      vx: (Math.random() - 0.5) * 0.00024,
      vy: -0.00014 - Math.random() * 0.00022,
      phase: Math.random() * Math.PI * 2,
      color: palette[Math.floor(Math.random() * palette.length)],
    }));

    const render = (t) => {
      if (!isVisible) return;
      const w = triggerEl.clientWidth;
      const h = triggerEl.clientHeight;
      ctx.clearRect(0, 0, w, h);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -0.02) p.x = 1.02;
        if (p.x > 1.02) p.x = -0.02;
        if (p.y < -0.02) p.y = 1.02;

        const alpha = 0.09 + 0.18 * (0.5 + 0.5 * Math.sin(t * 0.0014 + p.phase));
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color.replace('ALPHA', alpha.toFixed(2));
        ctx.fill();
      }
      rafId = requestAnimationFrame(render);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          isVisible = entry.isIntersecting;
          if (isVisible) {
            resize();
            if (!rafId) rafId = requestAnimationFrame(render);
          } else if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
        });
      },
      { threshold: 0.02 }
    );

    let resizeTimer = null;
    window.addEventListener(
      'resize',
      () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(resize, 150);
      },
      { passive: true }
    );

    resize();
    observer.observe(triggerEl);
  };

  /* --------------------------------------------------------------------------
     6. Pinned Horizontal Specimen Gallery (index.html — Desktop)
     -------------------------------------------------------------------------- */
  const initHorizontalGallery = () => {
    const stage = document.getElementById('gallery-stage');
    const track = document.getElementById('gallery-track');
    const currentEl = document.getElementById('gallery-current');
    const progressFill = document.getElementById('gallery-progress-fill');
    const cards = Array.from(document.querySelectorAll('.specimen-card'));
    const jumps = Array.from(document.querySelectorAll('.gallery-jump'));

    if (!stage || !track || !cards.length) return;

    const updateIndicator = (idx, ratio = 0) => {
      const clamped = Math.max(0, Math.min(cards.length - 1, idx));
      if (currentEl) currentEl.textContent = String(clamped + 1).padStart(2, '0');
      if (progressFill) progressFill.style.transform = `scaleX(${Math.max(1 / cards.length, ratio)})`;
      cards.forEach((c, i) => c.classList.toggle('is-current', i === clamped));
      jumps.forEach((j, i) => {
        const active = i === clamped;
        j.classList.toggle('is-active', active);
        j.setAttribute('aria-pressed', String(active));
      });
    };

    if (prefersReducedMotion || !hasGSAP || !isDesktop()) {
      jumps.forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.slide || '0', 10);
          updateIndicator(idx, (idx + 1) / cards.length);
          cards[idx]?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'center' });
        });
      });
      return;
    }

    const { gsap } = window;
    const viewport = stage.querySelector('.gallery-viewport');
    const paperSheet = stage.querySelector('.paper-sheet');
    const taskbarEl = document.getElementById('os-taskbar');

    const getHeaderH = () => (siteHeaderEl ? Math.round(siteHeaderEl.getBoundingClientRect().height) : 68);
    const getSafeViewportH = () => {
      const tbH = taskbarEl ? Math.round(taskbarEl.getBoundingClientRect().height) : 54;
      return Math.max(360, window.innerHeight - getHeaderH() - tbH);
    };
    const getScrollDist = () => Math.max(0, track.scrollWidth - (viewport ? viewport.clientWidth : window.innerWidth));
    const getVerticalOverflow = () => Math.max(0, stage.offsetHeight - getSafeViewportH());

    const horizTl = gsap.timeline({
      scrollTrigger: {
        trigger: stage,
        start: () => `top ${getHeaderH()}px`,
        end: () => `+=${Math.max(850, getScrollDist())}`,
        pin: true,
        scrub: 1,
        invalidateOnRefresh: true,
        anticipatePin: 1,
        onUpdate: (self) => {
          const idx = Math.min(cards.length - 1, Math.floor(self.progress * cards.length));
          updateIndicator(idx, self.progress);
        },
      },
    });

    horizTl.to(track, { x: () => -getScrollDist(), ease: 'none' }, 0);
    if (paperSheet) {
      horizTl.to(paperSheet, { y: () => -getVerticalOverflow(), ease: 'none' }, 0);
    }

    jumps.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.slide || '0', 10);
        const st = horizTl.scrollTrigger;
        if (!st) return;
        const targetRatio = cards.length > 1 ? idx / (cards.length - 1) : 0;
        const targetY = st.start + targetRatio * (st.end - st.start);
        if (lenis) lenis.scrollTo(targetY, { duration: 1.0 });
        else window.scrollTo({ top: targetY, behavior: 'smooth' });
      });
    });
  };

  /* --------------------------------------------------------------------------
     7. Navigation, Start Menu, Search Bar & Files Modal
     -------------------------------------------------------------------------- */
  const initNavigationAndDock = () => {
    const mobileBtn = document.querySelector('.mobile-toggle');
    const navLinks = document.querySelector('.nav-links');

    const closeMobileMenu = () => {
      if (!navLinks || !mobileBtn) return;
      navLinks.classList.remove('open');
      mobileBtn.setAttribute('aria-expanded', 'false');
      mobileBtn.setAttribute('aria-label', 'Mở menu');
    };

    if (mobileBtn && navLinks) {
      mobileBtn.addEventListener('click', () => {
        const open = navLinks.classList.toggle('open');
        mobileBtn.setAttribute('aria-expanded', String(open));
        mobileBtn.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
      });
      navLinks.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeMobileMenu));
      document.addEventListener('click', (e) => {
        if (navLinks.classList.contains('open') && !navLinks.contains(e.target) && !mobileBtn.contains(e.target)) {
          closeMobileMenu();
        }
      });
    }

    const startBtn = document.getElementById('start-btn');
    const startMenu = document.getElementById('start-menu');
    const closeStartMenu = () => {
      if (startMenu && startBtn) {
        startMenu.classList.remove('is-open');
        startBtn.setAttribute('aria-expanded', 'false');
      }
    };
    if (startBtn && startMenu) {
      startBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const open = startMenu.classList.toggle('is-open');
        startBtn.setAttribute('aria-expanded', String(open));
      });
      document.addEventListener('click', (e) => {
        if (startMenu.classList.contains('is-open') && !startMenu.contains(e.target) && !startBtn.contains(e.target)) {
          closeStartMenu();
        }
      });
      startMenu.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeStartMenu));
    }

    // Live Dock Search
    const searchInput = document.getElementById('taskbar-search');
    const searchResults = document.getElementById('search-results');
    const searchIndex = [
      { title: 'Giới thiệu bản thân & Hồ sơ sinh viên', sub: 'Trang Chủ · Hồi 2 & 3', url: 'index.html#act-2', kw: 'gioi thieu mai anh thu k71 vhb ussh' },
      { title: 'Bài 1 · 10 bước File Explorer & Recycle Bin', sub: 'Trang Dự án · Mục 1.4', url: 'projects.html#task-1', kw: 'bai 1 file explorer ghichuquantrong recycle bin' },
      { title: 'Bài 2 · 15 Nguồn Harvard PGS.TS Trần Thị Việt Trung', sub: 'Trang Dự án · Mục 2.4', url: 'projects.html#task-2', kw: 'bai 2 tim kiem harvard tran thi viet trung' },
      { title: 'Bài 3 · Prompt Engineering (35% → 96%) & C-R-E-A-T-E', sub: 'Trang Dự án · Mục 3.4', url: 'projects.html#task-3', kw: 'bai 3 prompt engineering cot attention feynman rag' },
      { title: 'Bài 4 · Nhóm Trực tuyến Trello (Nghệ thuật Chèo)', sub: 'Trang Dự án · Văn học dân gian', url: 'projects.html#task-4', kw: 'bai 4 trello google docs drive cheo quan am thi kinh' },
      { title: 'Bài 5 · Cẩm nang & Infographic Deepfake & Phishing', sub: 'Trang Dự án · 7 công cụ AI', url: 'projects.html#task-5', kw: 'bai 5 deepfake phishing 3 khong 3 kiem infographic canva' },
      { title: 'Bài 6 · Chính sách 4 ĐH & 7 Nguyên tắc AI Có trách nhiệm', sub: 'Trang Dự án · Tuần 6', url: 'projects.html#task-6', kw: 'bai 6 dao duc ai vnu1001 fpt rmit bach khoa 7 nguyen tac' },
      { title: 'Trang Tổng kết & Lộ trình 3 Giai đoạn', sub: 'Tự sự cá nhân · Tiêu chí 8', url: 'reflection.html', kw: 'tong ket lo trinh khoa luan' },
      { title: 'Bản tổng hợp PDF A4 (In ấn)', sub: 'Xuất hồ sơ · Mục VI', url: 'print-portfolio.html', kw: 'in a4 pdf ho so print' },
    ];

    if (searchInput && searchResults) {
      const renderSearch = (q) => {
        const clean = q.trim().toLowerCase();
        if (!clean) {
          searchResults.classList.remove('is-open');
          searchResults.innerHTML = '';
          return;
        }
        const hits = searchIndex
          .filter((item) => item.title.toLowerCase().includes(clean) || item.sub.toLowerCase().includes(clean) || item.kw.includes(clean))
          .slice(0, 5);
        searchResults.innerHTML = hits.length
          ? hits.map((h) => `<a class="search-result-item" href="${h.url}">${h.title}<small>${h.sub}</small></a>`).join('')
          : '<div class="search-result-item">Không tìm thấy kết quả phù hợp<small>Thử: Bài 1, Prompt, Harvard, Kanban, 7-P...</small></div>';
        searchResults.classList.add('is-open');
      };
      searchInput.addEventListener('input', () => renderSearch(searchInput.value));
      document.addEventListener('click', (e) => {
        if (!searchResults.contains(e.target) && e.target !== searchInput) searchResults.classList.remove('is-open');
      });
    }

    // Important Files Modal with Focus Trap & inert
    const filesModal = document.getElementById('files-modal');
    const filesCloseBtn = document.getElementById('files-close');
    const filesTriggers = [document.getElementById('open-files-btn'), document.getElementById('taskbar-files-btn')].filter(Boolean);
    let lastFilesOpener = null;

    const closeFilesModal = () => {
      if (!filesModal || !filesModal.classList.contains('open')) return;
      filesModal.classList.remove('open');
      document.querySelectorAll('header, main, footer.site-footer, #os-taskbar').forEach((el) => el.removeAttribute('inert'));
      if (lenis) lenis.start();
      if (lastFilesOpener) lastFilesOpener.focus();
      lastFilesOpener = null;
    };

    const openFilesModal = (opener) => {
      if (!filesModal) return;
      lastFilesOpener = opener || document.activeElement;
      filesModal.classList.add('open');
      document.querySelectorAll('header, main, footer.site-footer, #os-taskbar').forEach((el) => el.setAttribute('inert', ''));
      if (lenis) lenis.stop();
      if (filesCloseBtn) filesCloseBtn.focus();
    };

    if (filesModal && filesTriggers.length) {
      filesTriggers.forEach((btn) => btn.addEventListener('click', () => openFilesModal(btn)));
      if (filesCloseBtn) filesCloseBtn.addEventListener('click', closeFilesModal);
      filesModal.addEventListener('click', (e) => {
        if (e.target === filesModal) closeFilesModal();
      });
    }

    // Scroll Anchor Hash Support on Load & Internal Anchor Clicks
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const targetEl = document.querySelector(anchor.getAttribute('href'));
        if (!targetEl) return;
        e.preventDefault();
        closeStartMenu();
        closeMobileMenu();
        if (lenis) lenis.scrollTo(targetEl, { offset: -20, duration: 1.0 });
        else targetEl.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      });
    });

    if (window.location.hash) {
      const target = document.querySelector(window.location.hash);
      if (target) {
        setTimeout(() => {
          if (lenis) lenis.scrollTo(target, { offset: getTaskScrollOffset(), duration: 0.9 });
          else target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        }, 280);
      }
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeMobileMenu();
        closeStartMenu();
        if (searchResults) searchResults.classList.remove('is-open');
        closeFilesModal();
      }
    });
  };

  /* --------------------------------------------------------------------------
     8. Projects Page Utilities (Filter, Naming Tool, ARIA Tabs, TTS, Lightbox)
     -------------------------------------------------------------------------- */
  const initProjectsUtilities = () => {
    const filterButtons = Array.from(document.querySelectorAll('.index-tab[data-filter]'));
    const taskBlocks = Array.from(document.querySelectorAll('.task-block[id^="task-"]'));

    if (filterButtons.length && taskBlocks.length) {
      const applyFilter = (targetId) => {
        filterButtons.forEach((b) => {
          const isActive = b.dataset.filter === targetId;
          b.classList.toggle('active', isActive);
          b.setAttribute('aria-pressed', String(isActive));
        });
        taskBlocks.forEach((block) => {
          block.style.display = targetId === 'all' || block.id === targetId ? '' : 'none';
        });
        if (hasGSAP && window.ScrollTrigger) {
          setTimeout(() => window.ScrollTrigger.refresh(), 60);
        }
      };

      filterButtons.forEach((btn) => btn.addEventListener('click', () => applyFilter(btn.dataset.filter || 'all')));
    }

    // Naming Tool with Dynamic Local Date + Async Clipboard
    const ncCourse = document.getElementById('nc-course');
    const ncTask = document.getElementById('nc-task');
    const ncTopic = document.getElementById('nc-topic');
    const ncStatus = document.getElementById('nc-status');
    const ncPreview = document.getElementById('nc-preview');
    const ncCopy = document.getElementById('nc-copy');

    const getLocalDateStamp = () => {
      const now = new Date();
      return `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    };

    const removeDiacritics = (str) =>
      str
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .replace(/[^a-zA-Z0-9]+/g, '')
        .trim();

    if (ncCourse && ncTask && ncTopic && ncStatus && ncPreview) {
      const updatePreview = () => {
        const c = (ncCourse.value || 'NMCNS').toUpperCase().replace(/[^A-Z0-9]/g, '') || 'NMCNS';
        const t = ncTask.value || 'B1';
        const topic = removeDiacritics(ncTopic.value || 'TaiLieu') || 'TaiLieu';
        const st = ncStatus.value || 'v1.0_final.pdf';
        ncPreview.textContent = `${c}_${t}_${topic}_${getLocalDateStamp()}_${st}`;
      };
      [ncCourse, ncTask, ncTopic, ncStatus].forEach((el) => el.addEventListener('input', updatePreview));
      updatePreview();

      if (ncCopy) {
        ncCopy.addEventListener('click', () => {
          const text = ncPreview.textContent || '';
          const setFeedback = (msg) => {
            ncCopy.textContent = msg;
            setTimeout(() => { ncCopy.textContent = 'Sao chép tên tệp'; }, 1800);
          };
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(() => setFeedback('Đã sao chép ✓')).catch(() => setFeedback('Không sao chép được'));
          } else {
            setFeedback('Không sao chép được');
          }
        });
      }
    }

    // WAI-ARIA Prompt Tabs (ArrowLeft/Right, Home/End)
    const tabBtns = Array.from(document.querySelectorAll('.tab-btn[data-tab]'));
    const tabPanels = Array.from(document.querySelectorAll('.tab-panel'));
    if (tabBtns.length && tabPanels.length) {
      const activateTab = (btn, moveFocus = false) => {
        const target = btn.dataset.tab;
        tabBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
          b.setAttribute('tabindex', active ? '0' : '-1');
        });
        tabPanels.forEach((p) => {
          const active = p.id === target;
          p.classList.toggle('active', active);
          if (active && hasGSAP && !prefersReducedMotion) {
            window.gsap.from(p, { y: 8, opacity: 0, duration: 0.3, ease: 'power2.out' });
          }
        });
        if (moveFocus) btn.focus();
        if (hasGSAP && window.ScrollTrigger) {
          setTimeout(() => window.ScrollTrigger.refresh(), 50);
        }
      };

      tabBtns.forEach((btn, idx) => {
        btn.addEventListener('click', () => activateTab(btn, false));
        btn.addEventListener('keydown', (e) => {
          let nextIdx = -1;
          if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabBtns.length;
          else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabBtns.length) % tabBtns.length;
          else if (e.key === 'Home') nextIdx = 0;
          else if (e.key === 'End') nextIdx = tabBtns.length - 1;
          if (nextIdx !== -1) {
            e.preventDefault();
            activateTab(tabBtns[nextIdx], true);
          }
        });
      });
    }

    // Web Speech API TTS with Vietnamese voice cache
    const speakBtn = document.getElementById('speak-btn');
    const stopBtn = document.getElementById('stop-speak-btn');
    const scriptEl = document.getElementById('podcast-script');
    const speakStatus = document.getElementById('speak-status');
    const audioBar = document.getElementById('audio-bar');

    if (speakBtn && stopBtn && scriptEl && speakStatus) {
      let cachedViVoice = null;
      const resolveViVoice = () => {
        if (!('speechSynthesis' in window)) return null;
        const voices = window.speechSynthesis.getVoices() || [];
        cachedViVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('vi')) || null;
        return cachedViVoice;
      };
      if ('speechSynthesis' in window) {
        resolveViVoice();
        window.speechSynthesis.addEventListener('voiceschanged', resolveViVoice);
      }

      speakBtn.addEventListener('click', () => {
        if (!('speechSynthesis' in window)) {
          speakStatus.textContent = 'Trình duyệt hiện tại không hỗ trợ Web Speech TTS.';
          return;
        }
        const viVoice = resolveViVoice();
        if (!viVoice) {
          speakStatus.textContent = 'Thiết bị chưa cài giọng đọc tiếng Việt (vi-VN).';
          return;
        }
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(scriptEl.textContent || '');
        utter.lang = 'vi-VN';
        utter.voice = viVoice;
        utter.rate = 0.98;
        utter.onstart = () => {
          speakStatus.textContent = 'Đang phát thuyết minh...';
          if (audioBar) audioBar.classList.add('is-playing');
        };
        utter.onend = () => {
          speakStatus.textContent = 'Đã phát xong bản thuyết minh.';
          if (audioBar) audioBar.classList.remove('is-playing');
        };
        window.speechSynthesis.speak(utter);
      });

      stopBtn.addEventListener('click', () => {
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
        speakStatus.textContent = 'Đã dừng phát.';
        if (audioBar) audioBar.classList.remove('is-playing');
      });
    }

    // Lightbox for Stamps & Figures (Keyboard accessible + focus trap)
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    const lightboxCap = document.getElementById('lightbox-cap');
    const lightboxClose = document.getElementById('lightbox-close');
    let lastOpener = null;

    const closeLightbox = () => {
      if (!lightbox || !lightbox.classList.contains('open')) return;
      lightbox.classList.remove('open');
      document.querySelectorAll('header, main, footer.site-footer, #os-taskbar').forEach((el) => el.removeAttribute('inert'));
      if (lenis) lenis.start();
      if (lastOpener) lastOpener.focus();
      lastOpener = null;
    };

    const openLightbox = (imgEl, triggerEl) => {
      if (!lightbox || !lightboxImg) return;
      lastOpener = triggerEl;
      lightboxImg.src = imgEl.currentSrc || imgEl.src;
      lightboxImg.alt = imgEl.alt || '';
      if (lightboxCap) lightboxCap.textContent = imgEl.alt || '';
      lightbox.classList.add('open');
      document.querySelectorAll('header, main, footer.site-footer, #os-taskbar').forEach((el) => el.setAttribute('inert', ''));
      if (lenis) lenis.stop();
      if (lightboxClose) lightboxClose.focus();
    };

    document.querySelectorAll('.figure-card img, .stamp-card img').forEach((img) => {
      const btnWrap = img.closest('.cover-stamp-btn');
      if (btnWrap) {
        btnWrap.addEventListener('click', () => openLightbox(img, btnWrap));
        return;
      }
      img.setAttribute('tabindex', '0');
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', `Phóng to: ${img.alt || 'hình minh họa'}`);
      img.addEventListener('click', () => openLightbox(img, img));
      img.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openLightbox(img, img);
        }
      });
    });

    if (lightbox && lightboxClose) {
      lightboxClose.addEventListener('click', closeLightbox);
      lightbox.addEventListener('click', (e) => {
        if (e.target === lightbox) closeLightbox();
      });
      document.addEventListener('keydown', (e) => {
        if (!lightbox.classList.contains('open')) return;
        if (e.key === 'Escape') closeLightbox();
        else if (e.key === 'Tab') {
          e.preventDefault();
          lightboxClose.focus();
        }
      });
    }
  };

  initSmoothScroll();
  initReadingAndClock();
  initPageTransitions();
  initCustomCursor();
  initAmbientCanvas();
  initHorizontalGallery();
  initScrollytelling();
  initNavigationAndDock();
  initProjectsUtilities();
});
