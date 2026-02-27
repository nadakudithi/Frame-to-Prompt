(() => {
  const HIGHLIGHT_ID = '__frame_to_prompt_highlight';
  const MODAL_ID = '__frame_to_prompt_modal';
  let captureMode = false;

  function ensureHighlight() {
    let highlight = document.getElementById(HIGHLIGHT_ID);
    if (highlight) return highlight;

    highlight = document.createElement('div');
    highlight.id = HIGHLIGHT_ID;
    Object.assign(highlight.style, {
      position: 'fixed',
      zIndex: '2147483646',
      border: '2px solid #3b82f6',
      background: 'rgba(59,130,246,0.12)',
      pointerEvents: 'none',
      display: 'none',
      borderRadius: '4px',
      boxSizing: 'border-box'
    });
    document.documentElement.appendChild(highlight);
    return highlight;
  }

  function updateHighlight(el) {
    const highlight = ensureHighlight();

    if (!el) {
      highlight.style.display = 'none';
      return;
    }

    const rect = el.getBoundingClientRect();
    Object.assign(highlight.style, {
      display: 'block',
      top: `${Math.max(0, rect.top)}px`,
      left: `${Math.max(0, rect.left)}px`,
      width: `${Math.max(0, rect.width)}px`,
      height: `${Math.max(0, rect.height)}px`
    });
  }

  function parseColor(value) {
    const rgb = (value || '').match(/rgba?\(([^)]+)\)/);
    if (!rgb) return value || 'neutral';
    const [r, g, b] = rgb[1].split(',').map((part) => part.trim());
    return `rgb(${r}, ${g}, ${b})`;
  }

  function firstWords(value, maxWords = 5) {
    const clean = (value || '').trim().replace(/\s+/g, ' ');
    if (!clean) return '';
    return clean.split(' ').slice(0, maxWords).join(' ');
  }

  function inferBusinessIdea(el) {
    const text = firstWords(el.innerText || el.textContent || '', 6);
    if (text) return text;

    const attrs = [
      el.getAttribute('aria-label'),
      el.getAttribute('title'),
      el.getAttribute('alt'),
      el.id,
      [...el.classList].slice(0, 2).join(' ')
    ]
      .filter(Boolean)
      .join(' ');

    const attrText = firstWords(attrs, 6);
    return attrText || 'this brand idea';
  }

  function styleSignals(el) {
    const computed = getComputedStyle(el);
    const rect = el.getBoundingClientRect();

    return {
      width: Math.round(rect.width),
      height: Math.round(rect.height),
      color: parseColor(computed.color),
      background: parseColor(computed.backgroundColor),
      radius: computed.borderRadius,
      mood: computed.fontWeight >= 600 ? 'bold and confident' : 'clean and friendly'
    };
  }

  function buildLogoPrompts(el) {
    const businessIdea = inferBusinessIdea(el);
    const signal = styleSignals(el);

    return [
      'Act as a brand designer. Write 3 Nano Banana prompts to create logos for [business/idea]. Each should vary in style (minimal, modern, vintage).',
      '',
      `Business/idea: ${businessIdea}`,
      `Visual cues from selected element: ${signal.width}x${signal.height}, primary text tone ${signal.color}, base tone ${signal.background}, corner style ${signal.radius}, overall mood ${signal.mood}.`,
      '',
      '1) Minimal style:',
      `"Minimal logo for ${businessIdea}; use a simple geometric icon with lots of negative space, 2-color palette inspired by ${signal.background} and ${signal.color}, flat vector style, clean sans-serif wordmark, balanced spacing, no gradients, white background."`,
      '',
      '2) Modern style:',
      `"Modern logo for ${businessIdea}; abstract symbol + lowercase wordmark, smooth curves with subtle depth, brand colors influenced by ${signal.background} and ${signal.color}, contemporary tech-forward look, polished composition, scalable for app icon and website header."`,
      '',
      '3) Vintage style:',
      `"Vintage logo for ${businessIdea}; retro badge/emblem composition, classic serif or script accents, slightly muted version of ${signal.background} and ${signal.color}, handcrafted feel, timeless brand mark suitable for packaging, signage, and social profile."`,
      '',
      'Output format:',
      '- Keep each prompt on its own line for easy copy-paste.',
      '- Make each style visually distinct while staying on-brand.',
      '- Do not include code; provide pure image-generation prompts only.'
    ].join('\n');
  }

  function removeModal() {
    document.getElementById(MODAL_ID)?.remove();
  }

  async function copyPrompt(promptText) {
    try {
      await navigator.clipboard.writeText(promptText);
      return true;
    } catch {
      return false;
    }
  }

  async function showPrompt(promptText) {
    removeModal();

    const copied = await copyPrompt(promptText);
    const modal = document.createElement('div');
    modal.id = MODAL_ID;
    Object.assign(modal.style, {
      position: 'fixed',
      zIndex: '2147483647',
      top: '16px',
      right: '16px',
      width: '460px',
      maxWidth: 'calc(100vw - 32px)',
      maxHeight: '70vh',
      overflow: 'auto',
      background: '#111827',
      color: '#f9fafb',
      border: '1px solid #374151',
      borderRadius: '10px',
      boxShadow: '0 16px 40px rgba(0,0,0,0.4)',
      padding: '12px'
    });

    modal.innerHTML = `
      <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;margin-bottom:8px;">
        <strong style="font-family:system-ui,sans-serif;">Frame to Prompt</strong>
        <button id="__ftp_close" style="border:0;background:#374151;color:#fff;border-radius:6px;padding:4px 8px;cursor:pointer;">Close</button>
      </div>
      <div style="font:12px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; white-space: pre-wrap;">${promptText
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')}</div>
      <div style="margin-top:8px;font:12px system-ui,sans-serif;opacity:.9;">${copied ? 'Copied to clipboard.' : 'Clipboard copy blocked by page permissions. Manually copy below.'}</div>
    `;

    document.documentElement.appendChild(modal);
    modal.querySelector('#__ftp_close')?.addEventListener('click', removeModal);
  }

  function disableCapture() {
    captureMode = false;
    updateHighlight(null);
  }

  function onMouseMove(event) {
    if (!captureMode) return;
    updateHighlight(event.target instanceof Element ? event.target : null);
  }

  function onClick(event) {
    if (!captureMode) return;
    event.preventDefault();
    event.stopPropagation();

    const target = event.target;
    if (!(target instanceof Element) || target.id === MODAL_ID || target.id === HIGHLIGHT_ID) {
      return;
    }

    const promptText = buildLogoPrompts(target);
    disableCapture();
    showPrompt(promptText);
  }

  function onKeyDown(event) {
    if (!captureMode) return;
    if (event.key === 'Escape') disableCapture();
  }

  document.addEventListener('mousemove', onMouseMove, true);
  document.addEventListener('click', onClick, true);
  document.addEventListener('keydown', onKeyDown, true);

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === 'START_CAPTURE') {
      captureMode = true;
      removeModal();
    }
  });
})();
