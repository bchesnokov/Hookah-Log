window.CloudAPI = {
    URL: 'https://qfistujbhkmtonxennms.supabase.co',
    KEY: 'sb_publishable_Wzh2ScC_Sn1kjVdxBPwoPA_Xj0sjY3n',

    getSession: function () {
        try {
            return JSON.parse(localStorage.getItem('hookah_cloud_session') || 'null');
        } catch (e) {
            return null;
        }
    },

    saveSession: function (sess) {
        if (sess) {
            localStorage.setItem('hookah_cloud_session', JSON.stringify(sess));
        } else {
            localStorage.removeItem('hookah_cloud_session');
        }
    },

    headers: function (useUserToken) {
        const sess = this.getSession();
        const token = (useUserToken && sess && sess.access_token) ? sess.access_token : this.KEY;
        return {
            'apikey': this.KEY,
            'Authorization': 'Bearer ' + token,
            'Content-Type': 'application/json'
        };
    },

    sendOtp: async function (email) {
        const res = await fetch(this.URL + '/auth/v1/otp', {
            method: 'POST',
            headers: this.headers(false),
            body: JSON.stringify({
                email: email.trim(),
                create_user: true
            })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            throw new Error(data.msg || data.error_description || data.message || ('Ошибка ' + res.status));
        }
        return true;
    },

    verifyOtp: async function (email, tokenCode) {
        const res = await fetch(this.URL + '/auth/v1/verify', {
            method: 'POST',
            headers: this.headers(false),
            body: JSON.stringify({ email: email.trim(), token: tokenCode.trim(), type: 'email' })
        });
        const data = await res.json();
        if (!res.ok || !data.access_token) {
            throw new Error(data.error_description || data.msg || 'Неверный или просроченный код');
        }
        this.saveSession({
            access_token: data.access_token,
            refresh_token: data.refresh_token,
            user: data.user
        });
        await this.ensureProfile(data.user);
        return data.user;
    },

    ensureProfile: async function (user) {
        if (!user || !user.id) return;
        const defaultNick = (user.email || 'user').split('@')[0];
        await this.authFetch('/rest/v1/profiles?on_conflict=id', {
            method: 'POST',
            headers: { 'Prefer': 'resolution=ignore-duplicates' },
            body: JSON.stringify([{ id: user.id, nickname: defaultNick }])
        });
    },
	
    syncUp: async function () {
        let sess = this.getSession();
        if (!sess || !sess.user) throw new Error('Сначала войдите в аккаунт');

        const personalData = window.StorageAPI ? window.StorageAPI.load() : {};
        const venueData = window.VenueAPI ? window.VenueAPI.load() : {};
        const payload = JSON.stringify([{
            user_id: sess.user.id,
            personal_data: personalData,
            venue_data: venueData,
            updated_at: new Date().toISOString()
        }]);

        let res = await fetch(this.URL + '/rest/v1/user_backups?on_conflict=user_id', {
            method: 'POST',
            headers: Object.assign({}, this.headers(true), { 'Prefer': 'resolution=merge-duplicates' }),
            body: payload
        });

        if (res.status === 401 && await this.refreshSession()) {
            res = await fetch(this.URL + '/rest/v1/user_backups?on_conflict=user_id', {
                method: 'POST',
                headers: Object.assign({}, this.headers(true), { 'Prefer': 'resolution=merge-duplicates' }),
                body: payload
            });
        }

        if (!res.ok) throw new Error('Ошибка сохранения в облако (перезайдите в аккаунт)');
        await this.publishVenueMenu();
        return true;
    },

    syncDown: async function () {
        const sess = this.getSession();
        if (!sess || !sess.user) throw new Error('Сначала войдите в аккаунт');

        const url = this.URL + '/rest/v1/user_backups?user_id=eq.' + sess.user.id + '&select=*';
        let res = await fetch(url, { method: 'GET', headers: this.headers(true) });

        if (res.status === 401 && await this.refreshSession()) {
            res = await fetch(url, { method: 'GET', headers: this.headers(true) });
        }

        const rows = await res.json();
        if (!res.ok) throw new Error('Ошибка загрузки из облака');
        if (!Array.isArray(rows) || rows.length === 0) return false;

        const backup = rows[0];
        if (backup.personal_data && Object.keys(backup.personal_data).length > 0 && window.StorageAPI) {
            window.StorageAPI.save(backup.personal_data);
        }
        if (backup.venue_data && Object.keys(backup.venue_data).length > 0 && window.VenueAPI) {
            window.VenueAPI.save(backup.venue_data);
        }
        return true;
    },

    publishVenueMenu: async function () {
        const sess = this.getSession();
        if (!sess || !sess.user) return;

        const wh = window.VenueAPI ? window.VenueAPI.getWarehouse() : { tobacco: [] };
        const available = (wh.tobacco || [])
            .filter(t => (Number(t.grams) || 0) >= 15)
            .map(t => ({ brand: t.brand, taste: t.taste }));

        const journal = window.StorageAPI ? (window.StorageAPI.load().journal || []) : [];
        const topRecipes = journal
            .filter(j => j.favorite || (j.ratings && j.ratings.overall >= 4))
            .slice(0, 20)
            .map(j => ({
                id: j.id,
                mix: j.mix,
                note: j.note || '',
                rating: j.ratings ? j.ratings.overall : 5
            }));

        await fetch(this.URL + '/rest/v1/venue_menus?on_conflict=venue_id', {
            method: 'POST',
            headers: Object.assign({}, this.headers(true), { 'Prefer': 'resolution=merge-duplicates' }),
            body: JSON.stringify([{
                venue_id: sess.user.id,
                available_tobacco: available,
                top_recipes: topRecipes,
                updated_at: new Date().toISOString()
            }])
        });
    },

    fetchPublicMenu: async function (venueId) {
        const res = await fetch(this.URL + '/rest/v1/venue_menus?venue_id=eq.' + encodeURIComponent(venueId) + '&select=*', {
            method: 'GET',
            headers: this.headers(false)
        });
        const rows = await res.json();
        return (Array.isArray(rows) && rows.length > 0) ? rows[0] : null;
    },

    sendGuestOrder: async function (venueId, tableName, guestMix, comment, rating) {
        const res = await fetch(this.URL + '/rest/v1/qr_orders', {
            method: 'POST',
            headers: this.headers(false),
            body: JSON.stringify([{
                venue_id: venueId,
                table_name: tableName || 'Стол',
                guest_mix: guestMix,
                comment: comment || '',
                rating: Number(rating) || 5,
                status: 'new'
            }])
        });
        if (!res.ok) throw new Error('Не удалось отправить заказ');
        return true;
    },

    refreshSession: async function () {
        const sess = this.getSession();
        if (!sess || !sess.refresh_token) return false;

        const res = await fetch(this.URL + '/auth/v1/token?grant_type=refresh_token', {
            method: 'POST',
            headers: this.headers(false),
            body: JSON.stringify({ refresh_token: sess.refresh_token })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.access_token) {
            this.saveSession(null);
            return false;
        }
        this.saveSession({
            access_token: data.access_token,
            refresh_token: data.refresh_token || sess.refresh_token,
            user: data.user || sess.user
        });
        return true;
    },

    authFetch: async function (path, options) {
        const doRequest = async () => {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 7000);
            const opts = Object.assign({ method: 'GET', signal: controller.signal }, options);
            opts.headers = Object.assign({}, this.headers(true), opts.headers || {});
            try {
                return await fetch(this.URL + path, opts);
            } finally {
                clearTimeout(timer);
            }
        };

        let res;
        try {
            res = await doRequest();
        } catch (err) {
            await new Promise(r => setTimeout(r, 500));
            res = await doRequest();
        }

        if (res.status === 401 && await this.refreshSession()) {
            res = await doRequest();
        }
        return res;
    },

    getMyProfile: async function () {
        const sess = this.getSession();
        if (!sess || !sess.user) return null;
        const res = await this.authFetch('/rest/v1/profiles?id=eq.' + sess.user.id + '&select=*');
        const rows = await res.json().catch(() => []);
        return (Array.isArray(rows) && rows.length > 0) ? rows[0] : null;
    },

    updateNickname: async function (newNick) {
        const sess = this.getSession();
        if (!sess || !sess.user || !newNick.trim()) return false;
        const res = await this.authFetch('/rest/v1/profiles?id=eq.' + sess.user.id, {
            method: 'PATCH',
            body: JSON.stringify({ nickname: newNick.trim() })
        });
        if (!res.ok) throw new Error('Этот никнейм уже занят');
        return true;
    },

    addFriendByQuery: async function (query) {
        const sess = this.getSession();
        if (!sess || !sess.user) throw new Error('Войдите в облачный аккаунт');
        const q = query.trim();
        if (!q) return;

        const res = await this.authFetch('/rest/v1/rpc/find_friend_by_query', {
            method: 'POST',
            body: JSON.stringify({ q: q })
        });
        const users = await res.json().catch(() => []);
        if (!Array.isArray(users) || users.length === 0) throw new Error('Пользователь не найден');

        const target = users[0];
        if (target.id === sess.user.id) throw new Error('Нельзя добавить самого себя');

        const addRes = await this.authFetch('/rest/v1/friendships', {
            method: 'POST',
            body: JSON.stringify([{ user_id: sess.user.id, friend_id: target.id }])
        });
        if (!addRes.ok) throw new Error('Уже в друзьях или ошибка');
        return target.nickname;
    },

    fetchFriendsFeed: async function () {
        const sess = this.getSession();
        if (!sess || !sess.user) return { friends: [], posts: [] };

        const fRes = await this.authFetch(
            '/rest/v1/friendships?or=(user_id.eq.' + sess.user.id + ',friend_id.eq.' + sess.user.id + ')&select=*'
        );
        if (!fRes.ok) throw new Error('Не удалось загрузить список друзей');
        const fRows = await fRes.json().catch(() => []);

        const friendIds = new Set([sess.user.id]);
        (Array.isArray(fRows) ? fRows : []).forEach(r => {
            friendIds.add(r.user_id);
            friendIds.add(r.friend_id);
        });

        const idsList = Array.from(friendIds).join(',');
        const pRes = await this.authFetch('/rest/v1/friend_posts?user_id=in.(' + idsList + ')&order=created_at.desc&limit=30');
        if (!pRes.ok) throw new Error('Не удалось загрузить ленту');
        const posts = await pRes.json().catch(() => []);

        const profRes = await this.authFetch('/rest/v1/rpc/get_my_friends_profiles', {
            method: 'POST',
            body: JSON.stringify({})
        });
        const profiles = await profRes.json().catch(() => []);

        const otherIds = Array.from(friendIds).filter(id => id !== sess.user.id);
        const profMap = {};
        (Array.isArray(profiles) ? profiles : []).forEach(p => {
            profMap[p.id] = p;
        });

        const friendsList = otherIds.map(id => {
            if (profMap[id]) return profMap[id];
            const postFromFriend = (Array.isArray(posts) ? posts : []).find(pt => pt.user_id === id);
            return {
                id: id,
                nickname: postFromFriend ? postFromFriend.author_nick : ('Друг #' + id.slice(0, 4)),
                friend_code: ''
            };
        });

        return {
            friends: friendsList,
            posts: Array.isArray(posts) ? posts : []
        };
    },

    publishFriendPost: async function (entry, targetUserId) {
        const sess = this.getSession();
        if (!sess || !sess.user) return;
        const prof = await this.getMyProfile();
        const nick = (prof && prof.nickname) ? prof.nickname : (sess.user.email || 'Друг').split('@')[0];

        const payload = {
            user_id: sess.user.id,
            author_nick: nick,
            mix: entry.mix || [],
            setup: entry.setup || {},
            rating: (entry.ratings && entry.ratings.overall) ? entry.ratings.overall : 5,
            note: entry.note || ''
        };
        if (targetUserId) payload.target_user_id = targetUserId;

        const res = await this.authFetch('/rest/v1/friend_posts', {
            method: 'POST',
            body: JSON.stringify([payload])
        });
        if (!res.ok) throw new Error('Не удалось отправить рецепт');
    },

    checkUnreadDirectPosts: async function () {
        const sess = this.getSession();
        if (!sess || !sess.user) return 0;
        const lastSeen = localStorage.getItem('hookah_friends_seen_at') || '1970-01-01T00:00:00Z';
        const res = await this.authFetch(
            '/rest/v1/friend_posts?target_user_id=eq.' + sess.user.id +
            '&created_at=gt.' + encodeURIComponent(lastSeen) + '&select=id'
        );
        if (!res.ok) return 0;
        const rows = await res.json().catch(() => []);
        return Array.isArray(rows) ? rows.length : 0;
    },

    likeFriendPost: async function (postId, currentLikes) {
        await this.authFetch('/rest/v1/friend_posts?id=eq.' + postId, {
            method: 'PATCH',
            body: JSON.stringify({ likes: (Number(currentLikes) || 0) + 1 })
        });
    },
	
	fetchQrOrders: async function () {
        const sess = this.getSession();
        if (!sess || !sess.user) return [];
        const res = await this.authFetch(
            '/rest/v1/qr_orders?venue_id=eq.' + sess.user.id + '&status=eq.new&order=created_at.desc'
        );
        const rows = await res.json().catch(() => []);
        return Array.isArray(rows) ? rows : [];
    },

    completeQrOrder: async function (orderId) {
        await this.authFetch('/rest/v1/qr_orders?id=eq.' + orderId, {
            method: 'PATCH',
            body: JSON.stringify({ status: 'done' })
        });
    },

    deleteAccountData: async function () {
        const sess = this.getSession();
        if (!sess || !sess.user) return;
        await fetch(this.URL + '/rest/v1/user_backups?user_id=eq.' + sess.user.id, {
            method: 'DELETE',
            headers: this.headers(true)
        });
        await fetch(this.URL + '/rest/v1/profiles?id=eq.' + sess.user.id, {
            method: 'DELETE',
            headers: this.headers(true)
        });
        this.saveSession(null);
    },

    logout: function () {
        this.saveSession(null);
    }
};

document.addEventListener('DOMContentLoaded', async () => {
    const hash = window.location.hash;
    if (hash && hash.includes('access_token=') && window.CloudAPI) {
        const params = new URLSearchParams(hash.slice(1));
        const access_token = params.get('access_token');
        const refresh_token = params.get('refresh_token');
        if (access_token) {
            try {
                const res = await fetch(window.CloudAPI.URL + '/auth/v1/user', {
                    headers: {
                        'apikey': window.CloudAPI.KEY,
                        'Authorization': 'Bearer ' + access_token
                    }
                });
                const user = await res.json();
                if (user && user.id) {
                    window.CloudAPI.saveSession({ access_token, refresh_token, user });
                    await window.CloudAPI.ensureProfile(user);
                    history.replaceState(null, '', window.location.pathname);
                    setTimeout(() => {
                        if (window.UI) window.UI.toast('✅ Вход в облачный аккаунт выполнен!');
                    }, 350);
                }
            } catch (e) {}
        }
    }
	// Фоновая автосинхронизация витрины и склада для режима заведения (раз в 15 минут)
	setInterval(() => {
		const isVenue = window.SettingsUI && window.SettingsUI.get().mode === 'venue';
		if (isVenue && window.CloudAPI && window.CloudAPI.getSession()) {
			window.CloudAPI.syncUp().catch(() => {});
		}
	}, 15 * 60 * 1000);
});

