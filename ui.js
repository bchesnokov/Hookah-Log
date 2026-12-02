window.UI = {
    vibrate: function (pattern) {
        if (window.SettingsUI && window.SettingsUI.get().vibration === false) return;
        if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            try {
                navigator.vibrate(pattern || 12);
            } catch (e) {}
        }
    },

    toast: function (message, isError) {
        this.vibrate(isError ? [40, 40, 40] : [25, 40, 25]);

        const old = document.getElementById('app-toast');
        if (old) old.remove();

        const el = document.createElement('div');
        el.id = 'app-toast';
        el.textContent = message;
        el.style.cssText =
            'position:fixed;top:16px;left:12px;right:12px;z-index:100;' +
            'padding:12px 16px;border-radius:14px;font-size:14px;font-weight:700;text-align:center;' +
            'box-shadow:0 10px 25px rgba(0,0,0,0.5);transition:opacity 0.25s;' +
            (isError
                ? 'background:#7f1d1d;color:#fecaca;border:1px solid #ef4444;'
                : 'background:#065f46;color:#ecfdf5;border:1px solid #10b981;');

        document.body.appendChild(el);
        setTimeout(function () {
            el.style.opacity = '0';
            setTimeout(function () { el.remove(); }, 250);
        }, 2400);
    },

    confirm: function (title, text, onConfirm) {
        this.vibrate(25);

        const old = document.getElementById('app-modal');
        if (old) old.remove();

        const overlay = document.createElement('div');
        overlay.id = 'app-modal';
        overlay.style.cssText =
            'position:fixed;inset:0;z-index:90;background:rgba(2,6,23,0.82);' +
            'backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;';

        overlay.innerHTML =
            '<div style="width:100%;max-width:340px;background:#0f172a;border:1px solid #334155;border-radius:20px;padding:18px;box-shadow:0 20px 40px rgba(0,0,0,0.6);">' +
                '<h3 style="margin:0 0 8px 0;font-size:17px;font-weight:700;color:#ffffff;">' + title + '</h3>' +
                '<p style="margin:0 0 18px 0;font-size:14px;color:#94a3b8;line-height:1.4;">' + text + '</p>' +
                '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
                    '<button type="button" id="modal-cancel" style="background:#1e293b;color:#cbd5e1;border:1px solid #334155;padding:11px;border-radius:12px;font-weight:600;">Отмена</button>' +
                    '<button type="button" id="modal-ok" style="background:#dc2626;color:#ffffff;padding:11px;border-radius:12px;font-weight:700;">Удалить</button>' +
                '</div>' +
            '</div>';

        document.body.appendChild(overlay);

        overlay.querySelector('#modal-cancel').addEventListener('click', function () {
            window.UI.vibrate(12);
            overlay.remove();
        });
        overlay.addEventListener('click', function (e) {
            if (e.target === overlay) overlay.remove();
        });
        overlay.querySelector('#modal-ok').addEventListener('click', function () {
            window.UI.vibrate(30);
            overlay.remove();
            if (typeof onConfirm === 'function') onConfirm();
        });
    }
};

// Автоматический тактильный отклик для всех ползунков и кнопок
(function () {
    let lastVibe = 0;

    document.addEventListener('input', function (e) {
        if (e.target && e.target.type === 'range') {
            const now = Date.now();
            if (now - lastVibe > 35) {
                window.UI.vibrate(12);
                lastVibe = now;
            }
        }
    });

    document.addEventListener('click', function (e) {
        const btn = e.target.closest('button');
        if (btn && !btn.id.startsWith('modal-')) {
            window.UI.vibrate(15);
        }
    });
})();
