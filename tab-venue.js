window.renderVenueTab = function (container) {
	const esc = window.UI ? window.UI.esc : (s => String(s || ''));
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
            '<div id="v-qr-inbox"></div>' +
            '<section class="card">' +
                '<h3>+ Добавить стол в зал</h3>' +
                '<div class="flex gap-2">' +
                    '<input type="text" id="v-new-table-name" placeholder="Название (напр. Стол 4 или VIP-2)" class="flex-1">' +
                    '<button type="button" id="v-create-table-btn" style="background:#F59E0B;color:#0B0F19;font-weight:800;padding:9px 14px;border-radius:12px;">Добавить</button>' +
                '</div>' +
            '</section>' +
            '<div id="v-tables-list"></div>';

        const listEl = document.getElementById('v-tables-list');
        const inboxEl = document.getElementById('v-qr-inbox');
        let knownOrderIds = null;

        function playQrBell() {
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return;
                const ctx = new AudioCtx();
                const now = ctx.currentTime;
                [784, 1046.5].forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(freq, now + idx * 0.18);
                    gain.gain.setValueAtTime(0.001, now + idx * 0.18);
                    gain.gain.exponentialRampToValueAtTime(0.24, now + idx * 0.18 + 0.03);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.18 + 0.45);
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(now + idx * 0.18);
                    osc.stop(now + idx * 0.18 + 0.5);
                });
            } catch (e) {}
        }

        async function loadQrInbox() {
            if (!window.CloudAPI || !window.CloudAPI.getSession()) return;
            const orders = await window.CloudAPI.fetchQrOrders().catch(() => []);
            if (!orders || orders.length === 0) {
                knownOrderIds = new Set();
                inboxEl.innerHTML = '';
                return;
            }

            const currentIds = new Set(orders.map(o => String(o.id)));
            if (knownOrderIds !== null) {
                const hasNew = orders.some(o => !knownOrderIds.has(String(o.id)));
                if (hasNew) {
                    playQrBell();
                    if (window.UI && window.UI.vibrate) window.UI.vibrate([100, 60, 120]);
                    if (window.UI && window.UI.toast) window.UI.toast('📲 Новый заказ с QR-меню!');
                }
            }
            knownOrderIds = currentIds;
            inboxEl.innerHTML =
                '<section class="card" style="border-color:#38bdf8;background:rgba(14,116,144,0.18);">' +
                    '<h3 style="color:#38bdf8;">📲 Заказы и отзывы с QR-меню (' + orders.length + ')</h3>' +
                    orders.map(o =>
                        '<div style="background:#0B0F19;border:1px solid #1e293b;border-radius:12px;padding:10px;margin-bottom:8px;">' +
                            '<div class="flex items-center justify-between mb-1">' +
                                '<strong style="color:#F59E0B;font-size:14px;">🪑 ' + esc(o.table_name) + '</strong>' +
                                '<button type="button" class="qr-done-btn" data-oid="' + esc(o.id) + '" style="background:#065f46;color:#ecfdf5;padding:4px 10px;font-size:11px;border-radius:8px;font-weight:700;">✓ Принято</button>' +
                            '</div>' +
                            '<div style="font-size:13px;color:#f8fafc;">' + esc(o.guest_mix) + '</div>' +
                            (o.comment ? '<div style="font-size:12px;color:#94a3b8;margin-top:4px;">💬 ' + esc(o.comment) + '</div>' : '') +
                        '</div>'
                    ).join('') +
                '</section>';

            inboxEl.querySelectorAll('.qr-done-btn').forEach(btn => {
                btn.addEventListener('click', async () => {
                    await window.CloudAPI.completeQrOrder(btn.dataset.oid);
                    if (window.UI) window.UI.toast('✅ Отмечено как выполненное');
                    loadQrInbox();
                });
            });
        }

        function buildQrDataUrl(text) {
            if (typeof QRCode === 'function') {
                const svgStr = new QRCode({
                    content: text,
                    width: 260,
                    height: 260,
                    padding: 1,
                    color: '#000000',
                    background: '#ffffff',
                    ecl: 'M'
                }).svg();
                return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
            }
            return '';
        }

        function downloadTableFlyer(tableName, qrDataUrl) {
            const w = 800;
            const h = 1100;
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');

            // Тёмный премиальный фон флаера
            const bg = ctx.createLinearGradient(0, 0, w, h);
            bg.addColorStop(0, '#0B0F19');
            bg.addColorStop(1, '#111827');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, w, h);

            // Золотая рамка
            ctx.strokeStyle = '#F59E0B';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.roundRect(36, 36, w - 72, h - 72, 36);
            ctx.stroke();

            // Заголовок
            ctx.fillStyle = '#F59E0B';
            ctx.font = 'bold 42px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('КАЛЬЯННОЕ МЕНЮ', w / 2, 130);

            // Номер стола
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 54px sans-serif';
            ctx.fillText(tableName.toUpperCase(), w / 2, 205);

            // Подложка под QR
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.roundRect(175, 260, 450, 450, 28);
            ctx.fill();

            const img = new Image();
            img.onload = () => {
                ctx.drawImage(img, 200, 285, 400, 400);

                // Инструкция для гостя внизу
                ctx.fillStyle = '#f8fafc';
                ctx.font = 'bold 30px sans-serif';
                ctx.fillText('Отсканируйте камерой телефона', w / 2, 790);

                ctx.fillStyle = '#94a3b8';
                ctx.font = '25px sans-serif';
                ctx.fillText('• Выберите вкусы из наличия на складе', w / 2, 850);
                ctx.fillText('• Закажите топ-микс от наших мастеров', w / 2, 895);
                ctx.fillText('• Оставьте отзыв о кальяне', w / 2, 940);

                ctx.fillStyle = '#64748b';
                ctx.font = '22px sans-serif';
                ctx.fillText('Кальянщик • Интерактивное меню', w / 2, 1020);

                canvas.toBlob((blob) => {
                    if (!blob) return;
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'flyer-' + tableName.replace(/\s+/g, '-') + '.png';
                    a.click();
                    URL.revokeObjectURL(url);
                    if (window.UI) window.UI.toast('🖨 Флаер для ' + tableName + ' сохранён!');
                }, 'image/png');
            };
            img.src = qrDataUrl;
        }

        function showTableQrModal(tableName) {
            const sess = window.CloudAPI ? window.CloudAPI.getSession() : null;
            if (!sess || !sess.user) {
                if (window.UI) window.UI.toast('⚠️ Сначала войдите в Облачный аккаунт в Настройках!', true);
                return;
            }
            const baseUrl = window.location.origin + window.location.pathname;
            const qrLink = baseUrl + '#qr=' + sess.user.id + '&table=' + encodeURIComponent(tableName);
            const qrDataUrl = buildQrDataUrl(qrLink);

            const modal = document.createElement('div');
            modal.style.cssText = 'position:fixed;inset:0;z-index:96;background:rgba(2,6,23,0.86);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;';
            modal.innerHTML =
                '<div style="width:100%;max-width:360px;background:#0f172a;border:1px solid #334155;border-radius:22px;padding:20px;text-align:center;">' +
                    '<h3 style="margin:0 0 6px 0;color:#F59E0B;">QR-меню: ' + esc(tableName) + '</h3>' +
                    '<p style="font-size:12px;color:#94a3b8;margin:0 0 14px 0;">Скачайте готовый флаер для печати или отправьте ссылку</p>' +
                    '<div style="background:#ffffff;padding:12px;border-radius:16px;display:inline-block;margin-bottom:14px;">' +
                        (qrDataUrl
                            ? '<img src="' + qrDataUrl + '" alt="QR" style="width:200px;height:200px;display:block;">'
                            : '<div style="width:200px;height:200px;display:flex;align-items:center;justify-content:center;color:#0f172a;font-size:12px;">Подключите qrcode.min.js</div>') +
                    '</div>' +
                    '<button type="button" id="qr-dl-flyer" class="w-full mb-2" style="background:#F59E0B;color:#0B0F19;font-weight:800;padding:11px;border-radius:12px;font-size:13px;">🖨 Скачать флаер для печати (PNG)</button>' +
                    '<div class="flex gap-2">' +
                        '<button type="button" id="qr-copy-link" class="flex-1" style="background:#1e293b;color:#38bdf8;border:1px solid #334155;font-weight:700;padding:9px;border-radius:12px;font-size:12px;">🔗 Ссылка</button>' +
                        '<button type="button" id="qr-modal-close" style="background:#1e293b;color:#cbd5e1;padding:9px 14px;border-radius:12px;font-size:12px;">Закрыть</button>' +
                    '</div>' +
                '</div>';
            document.body.appendChild(modal);

            modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
            modal.querySelector('#qr-modal-close').addEventListener('click', () => modal.remove());
            modal.querySelector('#qr-dl-flyer').addEventListener('click', () => {
                if (qrDataUrl) downloadTableFlyer(tableName, qrDataUrl);
            });
            modal.querySelector('#qr-copy-link').addEventListener('click', async () => {
                await navigator.clipboard.writeText(qrLink).catch(() => {});
                if (window.UI) window.UI.toast('🔗 Ссылка для ' + tableName + ' скопирована!');
            });
        }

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
                let liveHookahIcon = '';

                if (isBusy) {
                    const leftMin = t.coalResetAt ? (20 - Math.floor((now - t.coalResetAt) / 60000)) : 20;
                    const stateColor = leftMin <= 0 ? '#ef4444' : (leftMin <= 6 ? '#f59e0b' : '#10b981');
                    const animClass = leftMin <= 0 ? 'ach-anim-pulse' : 'ach-anim-smoke';

                    liveHookahIcon =
                        '<svg viewBox="0 0 32 32" width="24" height="24" fill="none" style="color:' + stateColor + ';flex-shrink:0;">' +
                            '<path class="' + animClass + '" d="M13 6c0-2.5 3-2.5 3-5M19 7c0-2.5 3-2.5 3-5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
                            '<path d="M12 9h8l-1.5 4h-5L12 9zM15 13h2v6h-2v-6zM11 19h10l2 9H9l2-9z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' +
                        '</svg>';

                    timerHtml = leftMin <= 0
                        ? '<span class="ach-anim-pulse" style="background:#dc2626;color:#fff;font-size:11px;font-weight:700;padding:3px 8px;border-radius:8px;">🔥 Сменить угли!</span>'
                        : '<span style="background:#1e293b;color:' + stateColor + ';border:1px solid ' + stateColor + ';font-size:11px;font-weight:700;padding:2px 8px;border-radius:8px;">⏳ ' + leftMin + ' мин</span>';
                }

                const busyBody = isBusy
                    ? '<div style="background:#0B0F19;border:1px solid #1e293b;border-radius:12px;padding:10px;margin:8px 0;">' +
                          '<div class="flex items-center justify-between" style="font-size:13px;color:#e2e8f0;margin-bottom:6px;">' +
                              '<span>👥 Гостей: <strong>' + (t.guests || 2) + '</strong></span>' +
                              '<span>💨 Кальянов: <strong>' + (t.hookahs || 1) + '</strong></span>' +
                          '</div>' +
                          '<div style="font-size:12px;color:#94a3b8;">Микс: <span style="color:#f8fafc;">' + esc(t.mix || 'Стандарт') + '</span> • Мастер: <strong>' + esc(t.master || '-') + '</strong></div>' +
                      '</div>' +
                      '<div class="flex gap-2">' +
                          '<button type="button" class="t-plus-hookah" data-id="' + t.id + '" style="background:#1e293b;color:#F59E0B;border:1px solid #334155;padding:7px 10px;font-size:12px;border-radius:10px;">+1 кальян</button>' +
                          '<button type="button" class="t-reset-coal flex-1" data-id="' + t.id + '" style="background:#1e293b;color:#38bdf8;border:1px solid #334155;padding:7px;font-size:12px;border-radius:10px;">🔥 Угли</button>' +
                          '<button type="button" class="t-free-btn flex-1" data-id="' + t.id + '" style="background:#065f46;color:#ecfdf5;padding:7px;font-size:12px;font-weight:700;border-radius:10px;">✅ Закрыть</button>' +
                      '</div>'
                    : '<button type="button" class="t-occupy-btn w-full" data-id="' + t.id + '" style="margin-top:8px;background:#1e293b;color:#F59E0B;border:1px solid rgba(245,158,11,0.35);padding:8px;font-size:13px;">▶ Посадить гостей</button>';

                return (
                    '<article class="card" style="' + (isBusy ? 'border-color:var(--accent, #F59E0B);' : '') + '">' +
                        '<div class="flex items-center justify-between">' +
                            '<div class="flex items-center gap-2">' + liveHookahIcon + '<strong style="font-size:16px;color:#ffffff;">' + esc(t.name) + '</strong>' + timerHtml + '</div>' +
                            '<div class="flex items-center gap-1">' +
                                '<button type="button" class="t-qr-btn" data-name="' + esc(t.name) + '" style="background:#1e293b;color:#38bdf8;border:1px solid #334155;padding:4px 8px;font-size:11px;font-weight:700;border-radius:8px;">QR</button>' +
                                '<button type="button" class="t-edit-btn" data-id="' + t.id + '" style="background:#1e293b;color:#94a3b8;padding:4px 8px;font-size:12px;border-radius:8px;">✎</button>' +
                                '<button type="button" class="t-del-btn" data-id="' + t.id + '" style="background:rgba(127,29,29,0.35);color:#fca5a5;padding:4px 8px;font-size:12px;border-radius:8px;">✕</button>' +
                            '</div>' +
                        '</div>' + busyBody +
                    '</article>'
                );
            }).join('');

            listEl.querySelectorAll('.t-qr-btn').forEach(btn => {
                btn.addEventListener('click', () => showTableQrModal(btn.dataset.name));
            });

            listEl.querySelectorAll('.t-occupy-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const tableId = btn.dataset.id;
                    const journal = (window.StorageAPI && window.StorageAPI.load().journal) || [];
                    const recent = journal.slice(0, 5);

                    const modal = document.createElement('div');
                    modal.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.84);backdrop-filter:blur(4px);z-index:10050;display:flex;align-items:center;justify-content:center;padding:16px;';

                    const recentHtml = recent.length > 0
                        ? '<div style="font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;margin:10px 0 6px;">Выбрать из недавних забивок:</div>' +
                          '<div style="max-height:160px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;margin-bottom:12px;">' +
                          recent.map((j, idx) => {
                              const title = (j.mix || []).map(m => m.brand + ' ' + m.taste + ' (' + m.percent + '%)').join(' + ');
                              return '<button type="button" class="occ-pick-mix" data-idx="' + idx + '" style="background:#0B0F19;color:#f8fafc;border:1px solid #334155;padding:8px 10px;border-radius:10px;font-size:12px;text-align:left;line-height:1.35;">💨 ' + esc(title) + '</button>';
                          }).join('') +
                          '</div>'
                        : '';

                    modal.innerHTML =
                        '<div style="background:#0f172a;border:1px solid rgba(245,158,11,0.4);border-radius:20px;padding:18px;width:100%;max-width:360px;box-shadow:0 20px 40px rgba(0,0,0,0.6);">' +
                            '<h3 style="margin:0 0 10px;font-size:17px;color:#F59E0B;">👥 Посадка за стол</h3>' +
                            '<div style="font-size:12px;color:#94a3b8;margin-bottom:4px;">Количество гостей:</div>' +
                            '<input type="number" id="occ-guests" value="2" min="1" max="20" style="width:100%;margin-bottom:10px;">' +
                            recentHtml +
                            '<div style="font-size:12px;color:#94a3b8;margin-bottom:4px;">Или впишите микс вручную:</div>' +
                            '<input type="text" id="occ-mix-text" placeholder="Например: Ягодный микс" style="width:100%;margin-bottom:14px;">' +
                            '<div class="flex gap-2">' +
                                '<button type="button" id="occ-cancel" class="flex-1" style="background:#1e293b;color:#cbd5e1;padding:10px;border-radius:12px;font-size:13px;font-weight:600;">Отмена</button>' +
                                '<button type="button" id="occ-ok" class="flex-1" style="background:#F59E0B;color:#0B0F19;padding:10px;border-radius:12px;font-size:13px;font-weight:800;">Посадить</button>' +
                            '</div>' +
                        '</div>';

                    document.body.appendChild(modal);
                    const mixInp = modal.querySelector('#occ-mix-text');
                    const guestsInp = modal.querySelector('#occ-guests');

                    modal.querySelectorAll('.occ-pick-mix').forEach(pBtn => {
                        pBtn.addEventListener('click', () => {
                            const chosen = recent[parseInt(pBtn.dataset.idx, 10)];
                            if (!chosen) return;
                            mixInp.value = (chosen.mix || []).map(m => m.brand + ' ' + m.taste + ' (' + m.percent + '%)').join(' + ');
                            modal.querySelectorAll('.occ-pick-mix').forEach(b => b.style.borderColor = '#334155');
                            pBtn.style.borderColor = '#F59E0B';
                        });
                    });

                    modal.querySelector('#occ-cancel').addEventListener('click', () => modal.remove());
                    modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });

                    modal.querySelector('#occ-ok').addEventListener('click', () => {
                        const g = parseInt(guestsInp.value, 10) || 2;
                        const m = mixInp.value.trim() || 'Микс от мастера';
                        modal.remove();
                        window.VenueAPI.occupyTable(tableId, g, m);
                        paintTables();
                    });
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
                btn.addEventListener('click', async () => {
                    const countStr = await window.UI.prompt('🔥 Замена углей', 'Сколько кубиков угля докинули на стол?', '2');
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
                btn.addEventListener('click', async () => {
                    const d = window.VenueAPI.load();
                    const tbl = d.tables.find(x => x.id === btn.dataset.id);
                    const next = tbl ? await window.UI.prompt('✏️ Стол', 'Новое название стола:', tbl.name) : null;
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
        loadQrInbox();
        timerInterval = setInterval(() => {
            paintTables();
            loadQrInbox();
        }, 20000);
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
                            esc(m.name) + (m.active ? ' ★' : '') +
                        '</div>' +
                        '<div style="font-size:12px;color:#94a3b8;">' + esc(m.note || 'Кальянщик') + ' • Забито: <strong style="color:#e2e8f0;">' + todayCount + '</strong></div>' +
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
            btn.addEventListener('click', async () => {
                const d = window.VenueAPI.load();
                const m = d.masters.find(x => x.id === btn.dataset.id);
                if (!m) return;
                const nextName = await window.UI.prompt('👨‍🍳 Мастер', 'Имя кальянщика:', m.name);
                if (nextName === null) return;
                const nextNote = await window.UI.prompt('📋 Информация', 'Специализация или ставка:', m.note || '');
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

        if (!window.VenueAPI.isUnlocked()) {
            subContainer.innerHTML =
                '<section class="card" style="text-align:center;padding:28px 18px;border-color:rgba(245,158,11,0.4);">' +
                    '<div style="font-size:36px;margin-bottom:8px;">🔒</div>' +
                    '<h3 style="margin:0 0 6px;color:#F59E0B;">Раздел защищён ПИН-кодом</h3>' +
                    '<p style="font-size:13px;color:#94a3b8;margin-bottom:16px;">Финансовый отчёт смены и управление стандартами доступны только владельцу.</p>' +
                    '<div style="display:flex;align-items:center;gap:8px;max-width:240px;margin:0 auto 14px;">' +
                        '<input type="password" id="v-pin-input" inputmode="numeric" maxlength="4" placeholder="••••" ' +
                            'style="flex:1;width:100% !important;background:#0B0F19 !important;color:#ffffff !important;border:1px solid #334155 !important;border-radius:12px;padding:10px;text-align:center;font-size:22px;letter-spacing:8px;font-weight:800;">' +
                        '<button type="button" id="v-pin-eye" style="background:#1e293b;color:#94a3b8;border:1px solid #334155;border-radius:12px;padding:11px 12px;font-size:16px;">👁</button>' +
                    '</div>' +
                    '<button type="button" id="v-pin-unlock" class="w-full mb-2" style="background:#F59E0B;color:#0B0F19;font-weight:800;padding:11px;border-radius:12px;">🔓 Разблокировать</button>' +
                    '<button type="button" id="v-pin-reset-email" style="background:transparent;color:#94a3b8;font-size:12px;text-decoration:underline;padding:4px;">Забыли ПИН-код? Сбросить через почту</button>' +
                '</section>';

            const inp = document.getElementById('v-pin-input');
            const eyeBtn = document.getElementById('v-pin-eye');
            eyeBtn.addEventListener('click', () => {
                const isPass = inp.type === 'password';
                inp.type = isPass ? 'text' : 'password';
                eyeBtn.style.color = isPass ? '#F59E0B' : '#94a3b8';
            });

            const unlock = () => {
                if (window.VenueAPI.checkPin(inp.value)) {
                    if (window.UI) window.UI.toast('🔓 Доступ открыт');
                    renderReport();
                } else {
                    inp.value = '';
                    if (window.UI) window.UI.toast('❌ Неверный ПИН-код', true);
                }
            };
            document.getElementById('v-pin-unlock').addEventListener('click', unlock);
            inp.addEventListener('keyup', (e) => { if (e.key === 'Enter') unlock(); });

            document.getElementById('v-pin-reset-email').addEventListener('click', async () => {
                const sess = window.CloudAPI ? window.CloudAPI.getSession() : null;
                if (!sess || !sess.user || !sess.user.email) {
                    if (window.UI) window.UI.toast('⚠️ Облачный аккаунт не привязан в Настройках', true);
                    return;
                }
                if (!(await window.UI.confirm('🔐 Сброс ПИН-кода', 'Отправить код подтверждения на ' + sess.user.email + '?', 'Отправить'))) return;
                try {
                    await window.CloudAPI.sendOtp(sess.user.email);
                    const code = await window.UI.prompt('✉️ Код из письма', 'Введите код, отправленный на ' + sess.user.email + ':');
                    if (!code) return;
                    await window.CloudAPI.verifyOtp(sess.user.email, code);
                    const d = window.VenueAPI.load();
                    d.adminPin = '';
                    window.VenueAPI.save(d);
                    sessionStorage.setItem('hookah_venue_unlocked', '1');
                    if (window.UI) window.UI.toast('✅ ПИН-код сброшен! Задайте новый ниже.');
                    renderReport();
                } catch (e) {
                    if (window.UI) window.UI.toast(e.message, true);
                }
            });
            return;
        }

        const orders = db.closedOrders || [];
        const totalRev = orders.reduce((s, o) => s + (o.price || 0), 0);
        const totalCost = orders.reduce((s, o) => s + (o.cost || 0), 0);
        const totalGrams = orders.reduce((s, o) => s + (o.grams || 0), 0);
        const totalCoals = orders.reduce((s, o) => s + (o.coals || 0), 0);
        const profit = totalRev - totalCost;

        const lockBtnHtml = db.adminPin
            ? '<button type="button" id="v-lock-now" style="background:#1e293b;color:#38bdf8;border:1px solid #334155;padding:6px 10px;border-radius:10px;font-size:12px;font-weight:700;">🔒 Заблокировать</button>'
            : '';

        subContainer.innerHTML =
            '<div class="flex items-center justify-between mb-2">' +
                '<span style="font-size:12px;color:#10b981;font-weight:700;">' + (db.adminPin ? '🔓 Режим владельца активен' : '⚠️ ПИН-код защиты не задан') + '</span>' +
                lockBtnHtml +
            '</div>' +

            '<section class="card">' +
                '<h3>📊 Итоги текущей смены</h3>' +
                '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;">' +
                    '<div style="background:#0B0F19;padding:10px;border-radius:12px;"><div style="font-size:11px;color:#94a3b8;">Выручка</div><strong style="font-size:18px;color:#f8fafc;">' + totalRev + ' ₽</strong></div>' +
                    '<div style="background:#0B0F19;padding:10px;border-radius:12px;"><div style="font-size:11px;color:#94a3b8;">Прибыль</div><strong style="font-size:18px;color:#10b981;">' + profit + ' ₽</strong></div>' +
                    '<div style="background:#0B0F19;padding:10px;border-radius:12px;"><div style="font-size:11px;color:#94a3b8;">Расход табака</div><strong style="font-size:16px;color:#F59E0B;">' + totalGrams + ' г</strong></div>' +
                    '<div style="background:#0B0F19;padding:10px;border-radius:12px;"><div style="font-size:11px;color:#94a3b8;">Расход углей</div><strong style="font-size:16px;color:#38bdf8;">' + totalCoals + ' шт</strong></div>' +
                '</div>' +
                '<button type="button" id="v-clear-shift" class="w-full" style="background:rgba(127,29,29,0.35);color:#fca5a5;border:1px solid rgba(248,113,113,0.3);padding:9px;font-size:13px;">🗑 Закрыть и обнулить смену</button>' +
            '</section>' +

            '<section class="card">' +
                '<h3>⚙️ Тарифы и стандарты заведения</h3>' +
                '<div class="flex gap-2 mb-2">' +
                    '<div class="flex-1"><div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">Базовая цена</div><input type="number" id="v-def-price" value="' + db.defaultPrice + '"></div>' +
                    '<div class="flex-1"><div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">Себест. (₽)</div><input type="number" id="v-def-cost" value="' + db.defaultCost + '"></div>' +
                    '<div class="flex-1"><div style="font-size:11px;color:#94a3b8;margin-bottom:4px;">Чаша (г)</div><input type="number" id="v-def-weight" value="' + (db.defaultBowlWeight || 18) + '" min="8" max="40"></div>' +
                '</div>' +
                '<div style="font-size:11px;color:#94a3b8;margin:8px 0 4px;">Гибкая цена от числа гостей (необязательно):</div>' +
                '<div class="flex gap-2 mb-3">' +
                    '<div class="flex-1"><div style="font-size:10px;color:#64748b;margin-bottom:2px;">1 гость (₽)</div><input type="number" id="v-price-1" placeholder="База" value="' + ((db.guestPricing && db.guestPricing.p1) || '') + '"></div>' +
                    '<div class="flex-1"><div style="font-size:10px;color:#64748b;margin-bottom:2px;">2–3 гостя (₽)</div><input type="number" id="v-price-23" placeholder="База" value="' + ((db.guestPricing && db.guestPricing.p23) || '') + '"></div>' +
                    '<div class="flex-1"><div style="font-size:10px;color:#64748b;margin-bottom:2px;">4+ гостей (₽)</div><input type="number" id="v-price-4" placeholder="База" value="' + ((db.guestPricing && db.guestPricing.p4) || '') + '"></div>' +
                '</div>' +
                '<button type="button" id="v-save-tariffs" class="w-full" style="background:#1e293b;color:#F59E0B;border:1px solid rgba(245,158,11,0.35);padding:9px;font-size:13px;">Сохранить стандарты</button>' +
            '</section>' +

            '<section class="card" style="border-color:rgba(56,189,248,0.35);">' +
                '<h3>🔐 Защита отчёта и склада (ПИН-код)</h3>' +
                '<p style="font-size:12px;color:#94a3b8;margin:0 0 10px;">Задайте 4 цифры, чтобы персонал не мог обнулить смену или удалить остатки со склада.</p>' +
                '<div class="flex gap-2" style="align-items:stretch;">' +
                    '<input type="password" id="v-new-pin" inputmode="numeric" maxlength="4" placeholder="••••" value="' + (db.adminPin || '') + '" class="flex-1" style="letter-spacing:6px;font-weight:800;">' +
                    '<button type="button" id="v-new-pin-eye" style="background:#1e293b;color:#94a3b8;border:1px solid #334155;border-radius:12px;padding:0 12px;font-size:15px;">👁</button>' +
                    '<button type="button" id="v-save-pin" style="background:#38bdf8;color:#0B0F19;font-weight:800;padding:9px 14px;border-radius:12px;">Сохранить</button>' +
                '</div>' +
            '</section>';

        const lockBtn = document.getElementById('v-lock-now');
        if (lockBtn) {
            lockBtn.addEventListener('click', () => {
                window.VenueAPI.lockAdmin();
                if (window.UI) window.UI.toast('🔒 Раздел заблокирован');
                renderReport();
            });
        }

        document.getElementById('v-clear-shift').addEventListener('click', async () => {
            if (!(await window.UI.confirm('🗑 Закрытие смены', 'Обнулить историю закрытых столов и выручку за текущую смену?', 'Обнулить', true))) return;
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
            d.guestPricing = {
                p1: parseInt(document.getElementById('v-price-1').value, 10) || 0,
                p23: parseInt(document.getElementById('v-price-23').value, 10) || 0,
                p4: parseInt(document.getElementById('v-price-4').value, 10) || 0
            };
            window.VenueAPI.save(d);
            if (window.UI) window.UI.toast('✅ Стандарты заведения сохранены');
            renderReport();
        });

        document.getElementById('v-save-pin').addEventListener('click', () => {
            const val = document.getElementById('v-new-pin').value.trim();
            if (val && !/^\d{4}$/.test(val)) {
                if (window.UI) window.UI.toast('Введите ровно 4 цифры (или оставьте пустым для отключения)', true);
                return;
            }
            const d = window.VenueAPI.load();
            d.adminPin = val;
            window.VenueAPI.save(d);
            if (val) sessionStorage.setItem('hookah_venue_unlocked', '1');
            if (window.UI) window.UI.toast(val ? '🔐 ПИН-код установлен: ' + val : '🔓 Защита ПИН-кодом отключена');
            renderReport();
        });
		
		const newPinEye = document.getElementById('v-new-pin-eye');
        const newPinInp = document.getElementById('v-new-pin');
        if (newPinEye && newPinInp) {
            newPinEye.addEventListener('click', () => {
                const isPass = newPinInp.type === 'password';
                newPinInp.type = isPass ? 'text' : 'password';
                newPinEye.style.color = isPass ? '#38bdf8' : '#94a3b8';
            });
        }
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
