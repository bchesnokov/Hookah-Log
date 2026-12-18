window.SnowFX = {
    canvas: null,
    animId: null,

    isEnabled: function () {
        const val = localStorage.getItem('hookah_snow_theme');
        return val === null ? true : val === '1';
    },

    toggle: function () {
        const next = !this.isEnabled();
        localStorage.setItem('hookah_snow_theme', next ? '1' : '0');
        if (next) this.start();
        else this.stop();
        return next;
    },

    start: function () {
        if (this.canvas || !this.isEnabled()) return;

        const c = document.createElement('canvas');
        c.id = 'snow-canvas';
        c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999;';
        document.body.appendChild(c);
        this.canvas = c;

        const ctx = c.getContext('2d');
        let w = (c.width = window.innerWidth);
        let h = (c.height = window.innerHeight);

        const onResize = () => {
            if (!this.canvas) return;
            w = c.width = window.innerWidth;
            h = c.height = window.innerHeight;
        };
        window.addEventListener('resize', onResize);

        const flakes = Array.from({ length: 35 }, () => ({
            x: Math.random() * w,
            y: Math.random() * h,
            r: Math.random() * 2.5 + 1.2,
            speedY: Math.random() * 0.9 + 0.4,
            drift: Math.random() * 0.6 - 0.3,
            opacity: Math.random() * 0.5 + 0.25
        }));

        const draw = () => {
            if (!this.canvas) return;
            ctx.clearRect(0, 0, w, h);
            flakes.forEach(f => {
                ctx.beginPath();
                ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(248, 250, 252, ' + f.opacity + ')';
                ctx.fill();

                f.y += f.speedY;
                f.x += f.drift + Math.sin(f.y * 0.015) * 0.3;

                if (f.y > h) {
                    f.y = -5;
                    f.x = Math.random() * w;
                }
                if (f.x > w) f.x = 0;
                if (f.x < 0) f.x = w;
            });
            this.animId = requestAnimationFrame(draw);
        };
        draw();
    },

    stop: function () {
        if (this.animId) cancelAnimationFrame(this.animId);
        this.animId = null;
        if (this.canvas) {
            this.canvas.remove();
            this.canvas = null;
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.SnowFX.start();
});
