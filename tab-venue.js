window.renderVenueTab = function (container) {
    let timerInterval = null;

    container.innerHTML =
        '<div class="flex items-center justify-between mb-3">' +
            '<h2 style="margin:0;font-size:20px;font-weight:700;">🏢 Заведение</h2>' +
            '<span id="venue-active-master-badge" style="font-size:11px;color:#F59E0B;background:#1e293b;padding:4px 10px;border-radius:999px;font-weight:700;"></span>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:14px;">' +
            '<button type="button" class="venue-sub-btn" data-sub="tables" style="padding:9px 4px;border-radius:12px;font-size:13px;font-weight:700;background:#F59E0B;color:#0B0F19;">🪑 Столы</button>' +
            '<button type="button" class="venue-sub-btn" data-sub="masters" style="padding:9px 4px;border-radius:12px;font-size:13px;font-weight:700;background:#1e293b;color:#cbd5e1;border:1px solid #334155;">👨‍🍳 Мастера</button>' +
            '<button type="button" class="venue-sub-btn" data-sub="report" style="padding:9px 4px;border-radius:12px;font-size:13px;font-weight:700;background:#1e293b;color:#cbd5e1;border:1px solid #334155;">📊 Отчёт</button>' +
        '</div>' +
        '<div id="venue-sub-content"></div>';

    const subContainer = document.getElementById('venue-sub-content');
    const masterBadge = document.getElementById('venue-active-master-badge');

    function updateBadge() {
        masterBadge.textContent = 'Смена: ' + window.VenueAPI.getActiveMaster();
    }

    function clearTimer() {
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
        }
    }

    function renderTables() {
        clearTimer();
        subContainer.innerHTML =
            '<section class="card">' +
                '<h3>+ Добавить стол в зал</h3>' +
                '<div class="flex gap-2">' +
                    '<input type="text" id="v-new-table-name" placeholder="Название (напр. Стол 4 или VIP-2)" class="flex-1">' +
                    '<button type="button" id="v-create-table-btn" style="background:#F59E0B;color:#0B0F19;font-weight:800;padding:9px 14px;border-radius:12px;">Добавить</button>' +
                '</div>' +
            '</section>' +
            '<div id="v-tables-list"></div>';

        const listEl = document.getElementById('v-tables-list');

        document.getElementById('v-create-table-btn').addEventListener('click', () => {
            const name = document.getElementById('v-new-table-name').value.trim();
            if (!name) return;
            const d = window.VenueAPI.load();
            d.tables.push({ id: 't_' + Date.now(), name, status: 'free', guests: 0, hookahs: 0, mix: '', master: '', coalResetAt: 0 });
            window.VenueAPI.save(d);
            if (window.UI) window.UI.toast('🪑 Добавлен: ' + name);
            renderTables();
        });

        function paintTables() {
            const db = window.VenueAPI.load();
            if (db.tables.length === 0) {
                listEl.innerHTML = '<div class="card" style="text-align:center;color:#94a3b8;padding:20px;">Добавьте столы заведения выше.</div>';
                return;
            }
            const now = Date.now();
            listEl.innerHTML = db.tables.map(t => {
                const isBusy = t.status === 'busy';
                let timerHtml = '<span style="font-size:11px;color:#10b981;background:rgba(16,185,129,0.15);padding:3px 8px;border-radius:8px;font-weight:700;">● Свободен</span>';
                if (isBusy && t.coalResetAt) {
                    const leftMin = 20 - Math.floor((now - t.coalResetAt) / 60000);
                    timerHtml = leftMin <= 0
                        ? '<span style="background:#dc2626;color:#fff;font-size:11px;font-weight:700;padding:3px 8px;border-radius:8px;">🔥 Сменить угли!</span>'
                        : '<span style="background:#1e293b;color:#38bdf8;font-size:11px;font-weight:700;padding:3px 8px;border-radius:8px;">⏳ Угли: ' + leftMin + ' мин</span>';
                }

                const busyBody = isBusy
                    ? '<div style="background:#0B0F19;border:1px solid #1e293b;border-radius:12px;padding:10px;margin:8px 0;">' +
                          '<div class="flex items-center justify-between" style="font-size:13px;color:#e2e8f0;margin-bottom:6px;">' +
                              '<span>👥 Гостей: <strong>' + (t.guests || 2) + '</strong></span>' +
                              '<span>💨 Кальянов: <strong>' + (t.hookahs || 1) + '</strong></span>' +
                          '</div>' +
                          '<div style="font-size:12px;color:#94a3b8;">Микс: <span style="color:#f8fafc;">' + (t.mix || 'Стандарт') + '</span> • Мастер: <strong>' + (t.master || '-') + '</strong></div>' +
                      '</div>' +
                      '<div class="flex gap-2">' +
                          '<button type="button" class="t-plus-hookah" data-id="' + t.id + '" style="background:#1e293b;color:#F59E0B;border:1px solid #334155;padding:7px 10px;font-size:12px;border-radius:10px;">+1 кальян</button>' +
                          '<button type="button" class="t-reset-coal flex-1" data-id="' + t.id + '" style="background:#1e293b;color:#38bdf8;border:1px solid #334155;padding:7px;font-size:12px;border-radius:10px;">🔥 Угли</button>' +
                          '<button type="button" class="t-free-btn flex-1" data-id="' + t.id + '" style="background:#065f46;color:#ecfdf5;padding:7px;font-size:12px;font-weight:700;border-radius:10px;">✅ Закрыть</button>' +
                      '</div>'
                    : '<button type="button" class="t-occupy-btn w-full" data-id="' + t.id + '" style="margin-top:8px;background:#1e293b;color:#F59E0B;border:1px solid rgba(245,158,11,0.35);padding:8px;font-size:13px;">▶ Посадить гостей</button>';

                return (
                    '<article class="card" style="' + (isBusy ? 'border-color:rgba(245,158,11,0.45);' : '') + '">' +
                        '<div class="flex items-center justify-between">' +
                            '<div class="flex items-center gap-2"><strong style="font-size:16px;color:#ffffff;">' + t.name + '</strong>' + timerHtml + '</div>' +
                            '<div class="flex items-center gap-1">' +
                                '<button type="button" class="t-edit-btn" data-id="' + t.id + '" style="background:#1e293b;color:#94a3b8;padding:4px 8px;font-size:12px;border-radius:8px;">✎</button>' +
                                '<button type="button" class="t-del-btn" data-id="' + t.id + '" style="background:rgba(127,29,29,0.35);color:#fca5a5;padding:4px 8px;font-size:12px;border-radius:8px;">✕</button>' +
                            '</div>' +
                        '</div>' + busyBody +
                    '</article>'
                );
            }).join('');

            listEl.querySelectorAll('.t-occupy-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const g = prompt('Сколько гостей за столом?', '2');
                    if (g === null) return;
                    const m = prompt('Какой микс заказали?', 'Ягодный микс') || 'Микс от мастера';
                    window.VenueAPI.occupyTable(btn.dataset.id, g, m);
                    paintTables();
                });
            });

            listEl.querySelectorAll('.t-plus-hookah').forEach(btn => {
                btn.addEventListener('click', () => {
                    const d = window.VenueAPI.load();
                    const tbl = d.tables.find(x => x.id === btn.dataset.id);
                    if (tbl) { tbl.hookahs = (tbl.hookahs || 1) + 1; tbl.coalResetAt = Date.now(); window.VenueAPI.save(d); paintTables(); }
                });
            });

            listEl.querySelectorAll('.t-reset-coal').forEach(btn => {
                btn.addEventListener('click', () => {
                    const countStr = prompt('Сколько кубиков угля докинули на стол?', '2');
                    if (countStr === null) return;
                    const res = window.VenueAPI.refillTableCoals(btn.dataset.id, countStr);
                    if (window.UI) window.UI.toast('🔥 Списано ' + res.count + ' угл. (+' + res.extraCost + ' ₽ к себест.)');
                    paintTables();
                });
            });

            listEl.querySelectorAll('.t-free-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const rev = window.VenueAPI.closeTable(btn.dataset.id);
                    if (window.UI) window.UI.toast('✅ Стол закрыт: +' + rev + ' ₽');
                    paintTables();
                });
            });

            listEl.querySelectorAll('.t-edit-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const d = window.VenueAPI.load();
                    const tbl = d.tables.find(x => x.id === btn.dataset.id);
                    const next = tbl ? prompt('Новое название стола:', tbl.name) : null;
                    if (next && next.trim()) { tbl.name = next.trim(); window.VenueAPI.save(d); paintTables(); }
                });
            });

            listEl.querySelectorAll('.t-del-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const d = window.VenueAPI.load();
                    d.tables = d.tables.filter(x => x.id !== btn.dataset.id);
                    window.VenueAPI.save(d);
                    paintTables();
                });
            });
        }

        paintTables();
        timerInterval = setInterval(paintTables, 30000);
    }
    function renderMasters() {
        clearTimer();
        const db = window.VenueAPI.load();

        const rows = db.masters.map(m => {
            const todayCount = db.closedOrders.filter(o => o.master === m.name && (Date.now() - o.closedAt) < 86400000)
                .reduce((acc, o) => acc + (o.hookahs || 1), 0)
                + db.tables.filter(t => t.status === 'busy' && t.master === m.name)
                .reduce((acc, t) => acc + (t.hookahs || 1), 0);

            return (
                '<div class="flex items-center justify-between" style="padding:10px 0;border-bottom:1px solid #1e293b;">' +
                    '<div style="min-width:0;padding-right:8px;">' +
                        '<div style="font-size:15px;font-weight:700;color:' + (m.active ? '#F59E0B' : '#f8fafc') + ';">' +
                            m.name + (m.active ? ' ★' : '') +
                        '</div>' +
                        '<div style="font-size:12px;color:#94a3b8;">' + (m.note || 'Кальянщик') + ' • Забито: <strong style="color:#e2e8f0;">' + todayCount + '</strong></div>' +
                    '</div>' +
                    '<div class="flex items-center gap-1 shrink-0">' +
                        (!m.active ? '<button type="button" class="m-active-btn" data-id="' + m.id + '" style="background:#1e293b;color:#F59E0B;border:1px solid rgba(245,158,11,0.35);padding:5px 8px;font-size:11px;border-radius:8px;">На смену</button>' : '') +
                        '<button type="button" class="m-edit-btn" data-id="' + m.id + '" style="background:#1e293b;color:#94a3b8;padding:5px 8px;font-size:12px;border-radius:8px;">✎</button>' +
                        (db.masters.length > 1 ? '<button type="button" class="m-del-btn" data-id="' + m.id + '" style="background:rgba(127,29,29,0.35);color:#fca5a5;padding:5px 8px;font-size:12px;border-radius:8px;">✕</button>' : '') +
                    '</div>' +
                '</div>'
            );
        }).join('');

        subContainer.innerHTML =
            '<section class="card">' +
                '<h3>+ Добавить кальянщика</h3>' +
                '<input type="text" id="v-new-master-name" placeholder="Имя мастера (напр. Артём)" class="mb-2">' +
                '<div class="flex gap-2">' +
                    '<input type="text" id="v-new-master-note" placeholder="Специализация / ставка (необязательно)" class="flex-1">' +
                    '<button type="button" id="v-add-master-btn" style="background:#F59E0B;color:#0B0F19;font-weight:800;padding:9px 14px;border-radius:12px;">Добавить</button>' +
                '</div>' +
            '</section>' +
            '<section class="card">' +
                '<h3>Команда заведения</h3>' +
                rows +
            '</section>';

        document.getElementById('v-add-master-btn').addEventListener('click', () => {
            const name = document.getElementById('v-new-master-name').value.trim();
            const note = document.getElementById('v-new-master-note').value.trim();
            if (!name) return;
            const d = window.VenueAPI.load();
            d.masters.forEach(x => { x.active = false; });
            d.masters.push({ id: 'm_' + Date.now(), name, note: note || 'Мастер', active: true });
            window.VenueAPI.save(d);
            updateBadge();
            if (window.UI) window.UI.toast('👨‍🍳 ' + name + ' добавлен и поставлен на смену');
            renderMasters();
        });

        subContainer.querySelectorAll('.m-active-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const d = window.VenueAPI.load();
                d.masters.forEach(x => { x.active = (x.id === btn.dataset.id); });
                window.VenueAPI.save(d);
                updateBadge();
                if (window.UI) window.UI.toast('Смена передана: ' + window.VenueAPI.getActiveMaster());
                renderMasters();
            });
        });

        subContainer.querySelectorAll('.m-edit-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const d = window.VenueAPI.load();
                const m = d.masters.find(x => x.id === btn.dataset.id);
                if (!m) return;
                const nextName = prompt('Имя мастера:', m.name);
                if (nextName === null) return;
                const nextNote = prompt('Характеристика / ставка:', m.note || '');
                if (nextName.trim()) m.name = nextName.trim();
                if (nextNote !== null) m.note = nextNote.trim();
                window.VenueAPI.save(d);
                updateBadge();
                renderMasters();
            });
        });

        subContainer.querySelectorAll('.m-del-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const d = window.VenueAPI.load();
                d.masters = d.masters.filter(x => x.id !== btn.dataset.id);
                if (!d.masters.some(x => x.active) && d.masters[0]) d.masters[0].active = true;
                window.VenueAPI.save(d);
                updateBadge();
                renderMasters();
            });
        });
    }

    function renderReport() {
        clearTimer();
        const db = window.VenueAPI.load();
        let rev = 0, cost = 0, bowls = 0, totalGrams = 0, totalCoals = 0;
        const byMaster = {};

        db.closedOrders.forEach(o => {
            const oRev = Number(o.price) || 0;
            const oCost = Number(o.cost) || 0;
            const oBowls = Number(o.hookahs) || 1;
            rev += oRev;
            cost += oCost;
            bowls += oBowls;
            totalGrams += Number(o.grams) || 0;
            totalCoals += Number(o.coals) || 0;

            const mName = o.master || 'Мастер';
            if (!byMaster[mName]) byMaster[mName] = { bowls: 0, rev: 0 };
            byMaster[mName].bowls += oBowls;
            byMaster[mName].rev += oRev;
        });

        const masterStatsHtml = Object.keys(byMaster).length > 0
            ? Object.keys(byMaster).map(m =>
                '<div class="flex items-center justify-between" style="padding:7px 0;border-bottom:1px dashed #1e293b;font-size:13px;">' +
                    '<span style="color:#f8fafc;">👨‍🍳 ' + m + ' — <strong>' + byMaster[m].bowls + ' кальянов</strong></span>' +
                    '<strong style="color:#10b981;">' + byMaster[m].rev + ' ₽</strong>' +
                '</div>'
            ).join('')
            : '<div style="font-size:13px;color:#94a3b8;">Закрытых счетов за смену пока нет.</div>';

        const box = 'background:#0B0F19;border:1px solid #1e293b;border-radius:12px;padding:10px;';
        subContainer.innerHTML =
            '<section class="card" style="border-color:rgba(245,158,11,0.35);">' +
                '<h3>📊 Отчёт смены (закрытые столы)</h3>' +
                '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">' +
                    '<div style="' + box + '"><div style="font-size:11px;color:#94a3b8;">Выручка</div><div style="font-size:16px;font-weight:800;color:#10b981;">' + rev + ' ₽</div></div>' +
                    '<div style="' + box + '"><div style="font-size:11px;color:#94a3b8;">Себестоимость</div><div style="font-size:16px;font-weight:800;color:#f43f5e;">−' + cost + ' ₽</div></div>' +
                    '<div style="' + box + '"><div style="font-size:11px;color:#94a3b8;">Расход табака</div><div style="font-size:15px;font-weight:700;color:#e2e8f0;">' + Math.round(totalGrams) + ' г</div></div>' +
                    '<div style="' + box + '"><div style="font-size:11px;color:#94a3b8;">Расход угля</div><div style="font-size:15px;font-weight:700;color:#38bdf8;">' + totalCoals + ' шт.</div></div>' +
                '</div>' +
                '<div style="' + box + ';margin-bottom:10px;">' +
                    '<div style="font-size:11px;color:#94a3b8;">Чистая прибыль (' + bowls + ' кальянов)</div>' +
                    '<div style="font-size:18px;font-weight:800;color:#F59E0B;">' + (rev - cost) + ' ₽</div>' +
                '</div>' +
                '<button type="button" id="v-clear-shift" class="w-full" style="background:rgba(127,29,29,0.35);color:#fca5a5;border:1px solid rgba(239,68,68,0.35);padding:8px;font-size:12px;">🗑 Закрыть смену (обнулить отчёт)</button>' +
            '</section>' +

            '<section class="card">' +
                '<h3>Выработка по мастерам</h3>' +
                masterStatsHtml +
            '</section>' +

            '<section class="card">' +
                '<h3>⚙️ Тарифы и стандарты заведения</h3>' +
                '<div class="flex gap-2 mb-2">' +
                    '<div class="flex-1"><div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">Цена (₽)</div><input type="number" id="v-def-price" value="' + db.defaultPrice + '"></div>' +
                    '<div class="flex-1"><div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">Себест. (₽)</div><input type="number" id="v-def-cost" value="' + db.defaultCost + '"></div>' +
                    '<div class="flex-1"><div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">Чаша (г)</div><input type="number" id="v-def-weight" value="' + (db.defaultBowlWeight || 18) + '" min="8" max="40"></div>' +
                '</div>' +
                '<button type="button" id="v-save-tariffs" class="w-full" style="background:#1e293b;color:#F59E0B;border:1px solid rgba(245,158,11,0.35);padding:9px;font-size:13px;">Сохранить стандарты</button>' +
            '</section>';

        document.getElementById('v-clear-shift').addEventListener('click', () => {
            if (!confirm('Обнулить историю закрытых столов за текущую смену?')) return;
            const d = window.VenueAPI.load();
            d.closedOrders = [];
            window.VenueAPI.save(d);
            if (window.UI) window.UI.toast('✅ Отчёт смены очищен');
            renderReport();
        });

        document.getElementById('v-save-tariffs').addEventListener('click', () => {
            const d = window.VenueAPI.load();
            d.defaultPrice = parseInt(document.getElementById('v-def-price').value, 10) || 1500;
            d.defaultCost = parseInt(document.getElementById('v-def-cost').value, 10) || 260;
            d.defaultBowlWeight = Math.max(8, Math.min(40, parseInt(document.getElementById('v-def-weight').value, 10) || 18));
            window.VenueAPI.save(d);
            if (window.UI) window.UI.toast('✅ Стандарты заведения сохранены');
            renderReport();
        });
    }

    document.querySelectorAll('.venue-sub-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.venue-sub-btn').forEach(b => {
                b.style.background = '#1e293b';
                b.style.color = '#cbd5e1';
                b.style.border = '1px solid #334155';
            });
            btn.style.background = '#F59E0B';
            btn.style.color = '#0B0F19';
            btn.style.border = 'none';

            if (btn.dataset.sub === 'tables') renderTables();
            if (btn.dataset.sub === 'masters') renderMasters();
            if (btn.dataset.sub === 'report') renderReport();
        });
    });

    updateBadge();
    renderTables();
};
