/* Persistent player progression, inventory, pass, crates, and safety state */
(function () {
  const KEY = 'shaka_laser_ar_state_v1';

  const defaultState = () => ({
    playerName: 'مقاتل شاكا',
    safetyAccepted: false,
    reducedFlash: false,
    soundEnabled: true,
    useCamera: true,
    xp: 310,
    matchesPlayed: 0,
    totalTags: 0,
    bestWave: 0,
    elitePassUnlocked: false,
    claimedFree: [],
    claimedElite: [],
    selectedWeapon: 'pulse_carbine',
    ownedWeapons: ['pulse_carbine', 'nova_pistol', 'titan_rail'],
    ownedParts: ['lens_std', 'emit_std', 'grip_std', 'las_std', 'cell_std'],
    ownedCosmetics: ['fin_titanium', 'chm_none', 'beam_cyan', 'coral_wave'],
    loadouts: {
      pulse_carbine: {
        lens: 'lens_std', emitter: 'emit_std', grip: 'grip_std', laser: 'las_std', cell: 'cell_std',
        finish: 'fin_titanium', charm: 'chm_none', beam: 'beam_cyan', tagCard: 'coral_wave'
      },
      nova_pistol: {
        lens: 'lens_std', emitter: 'emit_std', grip: 'grip_std', laser: 'las_std', cell: 'cell_std',
        finish: 'fin_titanium', charm: 'chm_none', beam: 'beam_cyan', tagCard: 'coral_wave'
      },
      titan_rail: {
        lens: 'lens_std', emitter: 'emit_std', grip: 'grip_std', laser: 'las_std', cell: 'cell_std',
        finish: 'fin_titanium', charm: 'chm_none', beam: 'beam_cyan', tagCard: 'coral_wave'
      }
    },
    crates: {
      crate_standard: 2,
      crate_tactical: 1,
      crate_apex: 0
    }
  });

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return Object.assign(defaultState(), parsed, {
        loadouts: Object.assign(defaultState().loadouts, parsed.loadouts || {}),
        crates: Object.assign(defaultState().crates, parsed.crates || {})
      });
    } catch {
      return defaultState();
    }
  }

  const state = load();

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted webviews
    }
  }

  function getTierInfo() {
    const xpPerTier = SHAKA_DATA.shakaPass.xpPerTier;
    const maxTier = SHAKA_DATA.shakaPass.tiers.length;
    const rawTier = Math.floor(state.xp / xpPerTier) + 1;
    const tier = Math.min(maxTier, rawTier);
    const currentXpInTier = rawTier > maxTier ? xpPerTier : state.xp % xpPerTier;
    return { tier, maxTier, currentXpInTier, xpPerTier, pct: Math.round((currentXpInTier / xpPerTier) * 100) };
  }

  function getWeaponStats(weaponId = state.selectedWeapon) {
    const weapon = SHAKA_DATA.weapons.find((w) => w.id === weaponId) || SHAKA_DATA.weapons[0];
    const lo = state.loadouts[weapon.id] || {};
    const stats = { ...weapon.baseStats };

    ['lens', 'emitter', 'grip', 'laser', 'cell'].forEach((slot) => {
      const part = SHAKA_DATA.parts.find((p) => p.id === lo[slot]);
      if (!part) return;
      stats.damage += part.stats.damage || 0;
      stats.fireRate += part.stats.fireRate || 0;
      stats.energy += part.stats.energy || 0;
      stats.stability += part.stats.stability || 0;
    });

    stats.damage = Math.max(10, Math.round(stats.damage));
    stats.fireRate = Math.max(1.8, Number(stats.fireRate.toFixed(1)));
    stats.energy = Math.max(8, Math.round(stats.energy));
    stats.stability = Math.max(40, Math.min(100, Math.round(stats.stability)));
    return stats;
  }

  function getCurrentLoadout() {
    const lo = state.loadouts[state.selectedWeapon] || state.loadouts.pulse_carbine;
    return {
      weapon: SHAKA_DATA.weapons.find((w) => w.id === state.selectedWeapon) || SHAKA_DATA.weapons[0],
      parts: {
        lens: SHAKA_DATA.parts.find((p) => p.id === lo.lens),
        emitter: SHAKA_DATA.parts.find((p) => p.id === lo.emitter),
        grip: SHAKA_DATA.parts.find((p) => p.id === lo.grip),
        laser: SHAKA_DATA.parts.find((p) => p.id === lo.laser),
        cell: SHAKA_DATA.parts.find((p) => p.id === lo.cell)
      },
      finish: SHAKA_DATA.cosmetics.find((c) => c.id === lo.finish) || SHAKA_DATA.cosmetics[0],
      charm: SHAKA_DATA.cosmetics.find((c) => c.id === lo.charm) || SHAKA_DATA.cosmetics.find((c) => c.slot === 'charm'),
      beam: SHAKA_DATA.cosmetics.find((c) => c.id === lo.beam) || SHAKA_DATA.cosmetics.find((c) => c.slot === 'beam'),
      tagCard: SHAKA_DATA.cosmetics.find((c) => c.id === lo.tagCard) || SHAKA_DATA.cosmetics.find((c) => c.slot === 'tagCard'),
      stats: getWeaponStats()
    };
  }

  function addMatchRewards({ xpEarned, tags = 0, waveReached = 0, crateId = null }) {
    state.xp += xpEarned;
    state.matchesPlayed += 1;
    state.totalTags += tags;
    if (waveReached > state.bestWave) state.bestWave = waveReached;
    if (crateId && state.crates[crateId] !== undefined) {
      state.crates[crateId] += 1;
    }
    save();
  }

  function unlockItemById(id) {
    if (SHAKA_DATA.parts.some((p) => p.id === id)) {
      if (!state.ownedParts.includes(id)) {
        state.ownedParts.push(id);
        return true;
      }
      return false;
    }
    if (SHAKA_DATA.cosmetics.some((c) => c.id === id)) {
      if (!state.ownedCosmetics.includes(id)) {
        state.ownedCosmetics.push(id);
        return true;
      }
      return false;
    }
    return false;
  }

  function claimPassReward(tierNum, track) {
    const tierObj = SHAKA_DATA.shakaPass.tiers.find((t) => t.tier === tierNum);
    if (!tierObj) return null;
    const { tier: currentTier } = getTierInfo();
    if (tierNum > currentTier) return null;
    if (track === 'elite' && !state.elitePassUnlocked) return null;

    const claimedArr = track === 'elite' ? state.claimedElite : state.claimedFree;
    if (claimedArr.includes(tierNum)) return null;
    claimedArr.push(tierNum);

    const reward = tierObj[track];
    if (reward.type === 'xp_crate') {
      state.crates[reward.crateId] = (state.crates[reward.crateId] || 0) + 1;
    } else if (reward.type === 'part' || reward.type === 'cosmetic') {
      unlockItemById(reward.id);
    }
    save();
    return reward;
  }

  function openCrate(crateId) {
    const crate = SHAKA_DATA.crates.find((c) => c.id === crateId);
    if (!crate || (state.crates[crateId] || 0) <= 0) return null;
    state.crates[crateId] -= 1;

    // Pick rarity strictly following displayed odds
    const roll = Math.random() * 100;
    let acc = 0;
    let chosenRarity = crate.odds[crate.odds.length - 1].rarity;
    for (const row of crate.odds) {
      acc += row.chance;
      if (roll <= acc) {
        chosenRarity = row.rarity;
        break;
      }
    }

    const pool = [
      ...SHAKA_DATA.parts.map((p) => ({ ...p, kind: 'part' })),
      ...SHAKA_DATA.cosmetics.map((c) => ({ ...c, kind: 'cosmetic' }))
    ].filter((item) => item.rarity === chosenRarity && item.id !== 'chm_none');

    const unowned = pool.filter((item) =>
      item.kind === 'part' ? !state.ownedParts.includes(item.id) : !state.ownedCosmetics.includes(item.id)
    );
    const chosen = (unowned.length > 0 ? unowned : pool)[Math.floor(Math.random() * (unowned.length > 0 ? unowned.length : pool.length))];
    const isDuplicate = !unlockItemById(chosen.id);
    let bonusXp = 0;
    if (isDuplicate) {
      bonusXp = chosenRarity === 'legendary' ? 200 : chosenRarity === 'epic' ? 120 : 60;
      state.xp += bonusXp;
    }
    save();
    return { item: chosen, rarity: chosenRarity, isDuplicate, bonusXp };
  }

  window.SHAKA_STORE = {
    state,
    save,
    getTierInfo,
    getWeaponStats,
    getCurrentLoadout,
    addMatchRewards,
    claimPassReward,
    openCrate,
    unlockItemById
  };
})();
