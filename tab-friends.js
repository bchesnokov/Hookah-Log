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
    const cached = JSON.parse(localStorage.getItem('hookah_friends_cache') || 'null');

    try {
        [myProf, feed] = await Promise.all([
            window.CloudAPI.getMyProfile(),
            window.CloudAPI.fetchFriendsFeed()
        ]);
        if (feed.friends.length > 0 || !cached || !cached.feed || cached.feed.friends.length === 0) {
            localStorage.setItem('hookah_friends_cache', JSON.stringify({ myProf, feed }));
        } else if (cached && cached.feed) {
            feed.friends = cached.feed.friends;
        }
    } catch (e) {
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

    const esc = window.UI ? window.UI.esc : (s => String(s || ''));
    const friendsChips = feed.friends.length > 0
        ? feed.friends.map(f =>
            '<span style="display:inline-flex;align-items:center;gap:6px;background:rgba(56,189,248,0.12);color:#e0f2fe;border:1px solid rgba(56,189,248,0.4);padding:6px 12px;border-radius:12px;font-size:13px;font-weight:700;">' +
                '<span style="width:7px;height:7px;border-radius:50%;background:#10b981;"></span>' + esc(f.nickname) +
            '</span>'
          ).join('')
        : '<div style="font-size:12px;color:#64748b;padding:4px 0;">Список пуст — введи ник или код друга выше, чтобы видеть его забивки</div>';

    container.innerHTML =
        '<div class="flex items-center justify-between mb-3">' +
            '<h2 style="margin:0;font-size:20px;font-weight:700;">👥 Тусовка</h2>' +
            '<button type="button" id="fr-edit-nick" style="background:#1e293b;color:#F59E0B;border:1px solid rgba(245,158,11,0.35);padding:5px 10px;border-radius:999px;font-size:12px;font-weight:700;">@' + esc(myNick) + ' ✎</button>' +
        '</div>' +

        '<section class="card">' +
            '<div class="flex items-center justify-between mb-2">' +
                '<span style="font-size:12px;color:#94a3b8;">Твой код для друзей: <strong style="color:var(--accent, #F59E0B);font-size:14px;letter-spacing:1px;">' + myCode + '</strong></span>' +
                '<button type="button" id="fr-copy-code" style="background:#1e293b;color:#cbd5e1;padding:4px 8px;border-radius:8px;font-size:11px;">Копировать</button>' +
            '</div>' +
            '<div class="flex gap-2">' +
                '<input type="text" id="fr-search-inp" placeholder="Ник или 6-значный код друга" class="flex-1">' +
                '<button type="button" id="fr-add-btn" style="background:#F59E0B;color:#0B0F19;font-weight:800;padding:9px 14px;border-radius:12px;">+ Друг</button>' +
            '</div>' +
            '<div style="margin-top:14px;padding-top:12px;border-top:1px solid #1e293b;">' +
                '<div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:#94a3b8;margin-bottom:8px;">Мои друзья (' + feed.friends.length + ')</div>' +
                '<div style="display:flex;flex-wrap:wrap;gap:8px;">' + friendsChips + '</div>' +
            '</div>' +
        '</section>' +
		
		'<div id="fr-achievements-box"></div>' +
		
        '<div id="fr-posts-list"></div>';
		
	if (window.AchievementsUI) {
		const myPostsCount = (feed.posts || []).filter(p => p.user_id === sess.user.id).length;
		window.AchievementsUI.renderShowcase(document.getElementById('fr-achievements-box'), { myPostsCount });
	}

    document.getElementById('fr-copy-code').addEventListener('click', async () => {
        await navigator.clipboard.writeText(myCode).catch(() => {});
        if (window.UI) window.UI.toast('📋 Код дружбы ' + myCode + ' скопирован!');
    });

    document.getElementById('fr-edit-nick').addEventListener('click', () => {
        const modal = document.createElement('div');
        modal.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.82);backdrop-filter:blur(4px);z-index:10000;display:flex;align-items:center;justify-content:center;padding:16px;';
        modal.innerHTML =
            '<div style="background:#0f172a;border:1px solid rgba(245,158,11,0.4);border-radius:20px;padding:20px;width:100%;max-width:340px;box-shadow:0 20px 40px rgba(0,0,0,0.6);">' +
                '<h3 style="margin:0 0 6px;font-size:17px;color:#F59E0B;">✏️ Смена никнейма</h3>' +
                '<p style="margin:0 0 14px;font-size:12px;color:#94a3b8;">Под этим именем твои забивки будут видны в ленте друзей:</p>' +
				'<input type="text" id="fr-nick-modal-inp" value="' + esc(myNick) + '" maxlength="24" placeholder="Введи новый ник..." style="width:100%;margin-bottom:14px;">' +
                '<div class="flex gap-2">' +
                    '<button type="button" id="fr-nick-cancel" class="flex-1" style="background:#1e293b;color:#cbd5e1;padding:10px;border-radius:12px;font-size:13px;font-weight:600;">Отмена</button>' +
                    '<button type="button" id="fr-nick-save" class="flex-1" style="background:#F59E0B;color:#0B0F19;padding:10px;border-radius:12px;font-size:13px;font-weight:800;">Сохранить</button>' +
                '</div>' +
            '</div>';

        document.body.appendChild(modal);
        const inp = modal.querySelector('#fr-nick-modal-inp');
        inp.focus();
        inp.select();

        modal.querySelector('#fr-nick-cancel').addEventListener('click', () => modal.remove());
        modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });

        modal.querySelector('#fr-nick-save').addEventListener('click', async () => {
            const next = inp.value.trim();
            if (!next || next === myNick) {
                modal.remove();
                return;
            }
            const saveBtn = modal.querySelector('#fr-nick-save');
            saveBtn.disabled = true;
            saveBtn.textContent = '...';
            try {
                await window.CloudAPI.updateNickname(next);
                modal.remove();
                if (window.UI) window.UI.toast('✅ Никнейм обновлён!');
                window.renderFriendsTab(container);
            } catch (e) {
                saveBtn.disabled = false;
                saveBtn.textContent = 'Сохранить';
                if (window.UI) window.UI.toast(e.message, true);
            }
        });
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
    const visiblePosts = (feed.posts || []).filter(p => !p.target_user_id || p.target_user_id === sess.user.id || p.user_id === sess.user.id);

    if (visiblePosts.length === 0) {
        postsEl.innerHTML =
            '<div class="card" style="text-align:center;color:#94a3b8;padding:24px;">' +
                'В ленте пока пусто. Отправь забивку другу через «Поделиться» в Журнале или отметь «Поделиться с друзьями» в Конструкторе!' +
            '</div>';
        return;
    }

    const renderPostCard = (p, globalIdx, isDirectToMe) => {
        const mixRows = (p.mix || []).map(m =>
            '<div style="font-size:13px;color:#f8fafc;margin-bottom:3px;">• <strong>' + esc(m.brand) + '</strong> — ' + esc(m.taste) + ' <span style="color:#F59E0B;font-weight:700;">(' + (Number(m.percent) || 0) + '%)</span></div>'
        ).join('');

        const dateStr = p.created_at ? new Date(p.created_at).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
        const setupText = (p.setup && p.setup.bowl) ? (p.setup.bowl + (p.setup.packing ? ', ' + p.setup.packing : '')) : '';

        return (
			'<article class="card" style="' + (isDirectToMe ? 'border-color:var(--accent, #F59E0B);margin-bottom:8px;' : 'margin-bottom:8px;') + '">' +
                '<div class="flex items-center justify-between mb-2">' +
                    '<span style="font-size:12px;color:#94a3b8;font-weight:600;">🕒 ' + dateStr + '</span>' +
                    '<span style="background:rgba(245,158,11,0.18);color:#F59E0B;font-size:12px;font-weight:800;padding:2px 8px;border-radius:8px;">★ ' + (Number(p.rating) || 5) + '/5</span>' +
                '</div>' +
                '<div style="background:#0B0F19;border:1px solid #1e293b;border-radius:12px;padding:10px;margin-bottom:8px;">' +
                    mixRows +
                    (setupText ? '<div style="font-size:11px;color:#94a3b8;margin-top:6px;">🏺 ' + esc(setupText) + '</div>' : '') +
                '</div>' +
                (p.note ? '<div style="font-size:13px;color:#cbd5e1;margin-bottom:10px;">💬 ' + esc(p.note) + '</div>' : '') +
                '<div class="flex gap-2">' +
                    '<button type="button" class="fr-like-btn" data-id="' + esc(p.id) + '" data-likes="' + (Number(p.likes) || 0) + '" style="background:#1e293b;color:#f43f5e;border:1px solid #334155;padding:8px 12px;font-size:12px;font-weight:700;border-radius:10px;">🔥 ' + (Number(p.likes) || 0) + '</button>' +
                    '<button type="button" class="fr-clone-btn flex-1" data-idx="' + globalIdx + '" style="background:#1e293b;color:var(--accent, #F59E0B);border:1px solid var(--accent, #F59E0B);padding:8px;font-size:12px;font-weight:700;border-radius:10px;">💨 Забить у себя</button>' +
                '</div>' +
            '</article>'
        );
    };

    function groupPostsByAuthor(itemsList) {
        const map = {};
        const order = [];
        itemsList.forEach(item => {
            const uid = item.post.user_id || 'unknown';
            if (!map[uid]) {
                map[uid] = { uid, nick: item.post.author_nick || 'Друг', items: [] };
                order.push(uid);
            }
            map[uid].items.push(item);
        });
        return order.map(uid => map[uid]);
    }

    const directItems = [];
    const publicItems = [];
    visiblePosts.forEach((p, idx) => {
        if (p.target_user_id === sess.user.id) {
            directItems.push({ post: p, idx });
        } else {
            publicItems.push({ post: p, idx });
        }
    });

    let openMap = {};
    try {
        openMap = JSON.parse(localStorage.getItem('hookah_friends_acc_v2') || '{}');
    } catch (e) {}

    let html = '';

    // 1. Сворачиваемый блок «🎁 Лично для тебя» с вложенной группировкой по отправителям (по умолчанию всё свёрнуто)
    if (directItems.length > 0) {
        const isDirectOpen = !!openMap['__direct__'];
        const directGroups = groupPostsByAuthor(directItems);

        const innerDirectHtml = directGroups.map(g => {
            const subKey = '__direct_' + g.uid;
            const isSubOpen = !!openMap[subKey];
            return (
                '<div style="margin-left:12px;margin-bottom:8px;padding-left:10px;border-left:2px solid var(--accent, #F59E0B);">' +
                    '<button type="button" class="fr-acc-toggle w-full flex items-center justify-between" data-uid="' + esc(subKey) + '" ' +
                        'style="background:#0B0F19;border:1px solid ' + (isSubOpen ? 'var(--accent, #F59E0B)' : '#334155') + ';padding:10px 14px;border-radius:12px;text-align:left;">' +
                        '<div class="flex items-center gap-2">' +
                            '<strong style="color:#F59E0B;font-size:14px;">от @' + esc(g.nick) + '</strong>' +
                            '<span style="background:#1e293b;color:#cbd5e1;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;">' + g.items.length + ' шт.</span>' +
                        '</div>' +
                        '<span class="fr-acc-arrow" style="color:#F59E0B;font-size:12px;font-weight:800;">' + (isSubOpen ? '▲' : '▼') + '</span>' +
                    '</button>' +
                    '<div class="fr-acc-body ' + (isSubOpen ? '' : 'hidden') + '" data-uid="' + esc(subKey) + '" style="margin-top:8px;margin-left:12px;padding-left:10px;border-left:2px solid #334155;">' +
                        g.items.map(item => renderPostCard(item.post, item.idx, true)).join('') +
                    '</div>' +
                '</div>'
            );
        }).join('');

        html +=
            '<div style="margin-bottom:14px;">' +
				'<button type="button" class="fr-acc-toggle w-full flex items-center justify-between" data-uid="__direct__" ' +
					'style="background:#0f172a;border:1px solid var(--accent, #F59E0B);padding:13px 16px;border-radius:16px;text-align:left;">' +
					'<div class="flex items-center gap-2">' +
                        '<strong style="color:#F59E0B;font-size:15px;">🎁 Лично для тебя</strong>' +
                        '<span style="background:rgba(245,158,11,0.18);color:#F59E0B;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;">' + directItems.length + ' шт.</span>' +
                    '</div>' +
                    '<span class="fr-acc-arrow" style="color:#F59E0B;font-size:13px;font-weight:800;">' + (isDirectOpen ? '▲' : '▼') + '</span>' +
                '</button>' +
                '<div class="fr-acc-body ' + (isDirectOpen ? '' : 'hidden') + '" data-uid="__direct__" style="margin-top:8px;">' +
                    innerDirectHtml +
                '</div>' +
            '</div>';
    }

    // 2. Общая лента друзей (все авторы по умолчанию свёрнуты)
    if (publicItems.length > 0) {
        const publicGroups = groupPostsByAuthor(publicItems);
        html += '<div style="font-size:12px;font-weight:700;color:#94a3b8;margin:4px 0 8px 4px;">🌍 Общая лента друзей</div>';

        publicGroups.forEach(g => {
            const isOpen = !!openMap[g.uid];
            html +=
                '<div style="margin-bottom:10px;">' +
                    '<button type="button" class="fr-acc-toggle w-full flex items-center justify-between" data-uid="' + esc(g.uid) + '" ' +
						'style="background:#0f172a;border:1px solid ' + (isOpen ? 'var(--accent, #F59E0B)' : '#1e293b') + ';padding:13px 16px;border-radius:16px;text-align:left;">' +
                        '<div class="flex items-center gap-2">' +
                            '<strong style="color:#38bdf8;font-size:15px;">@' + esc(g.nick) + '</strong>' +
                            '<span style="background:#1e293b;color:#94a3b8;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;">' + g.items.length + ' шт.</span>' +
                        '</div>' +
                        '<span class="fr-acc-arrow" style="color:#F59E0B;font-size:13px;font-weight:800;">' + (isOpen ? '▲' : '▼') + '</span>' +
                    '</button>' +
					'<div class="fr-acc-body ' + (isOpen ? '' : 'hidden') + '" data-uid="' + esc(g.uid) + '" style="margin-top:8px;margin-left:12px;padding-left:10px;border-left:2px solid var(--accent, #F59E0B);">' +
                        g.items.map(item => renderPostCard(item.post, item.idx, false)).join('') +
                    '</div>' +
                '</div>';
        });
    }

    postsEl.innerHTML = html;

    postsEl.querySelectorAll('.fr-acc-toggle').forEach(btn => {
        btn.addEventListener('click', () => {
            const uid = btn.dataset.uid;
            const body = postsEl.querySelector('.fr-acc-body[data-uid="' + uid + '"]');
            const arrow = btn.querySelector('.fr-acc-arrow');
            if (!body) return;

            const willOpen = body.classList.contains('hidden');
            body.classList.toggle('hidden', !willOpen);
            if (uid !== '__direct__') {
                btn.style.borderColor = willOpen ? 'var(--accent, #F59E0B)' : '#1e293b';
            }
            if (arrow) arrow.textContent = willOpen ? '▲' : '▼';

            openMap[uid] = willOpen;
            localStorage.setItem('hookah_friends_acc_v2', JSON.stringify(openMap));
        });
    });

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
            const post = visiblePosts[parseInt(btn.dataset.idx, 10)];
            if (!post || !window.StorageAPI) return;
            window.StorageAPI.setDraftMix({ mix: post.mix, setup: post.setup || {} });
            if (window.UI) window.UI.toast('💨 Рецепт перенесён в Конструктор!');
            const cTab = document.querySelector('.tab[data-tab="constructor"]');
            if (cTab) cTab.click();
        });
    });
};
