window.VenueAPI = {
    load: function () {
        try {
            const raw = localStorage.getItem('hookah_venue_db');
            const parsed = raw ? JSON.parse(raw) : {};
            return Object.assign({
                masters: [{ id: 'm_1', name: 'Мастер 1', note: 'Универсал', active: true }],
                tables: [
                    { id: 't_1', name: 'Стол 1', status: 'free', guests: 0, hookahs: 0, mix: '', master: '', price: 0, cost: 0, grams: 0, coals: 0, coalResetAt: 0 },
                    { id: 't_2', name: 'Стол 2', status: 'free', guests: 0, hookahs: 0, mix: '', master: '', price: 0, cost: 0, grams: 0, coals: 0, coalResetAt: 0 },
                    { id: 't_3', name: 'VIP 1', status: 'free', guests: 0, hookahs: 0, mix: '', master: '', price: 0, cost: 0, grams: 0, coals: 0, coalResetAt: 0 }
                ],
                closedOrders: [],
                defaultPrice: 1500,
                defaultCost: 260
            }, parsed);
        } catch (e) {
            return { masters: [], tables: [], closedOrders: [], defaultPrice: 1500, defaultCost: 260 };
        }
    },

    save: function (data) {
        localStorage.setItem('hookah_venue_db', JSON.stringify(data));
    },

    getActiveMaster: function () {
        const db = this.load();
        const found = db.masters.find(m => m.active);
        return found ? found.name : (db.masters[0] ? db.masters[0].name : 'Мастер');
    },
	
    getPriceForGuests: function (guestsCount) {
        const db = this.load();
        const g = Math.max(1, parseInt(guestsCount, 10) || 2);
        const tiers = db.guestPricing || {};
        if (g === 1 && tiers.p1 > 0) return Number(tiers.p1);
        if ((g === 2 || g === 3) && tiers.p23 > 0) return Number(tiers.p23);
        if (g >= 4 && tiers.p4 > 0) return Number(tiers.p4);
        return Number(db.defaultPrice) || 1500;
    },

    getWarehouse: function () {
        const db = this.load();
        if (!db.warehouse) {
            db.warehouse = {
                tobacco: [],
                consumables: { coals: 216, coalPackPrice: 450, mouthpieces: 100, mpPackPrice: 150 }
            };
            this.save(db);
        }
        return db.warehouse;
    },

    saveWarehouse: function (wh) {
        const db = this.load();
        db.warehouse = wh;
        this.save(db);
        if (window.CloudAPI && window.CloudAPI.getSession()) {
            window.CloudAPI.publishVenueMenu().catch(() => {});
        }
    },

    deductMixFromWarehouse: function (mixItems, bowlWeight, coalCount) {
        const wh = this.getWarehouse();
        const c = wh.consumables || { coals: 0, coalPackPrice: 450, mouthpieces: 0, mpPackPrice: 150 };
        let totalCost = 0;

        (mixItems || []).forEach(m => {
            const grams = Math.round(((bowlWeight * m.percent) / 100) * 10) / 10;
            const found = wh.tobacco.find(t =>
                t.brand.toLowerCase() === m.brand.toLowerCase() &&
                t.taste.toLowerCase() === m.taste.toLowerCase()
            );
            if (found) {
                const pricePerGram = found.packWeight > 0 ? (found.packPrice / found.packWeight) : 0;
                totalCost += grams * pricePerGram;
                found.grams = Math.max(0, Math.round((found.grams - grams) * 10) / 10);
            }
        });

        const coalsUsed = parseInt(coalCount, 10) || 3;
        const coalUnitPrice = (Number(c.coalPackPrice) || 0) / 72;
        const mpUnitPrice = (Number(c.mpPackPrice) || 0) / 100;
        totalCost += (coalsUsed * coalUnitPrice) + (2 * mpUnitPrice);

        c.coals = Math.max(0, (c.coals || 0) - coalsUsed);
        c.mouthpieces = Math.max(0, (c.mouthpieces || 0) - 2);
        wh.consumables = c;

        this.saveWarehouse(wh);
        if (window.CloudAPI && window.CloudAPI.getSession()) {
            window.CloudAPI.publishVenueMenu().catch(() => {});
        }
        return Math.round(totalCost);
    },

    refillTableCoals: function (tableId, extraCoals) {
        const count = Math.max(1, parseInt(extraCoals, 10) || 2);
        const wh = this.getWarehouse();
        const c = wh.consumables || { coals: 0, coalPackPrice: 450 };
        const coalUnitPrice = (Number(c.coalPackPrice) || 0) / 72;
        const extraCost = Math.round(count * coalUnitPrice);

        c.coals = Math.max(0, (c.coals || 0) - count);
        wh.consumables = c;
        this.saveWarehouse(wh);

        const db = this.load();
        const tbl = db.tables.find(x => x.id === tableId);
        if (tbl) {
            tbl.coals = (Number(tbl.coals) || 0) + count;
            tbl.cost = (Number(tbl.cost) || 0) + extraCost;
            tbl.coalResetAt = Date.now();
            this.save(db);
        }
        return { count, extraCost };
    },

    assignMixToTable: function (tableId, mixSummary, masterName, guests, price, cost, grams, coals) {
        if (!tableId) return;
        const db = this.load();
        const tbl = db.tables.find(x => x.id === tableId);
        if (!tbl) return;

        if (tbl.status === 'busy') {
            tbl.hookahs = (tbl.hookahs || 1) + 1;
            tbl.mix = tbl.mix ? (tbl.mix + ' + ' + mixSummary) : mixSummary;
            tbl.price = (Number(tbl.price) || db.defaultPrice) + (Number(price) || db.defaultPrice);
            tbl.cost = (Number(tbl.cost) || 0) + (Number(cost) || 0);
            tbl.grams = Math.round(((Number(tbl.grams) || 0) + (Number(grams) || 0)) * 10) / 10;
            tbl.coals = (Number(tbl.coals) || 0) + (Number(coals) || 0);
        } else {
            tbl.status = 'busy';
            tbl.guests = Math.max(1, parseInt(guests, 10) || 2);
            tbl.hookahs = 1;
            tbl.mix = mixSummary;
            tbl.master = masterName || this.getActiveMaster();
            tbl.price = Number(price) || db.defaultPrice;
            tbl.cost = Number(cost) || db.defaultCost;
            tbl.grams = Number(grams) || 0;
            tbl.coals = Number(coals) || 0;
        }
        tbl.coalResetAt = Date.now();
        this.save(db);
    },

    occupyTable: function (id, guests, mix) {
        const db = this.load();
        const tbl = db.tables.find(x => x.id === id);
        if (!tbl) return;
        tbl.status = 'busy';
        tbl.guests = Math.max(1, parseInt(guests, 10) || 2);
        tbl.hookahs = 1;
        tbl.mix = mix || 'Микс от мастера';
        tbl.master = this.getActiveMaster();
		tbl.price = this.getPriceForGuests(tbl.guests);
        tbl.cost = db.defaultCost;
        tbl.grams = 18;
        tbl.coals = 3;
        tbl.coalResetAt = Date.now();
        this.save(db);
    },

    closeTable: function (id) {
        const db = this.load();
        const tbl = db.tables.find(x => x.id === id);
        if (!tbl) return 0;
        const count = tbl.hookahs || 1;
        const rev = Number(tbl.price) || (db.defaultPrice * count);
        const cst = Number(tbl.cost) || (db.defaultCost * count);

        db.closedOrders.unshift({
            id: 'ord_' + Date.now(),
            table: tbl.name,
            master: tbl.master || this.getActiveMaster(),
            hookahs: count,
            guests: tbl.guests || 1,
            price: rev,
            cost: cst,
            grams: Number(tbl.grams) || 0,
            coals: Number(tbl.coals) || 0,
            closedAt: Date.now()
        });

        tbl.status = 'free';
        tbl.guests = 0;
        tbl.hookahs = 0;
        tbl.mix = '';
        tbl.price = 0;
        tbl.cost = 0;
        tbl.grams = 0;
        tbl.coals = 0;
        tbl.coalResetAt = 0;
        this.save(db);
        return rev;
    },
	
	isUnlocked: function () {
        const db = this.load();
        if (!db.adminPin) return true;
        return sessionStorage.getItem('hookah_venue_unlocked') === '1';
    },

    checkPin: function (inputPin) {
        const db = this.load();
        if (!db.adminPin || String(inputPin).trim() === String(db.adminPin)) {
            sessionStorage.setItem('hookah_venue_unlocked', '1');
            return true;
        }
        return false;
    },

    lockAdmin: function () {
        sessionStorage.removeItem('hookah_venue_unlocked');
    },

    requireAdmin: async function (onSuccess) {
        if (this.isUnlocked()) {
            onSuccess();
            return;
        }
        const pin = await window.UI.prompt('🔒 Доступ владельца', 'Введите 4-значный ПИН-код:', '', true);
        if (pin === null) return;
        if (this.checkPin(pin)) {
            if (window.UI) window.UI.toast('🔓 Доступ владельца открыт');
            onSuccess();
        } else {
            if (window.UI) window.UI.toast('❌ Неверный ПИН-код', true);
        }
    }
};
