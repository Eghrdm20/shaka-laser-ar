/* Procedural modular SVG renderer for weapons, parts, finishes, and charms */
(function () {
  function renderBlasterSVG(loadout, options = {}) {
    const {
      weapon = SHAKA_DATA.weapons[0],
      parts = {},
      finish = SHAKA_DATA.cosmetics[0],
      charm = SHAKA_DATA.cosmetics.find((c) => c.slot === 'charm'),
      beam = SHAKA_DATA.cosmetics.find((c) => c.slot === 'beam')
    } = loadout;

    const uid = options.id || ('bl_' + Math.random().toString(36).slice(2, 7));
    const p1 = finish?.primary || '#cad5e0';
    const p2 = finish?.secondary || '#3c4856';
    const acc = beam?.color || finish?.accent || '#00d2df';
    const emitStyle = parts.emitter?.style || 'std';
    const lensStyle = parts.lens?.style || 'std';
    const gripStyle = parts.grip?.style || 'std';
    const cellStyle = parts.cell?.style || 'std';
    const laserStyle = parts.laser?.style || 'std';

    const bodyScaleX = weapon.id === 'nova_pistol' ? 0.78 : weapon.id === 'titan_rail' ? 1.08 : 1;
    const bodyHeight = weapon.id === 'titan_rail' ? 68 : weapon.id === 'nova_pistol' ? 46 : 56;
    const bodyY = 104 - bodyHeight / 2;

    const emitterSVG = {
      std: `<rect x="330" y="88" width="54" height="32" rx="5" fill="url(#${uid}_sec)" stroke="${acc}" stroke-width="1.5"/>
            <rect x="382" y="96" width="12" height="16" rx="2" fill="${acc}"/>`,
      dual: `<rect x="330" y="80" width="60" height="18" rx="4" fill="url(#${uid}_sec)"/>
             <rect x="330" y="108" width="60" height="18" rx="4" fill="url(#${uid}_sec)"/>
             <rect x="388" y="84" width="10" height="10" rx="2" fill="${acc}"/>
             <rect x="388" y="112" width="10" height="10" rx="2" fill="${acc}"/>`,
      vortex: `<path d="M330 82 L392 90 L392 118 L330 126 Z" fill="url(#${uid}_sec)" stroke="${acc}" stroke-width="1.5"/>
               <line x1="348" y1="86" x2="348" y2="122" stroke="${acc}" stroke-width="3"/>
               <line x1="368" y1="88" x2="368" y2="120" stroke="${acc}" stroke-width="3"/>`,
      apex: `<polygon points="330,78 408,94 408,114 330,130" fill="url(#${uid}_sec)" stroke="${acc}" stroke-width="2"/>
             <circle cx="386" cy="104" r="10" fill="${acc}" opacity="0.9"/>
             <circle cx="386" cy="104" r="4" fill="#ffffff"/>`
    }[emitStyle] || '';

    const lensSVG = {
      std: `<rect x="190" y="${bodyY - 18}" width="44" height="18" rx="4" fill="url(#${uid}_sec)"/>
            <rect x="200" y="${bodyY - 26}" width="24" height="8" rx="2" fill="${acc}"/>`,
      optic: `<rect x="180" y="${bodyY - 22}" width="66" height="22" rx="6" fill="url(#${uid}_sec)"/>
              <circle cx="213" cy="${bodyY - 11}" r="7" fill="${acc}" opacity="0.85"/>`,
      prism: `<polygon points="178,${bodyY} 194,${bodyY - 30} 244,${bodyY - 30} 254,${bodyY}" fill="url(#${uid}_sec)" stroke="${acc}" stroke-width="1.5"/>
              <line x1="196" y1="${bodyY - 15}" x2="240" y2="${bodyY - 15}" stroke="${acc}" stroke-width="3"/>`,
      sun: `<rect x="172" y="${bodyY - 28}" width="84" height="28" rx="8" fill="url(#${uid}_sec)" stroke="${acc}" stroke-width="2"/>
            <ellipse cx="214" cy="${bodyY - 14}" rx="18" ry="8" fill="${acc}"/>
            <ellipse cx="214" cy="${bodyY - 14}" rx="8" ry="3.5" fill="#fff"/>`
    }[lensStyle] || '';

    const gripSVG = {
      std: `<path d="M138 ${bodyY + bodyHeight - 4} L118 198 L164 198 L178 ${bodyY + bodyHeight - 4} Z" fill="url(#${uid}_sec)"/>`,
      tact: `<path d="M136 ${bodyY + bodyHeight - 4} L112 204 L162 204 L178 ${bodyY + bodyHeight - 4} Z" fill="url(#${uid}_sec)"/>
             <line x1="126" y1="154" x2="162" y2="154" stroke="${acc}" stroke-width="2"/>
             <line x1="122" y1="170" x2="158" y2="170" stroke="${acc}" stroke-width="2"/>`,
      carbon: `<path d="M136 ${bodyY + bodyHeight - 4} L108 206 L158 206 L176 ${bodyY + bodyHeight - 4} Z" fill="#182028" stroke="${acc}" stroke-width="1.5"/>
               <rect x="262" y="${bodyY + bodyHeight - 2}" width="20" height="40" rx="5" transform="rotate(-12 262 140)" fill="url(#${uid}_sec)"/>`,
      aero: `<path d="M134 ${bodyY + bodyHeight - 4} L104 206 L160 206 L176 ${bodyY + bodyHeight - 4} Z" fill="url(#${uid}_pri)" stroke="${acc}" stroke-width="1.8"/>
             <path d="M254 ${bodyY + bodyHeight - 2} L276 172 L294 172 L280 ${bodyY + bodyHeight - 2} Z" fill="url(#${uid}_sec)"/>`
    }[gripStyle] || '';

    const cellSVG = {
      std: `<rect x="210" y="${bodyY + 12}" width="46" height="22" rx="6" fill="#0f1720" stroke="${acc}" stroke-width="1.6"/>
            <rect x="216" y="${bodyY + 18}" width="34" height="10" rx="3" fill="${acc}" opacity="0.8"/>`,
      ion: `<rect x="206" y="${bodyY + 10}" width="54" height="26" rx="8" fill="#0f1720" stroke="${acc}" stroke-width="2"/>
            <rect x="212" y="${bodyY + 16}" width="12" height="14" rx="2" fill="${acc}"/>
            <rect x="228" y="${bodyY + 16}" width="12" height="14" rx="2" fill="${acc}"/>
            <rect x="244" y="${bodyY + 16}" width="10" height="14" rx="2" fill="${acc}" opacity="0.65"/>`,
      plasma: `<rect x="200" y="${bodyY + 6}" width="64" height="32" rx="10" fill="#0a121a" stroke="${acc}" stroke-width="2"/>
               <rect x="208" y="${bodyY + 14}" width="48" height="16" rx="6" fill="${acc}"/>
               <line x1="208" y1="${bodyY + 22}" x2="256" y2="${bodyY + 22}" stroke="#fff" stroke-width="2" opacity="0.7"/>`,
      nova: `<circle cx="232" cy="${bodyY + 26}" r="22" fill="#0c1520" stroke="${acc}" stroke-width="2.5"/>
             <circle cx="232" cy="${bodyY + 26}" r="12" fill="${acc}"/>
             <circle cx="232" cy="${bodyY + 26}" r="5" fill="#fff"/>`
    }[cellStyle] || '';

    const laserStrip = {
      std: `<line x1="115" y1="104" x2="192" y2="104" stroke="${acc}" stroke-width="3" opacity="0.7"/>`,
      pulse: `<line x1="108" y1="104" x2="194" y2="104" stroke="${acc}" stroke-width="5" stroke-dasharray="10 6"/>`,
      overdrive: `<rect x="108" y="96" width="84" height="16" rx="4" fill="${acc}" opacity="0.85"/>
                  <line x1="112" y1="104" x2="188" y2="104" stroke="#fff" stroke-width="2"/>`,
      quantum: `<path d="M106 104 Q128 88 150 104 T194 104" fill="none" stroke="${acc}" stroke-width="4.5"/>`
    }[laserStyle] || '';

    const charmSVG = charm && charm.id !== 'chm_none'
      ? `<g class="blaster-charm" transform="translate(110, 126)">
           <line x1="0" y1="0" x2="0" y2="26" stroke="${charm.color || acc}" stroke-width="2"/>
           <circle cx="0" cy="34" r="14" fill="#121b24" stroke="${charm.color || acc}" stroke-width="2"/>
           <text x="0" y="39" text-anchor="middle" font-size="14">${charm.icon}</text>
         </g>`
      : '';

    const stockSVG = weapon.id === 'nova_pistol'
      ? ''
      : `<path d="M54 88 L108 82 L108 126 L68 134 L54 118 Z" fill="url(#${uid}_sec)"/>`;

    return `
      <svg viewBox="0 0 430 225" class="blaster-svg" role="img" aria-label="${weapon.name}">
        <defs>
          <linearGradient id="${uid}_pri" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${p1}"/>
            <stop offset="100%" stop-color="${p2}"/>
          </linearGradient>
          <linearGradient id="${uid}_sec" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="${p2}"/>
            <stop offset="100%" stop-color="#111922"/>
          </linearGradient>
          <filter id="${uid}_glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="4" result="blur"/>
            <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>

        <g transform="translate(215 110) scale(${bodyScaleX} 1) translate(-215 -110)">
          ${stockSVG}
          ${gripSVG}
          <!-- Main chassis -->
          <rect x="96" y="${bodyY}" width="242" height="${bodyHeight}" rx="12" fill="url(#${uid}_pri)" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
          <path d="M108 ${bodyY + 8} H322" stroke="rgba(255,255,255,0.25)" stroke-width="1.5"/>
          <!-- Laser channel -->
          <g filter="url(#${uid}_glow)">
            ${laserStrip}
          </g>
          ${cellSVG}
          ${lensSVG}
          ${emitterSVG}
          ${charmSVG}
        </g>
      </svg>
    `;
  }

  window.SHAKA_BLASTER = { renderBlasterSVG };
})();
