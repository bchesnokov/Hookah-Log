window.SetupGuideUI = (function () {
    const PACKING_CARDS = [
        {
            id: 'Воздушная',
            title: '🌬 Воздушная (с отступом)',
            badge: 'Мягко и вкусно',
            desc: 'Табак распушён, уложен рыхло, между табаком и дном калауда остаётся зазор 2–3 мм. Воздух свободно проходит сквозь лист, вкус раскрывается чисто и без перегрева.',
            tip: 'Подходит для: лёгких табаков, новичков и яркой вкусопередачи.',
            svg: '<svg viewBox="0 0 120 76" width="120" height="76" fill="none">' +
                    '<rect x="34" y="6" width="52" height="10" rx="3" stroke="currentColor" stroke-width="2"/>' +
                    '<path class="ach-anim-smoke" d="M46 19v5M60 19v5M74 19v5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
                    '<path d="M26 24h68l-8 24H34l-8-24z" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>' +
                    '<path d="M52 48h16v20H52V48z" stroke="currentColor" stroke-width="2.2"/>' +
                    '<path class="ach-anim-float" d="M35 34c5-3 10 3 15 0s10 3 15 0 10 3 15 0 5 2 5 2l-4 10H39l-4-12z" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="1.5"/>' +
                 '</svg>'
        },
        {
            id: 'В касание',
            title: '👌 В касание',
            badge: 'Золотой стандарт',
            desc: 'Пупырки (или дно) калауда слегка касаются верхнего слоя табака, но не вдавливают его. Даёт густой дым, быстрый прогрев и отличное раскрытие крепости.',
            tip: 'Подходит для: большинства современных табаков (Darkside, Musthave, Blackburn).',
            svg: '<svg viewBox="0 0 120 76" width="120" height="76" fill="none">' +
                    '<rect class="ach-anim-pulse" x="34" y="13" width="52" height="10" rx="3" stroke="currentColor" stroke-width="2"/>' +
                    '<path d="M26 24h68l-8 24H34l-8-24z" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>' +
                    '<path d="M52 48h16v20H52V48z" stroke="currentColor" stroke-width="2.2"/>' +
                    '<path d="M31 25h58l-6 21H37l-6-21z" fill="currentColor" fill-opacity="0.4" stroke="currentColor" stroke-width="1.5"/>' +
                 '</svg>'
        },
        {
            id: 'Плотная',
            title: '🧱 Плотная (трамбовка)',
            badge: 'Долгий покур',
            desc: 'Табак плотно прижат пальцами или шилом ниже краёв чаши с небольшим отступом. Прогревается чуть дольше, но курится плавно 60–80 минут без потери вкуса.',
            tip: 'Подходит для: жаростойких табаков (Tangiers, Bonche, Satyr) на фанеле.',
            svg: '<svg viewBox="0 0 120 76" width="120" height="76" fill="none">' +
                    '<rect x="34" y="8" width="52" height="10" rx="3" stroke="currentColor" stroke-width="2"/>' +
                    '<path d="M26 24h68l-8 24H34l-8-24z" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>' +
                    '<path d="M52 48h16v20H52V48z" stroke="currentColor" stroke-width="2.2"/>' +
                    '<path class="ach-anim-pulse" d="M34 33h52l-4 13H38l-4-13z" fill="currentColor" fill-opacity="0.55" stroke="currentColor" stroke-width="1.6"/>' +
                 '</svg>'
        },
        {
            id: 'Оверпак',
            title: '🔥 Оверпак (с горкой)',
            badge: 'Максимальный жар',
            desc: 'Табак укладывается выше бортов чаши горкой и прижимается сверху горячим калаудом. Верхний слой запекается в защитную «корочку» и мощно прогревает низ.',
            tip: 'Осторожно: только для очень жаростойких табаков и опытных любителей крепкого.',
            svg: '<svg viewBox="0 0 120 76" width="120" height="76" fill="none">' +
                    '<rect class="ach-anim-float" x="34" y="7" width="52" height="10" rx="3" stroke="currentColor" stroke-width="2"/>' +
                    '<path d="M26 24h68l-8 24H34l-8-24z" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>' +
                    '<path d="M52 48h16v20H52V48z" stroke="currentColor" stroke-width="2.2"/>' +
                    '<path d="M30 24c8-8 52-8 60 0l-6 22H36l-6-22z" fill="currentColor" fill-opacity="0.45" stroke="currentColor" stroke-width="1.6"/>' +
                    '<path class="ach-anim-smoke" d="M42 18h36" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>' +
                 '</svg>'
        }
    ];
	
    const HOOKAH_CARDS = [
        {
            title: '🫧 Диффузорная тяга',
            badge: 'Тихо и мягко',
            desc: 'На конце погружной шахты есть отверстия (диффузор), разбивающие крупный пузырь воздуха на десятки мелких. Тяга становится лёгкой, бесшумной и плавной.',
            tip: 'Идеально для: просмотра фильмов, общения и комфортного курения дома.',
            svg: '<svg viewBox="0 0 120 76" width="120" height="76" fill="none">' +
                    '<path d="M40 16h40l8 46H32l8-46z" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>' +
                    '<path d="M35 44h50" stroke="currentColor" stroke-width="1.6" stroke-dasharray="4 3"/>' +
                    '<rect x="55" y="10" width="10" height="44" rx="2" stroke="currentColor" stroke-width="2"/>' +
                    '<circle class="ach-anim-smoke" cx="46" cy="54" r="2.2" fill="currentColor"/>' +
                    '<circle class="ach-anim-smoke" style="animation-delay:0.4s;" cx="51" cy="50" r="1.8" fill="currentColor"/>' +
                    '<circle class="ach-anim-smoke" style="animation-delay:0.8s;" cx="74" cy="54" r="2.2" fill="currentColor"/>' +
                    '<circle class="ach-anim-smoke" style="animation-delay:1.2s;" cx="69" cy="49" r="1.8" fill="currentColor"/>' +
                 '</svg>'
        },
        {
            title: '🌊 Классическая тяга',
            badge: 'Плотная и басовитая',
            desc: 'Шахта заканчивается открытой трубой без диффузора. Воздух проходит крупными пузырями с характерным приятным «бульканьем» и лёгким сопротивлением на вдохе.',
            tip: 'Идеально для: любителей классического восточного курения и плотной тяги.',
            svg: '<svg viewBox="0 0 120 76" width="120" height="76" fill="none">' +
                    '<path d="M40 16h40l8 46H32l8-46z" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>' +
                    '<path d="M35 44h50" stroke="currentColor" stroke-width="1.6" stroke-dasharray="4 3"/>' +
                    '<rect x="54" y="10" width="12" height="44" stroke="currentColor" stroke-width="2"/>' +
                    '<circle class="ach-anim-pulse" cx="47" cy="53" r="4.5" stroke="currentColor" stroke-width="2"/>' +
                    '<circle class="ach-anim-pulse" style="animation-delay:0.6s;" cx="73" cy="53" r="4.5" stroke="currentColor" stroke-width="2"/>' +
                 '</svg>'
        },
        {
            title: '📏 Высота шахты (Компакт/Средний/Высокий)',
            badge: 'Охлаждение и мобильность',
            desc: 'Компакт (30–40 см) удобно брать в поездки, он даёт более тёплый и насыщенный дым. Высокий (60+ см) лучше охлаждает дым и устойчивее стоит на полу.',
            tip: 'Золотая середина для дома: средний кальян высотой 45–55 см.',
            svg: '<svg viewBox="0 0 120 76" width="120" height="76" fill="none">' +
                    '<path class="ach-anim-float" d="M36 42h14l3 22H33l3-22zM41 30h4v12h-4V30z" stroke="currentColor" stroke-width="2"/>' +
                    '<path class="ach-anim-float" style="animation-delay:0.5s;" d="M70 34h16l4 30H66l4-30zM76 12h4v22h-4V12z" stroke="currentColor" stroke-width="2"/>' +
                    '<path d="M26 64h68" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
                 '</svg>'
        },
        {
            title: '🏺 Материалы чаш: Глина, Глазурь, Силикон',
            badge: 'Вкус и прогрев',
            desc: 'Глина даёт мягкий, плавный прогрев. Глазурь не впитывает сироп (вкусы не смешиваются) и греет быстрее. Силикон не бьётся и прощает перегрев новичкам.',
            tip: 'Лайфхак: для ярких фруктов берите глазурь, для десертов и табачности - глину.',
            svg: '<svg viewBox="0 0 120 76" width="120" height="76" fill="none">' +
                    '<path d="M24 24h28l-4 20H28l-4-20zM34 44h8v14h-8V44z" stroke="currentColor" stroke-width="2"/>' +
                    '<path class="ach-anim-pulse" d="M68 24h28l-4 20H72l-4-20zM78 44h8v14h-8V44z" fill="currentColor" fill-opacity="0.28" stroke="currentColor" stroke-width="2"/>' +
                    '<path class="ach-anim-smoke" d="M38 18v-5M82 18v-5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
                 '</svg>'
        }
    ];
	
    const BOWL_CARDS = [
        {
            title: '🕳 Прямоток (Турка / Убивашка)',
            badge: 'Больше крепости',
            desc: 'Отверстия расположены прямо на дне чаши. Горячий воздух проходит сквозь всю толщу табака сверху вниз и уходит в шахту - сироп и никотин отдаются максимально ярко.',
            tip: 'Идеальна для: сухих и средних табаков, когда хочется покрепче.',
            svg: '<svg viewBox="0 0 120 76" width="120" height="76" fill="none">' +
                    '<path d="M26 16h68l-8 28H34L26 16z" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>' +
                    '<path d="M52 44h16v24H52V44z" stroke="currentColor" stroke-width="2.2"/>' +
                    '<path class="ach-anim-smoke" d="M44 22v18M60 22v36M76 22v18" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 3"/>' +
                    '<circle cx="44" cy="44" r="2" fill="currentColor"/><circle cx="60" cy="44" r="2" fill="currentColor"/><circle cx="76" cy="44" r="2" fill="currentColor"/>' +
                 '</svg>'
        },
        {
            title: '🌋 Фанел (Phunnel)',
            badge: 'Сочный вкус без горечи',
            desc: 'В центре чаши возвышается «вулкан» с одним большим отверстием. Сироп остаётся внутри чаши и не стекает в колбу, поэтому табак долго не пересыхает и не горчит.',
            tip: 'Идеален для: очень влажных, сиропистых табаков и долгих сессий.',
            svg: '<svg viewBox="0 0 120 76" width="120" height="76" fill="none">' +
                    '<path d="M26 16h68l-8 28H34L26 16z" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>' +
                    '<path d="M52 44h16v24H52V44z" stroke="currentColor" stroke-width="2.2"/>' +
                    '<path d="M53 44l4-18h6l4 18" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" fill="rgba(15,23,42,0.9)"/>' +
                    '<path class="ach-anim-float" d="M36 33h16v9H36zM68 33h16v9H68z" fill="currentColor" fill-opacity="0.35"/>' +
                    '<path class="ach-anim-smoke" d="M42 20c6 0 12 2 18 8M78 20c-6 0-12 2-18 8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
                 '</svg>'
        },
		{
            title: '💥 Убивашка (Killer Bowl)',
            badge: 'Максимум крепости',
            desc: 'Чаша с плоским дном и толстыми стенками. Табак прогревается равномерно по всему объёму сразу, отдавая максимум никотина и яркий удар по горлу (ТХ).',
            tip: 'Подходит для: опытных курильщиков и крепких забивок.',
            svg: '<svg viewBox="0 0 120 76" width="120" height="76" fill="none">' +
                    '<path d="M26 18h68v22c0 3-2 5-5 5H31c-3 0-5-2-5-5V18z" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>' +
                    '<path d="M52 45h16v22H52V45z" stroke="currentColor" stroke-width="2.2"/>' +
                    '<path class="ach-anim-pulse" d="M31 27h58v13H31z" fill="currentColor" fill-opacity="0.4"/>' +
                    '<path class="ach-anim-smoke" d="M44 12v4M60 10v6M76 12v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
                 '</svg>'
        }
    ];

    const HEAT_CARDS = [
        {
            title: '🔥 Схема «3 угля (25 мм)»',
            badge: 'Классика для дома',
            desc: 'Ставим 3 угля в калауд (2 внутрь, 1 на ребро сверху) и накрываем колпаком на 5 минут. После раскуривания колпак снимаем, а 3-й уголь ставим внутрь или убираем, если жара много.',
            tip: 'Лучший баланс: чаша не сгорает даже у новичка.',
            svg: '<svg viewBox="0 0 120 76" width="120" height="76" fill="none">' +
                    '<rect x="24" y="42" width="72" height="14" rx="4" stroke="currentColor" stroke-width="2.2"/>' +
                    '<rect class="ach-anim-pulse" x="34" y="24" width="20" height="16" rx="3" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="2"/>' +
                    '<rect class="ach-anim-pulse" x="66" y="24" width="20" height="16" rx="3" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="2"/>' +
                    '<rect class="ach-anim-float" x="50" y="9" width="20" height="14" rx="3" fill="currentColor" fill-opacity="0.6" stroke="currentColor" stroke-width="2"/>' +
                 '</svg>'
        },
        {
            title: '♨️ Схема «4 угля (25 мм)»',
            badge: 'Быстрый старт за 4 мин',
            desc: 'Греем чашу 4 минуты на 4 углях (3 внутри + 1 на ребре) под колпаком. Как только появился густой дым - сразу убираем колпак и снимаем 1 уголь на блюдце, оставляя курить на 3 углях.',
            tip: 'Важно: не забыть снять 4-й уголь после прогрева!',
            svg: '<svg viewBox="0 0 120 76" width="120" height="76" fill="none">' +
                    '<rect x="20" y="44" width="80" height="14" rx="4" stroke="currentColor" stroke-width="2.2"/>' +
                    '<rect class="ach-anim-pulse" x="26" y="26" width="18" height="16" rx="3" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="2"/>' +
                    '<rect class="ach-anim-pulse" x="51" y="26" width="18" height="16" rx="3" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="2"/>' +
                    '<rect class="ach-anim-pulse" x="76" y="26" width="18" height="16" rx="3" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="2"/>' +
                    '<path class="ach-anim-smoke" d="M60 8v12M54 13l6-6 6 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
                 '</svg>'
        }
    ];
	
    const HEAT_CTRL_CARDS = [
        {
            id: 'Калауд',
            title: '🛸 Калауд (Kaloud Lotus)',
            badge: 'Комфорт и стабильность',
            desc: 'Алюминиевый контроллер жара с крышкой-лепестками. Мягко и равномерно прогревает чашу, прощает ошибки с контролем температуры и не требует фольги.',
            tip: 'Подходит для: большинства домашних и клубных покуров.',
            svg: '<svg viewBox="0 0 120 76" width="120" height="76" fill="none">' +
                    '<path class="ach-anim-float" d="M36 16h48l-4 6H40l-4-6z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' +
                    '<path d="M30 26h60l-6 26H36l-6-26z" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>' +
                    '<path class="ach-anim-pulse" d="M42 34h14v12H42zM64 34h14v12H64z" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="1.6"/>' +
                    '<path class="ach-anim-smoke" d="M46 56v6M60 56v8M74 56v6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
                 '</svg>'
        },
        {
            id: 'На грани',
            title: '⚙️ На грани / Conceptic (Нержавейка)',
            badge: 'Мощный прямой жар',
            desc: 'Стальной контроллер без крышки с открытыми стенками. Быстрее и сильнее передаёт жар на табак, отлично раскрывает крепкие и жаростойкие линейки.',
            tip: 'Важно: греется агрессивнее алюминия - не перегрейте чашу!',
            svg: '<svg viewBox="0 0 120 76" width="120" height="76" fill="none">' +
                    '<path d="M28 22h64v28H28V22z" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>' +
                    '<path d="M28 32h64M44 22v10M60 22v10M76 22v10" stroke="currentColor" stroke-width="1.8"/>' +
                    '<rect class="ach-anim-pulse" x="38" y="34" width="18" height="14" rx="2" fill="currentColor" fill-opacity="0.45"/>' +
                    '<rect class="ach-anim-pulse" x="64" y="34" width="18" height="14" rx="2" fill="currentColor" fill-opacity="0.45"/>' +
                    '<path class="ach-anim-smoke" d="M44 54v8M60 54v10M76 54v8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>' +
                 '</svg>'
        },
        {
            id: 'Фольга',
            title: '🪙 Фольга (в 3–4 слоя)',
            badge: 'Чистый вкус и контроль',
            desc: 'Классика: плотно натянутая фольга с мелкими отверстиями. Мгновенно реагирует на перестановку углей - сдвинул уголь к краю, и жар сразу упал.',
            tip: 'Лайфхак: используйте плотную кальянную фольгу 30–40 мкм или 4 слоя обычной.',
            svg: '<svg viewBox="0 0 120 76" width="120" height="76" fill="none">' +
                    '<path d="M24 34h72l-8 24H32l-8-24z" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>' +
                    '<path d="M22 32h76v4H22v-4z" fill="currentColor" fill-opacity="0.5" stroke="currentColor" stroke-width="1.6"/>' +
                    '<rect class="ach-anim-float" x="34" y="14" width="18" height="16" rx="2" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="2"/>' +
                    '<rect class="ach-anim-float" x="68" y="14" width="18" height="16" rx="2" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="2"/>' +
                 '</svg>'
        },
        {
            id: 'Бача',
            title: '🕸 Бача / Сетка (Badcha)',
            badge: 'Для классики и оверпака',
            desc: 'Металлическая сетка-блюдце с трубочкой для отвода лишнего жара сверху. Угли лежат на сетке над табаком, обеспечивая лёгкую тягу и защиту от пригорания.',
            tip: 'Подходит для: глиняных турок и жаростойких табаков.',
            svg: '<svg viewBox="0 0 120 76" width="120" height="76" fill="none">' +
                    '<path d="M26 36h68l-8 24H34l-8-24z" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>' +
                    '<path d="M22 32h76" stroke="currentColor" stroke-width="2.6" stroke-dasharray="4 3"/>' +
                    '<path d="M58 10h4v22h-4V10z" stroke="currentColor" stroke-width="1.8"/>' +
                    '<rect class="ach-anim-pulse" x="34" y="16" width="18" height="14" rx="2" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="2"/>' +
                    '<rect class="ach-anim-pulse" x="68" y="16" width="18" height="14" rx="2" fill="currentColor" fill-opacity="0.35" stroke="currentColor" stroke-width="2"/>' +
                 '</svg>'
        }
    ];

    function open(initialTab) {
        const old = document.getElementById('setup-guide-modal');
        if (old) old.remove();

        let activeTab = initialTab || 'packing';

        const overlay = document.createElement('div');
        overlay.id = 'setup-guide-modal';
        overlay.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.88);backdrop-filter:blur(5px);z-index:10060;display:flex;align-items:center;justify-content:center;padding:12px;';

        const modal = document.createElement('div');
        modal.style.cssText = 'background:#0f172a;border:1px solid #334155;border-radius:22px;padding:18px;width:100%;max-width:440px;max-height:88vh;display:flex;flex-direction:column;box-shadow:0 24px 50px rgba(0,0,0,0.75);';

        const head = document.createElement('div');
        head.className = 'flex items-center justify-between mb-3';
        const h3 = document.createElement('h3');
        h3.style.cssText = 'margin:0;font-size:17px;color:var(--accent, #F59E0B);';
        h3.textContent = '📖 Шпаргалка кальянщика';
        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.style.cssText = 'background:transparent;color:#94a3b8;font-size:18px;padding:2px 8px;';
        closeBtn.textContent = '✕';
        closeBtn.addEventListener('click', () => overlay.remove());
        head.appendChild(h3);
        head.appendChild(closeBtn);
        modal.appendChild(head);

        const tabsRow = document.createElement('div');
        tabsRow.style.cssText = 'display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin-bottom:12px;';
		
        const bodyWrap = document.createElement('div');
        bodyWrap.style.cssText = 'overflow-y:auto;padding-right:2px;display:flex;flex-direction:column;gap:10px;';

        const tabs = [
            { id: 'packing', label: '🍂 Забивки' },
            { id: 'bowls', label: '🏺 Чаши' },
            { id: 'hookahs', label: '💨 Кальяны' },
            { id: 'heatctrl', label: '🛡️ Грелки' },
            { id: 'heat', label: '🔥 Угли' }
        ];

        function paint() {
            tabsRow.innerHTML = '';
            tabs.forEach(t => {
                const b = document.createElement('button');
                b.type = 'button';
                const isAct = activeTab === t.id;
                b.style.cssText = 'padding:8px 4px;border-radius:10px;font-size:12px;font-weight:700;' +
                    (isAct ? 'background:var(--accent, #F59E0B);color:#0B0F19;' : 'background:#1e293b;color:#cbd5e1;border:1px solid #334155;');
                b.textContent = t.label;
                b.addEventListener('click', () => {
                    activeTab = t.id;
                    paint();
                });
                tabsRow.appendChild(b);
            });

            bodyWrap.innerHTML = '';
            const source = activeTab === 'packing'
                ? PACKING_CARDS
                : (activeTab === 'bowls'
                    ? BOWL_CARDS
                    : (activeTab === 'hookahs'
                        ? HOOKAH_CARDS
                        : (activeTab === 'heatctrl' ? HEAT_CTRL_CARDS : HEAT_CARDS)));

            source.forEach(item => {
                const card = document.createElement('div');
                card.style.cssText = 'background:#0B0F19;border:1px solid #1e293b;border-radius:14px;padding:12px;display:flex;flex-direction:column;height:100%;';

                const top = document.createElement('div');
                top.style.cssText = 'display:flex;flex-direction:column;gap:4px;margin-bottom:8px;';
                const tEl = document.createElement('strong');
                tEl.style.cssText = 'font-size:14px;color:#ffffff;line-height:1.25;min-height:2.5em;';
                tEl.textContent = item.title;
                const bEl = document.createElement('span');
                bEl.style.cssText = 'align-self:flex-end;font-size:10px;font-weight:800;padding:2px 8px;border-radius:999px;background:var(--accent-soft, rgba(245,158,11,0.16));color:var(--accent, #F59E0B);white-space:nowrap;';
                bEl.textContent = item.badge;
                top.appendChild(tEl);
                top.appendChild(bEl);

                const schemaBox = document.createElement('div');
                schemaBox.style.cssText = 'display:flex;justify-content:center;align-items:center;background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:6px;margin-bottom:8px;color:var(--accent, #F59E0B);';
                schemaBox.innerHTML = item.svg;

                const descEl = document.createElement('p');
                descEl.style.cssText = 'margin:0 0 6px;font-size:12px;color:#cbd5e1;line-height:1.45;';
                descEl.textContent = item.desc;

                const tipEl = document.createElement('div');
                tipEl.style.cssText = 'font-size:11px;color:#94a3b8;margin-bottom:10px;';
                tipEl.textContent = '💡 ' + item.tip;

                card.appendChild(top);
                card.appendChild(schemaBox);
                card.appendChild(descEl);
                card.appendChild(tipEl);

                // Умный выбор значения в <select> с поиском по синонимам и автодобавлением
                function selectOptionSmart(selectId, keywords, fallbackLabel) {
                    const sel = document.getElementById(selectId);
                    if (!sel) return false;
                    const opts = Array.from(sel.options);
                    let match = opts.find(o => {
                        const valLow = (o.value + ' ' + o.textContent).toLowerCase();
                        return keywords.some(kw => valLow.includes(kw));
                    });
                    if (!match) {
                        match = document.createElement('option');
                        match.value = fallbackLabel;
                        match.textContent = fallbackLabel;
                        sel.appendChild(match);
                    }
                    sel.value = match.value;
                    sel.dispatchEvent(new Event('change'));
                    return true;
                }

                // Если это карточка забивки - добавляем кнопку мгновенного выбора в Конструктор
                if (activeTab === 'packing' && item.id) {
                    const packKeywords = {
                        'Воздушная': ['воздушн', 'отступ', 'рыхл'],
                        'В касание': ['касан'],
                        'Плотная': ['плотн', 'трамбов'],
                        'Оверпак': ['оверпак', 'горк', 'overpack']
                    };
                    const pickBtn = document.createElement('button');
                    pickBtn.type = 'button';
                    pickBtn.className = 'w-full';
                    pickBtn.style.cssText = 'margin-top:auto;background:#1e293b;color:var(--accent, #F59E0B);border:1px solid var(--accent, #F59E0B);padding:7px;border-radius:10px;font-size:12px;font-weight:700;';
                    pickBtn.textContent = '✓ Выбрать эту забивку';
                    pickBtn.addEventListener('click', () => {
                        selectOptionSmart('setup-packing', packKeywords[item.id] || [item.id.toLowerCase()], item.id);
                        overlay.remove();
                        if (window.UI) window.UI.toast('Выбрана забивка: ' + item.title);
                    });
                    card.appendChild(pickBtn);
                }

                if (activeTab === 'heatctrl' && item.id) {
                    const heatKeywords = {
                        'Калауд': ['калауд', 'kaloud', 'lotus', 'лотус', 'контроллер'],
                        'На грани': ['грани', 'нержав', 'conceptic', 'консептик', 'сталь'],
                        'Фольга': ['фольг'],
                        'Бача': ['бача', 'сетк', 'badcha']
                    };
                    const pickHeatBtn = document.createElement('button');
                    pickHeatBtn.type = 'button';
                    pickHeatBtn.className = 'w-full';
                    pickHeatBtn.style.cssText = 'margin-top:auto;background:#1e293b;color:var(--accent, #F59E0B);border:1px solid var(--accent, #F59E0B);padding:7px;border-radius:10px;font-size:12px;font-weight:700;';
                    pickHeatBtn.textContent = '✓ Выбрать эту грелку';
                    pickHeatBtn.addEventListener('click', () => {
                        selectOptionSmart('setup-heat', heatKeywords[item.id] || [item.id.toLowerCase()], item.id);
                        overlay.remove();
                        if (window.UI) window.UI.toast('Выбрана грелка: ' + item.title);
                    });
                    card.appendChild(pickHeatBtn);
                }

				bodyWrap.appendChild(card);
			});
		}
		
		modal.appendChild(tabsRow);
		modal.appendChild(bodyWrap);
		overlay.appendChild(modal);
		overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
		document.body.appendChild(overlay);
		paint();
	}
	return { open };
})
();