window.renderWarehouseTab = function (container) {
    const esc = window.UI ? window.UI.esc : (s => String(s == null ? '' : s));
    let subMode = 'tobacco';
    let searchQuery = '';
    let isTableView = false;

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
        const sumGrams = wh.tobacco.reduce((acc, t) => acc + (Number(t.grams) || 0), 0);
        const sumMoney = wh.tobacco.reduce((acc, t) => {
            const g = Number(t.grams) || 0;
            const pw = Number(t.packWeight) || 0;
            const pp = Number(t.packPrice) || 0;
            return acc + (pw > 0 ? (g * (pp / pw)) : 0);
        }, 0);
        totalBadge.textContent = Math.round(sumGrams) + ' г • ' + Math.round(sumMoney).toLocaleString('ru-RU') + ' ₽';
    }

    function parseInvoiceLines(rawText) {
        const cat = window.StorageAPI ? window.StorageAPI.getFullCatalog() : (window.TOBACCO_CATALOG || {});
        const brandKeys = Object.keys(cat);

        const aliases = {
            'дарксайд': 'Darkside', 'dark side': 'Darkside', 'дс': 'Darkside', 'ds': 'Darkside',
            'мастхэв': 'Musthave', 'маст хев': 'Musthave', 'must have': 'Musthave', 'мх': 'Musthave', 'mh': 'Musthave',
            'блэкберн': 'Blackburn', 'блекберн': 'Blackburn', 'black burn': 'Blackburn', 'бб': 'Blackburn',
            'элемент': 'Element', 'бруско': 'Brusko', 'дейли хука': 'Daily Hookah', 'дейли': 'Daily Hookah',
            'душа': 'Duft', 'дафт': 'Duft', 'сатир': 'Satyr', 'танж': 'Tangiers', 'танжирс': 'Tangiers',
            'адалия': 'Adalya', 'альфакер': 'Al Fakher', 'аль факер': 'Al Fakher', 'северный': 'Северный',
            'хулиган': 'Хулиган', 'overdose': 'Overdose', 'овердоз': 'Overdose', 'sapphire': 'Sapphire Crown',
            'спектрум': 'Spectrum', 'bonche': 'Bonche', 'бонче': 'Bonche', 'chabacco': 'Chabacco', 'чабакко': 'Chabacco'
        };

        const lines = rawText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        const result = [];

        lines.forEach(line => {
            if (/^(итого|всего|сумма|наименование|артикул|№|#)/i.test(line)) return;

            let work = line.replace(/^\d+[\.\)\s]+/, '').trim();
            let grams = 100;
            let price = 0;

            const gMatch = work.match(/(\d+(?:[\.,]\d+)?)\s*(?:гр\.?|г\.?|gr|g)(?=\s|$|[\-\—\|;:\d])/i);
            if (gMatch) {
                grams = Math.round(parseFloat(gMatch[1].replace(',', '.')));
                work = work.replace(gMatch[0], ' ');
            }

            const pMatch = work.match(/(\d+(?:[\.,]\d+)?)\s*(?:₽|руб\.?|р\.?)(?=\s|$|[\-\—\|;:])/i);
            if (pMatch) {
                price = Math.round(parseFloat(pMatch[1].replace(',', '.')));
                work = work.replace(pMatch[0], ' ');
            }

            const nums = work.match(/\b\d+\b/g);
            if (nums && nums.length > 0) {
                const parsedNums = nums.map(n => parseInt(n, 10));
                if (!gMatch && !pMatch && parsedNums.length >= 2) {
                    const lastTwo = parsedNums.slice(-2);
                    const standardPacks = [25, 40, 50, 100, 120, 125, 200, 250];
                    if (standardPacks.includes(lastTwo[0]) && lastTwo[1] >= 100) {
                        grams = lastTwo[0];
                        price = lastTwo[1];
                    } else if (standardPacks.includes(lastTwo[1]) && lastTwo[0] >= 100) {
                        price = lastTwo[0];
                        grams = lastTwo[1];
                    } else {
                        grams = Math.min(lastTwo[0], lastTwo[1]);
                        price = Math.max(lastTwo[0], lastTwo[1]);
                    }
                    work = work.replace(new RegExp('\\b' + lastTwo[0] + '\\b'), ' ').replace(new RegExp('\\b' + lastTwo[1] + '\\b'), ' ');
                } else if (!gMatch && parsedNums.length === 1) {
                    const val = parsedNums[0];
                    if (val <= 500) grams = val;
                    else price = val;
                    work = work.replace(new RegExp('\\b' + val + '\\b'), ' ');
                } else if (gMatch && !pMatch && parsedNums.length >= 1) {
                    price = parsedNums[parsedNums.length - 1];
                    work = work.replace(new RegExp('\\b' + price + '\\b'), ' ');
                }
            }

            work = work.replace(/[\-\—\|;:\t₽]+/g, ' ').replace(/\s+(?:гр|руб)\.?(?=\s|$)/gi, ' ').replace(/\s{2,}/g, ' ').trim();
            if (!work) return;

            let detectedBrand = '';
            const lowWork = work.toLowerCase();
            const sortedBrands = brandKeys.slice().sort((a, b) => b.length - a.length);

            for (const b of sortedBrands) {
                const bLow = b.toLowerCase();
                if (lowWork.startsWith(bLow + ' ') || lowWork.includes(' ' + bLow + ' ') || lowWork === bLow) {
                    detectedBrand = b;
                    work = work.replace(new RegExp(b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '').trim();
                    break;
                }
            }

            if (!detectedBrand) {
                for (const alias of Object.keys(aliases)) {
                    if (lowWork.startsWith(alias + ' ') || lowWork.includes(' ' + alias + ' ') || lowWork === alias) {
                        const targetLow = aliases[alias].toLowerCase();
                        detectedBrand = brandKeys.find(k => k.toLowerCase() === targetLow) || aliases[alias];
                        work = work.replace(new RegExp(alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '').trim();
                        break;
                    }
                }
            }

            let detectedTaste = work.trim();
            let isKnown = false;

            if (detectedBrand && cat[detectedBrand]) {
                const tastes = cat[detectedBrand];
                const tLow = detectedTaste.toLowerCase();
                const exact = tastes.find(t => t.toLowerCase() === tLow);
                if (exact) {
                    detectedTaste = exact;
                    isKnown = true;
                } else if (tLow.length >= 3) {
                    const partial = tastes.find(t => t.toLowerCase().includes(tLow) || tLow.includes(t.toLowerCase()));
                    if (partial) {
                        detectedTaste = partial;
                        isKnown = true;
                    }
                }
            }

            let finalBrand = detectedBrand;
            let finalTaste = detectedTaste;
            if (!finalBrand) {
                const spaceIdx = detectedTaste.indexOf(' ');
                if (spaceIdx > 0) {
                    finalBrand = detectedTaste.slice(0, spaceIdx).trim();
                    finalTaste = detectedTaste.slice(spaceIdx + 1).trim();
                } else {
                    finalBrand = detectedTaste;
                    finalTaste = '';
                }
            }

            result.push({
                brand: finalBrand || 'Darkside',
                brandMatched: !!detectedBrand,
                taste: finalTaste,
                grams: grams > 0 ? grams : 100,
                price: price >= 0 ? price : 0,
                isKnown: isKnown
            });
        });

        return result;
    }
    function openBulkImportModal() {
        const cat = window.StorageAPI ? window.StorageAPI.getFullCatalog() : (window.TOBACCO_CATALOG || {});
        const brandKeys = Object.keys(cat);

        const modal = document.createElement('div');
        modal.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.88);backdrop-filter:blur(4px);z-index:10050;display:flex;align-items:center;justify-content:center;padding:12px;';

        modal.innerHTML =
            '<div style="background:#0f172a;border:1px solid rgba(245,158,11,0.45);border-radius:20px;padding:18px;width:100%;max-width:640px;max-height:90vh;display:flex;flex-direction:column;box-shadow:0 20px 40px rgba(0,0,0,0.7);">' +
                '<div class="flex items-center justify-between mb-2">' +
                    '<h3 style="margin:0;font-size:17px;color:#F59E0B;">📋 Приёмка накладной списком</h3>' +
                    '<button type="button" id="bulk-close" style="background:transparent;color:#94a3b8;font-size:18px;padding:2px 8px;">✕</button>' +
                '</div>' +
                '<div id="bulk-step-1">' +
                    '<p style="font-size:12px;color:#94a3b8;margin:0 0 8px;">Вставьте текст заказа или накладной от поставщика (по одной позиции на строку):</p>' +
                    '<textarea id="bulk-raw-text" rows="7" placeholder="Пример:\nDarkside Supernova 100г 1200\nМастхэв Pinkman 125 гр - 1350₽\nBlackburn Lemon Sweets 200г 2100" style="width:100%;font-size:13px;margin-bottom:12px;"></textarea>' +
                    '<div class="flex gap-2">' +
                        '<button type="button" id="bulk-cancel-1" class="flex-1" style="background:#1e293b;color:#cbd5e1;padding:10px;border-radius:12px;font-size:13px;font-weight:600;">Отмена</button>' +
                        '<button type="button" id="bulk-parse-btn" class="flex-1" style="background:#F59E0B;color:#0B0F19;padding:10px;border-radius:12px;font-size:13px;font-weight:800;">🔍 Распознать</button>' +
                    '</div>' +
                '</div>' +
                '<div id="bulk-step-2" class="hidden" style="display:flex;flex-direction:column;min-height:0;">' +
                    '<p style="font-size:12px;color:#94a3b8;margin:0 0 8px;">Проверьте распознанные строки перед сохранением:</p>' +
                    '<div id="bulk-preview-list" style="overflow-y:auto;max-height:55vh;padding-right:4px;margin-bottom:12px;"></div>' +
                    '<div class="flex gap-2">' +
                        '<button type="button" id="bulk-back-btn" style="background:#1e293b;color:#cbd5e1;padding:10px 14px;border-radius:12px;font-size:13px;font-weight:600;">← Назад</button>' +
                        '<button type="button" id="bulk-commit-btn" class="flex-1" style="background:#10b981;color:#0B0F19;padding:10px;border-radius:12px;font-size:13px;font-weight:800;">✅ Оприходовать</button>' +
                    '</div>' +
                '</div>' +
            '</div>';

        document.body.appendChild(modal);
        const close = () => modal.remove();
        modal.querySelector('#bulk-close').addEventListener('click', close);
        modal.querySelector('#bulk-cancel-1').addEventListener('click', close);

        const step1 = modal.querySelector('#bulk-step-1');
        const step2 = modal.querySelector('#bulk-step-2');
        const previewEl = modal.querySelector('#bulk-preview-list');

        modal.querySelector('#bulk-back-btn').addEventListener('click', () => {
            step2.classList.add('hidden');
            step1.classList.remove('hidden');
        });

        modal.querySelector('#bulk-parse-btn').addEventListener('click', () => {
            const raw = modal.querySelector('#bulk-raw-text').value;
            const parsed = parseInvoiceLines(raw);
            if (parsed.length === 0) {
                if (window.UI) window.UI.toast('Не найдено ни одной строки', true);
                return;
            }

            previewEl.innerHTML = parsed.map((row) => {
                const statusBadge = (row.brandMatched && row.isKnown)
                    ? '<span style="color:#10b981;font-size:11px;font-weight:700;">✅ В базе</span>'
                    : '<span style="color:#F59E0B;font-size:11px;font-weight:700;">⚠️ Проверьте</span>';

                const isNewBrand = !row.brandMatched;
                const bOptions = brandKeys.map(b =>
                    '<option value="' + esc(b) + '"' + (b === row.brand ? ' selected' : '') + '>' + esc(b) + '</option>'
                ).join('') + '<option value="__custom__"' + (isNewBrand ? ' selected' : '') + '>✎ Свой бренд...</option>';

                return (
                    '<div class="bulk-row" style="background:#0B0F19;border:1px solid #1e293b;border-radius:12px;padding:10px;margin-bottom:8px;">' +
                        '<div class="flex items-center justify-between mb-2">' +
                            statusBadge +
                            '<button type="button" class="bulk-del-row" style="background:transparent;color:#f87171;font-size:12px;">✕ Убрать</button>' +
                        '</div>' +
                        '<div class="flex gap-2 mb-2">' +
                            '<select class="b-brand flex-1 ' + (isNewBrand ? 'hidden' : '') + '" style="padding:7px;font-size:12px;">' + bOptions + '</select>' +
                            '<input type="text" class="b-brand-custom flex-1 ' + (isNewBrand ? '' : 'hidden') + '" value="' + (isNewBrand ? esc(row.brand) : '') + '" placeholder="Бренд..." style="padding:7px;font-size:12px;">' +
                            '<input type="text" class="b-taste flex-1" value="' + esc(row.taste) + '" placeholder="Вкус" style="padding:7px;font-size:12px;">' +
                        '</div>' +
                        '<div class="flex gap-2">' +
                            '<div class="flex-1"><span style="font-size:10px;color:#64748b;">Вес (г):</span><input type="number" class="b-grams" value="' + row.grams + '" style="padding:6px;font-size:12px;"></div>' +
                            '<div class="flex-1"><span style="font-size:10px;color:#64748b;">Цена (₽):</span><input type="number" class="b-price" value="' + row.price + '" style="padding:6px;font-size:12px;"></div>' +
                        '</div>' +
                    '</div>'
                );
            }).join('');

            previewEl.querySelectorAll('.b-brand').forEach(sel => {
                sel.addEventListener('change', () => {
                    const customB = sel.parentElement.querySelector('.b-brand-custom');
                    if (sel.value === '__custom__') {
                        sel.classList.add('hidden');
                        customB.classList.remove('hidden');
                        customB.focus();
                    }
                });
            });

            previewEl.querySelectorAll('.bulk-del-row').forEach(btn => {
                btn.addEventListener('click', () => btn.closest('.bulk-row').remove());
            });

            step1.classList.add('hidden');
            step2.classList.remove('hidden');
        });

        modal.querySelector('#bulk-commit-btn').addEventListener('click', () => {
            const rows = previewEl.querySelectorAll('.bulk-row');
            if (rows.length === 0) { close(); return; }

            const wh = window.VenueAPI.getWarehouse();
            let addedCount = 0;

            rows.forEach(r => {
                const brandSel = r.querySelector('.b-brand');
                const brandCustom = r.querySelector('.b-brand-custom');
                const brand = (brandSel.value === '__custom__' ? brandCustom.value.trim() : brandSel.value).trim();
                const taste = r.querySelector('.b-taste').value.trim();
                const grams = parseFloat(r.querySelector('.b-grams').value) || 0;
                const price = parseFloat(r.querySelector('.b-price').value) || 0;

                if (!brand || !taste || grams <= 0) return;

                const existing = wh.tobacco.find(x => x.brand.toLowerCase() === brand.toLowerCase() && x.taste.toLowerCase() === taste.toLowerCase());
                if (existing) {
                    existing.grams = Math.round((existing.grams + grams) * 10) / 10;
                    if (price > 0) { existing.packWeight = grams; existing.packPrice = price; }
                } else {
                    wh.tobacco.unshift({ id: 'wh_' + Date.now() + '_' + addedCount, brand, taste, grams, packWeight: grams, packPrice: price });
                }

                if (window.StorageAPI) window.StorageAPI.rememberCustomTobacco(brand, taste);
                addedCount++;
            });

            window.VenueAPI.saveWarehouse(wh);
            close();
            if (window.UI) window.UI.toast('✅ Оприходовано позиций: ' + addedCount);
            window.renderWarehouseTab(container);
        });
    }
    function renderTobacco() {
        const fullCatalog = window.StorageAPI ? window.StorageAPI.getFullCatalog() : (window.TOBACCO_CATALOG || {});
        const brands = Object.keys(fullCatalog);
        const brandOpts = brands.map(b => '<option value="' + esc(b) + '">' + esc(b) + '</option>').join('') +
            '<option value="__new_brand__">➕ Новый бренд...</option>';

        bodyEl.innerHTML =
            '<section class="card">' +
                '<div class="flex items-center justify-between mb-2">' +
                    '<h3 style="margin:0;">+ Приёмка табака</h3>' +
                    '<button type="button" id="wh-bulk-open" style="background:#1e293b;color:#38bdf8;border:1px solid #334155;padding:5px 10px;border-radius:10px;font-size:12px;font-weight:700;">📋 Списком</button>' +
                '</div>' +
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
                '<div class="flex gap-2">' +
                    '<input type="text" id="wh-search" placeholder="🔍 Поиск по складу..." value="' + esc(searchQuery) + '" class="flex-1">' +
                    '<button type="button" id="wh-toggle-table" style="background:#1e293b;color:#cbd5e1;border:1px solid #334155;padding:0 12px;border-radius:12px;font-size:12px;font-weight:700;white-space:nowrap;">' +
                        (isTableView ? '📇 Карточки' : '📊 Таблица') +
                    '</button>' +
                '</div>' +
            '</section>' +
            '<div id="wh-list"></div>';

        const brandSel = document.getElementById('wh-brand');
        const tasteSel = document.getElementById('wh-taste');
        const customInp = document.getElementById('wh-custom-taste');
        const listEl = document.getElementById('wh-list');

        document.getElementById('wh-bulk-open').addEventListener('click', openBulkImportModal);

        document.getElementById('wh-toggle-table').addEventListener('click', () => {
            isTableView = !isTableView;
            document.getElementById('wh-toggle-table').textContent = isTableView ? '📇 Карточки' : '📊 Таблица';
            paintList();
        });

        function fillTastes() {
            const cat = window.StorageAPI ? window.StorageAPI.getFullCatalog() : (window.TOBACCO_CATALOG || {});
            const list = cat[brandSel.value] || [];
            tasteSel.innerHTML = list.map(t => '<option value="' + esc(t) + '">' + esc(t) + '</option>').join('') +
                '<option value="custom">+ Ввести вручную...</option>';
            customInp.classList.add('hidden');
            if (brandSel.value && list.length === 0) {
                tasteSel.value = 'custom';
                customInp.classList.remove('hidden');
            }
        }

        brandSel.addEventListener('change', async () => {
            if (brandSel.value === '__new_brand__') {
                const newB = window.UI && window.UI.prompt
                    ? await window.UI.prompt('🏷 Новый бренд табака', 'Введите название бренда:')
                    : prompt('Введите название нового бренда:');
                if (newB && newB.trim()) {
                    const cleanB = newB.trim();
                    const opt = document.createElement('option');
                    opt.value = cleanB;
                    opt.textContent = cleanB;
                    brandSel.insertBefore(opt, brandSel.lastElementChild);
                    brandSel.value = cleanB;
                } else {
                    brandSel.selectedIndex = 0;
                }
            }
            fillTastes();
        });

        tasteSel.addEventListener('change', () => {
            customInp.classList.toggle('hidden', tasteSel.value !== 'custom');
        });
        fillTastes();

        document.getElementById('wh-add-btn').addEventListener('click', () => {
            const brand = brandSel.value;
            const taste = tasteSel.value === 'custom' ? customInp.value.trim() : tasteSel.value;
            const grams = parseFloat(document.getElementById('wh-grams').value) || 100;
            const price = parseFloat(document.getElementById('wh-price').value) || 0;
            if (!brand || brand === '__new_brand__' || !taste) return;

            const wh = window.VenueAPI.getWarehouse();
            const existing = wh.tobacco.find(x => x.brand.toLowerCase() === brand.toLowerCase() && x.taste.toLowerCase() === taste.toLowerCase());
            if (existing) {
                existing.grams = Math.round((existing.grams + grams) * 10) / 10;
                if (price > 0) { existing.packWeight = grams; existing.packPrice = price; }
            } else {
                wh.tobacco.unshift({ id: 'wh_' + Date.now(), brand, taste, grams, packWeight: grams, packPrice: price });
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
            const items = wh.tobacco.filter(t => !q || t.brand.toLowerCase().includes(q) || t.taste.toLowerCase().includes(q));

            if (items.length === 0) {
                listEl.innerHTML = '<div class="card" style="text-align:center;color:#94a3b8;padding:20px;">На складе пока нет табака.</div>';
                return;
            }

            if (isTableView) {
                listEl.innerHTML =
                    '<section class="card" style="padding:12px;">' +
                        '<div class="flex items-center justify-between mb-3">' +
                            '<span style="font-size:12px;color:#94a3b8;">Быстрая правка остатков (переход по Tab):</span>' +
                            '<button type="button" id="wh-save-table-btn" style="background:#10b981;color:#0B0F19;font-weight:800;padding:6px 12px;border-radius:10px;font-size:12px;">💾 Сохранить всё</button>' +
                        '</div>' +
                        '<div style="overflow-x:auto;">' +
                            '<table style="width:100%;border-collapse:collapse;font-size:13px;">' +
                                '<thead><tr style="border-bottom:1px solid #1e293b;color:#94a3b8;text-align:left;font-size:11px;">' +
                                    '<th style="padding:6px 4px;">Бренд / Вкус</th>' +
                                    '<th style="padding:6px 4px;width:95px;">Остаток (г)</th>' +
                                    '<th style="padding:6px 4px;width:95px;">Цена (₽)</th>' +
                                '</tr></thead>' +
                                '<tbody>' +
                                    items.map(t =>
                                        '<tr class="wh-tbl-row" data-id="' + esc(t.id) + '" style="border-bottom:1px solid #1e293b;">' +
                                            '<td style="padding:8px 4px;"><strong style="color:#fff;">' + esc(t.brand) + '</strong><br><span style="color:#cbd5e1;font-size:12px;">' + esc(t.taste) + '</span></td>' +
                                            '<td style="padding:6px 4px;"><input type="number" class="tbl-g" value="' + (Number(t.grams) || 0) + '" min="0" style="padding:6px;font-size:13px;"></td>' +
                                            '<td style="padding:6px 4px;"><input type="number" class="tbl-p" value="' + (Number(t.packPrice) || 0) + '" min="0" style="padding:6px;font-size:13px;"></td>' +
                                        '</tr>'
                                    ).join('') +
                                '</tbody>' +
                            '</table>' +
                        '</div>' +
                    '</section>';

                document.getElementById('wh-save-table-btn').addEventListener('click', () => {
                    window.VenueAPI.requireAdmin(() => {
                        const w = window.VenueAPI.getWarehouse();
                        listEl.querySelectorAll('.wh-tbl-row').forEach(tr => {
                            const item = w.tobacco.find(x => String(x.id) === String(tr.dataset.id));
                            if (!item) return;
                            item.grams = Math.max(0, parseFloat(tr.querySelector('.tbl-g').value) || 0);
                            item.packPrice = Math.max(0, parseFloat(tr.querySelector('.tbl-p').value) || 0);
                        });
                        window.VenueAPI.saveWarehouse(w);
                        updateTotalBadge();
                        if (window.UI) window.UI.toast('✅ Остатки склада обновлены!');
                        paintList();
                    });
                });
                return;
            }

            listEl.innerHTML = items.map(t => {
                const g = Number(t.grams) || 0;
                const pw = Number(t.packWeight) || 0;
                const pp = Number(t.packPrice) || 0;
                const isLow = g <= 40;
                const pricePerGram = pw > 0 ? (pp / pw) : 0;
                const stockValue = Math.round(g * pricePerGram);

                const statusBadge = isLow
                    ? '<span style="background:rgba(220,38,38,0.2);color:#fca5a5;border:1px solid rgba(220,38,38,0.4);font-size:11px;font-weight:700;padding:2px 8px;border-radius:8px;">⚠️ Закупить</span>'
                    : '<span style="background:rgba(16,185,129,0.15);color:#10b981;font-size:11px;font-weight:700;padding:2px 8px;border-radius:8px;">В наличии</span>';

                const priceInfo = pp > 0
                    ? 'Пачка: ' + pp + ' ₽/' + pw + 'г (' + pricePerGram.toFixed(1) + ' ₽/г) • На сумму: <strong style="color:#e2e8f0;">' + stockValue.toLocaleString('ru-RU') + ' ₽</strong>'
                    : 'Цена пачки не указана';

                return (
                    '<article class="card" style="' + (isLow ? 'border-color:rgba(239,68,68,0.45);' : '') + '">' +
                        '<div class="flex items-center justify-between gap-2 mb-2">' +
                            '<div style="min-width:0;"><strong style="color:#ffffff;font-size:15px;">' + esc(t.brand) + '</strong> — <span style="color:#e2e8f0;">' + esc(t.taste) + '</span></div>' +
                            '<div class="flex items-center gap-1 shrink-0">' +
                                statusBadge +
                                '<button type="button" class="wh-del-btn" data-id="' + esc(t.id) + '" style="background:rgba(127,29,29,0.35);color:#fca5a5;padding:3px 8px;font-size:12px;border-radius:8px;">✕</button>' +
                            '</div>' +
                        '</div>' +
                        '<div class="flex items-center justify-between gap-2" style="margin-top:6px;">' +
                            '<button type="button" class="wh-edit-g" data-id="' + esc(t.id) + '" style="background:#1e293b;color:#F59E0B;border:1px solid #334155;padding:5px 10px;font-size:13px;font-weight:700;border-radius:10px;">' +
                                '⚖️ ' + g + ' г <span style="color:#94a3b8;font-size:11px;font-weight:400;">✎</span>' +
                            '</button>' +
                            '<span style="font-size:11px;color:#94a3b8;text-align:right;">' + priceInfo + '</span>' +
                        '</div>' +
                    '</article>'
                );
            }).join('');
            listEl.querySelectorAll('.wh-edit-g').forEach(btn => {
                btn.addEventListener('click', () => {
                    window.VenueAPI.requireAdmin(async () => {
                        const w = window.VenueAPI.getWarehouse();
                        const item = w.tobacco.find(x => String(x.id) === String(btn.dataset.id));
                        if (!item) return;
                        const nextG = await window.UI.prompt('✏️ Остаток в граммах', item.brand + ' — ' + item.taste, item.grams);
                        if (nextG === null) return;
                        item.grams = Math.max(0, parseInt(nextG, 10) || 0);
                        window.VenueAPI.saveWarehouse(w);
                        window.renderWarehouseTab(container);
                    });
                });
            });

            listEl.querySelectorAll('.wh-del-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    window.VenueAPI.requireAdmin(async () => {
                        if (window.UI && window.UI.confirm) {
                            const ok = await window.UI.confirm('🗑 Удалить со склада?', 'Позиция будет полностью удалена со склада заведения.', 'Удалить', true);
                            if (!ok) return;
                        }
                        const w = window.VenueAPI.getWarehouse();
                        w.tobacco = w.tobacco.filter(x => String(x.id) !== String(btn.dataset.id));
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
                    '<span style="font-size:13px;color:#cbd5e1;">Остаток: <strong style="color:#F59E0B;font-size:16px;">' + (Number(c.coals) || 0) + ' шт.</strong> (' + coalUnit + ' ₽/шт)</span>' +
                    '<button type="button" id="wh-add-coal-box" style="background:#1e293b;color:#F59E0B;border:1px solid rgba(245,158,11,0.35);padding:6px 10px;font-size:12px;">+72 шт.</button>' +
                '</div>' +
                '<div class="flex gap-2 mb-2">' +
                    '<div class="flex-1"><div style="font-size:11px;color:#94a3b8;margin-bottom:3px;">Количество (шт.)</div><input type="number" id="wh-set-coals" value="' + (Number(c.coals) || 0) + '"></div>' +
                    '<div class="flex-1"><div style="font-size:11px;color:#94a3b8;margin-bottom:3px;">Цена пачки (₽)</div><input type="number" id="wh-price-coals" value="' + (Number(c.coalPackPrice) || 0) + '"></div>' +
                '</div>' +
                '<button type="button" id="wh-save-coals" class="w-full" style="background:#F59E0B;color:#0B0F19;font-weight:700;padding:8px;">Сохранить уголь</button>' +
            '</section>' +

            '<section class="card">' +
                '<h3>🥢 Одноразовые мундштуки (100 шт.)</h3>' +
                '<div class="flex items-center justify-between mb-3">' +
                    '<span style="font-size:13px;color:#cbd5e1;">Остаток: <strong style="color:#38bdf8;font-size:16px;">' + (Number(c.mouthpieces) || 0) + ' шт.</strong> (' + mpUnit + ' ₽/шт)</span>' +
                    '<button type="button" id="wh-add-mp-pack" style="background:#1e293b;color:#38bdf8;border:1px solid #334155;padding:6px 10px;font-size:12px;">+100 шт.</button>' +
                '</div>' +
                '<div class="flex gap-2 mb-2">' +
                    '<div class="flex-1"><div style="font-size:11px;color:#94a3b8;margin-bottom:3px;">Количество (шт.)</div><input type="number" id="wh-set-mp" value="' + (Number(c.mouthpieces) || 0) + '"></div>' +
                    '<div class="flex-1"><div style="font-size:11px;color:#94a3b8;margin-bottom:3px;">Цена упаковки (₽)</div><input type="number" id="wh-price-mp" value="' + (Number(c.mpPackPrice) || 0) + '"></div>' +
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
