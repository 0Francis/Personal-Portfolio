(function () {
  const CONTENT_KEY = "fk_portfolio_content_v1";

  const defaultContent = {
    profile: {
      name: "Francis Kamau",
      titles: ["Product Engineer", "Full-Stack Developer", "Clean Energy Innovator"],
      summary:
        "Building practical systems across AI, IoT, and clean energy for communities that deserve technology with less drama and more receipts.",
      location: "Nairobi, Kenya",
      school: "Strathmore University",
      role: "Software Engineer",
      badge: "Building Solutions"
    },
    projects: [
      {
        title: "BARQATA",
        icon: "sun",
        image: "assets/images/barqata1.jpg",
        link: "https://www.barqata.org/",
        description:
          "Solar-powered micro-enterprise hubs for farming communities in Kenya's ASAL regions.",
        tags: ["Clean Energy", "Agriculture", "System Design"],
        date: "2025 - Present"
      },
      {
        title: "Stawi Hub & Mwangaza AI",
        icon: "message-square",
        image: "assets/images/stawi-hub.jpg",
        link: "",
        description: "Waste-analysis chatbot using AWS Bedrock and prompt engineering.",
        tags: ["AI", "Sustainability", "AWS"],
        date: "March 2024 - April 2024"
      },
      {
        title: "iOS Property Management",
        icon: "smartphone",
        image: "assets/images/rentmate.png",
        link: "",
        description:
          "Prototype iOS application for property owners and tenants to manage rental units.",
        tags: ["iOS", "Swift", "Real Estate"],
        date: "Ongoing"
      },
      {
        title: "Student Management System",
        icon: "users",
        image: "assets/images/students.jpg",
        link: "",
        description:
          "C++ system for student enrolment based on capacity and ratio constraints.",
        tags: ["C++", "File Handling", "Data Validation"],
        date: "June 2024"
      },
      {
        title: "Prison Database System",
        icon: "database",
        image: "assets/images/prison.jpeg",
        link: "",
        description:
          "PostgreSQL database for inmate record management with optimized queries.",
        tags: ["PostgreSQL", "Schema Design", "Query Optimization"],
        date: "July 2024"
      }
    ],
    posts: [
      {
        title: "Why I am rebuilding this portfolio",
        slug: "rebuilding-this-portfolio",
        date: "2026-08-20",
        status: "published",
        tags: ["Portfolio", "Rebuild"],
        excerpt:
          "A quick note on turning this site from a static showcase into a small operating system for my work.",
        body:
          "This portfolio started as a clean static page. The next version needs to behave more like a living workspace: projects I can update, notes I can publish, and enough analytics to know what people actually care about. The goal is simple: less museum, more control room."
      },
      {
        title: "Building useful things without making them noisy",
        slug: "useful-things-not-noisy",
        date: "2026-08-18",
        status: "published",
        tags: ["Design", "Engineering"],
        excerpt:
          "Minimal interfaces can still have personality. The trick is confidence, not confetti.",
        body:
          "A good product should feel calm until it needs to speak. For this portfolio, that means cream surfaces, sharp content, green signals, and tiny bits of wit where they help the page feel human."
      }
    ]
  };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function mergeContent(stored) {
    const merged = clone(defaultContent);
    if (!stored || typeof stored !== "object") return merged;
    merged.profile = { ...merged.profile, ...(stored.profile || {}) };
    merged.projects = Array.isArray(stored.projects) ? stored.projects : merged.projects;
    merged.posts = Array.isArray(stored.posts) ? stored.posts : merged.posts;
    return merged;
  }

  function getContent() {
    try {
      return mergeContent(JSON.parse(localStorage.getItem(CONTENT_KEY)));
    } catch (error) {
      console.warn("Could not read portfolio content", error);
      return clone(defaultContent);
    }
  }

  function saveContent(content) {
    localStorage.setItem(CONTENT_KEY, JSON.stringify(mergeContent(content)));
  }

  function resetContent() {
    localStorage.removeItem(CONTENT_KEY);
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function slugify(value) {
    return String(value || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function safeUrl(value) {
    const url = String(value || "").trim();
    if (!url) return "";
    if (/^(https?:|mailto:|tel:)/i.test(url)) return url;
    if (/^[./#]/.test(url) && !url.includes("javascript:")) return url;
    return "";
  }

  function formatDate(value) {
    if (!value) return "";
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  }

  function tagMarkup(tags) {
    return (tags || [])
      .map((tag) => `<span class="content-tag">${escapeHtml(tag)}</span>`)
      .join("");
  }

  function applyProfile() {
    const { profile } = getContent();
    const name = document.getElementById("name-text");
    const summary = document.getElementById("hero-summary");
    const badge = document.getElementById("hero-badge");

    if (name) name.textContent = profile.name;
    if (summary) summary.textContent = profile.summary;
    if (badge) badge.textContent = profile.badge;
  }

  function projectCard(project, index) {
    const image = safeUrl(project.image) || "assets/images/calm.webp";
    const icon = project.icon || "folder";
    const imageMarkup = `<img src="${escapeHtml(image)}" alt="${escapeHtml(project.title)}" class="w-full h-48 object-cover">`;
    const link = safeUrl(project.link);
    const wrappedImage = link
      ? `<a href="${escapeHtml(link)}" target="_blank" rel="noopener">${imageMarkup}</a>`
      : imageMarkup;

    return `
      <article class="project-card bg-white rounded-lg overflow-hidden shadow-md border border-gray-100" data-aos="fade-up" data-aos-delay="${(index + 1) * 80}">
        ${wrappedImage}
        <div class="p-6">
          <div class="flex items-center mb-2">
            <i data-feather="${escapeHtml(icon)}" class="mr-2"></i>
            <h3 class="text-xl font-semibold text-gray-800">${escapeHtml(project.title)}</h3>
          </div>
          <p class="text-gray-600 mb-4">${escapeHtml(project.description)}</p>
          <div class="flex flex-wrap gap-2 mb-4">${tagMarkup(project.tags)}</div>
          <div class="flex items-center text-sm text-gray-500">
            <i data-feather="calendar" class="mr-1 w-4 h-4"></i>
            <span>${escapeHtml(project.date)}</span>
          </div>
        </div>
      </article>
    `;
  }

  function renderProjects() {
    const container = document.getElementById("project-grid");
    if (!container) return;
    const { projects } = getContent();
    container.innerHTML = `
      ${projects.map(projectCard).join("")}
      <article class="project-card bg-white rounded-lg overflow-hidden shadow-md border border-gray-100 flex flex-col justify-center items-center">
        <div class="p-6 text-center">
          <div class="soft-icon inline-flex mb-4">
            <i data-feather="github" class="w-8 h-8"></i>
          </div>
          <h3 class="text-xl font-semibold text-gray-800 mb-2">More Projects</h3>
          <p class="text-gray-600 mb-4">More experiments, prototypes, and code samples live on GitHub.</p>
          <a href="https://github.com/0Francis" target="_blank" rel="noopener" class="inline-flex items-center text-blue-600 hover:text-blue-800">
            <i data-feather="external-link" class="mr-2"></i>
            View GitHub
          </a>
        </div>
      </article>
    `;
    if (typeof feather !== "undefined") feather.replace();
  }

  function getPublishedPosts() {
    return getContent()
      .posts.filter((post) => post.status === "published")
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }

  function renderBlogPreview() {
    const container = document.getElementById("blog-preview-list");
    if (!container) return;
    const posts = getPublishedPosts().slice(0, 3);
    container.innerHTML = posts
      .map(
        (post) => `
          <a class="blog-teaser" href="blog.html?post=${encodeURIComponent(post.slug)}">
            <span>${escapeHtml(formatDate(post.date))}</span>
            <h3>${escapeHtml(post.title)}</h3>
            <p>${escapeHtml(post.excerpt)}</p>
          </a>
        `
      )
      .join("");
  }

  function renderBlogPage() {
    const list = document.getElementById("blog-list");
    const article = document.getElementById("blog-article");
    if (!list && !article) return;

    const posts = getPublishedPosts();
    const params = new URLSearchParams(window.location.search);
    const selectedSlug = params.get("post") || posts[0]?.slug;
    const selected = posts.find((post) => post.slug === selectedSlug) || posts[0];

    if (list) {
      list.innerHTML = posts
        .map(
          (post) => `
            <a class="blog-list-item ${post.slug === selected?.slug ? "is-active" : ""}" href="blog.html?post=${encodeURIComponent(post.slug)}">
              <span>${escapeHtml(formatDate(post.date))}</span>
              <strong>${escapeHtml(post.title)}</strong>
              <small>${escapeHtml(post.excerpt)}</small>
            </a>
          `
        )
        .join("");
    }

    if (article && selected) {
      article.innerHTML = `
        <div class="article-meta">${escapeHtml(formatDate(selected.date))}</div>
        <h1>${escapeHtml(selected.title)}</h1>
        <div class="article-tags">${tagMarkup(selected.tags)}</div>
        <p class="article-excerpt">${escapeHtml(selected.excerpt)}</p>
        ${escapeHtml(selected.body)
          .split(/\n{2,}/)
          .map((paragraph) => `<p>${paragraph.replace(/\n/g, "<br>")}</p>`)
          .join("")}
      `;
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    applyProfile();
    renderProjects();
    renderBlogPreview();
    renderBlogPage();
  });

  window.PortfolioStore = {
    defaultContent: clone(defaultContent),
    getContent,
    saveContent,
    resetContent,
    escapeHtml,
    slugify,
    formatDate
  };
})();
