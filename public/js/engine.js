/* AR Camera + Gyroscope + 360 Panoramic Combat Engine */
(function () {
  const FOV = 68; // horizontal degrees
  let canvas, ctx, videoEl, bgImg;
  let running = false;
  let rafId = null;
  let mode = 'solo'; // 'solo' | 'multiplayer'
  let callbacks = {};

  // Camera & Orientation
  let cameraStream = null;
  let usingLiveCamera = false;
  let gyroEnabled = false;
  let gyroOffsetYaw = null;
  let yaw = 0;   // -180..180
  let pitch = 0; // -35..35
  let isDragging = false;
  let lastPtrX = 0;
  let lastPtrY = 0;
  let orientSyncAt = 0;

  // Player state
  let loadout = null;
  let ammo = 24;
  let maxAmmo = 24;
  let reloading = false;
  let reloadEndAt = 0;
  let hp = 100;
  let maxHp = 100;
  let shield = 50;
  let score = 0;
  let combo = 0;
  let comboUntil = 0;
  let tagsCount = 0;
  let waveIndex = 0;
  let waveTitle = '';
  let lastShotAt = 0;
  let hitFlash = 0;
  let damageFlash = 0;
  let shake = 0;
  let hitMarkerUntil = 0;
  let hitMarkerCrit = false;

  // Entities
  let drones = [];
  let beams = [];
  let particles = [];
  let floaters = [];
  let mpRoom = null;
  let myId = null;

  function normAngle(deg) {
    let a = deg % 360;
    if (a > 180) a -= 360;
    if (a < -180) a += 360;
    return a;
  }

  function projectToScreen(targetYaw, targetPitch, w, h) {
    const dy = normAngle(targetYaw - yaw);
    const dp = targetPitch - pitch;
    if (Math.abs(dy) > 95) return null;
    const x = w / 2 + (dy / (FOV / 2)) * (w / 2);
    const y = h / 2 - (dp / 46) * (h / 2);
    return { x, y, dy, dp };
  }

  async function initCamera(wantCamera) {
    stopCamera();
    usingLiveCamera = false;
    if (!wantCamera || !navigator.mediaDevices?.getUserMedia) return false;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });
      cameraStream = stream;
      videoEl.srcObject = stream;
      await videoEl.play();
      usingLiveCamera = true;
      return true;
    } catch {
      usingLiveCamera = false;
      return false;
    }
  }

  function stopCamera() {
    if (cameraStream) {
      cameraStream.getTracks().forEach((t) => t.stop());
      cameraStream = null;
    }
    if (videoEl) videoEl.srcObject = null;
    usingLiveCamera = false;
  }

  function handleDeviceOrientation(e) {
    if (e.alpha === null || e.beta === null) return;
    const rawYaw = -e.alpha;
    if (gyroOffsetYaw === null) gyroOffsetYaw = rawYaw;
    yaw = normAngle(rawYaw - gyroOffsetYaw);
    // Phone upright: beta ~ 90 deg is level horizon
    const targetPitch = Math.max(-34, Math.min(34, (e.beta - 82) * 0.7));
    pitch = pitch * 0.78 + targetPitch * 0.22;
    gyroEnabled = true;
  }

  async function enableGyro() {
    if (typeof DeviceOrientationEvent === 'undefined') return false;
    try {
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res !== 'granted') return false;
      }
      gyroOffsetYaw = null;
      window.addEventListener('deviceorientation', handleDeviceOrientation, true);
      gyroEnabled = true;
      return true;
    } catch {
      return false;
    }
  }

  function disableGyro() {
    window.removeEventListener('deviceorientation', handleDeviceOrientation, true);
    gyroEnabled = false;
  }

  function spawnWave(idx) {
    const waveDef = SHAKA_DATA.waves[idx];
    if (!waveDef) {
      finishSolo(true);
      return;
    }
    waveIndex = idx;
    waveTitle = waveDef.title;
    drones = [];
    const now = performance.now();

    waveDef.drones.forEach((group) => {
      for (let i = 0; i < group.count; i++) {
        const spread = idx === 0 ? 110 : 210;
        const baseYaw = ((i - (group.count - 1) / 2) * (spread / Math.max(group.count, 1))) + (Math.random() - 0.5) * 30;
        const isBoss = group.type === 'boss';
        const isShield = group.type === 'shield';
        const isFast = group.type === 'fast';
        drones.push({
          id: 'dr_' + Math.random().toString(36).slice(2, 8),
          type: group.type,
          yaw: isBoss ? 0 : normAngle(baseYaw),
          pitch: isBoss ? 6 : (Math.random() * 18 - 6),
          dist: isBoss ? 0.95 : isFast ? 0.8 + Math.random() * 0.35 : 0.9 + Math.random() * 0.5,
          hp: isBoss ? 480 : isShield ? 115 : isFast ? 55 : 65,
          maxHp: isBoss ? 480 : isShield ? 115 : isFast ? 55 : 65,
          shieldHp: isBoss ? 140 : isShield ? 60 : 0,
          radius: isBoss ? 72 : isShield ? 38 : isFast ? 28 : 34,
          speed: isBoss ? 0.35 : isFast ? 1.55 : isShield ? 0.65 : 0.95,
          phase: Math.random() * Math.PI * 2,
          attackAt: now + 2200 + Math.random() * 2500,
          charging: 0,
          hitTint: 0
        });
      }
    });

    if (callbacks.onWave) callbacks.onWave(idx + 1, waveTitle, Boolean(waveDef.boss));
  }

  function finishSolo(victory) {
    running = false;
    cancelAnimationFrame(rafId);
    stopCamera();
    disableGyro();
    const crateId = victory ? 'crate_apex' : waveIndex >= 2 ? 'crate_tactical' : 'crate_standard';
    const xpEarned = Math.round(90 + score * 0.32 + (victory ? 160 : 0));
    if (callbacks.onFinish) {
      callbacks.onFinish({
        mode: 'solo',
        victory,
        score,
        tags: tagsCount,
        waveReached: waveIndex + (victory ? 1 : 0),
        xpEarned,
        crateId
      });
    }
  }

  function spawnParticles(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2 + Math.random() * 5.5;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 1,
        color,
        r: 2.2 + Math.random() * 3.5
      });
    }
  }

  function addFloater(x, y, text, color) {
    floaters.push({ x, y, text, color, life: 1 });
  }

  function triggerReload() {
    if (reloading || ammo === maxAmmo) return;
    reloading = true;
    reloadEndAt = performance.now() + 1150;
    SHAKA_AUDIO.playReload();
    emitHud();
  }

  function fire() {
    if (!running || reloading) return;
    const now = performance.now();
    const cooldownMs = 1000 / loadout.stats.fireRate;
    if (now - lastShotAt < cooldownMs) return;
    if (ammo <= 0) {
      triggerReload();
      return;
    }

    lastShotAt = now;
    ammo -= 1;
    if (navigator.vibrate) navigator.vibrate(18);
    SHAKA_AUDIO.playLaser(loadout.beam.style);

    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const cx = w / 2;
    const cy = h / 2;
    const muzzleX = w * 0.56;
    const muzzleY = h * 0.84;

    let hitX = cx;
    let hitY = cy;
    let didHit = false;
    let isCrit = false;

    if (mode === 'solo') {
      // Find closest drone under reticle
      let best = null;
      let bestDist = Infinity;
      for (const d of drones) {
        const proj = projectToScreen(d.yaw, d.pitch, w, h);
        if (!proj) continue;
        const r = d.radius / d.dist;
        const dist = Math.hypot(proj.x - cx, proj.y - cy);
        if (dist <= r + 18 && dist < bestDist) {
          bestDist = dist;
          best = { d, proj, r, dist };
        }
      }
      if (best) {
        didHit = true;
        hitX = best.proj.x;
        hitY = best.proj.y;
        isCrit = best.dist < best.r * 0.45;
        let dmg = Math.round(loadout.stats.damage * (isCrit ? 1.45 : 1));
        const dr = best.d;
        if (dr.shieldHp > 0) {
          const absorbed = Math.min(dr.shieldHp, dmg);
          dr.shieldHp -= absorbed;
          dmg -= absorbed;
          addFloater(hitX, hitY - 24, `درع -${absorbed}`, '#00d2df');
        }
        if (dmg > 0) {
          dr.hp -= dmg;
          addFloater(hitX, hitY - (isCrit ? 34 : 18), isCrit ? `ضربة حرجة -${dmg}` : `-${dmg}`, isCrit ? '#eab308' : '#ff6b4a');
        }
        dr.hitTint = 1;
        SHAKA_AUDIO.playHit(isCrit);
        spawnParticles(hitX, hitY, isCrit ? '#eab308' : loadout.beam.color, isCrit ? 16 : 9);

        if (dr.hp <= 0) {
          drones = drones.filter((x) => x.id !== dr.id);
          SHAKA_AUDIO.playExplosion();
          spawnParticles(hitX, hitY, '#ff5a36', dr.type === 'boss' ? 38 : 20);
          combo += 1;
          comboUntil = now + 4500;
          tagsCount += 1;
          const pts = (dr.type === 'boss' ? 500 : dr.type === 'shield' ? 140 : 100) + combo * 15;
          score += pts;
          addFloater(hitX, hitY - 48, `+${pts}`, '#84cc16');
          if (drones.length === 0) {
            setTimeout(() => {
              if (running && mode === 'solo') spawnWave(waveIndex + 1);
            }, 950);
          }
        }
      }
    } else if (mode === 'multiplayer' && mpRoom) {
      const enemies = mpRoom.players.filter(
        (p) => p.id !== myId && p.alive && (mpRoom.mode !== 'teams' || p.team !== getMyTeam())
      );
      let best = null;
      let bestDist = Infinity;
      for (const p of enemies) {
        const proj = projectToScreen(p.yaw, p.pitch, w, h);
        if (!proj) continue;
        const dist = Math.hypot(proj.x - cx, proj.y - cy);
        if (dist <= 62 && dist < bestDist) {
          bestDist = dist;
          best = { p, proj, dist };
        }
      }
      if (best) {
        didHit = true;
        hitX = best.proj.x;
        hitY = best.proj.y;
        isCrit = best.dist < 24;
        const dmg = Math.round(loadout.stats.damage * (isCrit ? 1.35 : 1));
        SHAKA_AUDIO.playHit(isCrit);
        spawnParticles(hitX, hitY, loadout.beam.color, 12);
        addFloater(hitX, hitY - 30, isCrit ? `حرج -${dmg}` : `-${dmg}`, isCrit ? '#eab308' : '#00d2df');
        SHAKA_MP.sendTagHit(best.p.id, dmg, isCrit);
      }
    }

    if (didHit) {
      hitMarkerUntil = now + 180;
      hitMarkerCrit = isCrit;
    }

    beams.push({
      x1: muzzleX, y1: muzzleY,
      x2: hitX, y2: hitY,
      life: 1,
      style: loadout.beam.style,
      color: loadout.beam.color,
      core: loadout.beam.core,
      width: loadout.beam.width
    });

    if (!SHAKA_STORE.state.reducedFlash) {
      hitFlash = 0.28;
      shake = isCrit ? 6 : 3.2;
    } else {
      shake = 1.6;
    }

    if (callbacks.onRecoil) callbacks.onRecoil();
    if (ammo === 0) triggerReload();
    emitHud();
  }

  function getMyTeam() {
    if (!mpRoom) return 'solo';
    return mpRoom.players.find((p) => p.id === myId)?.team || 'solo';
  }

  function emitHud() {
    if (!callbacks.onHud) return;
    callbacks.onHud({
      ammo, maxAmmo, reloading,
      hp, maxHp, shield,
      score, combo, tagsCount,
      wave: waveIndex + 1, waveTitle,
      usingLiveCamera, gyroEnabled,
      mode,
      timeLeftSec: mpRoom ? mpRoom.timeLeftSec : null,
      teamScores: mpRoom ? mpRoom.teamScores : null,
      mpMode: mpRoom ? mpRoom.mode : null
    });
  }

  function drawBackdrop(w, h) {
    if (usingLiveCamera && videoEl.readyState >= 2) {
      const vw = videoEl.videoWidth;
      const vh = videoEl.videoHeight;
      const scale = Math.max(w / vw, h / vh);
      const dw = vw * scale;
      const dh = vh * scale;
      ctx.drawImage(videoEl, (w - dw) / 2, (h - dh) / 2, dw, dh);
      // Soft readability vignette
      ctx.fillStyle = 'rgba(8,14,20,0.22)';
      ctx.fillRect(0, 0, w, h);
    } else if (bgImg && bgImg.complete) {
      // Smooth panoramic illusion mapped to yaw/pitch
      const zoom = 1.35;
      const dw = Math.max(w * zoom, bgImg.width * (h * zoom / bgImg.height));
      const dh = h * zoom;
      const panX = ((yaw / 180) * (dw * 0.28));
      const panY = ((pitch / 35) * (dh * 0.12));
      ctx.drawImage(bgImg, (w - dw) / 2 - panX, (h - dh) / 2 + panY, dw, dh);
      ctx.fillStyle = 'rgba(10,17,24,0.26)';
      ctx.fillRect(0, 0, w, h);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#142230');
      grad.addColorStop(1, '#0c131a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
  }

  function drawDrone(d, proj, now) {
    const r = d.radius / d.dist;
    const x = proj.x;
    const y = proj.y + Math.sin(now / 360 + d.phase) * 7;

    ctx.save();
    ctx.translate(x, y);

    // Shadow aura
    ctx.beginPath();
    ctx.ellipse(0, r * 1.15, r * 0.85, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fill();

    // Telegraph ring when charging shot
    if (d.charging > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, r * (1.5 - d.charging * 0.4), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,90,54,${0.35 + d.charging * 0.55})`;
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Side wings / thrusters
    const primary = d.type === 'boss' ? '#1f2933' : d.type === 'shield' ? '#173844' : '#242f3b';
    const accent = d.type === 'boss' ? '#ff5a36' : d.type === 'fast' ? '#eab308' : d.type === 'shield' ? '#00d2df' : '#ff6f47';

    ctx.fillStyle = primary;
    ctx.strokeStyle = d.hitTint > 0.2 ? '#ffffff' : accent;
    ctx.lineWidth = d.type === 'boss' ? 4 : 2.5;

    ctx.beginPath();
    ctx.roundRect(-r * 1.28, -r * 0.28, r * 2.56, r * 0.56, r * 0.2);
    ctx.fill();
    ctx.stroke();

    // Core sphere
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.fillStyle = d.hitTint > 0.2 ? '#ffdad0' : '#111922';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = accent;
    ctx.stroke();

    // Glowing eye / weak point
    const eyeR = r * (d.type === 'boss' ? 0.34 : 0.28);
    ctx.beginPath();
    ctx.arc(0, 0, eyeR, 0, Math.PI * 2);
    ctx.fillStyle = d.type === 'boss' ? '#ffd166' : accent;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-eyeR * 0.25, -eyeR * 0.25, eyeR * 0.35, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    // Shield hex ring
    if (d.shieldHp > 0) {
      ctx.save();
      ctx.rotate(now / 900 + d.phase);
      ctx.strokeStyle = 'rgba(0, 210, 223, 0.85)';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([r * 0.55, r * 0.25]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.08, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // HP bar
    const bw = Math.max(54, r * 1.6);
    const bh = 6;
    const by = -r - 18;
    ctx.fillStyle = 'rgba(10,16,22,0.75)';
    ctx.fillRect(-bw / 2, by, bw, bh);
    ctx.fillStyle = accent;
    ctx.fillRect(-bw / 2, by, bw * Math.max(0, d.hp / d.maxHp), bh);
    if (d.shieldHp > 0) {
      const smax = d.type === 'boss' ? 140 : 60;
      ctx.fillStyle = '#00d2df';
      ctx.fillRect(-bw / 2, by - 5, bw * Math.max(0, d.shieldHp / smax), 3);
    }
    if (d.type === 'boss') {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px Cairo, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('الزعيم: نواة التيتان', 0, by - 11);
    }
    ctx.restore();
  }

  function drawOpponent(p, proj, now) {
    const isAlly = mpRoom.mode === 'teams' && p.team === getMyTeam();
    const color = isAlly ? '#84cc16' : p.team === 'coral' ? '#ff5a36' : p.team === 'cyan' ? '#00d2df' : '#ff6f47';
    const x = proj.x;
    const y = proj.y + Math.sin(now / 520 + p.name.length) * 4;

    ctx.save();
    ctx.translate(x, y);
    // Holographic AR target ring representing friend in room
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(12,18,26,0.58)';
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.fill();

    // Chest diamond target
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(18, 0);
    ctx.lineTo(0, 18);
    ctx.lineTo(-18, 0);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.82;
    ctx.fill();
    ctx.globalAlpha = 1;

    // Name tag + HP
    ctx.font = 'bold 13px Cairo, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(p.name, 0, -56);

    ctx.fillStyle = 'rgba(10,16,22,0.78)';
    ctx.fillRect(-38, 52, 76, 7);
    ctx.fillStyle = color;
    ctx.fillRect(-38, 52, 76 * Math.max(0, p.hp / p.maxHp), 7);
    if (p.shield > 0) {
      ctx.fillStyle = '#7ae7f0';
      ctx.fillRect(-38, 47, 76 * Math.max(0, p.shield / 50), 3);
    }
    ctx.restore();
  }

  function drawBeams() {
    beams.forEach((b) => {
      ctx.save();
      ctx.globalAlpha = b.life;
      ctx.lineCap = 'round';

      if (b.style === 'helix') {
        const steps = 18;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.width;
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const px = b.x1 + (b.x2 - b.x1) * t + Math.sin(t * Math.PI * 5 + (1 - b.life) * 14) * 10 * (1 - Math.abs(t - 0.5) * 1.4);
          const py = b.y1 + (b.y2 - b.y1) * t;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      } else {
        if (b.style === 'dashed') ctx.setLineDash([18, 12]);
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.width * (b.style === 'pulse' ? (1 + b.life * 0.5) : 1.15);
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
      }

      ctx.setLineDash([]);
      ctx.strokeStyle = b.core;
      ctx.lineWidth = Math.max(2, b.width * 0.4);
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.restore();
    });
  }

  function drawCompass(w) {
    const cx = w / 2;
    const cw = Math.min(300, w - 32);
    const cy = 22;

    ctx.save();
    ctx.fillStyle = 'rgba(12, 19, 27, 0.58)';
    ctx.beginPath();
    ctx.roundRect(cx - cw / 2, cy - 12, cw, 24, 12);
    ctx.fill();

    // Draw target blips across -180..180
    const list = mode === 'solo'
      ? drones.map((d) => ({ yaw: d.yaw, color: d.type === 'boss' ? '#eab308' : '#ff5a36', boss: d.type === 'boss' }))
      : (mpRoom?.players || [])
          .filter((p) => p.id !== myId && p.alive)
          .map((p) => ({
            yaw: p.yaw,
            color: (mpRoom.mode === 'teams' && p.team === getMyTeam()) ? '#84cc16' : '#ff5a36',
            boss: false
          }));

    list.forEach((item) => {
      const dy = normAngle(item.yaw - yaw);
      const clamped = Math.max(-90, Math.min(90, dy));
      const bx = cx + (clamped / 90) * (cw / 2 - 14);
      ctx.beginPath();
      ctx.arc(bx, cy, item.boss ? 6 : 4.2, 0, Math.PI * 2);
      ctx.fillStyle = item.color;
      ctx.fill();
    });

    // Center tick
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 9);
    ctx.lineTo(cx, cy + 9);
    ctx.stroke();
    ctx.restore();
  }

  function drawReticle(w, h, now) {
    const cx = w / 2;
    const cy = h / 2;
    const acc = loadout.beam.color;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = now < hitMarkerUntil ? (hitMarkerCrit ? '#eab308' : '#ffffff') : acc;
    ctx.lineWidth = 2.2;

    // Corner brackets
    const r = 18;
    const l = 7;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.moveTo(sx * r, sy * (r - l));
      ctx.lineTo(sx * r, sy * r);
      ctx.lineTo(sx * (r - l), sy * r);
      ctx.stroke();
    });

    // Center dot
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    // Hit X marker
    if (now < hitMarkerUntil) {
      ctx.strokeStyle = hitMarkerCrit ? '#eab308' : '#ff5a36';
      ctx.lineWidth = 2.8;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.moveTo(sx * 6, sy * 6);
        ctx.lineTo(sx * 14, sy * 14);
        ctx.stroke();
      });
    }
    ctx.restore();
  }

  function frame(now) {
    if (!running) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (reloading && now >= reloadEndAt) {
      reloading = false;
      ammo = maxAmmo;
      emitHud();
    }
    if (combo > 0 && now > comboUntil) {
      combo = 0;
    }

    // Periodic multiplayer orientation sync
    if (mode === 'multiplayer' && now - orientSyncAt > 180) {
      orientSyncAt = now;
      SHAKA_MP.sendOrientation(yaw, pitch);
    }

    ctx.save();
    if (shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * shake * 2, (Math.random() - 0.5) * shake * 2);
      shake *= 0.8;
    }

    drawBackdrop(w, h);

    // Update & render targets
    if (mode === 'solo') {
      drones.forEach((d) => {
        d.yaw = normAngle(d.yaw + Math.sin(now / 1100 + d.phase) * d.speed * 0.6);
        d.pitch = Math.max(-18, Math.min(24, d.pitch + Math.cos(now / 1400 + d.phase) * 0.14));
        if (d.hitTint > 0) d.hitTint = Math.max(0, d.hitTint - 0.08);

        if (now >= d.attackAt - 900) {
          d.charging = Math.min(1, (now - (d.attackAt - 900)) / 900);
        } else {
          d.charging = 0;
        }
        if (now >= d.attackAt) {
          d.attackAt = now + (d.type === 'boss' ? 2800 : 3800) + Math.random() * 1800;
          d.charging = 0;
          const dmg = d.type === 'boss' ? 18 : d.type === 'fast' ? 11 : 9;
          let rem = dmg;
          if (shield > 0) {
            const abs = Math.min(shield, rem);
            shield -= abs;
            rem -= abs;
          }
          if (rem > 0) hp = Math.max(0, hp - rem);
          damageFlash = SHAKA_STORE.state.reducedFlash ? 0.18 : 0.42;
          shake = SHAKA_STORE.state.reducedFlash ? 2 : 7;
          SHAKA_AUDIO.playDamage();
          if (navigator.vibrate) navigator.vibrate([35, 25, 35]);
          emitHud();
          if (hp <= 0) {
            finishSolo(false);
            return;
          }
        }

        const proj = projectToScreen(d.yaw, d.pitch, w, h);
        if (proj) drawDrone(d, proj, now);
      });
    } else if (mode === 'multiplayer' && mpRoom) {
      const me = mpRoom.players.find((p) => p.id === myId);
      if (me) {
        hp = me.hp;
        shield = me.shield;
        score = me.score;
        tagsCount = me.tags;
      }
      mpRoom.players
        .filter((p) => p.id !== myId && p.alive)
        .forEach((p) => {
          const proj = projectToScreen(p.yaw, p.pitch, w, h);
          if (proj) drawOpponent(p, proj, now);
        });
    }

    drawBeams();

    // Update particles
    particles = particles.filter((pt) => {
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.life -= 0.045;
      if (pt.life <= 0) return false;
      ctx.globalAlpha = pt.life;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      return true;
    });

    // Floating damage numbers
    floaters = floaters.filter((f) => {
      f.y -= 1.05;
      f.life -= 0.024;
      if (f.life <= 0) return false;
      ctx.globalAlpha = f.life;
      ctx.font = 'bold 16px Cairo, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.globalAlpha = 1;
      return true;
    });

    ctx.restore();

    // Screen flashes
    if (hitFlash > 0.01) {
      ctx.fillStyle = `rgba(255,255,255,${hitFlash})`;
      ctx.fillRect(0, 0, w, h);
      hitFlash *= 0.72;
    }
    if (damageFlash > 0.01) {
      ctx.fillStyle = `rgba(255,60,40,${damageFlash})`;
      ctx.fillRect(0, 0, w, h);
      damageFlash *= 0.8;
    }

    // Fade beams
    beams = beams.filter((b) => {
      b.life -= 0.14;
      return b.life > 0;
    });

    drawCompass(w);
    drawReticle(w, h, now);

    rafId = requestAnimationFrame(frame);
  }

  function bindPointer() {
    canvas.addEventListener('pointerdown', (e) => {
      isDragging = true;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
    });
    window.addEventListener('pointermove', (e) => {
      if (!isDragging || !running) return;
      const dx = e.clientX - lastPtrX;
      const dy = e.clientY - lastPtrY;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      // Smooth manual aim override alongside gyro
      yaw = normAngle(yaw - dx * 0.24);
      pitch = Math.max(-32, Math.min(32, pitch - dy * 0.18));
    });
    window.addEventListener('pointerup', () => {
      isDragging = false;
    });
  }

  async function start(opts) {
    canvas = document.getElementById('ar-canvas');
    videoEl = document.getElementById('ar-video');
    ctx = canvas.getContext('2d');
    if (!bgImg) {
      bgImg = new Image();
      bgImg.src = '/assets/arena-bg.jpg';
    }
    if (!canvas.dataset.bound) {
      bindPointer();
      canvas.dataset.bound = '1';
    }

    mode = opts.mode || 'solo';
    callbacks = opts.callbacks || {};
    loadout = SHAKA_STORE.getCurrentLoadout();
    maxAmmo = loadout.stats.energy;
    ammo = maxAmmo;
    reloading = false;
    hp = 100;
    maxHp = 100;
    shield = 50;
    score = 0;
    combo = 0;
    tagsCount = 0;
    yaw = 0;
    pitch = 0;
    beams = [];
    particles = [];
    floaters = [];
    drones = [];
    mpRoom = opts.room || null;
    myId = opts.playerId || null;

    await initCamera(SHAKA_STORE.state.useCamera);
    running = true;
    emitHud();
    if (mode === 'solo') {
      spawnWave(0);
    }
    rafId = requestAnimationFrame(frame);
  }

  function updateRoom(room) {
    mpRoom = room;
    emitHud();
  }

  function stop() {
    running = false;
    cancelAnimationFrame(rafId);
    stopCamera();
    disableGyro();
  }

  window.SHAKA_ENGINE = {
    start,
    stop,
    fire,
    reload: triggerReload,
    enableGyro,
    updateRoom,
    toggleCamera: async () => {
      SHAKA_STORE.state.useCamera = !SHAKA_STORE.state.useCamera;
      SHAKA_STORE.save();
      await initCamera(SHAKA_STORE.state.useCamera);
      emitHud();
      return usingLiveCamera;
    },
    recenter: () => {
      gyroOffsetYaw = null;
      yaw = 0;
      pitch = 0;
    }
  };
})();
