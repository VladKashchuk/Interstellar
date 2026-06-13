/**
 * Translation dictionary for the Black Hole Atlas.
 *
 * All user-facing text lives here, keyed by a stable id, in every supported
 * language. Structural data (3D positions, camera views, diameters, palettes)
 * stays in the data modules; only words live here — so nothing is duplicated
 * across components and adding a language is a single new entry below.
 *
 * Adding a language: add its code to `Lang`, drop a full dictionary into
 * `translations`, and add it to LanguageSwitcher's option list. Nothing else
 * needs to change.
 */

export type Lang = 'en' | 'ua'

export type FeatureText = {
  title: string
  short: string
  description: string
  scientific: string
  fact: string
}

export type ScaleObjectText = {
  name: string
  /** Pre-formatted size string (units + locale grouping). */
  diameter: string
  /** Mass line, or null when not shown. */
  mass: string | null
  fact: string
}

export type TourStepText = { title: string; body: string }

export type Dict = {
  ui: {
    kicker: string
    title: string
    subtitle: string
    hints: { dragKey: string; drag: string; scrollKey: string; scroll: string; clickKey: string; click: string }
    modeRealistic: string
    modeEducational: string
    scaleExplorer: string
    replayTour: string
    prev: string
    next: string
    selectFeature: string
    overview: string
    science: string
    didYouKnow: string
    feature: string
    closePanel: string
    skipIntro: string
    atlasFooter: string
  }
  features: Record<string, FeatureText>
  scale: {
    kicker: string
    title: string
    subtitle: string
    exit: string
    object: string
    diameter: string
    eventHorizon: string
    mass: string
    didYouKnow: string
    largerThan: string
    smallerThan: string
    footer: string
    objects: Record<string, ScaleObjectText>
  }
  tour: {
    next: string
    back: string
    skip: string
    finish: string
    step: string
    of: string
    steps: Record<string, TourStepText>
  }
}

const en: Dict = {
  ui: {
    kicker: 'Interactive Atlas',
    title: 'Anatomy of a Black Hole',
    subtitle: 'Explore the invisible architecture of gravity.',
    hints: { dragKey: 'Drag', drag: 'to rotate', scrollKey: 'Scroll', scroll: 'to zoom', clickKey: 'Click', click: 'markers to learn' },
    modeRealistic: 'Realistic',
    modeEducational: 'Educational',
    scaleExplorer: 'Scale Explorer',
    replayTour: 'Replay Tour',
    prev: 'Prev',
    next: 'Next',
    selectFeature: 'Select a feature',
    overview: 'Overview',
    science: 'The Science',
    didYouKnow: 'Did you know',
    feature: 'Feature',
    closePanel: 'Close panel',
    skipIntro: 'Skip Intro',
    atlasFooter: 'BLACK HOLE ATLAS',
  },
  features: {
    'event-horizon': {
      title: 'Event Horizon',
      short: 'The boundary beyond which nothing — not even light — can escape.',
      description:
        'The event horizon is the “point of no return.” Cross it and every possible path, even one traced by a beam of light, leads inexorably inward toward the center.',
      scientific:
        'The horizon marks where the escape velocity reaches the speed of light. Its size — the Schwarzschild radius — depends only on the black hole’s mass. Once something passes through, no signal it sends can ever reach the outside universe again.',
      fact: 'If you crossed the event horizon of a supermassive black hole, you might not notice anything special at the moment you passed it.',
    },
    'accretion-disk': {
      title: 'Accretion Disk',
      short: 'Superheated gas spiraling inward, glowing as friction tears it apart.',
      description:
        'Matter captured by the black hole doesn’t fall straight in — it settles into a flattened, orbiting disk that slowly spirals inward over time.',
      scientific:
        'Friction and magnetic stress inside the disk heat the gas to extreme temperatures, making it radiate fiercely across the spectrum. Around the largest black holes these disks can briefly outshine an entire galaxy.',
      fact: 'The inner edge of an accretion disk can reach millions of degrees — far hotter than the surface of the Sun.',
    },
    'photon-ring': {
      title: 'Photon Ring',
      short: 'A razor-thin ring of light that orbited the hole before reaching you.',
      description:
        'Just outside the shadow lies a brilliant, knife-edged ring. It is built from light that grazed the black hole closely enough to loop around it before escaping toward your eye.',
      scientific:
        'At about 1.5 Schwarzschild radii sits the photon sphere, where gravity bends light into unstable circular orbits. Photons skimming this region pile up into a sharp ring that outlines the black hole’s shadow.',
      fact: 'Some of the light in the photon ring circled the black hole one or more complete times before escaping.',
    },
    'gravitational-lensing': {
      title: 'Gravitational Lensing',
      short: 'The hole bends light behind it, warping the sky into curved arcs.',
      description:
        'A black hole acts like a colossal lens. Light from stars and gas behind it is bent around the hole, stretching the background into smeared, curving arcs.',
      scientific:
        'Mass curves spacetime, and light simply follows that curvature. The bending is so strong here that it lifts the far side of the accretion disk up over the shadow and stretches background stars into bright arcs near the photon ring.',
      fact: 'Lensing lets you see stars — and even the far side of the disk — that sit physically hidden behind the black hole.',
    },
    'relativistic-beaming': {
      title: 'Relativistic Beaming',
      short: 'The side spinning toward you glows brighter and bluer than the other.',
      description:
        'The disk’s two sides don’t look the same. One limb blazes bright and bluish while the opposite limb is noticeably dimmer and redder.',
      scientific:
        'Gas in the inner disk orbits at a large fraction of light speed. Relativistic Doppler beaming concentrates and blueshifts light from the side approaching you, while the receding side is dimmed and redshifted.',
      fact: 'One side of the disk can appear several times brighter than the other purely because of how fast it is moving toward us.',
    },
    singularity: {
      title: 'Singularity',
      short: 'The infinitely dense center, where known physics breaks down.',
      description:
        'Hidden deep inside the shadow, at the very center, general relativity predicts a point where the black hole’s entire mass is crushed into zero volume.',
      scientific:
        'There, density and spacetime curvature become infinite and the equations stop giving meaningful answers. A true description of the singularity probably requires a theory of quantum gravity that physics does not yet have.',
      fact: 'At the singularity the known laws of physics — including general relativity itself — stop making usable predictions.',
    },
  },
  scale: {
    kicker: 'Scale Explorer',
    title: 'How big is a black hole?',
    subtitle: 'Compare familiar worlds to cosmic giants.',
    exit: 'Exit Scale Explorer',
    object: 'Object',
    diameter: 'Diameter',
    eventHorizon: 'Event horizon',
    mass: 'Mass',
    didYouKnow: 'Did you know',
    largerThan: 'larger than',
    smallerThan: 'smaller than',
    footer: 'SCALE EXPLORER',
    objects: {
      earth: { name: 'Earth', diameter: '12,742 km', mass: '5.97 × 10²⁴ kg', fact: 'More than one million Earths could fit inside the Sun.' },
      moon: { name: 'Moon', diameter: '3,474 km', mass: '7.35 × 10²² kg', fact: 'The Moon is slowly drifting away from Earth — about 3.8 cm every year.' },
      jupiter: { name: 'Jupiter', diameter: '139,820 km', mass: '1.90 × 10²⁷ kg  ·  318 Earths', fact: 'Jupiter is so large that more than 1,300 Earths could fit inside it.' },
      sun: { name: 'Sun', diameter: '1.39 million km', mass: '1.99 × 10³⁰ kg  ·  333,000 Earths', fact: 'The Sun holds about 99.86% of all the mass in the Solar System.' },
      stellar: { name: 'Stellar Black Hole', diameter: '~60 km', mass: '~10 solar masses', fact: 'Ten Suns of mass, crushed into a sphere only about the size of a city.' },
      sgra: { name: 'Sagittarius A*', diameter: '~24 million km', mass: '~4.3 million solar masses', fact: 'The supermassive black hole at the centre of our galaxy, 26,000 light-years away.' },
      m87: { name: 'M87*', diameter: '~38 billion km', mass: '~6.5 billion solar masses', fact: 'The first black hole ever directly imaged, revealed to the world in 2019.' },
      ton618: { name: 'TON 618', diameter: '~390 billion km', mass: '~66 billion solar masses', fact: 'One of the largest known black holes — its event horizon could swallow our entire Solar System many times over.' },
    },
  },
  tour: {
    next: 'Next',
    back: 'Back',
    skip: 'Skip Tour',
    finish: 'Finish Tour',
    step: 'Step',
    of: 'of',
    steps: {
      welcome: {
        title: 'Welcome to the Black Hole Atlas',
        body: 'Take a short guided tour through the anatomy of a black hole — from its event horizon to the singularity at its core. Use Next and Back to move at your own pace.',
      },
      'event-horizon': {
        title: 'Event Horizon',
        body: 'The boundary where gravity becomes so strong that not even light can escape. Cross it, and there is no way back.',
      },
      'accretion-disk': {
        title: 'Accretion Disk',
        body: 'A whirlpool of superheated gas spiralling inward. Friction makes it glow fiercely — sometimes brighter than whole galaxies.',
      },
      'photon-ring': {
        title: 'Photon Ring',
        body: 'A thin bright ring created by light that has been bent into extreme paths around the black hole.',
      },
      'gravitational-lensing': {
        title: 'Gravitational Lensing',
        body: 'Gravity bends the light passing nearby, warping the stars behind the hole into curved arcs — and lifting the far side of the disk into view.',
      },
      'relativistic-beaming': {
        title: 'Relativistic Beaming',
        body: 'The disk spins near light speed. The side rushing toward you looks brighter and bluer; the receding side dims and reddens.',
      },
      singularity: {
        title: 'Singularity',
        body: 'Hidden at the very center: a point where matter is crushed to infinite density and the known laws of physics break down.',
      },
      scale: {
        title: 'Compare the Scale',
        body: 'Black holes range from city-sized to larger than entire solar systems. Step through the Scale Explorer to feel just how vast they can be.',
      },
      finish: {
        title: 'Explore Freely',
        body: 'That’s the tour. Rotate, zoom, and click any marker to dive deeper. You can replay this tour anytime from the top controls.',
      },
    },
  },
}

const ua: Dict = {
  ui: {
    kicker: 'Інтерактивний атлас',
    title: 'Анатомія чорної діри',
    subtitle: 'Дослідіть невидиму архітектуру гравітації.',
    hints: { dragKey: 'Тягни', drag: 'щоб обертати', scrollKey: 'Скрол', scroll: 'щоб масштабувати', clickKey: 'Клік', click: 'по маркерах, щоб дізнатися' },
    modeRealistic: 'Реалістичний',
    modeEducational: 'Навчальний',
    scaleExplorer: 'Масштаб',
    replayTour: 'Повторити тур',
    prev: 'Назад',
    next: 'Далі',
    selectFeature: 'Оберіть об’єкт',
    overview: 'Огляд',
    science: 'Наука',
    didYouKnow: 'А ви знали',
    feature: 'Об’єкт',
    closePanel: 'Закрити панель',
    skipIntro: 'Пропустити',
    atlasFooter: 'АТЛАС ЧОРНИХ ДІР',
  },
  features: {
    'event-horizon': {
      title: 'Горизонт подій',
      short: 'Межа, за якою ніщо — навіть світло — не може вирватися.',
      description:
        'Горизонт подій — це «точка неповернення». Перетни її, і будь-який можливий шлях, навіть промінь світла, невідворотно веде всередину, до центру.',
      scientific:
        'Горизонт позначає місце, де швидкість втечі сягає швидкості світла. Його розмір — радіус Шварцшильда — залежить лише від маси чорної діри. Щойно щось перетинає горизонт, жоден його сигнал уже ніколи не досягне зовнішнього Всесвіту.',
      fact: 'Якби ви перетнули горизонт подій надмасивної чорної діри, ви могли б не помітити нічого особливого в мить перетину.',
    },
    'accretion-disk': {
      title: 'Акреційний диск',
      short: 'Розпечений газ по спіралі падає всередину й сяє, розриваючись тертям.',
      description:
        'Речовина, захоплена чорною дірою, не падає прямо всередину — вона збирається у сплющений диск, що обертається й повільно по спіралі наближається до діри.',
      scientific:
        'Тертя й магнітні напруження всередині диска розігрівають газ до екстремальних температур, і він шалено випромінює в усьому спектрі. Навколо найбільших чорних дір такі диски можуть на мить затьмарити цілу галактику.',
      fact: 'Внутрішній край акреційного диска може сягати мільйонів градусів — набагато гарячіше за поверхню Сонця.',
    },
    'photon-ring': {
      title: 'Фотонне кільце',
      short: 'Тонке яскраве кільце зі світла, що оберталося навколо діри, перш ніж дійти до вас.',
      description:
        'Одразу за тінню лежить сліпуче кільце з гострим краєм. Воно зіткане зі світла, що пройшло так близько до чорної діри, що встигло обернутися навколо неї, перш ніж полетіти до вашого ока.',
      scientific:
        'Приблизно на 1,5 радіуса Шварцшильда лежить фотонна сфера, де гравітація згинає світло в нестійкі колові орбіти. Фотони, що ковзають цією зоною, накопичуються в чітке кільце, яке окреслює тінь чорної діри.',
      fact: 'Частина світла у фотонному кільці обернулася навколо чорної діри один або кілька повних разів, перш ніж вирватися.',
    },
    'gravitational-lensing': {
      title: 'Гравітаційне лінзування',
      short: 'Діра згинає світло позаду себе, викривлюючи небо в дуги.',
      description:
        'Чорна діра діє як гігантська лінза. Світло від зірок і газу позаду неї згинається навколо діри, розтягуючи тло у розмиті, вигнуті дуги.',
      scientific:
        'Маса викривлює простір-час, і світло просто слідує за цим викривленням. Тут згинання настільки сильне, що піднімає дальній бік акреційного диска вгору над тінню й розтягує далекі зірки в яскраві дуги біля фотонного кільця.',
      fact: 'Лінзування дозволяє побачити зірки — і навіть дальній бік диска — які фізично сховані за чорною дірою.',
    },
    'relativistic-beaming': {
      title: 'Релятивістське підсилення',
      short: 'Бік, що рухається до вас, сяє яскравіше й синіше за протилежний.',
      description:
        'Два боки диска виглядають по-різному. Один край палає яскраво й синювато, тоді як протилежний помітно тьмяніший і червоніший.',
      scientific:
        'Газ у внутрішньому диску обертається зі швидкістю, що становить значну частку швидкості світла. Релятивістський доплерівський ефект концентрує й зміщує в синє світло боку, що наближається, а бік, що віддаляється, тьмяніє й червоніє.',
      fact: 'Один бік диска може виглядати в кілька разів яскравішим за інший лише через те, наскільки швидко він рухається до нас.',
    },
    singularity: {
      title: 'Сингулярність',
      short: 'Нескінченно щільний центр, де відома фізика втрачає сенс.',
      description:
        'Глибоко всередині тіні, у самому центрі, загальна теорія відносності передбачає точку, де вся маса чорної діри стиснута в нульовий об’єм.',
      scientific:
        'Там густина й кривина простору-часу стають нескінченними, і рівняння перестають давати осмислені відповіді. Справжній опис сингулярності, ймовірно, потребує теорії квантової гравітації, якої фізика поки не має.',
      fact: 'У сингулярності відомі закони фізики — зокрема й сама загальна теорія відносності — перестають давати придатні передбачення.',
    },
  },
  scale: {
    kicker: 'Дослідник масштабу',
    title: 'Наскільки велика чорна діра?',
    subtitle: 'Порівняйте знайомі світи з космічними гігантами.',
    exit: 'Вийти',
    object: 'Об’єкт',
    diameter: 'Діаметр',
    eventHorizon: 'Горизонт подій',
    mass: 'Маса',
    didYouKnow: 'А ви знали',
    largerThan: 'більший за',
    smallerThan: 'менший за',
    footer: 'ДОСЛІДНИК МАСШТАБУ',
    objects: {
      earth: { name: 'Земля', diameter: '12 742 км', mass: '5,97 × 10²⁴ кг', fact: 'Понад мільйон таких Земель могли б поміститися всередині Сонця.' },
      moon: { name: 'Місяць', diameter: '3 474 км', mass: '7,35 × 10²² кг', fact: 'Місяць повільно віддаляється від Землі — приблизно на 3,8 см щороку.' },
      jupiter: { name: 'Юпітер', diameter: '139 820 км', mass: '1,90 × 10²⁷ кг  ·  318 Земель', fact: 'Юпітер настільки великий, що в ньому могли б поміститися понад 1300 Земель.' },
      sun: { name: 'Сонце', diameter: '1,39 млн км', mass: '1,99 × 10³⁰ кг  ·  333 000 Земель', fact: 'На Сонце припадає близько 99,86% усієї маси Сонячної системи.' },
      stellar: { name: 'Зоряна чорна діра', diameter: '~60 км', mass: '~10 мас Сонця', fact: 'Десять Сонць маси, стиснуті у сферу завбільшки лише з місто.' },
      sgra: { name: 'Стрілець A*', diameter: '~24 млн км', mass: '~4,3 млн мас Сонця', fact: 'Надмасивна чорна діра в центрі нашої галактики, за 26 000 світлових років.' },
      m87: { name: 'M87*', diameter: '~38 млрд км', mass: '~6,5 млрд мас Сонця', fact: 'Перша чорна діра, яку безпосередньо сфотографували, — у 2019 році.' },
      ton618: { name: 'TON 618', diameter: '~390 млрд км', mass: '~66 млрд мас Сонця', fact: 'Одна з найбільших відомих чорних дір — її горизонт подій міг би багато разів поглинути всю нашу Сонячну систему.' },
    },
  },
  tour: {
    next: 'Далі',
    back: 'Назад',
    skip: 'Пропустити тур',
    finish: 'Завершити тур',
    step: 'Крок',
    of: 'з',
    steps: {
      welcome: {
        title: 'Ласкаво просимо до Атласу чорних дір',
        body: 'Пройдіть короткий екскурс анатомією чорної діри — від горизонту подій до сингулярності в її серці. Користуйтеся «Далі» та «Назад», щоб рухатися у власному темпі.',
      },
      'event-horizon': {
        title: 'Горизонт подій',
        body: 'Межа, де гравітація стає настільки сильною, що навіть світло не може вирватися. Перетни її — і назад дороги немає.',
      },
      'accretion-disk': {
        title: 'Акреційний диск',
        body: 'Вир розпеченого газу, що по спіралі падає всередину. Тертя змушує його яскраво сяяти — інколи яскравіше за цілі галактики.',
      },
      'photon-ring': {
        title: 'Фотонне кільце',
        body: 'Тонке яскраве кільце, створене світлом, яке викривляється навколо чорної діри під дією надзвичайної гравітації.',
      },
      'gravitational-lensing': {
        title: 'Гравітаційне лінзування',
        body: 'Гравітація згинає світло, що проходить поруч, викривлюючи зірки позаду діри в дуги — і піднімає дальній бік диска у поле зору.',
      },
      'relativistic-beaming': {
        title: 'Релятивістське підсилення',
        body: 'Диск обертається майже зі швидкістю світла. Бік, що мчить до вас, виглядає яскравішим і синішим; бік, що віддаляється, тьмяніє й червоніє.',
      },
      singularity: {
        title: 'Сингулярність',
        body: 'Захована в самому центрі: точка, де матерія стиснута до нескінченної густини, а відомі закони фізики перестають діяти.',
      },
      scale: {
        title: 'Порівняйте масштаб',
        body: 'Чорні діри бувають від розміру міста до більших за цілі планетні системи. Перегляньте Дослідник масштабу, щоб відчути, наскільки вони величезні.',
      },
      finish: {
        title: 'Досліджуйте вільно',
        body: 'Це кінець екскурсу. Обертайте, масштабуйте та клікайте на будь-який маркер, щоб дізнатися більше. Тур можна повторити будь-коли через елементи керування вгорі.',
      },
    },
  },
}

export const translations: Record<Lang, Dict> = { en, ua }
