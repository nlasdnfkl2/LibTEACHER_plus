/* LibTEACHER+ 공통 인터랙션 (커스텀 커서 자동 생성 · 빛 블러 · 이스터에그 · 상단 QR 공유) */
(function initLibCommon() {
  if (window.__libCommonInitialized) return;
  window.__libCommonInitialized = true;

  function ensureCursorAndEffects() {
    if (!document.querySelector('.lib-grid-bg')) {
      const gridBg = document.createElement('div');
      gridBg.className = 'lib-grid-bg';
      gridBg.setAttribute('aria-hidden', 'true');
      document.body.prepend(gridBg);
    }

    if (!document.querySelector('.cursor-glow')) {
      const glow = document.createElement('div');
      glow.className = 'cursor-glow';
      glow.setAttribute('aria-hidden', 'true');
      document.body.prepend(glow);
    }

    let cursor = document.querySelector('.custom-cursor');
    if (!cursor) {
      cursor = document.createElement('div');
      cursor.className = 'custom-cursor';
      cursor.setAttribute('aria-hidden', 'true');
      document.body.appendChild(cursor);
    }

    let ring = document.querySelector('.custom-cursor-ring');
    if (!ring) {
      ring = document.createElement('div');
      ring.className = 'custom-cursor-ring';
      ring.setAttribute('aria-hidden', 'true');
      document.body.appendChild(ring);
    }

    return { cursor, ring };
  }

  function setupPointerEffects() {
    const prefersFinePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
    if (!prefersFinePointer) {
      // 터치 환경에서는 배경 그리드만 보장하고 커서 애니메이션 루프는 생략
      if (!document.querySelector('.lib-grid-bg')) {
        const gridBg = document.createElement('div');
        gridBg.className = 'lib-grid-bg';
        gridBg.setAttribute('aria-hidden', 'true');
        document.body.prepend(gridBg);
      }
      return;
    }

    document.body.classList.add('lib-common-ready');
    const { cursor, ring } = ensureCursorAndEffects();
    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let ringX = targetX;
    let ringY = targetY;

    window.addEventListener('pointermove', (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
      document.documentElement.style.setProperty('--mouse-x', `${targetX}px`);
      document.documentElement.style.setProperty('--mouse-y', `${targetY}px`);
      if (cursor) {
        cursor.style.left = `${targetX}px`;
        cursor.style.top = `${targetY}px`;
      }
    }, { passive: true });

    function animateRing() {
      ringX += (targetX - ringX) * 0.18;
      ringY += (targetY - ringY) * 0.18;
      if (ring) {
        ring.style.left = `${ringX}px`;
        ring.style.top = `${ringY}px`;
      }
      requestAnimationFrame(animateRing);
    }
    requestAnimationFrame(animateRing);

    const hoverSelector = [
      'a',
      'button',
      'input',
      'select',
      'textarea',
      'label',
      '.btn',
      '.preset-chip',
      '.copyleft-badge',
      '.dropzone',
      '.lib-select-trigger',
      '.lib-select-option',
      '.lib-qr-share-btn',
      '.lib-qr-close-btn'
    ].join(', ');

    document.addEventListener('pointerover', (e) => {
      if (e.target && e.target.closest(hoverSelector)) {
        document.body.classList.add('is-hovering');
      }
    });

    document.addEventListener('pointerout', (e) => {
      if (e.target && e.target.closest(hoverSelector)) {
        if (e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest(hoverSelector)) {
          return;
        }
        document.body.classList.remove('is-hovering');
      }
    });

    const clearClicking = () => document.body.classList.remove('is-clicking');
    window.addEventListener('pointerdown', () => document.body.classList.add('is-clicking'));
    window.addEventListener('pointerup', clearClicking);
    window.addEventListener('pointercancel', clearClicking);
    window.addEventListener('blur', clearClicking);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupPointerEffects);
  } else {
    setupPointerEffects();
  }

  // 이스터에그 ('frog' 입력 또는 카피레프트 배지 5회 클릭)
  let keyBuffer = '';
  let toastTimer = null;
  let badgeClicks = 0;

  window.triggerFrogEasterEgg = function triggerFrogEasterEgg() {
    const badge = document.getElementById('copyleftBadge');
    const toast = document.getElementById('frogToast');
    badge?.classList.add('unlocked');
    if (!toast) return;
    toast.style.display = 'block';
    requestAnimationFrame(() => {
      toast.classList.add('show');
    });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, 4200);
  };

  function bindEasterEgg() {
    const copyleftBadge = document.getElementById('copyleftBadge');
    if (copyleftBadge && !copyleftBadge.dataset.frogBound) {
      copyleftBadge.dataset.frogBound = 'true';
      copyleftBadge.addEventListener('click', () => {
        badgeClicks += 1;
        if (badgeClicks >= 5) {
          badgeClicks = 0;
          window.triggerFrogEasterEgg();
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindEasterEgg);
  } else {
    bindEasterEgg();
  }

  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const target = e.target;
    const tag = (target && target.tagName) ? target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) return;
    if (!e.key || e.key.length !== 1) return;

    keyBuffer = (keyBuffer + e.key.toLowerCase()).slice(-6);
    if (keyBuffer.endsWith('frog')) {
      keyBuffer = '';
      window.triggerFrogEasterEgg();
    }
  });
})();


/* 상단 QR코드 공유 버튼 및 블러 팝업 */
(function initTopQrShare() {
  if (window.__libTopQrInitialized) return;
  window.__libTopQrInitialized = true;

  const QRGenerator = (function () {
    const EXP = new Uint8Array(256);
    const LOG = new Uint8Array(256);
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

    function gfMul(a, b) {
      return a === 0 || b === 0 ? 0 : EXP[(LOG[a] + LOG[b]) % 255];
    }
    function polyMul(p, q) {
      const res = new Uint8Array(p.length + q.length - 1);
      for (let i = 0; i < p.length; i++) {
        for (let j = 0; j < q.length; j++) {
          res[i + j] ^= gfMul(p[i], q[j]);
        }
      }
      return res;
    }
    function rsGenerator(ecLen) {
      let g = new Uint8Array([1]);
      for (let i = 0; i < ecLen; i++) {
        g = polyMul(g, new Uint8Array([1, EXP[i]]));
      }
      return g;
    }
    function rsEncode(data, ecLen) {
      const gen = rsGenerator(ecLen);
      const out = new Uint8Array(data.length + ecLen);
      out.set(data);
      for (let i = 0; i < data.length; i++) {
        const factor = out[i];
        if (factor !== 0) {
          for (let j = 0; j < gen.length; j++) {
            out[i + j] ^= gfMul(gen[j], factor);
          }
        }
      }
      return out.slice(data.length);
    }

    // [version, totalCw, ecCwPerBlock, blocks, alignmentCoords]
    const SPECS = [
      null,
      [1, 26, 7, 1, []],
      [2, 44, 10, 1, [6, 18]],
      [3, 70, 15, 1, [6, 22]],
      [4, 100, 20, 1, [6, 26]],
      [5, 134, 26, 1, [6, 30]],
      [6, 172, 18, 2, [6, 34]],
      [7, 196, 20, 2, [6, 22, 38]],
      [8, 242, 24, 2, [6, 24, 42]],
      [9, 292, 30, 2, [6, 26, 46]],
      [10, 346, 18, 4, [6, 28, 50]]
    ];

    function buildMatrix(text) {
      const utf8 = new TextEncoder().encode(text);
      let chosen = null;
      for (let v = 1; v < SPECS.length; v++) {
        const [, totalCw, ecCw, blocks, alignCoords] = SPECS[v];
        const dataCw = totalCw - ecCw * blocks;
        const bitCap = dataCw * 8;
        const countBits = v <= 9 ? 8 : 16;
        const neededBits = 4 + countBits + utf8.length * 8;
        if (neededBits <= bitCap) {
          chosen = { v, totalCw, ecCw, blocks, dataCw, countBits, alignCoords };
          break;
        }
      }
      if (!chosen) return null;

      const bits = [];
      function pushBits(val, len) {
        for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
      }
      pushBits(0b0100, 4);
      pushBits(utf8.length, chosen.countBits);
      for (const b of utf8) pushBits(b, 8);

      const maxBits = chosen.dataCw * 8;
      const termLen = Math.min(4, maxBits - bits.length);
      pushBits(0, termLen);
      while (bits.length % 8 !== 0) bits.push(0);
      const padBytes = [0xec, 0x11];
      let pIdx = 0;
      while (bits.length < maxBits) {
        pushBits(padBytes[pIdx % 2], 8);
        pIdx++;
      }

      const dataBytes = new Uint8Array(chosen.dataCw);
      for (let i = 0; i < chosen.dataCw; i++) {
        let byte = 0;
        for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i * 8 + j];
        dataBytes[i] = byte;
      }

      const blockLen = Math.floor(chosen.dataCw / chosen.blocks);
      const extraBlocks = chosen.dataCw % chosen.blocks;
      const dataBlocks = [];
      const ecBlocks = [];
      let cursor = 0;
      for (let b = 0; b < chosen.blocks; b++) {
        const len = blockLen + (b >= chosen.blocks - extraBlocks ? 1 : 0);
        const slice = dataBytes.slice(cursor, cursor + len);
        cursor += len;
        dataBlocks.push(slice);
        ecBlocks.push(rsEncode(slice, chosen.ecCw));
      }

      const interleaved = [];
      const maxLen = Math.max(...dataBlocks.map(d => d.length));
      for (let i = 0; i < maxLen; i++) {
        for (const d of dataBlocks) if (i < d.length) interleaved.push(d[i]);
      }
      for (let i = 0; i < chosen.ecCw; i++) {
        for (const ec of ecBlocks) interleaved.push(ec[i]);
      }

      const size = chosen.v * 4 + 17;
      const grid = Array.from({ length: size }, () => new Int8Array(size));
      const reserved = Array.from({ length: size }, () => new Uint8Array(size));

      function placeFinder(r0, c0) {
        for (let r = -1; r <= 7; r++) {
          for (let c = -1; c <= 7; c++) {
            const rr = r0 + r, cc = c0 + c;
            if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
            const inBox = r >= 0 && r <= 6 && c >= 0 && c <= 6;
            const border = r === 0 || r === 6 || c === 0 || c === 6;
            const center = r >= 2 && r <= 4 && c >= 2 && c <= 4;
            grid[rr][cc] = (inBox && (border || center)) ? 1 : -1;
            reserved[rr][cc] = 1;
          }
        }
      }
      placeFinder(0, 0);
      placeFinder(0, size - 7);
      placeFinder(size - 7, 0);

      // 버전 2 이상 필수 5x5 얼라인먼트 패턴 배치
      const coords = chosen.alignCoords;
      if (coords.length > 0) {
        const lastIdx = coords.length - 1;
        for (let rIdx = 0; rIdx <= lastIdx; rIdx++) {
          for (let cIdx = 0; cIdx <= lastIdx; cIdx++) {
            const isFinderCorner =
              (rIdx === 0 && cIdx === 0) ||
              (rIdx === 0 && cIdx === lastIdx) ||
              (rIdx === lastIdx && cIdx === 0);
            if (isFinderCorner) continue;

            const cr = coords[rIdx];
            const cc = coords[cIdx];
            for (let dr = -2; dr <= 2; dr++) {
              for (let dc = -2; dc <= 2; dc++) {
                const rr = cr + dr;
                const cc2 = cc + dc;
                const isDark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
                grid[rr][cc2] = isDark ? 1 : -1;
                reserved[rr][cc2] = 1;
              }
            }
          }
        }
      }

      for (let i = 8; i < size - 8; i++) {
        const val = i % 2 === 0 ? 1 : -1;
        if (!reserved[6][i]) { grid[6][i] = val; reserved[6][i] = 1; }
        if (!reserved[i][6]) { grid[i][6] = val; reserved[i][6] = 1; }
      }
      grid[size - 8][8] = 1;
      reserved[size - 8][8] = 1;

      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          if (r < size && c < size) reserved[r][c] = 1;
        }
      }
      for (let i = 0; i < 8; i++) {
        reserved[i][size - 1 - i] = 1;
        reserved[size - 1 - i][i] = 1;
      }

      let bitCursor = 0;
      const totalBits = interleaved.length * 8;
      let dir = -1;
      for (let col = size - 1; col > 0; col -= 2) {
        if (col === 6) col--;
        for (let step = 0; step < size; step++) {
          const r = dir === -1 ? size - 1 - step : step;
          for (const c of [col, col - 1]) {
            if (!reserved[r][c]) {
              let bit = 0;
              if (bitCursor < totalBits) {
                const byteIdx = bitCursor >>> 3;
                const bitIdx = 7 - (bitCursor & 7);
                bit = (interleaved[byteIdx] >>> bitIdx) & 1;
                bitCursor++;
              }
              grid[r][c] = bit ? 1 : -1;
            }
          }
        }
        dir = -dir;
      }

      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!reserved[r][c] && (r + c) % 2 === 0) {
            grid[r][c] = grid[r][c] === 1 ? -1 : 1;
          }
        }
      }

      const fmtVal = 0b01000;
      let rem = fmtVal << 10;
      const poly = 0b10100110111;
      for (let i = 14; i >= 10; i--) {
        if ((rem >>> i) & 1) rem ^= poly << (i - 10);
      }
      const fmtBits = ((fmtVal << 10) | rem) ^ 0b101010000010010;
      const coordsA = [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
      for (let i = 0; i < 15; i++) {
        const bit = (fmtBits >>> (14 - i)) & 1;
        const [r, c] = coordsA[i];
        grid[r][c] = bit ? 1 : -1;
      }
      for (let i = 0; i < 7; i++) {
        const bit = (fmtBits >>> (14 - i)) & 1;
        grid[size - 1 - i][8] = bit ? 1 : -1;
      }
      for (let i = 7; i < 15; i++) {
        const bit = (fmtBits >>> (14 - i)) & 1;
        grid[8][size - 15 + i] = bit ? 1 : -1;
      }

      return { size, grid };
    }

    function renderToElement(container, text, pxSize = 216) {
      container.innerHTML = '';
      const res = buildMatrix(text);
      if (!res) {
        container.textContent = '현재 페이지 주소가 길어 QR코드를 생성할 수 없습니다.';
        return;
      }
      const canvas = document.createElement('canvas');
      const quiet = 4;
      const totalCells = res.size + quiet * 2;
      const scale = Math.max(2, Math.floor(pxSize / totalCells));
      canvas.width = totalCells * scale;
      canvas.height = totalCells * scale;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#111111';
      for (let r = 0; r < res.size; r++) {
        for (let c = 0; c < res.size; c++) {
          if (res.grid[r][c] === 1) {
            ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
          }
        }
      }
      container.appendChild(canvas);
    }

    return { renderToElement };
  })();

  function injectStyles() {
    if (document.getElementById('libCommonQrStyle')) return;
    const style = document.createElement('style');
    style.id = 'libCommonQrStyle';
    style.textContent = `
      .lib-qr-share-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 36px;
        height: 36px;
        padding: 0;
        background: #ffffff;
        color: #111111;
        border: 2px solid #111111;
        box-shadow: 3px 3px 0 #111111;
        cursor: pointer;
        flex-shrink: 0;
        transition: transform 0.12s ease, box-shadow 0.12s ease, background 0.12s ease;
      }
      .lib-qr-share-btn:hover {
        background: #ffe666;
        transform: translate(-1px, -1px);
        box-shadow: 4px 4px 0 #111111;
      }
      .lib-qr-share-btn.is-floating {
        position: fixed;
        top: 16px;
        right: 16px;
        z-index: 9980;
      }
      .lib-qr-backdrop {
        position: fixed;
        inset: 0;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 20px;
        background: rgba(17, 17, 17, 0.36);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        z-index: 9995;
      }
      .lib-qr-backdrop.is-open {
        display: flex;
      }
      .lib-qr-card {
        width: 100%;
        max-width: 340px;
        background: #ffffff;
        border: 3px solid #111111;
        box-shadow: 8px 8px 0 #111111;
        overflow: hidden;
      }
      .lib-qr-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 10px 14px;
        background: #7ce7ff;
        border-bottom: 3px solid #111111;
      }
      .lib-qr-close-btn {
        width: 28px;
        height: 28px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: #ffffff;
        color: #111111;
        border: 2px solid #111111;
        box-shadow: 2px 2px 0 #111111;
        font-family: inherit;
        font-size: 0.9rem;
        font-weight: 900;
        cursor: pointer;
      }
      .lib-qr-close-btn:hover {
        background: #111111;
        color: #ffffff;
      }
      .lib-qr-body {
        padding: 18px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
      }
      .lib-qr-canvas-box {
        padding: 10px;
        background: #ffffff;
        border: 2px solid #111111;
        box-shadow: 4px 4px 0 #111111;
      }
      .lib-qr-url {
        width: 100%;
        padding: 6px 8px;
        background: #f8f6f0;
        border: 2px solid #111111;
        font-size: 0.72rem;
        font-weight: 800;
        color: #222222;
        text-align: center;
        word-break: break-all;
      }
      .lib-qr-copy-btn {
        width: 100%;
        padding: 7px 10px;
        background: #ffe666;
        color: #111111;
        border: 2px solid #111111;
        box-shadow: 3px 3px 0 #111111;
        font-family: inherit;
        font-size: 0.8rem;
        font-weight: 900;
        cursor: pointer;
      }
      .lib-qr-copy-btn:hover {
        background: #7ce7ff;
      }
      @media print {
        .lib-qr-share-btn, .lib-qr-backdrop { display: none !important; }
      }
    `;
    document.head.appendChild(style);
  }

  function createQrIconSvg() {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '18');
    svg.setAttribute('height', '18');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2.2');
    svg.setAttribute('stroke-linecap', 'square');
    svg.setAttribute('stroke-linejoin', 'miter');
    svg.setAttribute('aria-hidden', 'true');

    const rects = [
      [3, 3, 6, 6],
      [15, 3, 6, 6],
      [3, 15, 6, 6]
    ];
    rects.forEach(([x, y, w, h]) => {
      const r = document.createElementNS(svgNS, 'rect');
      r.setAttribute('x', String(x));
      r.setAttribute('y', String(y));
      r.setAttribute('width', String(w));
      r.setAttribute('height', String(h));
      svg.appendChild(r);
    });

    const dots = [
      [12, 5, 2, 2],
      [12, 12, 2, 2],
      [18, 12, 2, 2],
      [12, 18, 2, 2],
      [17, 17, 3, 3]
    ];
    dots.forEach(([x, y, w, h]) => {
      const d = document.createElementNS(svgNS, 'rect');
      d.setAttribute('x', String(x));
      d.setAttribute('y', String(y));
      d.setAttribute('width', String(w));
      d.setAttribute('height', String(h));
      d.setAttribute('fill', 'currentColor');
      d.setAttribute('stroke', 'none');
      svg.appendChild(d);
    });

    return svg;
  }

  function setupTopQrShare() {
    injectStyles();
    if (document.getElementById('libCommonQrShareBtn')) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'libCommonQrShareBtn';
    btn.className = 'lib-qr-share-btn';
    btn.setAttribute('aria-label', '현재 페이지 QR코드 공유');
    btn.setAttribute('title', '현재 페이지 QR코드 공유');
    btn.appendChild(createQrIconSvg());

    const topbar = document.querySelector('.topbar');
    if (topbar) {
      topbar.appendChild(btn);
    } else {
      btn.classList.add('is-floating');
      document.body.appendChild(btn);
    }

    const backdrop = document.createElement('div');
    backdrop.id = 'libCommonQrBackdrop';
    backdrop.className = 'lib-qr-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', '현재 페이지 QR코드');

    const card = document.createElement('div');
    card.className = 'lib-qr-card';

    const head = document.createElement('div');
    head.className = 'lib-qr-head';

    const titleEl = document.createElement('span');
    titleEl.style.fontWeight = '900';
    titleEl.style.fontSize = '0.86rem';
    titleEl.textContent = 'QR SHARE';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'lib-qr-close-btn';
    closeBtn.setAttribute('aria-label', '팝업 닫기');
    closeBtn.textContent = '×';

    head.appendChild(titleEl);
    head.appendChild(closeBtn);

    const body = document.createElement('div');
    body.className = 'lib-qr-body';

    const canvasBox = document.createElement('div');
    canvasBox.className = 'lib-qr-canvas-box';

    const urlBox = document.createElement('div');
    urlBox.className = 'lib-qr-url';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'lib-qr-copy-btn';
    copyBtn.textContent = '현재 페이지 주소 복사';

    copyBtn.addEventListener('click', async () => {
      const currentUrl = window.location.href;
      try {
        await navigator.clipboard.writeText(currentUrl);
        if (typeof window.showLibNotice === 'function') {
          window.showLibNotice('현재 페이지 주소가 복사되었습니다.', 'ok');
        }
      } catch (_) {
        if (typeof window.showLibNotice === 'function') {
          window.showLibNotice('주소 복사에 실패했습니다. 상단 주소창에서 직접 복사해 주세요.', 'warn');
        }
      }
    });

    body.appendChild(canvasBox);
    body.appendChild(urlBox);
    body.appendChild(copyBtn);

    card.appendChild(head);
    card.appendChild(body);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);

    function openQrPopup() {
      const currentUrl = window.location.href;
      urlBox.textContent = currentUrl;
      QRGenerator.renderToElement(canvasBox, currentUrl, 216);
      backdrop.classList.add('is-open');
    }

    function closeQrPopup() {
      backdrop.classList.remove('is-open');
    }

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openQrPopup();
    });

    closeBtn.addEventListener('click', closeQrPopup);

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeQrPopup();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && backdrop.classList.contains('is-open')) {
        closeQrPopup();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupTopQrShare);
  } else {
    setupTopQrShare();
  }
})();


/* 테마 맞춤형 셀렉트 목록 팝업 제어 (동적 추가 및 옵션 변경 자동 동기화 포함) */
(function initCustomSelectMenus() {
  if (window.__libCustomSelectInitialized) return;
  window.__libCustomSelectInitialized = true;

  let activeMenu = null;
  let activeWrap = null;

  function closeActiveMenu() {
    if (activeMenu) {
      activeMenu.classList.remove('is-open');
      activeMenu = null;
    }
    if (activeWrap) {
      activeWrap.classList.remove('is-open');
      const trig = activeWrap.querySelector('.lib-select-trigger');
      if (trig) trig.setAttribute('aria-expanded', 'false');
      activeWrap = null;
    }
  }

  function positionMenu(trigger, menu) {
    const rect = trigger.getBoundingClientRect();
    const minW = Math.max(rect.width, 170);
    menu.style.minWidth = `${minW}px`;
    menu.style.width = `${rect.width}px`;

    const menuHeight = Math.min(menu.scrollHeight || 220, 260);
    const spaceBelow = window.innerHeight - rect.bottom;
    const top = spaceBelow < menuHeight + 14 && rect.top > menuHeight + 14
      ? Math.max(8, rect.top - menuHeight - 6)
      : Math.min(window.innerHeight - menuHeight - 8, rect.bottom + 6);

    const left = Math.min(
      Math.max(8, rect.left),
      Math.max(8, window.innerWidth - minW - 8)
    );

    menu.style.top = `${top}px`;
    menu.style.left = `${left}px`;
  }

  function enhanceSelect(selectEl) {
    if (!selectEl || selectEl.dataset.libEnhanced === 'true') return;
    selectEl.dataset.libEnhanced = 'true';

    const isInline = selectEl.style.width === 'auto' || selectEl.closest('.filter-inputs') !== null;
    const wrap = document.createElement('div');
    wrap.className = 'lib-select-wrap' + (isInline ? ' is-inline' : '');

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'lib-select-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');

    const labelSpan = document.createElement('span');
    labelSpan.className = 'lib-select-label';

    const arrowSpan = document.createElement('span');
    arrowSpan.className = 'lib-select-arrow';
    arrowSpan.setAttribute('aria-hidden', 'true');
    arrowSpan.textContent = '▼';

    trigger.appendChild(labelSpan);
    trigger.appendChild(arrowSpan);

    const menu = document.createElement('div');
    menu.className = 'lib-select-menu';
    menu.setAttribute('role', 'listbox');
    document.body.appendChild(menu);

    function syncFromSelect() {
      const selectedOpt = selectEl.options[selectEl.selectedIndex] || selectEl.options[0];
      labelSpan.textContent = selectedOpt ? selectedOpt.textContent : '';
      menu.innerHTML = '';

      Array.from(selectEl.options).forEach((opt, idx) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'lib-select-option' + (opt.selected ? ' is-selected' : '');
        item.setAttribute('role', 'option');
        item.setAttribute('aria-selected', opt.selected ? 'true' : 'false');
        item.dataset.value = opt.value;

        const textEl = document.createElement('span');
        textEl.textContent = opt.textContent;
        item.appendChild(textEl);

        if (opt.selected) {
          const checkEl = document.createElement('span');
          checkEl.className = 'lib-select-check';
          checkEl.textContent = '✓';
          item.appendChild(checkEl);
        }

        item.addEventListener('click', (e) => {
          e.stopPropagation();
          selectEl.selectedIndex = idx;
          selectEl.value = opt.value;
          selectEl.dispatchEvent(new Event('change', { bubbles: true }));
          syncFromSelect();
          closeActiveMenu();
          trigger.focus();
        });

        menu.appendChild(item);
      });
    }

    selectEl.parentNode.insertBefore(wrap, selectEl);
    selectEl.classList.add('lib-select-native-hidden');
    wrap.appendChild(selectEl);
    wrap.appendChild(trigger);

    syncFromSelect();

    // 외부 JS에서 select.innerHTML 등으로 옵션을 동적 재구성할 때 자동 동기화
    const optionObserver = new MutationObserver(() => {
      syncFromSelect();
    });
    optionObserver.observe(selectEl, { childList: true, subtree: true, attributes: true });

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      if (activeWrap === wrap) {
        closeActiveMenu();
        return;
      }
      closeActiveMenu();
      syncFromSelect();
      wrap.classList.add('is-open');
      menu.classList.add('is-open');
      trigger.setAttribute('aria-expanded', 'true');
      positionMenu(trigger, menu);
      activeMenu = menu;
      activeWrap = wrap;
    });

    selectEl.addEventListener('change', syncFromSelect);
  }

  function enhanceAllSelects(root = document) {
    if (!root || !root.querySelectorAll) return;
    if (root.tagName && root.tagName.toLowerCase() === 'select') {
      enhanceSelect(root);
      return;
    }
    root.querySelectorAll('select').forEach(enhanceSelect);
  }

  function startDomSelectObserver() {
    enhanceAllSelects(document);
    const bodyObserver = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (node.nodeType === 1) enhanceAllSelects(node);
        }
      }
    });
    bodyObserver.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startDomSelectObserver);
  } else {
    startDomSelectObserver();
  }

  document.addEventListener('click', (e) => {
    if (activeMenu && !activeMenu.contains(e.target) && activeWrap && !activeWrap.contains(e.target)) {
      closeActiveMenu();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeMenu) {
      closeActiveMenu();
    }
  });

  window.addEventListener('resize', () => {
    if (activeWrap && activeMenu) {
      const trig = activeWrap.querySelector('.lib-select-trigger');
      if (trig) positionMenu(trig, activeMenu);
    }
  }, { passive: true });

  window.addEventListener('scroll', (e) => {
    if (!activeMenu) return;
    if (e.target && (e.target === activeMenu || activeMenu.contains(e.target))) {
      return;
    }
    closeActiveMenu();
  }, { passive: true, capture: true });
})();


/* 사이트 내 네오-브루탈리즘 알림 토스트 유틸리티 */
(function initLibNotice() {
  if (window.showLibNotice) return;

  function getContainer() {
    let container = document.querySelector('.lib-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'lib-toast-container';
      container.setAttribute('aria-live', 'polite');
      container.setAttribute('aria-atomic', 'true');
      document.body.appendChild(container);
    }
    return container;
  }

  window.showLibNotice = function showLibNotice(message, type = 'warn', duration = 3400) {
    const container = getContainer();
    while (container.children.length >= 4) {
      container.removeChild(container.firstChild);
    }

    const toast = document.createElement('div');
    toast.className = 'lib-toast' + (type ? ` is-${type}` : '');
    toast.setAttribute('role', 'status');

    const textSpan = document.createElement('span');
    textSpan.textContent = String(message || '');

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'lib-toast-close';
    closeBtn.setAttribute('aria-label', '알림 닫기');
    closeBtn.textContent = '×';

    function removeToast() {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }

    closeBtn.addEventListener('click', removeToast);
    toast.appendChild(textSpan);
    toast.appendChild(closeBtn);
    container.appendChild(toast);

    if (duration > 0) {
      setTimeout(removeToast, duration);
    }
  };
})();


/* 개인 계정 DB 저장/불러오기 및 공용 모드 제어 공통 스토어 */
(function initLibTeacherStore() {
  if (window.LibTeacherStore) return;

  const API_URL = 'https://script.google.com/macros/s/AKfycbzK8_7e6t8m7-wPpwP-YNWpNkiLf_I4-LZezB9xYuwMrPtWqZCZtymtitDiZ3hXupcb/exec';
  const AUTH_STORAGE_KEY = 'libteacher_auth_session_v1';
  const LOCAL_BACKUP_PREFIX = 'libteacher_local_data_v1_';
  const MAX_SHEET_CELL_CHARS = 48000;

  function getSession() {
    if (window.LibTeacherAuth && typeof window.LibTeacherAuth.getSession === 'function') {
      const s = window.LibTeacherAuth.getSession();
      if (s && s.mode) return s;
    }
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) {
        return {
          mode: 'guest',
          canSave: false,
          token: '',
          user: { userId: 'guest', name: '공용 모드 (저장 불가)', role: 'guest' }
        };
      }
      const parsed = JSON.parse(raw);
      return {
        mode: parsed.mode || 'guest',
        canSave: Boolean(parsed.canSave && parsed.token && parsed.mode !== 'guest'),
        token: parsed.token || '',
        user: parsed.user || { userId: 'guest', name: '공용 모드 (저장 불가)', role: 'guest' }
      };
    } catch (_) {
      return {
        mode: 'guest',
        canSave: false,
        token: '',
        user: { userId: 'guest', name: '공용 모드 (저장 불가)', role: 'guest' }
      };
    }
  }

  function canSave() {
    const s = getSession();
    return Boolean(s && s.canSave && s.token && s.mode !== 'guest');
  }

  function getBackupKey(dataKey) {
    const s = getSession();
    const uid = (s && s.user && s.user.userId) ? String(s.user.userId).toLowerCase() : 'guest';
    return `${LOCAL_BACKUP_PREFIX}${uid}__${dataKey}`;
  }

  function writeLocalBackup(dataKey, data, updatedAt) {
    try {
      localStorage.setItem(getBackupKey(dataKey), JSON.stringify({
        data,
        updatedAt: updatedAt || new Date().toISOString()
      }));
    } catch (_) {}
  }

  function readLocalBackup(dataKey) {
    try {
      const raw = localStorage.getItem(getBackupKey(dataKey));
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && Object.prototype.hasOwnProperty.call(parsed, 'data') ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  async function postApi(action, payload = {}) {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(Object.assign({ action }, payload))
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  async function save(dataKey, data, options = {}) {
    const cleanKey = String(dataKey || '').trim();
    const silent = Boolean(options.silent);
    if (!cleanKey) {
      return { ok: false, error: '저장 키(dataKey)가 지정되지 않았습니다.' };
    }

    const session = getSession();
    if (!session.canSave || !session.token || session.mode === 'guest') {
      if (!silent && typeof window.showLibNotice === 'function') {
        window.showLibNotice('공용 모드에서는 DB에 저장되지 않습니다. 개인 계정으로 로그인해 주세요.', 'warn');
      }
      return {
        ok: false,
        code: 'GUEST_READ_ONLY',
        error: '공용 모드에서는 데이터를 저장할 수 없습니다. 개인 계정으로 로그인해 주세요.'
      };
    }

    const serializedLength = JSON.stringify(data === undefined ? null : data).length;
    if (serializedLength > MAX_SHEET_CELL_CHARS) {
      const msg = `저장 용량(${serializedLength.toLocaleString()}자)이 구글 시트 셀 한도(48,000자)를 초과했습니다. 일부 항목이나 이미지를 줄여 주세요.`;
      if (!silent && typeof window.showLibNotice === 'function') {
        window.showLibNotice(msg, 'err', 4500);
      }
      return { ok: false, code: 'CELL_LIMIT_EXCEEDED', error: msg };
    }

    try {
      const res = await postApi('saveUserData', {
        token: session.token,
        dataKey: cleanKey,
        data
      });
      if (res && res.ok) {
        writeLocalBackup(cleanKey, data, res.updatedAt);
        if (!silent && typeof window.showLibNotice === 'function') {
          const label = options.label || 'DB';
          window.showLibNotice(`${label} 반영 완료 (${res.updatedAt || '방금'})`, 'ok');
        }
        return res;
      }
      if (!silent && typeof window.showLibNotice === 'function') {
        window.showLibNotice((res && res.error) || 'DB 저장에 실패했습니다.', 'err');
      }
      return res || { ok: false, error: '저장 실패' };
    } catch (err) {
      const msg = err && err.message ? err.message : '통신 오류';
      if (!silent && typeof window.showLibNotice === 'function') {
        window.showLibNotice(`저장 오류: ${msg}`, 'err');
      }
      return { ok: false, error: msg };
    }
  }

  async function load(dataKey, options = {}) {
    const cleanKey = String(dataKey || '').trim();
    const fallbackToLocal = options.fallbackToLocal !== false;
    const session = getSession();

    if (session.token && session.mode !== 'guest') {
      try {
        const res = await postApi('loadUserData', {
          token: session.token,
          dataKey: cleanKey
        });
        if (res && res.ok && res.items && res.items[cleanKey]) {
          const entry = res.items[cleanKey];
          writeLocalBackup(cleanKey, entry.data, entry.updatedAt);
          return {
            ok: true,
            source: 'server',
            data: entry.data,
            updatedAt: entry.updatedAt || ''
          };
        }
      } catch (_) {}
    }

    if (fallbackToLocal) {
      const localEntry = readLocalBackup(cleanKey);
      if (localEntry) {
        return {
          ok: true,
          source: 'local',
          data: localEntry.data,
          updatedAt: localEntry.updatedAt || ''
        };
      }
    }

    return { ok: false, source: 'none', data: null, updatedAt: '' };
  }

  window.LibTeacherStore = {
    getSession,
    canSave,
    save,
    load,
    readLocalBackup,
    writeLocalBackup
  };
})();
