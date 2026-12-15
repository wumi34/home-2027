/**
 * Particle Background Effect - Optimized & Power-Aware
 */
(function() {
    const canvas = document.createElement('canvas');
    canvas.id = 'particle-canvas';
    canvas.style.position = 'fixed';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.zIndex = '0';
    canvas.style.pointerEvents = 'none';
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let animFrameId = null;
    const savedEffects = localStorage.getItem('visual_effects');
    let isEnabled = (savedEffects === 'on' || (savedEffects !== 'off' && window.innerWidth >= 560)) &&
        !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    const particles = [];
    const sparks = [];

    const pointer = {
        x: 0,
        y: 0,
        active: false,
        radius: 120
    };

    function rand(min, max) {
        return Math.random() * (max - min) + min;
    }

    class Particle {
        constructor() {
            this.x = rand(0, width);
            this.y = rand(0, height);
            this.vx = rand(-0.38, 0.38);
            this.vy = rand(-0.38, 0.38);
            this.baseSize = rand(1.1, 2.2);
            this.size = this.baseSize;
            this.hue = rand(190, 218);
        }

        update() {
            this.x += this.vx;
            this.y += this.vy;

            if (this.x <= 0 || this.x >= width) {
                this.vx *= -1;
                this.x = Math.max(0, Math.min(width, this.x));
            }
            if (this.y <= 0 || this.y >= height) {
                this.vy *= -1;
                this.y = Math.max(0, Math.min(height, this.y));
            }

            if (pointer.active) {
                const dx = pointer.x - this.x;
                const dy = pointer.y - this.y;
                const distSq = dx * dx + dy * dy;
                const rSq = pointer.radius * pointer.radius;

                if (distSq < rSq && distSq > 1) {
                    const dist = Math.sqrt(distSq);
                    const force = (pointer.radius - dist) / pointer.radius;
                    this.vx += (dx / dist) * force * 0.018;
                    this.vy += (dy / dist) * force * 0.018;
                    this.size = this.baseSize + force * 1.1;
                } else {
                    this.size += (this.baseSize - this.size) * 0.08;
                }
            } else {
                this.size += (this.baseSize - this.size) * 0.08;
            }

            this.vx *= 0.995;
            this.vy *= 0.995;

            const limit = 0.85;
            this.vx = Math.max(-limit, Math.min(limit, this.vx));
            this.vy = Math.max(-limit, Math.min(limit, this.vy));
        }

        draw() {
            // 轻量外发光晕 + 核心点，避免昂贵的 shadowBlur
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size * 2.1, 0, Math.PI * 2);
            ctx.fillStyle = `hsla(${this.hue}, 95%, 68%, 0.14)`;
            ctx.fill();

            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fillStyle = `hsla(${this.hue}, 95%, 74%, 0.88)`;
            ctx.fill();
        }
    }

    class Spark {
        constructor(x, y) {
            this.x = x;
            this.y = y;
            const angle = rand(0, Math.PI * 2);
            const speed = rand(1.2, 4.2);
            this.vx = Math.cos(angle) * speed;
            this.vy = Math.sin(angle) * speed;
            this.life = rand(16, 36);
            this.maxLife = this.life;
            this.size = rand(1.1, 2.1);
        }

        update() {
            this.x += this.vx;
            this.y += this.vy;
            this.vx *= 0.96;
            this.vy *= 0.96;
            this.life--;
        }

        draw() {
            const alpha = Math.max(0, this.life / this.maxLife);
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(96, 165, 250, ${alpha})`;
            ctx.fill();
        }
    }

    function initParticles() {
        particles.length = 0;
        const count = Math.min(72, Math.max(24, Math.floor((width * height) / 16000)));
        for (let i = 0; i < count; i++) {
            particles.push(new Particle());
        }
    }

    function resize(forceInit = false) {
        const nextWidth = window.innerWidth;
        const nextHeight = window.innerHeight;
        const sizeChangedSignificantly = Math.abs(nextWidth - width) > 24 || Math.abs(nextHeight - height) > 120;

        width = nextWidth;
        height = nextHeight;
        dpr = Math.min(window.devicePixelRatio || 1, 2);

        canvas.width = width * dpr;
        canvas.height = height * dpr;
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        if (forceInit || particles.length === 0 || sizeChangedSignificantly) {
            initParticles();
        }
    }

    function createExplosion(x, y) {
        if (!isEnabled) return;
        for (let i = 0; i < 16; i++) {
            sparks.push(new Spark(x, y));
        }

        for (const p of particles) {
            const dx = p.x - x;
            const dy = p.y - y;
            const dist = Math.sqrt(dx * dx + dy * dy) || 1;
            if (dist < 130) {
                const force = (130 - dist) / 130;
                p.vx += (dx / dist) * force * 2.2;
                p.vy += (dy / dist) * force * 2.2;
            }
        }
    }

    function drawGrid() {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.035)';
        ctx.lineWidth = 1;
        const gap = 40;

        ctx.beginPath();
        for (let x = 0; x < width; x += gap) {
            ctx.moveTo(x, 0);
            ctx.lineTo(x, height);
        }
        for (let y = 0; y < height; y += gap) {
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
        }
        ctx.stroke();
        ctx.restore();
    }

    function drawPointerAura() {
        if (!pointer.active) return;

        const gradient = ctx.createRadialGradient(
            pointer.x, pointer.y, 0,
            pointer.x, pointer.y, pointer.radius
        );
        gradient.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
        gradient.addColorStop(0.5, 'rgba(56, 189, 248, 0.05)');
        gradient.addColorStop(1, 'rgba(56, 189, 248, 0)');

        ctx.beginPath();
        ctx.fillStyle = gradient;
        ctx.arc(pointer.x, pointer.y, pointer.radius, 0, Math.PI * 2);
        ctx.fill();
    }

    function connectParticles() {
        const maxDist = 100;
        const maxDistSq = maxDist * maxDist;
        ctx.lineWidth = 0.85;

        for (let i = 0; i < particles.length; i++) {
            const p1 = particles[i];
            for (let j = i + 1; j < particles.length; j++) {
                const p2 = particles[j];
                const dx = p1.x - p2.x;
                const dy = p1.y - p2.y;
                const distSq = dx * dx + dy * dy;

                if (distSq < maxDistSq) {
                    const dist = Math.sqrt(distSq);
                    const alpha = (1 - dist / maxDist) * 0.42;
                    ctx.beginPath();
                    ctx.moveTo(p1.x, p1.y);
                    ctx.lineTo(p2.x, p2.y);
                    ctx.strokeStyle = `rgba(125, 211, 252, ${alpha})`;
                    ctx.stroke();
                }
            }
        }
    }

    function updateSparks() {
        for (let i = sparks.length - 1; i >= 0; i--) {
            const spark = sparks[i];
            spark.update();
            spark.draw();
            if (spark.life <= 0) {
                sparks.splice(i, 1);
            }
        }
    }

    function animate() {
        if (!isEnabled || document.hidden) {
            animFrameId = null;
            return;
        }
        ctx.clearRect(0, 0, width, height);

        drawGrid();
        drawPointerAura();

        for (const particle of particles) {
            particle.update();
            particle.draw();
        }

        connectParticles();
        updateSparks();

        animFrameId = requestAnimationFrame(animate);
    }

    function startLoop() {
        if (!isEnabled || document.hidden || animFrameId !== null) return;
        animFrameId = requestAnimationFrame(animate);
    }

    function stopLoop() {
        if (animFrameId !== null) {
            cancelAnimationFrame(animFrameId);
            animFrameId = null;
        }
    }

    window.setParticlesEnabled = function(enabled) {
        isEnabled = Boolean(enabled);
        canvas.style.display = isEnabled ? 'block' : 'none';
        if (isEnabled) {
            resize(false);
            startLoop();
        } else {
            stopLoop();
            ctx.clearRect(0, 0, width, height);
        }
    };

    function setPointer(x, y) {
        pointer.x = x;
        pointer.y = y;
        pointer.active = true;
    }

    window.addEventListener('resize', () => resize(false));

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopLoop();
        else startLoop();
    });

    window.addEventListener('touchstart', (e) => {
        const t = e.touches[0];
        if (!t) return;
        setPointer(t.clientX, t.clientY);
        createExplosion(t.clientX, t.clientY);
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
        const t = e.touches[0];
        if (!t) return;
        setPointer(t.clientX, t.clientY);
    }, { passive: true });

    window.addEventListener('touchend', () => {
        pointer.active = false;
    }, { passive: true });

    window.addEventListener('mousedown', (e) => {
        setPointer(e.clientX, e.clientY);
        createExplosion(e.clientX, e.clientY);
    });

    window.addEventListener('mousemove', (e) => {
        setPointer(e.clientX, e.clientY);
    });

    window.addEventListener('mouseleave', () => {
        pointer.active = false;
    });

    window.addEventListener('blur', () => {
        pointer.active = false;
    });

    resize(true);
    canvas.style.display = isEnabled ? 'block' : 'none';
    if (isEnabled) startLoop();
})();
