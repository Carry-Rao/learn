import { parseMarkdown } from "./markdown.js";
import { renderCode } from "./code/render.js";

const REPO = "Carry-Rao/learn";
const page = () => document.querySelector("#app");
const root = document.documentElement;

let data = null;
let renderToken = 0;
let scrollCleanup = null;

const FALLBACK_CATEGORY_ICONS = ["fa-code", "fa-microchip", "fa-cube", "fa-terminal"];
const FALLBACK_COLUMN_ICONS = [
  "fa-seedling",
  "fa-cubes",
  "fa-object-group",
  "fa-layer-group",
  "fa-gears",
  "fa-terminal"
];

const escapeHtml = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (ch) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[ch]
  );

function fileNameToTitle(name) {
  const base = String(name).replace(/\.md$/i, "").replace(/^\d+[-_]/, "");
  return base
    .split(/[-_]/)
    .filter(Boolean)
    .map((word) => {
      if (word === word.toUpperCase()) return word;
      if (/^[a-z]{2,3}$/.test(word)) return word.toUpperCase();
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

function readPath() {
  const parts = location.pathname.replace(/\/+$/, "").split("/").filter(Boolean);
  if (parts[0] === "learn") parts.shift();
  return parts;
}

function setDocumentTitle(text) {
  document.title = text ? `${text} · Learn` : "Learn · C++ 与 Linux 内核学习笔记";
}

function decodeHash(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

async function loadData() {
  if (data) return data;
  const response = await fetch("/content.json", { cache: "no-cache" });
  if (!response.ok) throw new Error("内容索引加载失败");
  data = await response.json();
  return data;
}

function articleCount(category) {
  return category.columns.reduce((sum, column) => sum + column.articles.length, 0);
}

function totalArticles(d) {
  return d.categories.reduce((sum, category) => sum + articleCount(category), 0);
}

function totalColumns(d) {
  return d.categories.reduce((sum, category) => sum + category.columns.length, 0);
}

function renderNav(activeSlug) {
  const nav = document.querySelector("#site-nav");
  if (!nav || !data) return;

  nav.innerHTML = data.categories
    .map(
      (category) =>
        `<a class="nav-link${category.slug === activeSlug ? " active" : ""}" href="/${category.slug}" data-path="${category.slug}"${
          category.slug === activeSlug ? ' aria-current="page"' : ""
        }>${escapeHtml(category.name)}</a>`
    )
    .join("");
}

function updateGithubLink(path) {
  const button = document.querySelector("#github-btn");
  if (!button) return;

  if (!path) {
    button.href = `https://github.com/${REPO}`;
    button.title = "在 GitHub 上查看项目";
  } else if (path.endsWith(".md")) {
    button.href = `https://github.com/${REPO}/blob/main/${path}`;
    button.title = "在 GitHub 上编辑此页";
  } else {
    button.href = `https://github.com/${REPO}/tree/main/${path}`;
    button.title = "在 GitHub 上查看目录";
  }
}

function renderBreadcrumb(parts) {
  const element = document.querySelector("#breadcrumb");
  if (!element) return;

  if (parts.length === 0) {
    element.innerHTML = "";
    return;
  }

  const items = [
    `<a class="crumb" href="/" data-path=""><i class="fa-solid fa-house" style="font-size:11px"></i>首页</a>`
  ];

  parts.forEach((part, index) => {
    items.push('<span class="crumb-sep">›</span>');
    const current = index === parts.length - 1;
    if (current) {
      items.push(`<span class="crumb current">${escapeHtml(part.name)}</span>`);
    } else {
      items.push(
        `<a class="crumb" href="/${part.path}" data-path="${part.path}">${escapeHtml(part.name)}</a>`
      );
    }
  });

  element.innerHTML = items.join("");

  element.querySelectorAll("a.crumb[data-path]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      navigate(link.dataset.path ? link.dataset.path.split("/") : []);
    });
  });
}

function bindNavigable(container = document) {
  container.querySelectorAll("a[data-path]").forEach((link) => {
    if (link.dataset.bound === "1") return;
    link.dataset.bound = "1";
    link.addEventListener("click", (event) => {
      const path = link.dataset.path;
      if (!path) {
        event.preventDefault();
        navigate([]);
        return;
      }
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      navigate(path.split("/"));
    });
  });
}

function currentTheme() {
  return root.dataset.theme === "dark" ? "dark" : "light";
}

function updateThemeButton() {
  const button = document.querySelector("#theme-toggle");
  if (!button) return;

  const dark = currentTheme() === "dark";
  button.innerHTML = `<span class="theme-glyph" aria-hidden="true">${dark ? "\u2600\uFE0E" : "\u263E\uFE0E"}</span>`;
  button.title = dark ? "切换到浅色模式" : "切换到深色模式";
  button.setAttribute("aria-label", button.title);
}

function setTheme(theme) {
  root.dataset.theme = theme;
  try {
    localStorage.setItem("learn-theme", theme);
  } catch {
    /* storage may be unavailable */
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = theme === "dark" ? "#0a0c12" : "#f5f6fb";
  updateThemeButton();
}

function navigate(parts) {
  const path = parts.join("/");
  const url = path ? `/${path}` : "/";
  history.pushState(null, "", url);
  render(path);
  window.scrollTo(0, 0);
}

function cleanup() {
  if (scrollCleanup) {
    scrollCleanup();
    scrollCleanup = null;
  }
  const progress = document.querySelector("#reading-progress");
  if (progress) progress.style.width = "0%";
}

function renderSkeleton() {
  page().innerHTML = `
    <div class="article-layout">
      <article class="article-card">
        <div class="skeleton skeleton-title"></div>
        <div class="skeleton skeleton-line"></div>
        <div class="skeleton skeleton-line"></div>
        <div class="skeleton skeleton-line short"></div>
        <div style="height:26px"></div>
        <div class="skeleton skeleton-line"></div>
        <div class="skeleton skeleton-line"></div>
        <div class="skeleton skeleton-line"></div>
        <div class="skeleton skeleton-line short"></div>
      </article>
    </div>
  `;
}

function renderError(message) {
  page().innerHTML = `
    <div class="empty-state">
      <span class="empty-icon"><i class="fa-solid fa-compass"></i></span>
      <h2>页面走丢了</h2>
      <p>${escapeHtml(message)}</p>
      <a class="btn" href="/" data-path=""><i class="fa-solid fa-arrow-left"></i> 返回首页</a>
    </div>
  `;
  bindNavigable(page());
}

function categoryCard(category, index) {
  const icon = category.icon || FALLBACK_CATEGORY_ICONS[index % FALLBACK_CATEGORY_ICONS.length];
  const count = articleCount(category);
  const chips = category.columns
    .slice(0, 4)
    .map((column) => `<span class="chip">${escapeHtml(column.name)}</span>`)
    .join("");
  const more =
    category.columns.length > 4
      ? `<span class="chip">+${category.columns.length - 4}</span>`
      : "";

  return `
    <a class="cat-card" href="/${category.slug}" data-path="${category.slug}">
      <div class="cat-top">
        <span class="cat-icon"><i class="fa-solid ${icon}"></i></span>
        <span class="cat-count">${count} 篇</span>
      </div>
      <h2>${escapeHtml(category.name)}</h2>
      <p>${escapeHtml(category.desc || "系统整理的学习笔记与示例。")}</p>
      <div class="cat-columns">${chips}${more}</div>
      <span class="cat-link">浏览内容 <i class="fa-solid fa-arrow-right"></i></span>
    </a>
  `;
}

function columnCard(category, column, index) {
  const icon = column.icon || FALLBACK_COLUMN_ICONS[index % FALLBACK_COLUMN_ICONS.length];
  const preview = column.articles
    .slice(0, 3)
    .map(
      (article, articleIndex) =>
        `<li><span class="num">${String(articleIndex + 1).padStart(2, "0")}</span>${escapeHtml(
          fileNameToTitle(article)
        )}</li>`
    )
    .join("");
  const more =
    column.articles.length > 3
      ? `<li><span class="num">…</span>还有 ${column.articles.length - 3} 篇</li>`
      : "";

  return `
    <a class="column-card" href="/${category.slug}/${column.slug}" data-path="${category.slug}/${column.slug}">
      <div class="column-head">
        <span class="column-icon"><i class="fa-solid ${icon}"></i></span>
        <span class="badge">${column.articles.length} 篇</span>
      </div>
      <h2>${escapeHtml(column.name)}</h2>
      <p>${escapeHtml(column.desc || "按主题整理的文章。")}</p>
      <ul class="column-preview">${preview}${more}</ul>
      <span class="card-link">查看专栏 <i class="fa-solid fa-arrow-right"></i></span>
    </a>
  `;
}

function renderHome(d) {
  renderBreadcrumb([]);
  updateGithubLink("");
  setDocumentTitle("");

  page().innerHTML = `
    <section class="hero">
      <span class="eyebrow"><span class="eyebrow-dot"></span>持续更新的学习笔记</span>
      <h1>把 C++ 与 Linux 内核<br><span class="grad">学得更系统一点</span></h1>
      <p>从语言基础到模板元编程，从第一个内核模块到驱动、并发与 DMA。每一篇都配可运行的代码与原理说明。</p>
      <div class="hero-stats">
        <div class="stat"><strong>${totalArticles(d)}</strong><span>篇文章</span></div>
        <div class="stat"><strong>${totalColumns(d)}</strong><span>个专栏</span></div>
        <div class="stat"><strong>${d.categories.length}</strong><span>个方向</span></div>
      </div>
    </section>
    <section class="category-grid">
      ${d.categories.map((category, index) => categoryCard(category, index)).join("")}
    </section>
  `;

  bindNavigable(page());
}

function renderCategory(d, slug) {
  const category = d.categories.find((item) => item.slug === slug);
  if (!category) throw new Error("没有找到这个分类");

  renderBreadcrumb([{ path: category.slug, name: category.name }]);
  updateGithubLink(slug);
  setDocumentTitle(category.name);

  page().innerHTML = `
    <section class="page-head">
      <span class="eyebrow">分类</span>
      <h1>${escapeHtml(category.name)}</h1>
      <p>${escapeHtml(category.desc || "系统整理的学习笔记与示例。")}</p>
      <div class="page-meta">
        <span>${category.columns.length} 个专栏</span>
        <span>${articleCount(category)} 篇文章</span>
      </div>
    </section>
    <section class="column-grid">
      ${category.columns.map((column, index) => columnCard(category, column, index)).join("")}
    </section>
  `;

  bindNavigable(page());
}

function renderColumn(d, categorySlug, columnSlug) {
  const category = d.categories.find((item) => item.slug === categorySlug);
  if (!category) throw new Error("没有找到这个分类");

  const column = category.columns.find((item) => item.slug === columnSlug);
  if (!column) throw new Error("没有找到这个专栏");

  renderBreadcrumb([
    { path: category.slug, name: category.name },
    { path: `${category.slug}/${column.slug}`, name: column.name }
  ]);
  updateGithubLink(`${categorySlug}/${columnSlug}`);
  setDocumentTitle(column.name);

  page().innerHTML = `
    <section class="page-head">
      <span class="eyebrow">${escapeHtml(category.name)} · 专栏</span>
      <h1>${escapeHtml(column.name)}</h1>
      <p>${escapeHtml(column.desc || "按主题整理的文章。")}</p>
      <div class="page-meta">
        <span>${column.articles.length} 篇文章</span>
        <span>按顺序阅读，也可以直接跳转</span>
      </div>
    </section>
    <section class="article-rows">
      ${column.articles
        .map(
          (article, index) => `
            <a class="article-row" href="/${categorySlug}/${columnSlug}/${article}" data-path="${categorySlug}/${columnSlug}/${article}">
              <span class="idx">${String(index + 1).padStart(2, "0")}</span>
              <span class="title">${escapeHtml(fileNameToTitle(article))}</span>
              <span class="arrow"><i class="fa-solid fa-arrow-right"></i></span>
            </a>
          `
        )
        .join("")}
    </section>
  `;

  bindNavigable(page());
}

function renderToc(headings) {
  return headings
    .map(
      (heading) =>
        `<a class="level-${heading.level}" href="#${heading.id}">${escapeHtml(heading.text)}</a>`
    )
    .join("");
}

function setupArticleChrome(headings) {
  const headingElements = headings
    .map((heading) => document.getElementById(heading.id))
    .filter(Boolean);
  const links = [...document.querySelectorAll(".toc-links a")];
  const progress = document.querySelector("#reading-progress");
  const headerHeight = parseInt(
    getComputedStyle(document.documentElement).getPropertyValue("--header-h"),
    10
  ) || 64;

  let ticking = false;

  const update = () => {
    ticking = false;

    if (progress) {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const percent = scrollable > 0 ? Math.min(100, Math.max(0, (window.scrollY / scrollable) * 100)) : 0;
      progress.style.width = `${percent}%`;
    }

    if (headingElements.length === 0) return;

    let active = headingElements[0];
    for (const heading of headingElements) {
      if (heading.getBoundingClientRect().top <= headerHeight + 32) {
        active = heading;
      } else {
        break;
      }
    }

    for (const link of links) {
      link.classList.toggle("active", link.getAttribute("href") === `#${active.id}`);
    }
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  scrollCleanup = () => window.removeEventListener("scroll", onScroll);

  document.querySelectorAll('.toc-links a, .prose a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const hash = link.getAttribute("href");
      if (!hash || !hash.startsWith("#")) return;
      const target = document.getElementById(decodeHash(hash.slice(1)));
      if (!target) return;

      event.preventDefault();
      history.replaceState(null, "", hash);
      target.scrollIntoView({ behavior: "smooth", block: "start" });

      const details = link.closest("details");
      if (details) details.open = false;
    });
  });

  update();
}

async function renderArticle(d, categorySlug, columnSlug, slug) {
  const category = d.categories.find((item) => item.slug === categorySlug);
  if (!category) throw new Error("没有找到这个分类");

  const column = category.columns.find((item) => item.slug === columnSlug);
  if (!column) throw new Error("没有找到这个专栏");

  const baseSlug = slug.replace(/\.md$/i, "");
  const file = `${baseSlug}.md`;
  const articleIndex = column.articles.indexOf(baseSlug);

  renderBreadcrumb([
    { path: category.slug, name: category.name },
    { path: `${category.slug}/${column.slug}`, name: column.name },
    { path: `${category.slug}/${column.slug}/${baseSlug}`, name: fileNameToTitle(baseSlug) }
  ]);
  updateGithubLink(`${categorySlug}/${columnSlug}/${file}`);
  renderSkeleton();

  const token = renderToken;
  const response = await fetch(`/${categorySlug}/${columnSlug}/${file}`);
  if (!response.ok) throw new Error("这篇文章不存在，或者暂时无法加载");
  const raw = await response.text();
  if (token !== renderToken) return;

  const markdown = parseMarkdown(raw);
  const title = markdown.title || fileNameToTitle(baseSlug);
  const tocHeadings = markdown.headings.filter((heading) => heading.level <= 3);
  const tocHtml = renderToc(tocHeadings);

  const previous = articleIndex > 0 ? column.articles[articleIndex - 1] : null;
  const next = articleIndex >= 0 && articleIndex < column.articles.length - 1
    ? column.articles[articleIndex + 1]
    : null;

  const readingMinutes = Math.max(1, Math.round(raw.replace(/\s+/g, "").length / 420));

  setDocumentTitle(title);
  renderBreadcrumb([
    { path: category.slug, name: category.name },
    { path: `${category.slug}/${column.slug}`, name: column.name },
    { path: `${category.slug}/${column.slug}/${baseSlug}`, name: title }
  ]);

  page().innerHTML = `
    <div class="article-layout${tocHeadings.length ? "" : " no-toc"}">
      <article class="article-card">
        <header class="article-header">
          <div class="article-kicker">${escapeHtml(category.name)} / ${escapeHtml(column.name)}</div>
          <h1>${escapeHtml(title)}</h1>
          <div class="article-meta">
            <span><i class="fa-regular fa-clock"></i>约 ${readingMinutes} 分钟</span>
            <span><i class="fa-regular fa-file-lines"></i>${markdown.codeCount} 段代码</span>
            <a href="https://github.com/${REPO}/blob/main/${categorySlug}/${columnSlug}/${file}" target="_blank" rel="noopener">
              <i class="fa-brands fa-github"></i>编辑此页
            </a>
          </div>
        </header>

        ${
          tocHeadings.length
            ? `<details class="toc-mobile"><summary>本页目录</summary><div class="toc-links">${tocHtml}</div></details>`
            : ""
        }

        <div class="prose">${markdown.html}</div>

        <nav class="article-nav" aria-label="文章导航">
          ${
            previous
              ? `<a class="nav-card prev" href="/${categorySlug}/${columnSlug}/${previous}" data-path="${categorySlug}/${columnSlug}/${previous}">
                   <span class="label"><i class="fa-solid fa-arrow-left"></i> 上一篇</span>
                   <span class="title">${escapeHtml(fileNameToTitle(previous))}</span>
                 </a>`
              : '<span class="nav-spacer" aria-hidden="true"></span>'
          }
          ${
            next
              ? `<a class="nav-card next" href="/${categorySlug}/${columnSlug}/${next}" data-path="${categorySlug}/${columnSlug}/${next}">
                   <span class="label">下一篇 <i class="fa-solid fa-arrow-right"></i></span>
                   <span class="title">${escapeHtml(fileNameToTitle(next))}</span>
                 </a>`
              : '<span class="nav-spacer" aria-hidden="true"></span>'
          }
        </nav>
      </article>

      ${
        tocHeadings.length
          ? `<aside class="article-aside"><nav class="toc" aria-label="本页目录"><div class="toc-title">本页目录</div><div class="toc-links">${tocHtml}</div></nav></aside>`
          : ""
      }
    </div>
  `;

  bindNavigable(page());

  await Promise.all(
    markdown.codeBlocks.map(async (code, index) => {
      const element = document.getElementById(`code-block-${index}`);
      if (!element) return;
      try {
        await renderCode(code, markdown.codeLangs[index] || "", element);
      } catch (error) {
        console.error("[CodeBlock] render failed", error);
        element.textContent = code;
      }
    })
  );

  setupArticleChrome(tocHeadings);

  if (location.hash) {
    const target = document.getElementById(decodeHash(location.hash.slice(1)));
    if (target) requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
  }
}

async function render(path) {
  const token = ++renderToken;
  cleanup();

  const parts = path ? path.split("/") : [];

  try {
    const d = await loadData();
    if (token !== renderToken) return;

    renderNav(parts[0] || "");

    if (parts.length === 0) {
      renderHome(d);
      return;
    }

    if (parts.length === 1) {
      renderCategory(d, parts[0]);
      return;
    }

    if (parts.length === 2) {
      renderColumn(d, parts[0], parts[1]);
      return;
    }

    if (parts.length === 3) {
      await renderArticle(d, parts[0], parts[1], parts[2]);
      return;
    }

    throw new Error("这个地址没有对应的页面");
  } catch (error) {
    if (token !== renderToken) return;
    renderBreadcrumb([]);
    setDocumentTitle("出错了");
    updateGithubLink("");
    renderError(error.message || "加载失败");
  }
}

export function init() {
  updateThemeButton();

  document.querySelector("#theme-toggle")?.addEventListener("click", () => {
    setTheme(currentTheme() === "dark" ? "light" : "dark");
  });

  document.querySelector("[data-home]")?.addEventListener("click", (event) => {
    event.preventDefault();
    navigate([]);
  });

  document.querySelector("#site-nav")?.addEventListener("click", (event) => {
    const link = event.target.closest("a[data-path]");
    if (!link) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(link.dataset.path.split("/"));
  });

  window.addEventListener("popstate", () => {
    render(readPath().join("/"));
    window.scrollTo(0, 0);
  });

  render(readPath().join("/"));
}