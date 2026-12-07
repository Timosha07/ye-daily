/* YE DAILY — Bilingual (EN + RU) Quote Meaning, Historical Context & Mindset Analyzer */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.YeInsights = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  // Hand-crafted, historically grounded EN + RU breakdowns for Kanye's most iconic quotes & tweets
  const BESPOKE = {
    c_grammys_2005: {
      eraEn: "47th Grammy Awards (Feb 2005) — accepting Best Rap Album for The College Dropout after years of labels telling him he was 'just a producer'.",
      eraRu: "47-я премия «Грэмми» (февраль 2005) — речь Канье при получении награды за лучший рэп-альбом (The College Dropout) после лет, когда лейблы не верили в него как в артиста.",
      meaningEn: "Ye rejects the defensive mindset of rehearsing failure in advance. When you prepare with full conviction, backup excuses become irrelevant — the result itself answers every doubter.",
      meaningRu: "Канье отвергает психологию «запасного плана на случай провала». Когда ты вкладываешься на максимум и веришь в свой уровень, тебе не нужно придумывать оправдания — сам результат закрывает все вопросы.",
      applyEn: "Walk into today's exam or challenge prepared to execute, not rehearsing how you'll explain falling short.",
      applyRu: "Заходи на экзамен или важную задачу с настроем забрать своё, а не прокручивать в голове оправдания на случай неудачи.",
    },
    c_fan_of_myself_2013: {
      eraEn: "Zane Lowe BBC Radio 1 interview (Sep 2013, Yeezus era) — one of Kanye's most defining manifestos on self-belief.",
      eraRu: "Легендарное интервью Зейну Лоу на BBC Radio 1 (сентябрь 2013, эпоха Yeezus) — главный манифест Канье о вере в себя.",
      meaningEn: "What outsiders mistake for arrogance is actually a mirror. Ye argues that people connect with his music because it gives them permission to drop self-doubt and back their own ambition unapologetically.",
      meaningRu: "То, что со стороны часто называют высокомерием, на самом деле — зеркало. Канье объясняет: люди ценят его творчество потому, что оно даёт им смелость перестать сомневаться в себе и верить в собственный масштаб.",
      applyEn: "Don't just admire confidence from a distance — treat yourself with the exact same respect and standard today.",
      applyRu: "Не просто восхищайся чужой уверенностью со стороны — перенеси этот же стандарт веры на самого себя прямо сегодня.",
    },
    c_everything_im_not_2007: {
      eraEn: "From 'Everything I Am' on Graduation (2007) — reflecting on not fitting the stereotypical rap mold.",
      eraRu: "Строчка из трека «Everything I Am» с альбома Graduation (2007) — размышление о том, почему он никогда не вписывался в чужие шаблоны.",
      meaningEn: "Your perceived flaws, oddities, and the ways you don't fit conventional expectations are the exact raw materials that build an irreplaceable identity.",
      meaningRu: "Всё, в чём ты не похож на «стандарт» и за что тебя пытались принизить, в итоге и формирует твою уникальную силу, которую невозможно скопировать.",
      applyEn: "Stop trying to copy someone else's blueprint. Lean into your own strengths and way of thinking.",
      applyRu: "Перестань подгонять себя под чужой шаблон — опирайся на свой нестандартный склад ума и сильные стороны.",
    },
    c_flyness_2010: {
      eraEn: "Early Twitter era (Aug 2010, right before My Beautiful Dark Twisted Fantasy) — pure classic @kanyewest aphorism.",
      eraRu: "Ранний Twitter Канье (август 2010, перед выходом My Beautiful Dark Twisted Fantasy) — один из его самых знаменитых твитов.",
      meaningEn: "Hesitation kills more talent than lack of ability. Recognizing your own quality ('flyness') is the antidote to shrinking yourself out of fear of being judged.",
      meaningRu: "Скромность из страха осуждения губит больше талантов, чем нехватка навыков. Когда ты осознаёшь собственную ценность, скованность исчезает сама.",
      applyEn: "Speak clearly, write decisively, and stop second-guessing answers you actually know.",
      applyRu: "Действуй решительно, говори уверенно и не зачёркивай правильные решения из-за лишних сомнений.",
    },
    c_writing_history_2013: {
      eraEn: "Yeezus era (2013) — when critics questioned his radical sonic shift and comparisons to past eras.",
      eraRu: "Эпоха Yeezus (2013) — период, когда критики пытались сравнивать его новый дерзкий звук со старыми альбомами.",
      meaningEn: "Obsessing over past achievements or other people's commentary keeps you stuck in spectator mode. True builders stay locked on making the next milestone.",
      meaningRu: "Зацикленность на прошлых заслугах или чужих оценках держит тебя в роли зрителя. Те, кто меняет правила игры, полностью сфокусированы на действии здесь и сейчас.",
      applyEn: "Quit over-analyzing yesterday's mistakes or scrolling others' results — focus 100% on what you're building today.",
      applyRu: "Хватит оглядываться на вчерашние промахи и сравнивать себя с другими — направь всю энергию в сегодняшнюю задачу.",
    },
    c_shoot_for_stars_2007: {
      eraEn: "Graduation era (2007) — echoing his 'Homecoming' / ambitious Chicago dreamer ethos.",
      eraRu: "Эпоха Graduation (2007) — философия максимальной планки, с которой Канье вырвался из Чикаго на мировую сцену.",
      meaningEn: "Setting safe, modest goals caps your ceiling before you even start. Aiming absurdly high means even an imperfect attempt lands far above average.",
      meaningRu: "Заниженные «безопасные» цели ограничивают твой потолок ещё до старта. Когда целишься на максимум, даже неидеальный результат выносит тебя намного выше среднего уровня.",
      applyEn: "Aim for the top mark today — don't study or prepare just to 'barely pass'.",
      applyRu: "Настраивайся на максимальный результат, а не на «лишь бы просто сдать».",
    },
    c_giving_up_harder: {
      eraEn: "Wyoming philosophy period (Apr 2018) — sharing core principles of persistence in real time on Twitter.",
      eraRu: "Философский период в Вайоминге (апрель 2018) — серия твитов Канье о силе воли и упорстве.",
      meaningEn: "Quitting feels easier only for a split second; living with the regret of folding is far heavier than pushing through temporary discomfort.",
      meaningRu: "Сдаться кажется проще только в первую секунду — на самом деле жить с чувством, что ты отступил, намного тяжелее, чем дожать задачу до конца.",
      applyEn: "When fatigue hits midway through studying or a hard problem, push one more round — regret weighs more than effort.",
      applyRu: "Когда накатывает усталость на середине подготовки или сложной задачи, сделай ещё один рывок — жалеть о сдаче тяжелее, чем дотерпеть.",
    },
    c_pursuit_awesomeness: {
      eraEn: "Yeezus / New York Times era (2013) — defining his personal bar for creative output.",
      eraRu: "Эпоха Yeezus (2013) — формулировка личной планки качества Канье в музыке и дизайне.",
      meaningEn: "Most people stop as soon as something is 'good enough' or 'acceptable'. Ye flips the baseline: excellence isn't the finish line — it's the starting floor.",
      meaningRu: "Большинство останавливается, как только результат становится «нормальным». Канье переворачивает шкалу: высокий стандарт — это не предел мечтаний, а базовый минимум.",
      applyEn: "Raise your default standard today. Do the clean, thorough version instead of cutting corners.",
      applyRu: "Подними свой базовый стандарт на сегодня — сделай работу чисто и глубоко, без халтуры.",
    },
    c_winning_only_option: {
      eraEn: "Donda / Independence era (Sep 2020) — during his high-stakes stand over creative freedom and contracts.",
      eraRu: "Эпоха Donda (сентябрь 2020) — период жёсткой борьбы Канье за независимость и права на свою музыку.",
      meaningEn: "Eliminating psychological escape hatches sharpens focus. When you decide defeat isn't on the table, your brain shifts from worrying to finding a way through.",
      meaningRu: "Когда ты мысленно убираешь пути к отступлению, пропадает паника и включается режим поиска решений. Мозг перестаёт сомневаться и начинает работать исключительно на победу.",
      applyEn: "Lock in completely on the task in front of you. Treat passing and crushing it as non-negotiable.",
      applyRu: "Соберись полностью и убери сомнения — относись к своей цели как к единственному возможному сценарию.",
    },
    c_greatest_award: {
      eraEn: "Oxford Guild / Yeezy Season era (2015) — speaking about legacy vs. forward momentum.",
      eraRu: "Период лекции в Оксфорде и запуска Yeezy (2015) — разговор о наследии и движении вперёд.",
      meaningEn: "Trophies celebrate who you were yesterday. Real greatness stays hungry and defines itself by the next creation still ahead.",
      meaningRu: "Прошлые награды — это вчерашний день. Настоящий масштаб определяется тем, что ты готов создать дальше, а не старыми медалями.",
      applyEn: "Use past wins for quiet confidence, not comfort — your best work is still ahead of you.",
      applyRu: "Используй прошлые успехи как опору, но не расслабляйся — твои главные победы ещё впереди.",
    },
    c_be_amazing: {
      eraEn: "Zane Lowe BBC Radio 1 interview (Sep 2013) — challenging society's reflex to shrink ambitious people.",
      eraRu: "Интервью Зейну Лоу на BBC Radio 1 (сентябрь 2013) — знаменитый выпад против навязанной «удобной скромности».",
      meaningEn: "Culture constantly tells young ambitious people to 'tone it down' and stay humble so others feel comfortable. Ye counters that the world actually needs people brave enough to chase greatness out loud.",
      meaningRu: "Окружение постоянно шепчет «будь поскромнее, не высовывайся», чтобы никого не смущать. Канье напоминает: миру нужны те, кто осмелится стремиться к величию в открытую.",
      applyEn: "Don't dim your ambition to fit in with low-effort energy around you. Go be great today.",
      applyRu: "Не приглушай свои амбиции ради того, чтобы вписаться в посредственность вокруг. Выложись на максимум.",
    },
    c_nothing_promised_2018: {
      eraEn: "Wyoming philosophy tweetstorm (Apr 25, 2018) — stark reminder of mortality and urgency.",
      eraRu: "Философская серия твитов из Вайоминга (25 апреля 2018) — предельно честное напоминание о цене времени.",
      meaningEn: "Nothing is guaranteed to wait for you — not time, not comfort, not second chances. That stark truth isn't depressing; it's liberating urgency to act now instead of procrastinating.",
      meaningRu: "Никто не гарантирует тебе бесконечное время и идеальные условия завтра. Это не пессимизм, а жёсткая ясность: если хочешь чего-то добиться — действуй прямо сейчас, без откладываний.",
      applyEn: "Stop waiting for perfect motivation. Start the hardest thing on your list right now.",
      applyRu: "Не жди «идеального момента» или вдохновения — начни самую важную задачу прямо сейчас.",
    },
    c_rising_sun_2012: {
      eraEn: "Classic 2012 tweet — a rare poetic balance of humility, faith, and optimism from Ye.",
      eraRu: "Классический твит 2012 года — редкий поэтичный баланс между внутренним стержнем, отсутствием пустого снобизма и верой в будущее.",
      meaningEn: "Three rules in one sentence: stay grounded (don't get arrogant), stay anchored to your core values/faith, and always face forward toward what's coming next.",
      meaningRu: "Три правила в одной фразе: не задирай нос (оставайся на земле), держи сердце чистым и верным своим ценностям, и всегда смотри вперёд — в новый день.",
      applyEn: "Stay calm, humble in preparation, and relentlessly optimistic about what's ahead.",
      applyRu: "Сохраняй холодную голову, уважай процесс подготовки и смотри вперёд без страха.",
    },
    c_distraction_2018: {
      eraEn: "Wyoming tweetstorm (Apr 17, 2018) — tweeted while writing his real-time philosophy book in isolation.",
      eraRu: "Серия твитов из Вайоминга (17 апреля 2018) — написано в уединении, когда Канье называл свой Twitter «книгой философии в реальном времени».",
      meaningEn: "You rarely fail because your vision was bad — you fail because noise, scrolling, drama, and trivial obligations splinter your attention until nothing deep gets finished.",
      meaningRu: "Большие цели редко рушатся из-за нехватки способностей — их убивает информационный шум, суета и бесконечные отвлечения, которые дробят фокус на куски.",
      applyEn: "Put your phone on Do Not Disturb, close extra tabs, and protect one unbroken block of deep focus.",
      applyRu: "Включи «Не беспокоить», закрой лишние вкладки и защити свой фокус — сейчас решает глубина внимания.",
    },
    c_protect_create_2018: {
      eraEn: "Wyoming tweetstorm (Apr 17, 2018) — reflecting on mental clarity as the engine of his artistry.",
      eraRu: "Философские твиты из Вайоминга (17 апреля 2018) — о защите ясного ума как главного инструмента творца.",
      meaningEn: "Your creative energy and sharp mind are your most valuable assets. Guard your sleep, environment, and mental bandwidth from anything that drains your ability to think and build.",
      meaningRu: "Твоя способность глубоко мыслить и создавать — главный капитал. Защищай свой сон, окружение и ментальную энергию от всего, что высасывает силы впустую.",
      applyEn: "Say no to pointless drains today so your best energy goes into studying, building, or creating.",
      applyRu: "Отрежь сегодня всё, что зря сжигает твои нервы — сбереги ясную голову для главного дела.",
    },
    c_to_be_great_2018: {
      eraEn: "Wyoming tweetstorm (Apr 24, 2018) — echoing Emerson's classic idea through Ye's own life.",
      eraRu: "Твит из Вайоминга (24 апреля 2018) — переосмысление классической мысли Эмерсона через личный опыт Канье.",
      meaningEn: "If everyone immediately agrees with every move you make, you're probably just repeating what already feels safe. Original thinkers are almost always misunderstood before their results prove them right.",
      meaningRu: "Если все вокруг сразу с тобой соглашаются, скорее всего, ты просто идёшь проторенной дорожкой. Людей с высоким уровнем мышления почти всегда сначала не понимают — пока результат не расставит всё по местам.",
      applyEn: "Don't panic if others don't get your grind or goals right now — let execution explain it later.",
      applyRu: "Не переживай, если окружающие сейчас не понимают твой темп или цели — твой результат всё объяснит позже.",
    },
    c_foresight_2018: {
      eraEn: "Wyoming tweetstorm (Apr 24, 2018) — on trusting long-range intuition when short-term noise says otherwise.",
      eraRu: "Твит из Вайоминга (24 апреля 2018) — о верности своему долгосрочному видению вопреки сиюминутному шуму.",
      meaningEn: "When you can genuinely see where things are headed before others do, flexibility on tactics is smart — but stubbornness on the core vision is essential.",
      meaningRu: "Если ты действительно видишь картину на несколько шагов вперёд, можно менять тактику, но нельзя предавать главное видение под давлением чужих сомнений.",
      applyEn: "Trust the long game you're playing this semester and stay locked on your bigger goal.",
      applyRu: "Держи в голове свою большую цель на годы вперёд и не сбивайся с курса из-за временных трудностей.",
    },
    c_be_fearless_2018: {
      eraEn: "Wyoming tweetstorm (Apr 21, 2018) — urging independent thought over social autopilot.",
      eraRu: "Твит из Вайоминга (21 апреля 2018) — призыв к самостоятельному мышлению вместо жизни на социальном автопилоте.",
      meaningEn: "Most people repeat borrowed opinions because standing out feels risky. Independent thinking requires the courage to ask what you actually believe and stand behind it.",
      meaningRu: "Большинство повторяет чужие готовые мнения, потому что боится выделиться. Настоящий масштаб начинается со смелости мыслить своей головой.",
      applyEn: "Think independently through tough problems today instead of freezing or copying blindly.",
      applyRu: "Думай своей головой и доверяй собственной логике на сложных задачах — не зажимайся.",
    },
    c_greatest_day_2018: {
      eraEn: "Wyoming tweetstorm (Apr 19, 2018) — setting an intentional tone for the morning.",
      eraRu: "Твит из Вайоминга (19 апреля 2018) — настройка правильного вектора с самого утра.",
      meaningEn: "Optimism isn't naive denial — it's an active stance. Treating today as an upward trajectory primes your focus to spot opportunities rather than excuses.",
      meaningRu: "Оптимизм здесь — не розовые очки, а осознанный выбор фокуса. Когда ты воспринимаешь сегодняшний день как шаг вверх, ты видишь возможности вместо преград.",
      applyEn: "Start the day on offense, not defense — expect progress and earn it.",
      applyRu: "Начинай день с позиции силы, а не защиты — настройся на прогресс и подкрепи его действием.",
    },
    c_glass_overflowing: {
      eraEn: "Wyoming era (Apr 2018) — transcending the old 'optimist vs. pessimist' cliché.",
      eraRu: "Эпоха Wyoming (апрель 2018) — выход за пределы банального спора «стакан наполовину полон или пуст».",
      meaningEn: "Why debate scarcity ('half full vs. half empty') when you can operate from abundance — bringing so much preparation, energy, and craft that there's no question of running short?",
      meaningRu: "Зачем спорить о нехватке («наполовину полон или пуст»), когда можно жить из состояния избытка — вложить столько энергии и подготовки, чтобы ресурса было с запасом?",
      applyEn: "Over-prepare so thoroughly that you walk in with overflow confidence.",
      applyRu: "Подготовься с таким запасом, чтобы уверенность буквально переливалась через край.",
    },
    c_greatest_pain_2009: {
      eraEn: "VH1 Storytellers (2009, 808s era) — deadpan legendary quote blending humor and supreme showmanship.",
      eraRu: "Выступление VH1 Storytellers (2009, эпоха 808s) — культовая фраза на стыке самоиронии и абсолютной уверенности артиста.",
      meaningEn: "Half hilarious punchline, half genuine pride in craft: Ye puts so much passion into his performance that he's genuinely proud of what he delivers.",
      meaningRu: "Наполовину гениальная шутка, наполовину искренняя гордость за свой уровень: Канье вкладывает в дело столько души, что сам восхищается качеством своей работы.",
      applyEn: "Put so much quality into your work that you'd genuinely be proud to watch yourself do it.",
      applyRu: "Делай своё дело настолько мощно, чтобы самому хотелось аплодировать результату.",
    },
    c_genius_2013: {
      eraEn: "Jimmy Kimmel Live (Oct 2013) — addressing the backlash after calling himself a creative genius.",
      eraRu: "Шоу Jimmy Kimmel Live (октябрь 2013) — ответ Канье на упрёки в том, что он открыто называет себя гением.",
      meaningEn: "False modesty is just another form of dishonesty. Knowing your capability clearly — without apologizing for it — fuels the discipline to live up to it.",
      meaningRu: "Ложная скромность — это тоже нечестность. Трезво знать свой потенциал и не извиняться за него — значит брать ответственность соответствовать этому уровню.",
      applyEn: "Own what you're good at without shrinking, then back it up with real performance.",
      applyRu: "Признай свои сильные стороны без ложного стеснения — и докажи их делом.",
    },
    c_time_oxford_2015: {
      eraEn: "Oxford University Guild lecture (Mar 2015) — speaking to students on ambition, art, and priorities.",
      eraRu: "Лекция Канье в Оксфордском университете (март 2015) — обращение к студентам о целях, искусстве и приоритетах.",
      meaningEn: "Money can be earned back; hours cannot. Treating time as your highest luxury immediately clarifies what deserves your attention today and what doesn't.",
      meaningRu: "Деньги всегда можно заработать заново, а время не вернёшь. Как только ты начинаешь относиться к времени как к главной роскоши, сразу отпадает всё лишнее.",
      applyEn: "Spend the next hour like it's expensive — invest it directly in your craft or exam prep.",
      applyRu: "Отнесись к ближайшему часу как к самой дорогой валюте — вложи его в то, что реально двигает тебя вперёд.",
    },
    c_please_everybody_2013: {
      eraEn: "The New York Times interview (Jun 2013, Yeezus rollout) — flipping conventional safe advice upside down.",
      eraRu: "Интервью The New York Times (июнь 2013, перед выходом Yeezus) — переворот привычной «удобной» мудрости.",
      meaningEn: "People use 'you can't please everyone' as an excuse to stop pushing for universal resonance. Trying to reach the highest possible impact lifts your ambition far beyond playing it safe.",
      meaningRu: "Фразу «всем не угодишь» часто используют как оправдание, чтобы не стараться на максимум. Попытка создать нечто по-настоящему масштабное всегда выводит на другой уровень.",
      applyEn: "Don't use realistic-sounding clichés as an excuse to lower your effort.",
      applyRu: "Не прикрывайся удобными отговорками — попробуй сделать так мощно, как только способен.",
    },
    c_stronger_2007: {
      eraEn: "Stronger · Graduation (2007) — one of the most iconic anthems of relentless self-improvement.",
      eraRu: "Трек «Stronger» с альбома Graduation (2007) — один из главных гимнов саморазвития и упорства.",
      meaningEn: "Four compounding gears: effort (harder), quality (better), speed/execution (faster) — together they forge resilience (stronger).",
      meaningRu: "Четыре рычага роста: упорство, качество, скорость исполнения — и как итог, внутренняя сила, которую уже не сломить.",
      applyEn: "Keep it simple today: one cleaner rep, one sharper hour, one stronger step.",
      applyRu: "Формула на сегодня простая: чуть глубже, чуть качественнее, чуть быстрее — и ты становишься сильнее.",
    },
    c_taking_naps_2018: {
      eraEn: "Wyoming era (Jun 12, 2018) — tweeted days after dropping 'ye' and 'Kids See Ghosts' back-to-back.",
      eraRu: "Эпоха Wyoming (12 июня 2018) — твит вышел через несколько дней после подряд вышедших альбомов «ye» и «Kids See Ghosts».",
      meaningEn: "Four legendary words of peak deadpan humor. Right in the middle of shaping global music culture, Ye casually reminds everyone that even visionaries recharge.",
      meaningRu: "Четыре легендарных слова идеального невозмутимого юмора. Посреди создания главных альбомов эпохи Канье буднично напоминает: даже гениям нужен дневной сон для перезагрузки.",
      applyEn: "Work hard when it's time to lock in, and take guilt-free rest when your brain needs a reset.",
      applyRu: "Включайся на максимум в работе — и без угрызений совести отдыхай, когда голове нужна перезагрузка.",
    },
    c_freeze_death_2018: {
      eraEn: "New Year's Eve tweetstorm (Dec 31, 2018) — closing out one of his wildest creative years on a hilarious flex.",
      eraRu: "Новогодняя серия твитов (31 декабря 2018) — финальный юмористический флекс под занавес бурного года.",
      meaningEn: "Classic Ye self-confidence delivered as an instant comedic one-liner: unapologetic swagger that doesn't take itself too stiffly.",
      meaningRu: "Классическая уверенность Канье, упакованная в моментальный панчлайн: мощный флекс, но с лёгкой самоиронией, без духоты.",
      applyEn: "Stay ice-cold under pressure today — calm swagger beats nervous tension.",
      applyRu: "Оставайся ледяным под давлением сегодня — спокойный стиль всегда побеждает суету.",
    },
    c_water_bottle_2011: {
      eraEn: "Classic Oct 18, 2011 tweet — one of the most retweeted and beloved Kanye comedy tweets in Twitter history.",
      eraRu: "Культовый твит от 18 октября 2011 — один из самых смешных и любимых твитов Канье за всю историю Twitter.",
      meaningEn: "Pure observational comedy gold: elevating a tiny absurd annoyance (a flight attendant leaving a water bottle while you sleep) into an unwanted life commitment.",
      meaningRu: "Чистое золото наблюдательного юмора: превратить нелепую бытовую мелочь (стюардесса оставила бутылку воды, пока ты спал) в внезапную жизненную ответственность.",
      applyEn: "Don't take tiny annoyances too seriously today — laugh them off and save your focus for what matters.",
      applyRu: "Не трать нервы на глупые мелочи — посмейся над ними и сбереги фокус для главного.",
    },
    c_ping_pong_2018: {
      eraEn: "April 25, 2018 tweetstorm — dropped completely out of nowhere between heavy philosophy and industry tweets.",
      eraRu: "Твитшторм 25 апреля 2018 — вылетел абсолютно из ниоткуда посреди серьёзных философских и индустриальных заявлений.",
      meaningEn: "Zero context, zero buildup, pure deadpan confidence about an unexpectedly ordinary game. Peak minimalist Ye timing.",
      meaningRu: "Ноль контекста, ноль подводки — чистейшая уверенность в неожиданно обычной игре. Идеальное чувство комического тайминга.",
      applyEn: "Bring light, effortless confidence into whatever you're tackling today.",
      applyRu: "Заходи в сегодняшние задачи с лёгкой, непринуждённой уверенностью.",
    },
    c_bart_simpson_2018: {
      eraEn: "April 25, 2018 — classic off-the-cuff Ye tweet in the middle of his Wyoming Twitter comeback.",
      eraRu: "25 апреля 2018 — фирменная внезапная реплика Канье в разгар его камбэка в Twitter.",
      meaningEn: "Playful deadpan refusal to overthink tiny digital conventions — sticking with classic yellow emojis because he simply likes how they look.",
      meaningRu: "Ироничный отказ усложнять мелочи — классический нефильтрованный поток сознания Йе, который мгновенно разряжает обстановку.",
      applyEn: "Don't overcomplicate tiny decisions today; save your brainpower for real priorities.",
      applyRu: "Не закапывайся в мелочи сегодня — оставь силы для действительно важных решений.",
    },
    c_fonts_2010: {
      eraEn: "Classic MBDTF-era Twitter (Oct 2010) — Ye revealing the obsessive designer brain behind his albums.",
      eraRu: "Классический Twitter эпохи MBDTF (октябрь 2010) — дизайнерская одержимость Канье в одной смешной фразе.",
      meaningEn: "Hilarious because it's dead serious: great designers genuinely care about details invisible to everyone else — typography, spacing, harmony.",
      meaningRu: "Смешно именно потому, что сказано абсолютно серьёзно: настоящие мастера реально переживают из-за деталей, которые обычные люди даже не замечают.",
      applyEn: "Care about the craft and clean presentation of your work — details elevate everything.",
      applyRu: "Уделяй внимание чистоте деталей и оформлению — именно они поднимают работу на уровень выше.",
    },
    c_marble_table_2010: {
      eraEn: "September 2010 Twitter — iconic peek into Ye's absurdly high aesthetic standards.",
      eraRu: "Сентябрь 2010 — легендарный взгляд на абсурдно высокие эстетические стандарты Канье.",
      meaningEn: "Comedic perfectionism at its peak: refusing to even hold a business meeting until the physical environment matches the magnitude of the vision.",
      meaningRu: "Комичный перфекционизм на максимуме: отказаться даже начинать встречу, пока само пространство вокруг не соответствует масштабу идеи.",
      applyEn: "Set up a clean, sharp workspace today — your environment quietly shapes how sharply you think.",
      applyRu: "Наведи порядок на рабочем месте перед стартом — чистое пространство напрямую влияет на ясность мыслей.",
    },
    c_love_sleep_2010: {
      eraEn: "September 2010 Twitter — pure relatable brevity.",
      eraRu: "Сентябрь 2010 — предельная лаконичность, с которой согласен каждый студент.",
      meaningEn: "Between 20-hour studio marathons, Ye states the simplest universal truth with complete sincerity.",
      meaningRu: "Между двадцатичасовыми сессиями в студии Канье с абсолютной искренностью формулирует простейшую истину жизни.",
      applyEn: "Respect your sleep — a well-rested mind outperforms an exhausted all-nighter on exam day.",
      applyRu: "Уважай свой сон — свежая голова на экзамене всегда сильнее выжатой бессонной ночи.",
    },
    c_mirror_20min_2010: {
      eraEn: "September 2010 — peak self-aware Ye comedy turning his own reputation into a punchline.",
      eraRu: "Сентябрь 2010 — высший пилотаж самоиронии: Канье сам превращает репутацию собственного эго в гениальную шутку.",
      meaningEn: "Proves Ye is fully in on the joke about his own ego — laughing at himself harder than any critic ever could.",
      meaningRu: "Доказывает, что Канье прекрасно чувствует самоиронию и шутит над собственным эго смешнее любого критика.",
      applyEn: "Love yourself enough to laugh at yourself — real confidence never feels fragile.",
      applyRu: "Умей смеяться над собой — настоящая уверенность никогда не бывает хрупкой.",
    },
    c_friend_like_me_2018: {
      eraEn: "April 25, 2018 tweetstorm — hilarious mix of supreme self-love and loneliness at the top.",
      eraRu: "25 апреля 2018 — смешная и одновременно честная фраза на стыке любви к себе и одиночества на вершине.",
      meaningEn: "Funny one-liner with a real core: when you bring rare loyalty, vision, and hype to everyone around you, you wish someone matched that exact energy back.",
      meaningRu: "За смешной строчкой кроется реальная мысль: когда ты сам отдаёшь миру мощную энергию и поддержку, хочется, чтобы рядом был кто-то такого же масштаба.",
      applyEn: "Be your own strongest ally and hype man today.",
      applyRu: "Стань сегодня главным союзником и поддержкой самому себе.",
    },
    c_lol_email_2016: {
      eraEn: "The Life of Pablo era (Feb 2016) — dead-accurate observation about modern text communication.",
      eraRu: "Эпоха The Life of Pablo (февраль 2016) — до боли точное наблюдение о современной переписке.",
      meaningEn: "Pure relatable internet humor — noticing how three casual letters ('LOL') magically soften even the boldest message.",
      meaningRu: "Чистый житейский юмор про то, как короткое «LOL» в конце сообщения волшебным образом смягчает даже самую дерзкую правду.",
      applyEn: "Keep communication direct and light today.",
      applyRu: "Общайся прямо, но без лишней тяжести.",
    },
    c_burn_excel_2018: {
      eraEn: "April 25, 2018 Wyoming tweetstorm — rallying against corporate spreadsheets killing creative instinct.",
      eraRu: "Вайоминг, 25 апреля 2018 — бунт против корпоративных таблиц, которые душат живую интуицию.",
      meaningEn: "Hilarious battle cry against bean-counter conservatism: breakthrough ideas rarely look 'safe' in a spreadsheet before they change the world.",
      meaningRu: "Смешной боевой клич против сухого бюрократического расчёта: прорывные идеи редко выглядят «безопасными» в чужой табличке, пока не изменят мир.",
      applyEn: "Don't let rigid fear-based over-calculating paralyze bold action.",
      applyRu: "Не позволяй сухому перестраховыванию парализовать смелый шаг.",
    },
    c_consolation_2016: {
      eraEn: "Feb 14, 2016 (TLOP release day) — hilarious humble-brag turned all the way up to 11.",
      eraRu: "14 февраля 2016 (день выхода The Life of Pablo) — легендарный «скромный компромисс» от Канье.",
      meaningEn: "Masters the art of flipping any insecurity into a comedic victory lap: you don't need every card in the deck when you dominate your true arena.",
      meaningRu: "Мастер-класс по превращению любого комплекса в смешную победу: не обязательно иметь идеальные карты во всём, достаточно доминировать в своём главном деле.",
      applyEn: "Double down on your unfair advantage instead of stressing over what you aren't.",
      applyRu: "Делай ставку на своё главное преимущество, а не переживай о том, в чём ты не идеален.",
    },
    c_love_me_so_much_2010: {
      eraEn: "September 2010 Twitter — unfiltered joyful self-appreciation.",
      eraRu: "Сентябрь 2010 — максимально искренняя и заразительная радость от самого себя.",
      meaningEn: "Unapologetic good mood in tweet form — celebrating yourself openly without waiting for permission.",
      meaningRu: "Концентрированное хорошее настроение: радоваться себе открыто, не дожидаясь чужого разрешения.",
      applyEn: "Take a second to genuinely respect how hard you're pushing yourself.",
      applyRu: "На секунду остановись и искренне оцени, какой путь ты уже проходишь.",
    },
    c_water_bottle_2014: {
      eraEn: "Classic 2014 tweet — one of the most beloved pieces of pure unfiltered @kanyewest humor.",
      eraRu: "Культовый твит 2014 года — классика фирменного невозмутимого юмора Канье в Twitter.",
      meaningEn: "Pure deadpan observational comedy: turning a tiny everyday annoyance (waking up on a plane with an unasked-for plastic water bottle) into an existential responsibility.",
      meaningRu: "Чистый абсурдный юмор из обычной жизни: превратить мелочь вроде бутылки воды в самолёте в «груз ответственности». Именно за такую живую непосредственность фанаты обожают его архивный Twitter.",
      applyEn: "Even legends laugh at the absurd little things — keep your sense of humor light today.",
      applyRu: "Даже при больших амбициях важно уметь смеяться над мелочами — не перегружай себя лишней серьёзностью.",
    },
    c_ping_pong_2016: {
      eraEn: "The Life of Pablo era (May 2016) — minimal 5-word tweet that became instant internet folklore.",
      eraRu: "Эпоха The Life of Pablo (май 2016) — лаконичный твит из пяти слов, мгновенно ставший мемом и классикой.",
      meaningEn: "Peak minimalist Ye energy: zero context, zero explanation, total casual confidence about an unexpectedly random skill.",
      meaningRu: "Квинтэссенция стиля Канье в Twitter: ноль контекста, ноль объяснений, максимальная непринуждённая уверенность в абсолютно неожиданном навыке.",
      applyEn: "Quiet, playful confidence beats stiff nervousness every time.",
      applyRu: "Лёгкая, спокойная уверенность всегда работает лучше зажатого напряжения.",
    },
    c_door_close_2010: {
      eraEn: "Classic 2010 MBDTF-era Twitter — candid, darkly funny confession about needing personal space.",
      eraRu: "Классический Twitter эпохи MBDTF (2010) — обезоруживающе честная и смешная заметка о личном пространстве.",
      meaningEn: "Under the hilarious confession lies a real introvert-creative truth: high-output minds fiercely guard quiet pockets of solitude ('my sanctuary') to recharge.",
      meaningRu: "За смешным признанием скрывается реальная потребность творческого человека: чтобы думать на высоком уровне, иногда необходимо личное тихое пространство для перезагрузки.",
      applyEn: "Give yourself permission to step away from noise and protect your mental sanctuary today.",
      applyRu: "Не стесняйся иногда закрыться от суеты и побыть наедине со своими мыслями.",
    },
    c_fur_pillow_2010: {
      eraEn: "Early Twitter era (Jul 2010) — legendary deadpan luxury observation.",
      eraRu: "Ранний Twitter (июль 2010) — легендарное невозмутимое наблюдение Канье.",
      meaningEn: "Hilarious on the surface, sharp underneath: aesthetics that look flashy aren't always functional. Real design balances beauty with actual utility.",
      meaningRu: "Смешно на поверхности, но точно по сути: то, что выглядит эффектно, не всегда удобно на практике. В жизни, как и в дизайне, важна не только картинка, но и реальная польза.",
      applyEn: "Choose methods that actually work over things that only look impressive.",
      applyRu: "Выбирай инструменты и подходы, которые реально дают результат, а не просто красиво выглядят.",
    },
    c_cherub_2010: {
      eraEn: "MBDTF recording era (Aug 2010) — Ye's hilariously intense perfectionism spilling onto Twitter.",
      eraRu: "Период записи MBDTF (август 2010) — фирменный перфекционизм Канье в комичной форме.",
      meaningEn: "Even over something as absurdly specific as cherub imagery on a Persian rug, Ye refuses to settle for 'close enough'. That obsessive eye for detail is the same engine behind his albums.",
      meaningRu: "Даже в абсурдно конкретной детали вроде персидского ковра Канье не соглашается на «и так сойдёт». Именно эта одержимость деталями и порождала его великие альбомы.",
      applyEn: "Bring a touch of perfectionism to the small details that separate good work from unforgettable work.",
      applyRu: "Удели внимание мелким деталям — именно они отличают хорошую работу от выдающейся.",
    },
    c_truth_gym_2018: {
      eraEn: "Wyoming tweetstorm (Apr 25, 2018) — explaining how he processes public pushback.",
      eraRu: "Твит из Вайоминга (25 апреля 2018) — метафора о том, как Канье перерабатывает давление и критику.",
      meaningEn: "Instead of collapsing under friction or pushback, Ye treats resistance like weights in a gym — every tough moment builds sharper clarity and tougher skin.",
      meaningRu: "Вместо того чтобы ломаться под давлением, Канье воспринимает сопротивление как тренажёрный зал: каждая трудная ситуация закаляет характер и приближает к ясности.",
      applyEn: "Treat today's hard problems as reps that make you sharper, not signs to stop.",
      applyRu: "Воспринимай сегодняшние трудности как рабочие подходы в зале — они качают твой уровень.",
    },
    c_still_greatest: {
      eraEn: "Zane Lowe / Yeezus era (2013) — unwavering self-conviction regardless of public consensus.",
      eraRu: "Эпоха Yeezus (2013) — непоколебимая внутренняя опора вне зависимости от чужих оценок.",
      meaningEn: "Your self-worth shouldn't swing wildly with applause or criticism. Even through setbacks, keep an unshakeable internal belief in your ceiling.",
      meaningRu: "Твоя самооценка не должна прыгать от чужих похвал к критике. Даже после сложных периодов важно сохранять твёрдую внутреннюю веру в собственный масштаб.",
      applyEn: "Anchor your confidence internally before stepping into any test or evaluation.",
      applyRu: "Держи внутреннюю уверенность внутри себя, не отдавая её на откуп внешним оценкам.",
    },
    c_calm_energized: {
      eraEn: "Wyoming era (Apr 2018) — describing peak flow state.",
      eraRu: "Эпоха Wyoming (апрель 2018) — описание идеального состояния потока.",
      meaningEn: "Panic burns energy without control; apathy has calm without drive. Peak performance lives at the exact intersection: relaxed nervous system + high internal fire.",
      meaningRu: "Паника сжигает энергию впустую, а вялое спокойствие не даёт драйва. Пиковая продуктивность живёт точно посередине: холодная голова плюс заряженная внутренняя энергия.",
      applyEn: "Breathe slowly, keep your shoulders relaxed, and bring sharp controlled energy to today.",
      applyRu: "Выдохни, убери суету и войди в задачу в идеальном балансе: спокойно и заряженно одновременно.",
    },
    c_wont_stop: {
      eraEn: "Donda / Independence era (Sep 2020) — relentless vow during his contract & creative push.",
      eraRu: "Эпоха Donda (сентябрь 2020) — короткое обещание не отступать до конца.",
      meaningEn: "Short, stripped-down resolve. Talent sparks interest, but sheer refusal to stop is what actually bends reality over time.",
      meaningRu: "Предельно сжатая решимость. Талант даёт старт, но реальность прогибается только перед тем, кто отказывается останавливаться.",
      applyEn: "Keep moving forward step by step — consistency beats momentary doubt.",
      applyRu: "Просто не останавливайся — шаг за шагом, пока задача не будет закрыта.",
    },
    c_cross_the_point: {
      eraEn: "Sep 2020 tweet — rejecting half-measures and symbolic 'almost' wins.",
      eraRu: "Твит сентября 2020 — отказ от полумер и «почти побед».",
      meaningEn: "Talking about a goal or getting close isn't completion. Don't celebrate at 90% — finish all the way across the line until real change happens.",
      meaningRu: "Подойти близко к цели или красиво о ней заявить — это ещё не финиш. Не празднуй на 90%, доводи дело до реального завершённого результата.",
      applyEn: "Finish the last 10% today — review your work, double-check details, and close the loop.",
      applyRu: "Дожми последние 10% до идеала — проверь детали и доведи дело до полной точки.",
    },
    c_warhol_2013: {
      eraEn: "Sway in the Morning (Nov 2013, Yeezus era) — measuring himself against history's giants, not peers.",
      eraRu: "Эфир Sway in the Morning (ноябрь 2013, эпоха Yeezus) — сравнение себя с гигантами истории, а не с текущими рамками.",
      meaningEn: "Ye refuses to benchmark himself against small contemporary boxes — he measures his ambition against timeless figures like Warhol and Shakespeare so his thinking stays generational.",
      meaningRu: "Канье принципиально ставит себе ориентиры масштаба Уорхола и Шекспира, а не мелкие текущие рамки. Когда ты ориентируешься на лучших в истории, твой собственный масштаб мышления растёт кратно.",
      applyEn: "Study the best thinkers in your field — benchmark your standards against excellence, not average.",
      applyRu: "Равняйся на сильнейших в своей области, а не на средний уровень вокруг.",
    },
    c_appreciate_moment: {
      eraEn: "The Life of Pablo release week (Feb 15, 2016) — pausing amid historic chaos to feel gratitude.",
      eraRu: "Неделя релиза The Life of Pablo (15 февраля 2016) — момент редкой осознанности посреди урагана событий.",
      meaningEn: "Even while chasing huge goals, don't sleepwalk through the chapter you're living right now. The grind, the late nights, and the exams are part of the story you'll look back on proudly.",
      meaningRu: "Даже в гонке за большими целями важно чувствовать момент, в котором ты находишься сейчас. Эти экзамены, рывки и бессонные ночи — часть пути, которым ты потом будешь гордиться.",
      applyEn: "Be present today — appreciate the fact that you get to compete, learn, and grow.",
      applyRu: "Ощути момент здесь и сейчас — сам шанс расти, сдавать вызовы и становиться сильнее уже ценен.",
    },
    c_fear_or_love_2018: {
      eraEn: "Wyoming philosophy tweetstorm (Apr 17, 2018) — distilling human motivation to two root forces.",
      eraRu: "Философские твиты из Вайоминга (17 апреля 2018) — сведение всех человеческих поступков к двум корневым силам.",
      meaningEn: "Before making a decision, audit the motive: are you acting out of fear (avoiding judgment, playing small) or love (passion, curiosity, mastery, helping others)? Only the second builds anything lasting.",
      meaningRu: "Перед любым решением проверь его корень: ты действуешь из страха (боязнь ошибки, чужого мнения) или из любви (интереса, страсти, стремления к мастерству)? Прочный фундамент даёт только второе.",
      applyEn: "Approach today's challenge out of drive to master it, not fear of failing it.",
      applyRu: "Иди в сегодняшнюю задачу из желания освоить её и победить, а не из страха ошибиться.",
    },
    c_success_inspiring: {
      eraEn: "Oxford / Yeezy era (2015) — redefining success beyond bank balances.",
      eraRu: "Эпоха лекции в Оксфорде (2015) — переосмысление понятия успеха.",
      meaningEn: "Money is a scoreboard, not a mission. Real success is creating work and energy so potent that it raises the belief and ambition of people around you.",
      meaningRu: "Деньги — это лишь побочный счётчик, а не миссия. Настоящий успех — когда твои дела и энергия заряжают других людей верить в себя и расти.",
      applyEn: "Focus on doing work that genuinely matters and elevates your circle — rewards follow impact.",
      applyRu: "Делай работу, в которой есть настоящий смысл и польза — достойная награда всегда приходит следом.",
    },
    c_comfortable_deserve: {
      eraEn: "Sep 2020 independence tweets — calling out learned helplessness and settling for less.",
      eraRu: "Сентябрь 2020 — призыв проснуться и перестать соглашаться на меньшее.",
      meaningEn: "The quietest trap in life is getting used to crumbs and calling it 'normal'. Growth begins the moment you refuse to normalize mediocrity for yourself.",
      meaningRu: "Самая опасная ловушка — привыкнуть к посредственности и назвать её «нормой». Прорыв начинается в ту секунду, когда ты отказываешься мириться с меньшим, чем заслуживаешь.",
      applyEn: "Challenge one comfortable habit today and push for the level you know you're capable of.",
      applyRu: "Сломай сегодня одну удобную привычку, которая тормозит тебя, и возьми планку выше.",
    },
  };

  // Historical era narratives for any dated tweet across 2005–2021
  const ERA_CONTEXT = {
    graduation: {
      en: "Early career & Graduation era (2004–2007): hungry Chicago producer proving to the entire industry he belonged at the very top as an artist and visionary.",
      ru: "Ранний период и эпоха Graduation (2004–2007): голодный до побед продюсер из Чикаго доказывает всей индустрии, что он артист и визионер первого эшелона.",
    },
    mbdtf: {
      en: "808s & My Beautiful Dark Twisted Fantasy era (2008–2010): after personal loss and public backlash, Ye channeled raw honesty and perfectionism into his masterpiece.",
      ru: "Эпоха 808s и My Beautiful Dark Twisted Fantasy (2008–2010): после личных потерь и критики Канье превратил предельную честность и перфекционизм в свой главный шедевр.",
    },
    yeezus: {
      en: "Watch The Throne & Yeezus era (2011–2014): stark industrial minimalism, fearless defiance of gatekeepers in both music and high fashion.",
      ru: "Эпоха Watch The Throne и Yeezus (2011–2014): жёсткий минимализм, слом рамок и открытый вызов всем «привратникам» в музыке и высокой моде.",
    },
    tlop: {
      en: "The Life of Pablo era (2015–2016): Ye treated Twitter like an open studio sketchbook — raw real-time thoughts on music, Yeezy design, self-belief, and breaking rules.",
      ru: "Эпоха The Life of Pablo (2015–2016): Канье превратил Twitter в живой скетчбук из студии — прямые мысли о музыке, дизайне Yeezy, вере в себя и отказе от шаблонов.",
    },
    wyoming: {
      en: "Wyoming / ye & Kids See Ghosts era (2017–2018): isolated in the mountains, Ye called his Twitter feed a 'philosophy book written in real time' focused on clarity, fearlessness, and creativity.",
      ru: "Эпоха Wyoming / ye и Kids See Ghosts (2017–2018): в уединении в горах Канье назвал свой Twitter «книгой философии в реальном времени» — о ясности ума, бесстрашии и творчестве.",
    },
    jik: {
      en: "Jesus Is King & Sunday Service era (2019): a spiritual reset centered on discipline, faith, community, and stripping away excess noise.",
      ru: "Эпоха Jesus Is King и Sunday Service (2019): духовная перезагрузка с акцентом на дисциплину, веру, единство и очищение от лишнего шума.",
    },
    donda: {
      en: "Donda & Independence era (2020–2021): intense focus on creative ownership, artist freedom, legacy, and building things that outlast trends.",
      ru: "Эпоха Donda (2020–2021): жёсткий фокус на независимости творца, праве владеть своим трудом и создании наследия вне сиюминутных трендов.",
    },
  };

  // Concept lenses for accurate, specific offline EN+RU breakdowns of every single archive tweet
  const CONCEPT_LENSES = [
    {
      re: /\b(fear|fearless|afraid|scared)\b/i,
      en: "Ye repeatedly frames fear as the invisible cage that keeps talented people playing small. Here he's pushing you to notice fear, strip its power, and act from conviction instead of hesitation.",
      ru: "Канье постоянно называет страх главной невидимой клеткой, которая заставляет сильных людей играть по-мелкому. Здесь он призывает не поддаваться страху, а действовать из внутренней убеждённости.",
      applyEn: "Name the one thing making you hesitate today and attack it head-on first.",
      applyRu: "Назови то единственное, что вызывает у тебя сомнение прямо сейчас, и разберись с этим в первую очередь.",
    },
    {
      re: /\b(distract|focus|vision|foresight|future|ahead)\b/i,
      en: "A signature Ye theme: protecting long-range vision from short-term noise. He operates years ahead of consensus and treats sharp focus as a superpower.",
      ru: "Фирменная мысль Канье: защита своего долгосрочного видения от сиюминутного шума. Он всегда мыслит на годы вперёд и считает чистый фокус главным преимуществом.",
      applyEn: "Cut every distraction for the next 60 minutes and work only on what moves your bigger vision forward.",
      applyRu: "Отрежь любые отвлечения на ближайший час и вложи внимание только в то, что работает на твою большую цель.",
    },
    {
      re: /\b(master|masters|contract|label|universal|sony|vivendi|publish|deal|own|ownership|free)\b/i,
      en: "Ye is speaking on ownership and independence — refusing to let middlemen or outdated systems control the value of your mind and labor.",
      ru: "Канье говорит о праве владеть результатами собственного труда и независимости — отказе отдавать контроль над своей судьбой и талантом чужим системам.",
      applyEn: "Take full ownership of your preparation and outcomes today — rely on your own execution, not luck.",
      applyRu: "Возьми 100% ответственности за свой результат сегодня — опирайся на собственную подготовку, а не на случай.",
    },
    {
      re: /\b(ego|humble|genius|greatest|best|number one|#1|top|legend|icon|king|warhol|jordan|curry)\b/i,
      en: "Ye refuses false modesty. To him, openly declaring your highest standard isn't empty bragging — it's putting public pressure on yourself to actually live up to greatness.",
      ru: "Канье не признаёт фальшивой скромности. Для него открытое заявление о высокой планке — не пустое хвастовство, а способ задать себе максимальный стандарт и дотянуться до него.",
      applyEn: "Back your ambition with real execution — let your performance justify your confidence.",
      applyRu: "Подкрепи свои амбиции реальным делом — пусть твоё исполнение оправдывает твою уверенность.",
    },
    {
      re: /\b(create|creative|art|artist|design|fashion|yeezy|album|music|studio|video|architect|culture|idea)\b/i,
      en: "This captures Ye the relentless builder: crossing boundaries between music, design, and culture, treating every creative detail as sacred and refusing to stay boxed in.",
      ru: "Здесь говорит Канье-созидатель: он ломает границы между музыкой, дизайном и культурой, относится к деталям с одержимостью и отказывается сидеть в одной тесной рамке.",
      applyEn: "Approach your work today like an artist crafting something original, not like a chore.",
      applyRu: "Подойди к сегодняшней задаче как мастер к своему произведению, а не как к скучной обязаловке.",
    },
    {
      re: /\b(fail|mistake|pain|struggle|hard|tough|quit|critics|hate|haters|doubt|controversy|misunderstood)\b/i,
      en: "Ye treats friction, doubt, and setbacks as fuel rather than stop signs. Every breakthrough in his career came straight through resistance from people who couldn't see it yet.",
      ru: "Канье воспринимает трудности, сомнения и сопротивление как топливо, а не как знак «стоп». Каждый его прорыв случался вопреки скепсису окружающих.",
      applyEn: "Reframe today's difficulty as proof that you're stretching into a higher level.",
      applyRu: "Воспринимай сегодняшнее сопротивление как знак того, что ты выходишь на новый уровень.",
    },
    {
      re: /\b(win|winning|victory|goal|dream|dreams|succeed|success|million|billion|work|grind|hustle|stop)\b/i,
      en: "Pure high-conviction execution mindset: dreaming big only counts when paired with relentless persistence that outlasts obstacles.",
      ru: "Чистый настрой победителя и упорства: большие мечты имеют вес только тогда, когда за ними стоит несгибаемое действие до победного конца.",
      applyEn: "Stay locked in until the task is done — finish strong instead of coasting.",
      applyRu: "Дожми задачу до конца — держи темп до самого финиша, не сбавляя оборотов.",
    },
    {
      re: /\b(god|jesus|pray|prayer|faith|spirit|soul|love|peace|heal|healing|family|heart|blessing|gratitude)\b/i,
      en: "Behind the loud public persona, Ye frequently returns to grounding anchors — faith, gratitude, inner peace, and love — as the foundation that keeps ambition balanced.",
      ru: "За громким публичным образом Канье регулярно возвращается к базовым опорам — вере, благодарности, внутреннему миру и любви — которые не дают амбициям выжечь тебя изнутри.",
      applyEn: "Ground yourself for 30 seconds before diving in: clarity and calm outperform frantic stress.",
      applyRu: "Сделай паузу на полминуты, выровняй дыхание и заходи в дело с ясной, спокойной головой.",
    },
    {
      re: /\b(time|moment|now|present|today|tomorrow|life|world|human|mind|think|free thinker|yourself|real|truth)\b/i,
      en: "A slice of Ye's unfiltered philosophy: questioning autopilot habits, valuing the present moment, and thinking for yourself instead of living by someone else's script.",
      ru: "Фрагмент живой философии Канье: отказ от жизни на автопилоте, ценность настоящего момента и смелость думать своей головой, а не по чужому сценарию.",
      applyEn: "Stay sharp and present right now — don't waste today worrying about noise you can't control.",
      applyRu: "Будь максимально собран в моменте — не трать энергию на шум, который от тебя не зависит.",
    },
  ];

  function getMonthContextNote(dateStr) {
    if (!dateStr || dateStr.length < 7) return null;
    const ym = dateStr.slice(0, 7);
    if (ym === "2016-02") {
      return {
        en: "Tweeted during the electric Feb 2016 rollout of The Life of Pablo (MSG Yeezy Season 3 premiere).",
        ru: "Твит написан в разгар легендарного февраля 2016 — премьера The Life of Pablo и Yeezy Season 3 на Madison Square Garden.",
      };
    }
    if (ym === "2018-04" || ym === "2018-05") {
      return {
        en: "Part of Ye's iconic Spring 2018 Wyoming philosophy tweetstorm leading into 'ye' and 'Kids See Ghosts'.",
        ru: "Часть культовой весенней серии философских твитов из Вайоминга 2018 года перед выходом «ye» и «Kids See Ghosts».",
      };
    }
    if (ym === "2020-09") {
      return {
        en: "Posted during Ye's Sept 2020 stand for artist master ownership and creative sovereignty.",
        ru: "Опубликовано в сентябре 2020 во время борьбы Канье за возвращение прав на мастер-записи и свободу артистов.",
      };
    }
    if (ym === "2013-07") {
      return {
        en: "Posted right after Yeezus dropped in summer 2013 — peak uncompromising creative vision.",
        ru: "Написано сразу после выхода Yeezus летом 2013 — пик бескомпромиссного творческого видения.",
      };
    }
    return null;
  }

  function getOfflineInsight(quote, era, activeEvent) {
    if (!quote) return null;

    if (BESPOKE[quote.i]) {
      const b = BESPOKE[quote.i];
      return {
        eraContextEn: b.eraEn,
        eraContextRu: b.eraRu,
        meaningEn: b.meaningEn,
        meaningRu: b.meaningRu,
        applyEn: activeEvent
          ? `For ${activeEvent.title}: ${b.applyEn}`
          : b.applyEn,
        applyRu: activeEvent
          ? `Под событие «${activeEvent.title}»: ${b.applyRu}`
          : b.applyRu,
        source: "curated",
      };
    }

    const eraKey = (era && era.key) || "wyoming";
    const monthNote = getMonthContextNote(quote.d);
    const eraBase = ERA_CONTEXT[eraKey] || ERA_CONTEXT.wyoming;

    const eraContextEn = monthNote ? `${monthNote.en} ${eraBase.en}` : eraBase.en;
    const eraContextRu = monthNote ? `${monthNote.ru} ${eraBase.ru}` : eraBase.ru;

    const text = quote.t || "";
    const matchedLenses = [];
    for (const lens of CONCEPT_LENSES) {
      if (lens.re.test(text)) {
        matchedLenses.push(lens);
        if (matchedLenses.length >= 2) break;
      }
    }

    let meaningEn, meaningRu, applyEn, applyRu;
    if (matchedLenses.length > 0) {
      meaningEn = matchedLenses.map((l) => l.en).join(" ");
      meaningRu = matchedLenses.map((l) => l.ru).join(" ");
      applyEn = matchedLenses[0].applyEn;
      applyRu = matchedLenses[0].applyRu;
    } else {
      // Classic candid / stream-of-consciousness Ye tweet
      meaningEn =
        "Unfiltered stream-of-consciousness from Ye's timeline — zero PR polish, speaking directly in the moment. Part of his genius is refusing to over-edit his voice to sound safe or corporate.";
      meaningRu =
        "Живой поток мыслей Канье без PR-фильтров и глянца — ровно то, что было у него в голове в ту секунду. В этом и есть его магнетизм: он никогда не приглаживает свои мысли, чтобы звучать «удобно».";
      applyEn =
        "Stay authentic and direct in how you think and communicate today — don't overthink yourself into silence.";
      applyRu =
        "Оставайся настоящим и прямым — не загоняй себя в лишние сомнения, доверяй своему голосу.";
    }

    if (activeEvent && activeEvent.title) {
      applyEn = `For ${activeEvent.title}: ${applyEn}`;
      applyRu = `Под «${activeEvent.title}»: ${applyRu}`;
    }

    return {
      eraContextEn,
      eraContextRu,
      meaningEn,
      meaningRu,
      applyEn,
      applyRu,
      source: "offline",
    };
  }

  function getQuoteInsight(quote, era, state, activeEvent) {
    const cache = state && state.insightsCache;
    if (cache && quote && cache[quote.i]) {
      return { ...cache[quote.i], source: "gemini-ai" };
    }
    return getOfflineInsight(quote, era, activeEvent);
  }

  return {
    BESPOKE,
    ERA_CONTEXT,
    getOfflineInsight,
    getQuoteInsight,
  };
});
