# Frame to Prompt (Chrome Extension)

Frame to Prompt is a lightweight Chrome extension that lets you click any UI element and instantly generate a detailed text prompt you can paste into a vibe-coding tool (Cursor, v0, Lovable, etc.) to recreate that frame/component.

## Features

- Element picking mode triggered from extension popup.
- Visual hover highlight before selection.
- One-click capture that generates:
  - element metadata (tag, selector, bounds, text),
  - computed style excerpt,
  - child structure summary.
- Prompt shown in an on-page modal and copied to clipboard when available.

## Install locally

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked**.
4. Select this repository folder (`Frame-to-Prompt`).

## Usage

1. Open any webpage.
2. Click the extension icon.
3. Click **Start element capture**.
4. Hover and click the target element.
5. Copy/use the generated prompt in your coding tool.

Press `Esc` to cancel capture mode.

## How to test the extension

### Quick smoke test (2 minutes)

1. Load the extension using the install steps above.
2. Open this simple test page in a tab:

   ```html
   data:text/html,
   <div style="padding:24px;font-family:Arial">
     <button style="background:#2563eb;color:white;border:0;border-radius:8px;padding:10px 14px">Buy now</button>
     <p style="margin-top:12px;color:#374151">Ships in 2 days</p>
   </div>
   ```

3. Click the extension icon → **Start element capture**.
4. Hover the button and verify the blue highlight tracks the hovered element.
5. Click the button and verify a dark modal appears with:
   - Tag + selector,
   - Bounding box,
   - Computed style excerpt,
   - Child structure.
6. Paste into a text editor to verify clipboard copy succeeded.
7. Start capture again and press `Esc` to verify cancel works.

### Real-page validation checklist

- Test on a simple static site (e.g. example.com clone) and a JS-heavy app.
- Confirm capture still works when page has nested components.
- Confirm clicking extension UI itself does **not** generate a target prompt.
- If clipboard is blocked by page policy, verify fallback text in modal appears.

### Debugging during tests

- Open page DevTools console to inspect content script errors.
- Open `chrome://extensions` → your extension → **service worker** / **Inspect views** for popup logs.
- Click **Reload** in `chrome://extensions` after any local code change.

## Notes

- Some pages with strict clipboard/content restrictions may block auto-copy; in that case copy from the shown modal.
- This tool captures only a concise snapshot (not full DOM/CSS) to keep prompts practical.
