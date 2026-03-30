/* ─────────────────────────────────────────
   HTML Reactor — app.js
   CodeMirror + Resizer + Full Features
───────────────────────────────────────── */

/* Initial Content */
const INIT_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Landing Page</title>
  <style>
    body {
      font-family: "Playfair Display", serif;
      background: #F4F2EF;
      margin: 0; padding: 0;
    }
    .hero {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-direction: column;
      height: 100vh;
      gap: 32px;
      text-align: center;
      padding: 0 24px;
    }
    h1 {
      font-size: 4rem;
      color: #1A1A1A;
      letter-spacing: -0.02em;
      line-height: 1.1;
      margin: 0;
    }
    p {
      color: #4A4A4A;
      font-family: sans-serif;
      font-size: 1.1rem;
      max-width: 480px;
      line-height: 1.7;
    }
    .cta-btn {
      background: #1A1A1A;
      color: #F4F2EF;
      padding: 14px 36px;
      border: none;
      font-size: 0.75rem;
      letter-spacing: 0.15em;
      text-transform: uppercase;
      cursor: pointer;
      font-family: sans-serif;
      transition: background 0.2s;
    }
    .cta-btn:hover { background: #333; }
  </style>
</head>
<body>
  <section class="hero">
    <h1>Hello,<br>World.</h1>
    <p>左のコードを編集するとリアルタイムで反映されます。</p>
    <button class="cta-btn">Get Started</button>
  </section>
</body>
</html>`;

const INIT_CSS = `/* グローバルCSSをここに記述してください。
   プレビューに自動的に反映されます。 */

body {
  font-family: "Playfair Display", serif;
  background: #F4F2EF;
  margin: 0;
  padding: 0;
}`;

const INIT_JS = `// JavaScriptをここに記述してください。
// プレビューに自動的に反映されます。

console.log("HTML Reactor — ready!");`;

/* ── State ── */
let currentTab     = 'html';
let pdfOrientation = 'portrait';
let pdfSize        = 'A4';
let updateTimer    = null;
let pdfPanelOpen   = true;

/* ── CodeMirror Setup ── */
const CM_OPTS = {
  theme: 'reactor',
  lineNumbers: true,
  styleActiveLine: true,
  matchBrackets: true,
  autoCloseBrackets: true,
  autoCloseTags: true,
  indentUnit: 2,
  tabSize: 2,
  indentWithTabs: false,
  lineWrapping: false,
  extraKeys: { Tab: (cm) => cm.execCommand('indentMore') }
};

const cms = {
  html: CodeMirror(document.getElementById('pane-html'), { ...CM_OPTS, mode: 'htmlmixed', value: INIT_HTML }),
  css:  CodeMirror(document.getElementById('pane-css'),  { ...CM_OPTS, mode: 'css',       value: INIT_CSS  }),
  js:   CodeMirror(document.getElementById('pane-js'),   { ...CM_OPTS, mode: 'javascript',value: INIT_JS   })
};

Object.values(cms).forEach(cm => {
  cm.on('change', onEditorChange);
  cm.on('cursorActivity', () => updateCursorLabel(cm));
});

/* ── DOM ── */
const iframe       = document.getElementById('preview-iframe');
const cursorPosEl  = document.getElementById('cursor-pos');
const langLabel    = document.getElementById('lang-label');
const statusDot    = document.getElementById('status-dot');
const statusText   = document.getElementById('status-text');
const toastEl      = document.getElementById('toast');
const pdfBody      = document.getElementById('pdf-body');
const collapseIcon = document.getElementById('collapse-icon');
const leftPanel    = document.getElementById('left-panel');
const mainEl       = document.getElementById('main');
const resizerEl    = document.getElementById('resizer');

/* ── Tab Switch ── */
function switchTab(lang) {
  currentTab = lang;
  document.querySelectorAll('.code-pane').forEach(p => p.classList.remove('active'));
  document.getElementById('pane-' + lang).classList.add('active');
  document.querySelectorAll('.tab-btn').forEach(btn =>
    btn.classList.toggle('active', btn.dataset.lang === lang)
  );
  langLabel.textContent = lang.toUpperCase();
  cms[lang].refresh();
  cms[lang].focus();
  updateCursorLabel(cms[lang]);
}

function updateCursorLabel(cm) {
  const cur = cm.getCursor();
  cursorPosEl.textContent = 'Ln ' + (cur.line + 1) + ', Col ' + (cur.ch + 1);
}

/* ── Editor Change ── */
function onEditorChange() {
  statusDot.classList.add('updating');
  statusText.textContent = 'UPDATING';
  clearTimeout(updateTimer);
  updateTimer = setTimeout(() => {
    updatePreview();
    statusDot.classList.remove('updating');
    statusText.textContent = 'READY';
  }, 400);
}

/* ── Build Preview Doc ── */
function buildPreviewDoc() {
  const html = cms.html.getValue();
  const css  = cms.css.getValue();
  const js   = cms.js.getValue();
  if (html.includes('</head>')) {
    return html
      .replace('</head>', '<style>' + css + '</style></head>')
      .replace('</body>', '<script>' + js + '<\/script></body>');
  }
  return '<!DOCTYPE html><html><head><meta charset="UTF-8"><style>' + css +
    '</style></head><body>' + html + '<script>' + js + '<\/script></body></html>';
}

/* ── Update Preview ── */
function updatePreview() {
  const doc = buildPreviewDoc();
  try {
    const d = iframe.contentDocument || iframe.contentWindow.document;
    d.open(); d.write(doc); d.close();
  } catch(e) { iframe.srcdoc = doc; }
}

function refreshPreview() {
  updatePreview();
  showToast('プレビューを更新しました');
}

function openExternal() {
  const blob = new Blob([buildPreviewDoc()], { type: 'text/html' });
  window.open(URL.createObjectURL(blob), '_blank');
  showToast('新しいタブで開きました');
}

/* ── Copy Code ── */
function copyCode() {
  const text = cms[currentTab].getValue();
  if (navigator.clipboard) {
    navigator.clipboard.writeText(text).then(() => showToast(currentTab.toUpperCase() + ' をコピーしました'));
  } else {
    const ta = Object.assign(document.createElement('textarea'), { value: text });
    document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
    showToast(currentTab.toUpperCase() + ' をコピーしました');
  }
}

/* ── Save Image ── */
async function saveImage() {
  showToast('画像を生成中...');
  try {
    const iDoc = iframe.contentDocument || iframe.contentWindow.document;
    const canvas = await html2canvas(iDoc.body || iDoc.documentElement, {
      useCORS: true, allowTaint: true, scale: 2, backgroundColor: '#FFFFFF', logging: false
    });
    const a = Object.assign(document.createElement('a'), {
      download: 'preview.png', href: canvas.toDataURL('image/png')
    });
    a.click();
    showToast('画像を保存しました');
  } catch(e) { console.error(e); showToast('画像の保存に失敗しました'); }
}

/* ── Copy Image ── */
async function copyImage() {
  showToast('画像を生成中...');
  try {
    const iDoc = iframe.contentDocument || iframe.contentWindow.document;
    const canvas = await html2canvas(iDoc.body || iDoc.documentElement, {
      useCORS: true, scale: 2, backgroundColor: '#FFFFFF', logging: false
    });
    canvas.toBlob(async (blob) => {
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        showToast('クリップボードに画像をコピーしました');
      } catch(e) { showToast('クリップボードへのコピーに失敗しました'); }
    }, 'image/png');
  } catch(e) { console.error(e); showToast('画像の生成に失敗しました'); }
}

/* ── Save PDF ── */
function savePDF() {
  const doc = buildPreviewDoc();

  // @page ルールを埋め込む
  const pageRule = '@page { size: ' + pdfSize + ' ' + pdfOrientation + '; margin: 1cm; }';
  const printRule = '* { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }';
  const styleTag = '<style>' + pageRule + printRule + '</style>';

  // </head> があればそこに挿入、なければ先頭に追加
  const docWithCSS = doc.includes('</head>')
    ? doc.replace('</head>', styleTag + '</head>')
    : styleTag + doc;

  // Blob URL 方式（ポップアップブロッカーの影響を受けない）
  const blob = new Blob([docWithCSS], { type: 'text/html; charset=utf-8' });
  const url  = URL.createObjectURL(blob);
  const win  = window.open(url, '_blank');

  if (!win) {
    // フォールバック：hidden iframe で印刷
    const fi = document.createElement('iframe');
    fi.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;';
    document.body.appendChild(fi);
    const d = fi.contentDocument || fi.contentWindow.document;
    d.open(); d.write(docWithCSS); d.close();
    setTimeout(() => {
      fi.contentWindow.focus();
      fi.contentWindow.print();
      setTimeout(() => { document.body.removeChild(fi); URL.revokeObjectURL(url); }, 1500);
    }, 400);
    showToast('PDF印刷ダイアログを開きました');
    return;
  }

  win.addEventListener('load', () => {
    setTimeout(() => {
      win.print();
      URL.revokeObjectURL(url);
    }, 300);
  });

  showToast('PDF印刷ダイアログを開きました（サイズ: ' + pdfSize + ' / ' + (pdfOrientation === 'portrait' ? '縦' : '横') + '）');
}

/* ── Fullscreen ── */
function openFullscreen() {
  const ov = document.getElementById('fullscreen-overlay');
  const fi = document.getElementById('fullscreen-iframe');
  ov.classList.add('open');
  try {
    const d = fi.contentDocument || fi.contentWindow.document;
    d.open(); d.write(buildPreviewDoc()); d.close();
  } catch(e) { fi.srcdoc = buildPreviewDoc(); }
  lucide.createIcons();
}
function closeFullscreen() {
  document.getElementById('fullscreen-overlay').classList.remove('open');
}

/* ── PDF Panel Toggle ── */
function togglePdfPanel() {
  pdfPanelOpen = !pdfPanelOpen;
  pdfBody.style.display = pdfPanelOpen ? '' : 'none';
  collapseIcon.classList.toggle('collapsed', !pdfPanelOpen);
  document.getElementById('preview-area').style.height = pdfPanelOpen ? '282px' : '36px';
}

/* ── Orientation / Size ── */
function selectOrientation(orient) {
  pdfOrientation = orient;
  document.getElementById('card-portrait').classList.toggle('selected', orient === 'portrait');
  document.getElementById('card-landscape').classList.toggle('selected', orient === 'landscape');
}
function selectSize(btn) {
  pdfSize = btn.dataset.size;
  document.querySelectorAll('.size-btn').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');
}

/* ── Toast ── */
let toastTimer;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
}

/* ── Resizable Panels ── */
(function initResizer() {
  let dragging = false, startX = 0, startW = 0;

  resizerEl.addEventListener('mousedown', (e) => {
    dragging = true;
    startX = e.clientX;
    startW = leftPanel.getBoundingClientRect().width;
    resizerEl.classList.add('dragging');
    iframe.style.pointerEvents = 'none';
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    e.preventDefault();
  });

  document.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    const totalW = mainEl.getBoundingClientRect().width;
    const newW = Math.max(220, Math.min(totalW - 230, startW + (e.clientX - startX)));
    leftPanel.style.flex = '0 0 ' + newW + 'px';
  });

  document.addEventListener('mouseup', () => {
    if (!dragging) return;
    dragging = false;
    resizerEl.classList.remove('dragging');
    iframe.style.pointerEvents = '';
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    Object.values(cms).forEach(cm => cm.refresh());
  });
})();

/* ── Keyboard Shortcuts ── */
document.addEventListener('keydown', (e) => {
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.key === 's') { e.preventDefault(); refreshPreview(); }
  if (e.key === 'Escape') closeFullscreen();
  if (mod && e.key === '1') { e.preventDefault(); switchTab('html'); }
  if (mod && e.key === '2') { e.preventDefault(); switchTab('css');  }
  if (mod && e.key === '3') { e.preventDefault(); switchTab('js');   }
});

/* ── Init ── */
lucide.createIcons();
updatePreview();
