window.renderInventoryTab = function (container) {
	    const getProfile = window.getTasteProfile || function (taste) {
        const t = (taste || '').toLowerCase();
        if (/(mint|ice|supernova|frost|arctic|moroz|мят|лед|холод|хвоя|пихта|needls|experimint)/.test(t)) return 'fresh';
        if (/(lemon|lime|grapefruit|orange|sour|pomelo|pineapple|kiwi|passion|maracuja|currant|лимон|лайм|грейп|ананас|киви|маракуй|смородин)/.test(t)) return 'sour';
        if (/(vanilla|cream|caramel|chocolate|waffle|cheesecake|cookie|pie|cola|tea|coffee|bacon|corn|ваниль|крем|карамел|шоколад|вафл|чизкейк|пирог|кола|чай|кофе)/.test(t)) return 'dessert';
        return 'sweet';
		};

    let statusFilter = 'Все';

    container.innerHTML =
        '<div class="flex items-center justify-between mb-3">' +
            '<h2 style="margin:0;font-size:20px;font-weight:700;">Моя полка</h2>' +
            '<span id="inv-count-badge" style="font-size:12px;color:#F59E0B;background:#1e293b;padding:4px 10px;border-radius:999px;font-weight:700;">0 банок</span>' +
        '</div>' +

        '<button type="button" id="btn-what-to-smoke" class="w-full mb-3" style="background:linear-gradient(135deg,#F59E0B,#d97706);color:#0B0F19;font-weight:800;font-size:15px;padding:13px;border-radius:14px;">' +
            '💡 Что забить сейчас?' +
        '</button>' +

        '<div id="recommendations-box" class="hidden mb-3"></div>' +

        '<section class="card">' +
            '<h3>+ Добавить банку на полку</h3>' +
            '<div class="flex gap-2 mb-2">' +
                '<select id="inv-brand" class="flex-1"><option value="">Бренд...</option></select>' +
                '<div class="flex-1">' +
                    '<select id="inv-taste"><option value="">Вкус...</option></select>' +
                    '<input type="text" id="inv-custom-taste" class="hidden" placeholder="Свой вкус...">' +
                '</div>' +
            '</div>' +
            '<div class="flex gap-2">' +
                '<select id="inv-status" class="flex-1">' +
                    '<option value="Много">🟢 Много</option>' +
                    '<option value="Мало">🟡 Мало</option>' +
                    '<option value="Закончился">🔴 Закончился</option>' +
                '</select>' +
                '<input type="number" id="inv-grams" min="0" max="5000" placeholder="Вес (г, необяз.)" style="width:135px !important;">' +
                '<button type="button" id="btn-add-inv" style="background:#1e293b;color:#F59E0B;border:1px solid rgba(245,158,11,0.4);padding:10px 14px;">+</button>' +
            '</div>' +
        '</section>' +

        '<div class="flex gap-2 mb-3" id="inv-filters">' +
            '<button type="button" data-filter="Все" class="inv-filter-btn flex-1" style="background:#F59E0B;color:#0B0F19;font-size:12px;padding:8px;">Все</button>' +
            '<button type="button" data-filter="Много" class="inv-filter-btn flex-1" style="background:#1e293b;color:#cbd5e1;border:1px solid #334155;font-size:12px;padding:8px;">🟢 Много</button>' +
            '<button type="button" data-filter="Мало" class="inv-filter-btn flex-1" style="background:#1e293b;color:#cbd5e1;border:1px solid #334155;font-size:12px;padding:8px;">🟡 Мало</button>' +
            '<button type="button" data-filter="Закончился" class="inv-filter-btn flex-1" style="background:#1e293b;color:#cbd5e1;border:1px solid #334155;font-size:12px;padding:8px;">🔴 Нет</button>' +
        '</div>' +

        '<div id="inventory-list"></div>';
    const brandSelect = document.getElementById('inv-brand');
    const tasteSelect = document.getElementById('inv-taste');
    const customInput = document.getElementById('inv-custom-taste');
    const statusSelect = document.getElementById('inv-status');
    const listContainer = document.getElementById('inventory-list');
    const countBadge = document.getElementById('inv-count-badge');
    const recBox = document.getElementById('recommendations-box');

    // Заполняем бренды
    const fullCatalog = window.StorageAPI ? window.StorageAPI.getFullCatalog() : window.TOBACCO_CATALOG;
    Object.keys(fullCatalog).forEach(b => {
        const opt = document.createElement('option');
        opt.value = b;
        opt.textContent = b;
        brandSelect.appendChild(opt);
    });
    const customBrandOpt = document.createElement('option');
    customBrandOpt.value = '__new_brand__';
    customBrandOpt.textContent = '➕ Новый бренд...';
    brandSelect.appendChild(customBrandOpt);

    brandSelect.addEventListener('change', async () => {
        if (brandSelect.value === '__new_brand__') {
            const newB = window.UI && window.UI.prompt
                ? await window.UI.prompt('🏷 Новый бренд табака', 'Введите название бренда (напр. Chabacco):')
                : prompt('Введите название нового бренда:');
            if (newB && newB.trim()) {
                const cleanB = newB.trim();
                const opt = document.createElement('option');
                opt.value = cleanB;
                opt.textContent = cleanB;
                brandSelect.insertBefore(opt, customBrandOpt);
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

        // Если бренд новый и вкусов у него ещё нет — сразу открываем поле ввода вкуса
        if (brand && (!cat[brand] || cat[brand].length === 0)) {
            tasteSelect.value = 'custom_input';
            tasteSelect.dispatchEvent(new Event('change'));
        }
    });

    tasteSelect.addEventListener('change', () => {
        if (tasteSelect.value === 'custom_input') {
            tasteSelect.classList.add('hidden');
            customInput.classList.remove('hidden');
            customInput.focus();
        }
    });

    function saveInvDraft() {
        sessionStorage.setItem('hookah_inv_draft', JSON.stringify({
            brand: brandSelect.value,
            taste: tasteSelect.value,
            custom: customInput.value,
            status: statusSelect.value
        }));
    }

    brandSelect.addEventListener('change', saveInvDraft);
    tasteSelect.addEventListener('change', saveInvDraft);
    customInput.addEventListener('input', saveInvDraft);
    statusSelect.addEventListener('change', saveInvDraft);

    try {
        const savedInv = JSON.parse(sessionStorage.getItem('hookah_inv_draft') || 'null');
        if (savedInv && savedInv.brand) {
            brandSelect.value = savedInv.brand;
            brandSelect.dispatchEvent(new Event('change'));
            setTimeout(() => {
                if (savedInv.taste) {
                    tasteSelect.value = savedInv.taste;
                    tasteSelect.dispatchEvent(new Event('change'));
                }
                if (savedInv.custom) customInput.value = savedInv.custom;
                if (savedInv.status) statusSelect.value = savedInv.status;
            }, 0);
        }
    } catch (e) {}

    document.getElementById('btn-add-inv').addEventListener('click', () => {
        const brand = brandSelect.value;
        const taste = tasteSelect.value === 'custom_input' ? customInput.value.trim() : tasteSelect.value;
        const status = statusSelect.value;
        const gramsInp = document.getElementById('inv-grams');
        const gramsVal = gramsInp ? gramsInp.value.trim() : '';

        if (!brand || !taste) {
            window.UI.toast('Выбери бренд и вкус!', true);
            return;
        }

        window.StorageAPI.upsertInventory(brand, taste, status, gramsVal);
        sessionStorage.removeItem('hookah_inv_draft');
        window.StorageAPI.rememberCustomTobacco(brand, taste);
        window.UI.toast('Добавлено на полку: ' + brand + ' — ' + taste);

        if (gramsInp) gramsInp.value = '';

        customInput.value = '';
        customInput.classList.add('hidden');
        tasteSelect.classList.remove('hidden');
        tasteSelect.value = '';
        renderList();
        if (window.AchievementsUI) window.AchievementsUI.checkNewUnlocks();
    });

    // Кнопка «Что забить сейчас?»
    function buildUserPreferences(journal) {
        const banned = new Set();
        const tasteScore = {};
        const brandScore = {};
        const profileScore = { fresh: 0, sour: 0, dessert: 0, sweet: 0 };

        (journal || []).forEach(entry => {
            const rating = entry.ratings ? entry.ratings.overall : 3;
            const isBad = rating <= 2 || entry.verdict === 'Бан' || entry.verdict === 'В бан';
            const isGood = rating >= 4 && !isBad;

            (entry.mix || []).forEach(m => {
                const key = m.brand.toLowerCase() + ':' + m.taste.toLowerCase();
                if (isBad) {
                    banned.add(key);
                    brandScore[m.brand] = (brandScore[m.brand] || 0) - 2;
                } else if (isGood) {
                    const bonus = rating === 5 ? 4 : 2;
                    tasteScore[key] = (tasteScore[key] || 0) + bonus;
                    brandScore[m.brand] = (brandScore[m.brand] || 0) + (bonus * 0.5);
                    const prof = window.getTasteProfile ? window.getTasteProfile(m.taste) : 'sweet';
                    profileScore[prof] = (profileScore[prof] || 0) + 1;
                }
            });
        });

        return { banned, tasteScore, brandScore, profileScore };
    }

    let selectedMood = 'all';

    function generateSmartMixes(available, journal, mood) {
        const prefs = buildUserPreferences(journal);

        const cleanPool = available.filter(item => {
            const key = item.brand.toLowerCase() + ':' + item.taste.toLowerCase();
            return !prefs.banned.has(key);
        });
        const pool = cleanPool.length >= 2 ? cleanPool : available;
        if (pool.length < 2) return [];

        const weightedPool = pool.map(item => {
            const key = item.brand.toLowerCase() + ':' + item.taste.toLowerCase();
            const prof = getProfile(item.taste);
            let weight = 1;
            weight += prefs.tasteScore[key] || 0;
            weight += Math.max(0, prefs.brandScore[item.brand] || 0);
            weight += prefs.profileScore[prof] || 0;
            if (mood && mood !== 'all' && prof === mood) weight += 12;
            if (item.status === 'Мало') weight += 1.5;
            return { item, prof, weight: Math.max(0.5, weight) };
        });

        const moodMatches = mood && mood !== 'all'
            ? weightedPool.filter(x => x.prof === mood).map(x => x.item)
            : [];

        const results = [];
        const usedSignatures = new Set();

        const moodLabels = {
            all: '✨ Под твой вкус',
            fresh: '❄️ Свежий вайб',
            sour: '🍋 Кислый акцент',
            sweet: '🍓 Сладкий микс',
            dessert: '🍰 Десертная чаша'
        };

        for (let attempt = 0; attempt < 45 && results.length < 3; attempt++) {
            const sorted = [...weightedPool]
                .sort((a, b) => (Math.random() * b.weight) - (Math.random() * a.weight))
                .map(x => x.item);

            const fresh = sorted.find(x => getProfile(x.taste) === 'fresh');
            const nonFresh = sorted.filter(x => getProfile(x.taste) !== 'fresh');

            let base = moodMatches.length > 0
                ? moodMatches[Math.floor(Math.random() * moodMatches.length)]
                : (nonFresh[0] || sorted[0]);

            const others = sorted.filter(x => !(x.brand === base.brand && x.taste === base.taste));
            if (others.length === 0) break;

            const second = others[0];
            const third = others[1];
            const mix = [];

            if (mood === 'fresh') {
                mix.push({ brand: base.brand, taste: base.taste, percent: 40 });
                if (third && getProfile(second.taste) !== 'fresh') {
                    mix.push({ brand: second.brand, taste: second.taste, percent: 40 });
                    mix.push({ brand: third.brand, taste: third.taste, percent: 20 });
                } else {
                    mix.push({ brand: second.brand, taste: second.taste, percent: 60 });
                }
            } else if (fresh && third && !(fresh.brand === base.brand && fresh.taste === base.taste) && !(fresh.brand === second.brand && fresh.taste === second.taste) && Math.random() > 0.35) {
                mix.push({ brand: base.brand, taste: base.taste, percent: 55 });
                mix.push({ brand: second.brand, taste: second.taste, percent: 30 });
                mix.push({ brand: fresh.brand, taste: fresh.taste, percent: 15 });
            } else if (getProfile(second.taste) === 'fresh') {
                mix.push({ brand: base.brand, taste: base.taste, percent: 85 });
                mix.push({ brand: second.brand, taste: second.taste, percent: 15 });
            } else {
                mix.push({ brand: base.brand, taste: base.taste, percent: 60 });
                mix.push({ brand: second.brand, taste: second.taste, percent: 40 });
            }

            const sig = mix.map(m => m.brand + ':' + m.taste).sort().join('|');
            if (!usedSignatures.has(sig)) {
                usedSignatures.add(sig);
                results.push({ tag: moodLabels[mood] || '✨ Под твой вкус', mix });
            }
        }
        return results;
    }

    function renderRecommendations() {
        const esc = window.UI ? window.UI.esc : (s => String(s || ''));
        const db = window.StorageAPI.load();
        const available = db.inventory.filter(i => i.status === 'Много' || i.status === 'Мало');

        if (available.length < 2) {
            recBox.classList.remove('hidden');
            recBox.innerHTML =
                '<div class="card" style="border-color:rgba(245,158,11,0.4);">' +
                    '<div class="flex items-center justify-between mb-1">' +
                        '<strong style="color:#F59E0B;">Мало табака на полке</strong>' +
                        '<button type="button" id="close-rec" style="background:transparent;color:#94a3b8;padding:2px 6px;">✕</button>' +
                    '</div>' +
                    '<p style="margin:0;font-size:13px;color:#cbd5e1;">Добавь минимум 2 банки со статусом «Много» или «Мало», чтобы собрать микс.</p>' +
                '</div>';
            document.getElementById('close-rec').addEventListener('click', () => recBox.classList.add('hidden'));
            return;
        }

        const moods = [
            { id: 'all', label: '🎲 Любой' },
            { id: 'fresh', label: '❄️ Свежий' },
            { id: 'sour', label: '🍋 Кислый' },
            { id: 'sweet', label: '🍓 Сладкий' },
            { id: 'dessert', label: '🍰 Десертный' }
        ];

        const moodChipsHtml =
            '<div style="display:flex;gap:6px;overflow-x:auto;padding-bottom:6px;margin:8px 0 4px;">' +
                moods.map(m => {
                    const active = selectedMood === m.id;
                    return '<button type="button" class="rec-mood-btn shrink-0" data-mood="' + m.id + '" ' +
                        'style="padding:5px 10px;border-radius:999px;font-size:11px;font-weight:700;' +
                        (active ? 'background:#F59E0B;color:#0B0F19;' : 'background:#1e293b;color:#cbd5e1;border:1px solid #334155;') + '">' +
                        m.label +
                    '</button>';
                }).join('') +
            '</div>';

        const journalHits = db.journal
            .filter(entry => {
                const good = entry.ratings && entry.ratings.overall >= 4;
                const notBan = entry.verdict !== 'Бан' && entry.verdict !== 'В бан';
                if (!good || !notBan || !entry.mix || entry.mix.length === 0) return false;
                const inStock = entry.mix.every(m =>
                    available.some(a => a.brand.toLowerCase() === m.brand.toLowerCase() && a.taste.toLowerCase() === m.taste.toLowerCase())
                );
                if (!inStock) return false;
                if (selectedMood === 'all') return true;
                return entry.mix.some(m => getProfile(m.taste) === selectedMood);
            })
            .slice(0, 2)
            .map(entry => ({
                tag: '★ Проверенный хит (' + entry.ratings.overall + '/5)',
                mix: entry.mix,
                setup: entry.setup
            }));

        const generated = generateSmartMixes(available, db.journal, selectedMood);
        const allSuggestions = [...journalHits, ...generated];

        const hasMoodTastes = selectedMood === 'all' || available.some(a => getProfile(a.taste) === selectedMood);
        const moodNotice = !hasMoodTastes
            ? '<div style="font-size:11px;color:#94a3b8;background:#0B0F19;padding:6px 10px;border-radius:8px;margin-top:6px;">На полке нет банок этого профиля — собрали лучшие доступные сочетания:</div>'
            : '';

        recBox.classList.remove('hidden');
        const cardsHtml = allSuggestions.map((item, idx) => {
            const comp = item.mix.map(x => esc(x.brand) + ' <strong>' + esc(x.taste) + '</strong> (' + (Number(x.percent) || 0) + '%)').join(' + ');
            return (
                '<div style="background:#0B0F19;border:1px solid #334155;border-radius:12px;padding:10px;margin-top:8px;">' +
                    '<div style="font-size:11px;font-weight:700;color:#F59E0B;margin-bottom:4px;">' + esc(item.tag) + '</div>' +
                    '<div style="font-size:13px;color:#f8fafc;line-height:1.4;margin-bottom:8px;">' + comp + '</div>' +
                    '<button type="button" class="apply-rec-btn w-full" data-idx="' + idx + '" style="background:#1e293b;color:#F59E0B;border:1px solid rgba(245,158,11,0.35);padding:7px;font-size:12px;">' +
                        '💨 Забить этот микс' +
                    '</button>' +
                '</div>'
            );
        }).join('');

        recBox.innerHTML =
            '<div class="card" style="border-color:#F59E0B;">' +
                '<div class="flex items-center justify-between mb-1">' +
                    '<strong style="color:#F59E0B;font-size:15px;">💡 Подбор под настроение:</strong>' +
                    '<div class="flex items-center gap-2">' +
                        '<button type="button" id="reroll-rec" style="background:#1e293b;color:#F59E0B;padding:3px 8px;font-size:11px;border-radius:8px;">🔄 Ещё</button>' +
                        '<button type="button" id="close-rec" style="background:transparent;color:#94a3b8;padding:2px 6px;">✕</button>' +
                    '</div>' +
                '</div>' +
                moodChipsHtml +
                moodNotice +
                cardsHtml +
            '</div>';

        recBox.querySelectorAll('.rec-mood-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                selectedMood = btn.dataset.mood;
                renderRecommendations();
            });
        });

        recBox.querySelectorAll('.apply-rec-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const chosen = allSuggestions[parseInt(btn.dataset.idx, 10)];
                if (chosen) {
                    window.StorageAPI.setDraftMix({ mix: chosen.mix, setup: chosen.setup });
                    window.UI.toast('Рецепт загружен в Конструктор');
				const constructorBtn = document.querySelector('.tab[data-tab="constructor"]');
				if (constructorBtn) constructorBtn.click();
				}
			});
		});
			document.getElementById('reroll-rec').addEventListener('click', renderRecommendations);
			document.getElementById('close-rec').addEventListener('click', () => {
			recBox.classList.add('hidden');
		});
	}

	document.getElementById('btn-what-to-smoke').addEventListener('click', renderRecommendations);

    // Фильтры по статусу
    document.querySelectorAll('.inv-filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            statusFilter = btn.dataset.filter;
            document.querySelectorAll('.inv-filter-btn').forEach(b => {
                b.style.background = '#1e293b';
                b.style.color = '#cbd5e1';
                b.style.border = '1px solid #334155';
            });
            btn.style.background = '#F59E0B';
            btn.style.color = '#0B0F19';
            btn.style.border = 'none';
            renderList();
        });
    });

    function renderList() {
        const db = window.StorageAPI.load();
        const inStockCount = db.inventory.filter(i => i.status !== 'Закончился').length;
        countBadge.textContent = inStockCount + ' в наличии';

        const filtered = db.inventory.filter(item => {
            if (statusFilter === 'Все') return true;
            return item.status === statusFilter;
        });

        if (filtered.length === 0) {
            listContainer.innerHTML =
                '<div class="card" style="text-align:center;color:#94a3b8;padding:24px;">' +
                    'На полке в этой категории пока пусто.' +
                '</div>';
            return;
        }

        const esc = window.UI ? window.UI.esc : (s => String(s || ''));
        listContainer.innerHTML = filtered.map(item => {
            const hasGrams = typeof item.grams === 'number';
            const gramsBtnHtml = hasGrams
                ? '<button type="button" class="inv-grams-btn" data-id="' + esc(item.id) + '" data-grams="' + item.grams + '" data-title="' + esc(item.brand + ' — ' + item.taste) + '" ' +
                      'style="margin-top:5px;display:inline-flex;align-items:center;gap:4px;background:#1e293b;color:#F59E0B;border:1px solid #334155;padding:3px 8px;border-radius:8px;font-size:11px;font-weight:700;">' +
                      '⚖️ ' + item.grams + ' г <span style="color:#94a3b8;font-weight:400;">✎</span>' +
                  '</button>'
                : '<button type="button" class="inv-grams-btn" data-id="' + esc(item.id) + '" data-grams="" data-title="' + esc(item.brand + ' — ' + item.taste) + '" ' +
                      'style="margin-top:5px;display:inline-flex;align-items:center;background:#1e293b;color:#94a3b8;border:1px solid #334155;padding:3px 8px;border-radius:8px;font-size:11px;">' +
                      '+ вес (г)' +
                  '</button>';

            return (
                '<div class="card flex items-center justify-between gap-2" style="padding:12px;">' +
                    '<div class="flex-1 min-w-0">' +
                        '<div style="font-size:15px;font-weight:700;color:#f8fafc;">' + esc(item.taste) + '</div>' +
                        '<div style="font-size:12px;color:#94a3b8;">' + esc(item.brand) + '</div>' +
                        gramsBtnHtml +
                    '</div>' +
                    '<select class="inv-row-status" data-id="' + esc(item.id) + '" style="width:auto !important;padding:6px 8px;font-size:12px;">' +
                        '<option value="Много"' + (item.status === 'Много' ? ' selected' : '') + '>🟢 Много</option>' +
                        '<option value="Мало"' + (item.status === 'Мало' ? ' selected' : '') + '>🟡 Мало</option>' +
                        '<option value="Закончился"' + (item.status === 'Закончился' ? ' selected' : '') + '>🔴 Нет</option>' +
                    '</select>' +
                    '<button type="button" class="inv-delete-btn" data-id="' + esc(item.id) + '" style="background:rgba(127,29,29,0.4);color:#fca5a5;padding:7px 9px;font-size:12px;">✕</button>' +
                '</div>'
            );
        }).join('');

        listContainer.querySelectorAll('.inv-grams-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const val = window.UI && window.UI.prompt
                    ? await window.UI.prompt('⚖️ Остаток в граммах', btn.dataset.title + ' (оставьте пустым, чтобы убрать граммовку):', btn.dataset.grams)
                    : prompt('Остаток в граммах:', btn.dataset.grams);
                if (val === null) return;
                window.StorageAPI.updateInventoryGrams(btn.dataset.id, val.trim());
                renderList();
            });
        });

        listContainer.querySelectorAll('.inv-delete-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                window.UI.confirm(
                    'Убрать с полки?',
                    'Банка будет удалена из вашего инвентаря.',
                    () => {
                        window.StorageAPI.deleteInventory(btn.dataset.id);
                        window.UI.toast('Удалено с полки');
                        renderList();
                    }
                );
            });
        });
    }

    renderList();
};
