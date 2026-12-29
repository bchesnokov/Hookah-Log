window.HookahTimer = (function () {
    const STORAGE_KEY = 'hookah_session_timer_v1';
    let tickInterval = null;
    let headerBtn = null;

    function loadState() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        } catch (e) {
            return null;
        }
    }

    function saveState(st) {
        if (!st) localStorage.removeItem(STORAGE_KEY);
        else localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    }

    function playChime() {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            const ctx = new AudioCtx();
            const now = ctx.currentTime;

            [587.33, 880].forEach((freq, idx) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + idx * 0.22);
                gain.gain.setValueAtTime(0.001, now + idx * 0.22);
                gain.gain.exponentialRampToValueAtTime(0.25, now + idx * 0.22 + 0.04);
                gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.22 + 0.55);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now + idx * 0.22);
                osc.stop(now + idx * 0.22 + 0.6);
            });
        } catch (e) {}
    }

    function formatTime(ms) {
        const totalSec = Math.max(0, Math.ceil(ms / 1000));
        const m = Math.floor(totalSec / 60);
        const s = totalSec % 60;
        return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    }

    function start(minutes, stageType) {
        const mins = Math.max(1, Math.min(180, parseInt(minutes, 10) || 5));
        const type = stageType === 'coals' ? 'coals' : 'warmup';
        const state = {
            type: type,
            minutes: mins,
            endAt: Date.now() + mins * 60 * 1000
        };
        saveState(state);
        if (window.UI && window.UI.vibrate) window.UI.vibrate(25);
        if (window.UI && window.UI.toast) {
            window.UI.toast(type === 'warmup'
                ? '🔥 Прогрев чаши запущен (' + mins + ' мин)'
                : '💨 Таймер углей запущен (' + mins + ' мин)');
        }
        updateUI();
    }

    function stop() {
        saveState(null);
        if (window.UI && window.UI.vibrate) window.UI.vibrate(15);
        updateUI();
    }

    function onTimerComplete(finishedState) {
        saveState(null);
        updateUI();
        playChime();
        if (window.UI && window.UI.vibrate) window.UI.vibrate([120, 80, 120, 80, 200]);

        const isWarmup = finishedState.type === 'warmup';
        const title = isWarmup ? '🔥 Чаша прогрелась!' : '♨️ Пора освежить угли!';
        const desc = isWarmup
            ? 'Прошло ' + finishedState.minutes + ' мин. Снимите колпак, раскурите кальян и запустите таймер контроля углей.'
            : 'Прошло ' + finishedState.minutes + ' мин. Стряхните пепел, переверните или докиньте угли.';

        showAlertModal(title, desc, isWarmup);
    }

    function showAlertModal(title, desc, suggestCoals) {
        const old = document.getElementById('hookah-timer-modal');
        if (old) old.remove();

        const overlay = document.createElement('div');
        overlay.id = 'hookah-timer-modal';
        overlay.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.86);backdrop-filter:blur(4px);z-index:10060;display:flex;align-items:center;justify-content:center;padding:16px;';

        const card = document.createElement('div');
        card.style.cssText = 'background:#0f172a;border:2px solid var(--accent, #F59E0B);border-radius:20px;padding:20px;width:100%;max-width:340px;text-align:center;box-shadow:0 20px 40px rgba(0,0,0,0.7);';

        const h3 = document.createElement('h3');
        h3.style.cssText = 'margin:0 0 8px;font-size:19px;color:var(--accent, #F59E0B);';
        h3.textContent = title;

        const p = document.createElement('p');
        p.style.cssText = 'margin:0 0 16px;font-size:13px;color:#cbd5e1;line-height:1.45;';
        p.textContent = desc;

        const btnRow = document.createElement('div');
        btnRow.className = 'flex gap-2';

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'flex-1';
        closeBtn.style.cssText = 'background:#1e293b;color:#cbd5e1;padding:10px;border-radius:12px;font-size:13px;font-weight:700;';
        closeBtn.textContent = 'Закрыть';
        closeBtn.addEventListener('click', () => overlay.remove());

        btnRow.appendChild(closeBtn);

        if (suggestCoals) {
            const nextBtn = document.createElement('button');
            nextBtn.type = 'button';
            nextBtn.className = 'flex-1';
            nextBtn.style.cssText = 'background:var(--accent, #F59E0B);color:#0B0F19;padding:10px;border-radius:12px;font-size:13px;font-weight:800;';
            nextBtn.textContent = '💨 Угли (20 мин)';
            nextBtn.addEventListener('click', () => {
                overlay.remove();
                start(20, 'coals');
            });
            btnRow.appendChild(nextBtn);
        }

        card.appendChild(h3);
        card.appendChild(p);
        card.appendChild(btnRow);
        overlay.appendChild(card);
        document.body.appendChild(overlay);
    }
    function openModal() {
        const old = document.getElementById('hookah-timer-modal');
        if (old) old.remove();

        const st = loadState();
        const overlay = document.createElement('div');
        overlay.id = 'hookah-timer-modal';
        overlay.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.84);backdrop-filter:blur(4px);z-index:10050;display:flex;align-items:center;justify-content:center;padding:16px;';

        const card = document.createElement('div');
        card.style.cssText = 'background:#0f172a;border:1px solid #334155;border-radius:20px;padding:18px;width:100%;max-width:350px;box-shadow:0 20px 40px rgba(0,0,0,0.65);';

        const header = document.createElement('div');
        header.className = 'flex items-center justify-between mb-3';
        const title = document.createElement('h3');
        title.style.cssText = 'margin:0;font-size:17px;color:var(--accent, #F59E0B);';
        title.textContent = '⏱ Таймер сессии';
        const xBtn = document.createElement('button');
        xBtn.type = 'button';
        xBtn.style.cssText = 'background:transparent;color:#94a3b8;font-size:18px;padding:2px 8px;';
        xBtn.textContent = '✕';
        xBtn.addEventListener('click', () => overlay.remove());
        header.appendChild(title);
        header.appendChild(xBtn);
        card.appendChild(header);

        if (st && st.endAt > Date.now()) {
            const activeBox = document.createElement('div');
            activeBox.style.cssText = 'background:#0B0F19;border:1px solid var(--accent, #F59E0B);border-radius:14px;padding:12px;margin-bottom:14px;text-align:center;';

            const lbl = document.createElement('div');
            lbl.style.cssText = 'font-size:12px;color:#94a3b8;margin-bottom:4px;';
            lbl.textContent = st.type === 'warmup' ? '🔥 Идёт прогрев чаши' : '💨 Контроль углей';

            const timeLive = document.createElement('div');
            timeLive.id = 'modal-timer-live';
            timeLive.style.cssText = 'font-size:28px;font-weight:800;color:var(--accent, #F59E0B);letter-spacing:1px;margin-bottom:8px;';
            timeLive.textContent = formatTime(st.endAt - Date.now());

            const stopBtn = document.createElement('button');
            stopBtn.type = 'button';
            stopBtn.style.cssText = 'background:rgba(220,38,38,0.2);color:#fca5a5;border:1px solid rgba(220,38,38,0.4);padding:7px 14px;border-radius:10px;font-size:12px;font-weight:700;';
            stopBtn.textContent = '⏹ Остановить таймер';
            stopBtn.addEventListener('click', () => {
                stop();
                overlay.remove();
            });

            activeBox.appendChild(lbl);
            activeBox.appendChild(timeLive);
            activeBox.appendChild(stopBtn);
            card.appendChild(activeBox);
        }

        const wLbl = document.createElement('div');
        wLbl.style.cssText = 'font-size:12px;font-weight:700;color:#e2e8f0;margin-bottom:6px;';
        wLbl.textContent = '🔥 Прогрев чаши под колпаком:';
        card.appendChild(wLbl);

        const wGrid = document.createElement('div');
        wGrid.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:14px;';
        [4, 5, 6, 7].forEach(m => {
            const b = document.createElement('button');
            b.type = 'button';
            b.style.cssText = 'background:#1e293b;color:#f8fafc;border:1px solid #334155;padding:9px 4px;border-radius:10px;font-size:13px;font-weight:700;';
            b.textContent = m + ' мин';
            b.addEventListener('click', () => {
                start(m, 'warmup');
                overlay.remove();
            });
            wGrid.appendChild(b);
        });
        card.appendChild(wGrid);

        const cLbl = document.createElement('div');
        cLbl.style.cssText = 'font-size:12px;font-weight:700;color:#e2e8f0;margin-bottom:6px;';
        cLbl.textContent = '💨 Напоминание по углям:';
        card.appendChild(cLbl);

        const cGrid = document.createElement('div');
        cGrid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:14px;';
        [15, 20, 25].forEach(m => {
            const b = document.createElement('button');
            b.type = 'button';
            b.style.cssText = 'background:#1e293b;color:#38bdf8;border:1px solid #334155;padding:9px 4px;border-radius:10px;font-size:13px;font-weight:700;';
            b.textContent = m + ' мин';
            b.addEventListener('click', () => {
                start(m, 'coals');
                overlay.remove();
            });
            cGrid.appendChild(b);
        });
        card.appendChild(cGrid);

        const customRow = document.createElement('div');
        customRow.className = 'flex gap-2';
        const customInp = document.createElement('input');
        customInp.type = 'number';
        customInp.min = '1';
        customInp.max = '180';
        customInp.placeholder = 'Своё время (мин)...';
        customInp.className = 'flex-1';

        const customStart = document.createElement('button');
        customStart.type = 'button';
        customStart.style.cssText = 'background:var(--accent, #F59E0B);color:#0B0F19;font-weight:800;padding:0 14px;border-radius:12px;font-size:13px;';
        customStart.textContent = 'Старт';
        customStart.addEventListener('click', () => {
            const val = parseInt(customInp.value, 10);
            if (!val || val < 1) return;
            start(val, 'warmup');
            overlay.remove();
        });

        customRow.appendChild(customInp);
        customRow.appendChild(customStart);
        card.appendChild(customRow);

        overlay.appendChild(card);
        overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
        document.body.appendChild(overlay);
    }

    function updateUI() {
        if (!headerBtn) return;
        const st = loadState();
        const baseCss = 'height:34px;border-radius:10px;font-size:13px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;transition:all 0.15s;';

        if (!st) {
            headerBtn.textContent = '⏱';
            headerBtn.style.cssText = baseCss + 'width:34px;padding:0;background:#1e293b;color:#cbd5e1;border:1px solid #334155;';
            return;
        }

        const left = st.endAt - Date.now();
        if (left <= 0) {
            onTimerComplete(st);
            return;
        }

        const icon = st.type === 'warmup' ? '🔥 ' : '💨 ';
        headerBtn.textContent = icon + formatTime(left);
        headerBtn.style.cssText = baseCss + 'padding:0 10px;background:var(--accent, #F59E0B);color:#0B0F19;border:none;';

        const modalLive = document.getElementById('modal-timer-live');
        if (modalLive) modalLive.textContent = formatTime(left);
    }

    function init() {
        if (document.getElementById('header-timer-btn')) return;

        const badge = document.getElementById('header-badge');
        const settingsBtn = document.getElementById('open-settings-btn')
            || document.getElementById('settings-btn')
            || (badge && badge.nextElementSibling);

        const targetParent = (settingsBtn && settingsBtn.parentElement) || (badge && badge.parentElement);
        if (!targetParent) return;

        // 1. Переносим плашку версии к заголовку «Кальянный Дневник»
        const titleEl = document.querySelector('header h1');
        if (badge && titleEl && titleEl.parentElement) {
            titleEl.style.display = 'inline-flex';
            titleEl.style.alignItems = 'center';
            titleEl.style.gap = '6px';
            badge.style.display = 'inline-flex';
            badge.style.alignItems = 'center';
            badge.style.justifyContent = 'center';
            badge.style.lineHeight = '1';
            badge.style.fontSize = '10px';
            badge.style.padding = '4px 8px';
            titleEl.appendChild(badge);
        }

        // 2. Выравниваем шестерёнку ровно под 34x34 px
        if (settingsBtn) {
            settingsBtn.style.cssText = 'width:34px;height:34px;padding:0;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;background:#1e293b;border:1px solid #334155;color:#cbd5e1;';
        }

        // 3. Создаём кнопку таймера такого же размера (34x34 px)
        headerBtn = document.createElement('button');
        headerBtn.id = 'header-timer-btn';
        headerBtn.type = 'button';
        headerBtn.title = 'Таймер прогрева чаши и смены углей';
        headerBtn.addEventListener('click', openModal);

        targetParent.style.display = 'flex';
        targetParent.style.alignItems = 'center';
        targetParent.style.gap = '6px';

        if (settingsBtn && settingsBtn.parentElement === targetParent) {
            targetParent.insertBefore(headerBtn, settingsBtn);
        } else {
            targetParent.appendChild(headerBtn);
        }

        if (tickInterval) clearInterval(tickInterval);
        tickInterval = setInterval(updateUI, 1000);
        updateUI();
    }

    return { init, openModal, start, stop };
})();
