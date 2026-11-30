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
	
    // Проверка статуса после перезагрузки
    if (sessionStorage.getItem('hookah_just_updated') === '1') {
        sessionStorage.removeItem('hookah_just_updated');
        setTimeout(() => {
            if (window.UI) window.UI.toast('✅ Приложение успешно обновлено!');
        }, 350);
    }

    async function fetchRemoteSwVersion() {
        const res = await fetch('./sw.js?nocache=' + Date.now(), { cache: 'no-store' });
        const swText = await res.text();
        const match = swText.match(/CACHE_NAME\s*=\s*['"]([^'"]+)['"]/);
        return match ? match.at(1) : null;
    }

    // Запоминаем текущую версию при первом открытии
    if (!localStorage.getItem('hookah_active_version')) {
        fetchRemoteSwVersion().then(v => {
            if (v) localStorage.setItem('hookah_active_version', v);
        }).catch(() => {});
    }

    const versionBtn = document.getElementById('header-badge');
    if (versionBtn) {
        versionBtn.addEventListener('click', async () => {
            if (window.UI) window.UI.toast('🔄 Проверяем обновления...');
            try {
                const remoteVersion = await fetchRemoteSwVersion();
                const currentVersion = localStorage.getItem('hookah_active_version');

                if (remoteVersion && currentVersion === remoteVersion) {
                    if (window.UI) window.UI.toast('✨ У вас последняя версия');
                    return;
                }

                if (remoteVersion) {
                    localStorage.setItem('hookah_active_version', remoteVersion);
                }

                if ('serviceWorker' in navigator) {
                    const reg = await navigator.serviceWorker.getRegistration();
                    if (reg) await reg.update();
                }
                if ('caches' in window) {
                    const keys = await caches.keys();
                    await Promise.all(keys.map(k => caches.delete(k)));
                }

                sessionStorage.setItem('hookah_just_updated', '1');
                setTimeout(() => {
                    window.location.reload();
                }, 450);
            } catch (e) {
                if (window.UI) window.UI.toast('⚠️ Нет сети для проверки обновлений', true);
            }
        });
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