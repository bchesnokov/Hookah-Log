window.renderJournalTab = function (container) {
    let savedFilters = {};
    try { savedFilters = JSON.parse(sessionStorage.getItem('hookah_journal_filters') || '{}'); } catch (e) {}

    let searchQuery = savedFilters.searchQuery || '';
    let filterVerdict = savedFilters.filterVerdict || 'Все';
    let filterRating = savedFilters.filterRating || 'Все';
    let onlyFavorites = !!savedFilters.onlyFavorites;
    let statsPeriod = savedFilters.statsPeriod || '30d';

    container.innerHTML =
        '<div class="flex items-center justify-between mb-3">' +
            '<h2 style="margin:0;font-size:20px;font-weight:700;">Журнал забивок</h2>' +
            '<span id="journal-total-count" style="font-size:12px;color:#F59E0B;background:#1e293b;padding:4px 10px;border-radius:999px;font-weight:700;">0 записей</span>' +
        '</div>' +

        '<section class="card" id="journal-stats-card" style="border-color:rgba(245,158,11,0.35);">' +
            '<div class="flex items-center justify-between mb-3">' +
                '<h3 style="margin:0;">📊 Твоя статистика</h3>' +
                '<div class="flex gap-2">' +
                    '<button type="button" data-period="30d" class="stats-period-btn" style="background:#F59E0B;color:#0B0F19;font-size:11px;padding:4px 10px;border-radius:8px;">30 дней</button>' +
                    '<button type="button" data-period="all" class="stats-period-btn" style="background:#1e293b;color:#cbd5e1;border:1px solid #334155;font-size:11px;padding:4px 10px;border-radius:8px;">Всё время</button>' +
                '</div>' +
            '</div>' +
            '<div id="journal-stats-body"></div>' +
        '</section>' +

        '<section class="card">' +
            '<input type="text" id="journal-search" placeholder="🔍 Поиск по вкусу или бренду (например, Pinkman)..." class="mb-2">' +
            '<div class="flex gap-2 mb-2">' +
                '<select id="journal-verdict-filter" class="flex-1">' +
                    '<option value="Все">Вердикт: Все</option>' +
                    '<option value="Топ">🔥 Топ</option>' +
                    '<option value="Доделать">🛠 Доделать</option>' +
                    '<option value="Бан">⛔ Бан</option>' +
                '</select>' +
                '<select id="journal-rating-filter" class="flex-1">' +
                    '<option value="Все">Оценка: Любая</option>' +
                    '<option value="4+">⭐ 4–5 звёзд</option>' +
                    '<option value="3">⭐ 3 звезды</option>' +
                    '<option value="1-2">⚠️ 1–2 звезды</option>' +
                '</select>' +
            '</div>' +
            '<button type="button" id="btn-filter-fav" class="w-full mb-2" style="background:#1e293b;color:#cbd5e1;border:1px solid #334155;font-size:13px;padding:8px;">' +
                '☆ Показать только избранные' +
            '</button>' +
            '<div class="flex gap-2">' +
                '<button type="button" id="btn-export-json" class="flex-1" style="background:#1e293b;color:#cbd5e1;border:1px solid #334155;font-size:12px;padding:8px;">⬇ Экспорт JSON</button>' +
                '<label class="flex-1" style="background:#1e293b;color:#cbd5e1;border:1px solid #334155;font-size:12px;padding:8px;border-radius:12px;text-align:center;cursor:pointer;font-weight:600;">' +
                    '⬆ Импорт JSON' +
                    '<input type="file" id="input-import-json" accept=".json" class="hidden">' +
                '</label>' +
            '</div>' +
        '</section>' +

        '<div id="journal-list"></div>';
    const searchInput = document.getElementById('journal-search');
    const verdictSelect = document.getElementById('journal-verdict-filter');
    const ratingSelect = document.getElementById('journal-rating-filter');
    const favFilterBtn = document.getElementById('btn-filter-fav');

    function saveJournalFilters() {
        sessionStorage.setItem('hookah_journal_filters', JSON.stringify({
            searchQuery, filterVerdict, filterRating, onlyFavorites, statsPeriod
        }));
    }

    searchInput.value = searchQuery;
    verdictSelect.value = filterVerdict;
    ratingSelect.value = filterRating;
    if (onlyFavorites) {
        favFilterBtn.style.background = '#F59E0B';
        favFilterBtn.style.color = '#0B0F19';
        favFilterBtn.style.border = 'none';
        favFilterBtn.textContent = '★ Показаны только избранные';
    }

    favFilterBtn.addEventListener('click', () => {
        onlyFavorites = !onlyFavorites;
        if (onlyFavorites) {
            favFilterBtn.style.background = '#F59E0B';
            favFilterBtn.style.color = '#0B0F19';
            favFilterBtn.style.border = 'none';
            favFilterBtn.textContent = '★ Показаны только избранные';
        } else {
            favFilterBtn.style.background = '#1e293b';
            favFilterBtn.style.color = '#cbd5e1';
            favFilterBtn.style.border = '1px solid #334155';
            favFilterBtn.textContent = '☆ Показать только избранные';
        }
        saveJournalFilters();
        renderList();
    });
    const listContainer = document.getElementById('journal-list');
    const countBadge = document.getElementById('journal-total-count');
    const statsBody = document.getElementById('journal-stats-body');

    document.getElementById('btn-export-json').addEventListener('click', () => {
        window.StorageAPI.exportData();
    });

    document.getElementById('input-import-json').addEventListener('change', (e) => {
        if (e.target.files && e.target.files) {
            window.StorageAPI.importData(e.target.files);
        }
    });

    document.querySelectorAll('.stats-period-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            statsPeriod = btn.dataset.period;
            document.querySelectorAll('.stats-period-btn').forEach(b => {
                b.style.background = '#1e293b';
                b.style.color = '#cbd5e1';
                b.style.border = '1px solid #334155';
            });
            btn.style.background = '#F59E0B';
            btn.style.color = '#0B0F19';
            btn.style.border = 'none';
            renderStats();
        });
    });

    function renderStats() {
        const db = window.StorageAPI.load();
        const now = Date.now();
        const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;

        const items = db.journal.filter(entry => {
            if (statsPeriod === 'all') return true;
            if (!entry.date) return true;
            const t = new Date(entry.date).getTime();
            return (now - t) <= thirtyDaysMs;
        });

        if (items.length === 0) {
            statsBody.innerHTML = '<div style="font-size:13px;color:#94a3b8;text-align:center;padding:8px 0;">За выбранный период забивок пока нет.</div>';
            return;
        }

        let topCount = 0;
        let strengthSum = 0;
        let strengthCount = 0;
        const brandCounts = {};
        const tasteCounts = {};
        const setupCounts = {};
        let totalMixComponents = 0;

        items.forEach(entry => {
            const rt = entry.ratings || {};
            if (rt.overall >= 4) topCount += 1;
            if (rt.strength) {
                strengthSum += rt.strength;
                strengthCount += 1;
            }

            (entry.mix || []).forEach(m => {
                totalMixComponents += 1;
                brandCounts[m.brand] = (brandCounts[m.brand] || 0) + 1;
                const fullTaste = m.brand + ' ' + m.taste;
                tasteCounts[fullTaste] = (tasteCounts[fullTaste] || 0) + 1;
            });

            if (entry.setup && entry.setup.bowl && rt.overall >= 4) {
                const setupKey = entry.setup.bowl + (entry.setup.heat ? ' + ' + entry.setup.heat : '');
                setupCounts[setupKey] = (setupCounts[setupKey] || 0) + 1;
            }
        });

        const topPercent = Math.round((topCount / items.length) * 100);
        const avgStrength = strengthCount > 0 ? (strengthSum / strengthCount).toFixed(1) : '—';

    function getTopKey(obj) {
            let bestKey = '';
            let bestVal = 0;
            Object.keys(obj).forEach(k => {
                if (obj[k] > bestVal) {
                    bestVal = obj[k];
                    bestKey = k;
                }
            });
            return { key: bestKey, count: bestVal };
        }

        const topBrandObj = getTopKey(brandCounts);
        const favBrand = topBrandObj.key
            ? topBrandObj.key + ' (' + Math.round((topBrandObj.count / totalMixComponents) * 100) + '%)'
            : '—';

        const topTasteObj = getTopKey(tasteCounts);
        const favTaste = topTasteObj.key || '—';

        const topSetupObj = getTopKey(setupCounts);
        const bestSetup = topSetupObj.key || 'Мало данных';

        const boxStyle = 'background:#0B0F19;border:1px solid #1e293b;border-radius:12px;padding:10px;min-width:0;';
        const labelStyle = 'font-size:11px;color:#94a3b8;margin-bottom:3px;';
        const valStyle = 'font-size:14px;font-weight:700;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';

        statsBody.innerHTML =
            '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;">' +
                '<div style="' + boxStyle + '">' +
                    '<div style="' + labelStyle + '">Всего забивок</div>' +
                    '<div style="' + valStyle + '"><span style="color:#F59E0B;">' + items.length + '</span> (' + topPercent + '% топ)</div>' +
                '</div>' +
                '<div style="' + boxStyle + '">' +
                    '<div style="' + labelStyle + '">Средняя крепость</div>' +
                    '<div style="' + valStyle + '"><span style="color:#F59E0B;">' + avgStrength + '</span> / 5</div>' +
                '</div>' +
                '<div style="' + boxStyle + '">' +
                    '<div style="' + labelStyle + '">Любимый бренд</div>' +
                    '<div style="' + valStyle + '" title="' + favBrand + '">' + favBrand + '</div>' +
                '</div>' +
                '<div style="' + boxStyle + '">' +
                    '<div style="' + labelStyle + '">Частый вкус</div>' +
                    '<div style="' + valStyle + '" title="' + favTaste + '">' + favTaste + '</div>' +
                '</div>' +
            '</div>' +
            '<div style="' + boxStyle + 'margin-top:8px;">' +
                '<div style="' + labelStyle + '">Топовый сетап (4–5★)</div>' +
                '<div style="' + valStyle + '" title="' + bestSetup + '">💨 ' + bestSetup + '</div>' +
            '</div>';
    }

    function formatDate(isoStr) {
        if (!isoStr) return '';
        const d = new Date(isoStr);
        return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
    }

    function getVerdictStyle(verdict) {
        if (verdict === 'Топ') return 'background:rgba(245,158,11,0.2);color:#F59E0B;border:1px solid rgba(245,158,11,0.4);';
        if (verdict === 'Бан' || verdict === 'В бан') return 'background:rgba(220,38,38,0.2);color:#fca5a5;border:1px solid rgba(220,38,38,0.4);';
        return 'background:rgba(56,189,248,0.15);color:#7dd3fc;border:1px solid rgba(56,189,248,0.35);';
    }

    function renderList() {
        const db = window.StorageAPI.load();
        const q = searchQuery.trim().toLowerCase();

        const filtered = db.journal.filter(item => {
            if (onlyFavorites && !item.isFavorite) return false;

            if (filterVerdict !== 'Все') {
                const v = item.verdict === 'В бан' ? 'Бан' : item.verdict;
                if (v !== filterVerdict) return false;
            }
            const r = item.ratings ? item.ratings.overall : 0;
            if (filterRating === '4+' && r < 4) return false;
            if (filterRating === '3' && r !== 3) return false;
            if (filterRating === '1-2' && r > 2) return false;

            if (q) {
                const inMix = (item.mix || []).some(m =>
                    m.brand.toLowerCase().includes(q) || m.taste.toLowerCase().includes(q)
                );
                const inNote = (item.note || '').toLowerCase().includes(q);
                if (!inMix && !inNote) return false;
            }
            return true;
        });

        filtered.sort((a, b) => (b.isFavorite ? 1 : 0) - (a.isFavorite ? 1 : 0));

        countBadge.textContent = filtered.length + ' из ' + db.journal.length;

        if (filtered.length === 0) {
            listContainer.innerHTML =
                '<div class="card" style="text-align:center;color:#94a3b8;padding:24px;">' +
                    'Забивок по выбранным фильтрам пока нет.' +
                '</div>';
            return;
        }

        listContainer.innerHTML = filtered.map(item => {
            const mixRows = (item.mix || []).map(m =>
                '<div class="flex items-center justify-between" style="padding:4px 0;border-bottom:1px dashed #1e293b;font-size:14px;">' +
                    '<span><strong style="color:#f8fafc;">' + m.brand + '</strong> — ' + m.taste + '</span>' +
                    '<span style="color:#F59E0B;font-weight:700;">' + m.percent + '%</span>' +
                '</div>'
            ).join('');

            const s = item.setup || {};
            const rt = item.ratings || { overall: 5, strength: 3, smoke: 3, flavor: 3 };
            const noteBlock = item.note
                ? '<div style="margin-top:8px;padding:8px 10px;background:#0B0F19;border-radius:10px;font-size:13px;color:#cbd5e1;">💬 ' + item.note + '</div>'
                : '';

            const cardBorder = item.isFavorite ? 'border-color:rgba(245,158,11,0.55);' : '';
            const favBtnStyle = item.isFavorite
                ? 'display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;line-height:1;background:rgba(245,158,11,0.2);color:#F59E0B;border:1px solid rgba(245,158,11,0.5);font-size:14px;border-radius:8px;'
                : 'display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;line-height:1;background:#1e293b;color:#64748b;border:1px solid #334155;font-size:14px;border-radius:8px;';

            return (
                '<article class="card" style="' + cardBorder + '">' +
                    '<div class="flex items-center justify-between mb-2">' +
                        '<div class="flex items-center gap-2">' +
                            '<span style="font-size:15px;font-weight:800;color:#F59E0B;">★ ' + rt.overall + '/5</span>' +
                            '<span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;' + getVerdictStyle(item.verdict) + '">' + (item.verdict || 'Топ') + '</span>' +
                        '</div>' +
                        '<div class="flex items-center gap-2">' +
                            '<span style="font-size:11px;color:#64748b;">' + formatDate(item.date) + '</span>' +
                            '<button type="button" class="fav-mix-btn" data-id="' + item.id + '" style="' + favBtnStyle + '">' + (item.isFavorite ? '★' : '☆') + '</button>' +
							'<button type="button" class="delete-mix-btn" data-id="' + item.id + '" style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;line-height:1;background:rgba(127,29,29,0.4);color:#fca5a5;font-size:12px;border-radius:8px;">✕</button>' +
                        '</div>' +
                    '</div>' +

                    '<div class="mb-2">' + mixRows + '</div>' +

                    '<div style="font-size:12px;color:#94a3b8;line-height:1.5;margin-top:6px;">' +
                        '💨 <strong>Сетап:</strong> ' + (s.hookah || '-') + ' • ' + (s.bowl || '-') + ' • ' + (s.packing || '-') + ' • ' + (s.heat || '-') + ' (' + (s.coals || '-') + ')' +
                    '</div>' +
                    '<div style="font-size:12px;color:#94a3b8;margin-top:4px;">' +
                        '📊 Крепость: <strong style="color:#e2e8f0;">' + rt.strength + '</strong> | Дым: <strong style="color:#e2e8f0;">' + rt.smoke + '</strong> | Вкус: <strong style="color:#e2e8f0;">' + rt.flavor + '</strong>' +
                    '</div>' +
                    noteBlock +
                    '<div class="flex gap-2" style="margin-top:10px;">' +
                        '<button type="button" class="repeat-mix-btn flex-1" data-id="' + item.id + '" style="background:#1e293b;color:#F59E0B;border:1px solid rgba(245,158,11,0.35);padding:9px;font-size:13px;">' +
                            '🔁 Забить снова' +
                        '</button>' +
                        '<button type="button" class="share-mix-btn flex-1" data-id="' + item.id + '" style="background:#1e293b;color:#e2e8f0;border:1px solid #334155;padding:9px;font-size:13px;">' +
                            '📤 Поделиться' +
                        '</button>' +
                    '</div>' +
                '</article>'
            );
        }).join('');

        listContainer.querySelectorAll('.repeat-mix-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const db = window.StorageAPI.load();
                const found = db.journal.find(x => x.id === btn.dataset.id);
                if (found) {
                    window.StorageAPI.setDraftMix(found);
                    window.UI.toast('Рецепт загружен в Конструктор');
                    const constructorTabBtn = document.querySelector('.tab[data-tab="constructor"]');
                    if (constructorTabBtn) constructorTabBtn.click();
                }
            });
        });
        listContainer.querySelectorAll('.share-mix-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const db = window.StorageAPI.load();
                const found = db.journal.find(x => x.id === btn.dataset.id);
                if (found && window.ShareAPI) {
                    window.ShareAPI.openShareMenu(found);
                }
            });
        });
        listContainer.querySelectorAll('.fav-mix-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const isFav = window.StorageAPI.toggleFavoriteMix(btn.dataset.id);
                window.UI.toast(isFav ? '★ Закреплено в избранном' : 'Убрано из избранного');
                renderList();
            });
        });

        listContainer.querySelectorAll('.delete-mix-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                if (window.UI && window.UI.confirm) {
                    const ok = await window.UI.confirm(
                        '🗑 Удалить забивку?',
                        'Рецепт исчезнет из журнала без возможности восстановления.',
                        'Удалить',
                        true
                    );
                    if (!ok) return;
                }
                window.StorageAPI.deleteMix(btn.dataset.id);
                if (window.UI) window.UI.toast('🗑 Забивка удалена');
                renderStats();
                renderList();
            });
        });
    }

    searchInput.addEventListener('input', () => {
        searchQuery = searchInput.value;
        saveJournalFilters();
        renderList();
    });

    verdictSelect.addEventListener('change', () => {
        filterVerdict = verdictSelect.value;
        saveJournalFilters();
        renderList();
    });

    ratingSelect.addEventListener('change', () => {
        filterRating = ratingSelect.value;
        saveJournalFilters();
        renderList();
    });

    renderStats();
    renderList();
};
