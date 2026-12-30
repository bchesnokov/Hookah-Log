(function () {
    let timerInterval = null;
    let remainingSeconds = 360; // 6 минут по умолчанию
    let isRunning = false;

    function playAlarmSound() {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            const ctx = new AudioCtx();
            [0, 0.28, 0.56].forEach(delay => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(880, ctx.currentTime + delay);
                gain.gain.setValueAtTime(0.25, ctx.currentTime + delay);
                gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.22);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(ctx.currentTime + delay);
                osc.stop(ctx.currentTime + delay + 0.22);
            });
        } catch (e) {
            console.warn('AudioContext недоступен:', e);
        }
    }

    function formatTime(sec) {
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    }

    window.renderGarageTab = function (container) {
        container.innerHTML =
            '<h2 style="margin:0 0 12px 0;font-size:20px;font-weight:700;">Мой гараж и Таймер</h2>' +

            '<!-- ТАЙМЕР ПРОГРЕВА -->' +
            '<section class="card" style="border-color:rgba(245,158,11,0.45);">' +
                '<div class="flex items-center justify-between mb-2">' +
                    '<h3 style="margin:0;">⏱ Таймер прогрева чаши</h3>' +
                    '<span id="timer-status" style="font-size:11px;color:#94a3b8;">Готов</span>' +
                '</div>' +

                '<div id="timer-display" style="font-size:44px;font-weight:800;text-align:center;color:#F59E0B;letter-spacing:2px;margin:8px 0 12px 0;font-variant-numeric:tabular-nums;">' +
                    formatTime(remainingSeconds) +
                '</div>' +

                '<div class="flex gap-2 mb-2">' +
                    '<button type="button" data-min="5" class="timer-preset flex-1" style="background:#1e293b;color:#e2e8f0;border:1px solid #334155;padding:8px;font-size:13px;">5 мин</button>' +
                    '<button type="button" data-min="6" class="timer-preset flex-1" style="background:#1e293b;color:#e2e8f0;border:1px solid #334155;padding:8px;font-size:13px;">6 мин</button>' +
                    '<button type="button" data-min="7" class="timer-preset flex-1" style="background:#1e293b;color:#e2e8f0;border:1px solid #334155;padding:8px;font-size:13px;">7 мин</button>' +
                    '<input type="number" id="timer-custom-min" min="1" max="30" placeholder="Мин" style="width:68px !important;padding:8px;text-align:center;font-size:13px;">' +
                '</div>' +

                '<div class="flex gap-2">' +
                    '<button type="button" id="timer-toggle-btn" class="flex-1" style="background:#F59E0B;color:#0B0F19;font-weight:800;">' +
                        (isRunning ? '⏸ Пауза' : '▶ Старт') +
                    '</button>' +
                    '<button type="button" id="timer-reset-btn" style="background:#1e293b;color:#cbd5e1;border:1px solid #334155;padding:10px 16px;">↺ Сброс</button>' +
                '</div>' +
            '</section>' +

            '<!-- КАЛЬЯНЫ -->' +
            '<section class="card">' +
                '<div class="flex items-center justify-between mb-2">' +
					'<h3 style="margin:0;">💨 Мои кальяны</h3>' +
					'<button type="button" id="garage-guide-hookahs" style="background:#1e293b;color:#38bdf8;border:1px solid #334155;padding:4px 10px;border-radius:10px;font-size:11px;font-weight:700;">❓ Шпаргалка</button>' +
				'</div>' +
                '<div class="flex gap-2 mb-2">' +
                    '<input type="text" id="hk-name" placeholder="Модель (например, Alpha X)" class="flex-1">' +
                '</div>' +
                '<div class="flex gap-2 mb-3">' +
                    '<select id="hk-height" class="flex-1">' +
                        '<option value="Компакт">Компакт</option>' +
                        '<option value="Средний" selected>Средний</option>' +
                        '<option value="Высокий">Высокий</option>' +
                    '</select>' +
                    '<select id="hk-draw" class="flex-1">' +
                        '<option value="Диффузорная">Диффузорная</option>' +
                        '<option value="Классическая">Классическая</option>' +
                    '</select>' +
                    '<button type="button" id="btn-add-hk" style="background:#1e293b;color:#F59E0B;border:1px solid rgba(245,158,11,0.4);padding:10px 14px;">+</button>' +
                '</div>' +
                '<div id="garage-hookahs-list"></div>' +
            '</section>' +

            '<!-- ЧАШИ -->' +
            '<section class="card">' +
				'<div class="flex items-center justify-between mb-2">' +
					'<h3 style="margin:0;">🏺 Мои чаши</h3>' +
					'<button type="button" id="garage-guide-bowls" style="background:#1e293b;color:#38bdf8;border:1px solid #334155;padding:4px 10px;border-radius:10px;font-size:11px;font-weight:700;">❓ Шпаргалка</button>' +
				'</div>' +
                '<div class="flex gap-2 mb-2">' +
                    '<input type="text" id="bw-name" placeholder="Название (например, Облако М)" class="flex-1">' +
                '</div>' +
                '<div class="flex gap-2 mb-3">' +
                    '<select id="bw-type" class="flex-1">' +
                        '<option value="Фанел">Фанел</option>' +
                        '<option value="Прямоток">Прямоток</option>' +
                        '<option value="Убивашка">Убивашка</option>' +
                    '</select>' +
                    '<select id="bw-material" class="flex-1">' +
                        '<option value="Глина">Глина</option>' +
                        '<option value="Глазурь">Глазурь</option>' +
                        '<option value="Силикон">Силикон</option>' +
                    '</select>' +
                    '<button type="button" id="btn-add-bw" style="background:#1e293b;color:#F59E0B;border:1px solid rgba(245,158,11,0.4);padding:10px 14px;">+</button>' +
                '</div>' +
                '<div id="garage-bowls-list"></div>' +
            '</section>';
        const display = document.getElementById('timer-display');
        const statusLabel = document.getElementById('timer-status');
        const toggleBtn = document.getElementById('timer-toggle-btn');
        const resetBtn = document.getElementById('timer-reset-btn');
        const customMinInput = document.getElementById('timer-custom-min');

        function updateTimerUI() {
            const disp = document.getElementById('timer-display');
            const st = document.getElementById('timer-status');
            const btn = document.getElementById('timer-toggle-btn');
            if (disp) disp.textContent = formatTime(remainingSeconds);
            if (st) st.textContent = isRunning ? 'Идёт прогрев...' : (remainingSeconds === 0 ? 'Готово!' : 'Пауза / Готов');
            if (btn) btn.textContent = isRunning ? '⏸ Пауза' : '▶ Старт';
        }

        function stopTimer() {
            isRunning = false;
            if (timerInterval) {
                clearInterval(timerInterval);
                timerInterval = null;
            }
            updateTimerUI();
        }

        function startTimer() {
            if (remainingSeconds <= 0) remainingSeconds = 360;
            isRunning = true;
            updateTimerUI();

            if (timerInterval) clearInterval(timerInterval);
            timerInterval = setInterval(() => {
                remainingSeconds -= 1;
                if (remainingSeconds <= 0) {
                    remainingSeconds = 0;
                    stopTimer();
                    playAlarmSound();
                    window.UI.toast('🔥 Чаша прогрета! Пора раскуривать.');
                } else {
                    updateTimerUI();
                }
            }, 1000);
        }

        document.querySelectorAll('.timer-preset').forEach(btn => {
            btn.addEventListener('click', () => {
                stopTimer();
                remainingSeconds = parseInt(btn.dataset.min, 10) * 60;
                updateTimerUI();
            });
        });

        customMinInput.addEventListener('change', () => {
            const val = parseInt(customMinInput.value, 10);
            if (val && val > 0 && val <= 60) {
                stopTimer();
                remainingSeconds = val * 60;
                updateTimerUI();
            }
        });

        toggleBtn.addEventListener('click', () => {
            if (isRunning) stopTimer();
            else startTimer();
        });

        resetBtn.addEventListener('click', () => {
            stopTimer();
            remainingSeconds = 360;
            updateTimerUI();
        });

        function renderLists() {
            const db = window.StorageAPI.load();
            const hkList = document.getElementById('garage-hookahs-list');
            const bwList = document.getElementById('garage-bowls-list');
			const esc = window.UI ? window.UI.esc : (s => String(s || ''));

            if (!db.garage.hookahs || db.garage.hookahs.length === 0) {
                hkList.innerHTML = '<div style="font-size:13px;color:#64748b;text-align:center;padding:8px;">Кальянов пока нет</div>';
            } else {
                hkList.innerHTML = db.garage.hookahs.map(h =>
                    '<div class="flex items-center justify-between" style="padding:8px 0;border-top:1px solid #1e293b;">' +
                        '<div>' +
                            '<div style="font-size:14px;font-weight:700;color:#f8fafc;">' + esc(h.name) + '</div>' +
                            '<div style="font-size:12px;color:#94a3b8;">' + h.height + ' • ' + h.draw + ' тяга</div>' +
                        '</div>' +
                        '<button type="button" class="del-hk-btn" data-id="' + h.id + '" style="background:rgba(127,29,29,0.4);color:#fca5a5;padding:5px 9px;font-size:12px;">✕</button>' +
                    '</div>'
                ).join('');
            }

            if (!db.garage.bowls || db.garage.bowls.length === 0) {
                bwList.innerHTML = '<div style="font-size:13px;color:#64748b;text-align:center;padding:8px;">Чаш пока нет</div>';
            } else {
                bwList.innerHTML = db.garage.bowls.map(b =>
                    '<div class="flex items-center justify-between" style="padding:8px 0;border-top:1px solid #1e293b;">' +
                        '<div>' +
                            '<div style="font-size:14px;font-weight:700;color:#f8fafc;">' + esc(b.name) + '</div>' +
                            '<div style="font-size:12px;color:#94a3b8;">' + b.type + ' • ' + b.material + '</div>' +
                        '</div>' +
                        '<button type="button" class="del-bw-btn" data-id="' + b.id + '" style="background:rgba(127,29,29,0.4);color:#fca5a5;padding:5px 9px;font-size:12px;">✕</button>' +
                    '</div>'
                ).join('');
            }

            hkList.querySelectorAll('.del-hk-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    window.UI.confirm('Удалить кальян?', 'Он исчезнет из вашего гаража.', () => {
                        window.StorageAPI.deleteGarageHookah(btn.dataset.id);
                        window.UI.toast('Кальян удалён');
                        renderLists();
                    });
                });
            });

            bwList.querySelectorAll('.del-bw-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    window.UI.confirm('Удалить чашу?', 'Она исчезнет из вашего гаража.', () => {
                        window.StorageAPI.deleteGarageBowl(btn.dataset.id);
                        window.UI.toast('Чаша удалена');
                        renderLists();
                    });
                });
            });
        }

        document.getElementById('btn-add-hk').addEventListener('click', () => {
            const nameInput = document.getElementById('hk-name');
            const name = nameInput.value.trim();
            if (!name) {
                window.UI.toast('Введи модель кальяна!', true);
                return;
            }
            const height = document.getElementById('hk-height').value;
            const draw = document.getElementById('hk-draw').value;
            window.StorageAPI.addGarageHookah(name, height, draw);
            nameInput.value = '';
            window.UI.toast('Кальян добавлен в гараж');
            renderLists();
        });

        document.getElementById('btn-add-bw').addEventListener('click', () => {
            const nameInput = document.getElementById('bw-name');
            const name = nameInput.value.trim();
            if (!name) {
                window.UI.toast('Введи название чаши!', true);
                return;
            }
            const type = document.getElementById('bw-type').value;
            const material = document.getElementById('bw-material').value;
            window.StorageAPI.addGarageBowl(name, type, material);
            nameInput.value = '';
            window.UI.toast('Чаша добавлена в гараж');
            renderLists();
        });

		const gHookahBtn = document.getElementById('garage-guide-hookahs');
		if (gHookahBtn && window.SetupGuideUI) {
			gHookahBtn.addEventListener('click', () => window.SetupGuideUI.open('hookahs'));
		}
		const gBowlBtn = document.getElementById('garage-guide-bowls');
		if (gBowlBtn && window.SetupGuideUI) {
			gBowlBtn.addEventListener('click', () => window.SetupGuideUI.open('bowls'));
		}

        renderLists();
    };
})();
