window.ShareAPI = {
    encodeMix: function (entry) {
        const payload = {
            m: (entry.mix || []).map(x => [x.brand, x.taste, x.percent]),
            s: entry.setup ? [
                entry.setup.hookah || '',
                entry.setup.bowl || '',
                entry.setup.packing || '',
                entry.setup.heat || '',
                entry.setup.coals || ''
            ] : [],
            n: entry.note || ''
        };
        const json = JSON.stringify(payload);
        const bytes = new TextEncoder().encode(json);
        let bin = '';
        bytes.forEach(b => { bin += String.fromCharCode(b); });
        return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    },

    decodeMix: function (hashStr) {
        try {
            let b64 = hashStr.replace(/-/g, '+').replace(/_/g, '/');
            while (b64.length % 4) b64 += '=';
            const bin = atob(b64);
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            const json = new TextDecoder().decode(bytes);
            const p = JSON.parse(json);
            if (!Array.isArray(p.m) || p.m.length === 0) return null;

            return {
                mix: p.m.map(arr => ({ brand: arr[0], taste: arr[1], percent: arr[2] })),
                setup: Array.isArray(p.s) && p.s.length >= 5 ? {
                    hookah: p.s[0],
                    bowl: p.s[1],
                    packing: p.s[2],
                    heat: p.s[3],
                    coals: p.s[4]
                } : null,
                note: p.n || ''
            };
        } catch (e) {
            console.error('Ошибка чтения рецепта из ссылки:', e);
            return null;
        }
    },

    buildShareUrl: function (entry) {
        const baseUrl = window.location.origin + window.location.pathname;
        return baseUrl + '#mix=' + this.encodeMix(entry);
    },

    shareAsLink: async function (entry) {
        const url = this.buildShareUrl(entry);
        const mixTitle = (entry.mix || []).map(m => m.brand + ' ' + m.taste + ' (' + m.percent + '%)').join(' + ');
        const shareText = '💨 Зацени забивку в «Кальянщике»:\n' + mixTitle + '\n\nОткрыть рецепт в конструкторе:';

        if (navigator.share) {
            try {
                await navigator.share({ title: 'Рецепт забивки — Кальянщик', text: shareText, url: url });
                return;
            } catch (err) {
                if (err.name === 'AbortError') return;
            }
        }

        try {
            await navigator.clipboard.writeText(shareText + '\n' + url);
            window.UI.toast('🔗 Ссылка на рецепт скопирована!');
        } catch (e) {
            prompt('Скопируй ссылку на рецепт:', url);
        }
    },
    generateCardBlob: function (entry) {
        return new Promise((resolve) => {
            const w = 1080;
            const h = 1350;
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');

			const themeColors = {
				amber: '#F59E0B',
				emerald: '#10b981',
				cyan: '#38bdf8',
				purple: '#a855f7'
			};
			const currentTheme = (window.SettingsUI && window.SettingsUI.get().theme) || 'amber';
			const accent = themeColors[currentTheme] || '#F59E0B';

            // Тёмный градиентный фон
            const bg = ctx.createLinearGradient(0, 0, w, h);
            bg.addColorStop(0, '#0B0F19');
            bg.addColorStop(1, '#111827');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, w, h);

            // Внешняя рамка карточки
            ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.roundRect(48, 48, w - 96, h - 96, 42);
            ctx.stroke();

            // Шапка карточки
            ctx.fillStyle = accent;
            ctx.font = 'bold 44px sans-serif';
            ctx.fillText('КАЛЬЯНЩИК', 96, 140);

            ctx.fillStyle = '#94a3b8';
            ctx.font = '28px sans-serif';
            ctx.fillText('РЕЦЕПТ ЗАБИВКИ', 96, 182);

            // Оценка и вердикт справа сверху
            const rating = entry.ratings ? entry.ratings.overall : 5;
            const verdict = entry.verdict || 'Топ';
            ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
            ctx.beginPath();
            ctx.roundRect(w - 370, 95, 274, 88, 22);
            ctx.fill();

            ctx.fillStyle = accent;
            ctx.font = 'bold 36px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('★ ' + rating + '/5 • ' + verdict, w - 233, 150);
            ctx.textAlign = 'left';

            // Разделитель
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(96, 225);
            ctx.lineTo(w - 96, 225);
            ctx.stroke();

            // Состав микса (полоски процентов)
            let y = 290;
            (entry.mix || []).forEach((m) => {
                ctx.fillStyle = '#f8fafc';
                ctx.font = 'bold 38px sans-serif';
                ctx.fillText(m.brand + ' — ' + m.taste, 96, y);

                ctx.fillStyle = accent;
                ctx.font = 'bold 40px sans-serif';
                ctx.textAlign = 'right';
                ctx.fillText(m.percent + '%', w - 96, y);
                ctx.textAlign = 'left';

                // Фон прогресс-бара
                ctx.fillStyle = '#1e293b';
                ctx.beginPath();
                ctx.roundRect(96, y + 20, w - 192, 22, 11);
                ctx.fill();

                // Заполнение прогресс-бара
                const barW = Math.max(24, Math.round(((w - 192) * m.percent) / 100));
                ctx.fillStyle = accent;
                ctx.beginPath();
                ctx.roundRect(96, y + 20, barW, 22, 11);
                ctx.fill();

                y += 118;
            });

            // Блок Сетапа
            const s = entry.setup || {};
            const setupY = Math.max(y + 20, 880);
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.roundRect(96, setupY, w - 192, 190, 26);
            ctx.fill();
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = accent;
            ctx.font = 'bold 28px sans-serif';
            ctx.fillText('СЕТАП И ЖАР', 130, setupY + 52);

            ctx.fillStyle = '#e2e8f0';
            ctx.font = '30px sans-serif';
            ctx.fillText('💨 ' + (s.hookah || '—') + '  •  🏺 ' + (s.bowl || '—'), 130, setupY + 104);
            ctx.fillText('🔥 ' + (s.packing || '—') + '  •  ' + (s.heat || '—') + ' (' + (s.coals || '—') + ')', 130, setupY + 152);

            // Подвал с ссылкой
            ctx.fillStyle = '#64748b';
            ctx.font = '26px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('Кальянщик • RuStore', canvas.width / 2, canvas.height - 28);
            ctx.textAlign = 'left';

            canvas.toBlob((blob) => resolve(blob), 'image/png');
        });
    },

    shareAsImage: async function (entry) {
        window.UI.toast('🎨 Рисуем карточку рецепта...');
        const blob = await this.generateCardBlob(entry);
        if (!blob) {
            window.UI.toast('Не удалось создать картинку', true);
            return;
        }

        const file = new File([blob], 'hookah-mix.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
            try {
                await navigator.share({
                    files: [file],
                    title: 'Рецепт забивки — Кальянщик'
                });
                return;
            } catch (err) {
                if (err.name === 'AbortError') return;
            }
        }

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'hookah-mix-' + Date.now() + '.png';
        a.click();
        URL.revokeObjectURL(url);
        window.UI.toast('🖼 Картинка сохранена в загрузки!');
    },

    openShareMenu: function (entry) {
        window.UI.vibrate(15);
        const old = document.getElementById('share-modal');
        if (old) old.remove();

        const isLogged = window.CloudAPI && window.CloudAPI.getSession();
        const inAppBtnHtml = isLogged
            ? '<button type="button" id="share-opt-friend" class="w-full mb-2" style="background:linear-gradient(135deg,#0284c7,#0369a1);color:#ffffff;font-weight:800;padding:13px;border-radius:14px;font-size:14px;">' +
                  '👥 Отправить другу в Тусовку' +
              '</button>'
            : '';

        const overlay = document.createElement('div');
        overlay.id = 'share-modal';
        overlay.style.cssText =
            'position:fixed;inset:0;z-index:95;background:rgba(2,6,23,0.84);' +
            'backdrop-filter:blur(4px);display:flex;align-items:flex-end;justify-content:center;padding:16px;';

        overlay.innerHTML =
            '<div style="width:100%;max-width:420px;background:#0f172a;border:1px solid #334155;border-radius:22px;padding:18px;box-shadow:0 20px 40px rgba(0,0,0,0.6);">' +
                '<div class="flex items-center justify-between mb-3">' +
                    '<h3 style="margin:0;font-size:17px;font-weight:700;color:#ffffff;">Поделиться забивкой</h3>' +
                    '<button type="button" id="share-close" style="background:transparent;color:#94a3b8;padding:4px 8px;font-size:16px;">✕</button>' +
                '</div>' +
                '<div id="share-body">' +
                    inAppBtnHtml +
                    '<button type="button" id="share-opt-link" class="w-full mb-2" style="background:#F59E0B;color:#0B0F19;font-weight:800;padding:13px;border-radius:14px;font-size:14px;">' +
                        '🔗 Отправить ссылкой (в Конструктор друга)' +
                    '</button>' +
                    '<button type="button" id="share-opt-img" class="w-full" style="background:#1e293b;color:#f8fafc;border:1px solid #334155;font-weight:700;padding:13px;border-radius:14px;font-size:14px;">' +
                        '🖼 Отправить красивой картинкой (PNG)' +
                    '</button>' +
                '</div>' +
            '</div>';

        document.body.appendChild(overlay);

        overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
        overlay.querySelector('#share-close').addEventListener('click', () => overlay.remove());
        overlay.querySelector('#share-opt-link').addEventListener('click', () => {
            overlay.remove();
            this.shareAsLink(entry);
        });
        overlay.querySelector('#share-opt-img').addEventListener('click', () => {
            overlay.remove();
            this.shareAsImage(entry);
        });

        const friendBtn = overlay.querySelector('#share-opt-friend');
        if (friendBtn) {
            friendBtn.addEventListener('click', async () => {
                const body = overlay.querySelector('#share-body');

                const renderFriendsList = (friends) => {
                    if (!friends || friends.length === 0) {
                        body.innerHTML = '<div style="text-align:center;padding:16px;color:#94a3b8;font-size:13px;">У вас пока нет друзей в Тусовке. Добавьте друга по коду во вкладке «Тусовка»!</div>';
                        return;
                    }
                    body.innerHTML =
                        '<div style="font-size:12px;color:#94a3b8;margin-bottom:10px;">Выберите, кому отправить забивку:</div>' +
                        friends.map(f =>
                            '<button type="button" class="send-to-friend-item w-full mb-2 flex items-center justify-between" data-uid="' + f.id + '" data-nick="' + f.nickname + '" style="background:#1e293b;color:#f8fafc;border:1px solid #334155;padding:12px 14px;border-radius:12px;font-size:14px;font-weight:700;">' +
                                '<span>👤 ' + f.nickname + '</span>' +
                                '<span style="color:#38bdf8;font-size:12px;">Отправить →</span>' +
                            '</button>'
                        ).join('');

                    body.querySelectorAll('.send-to-friend-item').forEach(btn => {
                        btn.addEventListener('click', () => {
                            const uid = btn.dataset.uid;
                            const nick = btn.dataset.nick;
                            overlay.remove();
                            window.UI.toast('🎁 Забивка отправлена другу @' + nick + '!');

                            window.CloudAPI.publishFriendPost(entry, uid).catch(() => {
                                window.UI.toast('⚠️ Ошибка сети при отправке другу', true);
                            });
                        });
                    });
                };

                // 1. Мгновенно показываем друзей из локального кэша
                const cached = JSON.parse(localStorage.getItem('hookah_friends_cache') || 'null');
                const cachedFriends = (cached && cached.feed && Array.isArray(cached.feed.friends)) ? cached.feed.friends : [];

                if (cachedFriends.length > 0) {
                    renderFriendsList(cachedFriends);
                    // Тихо обновляем кэш в фоне на случай появления новых друзей
                    window.CloudAPI.fetchFriendsFeed().then(fresh => {
                        if (fresh && Array.isArray(fresh.friends) && fresh.friends.length > 0) {
                            const prev = JSON.parse(localStorage.getItem('hookah_friends_cache') || '{}');
                            prev.feed = fresh;
                            localStorage.setItem('hookah_friends_cache', JSON.stringify(prev));
                        }
                    }).catch(() => {});
                    return;
                }

                // 2. Если кэш пуст (первый запуск), грузим из облака
                body.innerHTML = '<div style="text-align:center;padding:20px;color:#94a3b8;font-size:13px;">⏳ Загружаем список друзей...</div>';
                try {
                    const feed = await window.CloudAPI.fetchFriendsFeed();
                    renderFriendsList(feed.friends || []);
                } catch (e) {
                    body.innerHTML = '<div style="text-align:center;padding:16px;color:#f87171;font-size:13px;">⚠️ Не удалось загрузить друзей</div>';
                }
            });
        }
    }
};
