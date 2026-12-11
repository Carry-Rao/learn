const COLORS = Object.freeze({
  string: "#a6e3a1",
  keyword: "#cba6f7",
  number: "#fab387",
  operator: "#94e2d5",
  comment: "#7f849c",
  tag: "#f38ba8",
  attr: "#f9e2af",
  builtin: "#89b4fa",
  preprocessor: "#f5c2e7",
  plain: "#cdd6f4"
});

const BRACKET_COLORS = Object.freeze([
  "#f38ba8",
  "#89dceb",
  "#f9e2af",
  "#cba6f7",
  "#a6e3a1"
]);

const LANGS = Object.freeze({
  c: { key: "c", label: "C", dot: "#89b4fa" },
  cpp: { key: "cpp", label: "C++", dot: "#89b4fa" },
  "c++": { key: "cpp", label: "C++", dot: "#89b4fa" },
  css: { key: "css", label: "CSS", dot: "#89dceb" },
  html: { key: "html", label: "HTML", dot: "#f38ba8" },
  htm: { key: "html", label: "HTML", dot: "#f38ba8" },
  html5: { key: "html", label: "HTML", dot: "#f38ba8" },
  xhtml: { key: "html", label: "HTML", dot: "#f38ba8" },
  js: { key: "js", label: "JavaScript", dot: "#f9e2af" },
  javascript: { key: "js", label: "JavaScript", dot: "#f9e2af" },
  mjs: { key: "js", label: "JavaScript", dot: "#f9e2af" },
  golang: { key: "golang", label: "Go", dot: "#89dceb" },
  go: { key: "golang", label: "Go", dot: "#89dceb" },
  sh: { key: "shell", label: "Shell", dot: "#a6e3a1" },
  bash: { key: "shell", label: "Shell", dot: "#a6e3a1" },
  shell: { key: "shell", label: "Shell", dot: "#a6e3a1" },
  zsh: { key: "shell", label: "Shell", dot: "#a6e3a1" },
  make: { key: "makefile", label: "Makefile", dot: "#fab387" },
  makefile: { key: "makefile", label: "Makefile", dot: "#fab387" },
  text: { key: "plain", label: "Text", dot: "#7f849c" },
  plain: { key: "plain", label: "Text", dot: "#7f849c" },
  txt: { key: "plain", label: "Text", dot: "#7f849c" }
});

const ESCAPES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
};

const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);

const ruleCache = new Map();

function resolveLang(raw) {
  const normalized = String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/^language-/, "");

  if (!normalized) {
    return { key: "plain", label: "Text", dot: "#7f849c" };
  }

  return (
    LANGS[normalized] || {
      key: "plain",
      label: normalized.slice(0, 14).toUpperCase(),
      dot: "#7f849c"
    }
  );
}

async function loadRules(key) {
  if (ruleCache.has(key)) return ruleCache.get(key);

  let rules = [];
  try {
    const module = await import(`/static/js/code/${key}.js`);
    rules = (module.default || []).map((rule) => ({
      ...rule,
      style: COLORS[rule.type] || COLORS.plain
    }));
  } catch (error) {
    console.warn(`[CodeHighlight] unable to load rules for "${key}"`, error);
  }

  ruleCache.set(key, rules);
  return rules;
}

function highlight(code, rules) {
  if (rules.length === 0) return escapeHtml(code);

  const output = [];
  let index = 0;
  let bracketLevel = 0;

  while (index < code.length) {
    let match = null;

    for (const rule of rules) {
      rule.reg.lastIndex = index;
      const result = rule.reg.exec(code);
      if (result && result.index === index && result[0].length > 0) {
        match = { text: result[0], style: rule.style };
        break;
      }
    }

    if (match) {
      output.push(`<span style="color:${match.style}">${escapeHtml(match.text)}</span>`);
      index += match.text.length;
      continue;
    }

    const char = code[index];
    let style = "";

    if (/[()[\]{}]/.test(char)) {
      if ("([{".includes(char)) bracketLevel += 1;
      const color = BRACKET_COLORS[Math.max(0, bracketLevel - 1) % BRACKET_COLORS.length];
      style = color;
      if (")]}".includes(char)) bracketLevel = Math.max(0, bracketLevel - 1);
    } else if (/[=:+\-*/%&|!,.?;]/.test(char)) {
      style = COLORS.operator;
    }

    output.push(style ? `<span style="color:${style}">${escapeHtml(char)}</span>` : escapeHtml(char));
    index += 1;
  }

  return output.join("");
}

const PREVIEW_RESET = `
  html { color-scheme: light; }
  body {
    margin: 0;
    padding: 16px;
    background: #fff;
    color: #1f2430;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans SC",
      "PingFang SC", "Microsoft YaHei", sans-serif;
    font-size: 14px;
    line-height: 1.6;
  }
`;

const MEASURE_SCRIPT = `<script>
(function () {
  var lastHeight = 0;

  function measure() {
    var doc = document.documentElement;
    var body = document.body;
    var height = Math.ceil(Math.max(
      doc ? doc.scrollHeight : 0,
      body ? body.scrollHeight : 0,
      body ? body.offsetHeight : 0
    ));

    if (height > 0 && height !== lastHeight) {
      lastHeight = height;
      parent.postMessage({ type: "learn:preview-height", height: height }, "*");
    }
  }

  window.addEventListener("load", measure);
  document.addEventListener("DOMContentLoaded", measure);
  window.addEventListener("message", function (event) {
    if (event.data && event.data.type === "learn:measure") measure();
  });

  if (window.ResizeObserver) {
    try {
      new ResizeObserver(measure).observe(document.documentElement);
    } catch (error) {
      /* older engines */
    }
  }

  setTimeout(measure, 80);
  setTimeout(measure, 320);
  setTimeout(measure, 900);
})();
</script>`;

function buildPreviewDoc(code) {
  const isFullDocument = /<!doctype\s+html|<html[\s>]/i.test(code);
  const charset = /<meta[^>]+charset/i.test(code) ? "" : '<meta charset="utf-8">';

  if (isFullDocument) {
    let doc = code;

    if (/<head[\s>]/i.test(doc)) {
      doc = doc.replace(/<head([^>]*)>/i, `<head$1>${charset}<base target="_blank">`);
    } else if (/<html[^>]*>/i.test(doc)) {
      doc = doc.replace(
        /<html([^>]*)>/i,
        `<html$1><head>${charset}<base target="_blank"></head>`
      );
    } else if (/<!doctype[^>]*>/i.test(doc)) {
      doc = doc.replace(
        /(<!doctype[^>]*>)/i,
        `$1${charset}<base target="_blank">`
      );
    } else {
      doc = `${charset}<base target="_blank">${doc}`;
    }

    if (/<\/body>/i.test(doc)) {
      return doc.replace(/<\/body>/i, `${MEASURE_SCRIPT}</body>`);
    }

    if (/<\/html>/i.test(doc)) {
      return doc.replace(/<\/html>/i, `${MEASURE_SCRIPT}</html>`);
    }

    return doc + MEASURE_SCRIPT;
  }

  return `<!DOCTYPE html>
<html>
<head>
${charset}
<meta name="viewport" content="width=device-width, initial-scale=1">
<base target="_blank">
<style>${PREVIEW_RESET}</style>
</head>
<body>
${code}
${MEASURE_SCRIPT}
</body>
</html>`;
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const helper = document.createElement("textarea");
      helper.value = text;
      helper.setAttribute("readonly", "");
      helper.style.position = "fixed";
      helper.style.opacity = "0";
      document.body.appendChild(helper);
      helper.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(helper);
      return ok;
    } catch {
      return false;
    }
  }
}

function bindCopy(button, code) {
  const label = button.querySelector(".btn-label");
  let timer = 0;

  button.addEventListener("click", async () => {
    const copied = await copyText(code);
    button.classList.toggle("copied", copied);
    if (label) label.textContent = copied ? "已复制" : "复制失败";

    clearTimeout(timer);
    timer = setTimeout(() => {
      button.classList.remove("copied");
      if (label) label.textContent = "复制";
    }, 1600);
  });
}

function bindHtmlPreview(dom, code) {
  const frame = dom.querySelector(".html-preview-frame");
  const preview = dom.querySelector(".html-preview-wrap");
  const body = dom.querySelector(".code-body");
  const openButton = dom.querySelector(".open-btn");
  const doc = buildPreviewDoc(code);

  frame.srcdoc = doc;

  dom.querySelectorAll(".seg-btn").forEach((button) => {
    button.addEventListener("click", () => {
      const showPreview = button.dataset.view === "preview";
      preview.hidden = !showPreview;
      body.hidden = showPreview;

      dom.querySelectorAll(".seg-btn").forEach((item) => {
        item.setAttribute("aria-pressed", String(item === button));
      });

      if (showPreview) {
        frame.contentWindow?.postMessage({ type: "learn:measure" }, "*");
      }
    });
  });

  openButton?.addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob([doc], { type: "text/html" }));
    window.open(url, "_blank", "noopener");
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  });
}

function bindHeightMessages() {
  window.addEventListener("message", (event) => {
    const payload = event.data;
    if (!payload || payload.type !== "learn:preview-height") return;

    const frame = [...document.querySelectorAll("iframe.html-preview-frame")].find(
      (candidate) => candidate.contentWindow === event.source
    );
    if (!frame) return;

    const height = Math.max(80, Math.min(680, Math.ceil(Number(payload.height) || 0)));
    frame.style.height = `${height}px`;
  });
}

bindHeightMessages();

export async function renderCode(code, lang, dom) {
  const resolved = resolveLang(lang);
  const rules = await loadRules(resolved.key);
  const source = String(code).replace(/\n$/, "");
  const highlighted = highlight(source, rules);
  const isHtml = resolved.key === "html";

  dom.classList.add("code-card");
  if (isHtml) dom.classList.add("code-card-html");
  dom.dataset.lang = resolved.key;

  dom.innerHTML = `
    <div class="code-toolbar">
      <span class="code-lang">
        <span class="lang-dot" style="background:${resolved.dot}"></span>${escapeHtml(resolved.label)}
      </span>
      <div class="code-actions">
        ${
          isHtml
            ? `<div class="seg" role="group" aria-label="HTML 显示方式">
                 <button type="button" class="seg-btn" data-view="preview" aria-pressed="true">预览</button>
                 <button type="button" class="seg-btn" data-view="code" aria-pressed="false">代码</button>
               </div>`
            : ""
        }
        <button type="button" class="code-btn copy-btn" title="复制代码">
          <i class="fa-regular fa-copy" aria-hidden="true"></i><span class="btn-label">复制</span>
        </button>
        ${
          isHtml
            ? `<button type="button" class="code-btn open-btn" title="在新标签页打开预览">
                 <span class="open-glyph" aria-hidden="true">↗</span><span class="open-label">新窗口</span>
               </button>`
            : ""
        }
      </div>
    </div>
    ${
      isHtml
        ? `<div class="html-preview-wrap"><iframe class="html-preview-frame" title="HTML 预览" sandbox="allow-scripts allow-modals allow-forms allow-popups allow-downloads" loading="lazy"></iframe></div>`
        : ""
    }
    <div class="code-body"${isHtml ? " hidden" : ""}>
      <pre class="code-pre"><code>${highlighted}</code></pre>
    </div>
  `;

  bindCopy(dom.querySelector(".copy-btn"), source);

  if (isHtml) bindHtmlPreview(dom, source);
}