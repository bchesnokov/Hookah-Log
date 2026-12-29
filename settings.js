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
        document.body.setAttribute('data-theme', cfg.theme || 'amber');
        const isVenue = cfg.mode === 'venue';
        const navGrid = document.querySelector('nav > div');
        if (!navGrid) return;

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

        const invLabel = navGrid.querySelector('.tab[data-tab="inventory"] span');
        if (invLabel) invLabel.textContent = isVenue ? 'Склад' : 'Полка';

        navGrid.style.gridTemplateColumns = 'repeat(5, 1fr)';
        const oldExtra = navGrid.querySelector('.tab[data-tab="venue"], .tab[data-tab="friends"]');
        const wasActive = oldExtra && oldExtra.classList.contains('active');
        if (oldExtra) oldExtra.remove();

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tab' + (wasActive ? ' active' : '');

        if (isVenue) {
            btn.dataset.tab = 'venue';
            btn.innerHTML =
                '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
                    '<rect x="3" y="4" width="18" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="18" x2="12" y2="21"/>' +
                '</svg><span>Столы</span>';
        } else {
            btn.dataset.tab = 'friends';
            btn.innerHTML =
                '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
                    '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>' +
                '</svg><span>Тусовка</span>';
        }
        navGrid.appendChild(btn);
    },

    open: function () {
        if (window.UI) window.UI.vibrate(15);
        const old = document.getElementById('settings-modal');
        if (old) old.remove();

        const cfg = this.get();
        const isPro = cfg.mode === 'venue';
        const vibeOn = cfg.vibration !== false;
        const sess = window.CloudAPI ? window.CloudAPI.getSession() : null;

        const cloudHtml = sess && sess.user
            ? '<div style="background:#0B0F19;padding:12px;border-radius:14px;border:1px solid rgba(16,185,129,0.4);margin-bottom:12px;">' +
                  '<div class="flex items-center justify-between mb-2">' +
                      '<span style="font-size:12px;color:#10b981;font-weight:700;">☁️ Облако подключено</span>' +
                      '<button type="button" id="cld-logout" style="background:transparent;color:#94a3b8;font-size:11px;padding:2px 6px;">Выйти</button>' +
                  '</div>' +
                  '<div style="font-size:13px;color:#f8fafc;margin-bottom:10px;word-break:break-all;">' + sess.user.email + '</div>' +
                  '<div class="flex gap-2 mb-2">' +
                      '<button type="button" id="cld-up" class="flex-1" style="background:#F59E0B;color:#0B0F19;font-weight:700;padding:8px;border-radius:10px;font-size:12px;">⬆ В облако</button>' +
                      '<button type="button" id="cld-down" class="flex-1" style="background:#1e293b;color:#38bdf8;border:1px solid #334155;font-weight:700;padding:8px;border-radius:10px;font-size:12px;">⬇ Из облака</button>' +
                  '</div>' +
                  '<button type="button" id="cld-del" class="w-full" style="background:transparent;color:#f87171;font-size:11px;padding:4px;">Удалить данные аккаунта</button>' +
              '</div>'
            : '<div style="background:#0B0F19;padding:12px;border-radius:14px;border:1px solid #1e293b;margin-bottom:12px;">' +
                  '<div style="font-size:13px;font-weight:700;color:#f8fafc;margin-bottom:6px;">☁️ Облачный аккаунт</div>' +
                  '<div id="cld-step-email" class="flex gap-2">' +
                      '<input type="email" id="cld-email" placeholder="Ваш email для входа" class="flex-1" style="padding:8px !important;font-size:13px !important;">' +
                      '<button type="button" id="cld-send-code" style="background:#F59E0B;color:#0B0F19;font-weight:700;padding:8px 12px;border-radius:10px;font-size:12px;">Код</button>' +
                  '</div>' +
                  '<div id="cld-step-otp" class="hidden flex gap-2" style="margin-top:8px;">' +
                      '<input type="text" id="cld-code" inputmode="numeric" maxlength="10" placeholder="Код из письма" class="flex-1" style="padding:8px !important;font-size:13px !important;">' +
                      '<button type="button" id="cld-verify" style="background:#10b981;color:#0B0F19;font-weight:700;padding:8px 12px;border-radius:10px;font-size:12px;">Войти</button>' +
                  '</div>' +
              '</div>';

        const overlay = document.createElement('div');
        overlay.id = 'settings-modal';
        overlay.style.cssText =
            'position:fixed;inset:0;z-index:95;background:rgba(2,6,23,0.84);' +
            'backdrop-filter:blur(4px);display:flex;align-items:flex-end;justify-content:center;padding:12px;';

        overlay.innerHTML =
            '<div style="width:100%;max-width:440px;background:#0f172a;border:1px solid #334155;border-radius:22px;padding:18px;box-shadow:0 20px 40px rgba(0,0,0,0.65);max-height:90vh;overflow-y:auto;">' +
                '<div class="flex items-center justify-between mb-3">' +
                    '<h3 style="margin:0;font-size:18px;font-weight:700;color:#ffffff;">⚙️ Настройки</h3>' +
                    '<button type="button" id="cfg-close" style="background:transparent;color:#94a3b8;padding:4px 8px;font-size:16px;">✕</button>' +
                '</div>' +
                cloudHtml +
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

                '<div class="flex items-center justify-between mb-3" style="background:#0B0F19;padding:10px 12px;border-radius:12px;border:1px solid #1e293b;">' +
                    '<div>' +
                        '<div style="font-size:14px;font-weight:600;color:#f8fafc;">Тактильный отклик</div>' +
                        '<div style="font-size:11px;color:#94a3b8;">Вибрация при движении ползунков</div>' +
                    '</div>' +
                    '<button type="button" id="cfg-vibe" style="padding:6px 14px;border-radius:10px;font-size:12px;font-weight:800;' +
                        (vibeOn ? 'background:var(--accent, #F59E0B);color:#0B0F19;' : 'background:#334155;color:#cbd5e1;') + '">' +
                        (vibeOn ? 'Вкл' : 'Выкл') +
                    '</button>' +
                '</div>' +
                '<div class="flex items-center justify-between mb-3" style="background:#0B0F19;padding:10px 12px;border-radius:12px;border:1px solid #1e293b;">' +
                    '<div>' +
                        '<div style="font-size:14px;font-weight:600;color:#f8fafc;">❄️ Новогодний снег</div>' +
                        '<div style="font-size:11px;color:#94a3b8;">Праздничная анимация снежинок</div>' +
                    '</div>' +
                    '<button type="button" id="cfg-snow" style="padding:6px 14px;border-radius:10px;font-size:12px;font-weight:800;' +
                        ((window.SnowFX && window.SnowFX.isEnabled()) ? 'background:var(--accent, #F59E0B);color:#0B0F19;' : 'background:#334155;color:#cbd5e1;') + '">' +
                        ((window.SnowFX && window.SnowFX.isEnabled()) ? 'Вкл' : 'Выкл') +
                    '</button>' +
                '</div>' +
				
                '<div class="mb-3" style="background:#0B0F19;padding:10px 12px;border-radius:12px;border:1px solid #1e293b;">' +
                    '<div style="font-size:14px;font-weight:600;color:#f8fafc;margin-bottom:8px;">🎨 Цвет интерфейса</div>' +
                    '<div class="flex gap-2">' +
                        [
                            { id: 'amber', name: 'Янтарь', hex: '#f59e0b' },
                            { id: 'emerald', name: 'Изумруд', hex: '#10b981' },
                            { id: 'cyan', name: 'Неон', hex: '#38bdf8' },
                            { id: 'purple', name: 'Аметист', hex: '#a855f7' }
                        ].map(t => {
                            const active = (cfg.theme || 'amber') === t.id;
                            return '<button type="button" class="cfg-theme-btn flex-1" data-theme="' + t.id + '" style="padding:7px 4px;border-radius:10px;font-size:11px;font-weight:700;background:#1e293b;color:#f8fafc;border:2px solid ' + (active ? t.hex : 'transparent') + ';">' +
                                '<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:' + t.hex + ';margin-right:4px;"></span>' + t.name +
                            '</button>';
                        }).join('') +
                    '</div>' +
                '</div>' +

                '<button type="button" id="cfg-check-update" class="w-full mb-2" style="background:#1e293b;color:#F59E0B;border:1px solid rgba(245,158,11,0.35);padding:11px;border-radius:12px;font-size:13px;font-weight:700;">' +
                    '🔄 Проверить обновления' +
                '</button>' +
                '<button type="button" id="cfg-feedback-btn" class="w-full" style="background:#0B0F19;color:#cbd5e1;border:1px solid #334155;padding:11px;border-radius:12px;font-size:13px;font-weight:600;">' +
                    '💬 Сообщить об ошибке / Идея' +
                '</button>' +
				
                '<div style="text-align:center;margin-top:12px;">' +
                    '<a href="./privacy.html" target="_blank" style="font-size:12px;color:#64748b;text-decoration:underline;">Политика конфиденциальности (18+)</a>' +
                '</div>' +
            '</div>';


        document.body.appendChild(overlay);

        const close = () => overlay.remove();
        overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
        overlay.querySelector('#cfg-close').addEventListener('click', close);

        const sendBtn = overlay.querySelector('#cld-send-code');
        if (sendBtn && window.CloudAPI) {
            sendBtn.addEventListener('click', async () => {
                const email = overlay.querySelector('#cld-email').value.trim();
                if (!email) return;
                sendBtn.disabled = true;
                try {
                    await window.CloudAPI.sendOtp(email);
                    overlay.querySelector('#cld-step-otp').classList.remove('hidden');
                    if (window.UI) window.UI.toast('✉️ 6-значный код отправлен на почту!');
                } catch (e) {
                    if (window.UI) window.UI.toast(e.message, true);
                } finally {
                    sendBtn.disabled = false;
                }
            });

            overlay.querySelector('#cld-verify').addEventListener('click', async () => {
                const email = overlay.querySelector('#cld-email').value.trim();
                const code = overlay.querySelector('#cld-code').value.trim();
                if (!email || !code) return;
                try {
                    await window.CloudAPI.verifyOtp(email, code);
                    if (window.UI) window.UI.toast('✅ Вход выполнен!');
                    close();
                    this.open();
                } catch (e) {
                    if (window.UI) window.UI.toast(e.message, true);
                }
            });
        }

        const upBtn = overlay.querySelector('#cld-up');
        if (upBtn) {
            upBtn.addEventListener('click', async () => {
                try {
                    await window.CloudAPI.syncUp();
                    if (window.UI) window.UI.toast('☁️ Данные сохранены в облако!');
                } catch (e) {
                    if (window.UI) window.UI.toast(e.message, true);
                }
            });
        }

        const downBtn = overlay.querySelector('#cld-down');
        if (downBtn) {
            downBtn.addEventListener('click', async () => {
                try {
                    const ok = await window.CloudAPI.syncDown();
                    if (window.UI) window.UI.toast(ok ? '✅ Данные восстановлены!' : 'В облаке пока нет копии');
                    if (ok) {
                        close();
                        const cur = sessionStorage.getItem('hookah_active_tab') || 'constructor';
                        if (typeof window.switchTab === 'function') {
                            window.switchTab(cur);
                        }
                    }
                } catch (e) {
                    if (window.UI) window.UI.toast(e.message, true);
                }
            });
        }

        const logoutBtn = overlay.querySelector('#cld-logout');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => {
                const doLogout = () => {
                    window.CloudAPI.logout();
                    if (window.UI) window.UI.toast('Вы вышли из аккаунта');
                    close();
                    this.open();
                };
                if (isPro && window.VenueAPI) {
                    window.VenueAPI.requireAdmin(doLogout);
                } else {
                    doLogout();
                }
            });
        }

        const delAccBtn = overlay.querySelector('#cld-del');
        if (delAccBtn) {
            delAccBtn.addEventListener('click', () => {
                const doDelete = async () => {
                    if (!(await window.UI.confirm('🗑 Удаление данных', 'Удалить ваши облачные данные и профиль из базы? Это действие нельзя отменить.', 'Удалить', true))) return;
                    await window.CloudAPI.deleteAccountData();
                    if (window.UI) window.UI.toast('🗑 Облачные данные удалены');
                    close();
                    this.open();
                };
                if (isPro && window.VenueAPI) {
                    window.VenueAPI.requireAdmin(doDelete);
                } else {
                    doDelete();
                }
            });
        }

        overlay.querySelector('#mode-personal').addEventListener('click', () => {
            this.set({ mode: 'personal' });
            this.applyMode();
            if (window.UI) window.UI.toast('🏠 Включён домашний режим');
            close();
            this.open();
            const active = document.querySelector('.tab.active');
            if (active) active.click();
        });

        overlay.querySelector('#mode-venue').addEventListener('click', () => {
            this.set({ mode: 'venue' });
            this.applyMode();
            if (window.UI) window.UI.toast('🏢 Включён режим заведения');
            close();
            this.open();
            const active = document.querySelector('.tab.active');
            if (active) active.click();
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
		
		const snowBtn = overlay.querySelector('#cfg-snow');
        if (snowBtn && window.SnowFX) {
            snowBtn.addEventListener('click', () => {
                const on = window.SnowFX.toggle();
                snowBtn.textContent = on ? 'Вкл' : 'Выкл';
                snowBtn.style.background = on ? 'var(--accent, #F59E0B)' : '#334155';
                snowBtn.style.color = on ? '#0B0F19' : '#cbd5e1';
            });
        }

        overlay.querySelectorAll('.cfg-theme-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.set({ theme: btn.dataset.theme });
                this.applyMode();
                if (window.UI) window.UI.toast('🎨 Цвет темы обновлён');
                close();
                this.open();
            });
        });

        overlay.querySelector('#cfg-check-update').addEventListener('click', () => {
            close();
            const badge = document.getElementById('header-badge');
            if (badge) badge.click();
        });
		
		overlay.querySelector('#cfg-feedback-btn').addEventListener('click', () => {
            close();
            const modal = document.createElement('div');
            modal.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.84);backdrop-filter:blur(4px);z-index:10050;display:flex;align-items:center;justify-content:center;padding:16px;';

            const esc = window.UI ? window.UI.esc : (s => String(s || ''));
            const userEmail = (sess && sess.user && sess.user.email) ? esc(sess.user.email) : '';
            const appVer = localStorage.getItem('hookah_active_version') || '';

            modal.innerHTML =
                '<div style="background:#0f172a;border:1px solid rgba(245,158,11,0.4);border-radius:20px;padding:20px;width:100%;max-width:360px;box-shadow:0 20px 40px rgba(0,0,0,0.6);">' +
                    '<h3 style="margin:0 0 6px;font-size:17px;color:#F59E0B;">💬 Связь с разработчиком</h3>' +
                    '<p style="margin:0 0 12px;font-size:12px;color:#94a3b8;">Опишите найденную ошибку или предложите новую идею — мы всё читаем!</p>' +
                    '<select id="fb-cat" style="width:100%;margin-bottom:10px;">' +
                        '<option value="Ошибка">🐞 Нашёл ошибку</option>' +
                        '<option value="Идея">💡 Идея для улучшения</option>' +
                        '<option value="Вопрос">❓ Вопрос по работе</option>' +
                    '</select>' +
                    '<input type="text" id="fb-contact" placeholder="Ваш email или Telegram (необязательно)" value="' + userEmail + '" style="width:100%;margin-bottom:10px;">' +
                    '<textarea id="fb-text" rows="4" placeholder="Напишите ваше сообщение..." style="width:100%;margin-bottom:14px;"></textarea>' +
                    '<div class="flex gap-2">' +
                        '<button type="button" id="fb-cancel" class="flex-1" style="background:#1e293b;color:#cbd5e1;padding:10px;border-radius:12px;font-size:13px;font-weight:600;">Отмена</button>' +
                        '<button type="button" id="fb-send" class="flex-1" style="background:#F59E0B;color:#0B0F19;padding:10px;border-radius:12px;font-size:13px;font-weight:800;">Отправить</button>' +
                    '</div>' +
                '</div>';

            document.body.appendChild(modal);
            const textInp = modal.querySelector('#fb-text');
            textInp.focus();

            modal.querySelector('#fb-cancel').addEventListener('click', () => modal.remove());
            modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });

            modal.querySelector('#fb-send').addEventListener('click', async () => {
                const msg = textInp.value.trim();
                if (!msg) {
                    if (window.UI) window.UI.toast('Введите текст сообщения!', true);
                    return;
                }
                const sendBtn = modal.querySelector('#fb-send');
                sendBtn.disabled = true;
                sendBtn.textContent = '...';

                try {
                    const url = (window.CloudAPI && window.CloudAPI.URL) || 'https://supabase.co';
                    const headers = window.CloudAPI ? window.CloudAPI.headers(false) : { 'Content-Type': 'application/json' };
                    const res = await fetch(url + '/rest/v1/app_feedback', {
                        method: 'POST',
                        headers: headers,
                        body: JSON.stringify([{
                            user_email: modal.querySelector('#fb-contact').value.trim(),
                            category: modal.querySelector('#fb-cat').value,
                            message: msg,
                            app_version: appVer
                        }])
                    });
                    if (!res.ok) throw new Error('Ошибка отправки');
                    modal.remove();
                    if (window.UI) window.UI.toast('✅ Спасибо! Сообщение отправлено разработчику.');
                } catch (e) {
                    sendBtn.disabled = false;
                    sendBtn.textContent = 'Отправить';
                    if (window.UI) window.UI.toast('⚠️ Не удалось отправить. Проверьте интернет.', true);
                }
            });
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
