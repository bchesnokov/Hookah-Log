	function escHtml(str) {
		return String(str || '')
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;')
			.replace(/'/g, '&#39;');
	}

window.QrGuestUI = {
    checkAndOpen: function () {
        const hash = window.location.hash || '';
        if (!hash.startsWith('#qr=')) return false;

        const params = new URLSearchParams(hash.slice(1));
        const venueId = params.get('qr');
        const tableName = decodeURIComponent(params.get('table') || 'Стол');
        if (!venueId) return false;

        this.render(venueId, tableName);
        return true;
    },

    render: async function (venueId, tableName) {
        const nav = document.querySelector('nav');
        const settingsBtn = document.getElementById('btn-open-settings');
        const badgeBtn = document.getElementById('header-badge');
        const subtitle = document.getElementById('header-subtitle');

        if (nav) nav.style.display = 'none';
        if (settingsBtn) settingsBtn.style.display = 'none';
        if (badgeBtn) badgeBtn.style.display = 'none';
        if (subtitle) {
            subtitle.textContent = '🪑 ' + tableName + ' • Меню гостя';
            subtitle.style.color = '#F59E0B';
        }

        const content = document.getElementById('content');
        content.innerHTML = '<div class="card" style="text-align:center;padding:30px;color:#94a3b8;">⏳ Загружаем актуальное меню заведения...</div>';

        const menu = window.CloudAPI ? await window.CloudAPI.fetchPublicMenu(venueId) : null;
        if (!menu) {
            content.innerHTML =
                '<div class="card" style="text-align:center;padding:28px 16px;">' +
                    '<h3 style="color:#f87171;">Меню временно недоступно</h3>' +
                    '<p style="font-size:13px;color:#94a3b8;">Попросите кальянщика обновить витрину вкусов в облаке.</p>' +
                '</div>';
            return;
        }

        const available = menu.available_tobacco || [];
        const recipes = menu.top_recipes || [];
        let selectedTastes = [];
        let activeFilter = 'all';

        const FILTERS = {
            all: { label: 'Все', words: [] },
            berry: { label: '🍓 Ягодные', words: ['малин', 'клубник', 'черник', 'ежевик', 'вишн', 'смородин', 'арбуз', 'ягод'] },
            citrus: { label: '🍋 Цитрус / Кислые', words: ['лимон', 'грейпфрут', 'апельсин', 'лайм', 'мандарин', 'киви', 'маракуй', 'ананас', 'кисл'] },
            fresh: { label: '❄️ Свежие', words: ['мят', 'лед', 'холод', 'хво', 'эвкалипт', 'supernova', 'ice', 'frost'] },
            sweet: { label: '🍰 Десертные', words: ['ваниль', 'печень', 'шоколад', 'карамел', 'сливк', 'банан', 'кокос', 'орех', 'пирог', 'чизкейк'] }
        };

        content.innerHTML =
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;">' +
                '<button type="button" class="qr-tab-btn" data-mode="order" style="padding:10px;border-radius:12px;font-size:13px;font-weight:700;background:#F59E0B;color:#0B0F19;">💨 Заказать кальян</button>' +
                '<button type="button" class="qr-tab-btn" data-mode="review" style="padding:10px;border-radius:12px;font-size:13px;font-weight:700;background:#1e293b;color:#cbd5e1;border:1px solid #334155;">⭐ Оставить отзыв</button>' +
            '</div>' +
            '<div id="qr-guest-body"></div>';

        const bodyEl = document.getElementById('qr-guest-body');
        function renderOrder() {
            const filterBtns = Object.keys(FILTERS).map(key =>
                '<button type="button" class="qr-flt-btn" data-f="' + key + '" style="padding:6px 10px;border-radius:10px;font-size:12px;font-weight:700;white-space:nowrap;' +
                    (activeFilter === key ? 'background:#F59E0B;color:#0B0F19;' : 'background:#1e293b;color:#cbd5e1;border:1px solid #334155;') + '">' +
                    FILTERS[key].label +
                '</button>'
            ).join('');

            const words = FILTERS[activeFilter].words;
            const filteredTobacco = available.filter(t => {
                if (words.length === 0) return true;
                const low = (t.brand + ' ' + t.taste).toLowerCase();
                return words.some(w => low.includes(w));
            });

            const tobaccoChips = filteredTobacco.length > 0
                ? filteredTobacco.map(t => {
                    const label = t.brand + ' — ' + t.taste;
                    const isPicked = selectedTastes.includes(label);
                    return (
                        '<button type="button" class="qr-taste-chip" data-val="' + escHtml(label) + '" ' +
                            'style="text-align:left;padding:9px 12px;border-radius:12px;font-size:13px;width:100%;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;' +
                            (isPicked ? 'background:rgba(245,158,11,0.2);color:#F59E0B;border:1px solid #F59E0B;font-weight:700;' : 'background:#0B0F19;color:#e2e8f0;border:1px solid #1e293b;') + '">' +
                            '<span>' + escHtml(label) + '</span>' +
                            '<span>' + (isPicked ? '✓' : '+') + '</span>' +
                        '</button>'
                    );
                }).join('')
                : '<div style="font-size:13px;color:#94a3b8;padding:10px 0;">По этому фильтру вкусов сейчас нет на складе.</div>';

            const recipesHtml = recipes.length > 0
                ? '<section class="card">' +
                      '<h3>🔥 Топ-миксы заведения</h3>' +
                      recipes.map((r, idx) => {
                          const title = (r.mix || []).map(m => m.brand + ' ' + m.taste + ' (' + m.percent + '%)').join(' + ');
                          return (
                              '<div style="padding:10px 0;border-bottom:1px solid #1e293b;">' +
                                  '<div style="font-size:13px;color:#f8fafc;font-weight:600;margin-bottom:4px;">★ ' + escHtml(r.rating) + ' • ' + escHtml(title) + '</div>' +
                                  (r.note ? '<div style="font-size:11px;color:#94a3b8;margin-bottom:6px;">' + escHtml(r.note) + '</div>' : '') +
                                  '<button type="button" class="qr-pick-recipe" data-idx="' + idx + '" style="background:#1e293b;color:#38bdf8;border:1px solid #334155;padding:6px 12px;font-size:12px;border-radius:8px;">Выбрать этот микс</button>' +
                              '</div>'
                          );
                      }).join('') +
                  '</section>'
                : '';

            bodyEl.innerHTML =
                recipesHtml +
                '<section class="card">' +
                    '<h3>🍂 Собрать из наличия на складе</h3>' +
                    '<div style="display:flex;gap:6px;overflow-x:auto;padding-bottom:8px;margin-bottom:8px;">' + filterBtns + '</div>' +
                    '<div style="max-height:240px;overflow-y:auto;">' + tobaccoChips + '</div>' +
                '</section>' +

                '<section class="card" style="border-color:rgba(245,158,11,0.45);">' +
                    '<h3>Ваш заказ (' + escHtml(tableName) + ')</h3>' +
                    '<div style="font-size:13px;color:#F59E0B;margin-bottom:8px;min-height:20px;">' +
                        (selectedTastes.length > 0 ? escHtml(selectedTastes.join(' + ')) : 'Выберите до 3 вкусов выше или готовый микс') +
                    '</div>' +
                    '<input type="text" id="qr-comment" placeholder="Пожелания (покрепче, полегче, без холодка...)" class="mb-3">' +
                    '<button type="button" id="qr-send-order" class="w-full" style="background:#F59E0B;color:#0B0F19;font-weight:800;padding:12px;">🚀 Отправить заказ мастеру</button>' +
                '</section>';

            bodyEl.querySelectorAll('.qr-flt-btn').forEach(btn => {
                btn.addEventListener('click', () => { activeFilter = btn.dataset.f; renderOrder(); });
            });

            bodyEl.querySelectorAll('.qr-taste-chip').forEach(btn => {
                btn.addEventListener('click', () => {
                    const val = btn.dataset.val;
                    if (selectedTastes.includes(val)) {
                        selectedTastes = selectedTastes.filter(x => x !== val);
                    } else if (selectedTastes.length < 3) {
                        selectedTastes.push(val);
                    } else if (window.UI) {
                        window.UI.toast('Можно выбрать максимум 3 вкуса', true);
                    }
                    renderOrder();
                });
            });

            bodyEl.querySelectorAll('.qr-pick-recipe').forEach(btn => {
                btn.addEventListener('click', () => {
                    const r = recipes[parseInt(btn.dataset.idx, 10)];
                    if (!r) return;
                    const title = (r.mix || []).map(m => m.brand + ' ' + m.taste + ' (' + m.percent + '%)').join(' + ');
                    selectedTastes = ['[Топ-микс] ' + title];
                    renderOrder();
                    if (window.UI) window.UI.toast('Микс добавлен в заказ!');
                });
            });

            document.getElementById('qr-send-order').addEventListener('click', async () => {
                if (selectedTastes.length === 0) {
                    if (window.UI) window.UI.toast('Выберите хотя бы один вкус!', true);
                    return;
                }
                const comment = document.getElementById('qr-comment').value.trim();
                const btn = document.getElementById('qr-send-order');
                btn.disabled = true;
                try {
                    await window.CloudAPI.sendGuestOrder(venueId, tableName, selectedTastes.join(' + '), comment, 5);
                    selectedTastes = [];
                    if (window.UI) window.UI.toast('✅ Заказ отправлен! Кальянщик уже готовит.');
                    renderOrder();
                } catch (e) {
                    if (window.UI) window.UI.toast(e.message, true);
                } finally {
                    btn.disabled = false;
                }
            });
        }

        function renderReview() {
            let rating = 5;
            bodyEl.innerHTML =
                '<section class="card">' +
                    '<h3>⭐ Оцените кальян и сервис</h3>' +
                    '<div class="flex gap-2 mb-3" id="qr-stars">' +
                        [1, 2, 3, 4, 5].map(n =>
                            '<button type="button" class="qr-star flex-1" data-r="' + n + '" style="padding:10px;border-radius:12px;font-size:16px;font-weight:800;background:#F59E0B;color:#0B0F19;">' + n + ' ★</button>'
                        ).join('') +
                    '</div>' +
                    '<textarea id="qr-rev-text" rows="3" placeholder="Напишите пару слов о забивке или работе мастера..." class="mb-3"></textarea>' +
                    '<button type="button" id="qr-send-rev" class="w-full" style="background:#10b981;color:#0B0F19;font-weight:800;padding:12px;">Отправить отзыв</button>' +
                '</section>';

            bodyEl.querySelectorAll('.qr-star').forEach(btn => {
                btn.addEventListener('click', () => {
                    rating = parseInt(btn.dataset.r, 10);
                    bodyEl.querySelectorAll('.qr-star').forEach(b => {
                        const active = parseInt(b.dataset.r, 10) <= rating;
                        b.style.background = active ? '#F59E0B' : '#1e293b';
                        b.style.color = active ? '#0B0F19' : '#94a3b8';
                    });
                });
            });

            document.getElementById('qr-send-rev').addEventListener('click', async () => {
                const text = document.getElementById('qr-rev-text').value.trim();
                try {
                    await window.CloudAPI.sendGuestOrder(venueId, tableName, '⭐ ОТЗЫВ ГОСТЯ (' + rating + '/5)', text, rating);
                    if (window.UI) window.UI.toast('🙏 Спасибо за ваш отзыв!');
                    document.getElementById('qr-rev-text').value = '';
                } catch (e) {
                    if (window.UI) window.UI.toast(e.message, true);
                }
            });
        }

        content.querySelectorAll('.qr-tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                content.querySelectorAll('.qr-tab-btn').forEach(b => {
                    b.style.background = '#1e293b';
                    b.style.color = '#cbd5e1';
                    b.style.border = '1px solid #334155';
                });
                btn.style.background = '#F59E0B';
                btn.style.color = '#0B0F19';
                btn.style.border = 'none';

                if (btn.dataset.mode === 'order') renderOrder();
                if (btn.dataset.mode === 'review') renderReview();
            });
        });

        renderOrder();
    }
};
