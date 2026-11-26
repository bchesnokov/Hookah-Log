window.renderJournalTab = function (container) {
    let searchQuery = '';
    let filterVerdict = 'Все';
    let filterRating = 'Все';

    container.innerHTML =
        '<div class="flex items-center justify-between mb-3">' +
            '<h2 style="margin:0;font-size:20px;font-weight:700;">Журнал забивок</h2>' +
            '<span id="journal-total-count" style="font-size:12px;color:#F59E0B;background:#1e293b;padding:4px 10px;border-radius:999px;font-weight:700;">0 записей</span>' +
        '</div>' +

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
    const listContainer = document.getElementById('journal-list');
    const countBadge = document.getElementById('journal-total-count');

    document.getElementById('btn-export-json').addEventListener('click', () => {
        window.StorageAPI.exportData();
    });

    document.getElementById('input-import-json').addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) {
            window.StorageAPI.importData(e.target.files[0]);
        }
    });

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

            return (
                '<article class="card">' +
                    '<div class="flex items-center justify-between mb-2">' +
                        '<div class="flex items-center gap-2">' +
                            '<span style="font-size:15px;font-weight:800;color:#F59E0B;">★ ' + rt.overall + '/5</span>' +
                            '<span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;' + getVerdictStyle(item.verdict) + '">' + (item.verdict || 'Топ') + '</span>' +
                        '</div>' +
                        '<div class="flex items-center gap-2">' +
                            '<span style="font-size:11px;color:#64748b;">' + formatDate(item.date) + '</span>' +
                            '<button type="button" class="delete-mix-btn" data-id="' + item.id + '" style="background:rgba(127,29,29,0.4);color:#fca5a5;padding:4px 8px;font-size:11px;border-radius:8px;">✕</button>' +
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
                '</article>'
            );
        }).join('');

        listContainer.querySelectorAll('.delete-mix-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                window.UI.confirm(
                    'Удалить забивку?',
                    'Запись исчезнет из журнала без возможности восстановления.',
                    () => {
                        window.StorageAPI.deleteMix(btn.dataset.id);
                        window.UI.toast('Забивка удалена');
                        renderList();
                    }
                );
            });
        });
    }

    searchInput.addEventListener('input', () => {
        searchQuery = searchInput.value;
        renderList();
    });

    verdictSelect.addEventListener('change', () => {
        filterVerdict = verdictSelect.value;
        renderList();
    });

    ratingSelect.addEventListener('change', () => {
        filterRating = ratingSelect.value;
        renderList();
    });

    renderList();
};
