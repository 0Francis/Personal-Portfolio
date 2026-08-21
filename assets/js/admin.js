(function () {
  const SESSION_KEY = "fk_admin_session_v1";
  const PIN_KEY = "fk_admin_pin_hash_v1";

  const state = {
    projectIndex: 0,
    postIndex: 0
  };

  const $ = (selector) => document.querySelector(selector);

  function content() {
    return window.PortfolioStore.getContent();
  }

  function save(nextContent) {
    window.PortfolioStore.saveContent(nextContent);
    renderAll();
  }

  async function sha256(value) {
    const bytes = new TextEncoder().encode(value);
    const hash = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(hash))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  }

  function isUnlocked() {
    return sessionStorage.getItem(SESSION_KEY) === "true";
  }

  function setStatus(message, tone) {
    document.querySelectorAll(".admin-status").forEach((status) => {
      status.textContent = message;
      status.dataset.tone = tone || "neutral";
    });
  }

  async function handleLogin(event) {
    event.preventDefault();
    const pinInput = $("#admin-pin");
    const pin = pinInput.value.trim();
    if (pin.length < 6) {
      setStatus("Use at least 6 characters.", "error");
      return;
    }

    const existingHash = localStorage.getItem(PIN_KEY);
    const hash = await sha256(pin);

    if (!existingHash) {
      localStorage.setItem(PIN_KEY, hash);
      sessionStorage.setItem(SESSION_KEY, "true");
      setStatus("PIN created for this browser.", "success");
      showConsole();
      return;
    }

    if (hash === existingHash) {
      sessionStorage.setItem(SESSION_KEY, "true");
      setStatus("Unlocked.", "success");
      showConsole();
      return;
    }

    setStatus("Nope. Wrong PIN.", "error");
  }

  function showConsole() {
    $("#login-panel").classList.toggle("hidden", isUnlocked());
    $("#console-panel").classList.toggle("hidden", !isUnlocked());
    if (isUnlocked()) renderAll();
  }

  function field(label, name, value, type) {
    return `
      <label class="admin-field">
        <span>${label}</span>
        <input name="${name}" type="${type || "text"}" value="${window.PortfolioStore.escapeHtml(value)}">
      </label>
    `;
  }

  function textarea(label, name, value, rows) {
    return `
      <label class="admin-field">
        <span>${label}</span>
        <textarea name="${name}" rows="${rows || 4}">${window.PortfolioStore.escapeHtml(value)}</textarea>
      </label>
    `;
  }

  function renderProfile() {
    const { profile } = content();
    $("#profile-editor").innerHTML = `
      <form id="profile-form" class="admin-form">
        ${field("Name", "name", profile.name)}
        ${field("Titles", "titles", profile.titles.join(", "))}
        ${textarea("Hero summary", "summary", profile.summary, 3)}
        ${field("Location", "location", profile.location)}
        ${field("School", "school", profile.school)}
        ${field("Role", "role", profile.role)}
        ${field("Badge", "badge", profile.badge)}
        <button class="admin-button primary" type="submit">Save Profile</button>
      </form>
    `;

    $("#profile-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const next = content();
      next.profile = {
        name: form.get("name").trim(),
        titles: form
          .get("titles")
          .split(",")
          .map((title) => title.trim())
          .filter(Boolean),
        summary: form.get("summary").trim(),
        location: form.get("location").trim(),
        school: form.get("school").trim(),
        role: form.get("role").trim(),
        badge: form.get("badge").trim()
      };
      save(next);
      setStatus("Profile saved.", "success");
    });
  }

  function renderProjects() {
    const data = content();
    if (!data.projects[state.projectIndex]) state.projectIndex = 0;
    const project = data.projects[state.projectIndex] || {
      title: "",
      icon: "folder",
      image: "",
      link: "",
      description: "",
      tags: [],
      date: ""
    };

    $("#project-tabs").innerHTML = data.projects
      .map(
        (item, index) =>
          `<button class="${index === state.projectIndex ? "is-active" : ""}" data-project="${index}">${window.PortfolioStore.escapeHtml(item.title || `Project ${index + 1}`)}</button>`
      )
      .join("");

    $("#project-editor").innerHTML = `
      <form id="project-form" class="admin-form">
        ${field("Title", "title", project.title)}
        ${field("Feather icon", "icon", project.icon)}
        ${field("Image path", "image", project.image)}
        ${field("Link", "link", project.link)}
        ${textarea("Description", "description", project.description, 3)}
        ${field("Tags", "tags", (project.tags || []).join(", "))}
        ${field("Date", "date", project.date)}
        <div class="admin-actions">
          <button class="admin-button primary" type="submit">Save Project</button>
          <button class="admin-button" type="button" id="new-project">Add Project</button>
          <button class="admin-button danger" type="button" id="delete-project">Delete</button>
        </div>
      </form>
    `;

    $("#project-tabs").querySelectorAll("button").forEach((button) => {
      button.addEventListener("click", () => {
        state.projectIndex = Number(button.dataset.project);
        renderProjects();
      });
    });

    $("#project-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const next = content();
      next.projects[state.projectIndex] = {
        title: form.get("title").trim(),
        icon: form.get("icon").trim() || "folder",
        image: form.get("image").trim(),
        link: form.get("link").trim(),
        description: form.get("description").trim(),
        tags: form
          .get("tags")
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        date: form.get("date").trim()
      };
      save(next);
      setStatus("Project saved.", "success");
    });

    $("#new-project").addEventListener("click", () => {
      const next = content();
      next.projects.push({
        title: "Untitled Project",
        icon: "folder",
        image: "assets/images/calm.webp",
        link: "",
        description: "A short project description.",
        tags: ["New"],
        date: "Draft"
      });
      state.projectIndex = next.projects.length - 1;
      save(next);
    });

    $("#delete-project").addEventListener("click", () => {
      const next = content();
      next.projects.splice(state.projectIndex, 1);
      state.projectIndex = Math.max(0, state.projectIndex - 1);
      save(next);
      setStatus("Project deleted.", "success");
    });
  }

  function renderPosts() {
    const data = content();
    if (!data.posts[state.postIndex]) state.postIndex = 0;
    const post = data.posts[state.postIndex] || {
      title: "",
      slug: "",
      date: new Date().toISOString().slice(0, 10),
      status: "draft",
      tags: [],
      excerpt: "",
      body: ""
    };

    $("#post-tabs").innerHTML = data.posts
      .map(
        (item, index) =>
          `<button class="${index === state.postIndex ? "is-active" : ""}" data-post="${index}">${window.PortfolioStore.escapeHtml(item.title || `Post ${index + 1}`)}</button>`
      )
      .join("");

    $("#post-editor").innerHTML = `
      <form id="post-form" class="admin-form">
        ${field("Title", "title", post.title)}
        ${field("Slug", "slug", post.slug)}
        ${field("Date", "date", post.date, "date")}
        <label class="admin-field">
          <span>Status</span>
          <select name="status">
            <option value="published" ${post.status === "published" ? "selected" : ""}>Published</option>
            <option value="draft" ${post.status === "draft" ? "selected" : ""}>Draft</option>
          </select>
        </label>
        ${field("Tags", "tags", (post.tags || []).join(", "))}
        ${textarea("Excerpt", "excerpt", post.excerpt, 3)}
        ${textarea("Body", "body", post.body, 8)}
        <div class="admin-actions">
          <button class="admin-button primary" type="submit">Save Post</button>
          <button class="admin-button" type="button" id="new-post">Add Post</button>
          <button class="admin-button danger" type="button" id="delete-post">Delete</button>
        </div>
      </form>
    `;

    $("#post-tabs").querySelectorAll("button").forEach((button) => {
      button.addEventListener("click", () => {
        state.postIndex = Number(button.dataset.post);
        renderPosts();
      });
    });

    $("#post-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const next = content();
      const title = form.get("title").trim();
      next.posts[state.postIndex] = {
        title,
        slug: form.get("slug").trim() || window.PortfolioStore.slugify(title),
        date: form.get("date"),
        status: form.get("status"),
        tags: form
          .get("tags")
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        excerpt: form.get("excerpt").trim(),
        body: form.get("body").trim()
      };
      save(next);
      setStatus("Post saved.", "success");
    });

    $("#new-post").addEventListener("click", () => {
      const next = content();
      next.posts.push({
        title: "Untitled Post",
        slug: `untitled-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        status: "draft",
        tags: ["Notes"],
        excerpt: "Short post summary.",
        body: "Start writing here."
      });
      state.postIndex = next.posts.length - 1;
      save(next);
    });

    $("#delete-post").addEventListener("click", () => {
      const next = content();
      next.posts.splice(state.postIndex, 1);
      state.postIndex = Math.max(0, state.postIndex - 1);
      save(next);
      setStatus("Post deleted.", "success");
    });
  }

  function renderTraffic() {
    const traffic = window.PortfolioAnalytics.getTraffic();
    const listRows = (bucket) =>
      Object.entries(bucket)
        .sort((a, b) => b[1] - a[1])
        .map(([key, count]) => `<li><span>${window.PortfolioStore.escapeHtml(key)}</span><strong>${count}</strong></li>`)
        .join("");

    $("#traffic-panel").innerHTML = `
      <div class="metric-grid">
        <div><span>Total views</span><strong>${traffic.totalViews}</strong></div>
        <div><span>Last visit</span><strong>${traffic.lastVisit ? new Date(traffic.lastVisit).toLocaleString() : "None"}</strong></div>
      </div>
      <div class="traffic-columns">
        <section>
          <h3>Pages</h3>
          <ul>${listRows(traffic.pages)}</ul>
        </section>
        <section>
          <h3>Devices</h3>
          <ul>${listRows(traffic.devices)}</ul>
        </section>
        <section>
          <h3>Referrers</h3>
          <ul>${listRows(traffic.referrers)}</ul>
        </section>
      </div>
      <button class="admin-button danger" type="button" id="clear-traffic">Clear Traffic</button>
    `;

    $("#clear-traffic").addEventListener("click", () => {
      window.PortfolioAnalytics.clearTraffic();
      renderTraffic();
    });
  }

  function renderJsonTools() {
    $("#json-tools").innerHTML = `
      <div class="admin-actions">
        <button class="admin-button" type="button" id="export-json">Export JSON</button>
        <button class="admin-button" type="button" id="import-json">Import JSON</button>
        <button class="admin-button danger" type="button" id="reset-content">Reset Content</button>
      </div>
      <textarea id="json-buffer" rows="10" spellcheck="false"></textarea>
    `;

    $("#export-json").addEventListener("click", () => {
      $("#json-buffer").value = JSON.stringify(content(), null, 2);
      setStatus("JSON exported into the box.", "success");
    });

    $("#import-json").addEventListener("click", () => {
      try {
        save(JSON.parse($("#json-buffer").value));
        setStatus("JSON imported.", "success");
      } catch (error) {
        setStatus("That JSON is not valid.", "error");
      }
    });

    $("#reset-content").addEventListener("click", () => {
      window.PortfolioStore.resetContent();
      state.projectIndex = 0;
      state.postIndex = 0;
      renderAll();
      setStatus("Content reset to defaults.", "success");
    });
  }

  function renderAll() {
    renderProfile();
    renderProjects();
    renderPosts();
    renderTraffic();
    renderJsonTools();
    if (typeof feather !== "undefined") feather.replace();
  }

  document.addEventListener("DOMContentLoaded", () => {
    $("#login-form").addEventListener("submit", handleLogin);
    $("#logout-button").addEventListener("click", () => {
      sessionStorage.removeItem(SESSION_KEY);
      showConsole();
    });
    showConsole();
  });
})();
