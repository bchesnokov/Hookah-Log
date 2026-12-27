(function () {
    const STORAGE_KEY = 'hookahDiaryData_v1';

    const DEMO_DATA = {
        journal: [
            {
                id: 'mix-demo-1',
                date: '2026-11-24T20:30:00.000Z',
                mix: [
                    { brand: 'MustHave', taste: 'Pinkman', percent: 60 },
                    { brand: 'Darkside', taste: 'Supernova', percent: 15 },
                    { brand: 'BlackBurn', taste: 'Pineapple', percent: 25 }
                ],
                setup: {
                    hookah: 'Alpha Hookah X',
                    bowl: 'Фанел глазурь',
                    packing: 'Воздушно',
                    heat: 'Калауд',
                    coals: '3×25 мм'
                },
                ratings: {
                    overall: 5,
                    strength: 3,
                    smoke: 5,
                    flavor: 5
                },
                verdict: 'Топ',
                note: 'Идеальный баланс кисло-сладкого и свежести. Греть 6 минут под колпаком.'
            },
            {
                id: 'mix-demo-2',
                date: '2026-11-22T19:15:00.000Z',
                mix: [
                    { brand: 'Darkside', taste: 'Bananapapa', percent: 70 },
                    { brand: 'Element', taste: 'Caramel', percent: 30 }
                ],
                setup: {
                    hookah: 'MattPear Simple M',
                    bowl: 'Убивашка',
                    packing: 'В касание',
                    heat: 'Калауд',
                    coals: '4×25 мм'
                },
                ratings: {
                    overall: 2,
                    strength: 4,
                    smoke: 4,
                    flavor: 2
                },
                verdict: 'В бан',
                note: 'Слишком приторно и быстро подгорело на 4 углях в касание.'
            }
        ],
        inventory: [
            { id: 'inv-1', brand: 'MustHave', taste: 'Pinkman', status: 'Много' },
            { id: 'inv-2', brand: 'Darkside', taste: 'Supernova', status: 'Мало' },
            { id: 'inv-3', brand: 'BlackBurn', taste: 'Pineapple', status: 'Много' },
            { id: 'inv-4', brand: 'Darkside', taste: 'Bananapapa', status: 'Закончился' }
        ],
        garage: {
            hookahs: [
                { id: 'hk-1', name: 'Alpha Hookah X', height: 'Средний', draw: 'Диффузорная' },
                { id: 'hk-2', name: 'MattPear Simple M', height: 'Средний', draw: 'Классическая' }
            ],
            bowls: [
                { id: 'bw-1', name: 'Фанел глазурь', type: 'Фанел', material: 'Глазурь' },
                { id: 'bw-2', name: 'Убивашка', type: 'Прямоток', material: 'Глина' }
            ]
        }
    };

    function load() {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            save(DEMO_DATA);
            return JSON.parse(JSON.stringify(DEMO_DATA));
        }
        try {
            const parsed = JSON.parse(raw);
            return {
                journal: Array.isArray(parsed.journal) ? parsed.journal : [],
                inventory: Array.isArray(parsed.inventory) ? parsed.inventory : [],
                garage: parsed.garage && typeof parsed.garage === 'object'
                    ? parsed.garage
                    : { hookahs: [], bowls: [] }
            };
        } catch (e) {
            console.error('Ошибка чтения localStorage:', e);
            return JSON.parse(JSON.stringify(DEMO_DATA));
        }
    }

    function save(data) {
        const prev = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
        const merged = Object.assign({}, prev, data);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    }

    function addMix(entry) {
        const data = load();
        const newEntry = {
            id: 'mix-' + Date.now(),
            date: new Date().toISOString(),
            ...entry
        };
        data.journal.unshift(newEntry);
        save(data);
        return newEntry;
    }

    function deleteMix(id) {
        const data = load();
        data.journal = data.journal.filter(item => String(item.id) !== String(id));
        save(data);
    }

    function checkBadHistory(selectedTastes, selectedBowl) {
        const data = load();
        const warnings = [];
        data.journal.forEach(item => {
            if (item.ratings && item.ratings.overall <= 2) {
                const matchedTastes = item.mix
                    .filter(m => selectedTastes.includes(m.taste))
                    .map(m => `${m.brand} ${m.taste}`);
                if (matchedTastes.length > 0) {
                    warnings.push('Вкус (' + matchedTastes.join(', ') + ') ранее получил ' + item.ratings.overall + '★: «' + (item.note || 'без заметки') + '»');
                } else if (selectedBowl && item.setup && item.setup.bowl === selectedBowl) {
                    warnings.push('На чаше «' + selectedBowl + '» ранее была неудачная забивка (' + item.ratings.overall + '★).');
                }
            }
        });
        return warnings;
    }

    function exportData() {
        const data = load();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'hookah-diary-' + new Date().toISOString().slice(0, 10) + '.json';
        a.click();
        URL.revokeObjectURL(url);
    }

    function importData(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const parsed = JSON.parse(e.target.result);
                save(parsed);
                location.reload();
            } catch (err) {
                alert('Ошибка: неверный формат JSON-файла.');
            }
        };
        reader.readAsText(file);
    }

    function upsertInventory(brand, taste, status, grams) {
        const data = load();
        const idx = data.inventory.findIndex(
            i => i.brand.toLowerCase() === brand.toLowerCase() && i.taste.toLowerCase() === taste.toLowerCase()
        );
        const parsedG = (grams !== undefined && grams !== null && grams !== '') ? Math.max(0, Math.round(Number(grams))) : null;

        if (idx >= 0) {
            data.inventory[idx].status = status;
            if (parsedG !== null) data.inventory[idx].grams = parsedG;
        } else {
            const item = { id: 'inv-' + Date.now(), brand, taste, status };
            if (parsedG !== null) item.grams = parsedG;
            data.inventory.unshift(item);
        }
        save(data);
    }

    function updateInventoryGrams(id, grams) {
        const data = load();
        const item = data.inventory.find(i => String(i.id) === String(id));
        if (!item) return;
        if (grams === null || grams === '') {
            delete item.grams;
        } else {
            const val = Math.max(0, Math.round(Number(grams) || 0));
            item.grams = val;
            if (val === 0) item.status = 'Закончился';
            else if (val <= 20 && item.status === 'Много') item.status = 'Мало';
            else if (val > 20 && item.status === 'Закончился') item.status = 'Много';
        }
        save(data);
    }

    function deductInventoryFromMix(mixItems, bowlWeight) {
        const weight = Number(bowlWeight) || 18;
        const data = load();
        let deductedCount = 0;

        (mixItems || []).forEach(m => {
            const item = data.inventory.find(
                i => i.brand.toLowerCase() === m.brand.toLowerCase() && i.taste.toLowerCase() === m.taste.toLowerCase()
            );
            if (item && typeof item.grams === 'number') {
                const used = Math.round(((weight * m.percent) / 100) * 10) / 10;
                item.grams = Math.max(0, Math.round((item.grams - used) * 10) / 10);
                if (item.grams === 0) item.status = 'Закончился';
                else if (item.grams <= 20 && item.status === 'Много') item.status = 'Мало';
                deductedCount++;
            }
        });

        if (deductedCount > 0) save(data);
        return deductedCount;
    }

    function updateInventoryStatus(id, status) {
        const data = load();
        const item = data.inventory.find(i => i.id === id);
        if (item) {
            item.status = status;
            save(data);
        }
    }

    function deleteInventory(id) {
        const data = load();
        data.inventory = data.inventory.filter(i => i.id !== id);
        save(data);
    }

    function addGarageHookah(name, height, draw) {
        const data = load();
        data.garage.hookahs.unshift({
            id: 'hk-' + Date.now(),
            name: name,
            height: height,
            draw: draw
        });
        save(data);
    }

    function deleteGarageHookah(id) {
        const data = load();
        data.garage.hookahs = data.garage.hookahs.filter(h => h.id !== id);
        save(data);
    }

    function addGarageBowl(name, type, material) {
        const data = load();
        data.garage.bowls.unshift({
            id: 'bw-' + Date.now(),
            name: name,
            type: type,
            material: material
        });
        save(data);
    }

    function deleteGarageBowl(id) {
        const data = load();
        data.garage.bowls = data.garage.bowls.filter(b => b.id !== id);
        save(data);
    }

    function setDraftMix(entry) {
        sessionStorage.setItem('hookah_draft_mix', JSON.stringify(entry));
    }

    function consumeDraftMix() {
        const raw = sessionStorage.getItem('hookah_draft_mix');
        if (!raw) return null;
        sessionStorage.removeItem('hookah_draft_mix');
        try {
            return JSON.parse(raw);
        } catch (e) {
            return null;
        }
    }

    function toggleFavoriteMix(id) {
        const data = load();
        const item = data.journal.find(x => x.id === id);
        if (item) {
            item.isFavorite = !item.isFavorite;
            save(data);
            return item.isFavorite;
        }
        return false;
    }

    function getSettings() {
        const data = load();
        if (!data.settings) {
            data.settings = {
                mode: 'personal',
                vibration: true,
                bowlWeight: 18
            };
            save(data);
        }
        return data.settings;
    }

    function updateSettings(patch) {
        const data = load();
        data.settings = Object.assign(getSettings(), patch);
        save(data);
        return data.settings;
    }

    function getFullCatalog() {
        const base = JSON.parse(JSON.stringify(window.TOBACCO_CATALOG || {}));
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
        const custom = raw.customCatalog || {};
        Object.keys(custom).forEach(brand => {
            if (!base[brand]) base[brand] = [];
            custom[brand].forEach(taste => {
                if (!base[brand].includes(taste)) base[brand].push(taste);
            });
            base[brand].sort((a, b) => a.localeCompare(b, 'ru', { sensitivity: 'base' }));
        });
        return base;
    }

    function rememberCustomTobacco(brand, taste) {
        const b = (brand || '').trim();
        const t = (taste || '').trim();
        if (!b || !t) return;
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
        if (!raw.customCatalog) raw.customCatalog = {};
        if (!raw.customCatalog[b]) raw.customCatalog[b] = [];
        if (!raw.customCatalog[b].includes(t)) {
            raw.customCatalog[b].push(t);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(raw));
        }
    }

    window.StorageAPI = {
        load,
        save,
        addMix,
        deleteMix,
        checkBadHistory,
        exportData,
        importData,
        upsertInventory,
        updateInventoryStatus,
        deleteInventory,
        addGarageHookah,
        deleteGarageHookah,
        addGarageBowl,
        deleteGarageBowl,
        setDraftMix,
        consumeDraftMix,
        toggleFavoriteMix,
        getSettings,
        updateSettings,
        getFullCatalog,
        rememberCustomTobacco,
		updateInventoryGrams,
		deductInventoryFromMix
    };
})();
