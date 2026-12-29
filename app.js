document.addEventListener('DOMContentLoaded', () => {
    if (window.HookahTimer) {
        window.HookahTimer.init();
    }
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
	
    // Тихая автопроверка обновлений при каждом открытии приложения
    setTimeout(async () => {
        try {
            const remoteVersion = await fetchRemoteSwVersion();
            const currentVersion = localStorage.getItem('hookah_active_version');

            if (!remoteVersion) return;
            if (!currentVersion) {
                localStorage.setItem('hookah_active_version', remoteVersion);
                return;
            }

            if (remoteVersion !== currentVersion) {
                const banner = document.createElement('div');
                banner.style.cssText =
                    'position:fixed;top:14px;left:12px;right:12px;z-index:110;' +
                    'background:#0f172a;border:1px solid #F59E0B;border-radius:16px;' +
                    'padding:12px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;' +
                    'box-shadow:0 14px 30px rgba(0,0,0,0.65);';
                banner.innerHTML =
                    '<div style="font-size:13px;color:#f8fafc;line-height:1.3;">' +
                        '<strong style="color:#F59E0B;">✨ Вышла новая версия!</strong><br>' +
                        '<span style="font-size:11px;color:#94a3b8;">Нажмите, чтобы применить свежие функции</span>' +
                    '</div>' +
                    '<button type="button" id="auto-upd-apply" style="background:#F59E0B;color:#0B0F19;font-weight:800;padding:8px 12px;border-radius:10px;font-size:12px;white-space:nowrap;">Обновить</button>';

                document.body.appendChild(banner);

                banner.querySelector('#auto-upd-apply').addEventListener('click', () => {
                    if (versionBtn) versionBtn.click();
                });
            }
        } catch (e) {}
    }, 1500);
	
    const tabs = document.querySelectorAll('.tab');
    const content = document.getElementById('content');
	let currentTab = sessionStorage.getItem('hookah_active_tab') || 'constructor';

	function switchTab(tabName) {
        currentTab = tabName;
        sessionStorage.setItem('hookah_active_tab', currentTab);
        document.querySelectorAll('.tab').forEach(t => {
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
                }
                break;

            case 'inventory': {
                const isVenue = window.SettingsUI && window.SettingsUI.get().mode === 'venue';
                if (isVenue && typeof window.renderWarehouseTab === 'function') {
                    window.renderWarehouseTab(content);
                } else if (typeof window.renderInventoryTab === 'function') {
                    window.renderInventoryTab(content);
                }
                break;
            }
                break;

            case 'garage':
                if (typeof window.renderGarageTab === 'function') {
                    window.renderGarageTab(content);
                }
                break;

            case 'venue':
                if (typeof window.renderVenueTab === 'function') {
                    window.renderVenueTab(content);
                }
                break;
			
            case 'friends':
                localStorage.setItem('hookah_friends_seen_at', new Date().toISOString());
                const badge = document.getElementById('friends-unread-dot');
                if (badge) badge.remove();
                if (typeof window.renderFriendsTab === 'function') {
                    window.renderFriendsTab(content);
                }
                break;
        }
    }
    window.switchTab = switchTab;

    document.querySelector('nav').addEventListener('click', (e) => {
        const tabBtn = e.target.closest('.tab');
        if (tabBtn && tabBtn.dataset.tab) {
            switchTab(tabBtn.dataset.tab);
        }
    });

    if (window.QrGuestUI && window.QrGuestUI.checkAndOpen()) {
        return;
    }

    const isVenue = window.SettingsUI && window.SettingsUI.get().mode === 'venue';
    if (currentTab === 'venue' && !isVenue) currentTab = 'constructor';
    if (currentTab === 'friends' && isVenue) currentTab = 'constructor';

    switchTab(currentTab);
	
	if (window.CloudAPI && window.CloudAPI.getSession() && !isVenue) {
        window.CloudAPI.checkUnreadDirectPosts().then(cnt => {
            if (cnt > 0 && currentTab !== 'friends') {
                const fTab = document.querySelector('.tab[data-tab="friends"]');
                if (fTab && !document.getElementById('friends-unread-dot')) {
                    fTab.style.position = 'relative';
                    const dot = document.createElement('span');
                    dot.id = 'friends-unread-dot';
                    dot.textContent = cnt > 9 ? '9+' : String(cnt);
                    dot.style.cssText = 'position:absolute;top:4px;right:16%;background:#ef4444;color:#fff;font-size:10px;font-weight:800;min-width:16px;height:16px;border-radius:999px;display:flex;align-items:center;justify-content:center;padding:0 4px;box-shadow:0 0 0 2px #0f172a;';
                    fTab.appendChild(dot);
                }
            }
        }).catch(() => {});
    }
});
