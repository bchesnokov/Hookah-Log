window.SettingsUI = {
    get: function () {
        try {
            const raw = localStorage.getItem('hookah_app_settings');
            const parsed = raw ? JSON.parse(raw) : {};
            return Object.assign({ mode: 'personal', vibration: true, bowlWeight: 18 }, parsed);
        } catch (e) {
            return { mode: 'personal', vibration: true, bowlWeight: 18 };
        }
    },

    set: function (patch) {
        const next = Object.assign(this.get(), patch);
        localStorage.setItem('hookah_app_settings', JSON.stringify(next));
        return next;
    },

    applyMode: function () {
        const cfg = this.get();
        const isVenue = cfg.mode === 'venue';
        const subtitle = document.getElementById('header-subtitle');
        if (subtitle) {
            if (isVenue) {
                subtitle.textContent = '🏢 Режим заведения';
                subtitle.style.color = '#F59E0B';
                subtitle.style.fontWeight = '700';
            } else {
                subtitle.textContent = 'Мастер забивок';
                subtitle.style.color = '#94a3b8';
                subtitle.style.fontWeight = '400';
            }
        }

        const navGrid = document.querySelector('nav > div');
        if (!navGrid) return;
		
        const invLabel = navGrid.querySelector('.tab[data-tab="inventory"] span');
        if (invLabel) {
            invLabel.textContent = isVenue ? 'Склад' : 'Полка';
        }		

        navGrid.style.gridTemplateColumns = isVenue ? 'repeat(5, 1fr)' : 'repeat(4, 1fr)';
        let venueTab = navGrid.querySelector('.tab[data-tab="venue"]');

        if (isVenue && !venueTab) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'tab';
            btn.dataset.tab = 'venue';
            btn.innerHTML =
                '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
                    '<rect x="3" y="4" width="18" height="14" rx="2"/>' +
                    '<line x1="8" y1="21" x2="16" y2="21"/>' +
                    '<line x1="12" y1="18" x2="12" y2="21"/>' +
                '</svg>' +
                '<span>Столы</span>';
            navGrid.appendChild(btn);
        } else if (!isVenue && venueTab) {
            if (venueTab.classList.contains('active')) {
                const firstTab = navGrid.querySelector('.tab[data-tab="constructor"]');
                if (firstTab) firstTab.click();
            }
            venueTab.remove();
        }
    },

    open: function () {
        if (window.UI) window.UI.vibrate(15);
        const old = document.getElementById('settings-modal');
        if (old) old.remove();

        const cfg = this.get();
        const isPro = cfg.mode === 'venue';
        const vibeOn = cfg.vibration !== false;

        const venueSettingsHtml = isPro
            ? '<div class="flex items-center justify-between mb-3" style="background:#0B0F19;padding:10px 12px;border-radius:12px;border:1px solid rgba(245,158,11,0.35);">' +
                  '<div>' +
                      '<div style="font-size:14px;font-weight:600;color:#f8fafc;">Вес стандартной чаши (г)</div>' +
                      '<div style="font-size:11px;color:#94a3b8;">Расчёт граммовки в Конструкторе</div>' +
                  '</div>' +
                  '<input type="number" id="cfg-weight" min="8" max="40" value="' + (cfg.bowlWeight || 18) + '" style="width:68px !important;text-align:center;padding:6px;">' +
              '</div>'
            : '';

        const overlay = document.createElement('div');
        overlay.id = 'settings-modal';
        overlay.style.cssText =
            'position:fixed;inset:0;z-index:95;background:rgba(2,6,23,0.84);' +
            'backdrop-filter:blur(4px);display:flex;align-items:flex-end;justify-content:center;padding:12px;';

        overlay.innerHTML =
            '<div style="width:100%;max-width:440px;background:#0f172a;border:1px solid #334155;border-radius:22px;padding:18px;box-shadow:0 20px 40px rgba(0,0,0,0.65);">' +
                '<div class="flex items-center justify-between mb-3">' +
                    '<h3 style="margin:0;font-size:18px;font-weight:700;color:#ffffff;">⚙️ Настройки</h3>' +
                    '<button type="button" id="cfg-close" style="background:transparent;color:#94a3b8;padding:4px 8px;font-size:16px;">✕</button>' +
                '</div>' +

                '<div class="mb-3">' +
                    '<div style="font-size:12px;color:#94a3b8;margin-bottom:6px;">Режим работы приложения:</div>' +
                    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
                        '<button type="button" id="mode-personal" style="padding:10px;border-radius:12px;font-size:13px;font-weight:700;' +
                            (!isPro ? 'background:#F59E0B;color:#0B0F19;' : 'background:#1e293b;color:#cbd5e1;border:1px solid #334155;') + '">' +
                            '🏠 Для себя' +
                        '</button>' +
                        '<button type="button" id="mode-venue" style="padding:10px;border-radius:12px;font-size:13px;font-weight:700;' +
                            (isPro ? 'background:#F59E0B;color:#0B0F19;' : 'background:#1e293b;color:#cbd5e1;border:1px solid #334155;') + '">' +
                            '🏢 Для заведения' +
                        '</button>' +
                    '</div>' +
                '</div>' +

                venueSettingsHtml +

                '<div class="flex items-center justify-between mb-4" style="background:#0B0F19;padding:10px 12px;border-radius:12px;border:1px solid #1e293b;">' +
                    '<div>' +
                        '<div style="font-size:14px;font-weight:600;color:#f8fafc;">Тактильный отклик</div>' +
                        '<div style="font-size:11px;color:#94a3b8;">Вибрация при движении ползунков</div>' +
                    '</div>' +
                    '<button type="button" id="cfg-vibe" style="padding:6px 14px;border-radius:10px;font-size:12px;font-weight:700;' +
                        (vibeOn ? 'background:#10b981;color:#0B0F19;' : 'background:#334155;color:#cbd5e1;') + '">' +
                        (vibeOn ? 'Вкл' : 'Выкл') +
                    '</button>' +
                '</div>' +

                '<button type="button" id="cfg-check-update" class="w-full" style="background:#1e293b;color:#F59E0B;border:1px solid rgba(245,158,11,0.35);padding:11px;border-radius:12px;font-size:13px;font-weight:700;">' +
                    '🔄 Проверить обновления' +
                '</button>' +
            '</div>';

        document.body.appendChild(overlay);

        const close = () => overlay.remove();
        overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
        overlay.querySelector('#cfg-close').addEventListener('click', close);

        overlay.querySelector('#mode-personal').addEventListener('click', () => {
			const active = document.querySelector('.tab.active'); if (active) active.click();
            this.set({ mode: 'personal' });
            this.applyMode();
            if (window.UI) window.UI.toast('🏠 Включён домашний режим');
            close();
            this.open();
        });

        overlay.querySelector('#mode-venue').addEventListener('click', () => {
			const active = document.querySelector('.tab.active'); if (active) active.click();
            this.set({ mode: 'venue' });
            this.applyMode();
            if (window.UI) window.UI.toast('🏢 Включён режим заведения');
            close();
            this.open();
        });

        const weightInput = overlay.querySelector('#cfg-weight');
        if (weightInput) {
            weightInput.addEventListener('change', (e) => {
                const val = Math.max(8, Math.min(40, parseInt(e.target.value, 10) || 18));
                this.set({ bowlWeight: val });
                if (window.UI) window.UI.toast('Вес чаши: ' + val + ' г');
            });
        }

        overlay.querySelector('#cfg-vibe').addEventListener('click', () => {
            const next = !(this.get().vibration !== false);
            this.set({ vibration: next });
            if (window.UI) window.UI.toast(next ? '📳 Вибрация включена' : '🔕 Вибрация выключена');
            close();
            this.open();
        });

        overlay.querySelector('#cfg-check-update').addEventListener('click', () => {
            close();
            const badge = document.getElementById('header-badge');
            if (badge) badge.click();
        });
    }
};

document.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('btn-open-settings');
    if (btn) {
        btn.addEventListener('click', () => window.SettingsUI.open());
    }
    window.SettingsUI.applyMode();
});
