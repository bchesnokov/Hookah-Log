window.renderConstructorTab = function (container) {
    const db = window.StorageAPI.load();
    const draft = window.StorageAPI.consumeDraftMix();
    const garageHookahs = (db.garage.hookahs || []).map(h => h.name);
    const allHookahs = [...new Set([...garageHookahs, ...window.DEFAULT_SETUP.hookahs])];
    const garageBowls = (db.garage.bowls || []).map(b => b.name);
    const allBowls = [...new Set([...garageBowls, ...window.DEFAULT_SETUP.bowls])];
    const SLICE_COLORS = ['#F59E0B', '#38bdf8', '#10b981', '#a855f7', '#f43f5e'];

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
				'<button type="button" id="add-taste-btn" class="w-full mt-3"> + Добавить вкус</button>' +
			'</section>' +
            '<h3 class="text-base font-bold text-amber-400 mb-3">2. Сетап</h3>' +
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
        '<button type="button" id="save-mix-btn" class="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-slate-950 font-extrabold text-base shadow-lg shadow-amber-500/20 transition">💾 Сохранить забивку</button>';
    const mixContainer = document.getElementById('mix-container');
    const addTasteBtn = document.getElementById('add-taste-btn');
    const totalBadge = document.getElementById('total-badge');
    const mixCountLabel = document.getElementById('mix-count-label');
    const warningBox = document.getElementById('history-warning');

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

        const brandsHtml = Object.keys(window.TOBACCO_CATALOG)
            .map(b => '<option value="' + b + '">' + b + '</option>')
            .join('');

        const removeHtml = !isFirst ? '<button type="button" class="mix-remove shrink-0">✕</button>' : '';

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

        brandSelect.addEventListener('change', () => {
            const brand = brandSelect.value;
            customInput.value = '';
            customInput.classList.add('hidden');
            tasteSelect.classList.remove('hidden');

            tasteSelect.innerHTML = '<option value="">Вкус...</option>';
            if (window.TOBACCO_CATALOG[brand]) {
                window.TOBACCO_CATALOG[brand].forEach(t => {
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
            runHistoryCheck();
        });

        tasteSelect.addEventListener('change', () => {
            if (tasteSelect.value === 'custom_input') {
                tasteSelect.classList.add('hidden');
                customInput.classList.remove('hidden');
                customInput.focus();
            }
            runHistoryCheck();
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
        addTasteBtn.disabled = rows.length >= 5;
        addTasteBtn.style.opacity = rows.length >= 5 ? '0.4' : '1';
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

    document.getElementById('save-mix-btn').addEventListener('click', () => {
        const mixItems = collectMixItems();
        const totalRows = mixContainer.querySelectorAll('.mix-item').length;

        if (mixItems.length === 0 || mixItems.length < totalRows) {
            alert('Выбери бренд и вкус для каждой строки микса!');
            return;
        }

        const totalPercent = mixItems.reduce((acc, item) => acc + item.percent, 0);
        if (totalPercent !== 100) {
            alert('Сумма долей должна быть ровно 100% (сейчас ' + totalPercent + '%).');
            return;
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
                overall: parseInt(document.getElementById('rate-overall').value, 10),
                strength: parseInt(document.getElementById('rate-strength').value, 10),
                smoke: parseInt(document.getElementById('rate-smoke').value, 10),
                flavor: parseInt(document.getElementById('rate-flavor').value, 10)
            },
            verdict: selectedVerdict,
            note: document.getElementById('mix-note').value.trim()
        };

        window.StorageAPI.addMix(entry);
        alert('✅ Забивка сохранена в Журнал!');
        window.renderConstructorTab(container);
    });

    if (draft && Array.isArray(draft.mix) && draft.mix.length > 0) {
        draft.mix.forEach((item, idx) => {
            addMixRow(item.percent || 50, idx === 0);
            const rows = mixContainer.querySelectorAll('.mix-item');
            const lastRow = rows[rows.length - 1];
            const brandSel = lastRow.querySelector('.mix-brand');
            const tasteSel = lastRow.querySelector('.mix-taste');
            const customInp = lastRow.querySelector('.mix-custom');

            if (!window.TOBACCO_CATALOG[item.brand]) {
                const opt = document.createElement('option');
                opt.value = item.brand;
                opt.textContent = item.brand;
                brandSel.appendChild(opt);
            }
            brandSel.value = item.brand;
            brandSel.dispatchEvent(new Event('change'));

            const catalogTastes = window.TOBACCO_CATALOG[item.brand] || [];
            if (catalogTastes.includes(item.taste)) {
                tasteSel.value = item.taste;
            } else {
                tasteSel.value = 'custom_input';
                tasteSel.dispatchEvent(new Event('change'));
                customInp.value = item.taste;
            }
        });

        if (draft.setup) {
            const setSelectVal = (id, val) => {
                const el = document.getElementById(id);
                if (!el || !val) return;
                if (!Array.from(el.options).some(o => o.value === val)) {
                    const opt = document.createElement('option');
                    opt.value = val;
                    opt.textContent = val;
                    el.appendChild(opt);
                }
                el.value = val;
            };
            setSelectVal('setup-hookah', draft.setup.hookah);
            setSelectVal('setup-bowl', draft.setup.bowl);
            setSelectVal('setup-packing', draft.setup.packing);
            setSelectVal('setup-heat', draft.setup.heat);
            setSelectVal('setup-coals', draft.setup.coals);
        }
        runHistoryCheck();
    } else {
        addMixRow(100, true);
    }
};
