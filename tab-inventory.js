window.renderInventoryTab = function (container) {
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
                '<button type="button" id="btn-add-inv" style="background:#1e293b;color:#F59E0B;border:1px solid rgba(245,158,11,0.4);padding:10px 16px;">Добавить</button>' +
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
    Object.keys(window.TOBACCO_CATALOG).forEach(b => {
        const opt = document.createElement('option');
        opt.value = b;
        opt.textContent = b;
        brandSelect.appendChild(opt);
    });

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
    });

    tasteSelect.addEventListener('change', () => {
        if (tasteSelect.value === 'custom_input') {
            tasteSelect.classList.add('hidden');
            customInput.classList.remove('hidden');
            customInput.focus();
        }
    });

    document.getElementById('btn-add-inv').addEventListener('click', () => {
        const brand = brandSelect.value;
        const taste = tasteSelect.value === 'custom_input' ? customInput.value.trim() : tasteSelect.value;
        const status = statusSelect.value;

        if (!brand || !taste) {
            window.UI.toast('Выбери бренд и вкус!', true);
            return;
        }

        window.StorageAPI.upsertInventory(brand, taste, status);
        window.UI.toast('Добавлено на полку: ' + brand + ' — ' + taste);

        customInput.value = '';
        customInput.classList.add('hidden');
        tasteSelect.classList.remove('hidden');
        tasteSelect.value = '';
        renderList();
    });

    // Кнопка «Что забить сейчас?»
    document.getElementById('btn-what-to-smoke').addEventListener('click', () => {
        if (!recBox.classList.contains('hidden')) {
            recBox.classList.add('hidden');
            return;
        }

        const db = window.StorageAPI.load();
        const available = db.inventory.filter(i => i.status === 'Много' || i.status === 'Мало');

        const matches = db.journal.filter(entry => {
            const goodRating = entry.ratings && entry.ratings.overall >= 4;
            const notBanned = entry.verdict !== 'Бан' && entry.verdict !== 'В бан';
            if (!goodRating || !notBanned || !entry.mix || entry.mix.length === 0) return false;

            return entry.mix.every(m =>
                available.some(a =>
                    a.brand.toLowerCase() === m.brand.toLowerCase() &&
                    a.taste.toLowerCase() === m.taste.toLowerCase()
                )
            );
        });

        recBox.classList.remove('hidden');
        if (matches.length === 0) {
            recBox.innerHTML =
                '<div class="card" style="border-color:rgba(245,158,11,0.4);">' +
                    '<div class="flex items-center justify-between mb-2">' +
                        '<strong style="color:#F59E0B;">Подходящих рецептов пока нет</strong>' +
                        '<button type="button" id="close-rec" style="background:transparent;color:#94a3b8;padding:2px 6px;">✕</button>' +
                    '</div>' +
                    '<p style="margin:0;font-size:13px;color:#cbd5e1;">Проверь, все ли банки дома отмечены как «Много» или «Мало», и есть ли в Журнале рецепты с оценкой 4–5★.</p>' +
                '</div>';
        } else {
            const cardsHtml = matches.map(m => {
                const comp = m.mix.map(x => x.brand + ' ' + x.taste + ' (' + x.percent + '%)').join(' + ');
                const s = m.setup || {};
                return (
                    '<div style="background:#0B0F19;border:1px solid #334155;border-radius:12px;padding:10px;margin-top:8px;">' +
                        '<div class="flex items-center justify-between mb-1">' +
                            '<strong style="color:#F59E0B;font-size:14px;">★ ' + m.ratings.overall + '/5 • ' + m.verdict + '</strong>' +
                            '<span style="font-size:11px;color:#94a3b8;">' + (s.bowl || '') + ' / ' + (s.coals || '') + '</span>' +
                        '</div>' +
                        '<div style="font-size:13px;color:#f8fafc;font-weight:600;">' + comp + '</div>' +
                        (m.note ? '<div style="font-size:12px;color:#94a3b8;margin-top:4px;">💬 ' + m.note + '</div>' : '') +
                    '</div>'
                );
            }).join('');

            recBox.innerHTML =
                '<div class="card" style="border-color:#F59E0B;">' +
                    '<div class="flex items-center justify-between">' +
                        '<strong style="color:#F59E0B;font-size:15px;">🔥 Можно забить прямо сейчас (' + matches.length + '):</strong>' +
                        '<button type="button" id="close-rec" style="background:transparent;color:#94a3b8;padding:2px 6px;">✕</button>' +
                    '</div>' +
                    cardsHtml +
                '</div>';
        }

        const closeBtn = document.getElementById('close-rec');
        if (closeBtn) closeBtn.addEventListener('click', () => recBox.classList.add('hidden'));
    });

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

        listContainer.innerHTML = filtered.map(item => {
            return (
                '<div class="card flex items-center justify-between gap-2" style="padding:12px;">' +
                    '<div class="flex-1">' +
                        '<div style="font-size:15px;font-weight:700;color:#f8fafc;">' + item.taste + '</div>' +
                        '<div style="font-size:12px;color:#94a3b8;">' + item.brand + '</div>' +
                    '</div>' +
                    '<select class="inv-row-status" data-id="' + item.id + '" style="width:auto !important;padding:6px 10px;font-size:12px;">' +
                        '<option value="Много"' + (item.status === 'Много' ? ' selected' : '') + '>🟢 Много</option>' +
                        '<option value="Мало"' + (item.status === 'Мало' ? ' selected' : '') + '>🟡 Мало</option>' +
                        '<option value="Закончился"' + (item.status === 'Закончился' ? ' selected' : '') + '>🔴 Нет</option>' +
                    '</select>' +
                    '<button type="button" class="inv-delete-btn" data-id="' + item.id + '" style="background:rgba(127,29,29,0.4);color:#fca5a5;padding:7px 10px;font-size:12px;">✕</button>' +
                '</div>'
            );
        }).join('');

        listContainer.querySelectorAll('.inv-row-status').forEach(sel => {
            sel.addEventListener('change', () => {
                window.StorageAPI.updateInventoryStatus(sel.dataset.id, sel.value);
                window.UI.toast('Статус обновлён');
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
