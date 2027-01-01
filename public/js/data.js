/* Complete catalog for Shaka Laser AR (Arabic) */
window.SHAKA_DATA = {
  rarityMeta: {
    common: { label: 'شائع', color: '#94a3b8' },
    rare: { label: 'نادر', color: '#00c4d4' },
    epic: { label: 'ملحمي', color: '#ff7a3d' },
    legendary: { label: 'أسطوري', color: '#eab308' }
  },

  weapons: [
    {
      id: 'pulse_carbine',
      name: 'كاربين الموجة',
      role: 'متوازن · مدى متوسط',
      desc: 'سلاح سريع التفاعل مثالي لمعارك الغرف والفرق.',
      compatible: ['lens', 'emitter', 'grip', 'laser', 'cell'],
      baseStats: { damage: 22, fireRate: 6.2, energy: 24, stability: 78 }
    },
    {
      id: 'nova_pistol',
      name: 'مسدس النبض الخفيف',
      role: 'خفيف · سرعة حركة',
      desc: 'استجابة فائقة وتبديل سريع مع دقة عالية بالالتفاف.',
      compatible: ['lens', 'emitter', 'grip', 'laser', 'cell'],
      baseStats: { damage: 27, fireRate: 4.8, energy: 18, stability: 86 }
    },
    {
      id: 'titan_rail',
      name: 'مدفع التيتان الليزري',
      role: 'قوة نارية · ضد الزعماء',
      desc: 'أشعة مركزة عالية الضرر مصممة لاختراق دروع الزعماء.',
      compatible: ['lens', 'emitter', 'grip', 'laser', 'cell'],
      baseStats: { damage: 40, fireRate: 2.5, energy: 14, stability: 64 }
    }
  ],

  partSlotLabels: {
    lens: 'العدسات',
    emitter: 'البواعث',
    grip: 'المقابض',
    laser: 'أجهزة الليزر',
    cell: 'خلايا الطاقة'
  },

  parts: [
    // Lenses
    { id: 'lens_std', slot: 'lens', name: 'عدسة صافية قياسية', rarity: 'common', stats: { damage: 0, fireRate: 0, energy: 0, stability: 4 }, style: 'std' },
    { id: 'lens_optic', slot: 'lens', name: 'عدسة تصويب كوارتز', rarity: 'rare', stats: { damage: 4, fireRate: 0, energy: 0, stability: 10 }, style: 'optic' },
    { id: 'lens_prism', slot: 'lens', name: 'عدسة منشورية حادة', rarity: 'epic', stats: { damage: 8, fireRate: 0.2, energy: 0, stability: 14 }, style: 'prism' },
    { id: 'lens_sun', slot: 'lens', name: 'عدسة الشمس الفائقة', rarity: 'legendary', stats: { damage: 12, fireRate: 0.3, energy: 2, stability: 18 }, style: 'sun' },

    // Emitters
    { id: 'emit_std', slot: 'emitter', name: 'باعث تيتانيوم مدمج', rarity: 'common', stats: { damage: 0, fireRate: 0.2, energy: 0, stability: 0 }, style: 'std' },
    { id: 'emit_dual', slot: 'emitter', name: 'باعث مزدوج النبض', rarity: 'rare', stats: { damage: 3, fireRate: 0.7, energy: -1, stability: 2 }, style: 'dual' },
    { id: 'emit_vortex', slot: 'emitter', name: 'باعث الدوامة الحرارية', rarity: 'epic', stats: { damage: 7, fireRate: 0.9, energy: 2, stability: 0 }, style: 'vortex' },
    { id: 'emit_apex', slot: 'emitter', name: 'باعث القمة الكريستالي', rarity: 'legendary', stats: { damage: 11, fireRate: 1.1, energy: 3, stability: 6 }, style: 'apex' },

    // Grips
    { id: 'grip_std', slot: 'grip', name: 'مقبض مطاطي مريح', rarity: 'common', stats: { damage: 0, fireRate: 0, energy: 0, stability: 5 }, style: 'std' },
    { id: 'grip_tact', slot: 'grip', name: 'مقبض تكتيكي محكم', rarity: 'rare', stats: { damage: 0, fireRate: 0.3, energy: 0, stability: 12 }, style: 'tact' },
    { id: 'grip_carbon', slot: 'grip', name: 'مقبض كربون خفيف', rarity: 'epic', stats: { damage: 2, fireRate: 0.6, energy: 0, stability: 16 }, style: 'carbon' },
    { id: 'grip_aero', slot: 'grip', name: 'مقبض أيرو احترافي', rarity: 'legendary', stats: { damage: 3, fireRate: 0.8, energy: 2, stability: 22 }, style: 'aero' },

    // Laser modules
    { id: 'las_std', slot: 'laser', name: 'نواة ليزر قياسية', rarity: 'common', stats: { damage: 2, fireRate: 0, energy: 0, stability: 0 }, style: 'std' },
    { id: 'las_pulse', slot: 'laser', name: 'جهاز نبض سريع', rarity: 'rare', stats: { damage: 4, fireRate: 0.8, energy: 0, stability: -2 }, style: 'pulse' },
    { id: 'las_overdrive', slot: 'laser', name: 'نواة الفولت المرتفع', rarity: 'epic', stats: { damage: 10, fireRate: 0.5, energy: -2, stability: 4 }, style: 'overdrive' },
    { id: 'las_quantum', slot: 'laser', name: 'ليزر كمّي دقيق', rarity: 'legendary', stats: { damage: 14, fireRate: 0.9, energy: 2, stability: 8 }, style: 'quantum' },

    // Power cells
    { id: 'cell_std', slot: 'cell', name: 'خلية طاقة أساسية', rarity: 'common', stats: { damage: 0, fireRate: 0, energy: 2, stability: 0 }, style: 'std' },
    { id: 'cell_ion', slot: 'cell', name: 'خلية أيون ممتدة', rarity: 'rare', stats: { damage: 0, fireRate: 0.2, energy: 8, stability: 0 }, style: 'ion' },
    { id: 'cell_plasma', slot: 'cell', name: 'خلية بلازما مبردة', rarity: 'epic', stats: { damage: 4, fireRate: 0.4, energy: 12, stability: 4 }, style: 'plasma' },
    { id: 'cell_nova', slot: 'cell', name: 'مفاعل شاكا المحمول', rarity: 'legendary', stats: { damage: 6, fireRate: 0.6, energy: 18, stability: 6 }, style: 'nova' }
  ],

  cosmeticSlotLabels: {
    finish: 'الألوان (Finishes)',
    charm: 'الزينة (Charms)',
    beam: 'أشكال الأشعة',
    tagCard: 'بطاقات العلامات'
  },

  cosmetics: [
    // Finishes
    { id: 'fin_titanium', slot: 'finish', name: 'تيتانيوم مصقول', rarity: 'common', primary: '#cad5e0', secondary: '#455464', accent: '#00c4d4' },
    { id: 'fin_coral', slot: 'finish', name: 'مرجان الغروب', rarity: 'rare', primary: '#ff6f47', secondary: '#262e39', accent: '#ffd166' },
    { id: 'fin_ocean', slot: 'finish', name: 'موجة المحيط', rarity: 'rare', primary: '#00a8b5', secondary: '#142b38', accent: '#7ae7f0' },
    { id: 'fin_obsidian', slot: 'finish', name: 'سبج ليلي', rarity: 'epic', primary: '#2b3340', secondary: '#11161d', accent: '#ff5a36' },
    { id: 'fin_gold', slot: 'finish', name: 'ذهب الكثبان', rarity: 'legendary', primary: '#e3b341', secondary: '#2b2419', accent: '#fff0b3' },

    // Charms
    { id: 'chm_none', slot: 'charm', name: 'بدون زينة', rarity: 'common', icon: '—', color: '#94a3b8' },
    { id: 'chm_shaka', slot: 'charm', name: 'تميمة شاكا', rarity: 'rare', icon: '🤙', color: '#00c4d4' },
    { id: 'chm_bolt', slot: 'charm', name: 'شرارة الصاعقة', rarity: 'rare', icon: '⚡', color: '#facc15' },
    { id: 'chm_compass', slot: 'charm', name: 'بوصلة المغامر', rarity: 'epic', icon: '🧭', color: '#ff5a36' },
    { id: 'chm_crown', slot: 'charm', name: 'تاج الساحة', rarity: 'legendary', icon: '👑', color: '#eab308' },

    // Beam styles
    { id: 'beam_cyan', slot: 'beam', name: 'شعاع أزرق حاد', rarity: 'common', color: '#00d2df', core: '#e6fdff', style: 'solid', width: 5 },
    { id: 'beam_coral', slot: 'beam', name: 'ليزر مرجاني متوهج', rarity: 'rare', color: '#ff5a36', core: '#fff1eb', style: 'pulse', width: 6 },
    { id: 'beam_lime', slot: 'beam', name: 'نبض ليموني متقطع', rarity: 'epic', color: '#84cc16', core: '#f4ffe0', style: 'dashed', width: 7 },
    { id: 'beam_solar', slot: 'beam', name: 'شعاع حلزوني ذهبي', rarity: 'legendary', color: '#f59e0b', core: '#fffbeb', style: 'helix', width: 8 },

    // Tag Cards
    { id: 'coral_wave', slot: 'tagCard', name: 'موجة المرجان', rarity: 'common', bg: 'linear-gradient(135deg,#ff5a36,#9e2618)', badge: 'موجة' },
    { id: 'cyan_pulse', slot: 'tagCard', name: 'نبض المحيط', rarity: 'rare', bg: 'linear-gradient(135deg,#00a8b5,#0c3c4c)', badge: 'نبض' },
    { id: 'lime_striker', slot: 'tagCard', name: 'صياد الدرونز', rarity: 'epic', bg: 'linear-gradient(135deg,#65a30d,#1c2b12)', badge: 'صياد' },
    { id: 'gold_crest', slot: 'tagCard', name: 'شعار القمة', rarity: 'legendary', bg: 'linear-gradient(135deg,#d99a1e,#33240a)', badge: 'قمة' }
  ],

  shakaPass: {
    seasonName: 'الموسم 1: أمواج النور',
    xpPerTier: 250,
    elitePriceLabel: 'مرة واحدة · $4.99',
    tiers: [
      { tier: 1, free: { type: 'xp_crate', label: 'صندوق إمداد أساسي', crateId: 'crate_standard' }, elite: { type: 'cosmetic', id: 'fin_coral', label: 'لون مرجان الغروب' } },
      { tier: 2, free: { type: 'part', id: 'lens_optic', label: 'عدسة تصويب كوارتز' }, elite: { type: 'cosmetic', id: 'chm_shaka', label: 'تميمة شاكا' } },
      { tier: 3, free: { type: 'xp_crate', label: 'صندوق إمداد أساسي', crateId: 'crate_standard' }, elite: { type: 'cosmetic', id: 'beam_coral', label: 'ليزر مرجاني متوهج' } },
      { tier: 4, free: { type: 'cosmetic', id: 'fin_ocean', label: 'لون موجة المحيط' }, elite: { type: 'part', id: 'emit_dual', label: 'باعث مزدوج النبض' } },
      { tier: 5, free: { type: 'part', id: 'cell_ion', label: 'خلية أيون ممتدة' }, elite: { type: 'cosmetic', id: 'chm_bolt', label: 'شرارة الصاعقة' } },
      { tier: 6, free: { type: 'xp_crate', label: 'صندوق تكتيكي متقدم', crateId: 'crate_tactical' }, elite: { type: 'part', id: 'lens_prism', label: 'عدسة منشورية حادة' } },
      { tier: 7, free: { type: 'part', id: 'grip_tact', label: 'مقبض تكتيكي محكم' }, elite: { type: 'cosmetic', id: 'fin_obsidian', label: 'لون سبج ليلي' } },
      { tier: 8, free: { type: 'cosmetic', id: 'chm_compass', label: 'بوصلة المغامر' }, elite: { type: 'part', id: 'las_overdrive', label: 'نواة الفولت المرتفع' } },
      { tier: 9, free: { type: 'xp_crate', label: 'صندوق تكتيكي متقدم', crateId: 'crate_tactical' }, elite: { type: 'cosmetic', id: 'beam_lime', label: 'نبض ليموني متقطع' } },
      { tier: 10, free: { type: 'part', id: 'cell_plasma', label: 'خلية بلازما مبردة' }, elite: { type: 'cosmetic', id: 'lime_striker', label: 'بطاقة صياد الدرونز' } },
      { tier: 11, free: { type: 'xp_crate', label: 'صندوق القمة النادر', crateId: 'crate_apex' }, elite: { type: 'cosmetic', id: 'fin_gold', label: 'لون ذهب الكثبان' } },
      { tier: 12, free: { type: 'cosmetic', id: 'gold_crest', label: 'بطاقة شعار القمة' }, elite: { type: 'cosmetic', id: 'beam_solar', label: 'شعاع حلزوني ذهبي' } }
    ]
  },

  crates: [
    {
      id: 'crate_standard',
      name: 'صندوق الإمداد الأساسي',
      desc: 'يُربح باللعب اليومي وإكمال الجولات — غير قابل للشراء بالمال.',
      accent: '#00a8b5',
      odds: [
        { rarity: 'common', chance: 55 },
        { rarity: 'rare', chance: 30 },
        { rarity: 'epic', chance: 12 },
        { rarity: 'legendary', chance: 3 }
      ]
    },
    {
      id: 'crate_tactical',
      name: 'صندوق الإمداد التكتيكي',
      desc: 'مكافأة الفوز في موجات الدرونز أو مباريات الفرق.',
      accent: '#ff5a36',
      odds: [
        { rarity: 'common', chance: 30 },
        { rarity: 'rare', chance: 40 },
        { rarity: 'epic', chance: 22 },
        { rarity: 'legendary', chance: 8 }
      ]
    },
    {
      id: 'crate_apex',
      name: 'صندوق القمة',
      desc: 'مكافأة هزيمة الزعماء والوصول لمراتب بطاقة شاكا العليا.',
      accent: '#eab308',
      odds: [
        { rarity: 'common', chance: 0 },
        { rarity: 'rare', chance: 45 },
        { rarity: 'epic', chance: 35 },
        { rarity: 'legendary', chance: 20 }
      ]
    }
  ],

  waves: [
    { wave: 1, title: 'موجة الاستطلاع', drones: [{ type: 'scout', count: 4 }] },
    { wave: 2, title: 'طائرات الدروع', drones: [{ type: 'scout', count: 3 }, { type: 'shield', count: 2 }] },
    { wave: 3, title: 'سرب الاعتراض السريع', drones: [{ type: 'fast', count: 4 }, { type: 'shield', count: 2 }] },
    { wave: 4, title: 'الزعيم: نواة التيتان', boss: true, drones: [{ type: 'boss', count: 1 }, { type: 'scout', count: 2 }] }
  ]
};
