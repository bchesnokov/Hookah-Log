window.AchievementsUI = (function () {
    const SEEN_KEY = 'hookah_unlocked_achievements_v1';

    const LIST = [
        {
            id: 'first_bowl',
            title: 'Первая чаша',
            desc: 'Сохранить первую забивку в Журнал',
            target: 1,
            calc: (db) => (db.journal || []).length,
            svg: '<svg viewBox="0 0 64 64" width="100%" height="100%" fill="none">' +
                    '<circle cx="32" cy="32" r="28" stroke="currentColor" stroke-width="2" stroke-opacity="0.35" fill="rgba(15,23,42,0.8)"/>' +
                    '<path class="ach-anim-smoke" d="M26 20c0-4 6-4 6-8M36 22c0-4 5-4 5-8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>' +
                    '<path class="ach-anim-float" d="M20 28h24l-4 10H24l-4-10zM29 38h6v10h-6V38zM22 48h20v3H22v-3z" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>' +
                 '</svg>'
        },
        {
            id: 'alchemist',
            title: 'Алхимик',
            desc: 'Собрать 10 сложных миксов (от 3 вкусов)',
            target: 10,
            calc: (db) => (db.journal || []).filter(j => Array.isArray(j.mix) && j.mix.length >= 3).length,
            svg: '<svg viewBox="0 0 64 64" width="100%" height="100%" fill="none">' +
                    '<circle cx="32" cy="32" r="28" stroke="currentColor" stroke-width="2" stroke-opacity="0.35" fill="rgba(15,23,42,0.8)"/>' +
                    '<path d="M27 16h10M29 16v9l-9 17c-1.5 2.8.5 6 3.7 6h16.6c3.2 0 5.2-3.2 3.7-6l-9-17v-9" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
                    '<circle class="ach-anim-smoke" cx="30" cy="38" r="2.2" fill="currentColor"/>' +
                    '<circle class="ach-anim-float" cx="36" cy="42" r="1.8" fill="currentColor"/>' +
                    '<circle class="ach-anim-pulse" cx="32" cy="11" r="2" fill="currentColor"/>' +
                 '</svg>'
        },
        {
            id: 'taster',
            title: 'Дегустатор',
            desc: 'Попробовать 10 разных брендов табака',
            target: 10,
            calc: (db) => {
                const brands = new Set();
                (db.journal || []).forEach(j => (j.mix || []).forEach(m => { if (m.brand) brands.add(m.brand.toLowerCase()); }));
                return brands.size;
            },
            svg: '<svg viewBox="0 0 64 64" width="100%" height="100%" fill="none">' +
                    '<circle cx="32" cy="32" r="28" stroke="currentColor" stroke-width="2" stroke-opacity="0.35" fill="rgba(15,23,42,0.8)"/>' +
                    '<g class="ach-anim-spin">' +
                        '<circle cx="32" cy="32" r="15" stroke="currentColor" stroke-width="2.2"/>' +
                        '<ellipse cx="32" cy="32" rx="7" ry="15" stroke="currentColor" stroke-width="1.8"/>' +
                        '<path d="M17 32h30M20 24h24M20 40h24" stroke="currentColor" stroke-width="1.6"/>' +
                    '</g>' +
                 '</svg>'
        },
        {
            id: 'collector',
            title: 'Коллекционер',
            desc: 'Собрать 15 банок на «Моей полке»',
            target: 15,
            calc: (db) => (db.inventory || []).filter(i => i.status !== 'Закончился').length,
            svg: '<svg viewBox="0 0 64 64" width="100%" height="100%" fill="none">' +
                    '<circle cx="32" cy="32" r="28" stroke="currentColor" stroke-width="2" stroke-opacity="0.35" fill="rgba(15,23,42,0.8)"/>' +
                    '<g class="ach-anim-float">' +
                        '<rect x="18" y="34" width="12" height="12" rx="2.5" stroke="currentColor" stroke-width="2.2"/>' +
                        '<rect x="34" y="34" width="12" height="12" rx="2.5" stroke="currentColor" stroke-width="2.2"/>' +
                        '<rect x="26" y="19" width="12" height="12" rx="2.5" stroke="currentColor" stroke-width="2.2"/>' +
                    '</g>' +
                 '</svg>'
        },
        {
            id: 'generous',
            title: 'Щедрая душа',
            desc: 'Поделиться 5 миксами с друзьями в Тусовке',
            target: 5,
            calc: (db, extra) => Math.max(Number(localStorage.getItem('hookah_shared_count') || 0), (extra && extra.myPostsCount) || 0),
            svg: '<svg viewBox="0 0 64 64" width="100%" height="100%" fill="none">' +
                    '<circle cx="32" cy="32" r="28" stroke="currentColor" stroke-width="2" stroke-opacity="0.35" fill="rgba(15,23,42,0.8)"/>' +
                    '<g class="ach-anim-pulse">' +
                        '<path d="M32 46s-13-8.4-13-17.5C19 24 22.5 21 26.5 21c2.4 0 4.5 1.2 5.5 3 1-1.8 3.1-3 5.5-3 4 0 7.5 3 7.5 7.5C45 37.6 32 46 32 46z" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>' +
                    '</g>' +
                 '</svg>'
        },
        {
            id: 'grandmaster',
            title: 'Гранд-мастер',
            desc: 'Сохранить 50 забивок в Журнал',
            target: 50,
            calc: (db) => (db.journal || []).length,
            svg: '<svg viewBox="0 0 64 64" width="100%" height="100%" fill="none">' +
                    '<circle cx="32" cy="32" r="28" stroke="currentColor" stroke-width="2" stroke-opacity="0.35" fill="rgba(15,23,42,0.8)"/>' +
                    '<g class="ach-anim-float">' +
                        '<path d="M18 42l3-17 11 8 11-8 3 17H18z" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>' +
                        '<path d="M18 46h28" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>' +
                        '<circle cx="32" cy="21" r="2" fill="currentColor"/>' +
                    '</g>' +
                 '</svg>'
        }
    ];

    function getProgress(extra) {
        const db = window.StorageAPI ? window.StorageAPI.load() : { journal: [], inventory: [] };
        return LIST.map(item => {
            const cur = Math.max(0, item.calc(db, extra));
            const unlocked = cur >= item.target;
            const pct = Math.min(100, Math.round((cur / item.target) * 100));
            return Object.assign({}, item, { current: cur, unlocked, pct });
        });
    }
    function openBadgeModal(ach) {
        const old = document.getElementById('ach-detail-modal');
        if (old) old.remove();

        const overlay = document.createElement('div');
        overlay.id = 'ach-detail-modal';
        overlay.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.88);backdrop-filter:blur(5px);z-index:10060;display:flex;align-items:center;justify-content:center;padding:16px;';

        const card = document.createElement('div');
        card.style.cssText = 'background:#0f172a;border:2px solid ' + (ach.unlocked ? 'var(--accent, #F59E0B)' : '#334155') + ';border-radius:24px;padding:24px 20px;width:100%;max-width:340px;text-align:center;box-shadow:0 24px 50px rgba(0,0,0,0.75);';

        const iconBox = document.createElement('div');
        iconBox.style.cssText = 'width:136px;height:136px;margin:0 auto 14px;color:' + (ach.unlocked ? 'var(--accent, #F59E0B)' : '#475569') + ';filter:' + (ach.unlocked ? 'drop-shadow(0 0 18px var(--accent-soft, rgba(245,158,11,0.35)))' : 'grayscale(1) opacity(0.55)') + ';';
        iconBox.innerHTML = ach.svg;

        const statusTag = document.createElement('div');
        statusTag.style.cssText = 'display:inline-block;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:800;margin-bottom:8px;' +
            (ach.unlocked ? 'background:var(--accent-soft, rgba(245,158,11,0.18));color:var(--accent, #F59E0B);' : 'background:#1e293b;color:#94a3b8;');
        statusTag.textContent = ach.unlocked ? '✨ ДОСТИЖЕНИЕ ОТКРЫТО' : '🔒 В ПРОЦЕССЕ';

        const h3 = document.createElement('h3');
        h3.style.cssText = 'margin:0 0 6px;font-size:20px;color:#ffffff;';
        h3.textContent = ach.title;

        const desc = document.createElement('p');
        desc.style.cssText = 'margin:0 0 16px;font-size:13px;color:#94a3b8;line-height:1.45;';
        desc.textContent = ach.desc;

        const barWrap = document.createElement('div');
        barWrap.style.cssText = 'background:#0B0F19;border:1px solid #1e293b;border-radius:12px;padding:10px;margin-bottom:16px;';

        const barTop = document.createElement('div');
        barTop.className = 'flex items-center justify-between mb-1';
        barTop.style.cssText = 'font-size:12px;font-weight:700;color:#cbd5e1;';
        const lblLeft = document.createElement('span');
        lblLeft.textContent = 'Прогресс:';
        const lblRight = document.createElement('span');
        lblRight.style.color = ach.unlocked ? 'var(--accent, #F59E0B)' : '#94a3b8';
        lblRight.textContent = Math.min(ach.current, ach.target) + ' / ' + ach.target;
        barTop.appendChild(lblLeft);
        barTop.appendChild(lblRight);

        const track = document.createElement('div');
        track.style.cssText = 'width:100%;height:8px;background:#1e293b;border-radius:999px;overflow:hidden;';
        const fill = document.createElement('div');
        fill.style.cssText = 'height:100%;width:' + ach.pct + '%;background:' + (ach.unlocked ? 'var(--accent, #F59E0B)' : '#475569') + ';border-radius:999px;transition:width 0.3s;';
        track.appendChild(fill);

        barWrap.appendChild(barTop);
        barWrap.appendChild(track);

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'w-full';
        closeBtn.style.cssText = 'background:#1e293b;color:#f8fafc;border:1px solid #334155;padding:11px;border-radius:12px;font-size:13px;font-weight:700;';
        closeBtn.textContent = 'Отлично';
        closeBtn.addEventListener('click', () => overlay.remove());

        card.appendChild(iconBox);
        card.appendChild(statusTag);
        card.appendChild(h3);
        card.appendChild(desc);
        card.appendChild(barWrap);
        card.appendChild(closeBtn);
        overlay.appendChild(card);

        overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
        document.body.appendChild(overlay);
    }

    function renderShowcase(targetEl, extra) {
        if (!targetEl) return;
        const items = getProgress(extra);
        const unlockedCount = items.filter(i => i.unlocked).length;

        targetEl.innerHTML = '';
        const card = document.createElement('section');
        card.className = 'card';

        const top = document.createElement('div');
        top.className = 'flex items-center justify-between mb-2';
        const title = document.createElement('h3');
        title.style.margin = '0';
        title.textContent = '🏆 Достижения (' + unlockedCount + ' / ' + items.length + ')';
        const hint = document.createElement('span');
        hint.style.cssText = 'font-size:11px;color:#64748b;';
        hint.textContent = 'Нажми на медаль';
        top.appendChild(title);
        top.appendChild(hint);

        const grid = document.createElement('div');
        grid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px;';

        items.forEach(ach => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.style.cssText = 'background:#0B0F19;border:1px solid ' + (ach.unlocked ? 'var(--accent, #F59E0B)' : '#1e293b') + ';border-radius:14px;padding:10px 6px;display:flex;flex-direction:column;align-items:center;text-align:center;';

            const iconWrap = document.createElement('div');
            iconWrap.style.cssText = 'width:48px;height:48px;margin-bottom:6px;color:' + (ach.unlocked ? 'var(--accent, #F59E0B)' : '#475569') + ';filter:' + (ach.unlocked ? 'none' : 'grayscale(1) opacity(0.45)') + ';';
            iconWrap.innerHTML = ach.svg;

            const name = document.createElement('div');
            name.style.cssText = 'font-size:11px;font-weight:700;line-height:1.2;color:' + (ach.unlocked ? '#f8fafc' : '#64748b') + ';';
            name.textContent = ach.title;

            const prog = document.createElement('div');
            prog.style.cssText = 'font-size:10px;margin-top:3px;color:' + (ach.unlocked ? 'var(--accent, #F59E0B)' : '#475569') + ';';
            prog.textContent = ach.unlocked ? '✓ Открыто' : (ach.current + '/' + ach.target);

            btn.appendChild(iconWrap);
            btn.appendChild(name);
            btn.appendChild(prog);
            btn.addEventListener('click', () => openBadgeModal(ach));
            grid.appendChild(btn);
        });

        card.appendChild(top);
        card.appendChild(grid);
        targetEl.appendChild(card);
    }

    function playCelebrationSound() {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            const ctx = new AudioCtx();
            const now = ctx.currentTime;
            [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, now + idx * 0.11);
                gain.gain.setValueAtTime(0.001, now + idx * 0.11);
                gain.gain.exponentialRampToValueAtTime(0.22, now + idx * 0.11 + 0.03);
                gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.45);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now + idx * 0.11);
                osc.stop(now + idx * 0.11 + 0.5);
            });
        } catch (e) {}
    }

    function showUnlockCelebration(ach) {
        const old = document.getElementById('ach-celebration-modal');
        if (old) old.remove();

        playCelebrationSound();
        if (window.UI && window.UI.vibrate) window.UI.vibrate([80, 50, 140]);

        const overlay = document.createElement('div');
        overlay.id = 'ach-celebration-modal';
        overlay.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.9);backdrop-filter:blur(6px);z-index:10080;display:flex;align-items:center;justify-content:center;padding:16px;';

        const card = document.createElement('div');
        card.className = 'ach-unlock-card';
        card.style.cssText = 'position:relative;background:#0f172a;border:2px solid var(--accent, #F59E0B);border-radius:26px;padding:28px 22px;width:100%;max-width:340px;text-align:center;box-shadow:0 0 50px var(--accent-soft, rgba(245,158,11,0.35));overflow:hidden;';

        const badgeWrap = document.createElement('div');
        badgeWrap.style.cssText = 'position:relative;width:144px;height:144px;margin:0 auto 14px;display:flex;align-items:center;justify-content:center;';

        // Сияющее вращающееся кольцо позади медали
        const halo = document.createElement('div');
        halo.className = 'ach-halo-ring';
        halo.style.cssText = 'position:absolute;inset:4px;border-radius:50%;border:2px dashed var(--accent, #F59E0B);opacity:0.45;';
        badgeWrap.appendChild(halo);

        // 16 разлетающихся искр салюта
        for (let i = 0; i < 16; i++) {
            const angle = (Math.PI * 2 * i) / 16;
            const dist = 68 + (i % 3) * 18;
            const spark = document.createElement('span');
            spark.className = 'ach-spark';
            spark.style.setProperty('--dx', Math.round(Math.cos(angle) * dist) + 'px');
            spark.style.setProperty('--dy', Math.round(Math.sin(angle) * dist) + 'px');
            spark.style.animationDelay = ((i % 4) * 0.05) + 's';
            badgeWrap.appendChild(spark);
        }

        const iconBox = document.createElement('div');
        iconBox.style.cssText = 'position:relative;z-index:2;width:124px;height:124px;color:var(--accent, #F59E0B);filter:drop-shadow(0 0 20px var(--accent-soft, rgba(245,158,11,0.5)));';
        iconBox.innerHTML = ach.svg;
        badgeWrap.appendChild(iconBox);

        const tag = document.createElement('div');
        tag.style.cssText = 'display:inline-block;padding:4px 12px;border-radius:999px;font-size:11px;font-weight:800;letter-spacing:0.5px;background:var(--accent-soft, rgba(245,158,11,0.2));color:var(--accent, #F59E0B);margin-bottom:8px;';
        tag.textContent = '🎉 НОВАЯ НАГРАДА!';

        const h3 = document.createElement('h3');
        h3.style.cssText = 'margin:0 0 6px;font-size:22px;color:#ffffff;';
        h3.textContent = ach.title;

        const desc = document.createElement('p');
        desc.style.cssText = 'margin:0 0 18px;font-size:13px;color:#cbd5e1;line-height:1.45;';
        desc.textContent = ach.desc;

        const okBtn = document.createElement('button');
        okBtn.type = 'button';
        okBtn.className = 'w-full';
        okBtn.style.cssText = 'background:var(--accent, #F59E0B);color:#0B0F19;font-weight:800;padding:12px;border-radius:14px;font-size:14px;';
        okBtn.textContent = '🔥 Забрать награду';
        okBtn.addEventListener('click', () => overlay.remove());

        card.appendChild(badgeWrap);
        card.appendChild(tag);
        card.appendChild(h3);
        card.appendChild(desc);
        card.appendChild(okBtn);
        overlay.appendChild(card);

        overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
        document.body.appendChild(overlay);
    }

    function checkNewUnlocks(extra) {
        let seen = [];
        try { seen = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); } catch (e) {}
        const items = getProgress(extra);
        let newlyUnlocked = null;
        let changed = false;

        items.forEach(ach => {
            if (ach.unlocked && !seen.includes(ach.id)) {
                seen.push(ach.id);
                changed = true;
                newlyUnlocked = ach;
            }
        });

        if (changed) {
            localStorage.setItem(SEEN_KEY, JSON.stringify(seen));
            if (newlyUnlocked) {
                showUnlockCelebration(newlyUnlocked);
            }
        }
    }

    return { getProgress, openBadgeModal, renderShowcase, checkNewUnlocks, showUnlockCelebration };
})();
