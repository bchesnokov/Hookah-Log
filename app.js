document.addEventListener('DOMContentLoaded', () => {
    if (window.location.hash && window.location.hash.startsWith('#mix=') && window.ShareAPI) {
        const sharedRecipe = window.ShareAPI.decodeMix(window.location.hash.slice(5));
        if (sharedRecipe) {
            window.StorageAPI.setDraftMix(sharedRecipe);
            history.replaceState(null, '', window.location.pathname);
            setTimeout(() => {
                if (window.UI) window.UI.toast('🎁 Рецепт друга загружен в Конструктор!');
            }, 300);
        }
    }
	
    const tabs = document.querySelectorAll('.tab');
    const content = document.getElementById('content');
    let currentTab = 'constructor';

    function switchTab(tabName) {
        currentTab = tabName;
        tabs.forEach(t => {
            t.classList.toggle('active', t.dataset.tab === currentTab);
        });

        content.innerHTML = '';
        switch (currentTab) {
            case 'constructor':
                if (typeof window.renderConstructorTab === 'function') {
                    window.renderConstructorTab(content);
                }
                break;

            case 'journal':
                if (typeof window.renderJournalTab === 'function') {
                    window.renderJournalTab(content);
                } else {
                    const count = window.StorageAPI.load().journal.length;
                    content.innerHTML = `
                        <div class="card">
                            <h2 class="text-xl font-bold text-amber-400 mb-2">Журнал и Аналитика</h2>
                            <p class="text-sm text-slate-300">Записей в базе: <strong>${count}</strong>. Модуль <code>tab-journal.js</code> готов к подключению.</p>
                        </div>`;
                }
                break;

            case 'inventory':
                if (typeof window.renderInventoryTab === 'function') {
                    window.renderInventoryTab(content);
                } else {
                    const count = window.StorageAPI.load().inventory.length;
                    content.innerHTML = `
                        <div class="card">
                            <h2 class="text-xl font-bold text-amber-400 mb-2">Моя полка</h2>
                            <p class="text-sm text-slate-300">Банок на полке: <strong>${count}</strong>. Модуль <code>tab-inventory.js</code> готов к подключению.</p>
                        </div>`;
                }
                break;

            case 'garage':
                if (typeof window.renderGarageTab === 'function') {
                    window.renderGarageTab(content);
                } else {
                    const db = window.StorageAPI.load();
                    content.innerHTML = `
                        <div class="card">
                            <h2 class="text-xl font-bold text-amber-400 mb-2">Мой гараж и Таймер</h2>
                            <p class="text-sm text-slate-300">Кальянов: <strong>${db.garage.hookahs.length}</strong>, чаш: <strong>${db.garage.bowls.length}</strong>. Модуль <code>tab-garage.js</code> готов к подключению.</p>
                        </div>`;
                }
                break;
        }
    }

    tabs.forEach(tab => {
        tab.addEventListener('click', () => switchTab(tab.dataset.tab));
    });

    switchTab('constructor');
});