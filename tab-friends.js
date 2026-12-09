window.renderFriendsTab = async function (container) {
    const sess = window.CloudAPI ? window.CloudAPI.getSession() : null;

    if (!sess || !sess.user) {
        container.innerHTML =
            '<div class="card" style="text-align:center;padding:30px 18px;">' +
                '<div style="font-size:36px;margin-bottom:8px;">👥</div>' +
                '<h3 style="margin:0 0 8px 0;color:#F59E0B;">Тусовка и забивки друзей</h3>' +
                '<p style="font-size:13px;color:#94a3b8;margin-bottom:16px;">Войдите в облачный аккаунт по почте, чтобы добавлять друзей и делиться лучшими миксами.</p>' +
                '<button type="button" id="fr-open-login" style="background:#F59E0B;color:#0B0F19;font-weight:800;padding:11px 20px;border-radius:12px;">☁️ Войти в аккаунт</button>' +
            '</div>';
        document.getElementById('fr-open-login').addEventListener('click', () => {
            if (window.SettingsUI) window.SettingsUI.open();
        });
        return;
    }

    container.innerHTML = '<div class="card" style="text-align:center;padding:24px;color:#94a3b8;">⏳ Загружаем ленту друзей...</div>';

    let myProf = null;
    let feed = { friends: [], posts: [] };
    try {
        [myProf, feed] = await Promise.all([
            window.CloudAPI.getMyProfile(),
            window.CloudAPI.fetchFriendsFeed()
        ]);
        localStorage.setItem('hookah_friends_cache', JSON.stringify({ myProf, feed }));
    } catch (e) {
        const cached = JSON.parse(localStorage.getItem('hookah_friends_cache') || 'null');
        if (cached) {
            myProf = cached.myProf;
            feed = cached.feed;
            if (window.UI) window.UI.toast('📡 Слабая сеть: показана сохранённая лента', true);
        } else {
            container.innerHTML =
                '<div class="card" style="text-align:center;padding:24px;">' +
                    '<h3 style="color:#f87171;">Нет связи с облаком</h3>' +
                    '<p style="font-size:13px;color:#94a3b8;margin-bottom:14px;">Мобильный оператор ограничивает доступ к серверу или пропал интернет.</p>' +
                    '<button type="button" id="fr-retry-btn" style="background:#F59E0B;color:#0B0F19;font-weight:700;padding:9px 16px;border-radius:10px;">🔄 Повторить</button>' +
                '</div>';
            document.getElementById('fr-retry-btn').addEventListener('click', () => window.renderFriendsTab(container));
            return;
        }
    }

    const myNick = (myProf && myProf.nickname) ? myProf.nickname : (sess.user.email || 'user').split('@')[0];
    const myCode = (myProf && myProf.friend_code) ? myProf.friend_code : '------';

    const friendsChips = feed.friends.length > 0
        ? feed.friends.map(f =>
            '<span style="background:#1e293b;color:#38bdf8;border:1px solid #334155;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;">👤 ' + f.nickname + '</span>'
          ).join(' ')
        : '<span style="font-size:12px;color:#94a3b8;">Пока никого нет — добавь первого друга ниже!</span>';

    container.innerHTML =
        '<div class="flex items-center justify-between mb-3">' +
            '<h2 style="margin:0;font-size:20px;font-weight:700;">👥 Тусовка</h2>' +
            '<button type="button" id="fr-edit-nick" style="background:#1e293b;color:#F59E0B;border:1px solid rgba(245,158,11,0.35);padding:5px 10px;border-radius:999px;font-size:12px;font-weight:700;">@' + myNick + ' ✎</button>' +
        '</div>' +

        '<section class="card">' +
            '<div class="flex items-center justify-between mb-2">' +
                '<span style="font-size:12px;color:#94a3b8;">Твой код для друзей: <strong style="color:#10b981;font-size:14px;letter-spacing:1px;">' + myCode + '</strong></span>' +
                '<button type="button" id="fr-copy-code" style="background:#1e293b;color:#cbd5e1;padding:4px 8px;border-radius:8px;font-size:11px;">Копировать</button>' +
            '</div>' +
            '<div class="flex gap-2">' +
                '<input type="text" id="fr-search-inp" placeholder="Ник или 6-значный код друга" class="flex-1">' +
                '<button type="button" id="fr-add-btn" style="background:#F59E0B;color:#0B0F19;font-weight:800;padding:9px 14px;border-radius:12px;">+ Друг</button>' +
            '</div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;">' + friendsChips + '</div>' +
        '</section>' +

        '<div id="fr-posts-list"></div>';

    document.getElementById('fr-copy-code').addEventListener('click', async () => {
        await navigator.clipboard.writeText(myCode).catch(() => {});
        if (window.UI) window.UI.toast('📋 Код дружбы ' + myCode + ' скопирован!');
    });

    document.getElementById('fr-edit-nick').addEventListener('click', async () => {
        const next = prompt('Новый никнейм (на латинице или кириллице):', myNick);
        if (!next || !next.trim() || next.trim() === myNick) return;
        try {
            await window.CloudAPI.updateNickname(next.trim());
            if (window.UI) window.UI.toast('✅ Никнейм обновлён!');
            window.renderFriendsTab(container);
        } catch (e) {
            if (window.UI) window.UI.toast(e.message, true);
        }
    });

    document.getElementById('fr-add-btn').addEventListener('click', async () => {
        const q = document.getElementById('fr-search-inp').value.trim();
        if (!q) return;
        try {
            const addedNick = await window.CloudAPI.addFriendByQuery(q);
            if (window.UI) window.UI.toast('🎉 ' + addedNick + ' добавлен в друзья!');
            window.renderFriendsTab(container);
        } catch (e) {
            if (window.UI) window.UI.toast(e.message, true);
        }
    });
    const postsEl = document.getElementById('fr-posts-list');
    if (!feed.posts || feed.posts.length === 0) {
        postsEl.innerHTML =
            '<div class="card" style="text-align:center;color:#94a3b8;padding:24px;">' +
                'В ленте пока пусто. Отметь «Поделиться с друзьями» при сохранении своей забивки в Конструкторе!' +
            '</div>';
        return;
    }

    postsEl.innerHTML = feed.posts.map((p, idx) => {
        const mixRows = (p.mix || []).map(m =>
            '<div style="font-size:13px;color:#f8fafc;margin-bottom:3px;">• <strong>' + m.brand + '</strong> — ' + m.taste + ' <span style="color:#F59E0B;font-weight:700;">(' + m.percent + '%)</span></div>'
        ).join('');

        const dateStr = p.created_at ? new Date(p.created_at).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
        const setupText = (p.setup && p.setup.bowl) ? (p.setup.bowl + (p.setup.packing ? ', ' + p.setup.packing : '')) : '';

        return (
            '<article class="card">' +
                '<div class="flex items-center justify-between mb-2">' +
                    '<div><strong style="color:#38bdf8;font-size:14px;">@' + (p.author_nick || 'Друг') + '</strong> <span style="font-size:11px;color:#64748b;">• ' + dateStr + '</span></div>' +
                    '<span style="background:rgba(245,158,11,0.18);color:#F59E0B;font-size:12px;font-weight:800;padding:2px 8px;border-radius:8px;">★ ' + (p.rating || 5) + '/5</span>' +
                '</div>' +
                '<div style="background:#0B0F19;border:1px solid #1e293b;border-radius:12px;padding:10px;margin-bottom:8px;">' +
                    mixRows +
                    (setupText ? '<div style="font-size:11px;color:#94a3b8;margin-top:6px;">🏺 ' + setupText + '</div>' : '') +
                '</div>' +
                (p.note ? '<div style="font-size:13px;color:#cbd5e1;margin-bottom:10px;">💬 ' + p.note + '</div>' : '') +
                '<div class="flex gap-2">' +
                    '<button type="button" class="fr-like-btn" data-id="' + p.id + '" data-likes="' + (p.likes || 0) + '" style="background:#1e293b;color:#f43f5e;border:1px solid #334155;padding:8px 12px;font-size:12px;font-weight:700;border-radius:10px;">🔥 ' + (p.likes || 0) + '</button>' +
                    '<button type="button" class="fr-clone-btn flex-1" data-idx="' + idx + '" style="background:#1e293b;color:#10b981;border:1px solid rgba(16,185,129,0.35);padding:8px;font-size:12px;font-weight:700;border-radius:10px;">💨 Забить у себя</button>' +
                '</div>' +
            '</article>'
        );
    }).join('');

    postsEl.querySelectorAll('.fr-like-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            btn.disabled = true;
            const cur = parseInt(btn.dataset.likes, 10) || 0;
            btn.textContent = '🔥 ' + (cur + 1);
            await window.CloudAPI.likeFriendPost(btn.dataset.id, cur).catch(() => {});
        });
    });

    postsEl.querySelectorAll('.fr-clone-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const post = feed.posts[parseInt(btn.dataset.idx, 10)];
            if (!post || !window.StorageAPI) return;
            window.StorageAPI.setDraftMix({ mix: post.mix, setup: post.setup || {} });
            if (window.UI) window.UI.toast('💨 Рецепт перенесён в Конструктор!');
            const cTab = document.querySelector('.tab[data-tab="constructor"]');
            if (cTab) cTab.click();
        });
    });
};
