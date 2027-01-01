/* Main application controller for Shaka Laser AR */
(function () {
  let currentView = 'play';
  let armoryCat = 'parts';
  let armorySub = 'lens';
  let pendingAction = null;

  const $ = (id) => document.getElementById(id);

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  function updateHeader() {
    const info = SHAKA_STORE.getTierInfo();
    $('header-player-tag').textContent = SHAKA_STORE.state.playerName;
    $('header-tier').textContent = `المرتبة ${info.tier}`;
    $('header-xp').textContent = `${SHAKA_STORE.state.xp} XP`;
  }

  function switchView(viewName) {
    currentView = viewName;
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    const target = $(`view-${viewName}`);
    if (target) target.classList.add('active');

    document.querySelectorAll('.nav-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.view === viewName);
    });

    if (viewName === 'play') renderHome();
    if (viewName === 'armory') renderArmory();
    if (viewName === 'pass') renderPass();
    if (viewName === 'crates') renderCrates();
    if (viewName === 'safety') renderSettings();
  }

  function requireSafety(fn) {
    if (SHAKA_STORE.state.safetyAccepted) {
      fn();
      return;
    }
    pendingAction = fn;
    $('modal-reduced-flash').checked = SHAKA_STORE.state.reducedFlash;
    $('modal-safety').classList.remove('hidden');
  }

  function renderHome() {
    updateHeader();
    const lo = SHAKA_STORE.getCurrentLoadout();
    $('home-blaster-preview').innerHTML = SHAKA_BLASTER.renderBlasterSVG(lo, { id: 'home_bl' });
  }

  /* ---- ARMORY ---- */
  function renderArmory() {
    const state = SHAKA_STORE.state;
    const lo = SHAKA_STORE.getCurrentLoadout();

    // Weapon tabs
    $('weapon-tabs').innerHTML = SHAKA_DATA.weapons.map((w) => `
      <button class="tab-btn ${w.id === state.selectedWeapon ? 'active' : ''}" data-weapon="${w.id}">${w.name}</button>
    `).join('');
    $('weapon-tabs').querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        SHAKA_AUDIO.playClick();
        state.selectedWeapon = btn.dataset.weapon;
        SHAKA_STORE.save();
        renderArmory();
      });
    });

    // Live SVG preview
    $('armory-blaster-preview').innerHTML = SHAKA_BLASTER.renderBlasterSVG(lo, { id: 'arm_bl' });

    // Stats bars
    const s = lo.stats;
    const statDefs = [
      { label: 'الضرر', val: s.damage, max: 75 },
      { label: 'معدل الإطلاق', val: s.fireRate, max: 9 },
      { label: 'خلايا الطاقة', val: s.energy, max: 46 },
      { label: 'الثبات', val: s.stability, max: 100 }
    ];
    $('armory-stats').innerHTML = statDefs.map((d) => `
      <div class="stat-row">
        <div class="stat-head"><span>${d.label}</span><strong class="num">${d.val}</strong></div>
        <div class="progress-bar"><div class="progress-fill" style="width:${Math.min(100, (d.val / d.max) * 100)}%"></div></div>
      </div>
    `).join('');

    // Tag card preview
    const tc = lo.tagCard;
    const tcEl = $('armory-tagcard-preview');
    tcEl.style.background = tc.bg;
    tcEl.innerHTML = `<span>${state.playerName}</span><small>${tc.badge}</small>`;

    // Sub tabs
    const subMap = armoryCat === 'parts' ? SHAKA_DATA.partSlotLabels : SHAKA_DATA.cosmeticSlotLabels;
    const subKeys = Object.keys(subMap);
    if (!subKeys.includes(armorySub)) armorySub = subKeys[0];

    $('armory-sub-tabs').innerHTML = subKeys.map((k) => `
      <button class="tab-btn ${k === armorySub ? 'active' : ''}" data-sub="${k}">${subMap[k]}</button>
    `).join('');
    $('armory-sub-tabs').querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        SHAKA_AUDIO.playClick();
        armorySub = btn.dataset.sub;
        renderArmory();
      });
    });

    // Items grid
    const list = armoryCat === 'parts'
      ? SHAKA_DATA.parts.filter((p) => p.slot === armorySub)
      : SHAKA_DATA.cosmetics.filter((c) => c.slot === armorySub);

    const activeLoadout = state.loadouts[state.selectedWeapon];
    $('armory-items-grid').innerHTML = list.map((item) => {
      const owned = armoryCat === 'parts'
        ? state.ownedParts.includes(item.id)
        : state.ownedCosmetics.includes(item.id);
      const equipped = activeLoadout[armorySub] === item.id;
      const rMeta = SHAKA_DATA.rarityMeta[item.rarity] || SHAKA_DATA.rarityMeta.common;
      const metaText = armoryCat === 'parts'
        ? [
            item.stats.damage ? `ضرر ${item.stats.damage > 0 ? '+' : ''}${item.stats.damage}` : '',
            item.stats.fireRate ? `سرعة ${item.stats.fireRate > 0 ? '+' : ''}${item.stats.fireRate}` : '',
            item.stats.energy ? `طاقة ${item.stats.energy > 0 ? '+' : ''}${item.stats.energy}` : '',
            item.stats.stability ? `ثبات ${item.stats.stability > 0 ? '+' : ''}${item.stats.stability}` : ''
          ].filter(Boolean).join(' · ')
        : (item.icon ? `رمز: ${item.icon}` : item.badge ? `بطاقة: ${item.badge}` : 'تجميلي');

      return `
        <button class="item-card ${equipped ? 'equipped' : ''} ${owned ? '' : 'locked'}" data-id="${item.id}" data-owned="${owned}">
          <span class="item-rarity" style="color:${rMeta.color}">${rMeta.label} · ${equipped ? 'مُركّب' : owned ? 'مملوك' : 'مغلق'}</span>
          <span class="item-name">${item.name}</span>
          <span class="item-meta">${metaText || 'قياسي'}</span>
        </button>
      `;
    }).join('');

    $('armory-items-grid').querySelectorAll('.item-card').forEach((card) => {
      card.addEventListener('click', () => {
        const id = card.dataset.id;
        const owned = card.dataset.owned === 'true';
        if (!owned) {
          showToast('افتح هذا العنصر عبر بطاقة شاكا أو صناديق الإمداد المجانية.');
          return;
        }
        SHAKA_AUDIO.playClick();
        activeLoadout[armorySub] = id;
        SHAKA_STORE.save();
        renderArmory();
      });
    });
  }

  /* ---- SHAKA PASS ---- */
  function renderPass() {
    const state = SHAKA_STORE.state;
    const info = SHAKA_STORE.getTierInfo();
    $('pass-season-title').textContent = `بطاقة شاكا — ${SHAKA_DATA.shakaPass.seasonName}`;
    $('pass-tier-label').textContent = `المرتبة ${info.tier} / ${info.maxTier}`;
    $('pass-xp-label').textContent = `${info.currentXpInTier} / ${info.xpPerTier} XP`;
    $('pass-progress-fill').style.width = `${info.pct}%`;

    const eliteBtn = $('btn-toggle-elite');
    if (state.elitePassUnlocked) {
      eliteBtn.textContent = 'مسار Elite مفعّل';
      eliteBtn.disabled = true;
      eliteBtn.style.opacity = '0.75';
      $('pass-elite-note').textContent = 'جميع المكافآت النخبوية متاحة للفتح حسب المرتبة';
    } else {
      eliteBtn.textContent = 'تفعيل Elite (معاينة تجريبية)';
      eliteBtn.disabled = false;
      eliteBtn.style.opacity = '1';
      $('pass-elite-note').textContent = 'نسخة اختيارية لمرة واحدة في الموسم · $4.99';
    }

    $('pass-tiers-list').innerHTML = SHAKA_DATA.shakaPass.tiers.map((t) => {
      const unlocked = info.tier >= t.tier;
      const freeClaimed = state.claimedFree.includes(t.tier);
      const eliteClaimed = state.claimedElite.includes(t.tier);
      const canClaimFree = unlocked && !freeClaimed;
      const canClaimElite = unlocked && state.elitePassUnlocked && !eliteClaimed;

      return `
        <div class="pass-tier-row">
          <div class="tier-badge ${unlocked ? 'unlocked' : ''} num">${t.tier}</div>
          <div class="reward-cell ${freeClaimed ? 'claimed' : ''}">
            <span>${t.free.label}</span>
            ${canClaimFree
              ? `<button class="btn btn-cyan btn-sm" data-claim-tier="${t.tier}" data-track="free">استلام</button>`
              : `<small class="muted">${freeClaimed ? 'تم' : 'مقفل'}</small>`}
          </div>
          <div class="reward-cell elite ${eliteClaimed ? 'claimed' : ''}">
            <span>${t.elite.label}</span>
            ${canClaimElite
              ? `<button class="btn btn-gold btn-sm" data-claim-tier="${t.tier}" data-track="elite">استلام</button>`
              : `<small class="muted">${eliteClaimed ? 'تم' : state.elitePassUnlocked ? 'مقفل' : 'Elite'}</small>`}
          </div>
        </div>
      `;
    }).join('');

    $('pass-tiers-list').querySelectorAll('button[data-claim-tier]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const reward = SHAKA_STORE.claimPassReward(Number(btn.dataset.claimTier), btn.dataset.track);
        if (reward) {
          SHAKA_AUDIO.playCrateOpen();
          showToast(`تم استلام: ${reward.label}`);
          renderPass();
          updateHeader();
        }
      });
    });
  }

  /* ---- SUPPLY CRATES ---- */
  function renderCrates() {
    const state = SHAKA_STORE.state;
    $('crates-grid').innerHTML = SHAKA_DATA.crates.map((c) => {
      const count = state.crates[c.id] || 0;
      const oddsRows = c.odds.map((o) => {
        const r = SHAKA_DATA.rarityMeta[o.rarity];
        return `<div class="odds-row"><span style="color:${r.color}">${r.label}</span><strong class="num">${o.chance}%</strong></div>`;
      }).join('');
      return `
        <article class="crate-card">
          <div class="crate-top">
            <h3>${c.name}</h3>
            <span class="crate-count num">×${count}</span>
          </div>
          <p class="muted" style="margin:0">${c.desc}</p>
          <div class="odds-list">
            <div style="font-weight:700;margin-bottom:2px">احتمالات الفوز قبل الفتح:</div>
            ${oddsRows}
          </div>
          <button class="btn btn-block ${count > 0 ? 'btn-primary' : 'btn-ghost'}" data-open-crate="${c.id}" ${count > 0 ? '' : 'disabled'}>
            ${count > 0 ? 'فتح الصندوق الآن' : 'اربحه من اللعب'}
          </button>
        </article>
      `;
    }).join('');

    $('crates-grid').querySelectorAll('button[data-open-crate]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = SHAKA_STORE.openCrate(btn.dataset.openCrate);
        if (!res) return;
        SHAKA_AUDIO.playCrateOpen();
        const r = SHAKA_DATA.rarityMeta[res.rarity];
        $('crate-reveal-rarity').textContent = r.label;
        $('crate-reveal-rarity').style.color = r.color;
        $('crate-reveal-title').textContent = res.item.name;
        $('crate-reveal-desc').textContent = res.isDuplicate
          ? `لديك هذا العنصر مسبقاً — تم تحويله إلى +${res.bonusXp} XP في بطاقة شاكا.`
          : 'أُضيف العنصر إلى ترسانتك وأصبح جاهزاً للتركيب!';
        $('modal-crate').classList.remove('hidden');
        renderCrates();
        updateHeader();
      });
    });
  }

  /* ---- SETTINGS ---- */
  function renderSettings() {
    const s = SHAKA_STORE.state;
    $('input-player-name').value = s.playerName;
    $('toggle-reduced-flash').checked = s.reducedFlash;
    $('toggle-camera').checked = s.useCamera;
    $('toggle-sound').checked = s.soundEnabled;
  }

  /* ---- LOBBY ---- */
  function renderLobby(room) {
    if (!room) return;
    const isHost = room.hostId === SHAKA_MP.getPlayerId();
    $('lobby-room-code').textContent = room.code;
    $('lobby-title').textContent = room.mode === 'teams' ? 'غرفة وضع الفرق (حتى 6 لاعبين)' : 'غرفة اللعب الحر (حتى 4 لاعبين)';
    $('lobby-subtitle').textContent = `عدد اللاعبين: ${room.players.length} / ${room.maxPlayers} · شارك الرمز مع أصدقائك`;
    $('btn-switch-team').classList.toggle('hidden', room.mode !== 'teams');
    $('btn-add-bot').classList.toggle('hidden', !isHost || room.players.length >= room.maxPlayers);
    $('btn-start-mp-match').classList.toggle('hidden', !isHost);

    $('lobby-players').innerHTML = room.players.map((p) => {
      const teamLabel = room.mode === 'teams'
        ? (p.team === 'coral' ? 'فريق المرجان' : 'فريق المحيط')
        : (p.id === room.hostId ? 'المضيف' : 'لاعب');
      return `
        <div class="player-slot team-${p.team}">
          <div>
            <strong>${p.name} ${p.isBot ? '<small class="muted">(روبوت)</small>' : ''}</strong>
            <div class="muted">${teamLabel}</div>
          </div>
          <span class="num" style="color:var(--cyan)">${p.id === SHAKA_MP.getPlayerId() ? 'أنت' : 'جاهز'}</span>
        </div>
      `;
    }).join('');
  }

  /* ---- AR LAUNCH & HUD ---- */
  function showWaveBanner(text) {
    const el = $('hud-wave-banner');
    el.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(showWaveBanner._t);
    showWaveBanner._t = setTimeout(() => el.classList.add('hidden'), 2000);
  }

  function pushFeed(text) {
    const feed = $('hud-kill-feed');
    const div = document.createElement('div');
    div.className = 'feed-item';
    div.textContent = text;
    feed.prepend(div);
    while (feed.children.length > 4) feed.lastChild.remove();
    setTimeout(() => div.remove(), 4500);
  }

  function updateHudUI(h) {
    $('hud-hp-fill').style.width = `${Math.max(0, (h.hp / h.maxHp) * 100)}%`;
    $('hud-shield-fill').style.width = `${Math.max(0, (h.shield / 50) * 100)}%`;
    $('hud-hp-text').textContent = Math.round(h.hp);
    $('hud-shield-text').textContent = Math.round(h.shield);
    $('hud-ammo').textContent = h.reloading ? '...' : h.ammo;
    $('hud-ammo-max').textContent = h.maxAmmo;
    $('btn-hud-camera').classList.toggle('active', h.usingLiveCamera);
    $('btn-hud-gyro').classList.toggle('active', h.gyroEnabled);

    if (h.mode === 'solo') {
      $('hud-wave-or-time').textContent = `الموجة ${h.wave}`;
      $('hud-score-line').textContent = `${h.score} نقطة${h.combo > 1 ? ` · ×${h.combo}` : ''}`;
    } else {
      const m = Math.floor((h.timeLeftSec || 0) / 60);
      const s = String((h.timeLeftSec || 0) % 60).padStart(2, '0');
      $('hud-wave-or-time').textContent = `${m}:${s}`;
      $('hud-score-line').textContent = h.mpMode === 'teams' && h.teamScores
        ? `المرجان ${h.teamScores.coral} - ${h.teamScores.cyan} المحيط`
        : `${h.score} نقطة · ${h.tagsCount} إصابة`;
    }
  }

  async function launchMatch(opts) {
    const lo = SHAKA_STORE.getCurrentLoadout();
    $('fp-blaster').innerHTML = SHAKA_BLASTER.renderBlasterSVG(lo, { id: 'fp_bl' });
    $('hud-kill-feed').innerHTML = '';
    $('ar-screen').classList.remove('hidden');
    document.body.classList.add('in-combat');

    await SHAKA_ENGINE.start({
      ...opts,
      callbacks: {
        onHud: updateHudUI,
        onWave: (num, title, isBoss) => showWaveBanner(isBoss ? `تحذير! ${title}` : `الموجة ${num}: ${title}`),
        onRecoil: () => {
          const el = $('fp-blaster');
          el.classList.add('recoil');
          setTimeout(() => el.classList.remove('recoil'), 90);
        },
        onFinish: (result) => {
          $('ar-screen').classList.add('hidden');
          document.body.classList.remove('in-combat');
          SHAKA_STORE.addMatchRewards({
            xpEarned: result.xpEarned,
            tags: result.tags,
            waveReached: result.waveReached,
            crateId: result.crateId
          });
          updateHeader();
          $('results-badge').textContent = result.victory ? 'انتصار!' : 'انتهت الجولة';
          $('results-title').textContent = result.victory ? 'أحسنت! هزمت جميع الدرونز والزعيم' : 'أداء قوي — جرّب ترقية سلاحك';
          $('results-stats').innerHTML = `
            <div class="result-pill"><strong class="num">${result.score}</strong><span>النقاط</span></div>
            <div class="result-pill"><strong class="num">+${result.xpEarned}</strong><span>نقاط XP</span></div>
            <div class="result-pill"><strong class="num">+1</strong><span>صندوق إمداد</span></div>
          `;
          $('results-ranking').innerHTML = '';
          $('modal-results').classList.remove('hidden');
        }
      }
    });
  }

  /* ---- MULTIPLAYER EVENTS ---- */
  SHAKA_MP.on('joined_room', ({ room }) => {
    switchView('lobby');
    renderLobby(room);
  });

  SHAKA_MP.on('room_state', ({ room }) => {
    if (currentView === 'lobby') renderLobby(room);
    if (!$('ar-screen').classList.contains('hidden')) {
      SHAKA_ENGINE.updateRoom(room);
    }
  });

  SHAKA_MP.on('match_started', ({ room }) => {
    launchMatch({ mode: 'multiplayer', room, playerId: SHAKA_MP.getPlayerId() });
  });

  SHAKA_MP.on('hit_event', (ev) => {
    if (ev.eliminated) {
      pushFeed(`${ev.attackerName} أصاب ${ev.victimName} ⚡`);
    }
  });

  SHAKA_MP.on('match_ended', ({ winnerLabel, ranking, room }) => {
    SHAKA_ENGINE.stop();
    $('ar-screen').classList.add('hidden');
    document.body.classList.remove('in-combat');
    const me = ranking.find((r) => r.id === SHAKA_MP.getPlayerId());
    const xpEarned = Math.round(120 + (me?.score || 0) * 0.4);
    const crateId = ranking[0]?.id === SHAKA_MP.getPlayerId() ? 'crate_tactical' : 'crate_standard';
    SHAKA_STORE.addMatchRewards({ xpEarned, tags: me?.tags || 0, crateId });
    updateHeader();

    $('results-badge').textContent = room.mode === 'teams' ? 'نهاية معركة الفرق' : 'نهاية اللعب الحر';
    $('results-title').textContent = `الفائز: ${winnerLabel}`;
    $('results-stats').innerHTML = `
      <div class="result-pill"><strong class="num">${me?.score || 0}</strong><span>نقاطك</span></div>
      <div class="result-pill"><strong class="num">+${xpEarned}</strong><span>XP</span></div>
      <div class="result-pill"><strong class="num">+1</strong><span>صندوق</span></div>
    `;
    $('results-ranking').innerHTML = ranking.map((p, i) => `
      <div class="rank-row">
        <span>#${i + 1} ${p.name}</span>
        <strong class="num">${p.score} pts · ${p.tags} tags</strong>
      </div>
    `).join('');
    $('modal-results').classList.remove('hidden');
  });

  SHAKA_MP.on('error', ({ message }) => {
    if (!$('modal-join').classList.contains('hidden')) {
      $('join-error').textContent = message;
      $('join-error').classList.remove('hidden');
    } else {
      showToast(message);
    }
  });

  /* ---- WIRE EVENTS ---- */
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      SHAKA_AUDIO.playClick();
      switchView(btn.dataset.view);
    });
  });

  $('btn-open-safety').addEventListener('click', () => switchView('safety'));
  $('btn-strip-safety').addEventListener('click', () => switchView('safety'));

  $('btn-start-solo').addEventListener('click', () => requireSafety(() => launchMatch({ mode: 'solo' })));
  $('btn-quick-solo').addEventListener('click', () => requireSafety(() => launchMatch({ mode: 'solo' })));

  $('btn-create-ffa').addEventListener('click', () => requireSafety(() => SHAKA_MP.createRoom({ mode: 'ffa', durationSec: 120 })));
  $('btn-create-teams').addEventListener('click', () => requireSafety(() => SHAKA_MP.createRoom({ mode: 'teams', durationSec: 120 })));

  $('btn-open-join').addEventListener('click', () => {
    $('join-error').classList.add('hidden');
    $('modal-join').classList.remove('hidden');
  });
  $('btn-cancel-join').addEventListener('click', () => $('modal-join').classList.add('hidden'));
  $('btn-confirm-join').addEventListener('click', () => {
    const code = $('input-room-code').value.trim().toUpperCase();
    if (code.length < 4) {
      $('join-error').textContent = 'أدخل رمز غرفة صحيح.';
      $('join-error').classList.remove('hidden');
      return;
    }
    requireSafety(() => {
      $('modal-join').classList.add('hidden');
      SHAKA_MP.joinRoom(code);
    });
  });

  $('btn-copy-code').addEventListener('click', () => {
    const code = $('lobby-room-code').textContent;
    navigator.clipboard?.writeText(code).catch(() => {});
    showToast(`تم نسخ الرمز: ${code}`);
  });
  $('btn-switch-team').addEventListener('click', () => SHAKA_MP.switchTeam());
  $('btn-add-bot').addEventListener('click', () => SHAKA_MP.addBot());
  $('btn-start-mp-match').addEventListener('click', () => SHAKA_MP.startMatch());
  $('btn-leave-lobby').addEventListener('click', () => {
    SHAKA_MP.leaveRoom();
    switchView('play');
  });

  // Armory categories
  document.querySelectorAll('.cat-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.cat-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      armoryCat = tab.dataset.cat;
      armorySub = armoryCat === 'parts' ? 'lens' : 'finish';
      renderArmory();
    });
  });

  // Pass Elite preview toggle
  $('btn-toggle-elite').addEventListener('click', () => {
    SHAKA_STORE.state.elitePassUnlocked = true;
    SHAKA_STORE.save();
    SHAKA_AUDIO.playCrateOpen();
    showToast('تم تفعيل معاينة مسار Elite لمرة واحدة في الموسم.');
    renderPass();
  });

  // Settings
  $('btn-save-name').addEventListener('click', () => {
    const v = $('input-player-name').value.trim().slice(0, 18);
    if (v) {
      SHAKA_STORE.state.playerName = v;
      SHAKA_STORE.save();
      updateHeader();
      showToast('تم حفظ اسم اللاعب.');
    }
  });
  $('toggle-reduced-flash').addEventListener('change', (e) => {
    SHAKA_STORE.state.reducedFlash = e.target.checked;
    SHAKA_STORE.save();
  });
  $('toggle-camera').addEventListener('change', (e) => {
    SHAKA_STORE.state.useCamera = e.target.checked;
    SHAKA_STORE.save();
  });
  $('toggle-sound').addEventListener('change', (e) => {
    SHAKA_STORE.state.soundEnabled = e.target.checked;
    SHAKA_STORE.save();
  });

  // Safety gate accept
  $('btn-accept-safety').addEventListener('click', () => {
    SHAKA_STORE.state.safetyAccepted = true;
    SHAKA_STORE.state.reducedFlash = $('modal-reduced-flash').checked;
    SHAKA_STORE.save();
    $('modal-safety').classList.add('hidden');
    if (pendingAction) {
      const fn = pendingAction;
      pendingAction = null;
      fn();
    }
  });

  // Combat HUD buttons
  $('btn-hud-fire').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    SHAKA_ENGINE.fire();
  });
  $('btn-hud-reload').addEventListener('click', () => SHAKA_ENGINE.reload());
  $('btn-hud-gyro').addEventListener('click', async () => {
    const ok = await SHAKA_ENGINE.enableGyro();
    showToast(ok ? 'تم تفعيل الجيروسكوب — التف بجسمك للتصويب.' : 'الجيروسكوب غير متاح، يمكنك السحب للتصويب.');
  });
  $('btn-hud-camera').addEventListener('click', async () => {
    const live = await SHAKA_ENGINE.toggleCamera();
    showToast(live ? 'تم تفعيل الكاميرا الخلفية.' : 'تم التبديل إلى ساحة الغرفة الافتراضية.');
  });
  $('btn-hud-recenter').addEventListener('click', () => {
    SHAKA_ENGINE.recenter();
    showToast('تمت إعادة معايرة المركز.');
  });
  $('btn-exit-match').addEventListener('click', () => {
    SHAKA_ENGINE.stop();
    $('ar-screen').classList.add('hidden');
    document.body.classList.remove('in-combat');
    if (SHAKA_MP.getRoom()) {
      SHAKA_MP.returnLobby();
      switchView('lobby');
    } else {
      switchView('play');
    }
  });

  // Keyboard support on desktop
  window.addEventListener('keydown', (e) => {
    if ($('ar-screen').classList.contains('hidden')) return;
    if (e.code === 'Space') {
      e.preventDefault();
      SHAKA_ENGINE.fire();
    }
    if (e.code === 'KeyR') SHAKA_ENGINE.reload();
  });

  // Modals close
  $('btn-close-crate').addEventListener('click', () => $('modal-crate').classList.add('hidden'));
  $('btn-results-again').addEventListener('click', () => {
    $('modal-results').classList.add('hidden');
    if (SHAKA_MP.getRoom()) switchView('lobby');
    else switchView('play');
  });
  $('btn-results-crates').addEventListener('click', () => {
    $('modal-results').classList.add('hidden');
    switchView('crates');
  });

  // PWA Service Worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }

  // Initial render
  renderHome();
})();
