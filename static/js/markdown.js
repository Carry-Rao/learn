const ESCAPES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
};

const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);

const stripInline = (text) =>
  String(text)
    .replace(/`([^`]*)`/g, "$1")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\b_([^_]+)_\b/g, "$1");

function slugify(text) {
  const slug = stripInline(text)
    .toLowerCase()
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}\-_]/gu, "")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

  return slug || "section";
}

function safeUrl(url) {
  const value = String(url).trim();
  if (/^\s*(?:javascript|vbscript|data)\s*:/i.test(value)) return "#";
  return value;
}

function parseInline(raw) {
  const codeSpans = [];

  // Pull inline code out first so emphasis / links never touch its contents.
  let text = String(raw).replace(/`([^`]+)`/g, (_, code) => {
    codeSpans.push(code);
    return `\u0000CODE${codeSpans.length - 1}\u0000`;
  });

  text = escapeHtml(text);

  text = text.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, src) => {
    return `<img src="${safeUrl(src)}" alt="${alt}" loading="lazy">`;
  });

  text = text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => {
    const url = safeUrl(href);
    const external = !url.startsWith("#");
    const attrs = external ? ' target="_blank" rel="noopener"' : "";
    return `<a href="${url}"${attrs}>${label}</a>`;
  });

  text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  text = text.replace(/\b_([^_]+)_\b/g, "<em>$1</em>");

  return text.replace(/\u0000CODE(\d+)\u0000/g, (_, index) => {
    return `<code class="code-inline">${escapeHtml(codeSpans[Number(index)])}</code>`;
  });
}

function parseTableRow(line) {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((cell) => cell.trim());
}

function isTableSeparator(cells) {
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function renderTable(header, rows) {
  const head = header.map((cell) => `<th>${parseInline(cell)}</th>`).join("");
  const body = rows
    .map((row) => {
      const cells = header.map((_, index) => `<td>${parseInline(row[index] ?? "")}</td>`).join("");
      return `<tr>${cells}</tr>`;
    })
    .join("");

  return `<div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

function parseListMarker(line) {
  const match = line.match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/);
  if (!match) return null;

  const indent = match[1].replace(/\t/g, "    ").length;
  const ordered = /^\d/.test(match[2]);

  return {
    indent,
    ordered,
    start: ordered ? Number.parseInt(match[2], 10) || 1 : 1,
    text: match[3]
  };
}

function renderList(items) {
  if (items.length === 0) return "";

  const stack = [];
  let html = "";

  const openList = (item) => {
    const tag = item.ordered ? "ol" : "ul";
    const start = item.ordered && item.start !== 1 ? ` start="${item.start}"` : "";
    html += `<${tag}${start}>`;
    stack.push({ tag, indent: item.indent });
    html += `<li>${parseInline(item.text)}`;
  };

  for (const item of items) {
    if (stack.length === 0) {
      openList(item);
      continue;
    }

    let top = stack[stack.length - 1];

    if (item.indent > top.indent) {
      openList(item);
      continue;
    }

    if (item.indent < top.indent) {
      while (stack.length > 1 && item.indent < stack[stack.length - 1].indent) {
        html += `</li></${stack.pop().tag}>`;
      }

      top = stack[stack.length - 1];

      if (item.indent < top.indent) {
        // Outdented past the root: treat it as a sibling of the root list.
        html += `</li></${stack.pop().tag}>`;
        openList(item);
        continue;
      }
    }

    top = stack[stack.length - 1];
    const sameTag = (item.ordered ? "ol" : "ul") === top.tag;

    if (!sameTag) {
      html += `</li></${stack.pop().tag}>`;
      openList(item);
    } else {
      html += `</li><li>${parseInline(item.text)}`;
    }
  }

  while (stack.length > 0) {
    html += `</li></${stack.pop().tag}>`;
  }

  return html;
}

export function parseMarkdown(raw) {
  const source = String(raw).replace(/\r\n?/g, "\n");
  const lines = source.split("\n");
  const htmlParts = [];
  const headings = [];
  const codeBlocks = [];
  const codeLangs = [];

  let title = "";
  let paragraph = [];
  let listItems = [];
  let tableLines = [];

  let inCode = false;
  let codeLang = "";
  let codeLines = [];

  let index = 0;

  const usedIds = new Map();

  function flushParagraph() {
    if (paragraph.length === 0) return;
    htmlParts.push(`<p>${parseInline(paragraph.join(" "))}</p>`);
    paragraph = [];
  }

  function flushList() {
    if (listItems.length > 0) {
      htmlParts.push(renderList(listItems));
      listItems = [];
    }
  }

  function flushTable() {
    if (tableLines.length === 0) return;

    const rows = tableLines.map(parseTableRow);
    let header = rows[0] ?? [];
    let bodyRows = rows.slice(1);

    if (bodyRows.length > 0 && isTableSeparator(bodyRows[0])) {
      bodyRows = bodyRows.slice(1);
    }

    htmlParts.push(renderTable(header, bodyRows));
    tableLines = [];
  }

  function addHeading(level, text) {
    const plain = stripInline(text).trim();
    let id = slugify(text);

    if (usedIds.has(id)) {
      const count = usedIds.get(id) + 1;
      usedIds.set(id, count);
      id = `${id}-${count}`;
    } else {
      usedIds.set(id, 1);
    }

    const tag = level <= 2 ? "h2" : level === 3 ? "h3" : level === 4 ? "h4" : "h5";
    htmlParts.push(
      `<${tag} id="${id}">${parseInline(text)}<a class="heading-anchor" href="#${id}" aria-hidden="true" tabindex="-1">#</a></${tag}>`
    );

    if (level === 2 || level === 3) {
      headings.push({ level, id, text: plain || text });
    }
  }

  while (index < lines.length) {
    const line = lines[index];

    if (inCode) {
      if (/^```\s*$/.test(line)) {
        codeBlocks.push(codeLines.join("\n"));
        codeLangs.push(codeLang);
        htmlParts.push(
          `<div class="code-block" id="code-block-${codeBlocks.length - 1}" data-lang="${escapeHtml(codeLang)}"></div>`
        );
        inCode = false;
        codeLines = [];
        codeLang = "";
      } else {
        codeLines.push(line);
      }
      index += 1;
      continue;
    }

    const fence = line.match(/^```\s*(\S*)\s*$/);
    if (fence) {
      flushParagraph();
      flushList();
      flushTable();
      inCode = true;
      codeLang = fence[1] || "";
      codeLines = [];
      index += 1;
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      flushParagraph();
      flushList();
      flushTable();

      const level = heading[1].length;
      const text = heading[2].trim();

      if (level === 1 && !title) {
        title = stripInline(text).trim();
      } else {
        addHeading(level === 1 ? 2 : level, text);
      }

      index += 1;
      continue;
    }

    if (line.trim() === "") {
      flushParagraph();
      flushList();
      flushTable();
      index += 1;
      continue;
    }

    if (/^\s*\|.*\|\s*$/.test(line)) {
      flushParagraph();
      flushList();
      tableLines.push(line);
      index += 1;
      continue;
    }

    flushTable();

    const listItem = parseListMarker(line);
    if (listItem) {
      flushParagraph();
      listItems.push(listItem);
      index += 1;
      continue;
    }

    flushList();

    if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
      flushParagraph();
      htmlParts.push("<hr>");
      index += 1;
      continue;
    }

    const quote = line.match(/^\s*>\s?(.*)$/);
    if (quote) {
      flushParagraph();
      const quoteLines = [];
      while (index < lines.length && /^\s*>/.test(lines[index])) {
        quoteLines.push(lines[index].replace(/^\s*>\s?/, ""));
        index += 1;
      }
      htmlParts.push(
        `<blockquote>${quoteLines.map((item) => `<p>${parseInline(item)}</p>`).join("")}</blockquote>`
      );
      continue;
    }

    paragraph.push(line.trim());
    index += 1;
  }

  if (inCode) {
    // Unterminated fence: still render what we have.
    codeBlocks.push(codeLines.join("\n"));
    codeLangs.push(codeLang);
    htmlParts.push(
      `<div class="code-block" id="code-block-${codeBlocks.length - 1}" data-lang="${escapeHtml(codeLang)}"></div>`
    );
  }

  flushParagraph();
  flushList();
  flushTable();

  return {
    html: htmlParts.join(""),
    title: title || "",
    headings,
    codeBlocks,
    codeLangs,
    codeCount: codeBlocks.length
  };
}