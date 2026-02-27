(() => {
  const HIGHLIGHT_ID = '__frame_to_prompt_highlight';
  const MODAL_ID = '__frame_to_prompt_modal';
  let captureMode = false;
  let hoveredElement = null;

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

  function cssPath(el) {
    const path = [];
    let node = el;

    while (node && node.nodeType === Node.ELEMENT_NODE && path.length < 5) {
      let selector = node.tagName.toLowerCase();
      if (node.id) {
        selector += `#${node.id}`;
        path.unshift(selector);
        break;
      }

      const classes = [...node.classList].slice(0, 2).join('.');
      if (classes) selector += `.${classes}`;

      const parent = node.parentElement;
      if (parent) {
        const index = [...parent.children].indexOf(node) + 1;
        selector += `:nth-child(${index})`;
      }

      path.unshift(selector);
      node = node.parentElement;
    }

    return path.join(' > ');
  }

  function collectStyles(el) {
    const computed = getComputedStyle(el);
    const picked = [
      'display',
      'position',
      'width',
      'height',
      'margin',
      'padding',
      'border',
      'border-radius',
      'background',
      'color',
      'font-size',
      'font-weight',
      'font-family',
      'line-height',
      'text-align',
      'box-shadow',
      'opacity',
      'gap',
      'flex-direction',
      'justify-content',
      'align-items'
    ];

    return picked
      .map((prop) => `${prop}: ${computed.getPropertyValue(prop)};`)
      .join('\n');
  }

  function parsePx(value) {
    const match = /(-?\d+(?:\.\d+)?)px/.exec(value || '');
    return match ? Number(match[1]) : null;
  }

  function parseColor(value) {
    const rgb = (value || '').match(/rgba?\(([^)]+)\)/);
    if (!rgb) return value || 'default color';
    const parts = rgb[1].split(',').map((p) => p.trim());
    if (parts.length < 3) return value;

    const [r, g, b, a] = parts;
    const alpha = a ? ` with ${Math.round(Number(a) * 100)}% opacity` : '';
    return `rgb(${r}, ${g}, ${b})${alpha}`;
  }

  function describeElement(el) {
    const computed = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const text = (el.textContent || '').trim().replace(/\s+/g, ' ');
    const tag = el.tagName.toLowerCase();
    const width = Math.round(rect.width);
    const height = Math.round(rect.height);
    const radius = parsePx(computed.borderRadius);
    const paddingTop = parsePx(computed.paddingTop);
    const paddingRight = parsePx(computed.paddingRight);
    const paddingBottom = parsePx(computed.paddingBottom);
    const paddingLeft = parsePx(computed.paddingLeft);
    const marginTop = parsePx(computed.marginTop);
    const marginBottom = parsePx(computed.marginBottom);

    const notes = [];
    notes.push(`This looks like a ${tag} element sized roughly ${width}px wide and ${height}px tall.`);

    if (text) {
      notes.push(`It shows the text "${text}".`);
    } else {
      notes.push('It does not appear to contain visible text.');
    }

    notes.push(`The text color appears to be ${parseColor(computed.color)}, with a font size around ${computed.fontSize} and weight ${computed.fontWeight}.`);
    notes.push(`The background appears as ${parseColor(computed.backgroundColor)}.`);

    if (radius && radius > 0) {
      notes.push(`Corners are rounded (about ${radius}px radius).`);
    } else {
      notes.push('Corners appear mostly square.');
    }

    if ([paddingTop, paddingRight, paddingBottom, paddingLeft].every((value) => value !== null)) {
      notes.push(`Internal spacing feels like ${paddingTop}px top, ${paddingRight}px right, ${paddingBottom}px bottom, and ${paddingLeft}px left.`);
    }

    if (marginTop !== null || marginBottom !== null) {
      notes.push(`Vertical spacing around it is about ${marginTop ?? 0}px above and ${marginBottom ?? 0}px below.`);
    }

    if (computed.display.includes('flex')) {
      notes.push(`Layout uses flex (${computed.flexDirection} direction, justify ${computed.justifyContent}, align ${computed.alignItems}).`);
    }

    if (computed.boxShadow && computed.boxShadow !== 'none') {
      notes.push(`There is a visible shadow: ${computed.boxShadow}.`);
    }

    return notes.join(' ');
  }

  function collectStructure(el) {
    const lines = [];

    function walk(node, depth = 0) {
      if (!(node instanceof Element) || depth > 2) return;
      const text = node.textContent?.trim().replace(/\s+/g, ' ') || '';
      const trimmed = text.length > 70 ? `${text.slice(0, 67)}...` : text;
      lines.push(`${'  '.repeat(depth)}- <${node.tagName.toLowerCase()}> ${trimmed}`.trimEnd());
      [...node.children].slice(0, 5).forEach((child) => walk(child, depth + 1));
    }

    walk(el, 0);
    return lines.join('\n');
  }

  function buildPrompt(el) {
    const rect = el.getBoundingClientRect();
    const text = (el.textContent || '').trim().replace(/\s+/g, ' ');
    const siblingContext = el.parentElement?.children?.length || 0;

    return [
      'I clicked an element on a webpage. Please recreate it as a clean UI component.',
      '',
      'Natural description:',
      describeElement(el),
      '',
      'Context around the element:',
      `It sits at about (${Math.round(rect.left)}, ${Math.round(rect.top)}) on screen and has ${siblingContext} sibling element(s) in its parent container.`,
      `Likely selector reference: ${cssPath(el)}.`,
      `Text content found: ${text || 'none'}.`,
      '',
      'Short structure snapshot:',
      collectStructure(el),
      '',
      'Optional technical reference (if needed):',
      collectStyles(el),
      '',
      'What I want from you:',
      '- Return the component in HTML + CSS (or React + CSS) with similar visual appearance.',
      '- Keep spacing, typography, colors, and hierarchy close to the original look.',
      '- Use semantic markup and keep the code clean and easy to edit.'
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
      width: '420px',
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
      <div style="font:12px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; white-space: pre-wrap;">${promptText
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
    hoveredElement = null;
    updateHighlight(null);
  }

  function onMouseMove(event) {
    if (!captureMode) return;
    hoveredElement = event.target;
    updateHighlight(hoveredElement instanceof Element ? hoveredElement : null);
  }

  function onClick(event) {
    if (!captureMode) return;
    event.preventDefault();
    event.stopPropagation();

    const target = event.target;
    if (!(target instanceof Element) || target.id === MODAL_ID || target.id === HIGHLIGHT_ID) {
      return;
    }

    const promptText = buildPrompt(target);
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
