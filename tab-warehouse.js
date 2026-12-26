window.renderWarehouseTab = function (container) {
    let subMode = 'tobacco';
    let searchQuery = '';

    container.innerHTML =
        '<div class="flex items-center justify-between mb-3">' +
            '<h2 style="margin:0;font-size:20px;font-weight:700;">📦 Склад заведения</h2>' +
            '<span id="wh-total-grams" style="font-size:12px;color:#F59E0B;background:#1e293b;padding:4px 10px;border-radius:999px;font-weight:700;">0 г</span>' +
        '</div>' +

        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;">' +
            '<button type="button" class="wh-sub-btn" data-sub="tobacco" style="padding:9px;border-radius:12px;font-size:13px;font-weight:700;background:#F59E0B;color:#0B0F19;">🍂 Табак (граммы)</button>' +
            '<button type="button" class="wh-sub-btn" data-sub="consumables" style="padding:9px;border-radius:12px;font-size:13px;font-weight:700;background:#1e293b;color:#cbd5e1;border:1px solid #334155;">🔥 Угли и расходники</button>' +
        '</div>' +

        '<div id="wh-body"></div>';

    const bodyEl = document.getElementById('wh-body');
    const totalBadge = document.getElementById('wh-total-grams');

    function updateTotalBadge() {
        const wh = window.VenueAPI.getWarehouse();
        const sum = wh.tobacco.reduce((acc, t) => acc + (Number(t.grams) || 0), 0);
        totalBadge.textContent = Math.round(sum) + ' г на складе';
    }

    function renderTobacco() {
        const fullCatalog = window.StorageAPI ? window.StorageAPI.getFullCatalog() : (window.TOBACCO_CATALOG || {});
        const brands = Object.keys(fullCatalog);
        const brandOpts = brands.map(b => '<option value="' + b + '">' + b + '</option>').join('');

        bodyEl.innerHTML =
            '<section class="card">' +
                '<h3>+ Приёмка табака на склад</h3>' +
                '<div class="flex gap-2 mb-2">' +
                    '<select id="wh-brand" class="flex-1">' + brandOpts + '</select>' +
                    '<select id="wh-taste" class="flex-1"></select>' +
                '</div>' +
                '<input type="text" id="wh-custom-taste" placeholder="Или свой вкус вручную..." class="mb-2 hidden">' +
                '<div class="flex gap-2 mb-2">' +
                    '<div class="flex-1"><div style="font-size:11px;color:#94a3b8;margin-bottom:3px;">Вес пачки (г)</div><input type="number" id="wh-grams" value="100" min="10"></div>' +
                    '<div class="flex-1"><div style="font-size:11px;color:#94a3b8;margin-bottom:3px;">Цена пачки (₽)</div><input type="number" id="wh-price" value="850" min="0"></div>' +
                '</div>' +
                '<button type="button" id="wh-add-btn" class="w-full" style="background:#F59E0B;color:#0B0F19;font-weight:800;padding:10px;">Поставить на приход</button>' +
            '</section>' +

            '<section class="card">' +
                '<input type="text" id="wh-search" placeholder="🔍 Поиск по складу..." value="' + searchQuery + '">' +
            '</section>' +
            '<div id="wh-list"></div>';

        const brandSel = document.getElementById('wh-brand');
        const tasteSel = document.getElementById('wh-taste');
        const customInp = document.getElementById('wh-custom-taste');
        const listEl = document.getElementById('wh-list');

        function fillTastes() {
            const cat = window.StorageAPI ? window.StorageAPI.getFullCatalog() : (window.TOBACCO_CATALOG || {});
            const list = cat[brandSel.value] || [];
            tasteSel.innerHTML = list.map(t => '<option value="' + t + '">' + t + '</option>').join('') +
                '<option value="custom">+ Ввести вручную...</option>';
            customInp.classList.add('hidden');
        }

        brandSel.addEventListener('change', fillTastes);
        tasteSel.addEventListener('change', () => {
            customInp.classList.toggle('hidden', tasteSel.value !== 'custom');
        });
        fillTastes();

        document.getElementById('wh-add-btn').addEventListener('click', () => {
            const brand = brandSel.value;
            const taste = tasteSel.value === 'custom' ? customInp.value.trim() : tasteSel.value;
            const grams = parseFloat(document.getElementById('wh-grams').value) || 100;
            const price = parseFloat(document.getElementById('wh-price').value) || 0;
            if (!taste) return;

            const wh = window.VenueAPI.getWarehouse();
            const existing = wh.tobacco.find(x => x.brand === brand && x.taste.toLowerCase() === taste.toLowerCase());
            if (existing) {
                existing.grams = Math.round((existing.grams + grams) * 10) / 10;
                if (price > 0) {
                    existing.packWeight = grams;
                    existing.packPrice = price;
                }
            } else {
                wh.tobacco.unshift({
                    id: 'wh_' + Date.now(),
                    brand,
                    taste,
                    grams,
                    packWeight: grams,
                    packPrice: price
                });
            }
            if (window.StorageAPI) window.StorageAPI.rememberCustomTobacco(brand, taste);
            window.VenueAPI.saveWarehouse(wh);
            fillTastes();
            updateTotalBadge();
            if (window.UI) window.UI.toast('📦 Принято: ' + brand + ' ' + taste + ' (+' + grams + ' г)');
            paintList();
        });

        document.getElementById('wh-search').addEventListener('input', (e) => {
            searchQuery = e.target.value;
            paintList();
        });
        function paintList() {
            const wh = window.VenueAPI.getWarehouse();
            const q = searchQuery.trim().toLowerCase();
            const items = wh.tobacco.filter(t =>
                !q || t.brand.toLowerCase().includes(q) || t.taste.toLowerCase().includes(q)
            );

            if (items.length === 0) {
                listEl.innerHTML = '<div class="card" style="text-align:center;color:#94a3b8;padding:20px;">На складе пока нет табака.</div>';
                return;
            }

            listEl.innerHTML = items.map(t => {
                const isLow = t.grams <= 40;
                const pricePerGram = t.packWeight > 0 ? (t.packPrice / t.packWeight).toFixed(1) : '0';
                const statusBadge = isLow
                    ? '<span style="background:rgba(220,38,38,0.2);color:#fca5a5;border:1px solid rgba(220,38,38,0.4);font-size:11px;font-weight:700;padding:2px 8px;border-radius:8px;">⚠️ Закупить</span>'
                    : '<span style="background:rgba(16,185,129,0.15);color:#10b981;font-size:11px;font-weight:700;padding:2px 8px;border-radius:8px;">В наличии</span>';

                return (
                    '<article class="card" style="' + (isLow ? 'border-color:rgba(239,68,68,0.45);' : '') + '">' +
                        '<div class="flex items-center justify-between mb-1">' +
                            '<div><strong style="color:#ffffff;font-size:15px;">' + t.brand + '</strong> — <span style="color:#e2e8f0;">' + t.taste + '</span></div>' +
                            statusBadge +
                        '</div>' +
                        '<div class="flex items-center justify-between" style="font-size:12px;color:#94a3b8;margin-top:6px;">' +
                            '<span>Остаток: <strong style="color:#F59E0B;font-size:14px;">' + t.grams + ' г</strong> (' + pricePerGram + ' ₽/г)</span>' +
                            '<div class="flex items-center gap-1">' +
                                '<button type="button" class="wh-edit-g" data-id="' + t.id + '" style="background:#1e293b;color:#cbd5e1;padding:4px 8px;font-size:12px;border-radius:8px;">✎ г</button>' +
                                '<button type="button" class="wh-del-btn" data-id="' + t.id + '" style="background:rgba(127,29,29,0.35);color:#fca5a5;padding:4px 8px;font-size:12px;border-radius:8px;">✕</button>' +
                            '</div>' +
                        '</div>' +
                    '</article>'
                );
            }).join('');

			container.querySelectorAll('.wh-edit-g').forEach(btn => {
				btn.addEventListener('click', () => {
					window.VenueAPI.requireAdmin(async () => {
						const w = window.VenueAPI.getWarehouse();
						const item = w.tobacco.find(x => x.id === btn.dataset.id);
						if (!item) return;
						const nextG = await window.UI.prompt('✏️ Остаток в граммах', item.brand + ' — ' + item.taste, item.grams);
						if (nextG === null) return;
						item.grams = Math.max(0, parseInt(nextG, 10) || 0);
						window.VenueAPI.saveWarehouse(w);
						window.renderWarehouseTab(container);
					});
				});
			});

			container.querySelectorAll('.wh-del-btn').forEach(btn => {
				btn.addEventListener('click', () => {
					window.VenueAPI.requireAdmin(() => {
						const w = window.VenueAPI.getWarehouse();
						w.tobacco = w.tobacco.filter(x => x.id !== btn.dataset.id);
						window.VenueAPI.saveWarehouse(w);
						window.renderWarehouseTab(container);
					});
				});
			});
        }

        paintList();
    }

    function renderConsumables() {
        const wh = window.VenueAPI.getWarehouse();
        const c = Object.assign({ coals: 0, coalPackPrice: 450, mouthpieces: 0, mpPackPrice: 150 }, wh.consumables);
        const coalUnit = (c.coalPackPrice / 72).toFixed(1);
        const mpUnit = (c.mpPackPrice / 100).toFixed(2);

        bodyEl.innerHTML =
            '<section class="card">' +
                '<h3>🔥 Уголь (пачка 72 кубика)</h3>' +
                '<div class="flex items-center justify-between mb-3">' +
                    '<span style="font-size:13px;color:#cbd5e1;">Остаток: <strong style="color:#F59E0B;font-size:16px;">' + c.coals + ' шт.</strong> (' + coalUnit + ' ₽/шт)</span>' +
                    '<button type="button" id="wh-add-coal-box" style="background:#1e293b;color:#F59E0B;border:1px solid rgba(245,158,11,0.35);padding:6px 10px;font-size:12px;">+72 шт.</button>' +
                '</div>' +
                '<div class="flex gap-2 mb-2">' +
                    '<div class="flex-1"><div style="font-size:11px;color:#94a3b8;margin-bottom:3px;">Количество (шт.)</div><input type="number" id="wh-set-coals" value="' + c.coals + '"></div>' +
                    '<div class="flex-1"><div style="font-size:11px;color:#94a3b8;margin-bottom:3px;">Цена пачки (₽)</div><input type="number" id="wh-price-coals" value="' + c.coalPackPrice + '"></div>' +
                '</div>' +
                '<button type="button" id="wh-save-coals" class="w-full" style="background:#F59E0B;color:#0B0F19;font-weight:700;padding:8px;">Сохранить уголь</button>' +
            '</section>' +

            '<section class="card">' +
                '<h3>🥢 Одноразовые мундштуки (100 шт.)</h3>' +
                '<div class="flex items-center justify-between mb-3">' +
                    '<span style="font-size:13px;color:#cbd5e1;">Остаток: <strong style="color:#38bdf8;font-size:16px;">' + c.mouthpieces + ' шт.</strong> (' + mpUnit + ' ₽/шт)</span>' +
                    '<button type="button" id="wh-add-mp-pack" style="background:#1e293b;color:#38bdf8;border:1px solid #334155;padding:6px 10px;font-size:12px;">+100 шт.</button>' +
                '</div>' +
                '<div class="flex gap-2 mb-2">' +
                    '<div class="flex-1"><div style="font-size:11px;color:#94a3b8;margin-bottom:3px;">Количество (шт.)</div><input type="number" id="wh-set-mp" value="' + c.mouthpieces + '"></div>' +
                    '<div class="flex-1"><div style="font-size:11px;color:#94a3b8;margin-bottom:3px;">Цена упаковки (₽)</div><input type="number" id="wh-price-mp" value="' + c.mpPackPrice + '"></div>' +
                '</div>' +
                '<button type="button" id="wh-save-mp" class="w-full" style="background:#38bdf8;color:#0B0F19;font-weight:700;padding:8px;">Сохранить мундштуки</button>' +
            '</section>';

        document.getElementById('wh-add-coal-box').addEventListener('click', () => {
            const w = window.VenueAPI.getWarehouse();
            w.consumables.coals = (w.consumables.coals || 0) + 72;
            window.VenueAPI.saveWarehouse(w);
            if (window.UI) window.UI.toast('+72 кубика угля добавлено');
            renderConsumables();
        });

        document.getElementById('wh-save-coals').addEventListener('click', () => {
            const w = window.VenueAPI.getWarehouse();
            w.consumables.coals = Math.max(0, parseInt(document.getElementById('wh-set-coals').value, 10) || 0);
            w.consumables.coalPackPrice = Math.max(0, parseFloat(document.getElementById('wh-price-coals').value) || 0);
            window.VenueAPI.saveWarehouse(w);
            if (window.UI) window.UI.toast('✅ Уголь и цена обновлены');
            renderConsumables();
        });

        document.getElementById('wh-add-mp-pack').addEventListener('click', () => {
            const w = window.VenueAPI.getWarehouse();
            w.consumables.mouthpieces = (w.consumables.mouthpieces || 0) + 100;
            window.VenueAPI.saveWarehouse(w);
            if (window.UI) window.UI.toast('+100 мундштуков добавлено');
            renderConsumables();
        });

        document.getElementById('wh-save-mp').addEventListener('click', () => {
            const w = window.VenueAPI.getWarehouse();
            w.consumables.mouthpieces = Math.max(0, parseInt(document.getElementById('wh-set-mp').value, 10) || 0);
            w.consumables.mpPackPrice = Math.max(0, parseFloat(document.getElementById('wh-price-mp').value) || 0);
            window.VenueAPI.saveWarehouse(w);
            if (window.UI) window.UI.toast('✅ Мундштуки и цена обновлены');
            renderConsumables();
        });
    }

    document.querySelectorAll('.wh-sub-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.wh-sub-btn').forEach(b => {
                b.style.background = '#1e293b';
                b.style.color = '#cbd5e1';
                b.style.border = '1px solid #334155';
            });
            btn.style.background = '#F59E0B';
            btn.style.color = '#0B0F19';
            btn.style.border = 'none';

            if (btn.dataset.sub === 'tobacco') renderTobacco();
            if (btn.dataset.sub === 'consumables') renderConsumables();
        });
    });

    updateTotalBadge();
    renderTobacco();
};
