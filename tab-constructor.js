window.renderConstructorTab = function (container) {
    const AUTOSAVE_KEY = 'hookah_constructor_autosave';
    const db = window.StorageAPI.load();
    let draft = window.StorageAPI.consumeDraftMix();
    if (!draft) {
        try {
            draft = JSON.parse(localStorage.getItem(AUTOSAVE_KEY) || 'null');
        } catch (e) {
            draft = null;
        }
    }
    const isVenue = window.SettingsUI && window.SettingsUI.get().mode === 'venue';
    const defaultBowlW = (isVenue && window.VenueAPI && window.VenueAPI.load().defaultBowlWeight) || 18;
    let venueBlockHtml = '';

    if (isVenue && window.VenueAPI) {
        const vDb = window.VenueAPI.load();
        const tableOpts = '<option value=""> Выберите стол </option>' +
            vDb.tables.map(t => '<option value="' + t.id + '">' + t.name + (t.status === 'busy' ? ' (занят)' : '') + '</option>').join('');
        const masterOpts = vDb.masters.map(m =>
            '<option value="' + m.name + '"' + (m.active ? ' selected' : '') + '>' + m.name + '</option>'
        ).join('');

        venueBlockHtml =
            '<section class="card" style="border-color:rgba(245,158,11,0.45);">' +
                '<h3>🏢 Заказ и списание со склада</h3>' +
                '<div class="flex gap-2 mb-2">' +
                    '<div class="flex-1"><div style="font-size:11px;color:#94a3b8;margin-bottom:3px;">Вес чаши (г)</div><input type="number" id="v-bowl-weight" value="' + defaultBowlW + '" min="8" max="40"></div>' +
                    '<div class="flex-1"><div style="font-size:11px;color:#94a3b8;margin-bottom:3px;">Угли (шт.)</div><input type="number" id="v-coals-used" value="3" min="1" max="8"></div>' +
                    '<div class="flex-1"><div style="font-size:11px;color:#94a3b8;margin-bottom:3px;">Цена (₽)</div><input type="number" id="v-order-price" value="' + vDb.defaultPrice + '"></div>' +
                '</div>' +
                '<div class="flex gap-2 mb-2">' +
                    '<div class="flex-1"><div style="font-size:11px;color:#94a3b8;margin-bottom:3px;">Стол</div><select id="v-order-table">' + tableOpts + '</select></div>' +
                    '<div class="flex-1"><div style="font-size:11px;color:#94a3b8;margin-bottom:3px;">Мастер</div><select id="v-order-master">' + masterOpts + '</select></div>' +
                '</div>' +
                '<div><div style="font-size:11px;color:#94a3b8;margin-bottom:3px;">Гостей за столом</div><input type="number" id="v-order-guests" value="2" min="1" max="20"></div>' +
            '</section>';
    }   
	else if (window.CloudAPI && window.CloudAPI.getSession()) {
        venueBlockHtml =
            '<label class="card flex items-center justify-between" style="cursor:pointer;border-color:rgba(56,189,248,0.35);">' +
                '<div>' +
                    '<div style="font-size:14px;font-weight:700;color:#38bdf8;">👥 Поделиться в Тусовке</div>' +
                    '<div style="font-size:11px;color:#94a3b8;">Опубликовать забивку в ленте друзей</div>' +
                '</div>' +
                '<input type="checkbox" id="share-friends-chk" checked style="width:20px !important;height:20px !important;accent-color:#F59E0B;">' +
            '</label>';
    }


    const garageHookahs = (db.garage.hookahs || []).map(h => h.name);
    const allHookahs = [...new Set([...garageHookahs, ...window.DEFAULT_SETUP.hookahs])];
    const garageBowls = (db.garage.bowls || []).map(b => b.name);
    const allBowls = [...new Set([...garageBowls, ...window.DEFAULT_SETUP.bowls])];
    const SLICE_COLORS = ['#fb923c', '#38bdf8', '#10b981', '#a855f7', '#f43f5e'];

    let selectedVerdict = 'Топ';

    function renderSliderRow(id, label, defaultVal) {
        return (
            '<div class="flex items-center gap-2.5">' +
                '<label for="' + id + '" class="text-xs font-semibold text-slate-300 w-20 shrink-0">' + label + ':</label>' +
                '<input type="range" id="' + id + '" min="1" max="5" step="1" value="' + defaultVal + '" class="flex-1">' +
                '<span id="' + id + '-val" class="w-6 text-right font-bold text-amber-400 text-sm">' + defaultVal + '</span>' +
            '</div>'
        );
    }

    const hookahsOptions = allHookahs.map(h => '<option value="' + h + '">' + h + '</option>').join('');
    const bowlsOptions = allBowls.map(b => '<option value="' + b + '">' + b + '</option>').join('');
    const packingOptions = window.DEFAULT_SETUP.packing.map(p => '<option value="' + p + '">' + p + '</option>').join('');
    const heatOptions = window.DEFAULT_SETUP.heatControllers.map(hc => '<option value="' + hc + '">' + hc + '</option>').join('');
    const coalsOptions = window.DEFAULT_SETUP.coals.map(c => '<option value="' + c + '"' + (c === '3×25 мм' ? ' selected' : '') + '>' + c + '</option>').join('');

    container.innerHTML =
			'<div class="flex items-center justify-between mb-3 px-1">' +
				'<h2 style="margin:0;font-size:20px;font-weight:700;">Конструктор забивки</h2>' +
				'<button type="button" id="clear-draft-btn" style="background:#1e293b;color:#94a3b8;border:1px solid #334155;padding:5px 10px;border-radius:10px;font-size:12px;">🗑 Очистить</button>' +
			'</div>' +

			'<div id="history-warning" class="hidden mb-3"></div>' +

			'<section class="card">' +
				'<div class="flex items-center justify-between mb-3">' +
					'<div>' +
						'<h3 style="margin:0;">1. Состав микса</h3>' +
						'<span class="text-xs text-slate-400" id="mix-count-label">1 / 5 вкусов</span>' +
					'</div>' +
					'<div class="flex items-center gap-2">' +
						'<div id="mix-donut" style="width:32px;height:32px;border-radius:50%;background:conic-gradient(#F59E0B 0% 100%, #1e293b 100% 100%);display:flex;align-items:center;justify-content:center;flex-shrink:0;">' +
							'<div style="width:18px;height:18px;border-radius:50%;background:#0f172a;"></div>' +
						'</div>' +
						'<span id="total-badge" class="bg-emerald-600 text-white text-xs font-bold px-3 py-1 rounded-full">100%</span>' +
					'</div>' +
				'</div>' +
				'<div id="mix-container"></div>' +
				'<div id="bowl-visualizer" class="mt-3"></div>' +
				'<button type="button" id="add-taste-btn" class="w-full mt-3"> + Добавить вкус</button>' +
			'</section>' +
			'<section class="card">' +
				'<div class="flex items-center justify-between mb-3">' +
					'<h3 class="text-base font-bold text-amber-400" style="margin:0;">2. Сетап</h3>' +
					'<button type="button" id="open-setup-guide" style="background:#1e293b;color:#38bdf8;border:1px solid #334155;padding:4px 10px;border-radius:10px;font-size:11px;font-weight:700;">❓ Шпаргалка</button>' +
				'</div>' +
				'<div class="space-y-2.5">' +
					'<div class="flex items-center gap-2"><label class="text-xs font-semibold text-slate-300 w-20 shrink-0">Кальян:</label><select id="setup-hookah" class="flex-1 px-3 py-2 text-sm">' + hookahsOptions + '</select></div>' +
					'<div class="flex items-center gap-2"><label class="text-xs font-semibold text-slate-300 w-20 shrink-0">Чаша:</label><select id="setup-bowl" class="flex-1 px-3 py-2 text-sm">' + bowlsOptions + '</select></div>' +
					'<div class="flex items-center gap-2"><label class="text-xs font-semibold text-slate-300 w-20 shrink-0">Забивка:</label><select id="setup-packing" class="flex-1 px-3 py-2 text-sm">' + packingOptions + '</select></div>' +
					'<div class="flex items-center gap-2"><label class="text-xs font-semibold text-slate-300 w-20 shrink-0">Грелка:</label><select id="setup-heat" class="flex-1 px-3 py-2 text-sm">' + heatOptions + '</select></div>' +
					'<div class="flex items-center gap-2"><label class="text-xs font-semibold text-slate-300 w-20 shrink-0">Угли:</label><select id="setup-coals" class="flex-1 px-3 py-2 text-sm">' + coalsOptions + '</select></div>' +
				'</div>' +
			'</section>' +
        '<section class="card">' +
            '<h3 class="text-base font-bold text-amber-400 mb-3">3. Оценка и вердикт</h3>' +
            '<div class="space-y-3 mb-4">' +
                renderSliderRow('rate-overall', 'Рейтинг ★', 5) +
                renderSliderRow('rate-strength', 'Крепость', 3) +
                renderSliderRow('rate-smoke', 'Дымность', 4) +
                renderSliderRow('rate-flavor', 'Вкус', 5) +
            '</div>' +
			'<div class="grid grid-cols-3 gap-2 mb-3" id="verdict-group">' +
				'<button type="button" data-verdict="Топ" class="verdict-btn py-2.5 rounded-xl text-sm font-bold bg-amber-500 text-slate-950">🔥 Топ</button>' +
				'<button type="button" data-verdict="Доделать" class="verdict-btn py-2.5 rounded-xl text-sm font-bold bg-slate-800 text-slate-300 border border-slate-700">🛠 Доделать</button>' +
				'<button type="button" data-verdict="Бан" class="verdict-btn py-2.5 rounded-xl text-sm font-bold bg-slate-800 text-slate-300 border border-slate-700">⛔ Бан</button>' +
			'</div>' +
            '<textarea id="mix-note" rows="2" class="w-full p-3 text-sm" placeholder="Заметка: как грел, сколько углей снимал, что добавить..."></textarea>' +
        '</section>' +
        venueBlockHtml +
        '<button type="button" id="save-mix-btn" class="w-full py-3.5 text-base shadow-lg">💾 Сохранить забивку</button>';
    const mixContainer = document.getElementById('mix-container');
    const addTasteBtn = document.getElementById('add-taste-btn');
    const totalBadge = document.getElementById('total-badge');
    const mixCountLabel = document.getElementById('mix-count-label');
    const warningBox = document.getElementById('history-warning');
	
	const guideBtn = document.getElementById('open-setup-guide');
		if (guideBtn && window.SetupGuideUI) {
			guideBtn.addEventListener('click', () => window.SetupGuideUI.open('packing'));
		}
	
	const vGuestsInp = document.getElementById('v-order-guests');
	const vPriceInp = document.getElementById('v-order-price');
	if (vGuestsInp && vPriceInp && window.VenueAPI && window.VenueAPI.getPriceForGuests) {
		vPriceInp.value = window.VenueAPI.getPriceForGuests(vGuestsInp.value);
		vGuestsInp.addEventListener('input', () => {
			vPriceInp.value = window.VenueAPI.getPriceForGuests(vGuestsInp.value);
		});
	}

    ['rate-overall', 'rate-strength', 'rate-smoke', 'rate-flavor'].forEach(id => {
        const input = document.getElementById(id);
        const valSpan = document.getElementById(id + '-val');
        input.addEventListener('input', () => {
            valSpan.textContent = input.value;
        });
    });

    document.querySelectorAll('.verdict-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            selectedVerdict = btn.dataset.verdict;
            document.querySelectorAll('.verdict-btn').forEach(b => {
                b.className = 'verdict-btn py-2.5 rounded-xl text-sm font-bold bg-slate-800 text-slate-300 border border-slate-700';
            });
            btn.className = 'verdict-btn py-2.5 rounded-xl text-sm font-bold bg-amber-500 text-slate-950';
        });
    });

    function addMixRow(defaultPercent, isFirst) {
        const currentCount = mixContainer.querySelectorAll('.mix-item').length;
        if (currentCount >= 5) return;

        const row = document.createElement('div');
        row.className = 'mix-item';

        const fullCatalog = window.StorageAPI ? window.StorageAPI.getFullCatalog() : window.TOBACCO_CATALOG;
        const brandsHtml = Object.keys(fullCatalog)
            .map(b => '<option value="' + b + '">' + b + '</option>')
            .join('') + '<option value="__new_brand__">➕ Новый бренд...</option>';

		const removeHtml = '<button type="button" class="mix-remove shrink-0">✕</button>';

        row.innerHTML =
            '<div class="flex items-center gap-2 mb-2">' +
                '<span class="mix-dot" style="width:10px;height:10px;border-radius:50%;background:#F59E0B;flex-shrink:0;"></span>' +
				'<select class="mix-brand flex-1 min-w-0 px-2.5 py-2 text-sm">' +
                    '<option value="">Бренд...</option>' + brandsHtml +
                '</select>' +
                '<div class="flex-1 min-w-0">' +
                    '<select class="mix-taste w-full px-2.5 py-2 text-sm">' +
                        '<option value="">Вкус...</option>' +
                    '</select>' +
                    '<input type="text" class="mix-custom hidden w-full px-2.5 py-2 text-sm border-amber-500" placeholder="Свой вкус...">' +
                '</div>' +
                removeHtml +
            '</div>' +
            '<div class="flex items-center gap-3">' +
                '<input type="range" class="mix-range flex-1" min="5" max="100" step="5" value="' + defaultPercent + '">' +
                '<span class="mix-percent w-11 text-right font-bold text-amber-400 text-sm shrink-0">' + defaultPercent + '%</span>' +
            '</div>';

        const brandSelect = row.querySelector('.mix-brand');
        const tasteSelect = row.querySelector('.mix-taste');
        const customInput = row.querySelector('.mix-custom');
        const rangeInput = row.querySelector('.mix-range');
        const percentSpan = row.querySelector('.mix-percent');

        brandSelect.addEventListener('change', async () => {
            if (brandSelect.value === '__new_brand__') {
                const newB = window.UI && window.UI.prompt
                    ? await window.UI.prompt('🏷 Новый бренд табака', 'Введите название бренда:')
                    : prompt('Введите название нового бренда:');
                if (newB && newB.trim()) {
                    const cleanB = newB.trim();
                    const opt = document.createElement('option');
                    opt.value = cleanB;
                    opt.textContent = cleanB;
                    brandSelect.insertBefore(opt, brandSelect.lastElementChild);
                    brandSelect.value = cleanB;
                } else {
                    brandSelect.value = '';
                }
            }

            const brand = brandSelect.value;
            customInput.value = '';
            customInput.classList.add('hidden');
            tasteSelect.classList.remove('hidden');

            tasteSelect.innerHTML = '<option value="">Вкус...</option>';
            const cat = window.StorageAPI ? window.StorageAPI.getFullCatalog() : window.TOBACCO_CATALOG;
            if (cat[brand]) {
                cat[brand].forEach(t => {
                    const opt = document.createElement('option');
                    opt.value = t;
                    opt.textContent = t;
                    tasteSelect.appendChild(opt);
                });
            }
            const customOpt = document.createElement('option');
            customOpt.value = 'custom_input';
            customOpt.textContent = '✎ Свой вариант...';
            tasteSelect.appendChild(customOpt);
            if (brand && (!cat[brand] || cat[brand].length === 0)) {
                tasteSelect.value = 'custom_input';
                tasteSelect.dispatchEvent(new Event('change'));
            }
            runHistoryCheck();
			updateBowlVisualizer();
        });

        tasteSelect.addEventListener('change', () => {
            if (tasteSelect.value === 'custom_input') {
                tasteSelect.classList.add('hidden');
                customInput.classList.remove('hidden');
                customInput.focus();
            }
            runHistoryCheck();
			updateBowlVisualizer();
        });

        customInput.addEventListener('input', runHistoryCheck);

        rangeInput.addEventListener('input', () => {
            percentSpan.textContent = rangeInput.value + '%';
            recalcTotal();
        });

        const removeBtn = row.querySelector('.mix-remove');
        if (removeBtn) {
            removeBtn.addEventListener('click', () => {
                row.remove();
                recalcTotal();
                runHistoryCheck();
				updateBowlVisualizer();
            });
        }

        mixContainer.appendChild(row);
        recalcTotal();
    }

    function recalcTotal() {
        const rows = mixContainer.querySelectorAll('.mix-item');
        const donut = document.getElementById('mix-donut');
        let sum = 0;
        let currentDeg = 0;
        const stops = [];

        rows.forEach((r, idx) => {
            const val = parseInt(r.querySelector('.mix-range').value, 10) || 0;
			
            const bowlInp = document.getElementById('v-bowl-weight');
            const bowlW = bowlInp ? (parseFloat(bowlInp.value) || defaultBowlW) : defaultBowlW;
            const valLabel = r.querySelector('.mix-val');
            if (valLabel) {
                if (isVenue) {
                    const grams = Math.round(((bowlW * val) / 100) * 10) / 10;
                    valLabel.textContent = val + '% • ' + grams + 'г';
                } else {
                    valLabel.textContent = val + '%';
                }
            }

            const color = SLICE_COLORS[idx % SLICE_COLORS.length];
            const dot = r.querySelector('.mix-dot');
            if (dot) dot.style.background = color;

            sum += val;
            const slice = Math.min(val, Math.max(0, 100 - currentDeg));
            if (slice > 0) {
                stops.push(color + ' ' + currentDeg + '% ' + (currentDeg + slice) + '%');
                currentDeg += slice;
            }
        });

        if (currentDeg < 100) {
            stops.push('#1e293b ' + currentDeg + '% 100%');
        }
        if (donut) {
            donut.style.background = 'conic-gradient(' + stops.join(', ') + ')';
        }

        totalBadge.textContent = sum + '%';
        if (sum === 100) {
            totalBadge.className = 'bg-emerald-600 text-white text-xs font-bold px-3 py-1 rounded-full';
        } else if (sum < 100) {
            totalBadge.className = 'bg-amber-500 text-slate-950 text-xs font-bold px-3 py-1 rounded-full';
        } else {
            totalBadge.className = 'bg-red-600 text-white text-xs font-bold px-3 py-1 rounded-full';
        }

        mixCountLabel.textContent = rows.length + ' / 5 вкусов';
        rows.forEach(r => {
            const rem = r.querySelector('.mix-remove');
            if (rem) rem.classList.toggle('hidden', rows.length <= 1);
        });
        addTasteBtn.disabled = rows.length >= 5;
        addTasteBtn.style.opacity = rows.length >= 5 ? '0.4' : '1';
        updateBowlVisualizer();
    }

    function getTasteColorAndTag(taste) {
        const t = (taste || '').toLowerCase();
        if (/(mint|ice|supernova|frost|arctic|moroz|мят|лед|холод|хвоя|пихта|needls|experimint)/.test(t)) {
            return { color: '#38bdf8', prof: 'fresh', label: '❄️ Свежесть' };
        }
        if (/(lemon|lime|grapefruit|orange|sour|pomelo|pineapple|kiwi|passion|maracuja|currant|лимон|лайм|грейп|ананас|киви|маракуй|смородин)/.test(t)) {
            return { color: '#a3e635', prof: 'sour', label: '🍋 Кислинка' };
        }
        if (/(vanilla|cream|caramel|chocolate|waffle|cheesecake|cookie|pie|cola|tea|coffee|bacon|corn|ваниль|крем|карамел|шоколад|вафл|чизкейк|пирог|кола|чай|кофе)/.test(t)) {
            return { color: '#f59e0b', prof: 'dessert', label: '🍰 Десерт' };
        }
        return { color: '#fb7185', prof: 'sweet', label: '🍓 Сладость' };
    }

    function updateBowlVisualizer() {
        const box = document.getElementById('bowl-visualizer');
        if (!box) return;

        const rows = Array.from(mixContainer.querySelectorAll('.mix-item'));
        const items = [];
        let total = 0;

        rows.forEach((r, idx) => {
            const brand = (r.querySelector('.mix-brand') || {}).value || '';
            const tasteSel = r.querySelector('.mix-taste');
            const customInp = r.querySelector('.mix-custom');
            const taste = (tasteSel && tasteSel.value === 'custom_input')
                ? (customInp ? customInp.value.trim() : '')
                : (tasteSel ? tasteSel.value : '');
            const pct = parseInt((r.querySelector('.mix-range') || {}).value, 10) || 0;
            const sliceColor = SLICE_COLORS[idx % SLICE_COLORS.length];
            if (pct > 0 && (brand || taste)) {
                total += pct;
                items.push({ brand, taste, pct, color: sliceColor, meta: getTasteColorAndTag(taste) });
            }
        });

        const isReady = total === 100 && items.length > 0;
        const isOver = total > 100;

        // Строим слои внутри крупной современной чаши снизу вверх (цвета строго совпадают с точками вкусов)
        const bowlTopY = 26;
        const bowlH = 44;
        let currentBottom = bowlTopY + bowlH;
        const clampedTotal = Math.min(100, total);
        let layersSvg = '';

        items.forEach(it => {
            const layerH = Math.max(2, (it.pct / 100) * bowlH);
            const y = currentBottom - layerH;
            currentBottom = y;
            layersSvg +=
                '<rect x="18" y="' + y.toFixed(1) + '" width="104" height="' + layerH.toFixed(1) + '" ' +
                    'fill="' + it.color + '" fill-opacity="0.85" ' +
                    'style="transition:all 0.25s ease;"/>';
        });

        // Дымок в цвет выбранной темы (var(--accent)), появляется при 100%
        const smokeSvg = isReady
            ? '<g style="color:var(--accent, #F59E0B);">' +
                  '<path class="ach-anim-smoke" d="M48 21c0-6 7-6 7-14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>' +
                  '<path class="ach-anim-smoke" style="animation-delay:0.6s;" d="M70 22c0-6 7-6 7-15" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>' +
                  '<path class="ach-anim-smoke" style="animation-delay:1.2s;" d="M92 21c0-6 7-6 7-14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>' +
              '</g>'
            : '';

        let hintText = items.length === 0
            ? 'Выбери бренд и вкус выше, чтобы наполнить чашу'
            : 'Двигай ползунки, чтобы заполнить чашу до 100%';

        if (isOver) {
            hintText = '⚠️ Перебор: сейчас ' + total + '% (убавь лишние ' + (total - 100) + '%)';
        } else if (items.length > 0) {
            const profs = new Set(items.map(i => i.meta.prof));
            const hasFresh = items.find(i => i.meta.prof === 'fresh');
            if (isReady) {
                if (hasFresh && hasFresh.pct >= 30) {
                    hintText = '❄️ Мощный ледяной микс (' + hasFresh.pct + '% свежести) — бодрит с первой затяжки';
                } else if (profs.has('sour') && profs.has('sweet')) {
                    hintText = '🔥 Идеальный баланс: яркая кислинка + ягодно-фруктовая сладость';
                } else if (profs.has('dessert') && !profs.has('sour') && !hasFresh) {
                    hintText = '🍰 Насыщенный десерт — можно добавить 10% цитруса или мяты для лёгкости';
                } else if (hasFresh) {
                    hintText = '✨ Отличная пропорция: яркая основа и ' + hasFresh.pct + '% освежающего холодка';
                } else {
                    hintText = '💨 Чаша готова к забивке! Отличное сочетание вкусов';
                }
            } else {
                hintText = 'Осталось добавить ещё ' + (100 - total) + '% до полной чаши';
            }
        }

        const esc = window.UI ? window.UI.esc : (s => String(s || ''));
        const legendHtml = items.map(it =>
            '<span style="display:inline-flex;align-items:center;gap:5px;font-size:11px;color:#e2e8f0;background:#0f172a;border:1px solid #1e293b;padding:3px 9px;border-radius:999px;">' +
                '<span style="width:8px;height:8px;border-radius:50%;background:' + it.color + ';flex-shrink:0;"></span>' +
                esc(it.taste || it.brand || 'Вкус') + ' <strong>' + it.pct + '%</strong>' +
            '</span>'
        ).join('');

        const strokeCol = isReady ? 'var(--accent, #F59E0B)' : '#64748b';

        box.innerHTML =
            '<div style="background:#0B0F19;border:1px solid ' + (isReady ? 'var(--accent, #F59E0B)' : '#1e293b') + ';border-radius:14px;padding:12px 14px;transition:border-color 0.25s;">' +
                '<div class="flex items-center gap-4">' +
                    '<svg viewBox="0 0 140 92" width="132" height="86" fill="none" style="flex-shrink:0;">' +
                        '<defs>' +
                            '<clipPath id="bowl-modern-clip">' +
                                '<path d="M22 27 H118 L108 62 Q105 69 94 70 H46 Q35 69 32 62 Z"/>' +
                            '</clipPath>' +
                        '</defs>' +
                        smokeSvg +
                        '<g clip-path="url(#bowl-modern-clip)">' +
                            layersSvg +
                        '</g>' +
                        '<rect x="19" y="25" width="102" height="4.5" rx="2.2" fill="#0B0F19" stroke="' + strokeCol + '" stroke-width="2"/>' +
                        '<path d="M22 29.5 L32 62 Q35 69 46 70 H94 Q105 69 108 62 L118 29.5" stroke="' + strokeCol + '" stroke-width="2.3" stroke-linejoin="round"/>' +
                        '<path d="M58 70 L55 83 H85 L82 70" stroke="' + strokeCol + '" stroke-width="2.2" stroke-linejoin="round"/>' +
                        '<path d="M51 83 H89" stroke="' + strokeCol + '" stroke-width="2.5" stroke-linecap="round"/>' +
                        '<text x="70" y="53" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800" style="text-shadow:0 1px 4px rgba(0,0,0,0.95);">' + clampedTotal + '%</text>' +
                    '</svg>' +
                    '<div class="flex-1 min-w-0" style="padding-left:4px;">' +
                        '<div style="font-size:12px;font-weight:700;color:' + (isReady ? 'var(--accent, #F59E0B)' : '#e2e8f0') + ';margin-bottom:8px;line-height:1.35;">' + hintText + '</div>' +
                        '<div style="display:flex;flex-wrap:wrap;gap:5px;">' + legendHtml + '</div>' +
                    '</div>' +
                '</div>' +
            '</div>';
    }

    function collectMixItems() {
        const items = [];
        mixContainer.querySelectorAll('.mix-item').forEach(row => {
            const brand = row.querySelector('.mix-brand').value;
            const tasteSel = row.querySelector('.mix-taste');
            const customInp = row.querySelector('.mix-custom');
            const taste = tasteSel.value === 'custom_input' ? customInp.value.trim() : tasteSel.value;
            const percent = parseInt(row.querySelector('.mix-range').value, 10) || 0;

            if (brand && taste) {
                items.push({ brand: brand, taste: taste, percent: percent });
            }
        });
        return items;
    }

    function runHistoryCheck() {
        const items = collectMixItems();
        const tastes = items.map(i => i.taste);
        const bowl = document.getElementById('setup-bowl').value;
        const warnings = window.StorageAPI.checkBadHistory(tastes, bowl);

        if (warnings.length > 0) {
            warningBox.innerHTML = '<strong>⚠️ Внимание (история 1–2★):</strong><br>' + warnings.join('<br>');
            warningBox.classList.remove('hidden');
        } else {
            warningBox.classList.add('hidden');
        }
    }

    document.getElementById('setup-bowl').addEventListener('change', runHistoryCheck);

    addTasteBtn.addEventListener('click', () => {
        const rows = mixContainer.querySelectorAll('.mix-item');
        let currentSum = 0;
        rows.forEach(r => {
            currentSum += parseInt(r.querySelector('.mix-range').value, 10) || 0;
        });
        const remainder = Math.max(5, Math.min(100 - currentSum, 50));
        addMixRow(remainder, false);
    });

    if (draft && Array.isArray(draft.mix) && draft.mix.length > 0) {
        draft.mix.forEach((item, idx) => {
            addMixRow(item.percent || 50, idx === 0);
            const rows = mixContainer.querySelectorAll('.mix-item');
            const lastRow = rows[rows.length - 1];
            const brandSel = lastRow.querySelector('.mix-brand');
            const tasteSel = lastRow.querySelector('.mix-taste');
            const customInp = lastRow.querySelector('.mix-custom');

            const fullCat = window.StorageAPI ? window.StorageAPI.getFullCatalog() : window.TOBACCO_CATALOG;
            if (!fullCat[item.brand]) {
                const opt = document.createElement('option');
                opt.value = item.brand;
                opt.textContent = item.brand;
                brandSel.appendChild(opt);
            }
            brandSel.value = item.brand;
            brandSel.dispatchEvent(new Event('change'));

            const catalogTastes = fullCat[item.brand] || [];
			
            if (!item.taste) {
                tasteSel.value = '';
            } else if (catalogTastes.includes(item.taste)) {
                tasteSel.value = item.taste;
            } else {
                tasteSel.value = 'custom_input';
                tasteSel.dispatchEvent(new Event('change'));
                customInp.value = item.taste;
            }
        });
        recalcTotal();
    } else {
        addMixRow(100, true);
    }
	
    if (draft) {
        if (draft.setup) {
            if (draft.setup.hookah) document.getElementById('setup-hookah').value = draft.setup.hookah;
            if (draft.setup.bowl) document.getElementById('setup-bowl').value = draft.setup.bowl;
            if (draft.setup.packing) document.getElementById('setup-packing').value = draft.setup.packing;
            if (draft.setup.heat) document.getElementById('setup-heat').value = draft.setup.heat;
            if (draft.setup.coals) document.getElementById('setup-coals').value = draft.setup.coals;
        }
        if (draft.ratings) {
            ['overall', 'strength', 'smoke', 'flavor'].forEach(k => {
                const el = document.getElementById('rate-' + k);
                const valEl = document.getElementById('rate-' + k + '-val');
                if (el && draft.ratings[k]) {
                    el.value = draft.ratings[k];
                    if (valEl) valEl.textContent = draft.ratings[k];
                }
            });
        }
        if (draft.verdict) {
            selectedVerdict = draft.verdict;
            document.querySelectorAll('.verdict-btn').forEach(b => {
                b.className = (b.dataset.verdict === selectedVerdict)
                    ? 'verdict-btn py-2.5 rounded-xl text-sm font-bold bg-amber-500 text-slate-950'
                    : 'verdict-btn py-2.5 rounded-xl text-sm font-bold bg-slate-800 text-slate-300 border border-slate-700';
            });
        }
        if (draft.note) {
            document.getElementById('mix-note').value = draft.note;
        }
        const shareEl = document.getElementById('share-friends-chk');
        if (shareEl && typeof draft.shareToFeed === 'boolean') {
            shareEl.checked = draft.shareToFeed;
        }
    }

    function saveAutoDraft() {
        const hookahEl = document.getElementById('setup-hookah');
        if (!hookahEl) return;
        const mix = [];
        mixContainer.querySelectorAll('.mix-item').forEach(r => {
            const brand = r.querySelector('.mix-brand').value;
            const tasteSel = r.querySelector('.mix-taste');
            const customInp = r.querySelector('.mix-custom');
            const taste = tasteSel.value === 'custom_input' ? customInp.value.trim() : tasteSel.value;
            const percent = parseInt(r.querySelector('.mix-range').value, 10) || 0;
            mix.push({ brand, taste, percent });
        });

        const shareEl = document.getElementById('share-friends-chk');
        const state = {
            mix: mix,
            setup: {
                hookah: document.getElementById('setup-hookah').value,
                bowl: document.getElementById('setup-bowl').value,
                packing: document.getElementById('setup-packing').value,
                heat: document.getElementById('setup-heat').value,
                coals: document.getElementById('setup-coals').value
            },
            ratings: {
                overall: parseInt(document.getElementById('rate-overall').value, 10) || 5,
                strength: parseInt(document.getElementById('rate-strength').value, 10) || 3,
                smoke: parseInt(document.getElementById('rate-smoke').value, 10) || 4,
                flavor: parseInt(document.getElementById('rate-flavor').value, 10) || 5
            },
            verdict: selectedVerdict,
            note: document.getElementById('mix-note').value,
            shareToFeed: shareEl ? shareEl.checked : true
        };
        localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(state));
    }

    container.addEventListener('input', saveAutoDraft);
    container.addEventListener('change', saveAutoDraft);
    container.addEventListener('click', (e) => {
        if (e.target.closest('.verdict-btn, .mix-remove, #add-taste-btn')) {
            setTimeout(saveAutoDraft, 0);
        }
    });

    document.getElementById('clear-draft-btn').addEventListener('click', () => {
        localStorage.removeItem(AUTOSAVE_KEY);
        if (window.UI) window.UI.toast('🧹 Форма очищена');
        window.renderConstructorTab(container);
    });

    document.getElementById('save-mix-btn').addEventListener('click', () => {
        const rows = mixContainer.querySelectorAll('.mix-item');
        const mixItems = [];
        let totalPercent = 0;

        rows.forEach(r => {
            const brand = r.querySelector('.mix-brand').value;
            const tasteSel = r.querySelector('.mix-taste');
            const customInp = r.querySelector('.mix-custom');
            const taste = tasteSel.value === 'custom_input' ? customInp.value.trim() : tasteSel.value;
            const percent = parseInt(r.querySelector('.mix-range').value, 10) || 0;

            if (brand && taste && percent > 0) {
                mixItems.push({ brand, taste, percent });
                totalPercent += percent;
            }
        });

        if (mixItems.length === 0) {
            window.UI.toast('Добавь хотя бы один вкус!', true);
            return;
        }
        if (window.StorageAPI) {
            mixItems.forEach(m => window.StorageAPI.rememberCustomTobacco(m.brand, m.taste));
        }

        if (totalPercent !== 100) {
            window.UI.toast('Сумма процентов должна быть ровно 100% (сейчас ' + totalPercent + '%)', true);
            return;
        }

        if (isVenue && window.VenueAPI) {
            const selectedTable = document.getElementById('v-order-table').value;
            if (!selectedTable) {
                window.UI.toast('⚠️ Выберите стол для забивки!', true);
                return;
            }
        }

        const entry = {
            mix: mixItems,
            setup: {
                hookah: document.getElementById('setup-hookah').value,
                bowl: document.getElementById('setup-bowl').value,
                packing: document.getElementById('setup-packing').value,
                heat: document.getElementById('setup-heat').value,
                coals: document.getElementById('setup-coals').value
            },
            ratings: {
                overall: parseInt(document.getElementById('rate-overall').value, 10) || 5,
                strength: parseInt(document.getElementById('rate-strength').value, 10) || 3,
                smoke: parseInt(document.getElementById('rate-smoke').value, 10) || 3,
                flavor: parseInt(document.getElementById('rate-flavor').value, 10) || 3
            },
            verdict: typeof selectedVerdict !== 'undefined' ? selectedVerdict : 'Топ',
            note: document.getElementById('mix-note').value.trim()
        };

        window.StorageAPI.addMix(entry);
        localStorage.removeItem(AUTOSAVE_KEY);
		
        const shareChk = document.getElementById('share-friends-chk');
		if (shareChk && shareChk.checked && window.CloudAPI) {
			window.CloudAPI.publishFriendPost(entry).catch(() => {});
		}

        if (isVenue && window.VenueAPI) {
            const bowlW = parseFloat(document.getElementById('v-bowl-weight').value) || defaultBowlW;
            const coalsUsed = parseInt(document.getElementById('v-coals-used').value, 10) || 3;
            const tableId = document.getElementById('v-order-table').value;
            const masterName = document.getElementById('v-order-master').value;
            const guests = parseInt(document.getElementById('v-order-guests').value, 10) || 2;
            const price = parseInt(document.getElementById('v-order-price').value, 10) || 1500;

            const realCost = window.VenueAPI.deductMixFromWarehouse(mixItems, bowlW, coalsUsed);
            const mixSummary = mixItems.map(m => m.brand + ' ' + m.taste + ' (' + m.percent + '%)').join(' + ');

            window.VenueAPI.assignMixToTable(tableId, mixSummary, masterName, guests, price, realCost, bowlW, coalsUsed);
            window.UI.toast('🏢 Забивка на столе! Себест: ' + realCost + ' ₽');

            const venueTab = document.querySelector('.tab[data-tab="venue"]');
            if (venueTab) {
                venueTab.click();
                return;
            }
        } else {
            const bowlW = (window.SettingsUI && window.SettingsUI.get().bowlWeight) || 18;
            const deducted = window.StorageAPI.deductInventoryFromMix ? window.StorageAPI.deductInventoryFromMix(mixItems, bowlW) : 0;
            window.UI.toast(deducted > 0
                ? '✅ Сохранено! Списано с Полки (' + deducted + ' поз.)'
                : '✅ Забивка сохранена в Журнал!');
        }

        const journalTab = document.querySelector('.tab[data-tab="journal"]');
        if (journalTab) journalTab.click();
		if (window.AchievementsUI) window.AchievementsUI.checkNewUnlocks();
    });
};