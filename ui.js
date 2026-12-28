window.UI = {
    esc: function (str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    },
	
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

    confirm: function (title, message, confirmText = 'Подтвердить', isDanger = false) {
        this.vibrate(25);

        const isCallback = typeof confirmText === 'function';
        const onConfirm = isCallback ? confirmText : null;
        const btnLabel = isCallback ? 'Удалить' : confirmText;
        const dangerMode = isCallback ? true : isDanger;

        return new Promise((resolve) => {
            const old = document.getElementById('app-modal');
            if (old) old.remove();

            const modal = document.createElement('div');
            modal.id = 'app-modal';
            modal.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.82);backdrop-filter:blur(4px);z-index:10050;display:flex;align-items:center;justify-content:center;padding:16px;';
            const btnBg = dangerMode ? '#dc2626' : '#F59E0B';
            const btnColor = dangerMode ? '#ffffff' : '#0B0F19';

            modal.innerHTML =
                '<div style="background:#0f172a;border:1px solid rgba(245,158,11,0.4);border-radius:20px;padding:20px;width:100%;max-width:340px;box-shadow:0 20px 40px rgba(0,0,0,0.6);">' +
                    '<h3 style="margin:0 0 8px;font-size:17px;color:' + (dangerMode ? '#f87171' : '#F59E0B') + ';">' + title + '</h3>' +
                    '<p style="margin:0 0 18px;font-size:13px;color:#cbd5e1;line-height:1.45;">' + message + '</p>' +
                    '<div class="flex gap-2">' +
                        '<button type="button" id="ui-m-cancel" class="flex-1" style="background:#1e293b;color:#cbd5e1;padding:10px;border-radius:12px;font-size:13px;font-weight:600;">Отмена</button>' +
                        '<button type="button" id="ui-m-ok" class="flex-1" style="background:' + btnBg + ';color:' + btnColor + ';padding:10px;border-radius:12px;font-size:13px;font-weight:800;">' + btnLabel + '</button>' +
                    '</div>' +
                '</div>';

            document.body.appendChild(modal);
            const close = (val) => {
                window.UI.vibrate(val ? 30 : 12);
                modal.remove();
                if (val && typeof onConfirm === 'function') onConfirm();
                resolve(val);
            };

            modal.querySelector('#ui-m-cancel').addEventListener('click', () => close(false));
            modal.querySelector('#ui-m-ok').addEventListener('click', () => close(true));
            modal.addEventListener('click', (e) => { if (e.target === modal) close(false); });
        });
    },

    prompt: function (title, message, defaultVal = '', isPassword = false) {
        return new Promise((resolve) => {
            const modal = document.createElement('div');
            modal.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.82);backdrop-filter:blur(4px);z-index:10050;display:flex;align-items:center;justify-content:center;padding:16px;';

            modal.innerHTML =
                '<div style="background:#0f172a;border:1px solid rgba(245,158,11,0.4);border-radius:20px;padding:20px;width:100%;max-width:340px;box-shadow:0 20px 40px rgba(0,0,0,0.6);">' +
                    '<h3 style="margin:0 0 6px;font-size:17px;color:#F59E0B;">' + title + '</h3>' +
                    (message ? '<p style="margin:0 0 12px;font-size:12px;color:#94a3b8;">' + message + '</p>' : '') +
                    '<input type="' + (isPassword ? 'password' : 'text') + '" id="ui-p-inp" value="' + String(defaultVal).replace(/"/g, '&quot;') + '" style="width:100%;margin-bottom:14px;' + (isPassword ? 'letter-spacing:6px;text-align:center;font-weight:800;font-size:18px;' : '') + '">' +
                    '<div class="flex gap-2">' +
                        '<button type="button" id="ui-p-cancel" class="flex-1" style="background:#1e293b;color:#cbd5e1;padding:10px;border-radius:12px;font-size:13px;font-weight:600;">Отмена</button>' +
                        '<button type="button" id="ui-p-ok" class="flex-1" style="background:#F59E0B;color:#0B0F19;padding:10px;border-radius:12px;font-size:13px;font-weight:800;">Готово</button>' +
                    '</div>' +
                '</div>';

            document.body.appendChild(modal);
            const inp = modal.querySelector('#ui-p-inp');
            inp.focus();
            inp.select();

            const close = (val) => { modal.remove(); resolve(val); };

            modal.querySelector('#ui-p-cancel').addEventListener('click', () => close(null));
            modal.querySelector('#ui-p-ok').addEventListener('click', () => close(inp.value));
            inp.addEventListener('keyup', (e) => { if (e.key === 'Enter') close(inp.value); });
            modal.addEventListener('click', (e) => { if (e.target === modal) close(null); });
        });
    },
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
