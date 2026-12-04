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
        await fetch(this.URL + '/rest/v1/profiles?on_conflict=id', {
            method: 'POST',
            headers: Object.assign({}, this.headers(true), { 'Prefer': 'resolution=ignore-duplicates' }),
            body: JSON.stringify([{ id: user.id, nickname: defaultNick }])
        });
    },
    syncUp: async function () {
        const sess = this.getSession();
        if (!sess || !sess.user) throw new Error('Сначала войдите в аккаунт');

        const personalData = window.StorageAPI ? window.StorageAPI.load() : {};
        const venueData = window.VenueAPI ? window.VenueAPI.load() : {};

        const res = await fetch(this.URL + '/rest/v1/user_backups?on_conflict=user_id', {
            method: 'POST',
            headers: Object.assign({}, this.headers(true), { 'Prefer': 'resolution=merge-duplicates' }),
            body: JSON.stringify([{
                user_id: sess.user.id,
                personal_data: personalData,
                venue_data: venueData,
                updated_at: new Date().toISOString()
            }])
        });
        if (!res.ok) throw new Error('Ошибка сохранения в облако');
        return true;
    },

    syncDown: async function () {
        const sess = this.getSession();
        if (!sess || !sess.user) throw new Error('Сначала войдите в аккаунт');

        const res = await fetch(this.URL + '/rest/v1/user_backups?user_id=eq.' + sess.user.id + '&select=*', {
            method: 'GET',
            headers: this.headers(true)
        });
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
});

