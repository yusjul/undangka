/**
 * ============================================================================
 * UNDANGANTA — MAIN FRONTEND CONTROLLER (TERHUBUNG KE CMS /admin.html)
 * ============================================================================
 */
(function () {
  const STORAGE_KEY = "UNDANGANTA_CMS_DATA_V1";
  const IS_RELATIVE_APP =
    Boolean(document.querySelector('script[src^="js/"]')) ||
    window.location.protocol === "file:" ||
    window.location.pathname.endsWith(".html");

  function resolveAssetUrl(url) {
    if (!url) return "";
    const s = String(url).trim();
    if (/^(https?:|data:|blob:|mailto:|tel:|#)/i.test(s)) return s;
    if (IS_RELATIVE_APP) {
      return s.startsWith("/") ? s.slice(1) : s;
    }
    return s.startsWith("/") ? s : `/${s}`;
  }

  function loadActiveConfig() {
    const base = window.UNDANGANTA_CONFIG || {};
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(base.themes)) {
          const savedThemes = Array.isArray(parsed.themes) ? parsed.themes : [];
          const existingIds = new Set(savedThemes.map((t) => t && t.id));
          base.themes.forEach((bt) => {
            if (!bt || !bt.id) return;
            if (!existingIds.has(bt.id)) {
              savedThemes.push(bt);
            } else {
              const sItem = savedThemes.find((t) => t && t.id === bt.id);
              if (sItem) {
                // If TM-04 in old cache was Royal Andalusia before reordering to TM-05, sync it cleanly
                if (bt.id === "TM-04" && String(sItem.previewUrl || "").includes("royal-andalusia")) {
                  Object.assign(sItem, bt);
                }
                const oldDefaultThumbs = [
                  "cover-bg.jpg",
                  "glasshouse-bg.jpg",
                  "makassar-cover-bg.jpg",
                  "couple-portrait.jpg",
                  "garden-couple.jpg",
                  "makassar-couple.jpg"
                ];
                if (!sItem.previewUrl && bt.previewUrl) sItem.previewUrl = bt.previewUrl;
                if (!sItem.thumbnail || oldDefaultThumbs.some((bg) => String(sItem.thumbnail).endsWith(bg))) {
                  sItem.thumbnail = bt.thumbnail;
                }
                if (!sItem.heroImage && bt.heroImage) sItem.heroImage = bt.heroImage;
                if (!sItem.musicUrl && bt.musicUrl) sItem.musicUrl = bt.musicUrl;
                if (String(sItem.title || "").toLowerCase().includes("parallax")) sItem.title = bt.title;
                if (String(sItem.badge || "").toLowerCase().includes("parallax")) sItem.badge = bt.badge;
                if (Array.isArray(sItem.tags) && sItem.tags.some((tg) => String(tg).toLowerCase().includes("parallax"))) {
                  sItem.tags = bt.tags;
                }
              }
            }
          });
          parsed.themes = savedThemes;
        }
        // Migrate legacy brand/pricing cached copy to fresh Undangka defaults
        if (parsed.email === "halo@undanganta.id" && base.email) {
          parsed.email = base.email;
        }
        if (
          Array.isArray(parsed.faqs) &&
          Array.isArray(base.faqs) &&
          parsed.faqs.some((f) => /undanganta|custom eksklusif/i.test(`${f?.question || ""} ${f?.answer || ""}`))
        ) {
          parsed.faqs = base.faqs;
        }
        if (
          Array.isArray(parsed.reviews) &&
          Array.isArray(base.reviews) &&
          parsed.reviews.some((r) => /undanganta|paket pro/i.test(`${r?.quote || ""} ${r?.meta || ""}`))
        ) {
          parsed.reviews = base.reviews;
        }
        return Object.assign({}, base, parsed);
      }
    } catch (e) {
      // ignore localStorage parse error
    }
    return base;
  }

  let config = loadActiveConfig();
  let searchQuery = "";

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function buildWhatsAppUrl(message) {
    const num = String(config.whatsappNumber || "6281234567890").replace(/\D/g, "");
    return `https://wa.me/${num}?text=${encodeURIComponent(message)}`;
  }

  function bindWhatsAppLinks(root = document) {
    root.querySelectorAll("[data-wa-order]").forEach((el) => {
      const msg = el.getAttribute("data-wa-order");
      el.setAttribute("href", buildWhatsAppUrl(msg));
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener noreferrer");
    });
  }

  // 1. Render Metrics Bar
  function renderMetrics() {
    const bar = document.querySelector(".metrics-glass-bar");
    if (!bar || !Array.isArray(config.metrics)) return;

    const allThemes = Array.isArray(config.themes) ? config.themes : [];
    bar.innerHTML = config.metrics
      .map((m, idx) => {
        const val =
          idx === 1 && (m.value === "CUSTOM" || !m.value)
            ? allThemes.length > 0
              ? `${allThemes.length}+`
              : "CUSTOM"
            : m.value;
        const colClass = `text-${m.color || "cyan"}`;
        return `
        <div class="metric-col">
          <span class="metric-code ${escapeHtml(colClass)}">${escapeHtml(m.code)}</span>
          <strong class="metric-val chrome-text">${escapeHtml(val)}</strong>
          <span class="metric-label">${escapeHtml(m.label)}</span>
        </div>`;
      })
      .join("");
  }

  // 2. Search input (nama, kategori, tag, dan ID tema)
  function initCatalogSearch() {
    const input = document.getElementById("catalogSearch");
    if (!input) return;
    input.value = searchQuery;
    input.addEventListener("input", () => {
      searchQuery = input.value.trim().toLowerCase();
      renderCatalogGrid();
    });
  }

  function resolveFocalImage(theme) {
    if (!theme) return "";
    if (theme.focalImage) return theme.focalImage;
    const thumb = String(theme.thumbnail || "");
    const prev = String(theme.previewUrl || "");
    const prefix = thumb.startsWith("/") ? "/" : "";
    if (thumb.includes("adat-bugis") || prev.includes("adat-bugis")) {
      return `${prefix}templates/adat-bugis/assets/bola-soba.jpg`;
    }
    if (thumb.includes("enchanted-garden") || prev.includes("enchanted-garden")) {
      return `${prefix}templates/enchanted-garden/assets/glasshouse-gazebo.jpg`;
    }
    if (thumb.includes("adat-makassar") || prev.includes("adat-makassar")) {
      return `${prefix}templates/adat-makassar/assets/balla-lompoa.png`;
    }
    return "";
  }

  function resolveSecondaryImage(theme) {
    if (!theme) return "";
    const thumb = String(theme.thumbnail || "");
    const prev = String(theme.previewUrl || "");
    const prefix = thumb.startsWith("/") ? "/" : "";
    if (thumb.includes("adat-makassar") || prev.includes("adat-makassar")) {
      return `${prefix}templates/adat-makassar/assets/bosara-pakarena.png`;
    }
    return "";
  }

  function bindInteractiveThumbnails(root = document) {
    root.querySelectorAll("[data-interactive-thumb]").forEach((card) => {
      function updateCoords(clientX, clientY) {
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const rx = (clientX - rect.left) / rect.width;
        const ry = (clientY - rect.top) / rect.height;
        const mx = Math.max(-1, Math.min(1, rx * 2 - 1));
        const my = Math.max(-1, Math.min(1, ry * 2 - 1));
        card.style.setProperty("--mx", mx.toFixed(3));
        card.style.setProperty("--my", my.toFixed(3));
        card.style.setProperty("--gx", `${(rx * 100).toFixed(1)}%`);
        card.style.setProperty("--gy", `${(ry * 100).toFixed(1)}%`);
      }

      card.addEventListener("mousemove", (e) => {
        updateCoords(e.clientX, e.clientY);
      });
      card.addEventListener("mouseleave", () => {
        card.style.setProperty("--mx", "0");
        card.style.setProperty("--my", "0");
        card.style.setProperty("--gx", "50%");
        card.style.setProperty("--gy", "50%");
        card.classList.remove("is-active");
      });
      card.addEventListener("touchstart", (e) => {
        card.classList.add("is-active");
        if (e.touches && e.touches[0]) {
          updateCoords(e.touches[0].clientX, e.touches[0].clientY);
        }
      }, { passive: true });
      card.addEventListener("touchmove", (e) => {
        if (e.touches && e.touches[0]) {
          updateCoords(e.touches[0].clientX, e.touches[0].clientY);
        }
      }, { passive: true });
      card.addEventListener("touchend", () => {
        setTimeout(() => card.classList.remove("is-active"), 600);
      }, { passive: true });
    });
  }

  function buildPreviewTabUrl(theme) {
    const basePage = IS_RELATIVE_APP ? "preview/" : "/preview/";
    const qs = new URLSearchParams();
    if (theme && theme.id) qs.set("id", theme.id);
    if (theme && theme.previewUrl) qs.set("url", String(theme.previewUrl).replace(/^\/+/, ""));
    if (theme && theme.title) qs.set("title", theme.title);
    if (theme && theme.musicUrl) qs.set("music", String(theme.musicUrl).replace(/^\/+/, ""));
    return `${basePage}?${qs.toString()}`;
  }

  let heroSlideTimer = null;

  // 3. Render Hero Phone Slot (Full-Bleed Auto-Sliding Carousel across all catalog themes)
  function renderHeroPhoneSlot() {
    const screen = document.getElementById("heroPhonePreviewSlot");
    if (!screen) return;

    if (heroSlideTimer) {
      clearInterval(heroSlideTimer);
      heroSlideTimer = null;
    }

    const allThemes = Array.isArray(config.themes) ? config.themes : [];
    const archEl = screen.querySelector(".phone-empty-arch");
    if (!archEl) return;

    if (allThemes.length === 0) {
      screen.classList.remove("has-full-slider");
      archEl.removeAttribute("style");
      archEl.innerHTML = `
        <span class="slot-star" aria-hidden="true">✦</span>
        <span class="slot-eyebrow">[SLOT PREVIEW UNDANGAN]</span>
        <div class="slot-monogram-ring"><span>CUSTOM</span></div>
        <h2 class="slot-title">Preview Tema</h2>
        <p class="slot-desc">
          Slot preview ini sengaja dikosongkan. Tambahkan tema custom lewat
          <a href="admin.html" style="color:var(--cyan);text-decoration:underline;">CMS Admin</a>
          tanpa coding.
        </p>
        <a href="#katalog" class="slot-pill-btn">Lihat Slot Katalog ↓</a>
      `;
      return;
    }

    screen.classList.add("has-full-slider");
    archEl.removeAttribute("style");

    const slidesHtml = allThemes
      .map((t, idx) => {
        const previewHref = buildPreviewTabUrl(t);
        const thumbSrc = resolveAssetUrl(t.heroImage || t.thumbnail);
        return `
        <div class="hero-phone-slide ${idx === 0 ? "is-active" : ""}" data-slide-index="${idx}">
          ${thumbSrc ? `<img src="${escapeHtml(thumbSrc)}" alt="${escapeHtml(t.title)}" class="hero-slide-img" />` : ""}
          <div class="hero-slide-scrim" aria-hidden="true"></div>
          <div class="hero-slide-caption">
            <span class="slot-eyebrow">${escapeHtml(t.category || "TEMA UNGGULAN")}</span>
            <h2 class="hero-slide-title">${escapeHtml(t.title)}</h2>
            <p class="hero-slide-meta">★ ${escapeHtml(t.rating || "5.0")}</p>
            <a href="${escapeHtml(previewHref)}" target="_blank" rel="noopener noreferrer" class="slot-pill-btn">Buka Live Preview ↗</a>
          </div>
        </div>`;
      })
      .join("");

    archEl.innerHTML = `
      <div class="hero-slider-stage" id="heroSliderStage">
        ${slidesHtml}
      </div>
    `;

    const stage = document.getElementById("heroSliderStage");
    const slides = Array.from(archEl.querySelectorAll(".hero-phone-slide"));
    let activeIdx = 0;
    let isPaused = false;

    function goToSlide(nextIdx) {
      activeIdx = (nextIdx + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle("is-active", i === activeIdx));
    }

    function startAutoSlide() {
      if (slides.length <= 1) return;
      clearInterval(heroSlideTimer);
      heroSlideTimer = setInterval(() => {
        if (!isPaused) goToSlide(activeIdx + 1);
      }, 4200);
    }

    if (stage) {
      stage.addEventListener("mouseenter", () => {
        isPaused = true;
        stage.classList.add("is-paused");
      });
      stage.addEventListener("mouseleave", () => {
        isPaused = false;
        stage.classList.remove("is-paused");
      });
    }

    startAutoSlide();
  }

  // 4. Render Catalog Grid
  function renderCatalogGrid() {
    const grid = document.getElementById("catalogGrid");
    if (!grid) return;

    const allThemes = Array.isArray(config.themes) ? config.themes : [];
    const filtered = searchQuery
      ? allThemes.filter((t) => {
          const haystack = [
            t.title,
            t.id,
            t.category,
            Array.isArray(t.tags) ? t.tags.join(" ") : ""
          ]
            .join(" ")
            .toLowerCase();
          return haystack.includes(searchQuery);
        })
      : allThemes;

    const emptyMsg = document.getElementById("catalogEmpty");
    if (filtered.length === 0) {
      grid.innerHTML = "";
      grid.hidden = true;
      if (emptyMsg) emptyMsg.hidden = false;
      return;
    }

    if (emptyMsg) emptyMsg.hidden = true;
    grid.hidden = false;

    grid.innerHTML = filtered
      .map((t, idx) => {
        const waMsg = `Halo Admin Undangka, saya tertarik memesan tema *${t.title} (${t.id})*.`;
        const previewHref = buildPreviewTabUrl(t);
        const thumbSrc = resolveAssetUrl(t.thumbnail);
        return `
        <article class="theme-card ${t.featured ? "holo-border" : ""}" data-interactive-thumb="true">
          <a href="${escapeHtml(previewHref)}" target="_blank" rel="noopener noreferrer" class="theme-art-box" title="Buka Live Preview di Tab Baru">
            ${t.badge ? `<span class="theme-badge-pill">${escapeHtml(t.badge)}</span>` : ""}
            ${
              thumbSrc
                ? `<div class="thumb-stage" aria-hidden="true">
                     <img src="${escapeHtml(thumbSrc)}" alt="${escapeHtml(t.title)}" class="thumb-bg-img" />
                     <div class="thumb-glare"></div>
                   </div>`
                : `<span class="slot-star">✦</span>
                   <span class="slot-eyebrow">${escapeHtml(t.category || "CUSTOM THEME")}</span>
                   <h4 style="margin-top:8px;font-family:var(--font-serif);font-size:24px;">${escapeHtml(t.title)}</h4>`
            }
          </a>
          <div class="theme-card-body">
            <div class="theme-meta-row">
              <span class="text-cyan">[${escapeHtml(t.id || `TM-0${idx + 1}`)}] · ${escapeHtml((t.category || "TEMA").toUpperCase())}</span>
              <span class="theme-rating">★ ${escapeHtml(t.rating || "4.9")}</span>
            </div>
            <div class="theme-title-row">
              <h3>${escapeHtml(t.title)}</h3>
            </div>
            <div class="theme-actions">
              <a href="${escapeHtml(previewHref)}" target="_blank" rel="noopener noreferrer" class="btn-ghost-chrome btn-sm">
                <span class="btn-label-full">Live Preview ↗</span>
                <span class="btn-label-short">Preview</span>
              </a>
              <a href="#" class="btn-liquid-silver btn-sm" data-wa-order="${escapeHtml(waMsg)}">
                <span class="btn-label-full">Pesan Tema ✦</span>
                <span class="btn-label-short">Pesan</span>
              </a>
            </div>
          </div>
        </article>`;
      })
      .join("");

    bindWhatsAppLinks(grid);
    bindInteractiveThumbnails(grid);
  }

  // 5. Render Pricing Tiers dynamically from CMS
  function renderPricing() {
    const grid = document.querySelector(".pricing-grid");
    if (!grid || !Array.isArray(config.pricing)) return;

    grid.innerHTML = config.pricing
      .map((tier) => {
        const waMsg = `Halo Admin Undangka, saya ingin pesan *Paket ${tier.name} (${tier.price})*.`;
        const isPop = Boolean(tier.popular);
        return `
        <article class="pricing-card ${isPop ? "pricing-popular holo-border" : ""}">
          ${
            isPop
              ? `<div class="popular-pill">✦ PALING POPULER</div>`
              : `<span class="tier-code">${escapeHtml(tier.code)}</span>`
          }
          <h3 class="tier-name">${escapeHtml(tier.name)}</h3>
          <div class="tier-price ${isPop ? "holo-text" : "chrome-text"}">${escapeHtml(tier.price)}</div>
          <p class="tier-sub">${escapeHtml(tier.sub)}</p>
          <hr class="tier-divider" />
          <ul class="tier-features ${isPop ? "featured-list" : ""}">
            ${(tier.features || [])
              .map(
                (f) =>
                  `<li><span class="${isPop ? "text-cyan" : ""}">✦</span> ${escapeHtml(f)}</li>`
              )
              .join("")}
          </ul>
          <a href="#" class="${isPop ? "btn-liquid-silver" : "btn-ghost-chrome"} btn-block" data-wa-order="${escapeHtml(waMsg)}">
            <span>${escapeHtml(tier.cta || "Pesan Paket Ini ✦")}</span>
          </a>
        </article>`;
      })
      .join("");

    bindWhatsAppLinks(grid);
  }

  // 6. Render Reviews & FAQs dynamically from CMS
  function renderReviewsAndFaqs() {
    const revGrid = document.querySelector(".reviews-grid");
    if (revGrid && Array.isArray(config.reviews)) {
      revGrid.innerHTML = config.reviews
        .map(
          (r) => `
        <article class="review-card ${r.featured ? "holo-border" : ""}">
          <div class="review-stars">★ ★ ★ ★ ★</div>
          <p class="review-quote">${escapeHtml(r.quote)}</p>
          <div class="review-author">${escapeHtml(r.author)}</div>
          <div class="review-meta">${escapeHtml(r.meta)}</div>
        </article>`
        )
        .join("");
    }

    const faqList = document.querySelector(".faq-list");
    if (faqList && Array.isArray(config.faqs)) {
      faqList.innerHTML = config.faqs
        .map((f, idx) => {
          const isOpen = idx === 0;
          const num = String(idx + 1).padStart(2, "0");
          return `
          <div class="faq-item ${isOpen ? "open holo-border" : ""}">
            <button type="button" class="faq-question" aria-expanded="${isOpen ? "true" : "false"}">
              <span class="faq-num">[${num}]</span>
              <span class="faq-q-text">${escapeHtml(f.question)}</span>
              <span class="faq-icon">${isOpen ? "−" : "+"}</span>
            </button>
            <div class="faq-answer" ${isOpen ? "" : "hidden"}>
              ${escapeHtml(f.answer)}
            </div>
          </div>`;
        })
        .join("");

      bindFaqAccordion();
    }
  }

  function bindFaqAccordion() {
    document.querySelectorAll(".faq-item").forEach((item) => {
      const btn = item.querySelector(".faq-question");
      const ans = item.querySelector(".faq-answer");
      const icon = item.querySelector(".faq-icon");
      if (!btn || !ans) return;

      btn.addEventListener("click", () => {
        const isOpen = item.classList.contains("open");
        document.querySelectorAll(".faq-item").forEach((other) => {
          other.classList.remove("open", "holo-border");
          other.querySelector(".faq-question")?.setAttribute("aria-expanded", "false");
          other.querySelector(".faq-answer")?.setAttribute("hidden", "");
          const oIcon = other.querySelector(".faq-icon");
          if (oIcon) oIcon.textContent = "+";
        });

        if (!isOpen) {
          item.classList.add("open", "holo-border");
          btn.setAttribute("aria-expanded", "true");
          ans.removeAttribute("hidden");
          if (icon) icon.textContent = "−";
        }
      });
    });
  }

  // 7. Live Preview Modal Controller
  function openPreviewModal(theme) {
    const modal = document.getElementById("previewModal");
    const codeEl = document.getElementById("previewModalCode");
    const titleEl = document.getElementById("previewModalTitle");
    const iframe = document.getElementById("previewIframe");
    const emptyNotice = document.getElementById("previewEmptyNotice");
    const orderBtn = document.getElementById("previewModalOrderBtn");

    if (!modal) return;
    if (codeEl) codeEl.textContent = `[${theme.id || "PREVIEW"}]`;
    if (titleEl) titleEl.textContent = theme.title || "Preview Tema";

    const waMsg = `Halo Admin Undangka, saya sudah lihat live preview dan ingin memesan tema *${theme.title}*.`;
    orderBtn.setAttribute("href", buildWhatsAppUrl(waMsg));
    orderBtn.setAttribute("target", "_blank");

    if (theme.previewUrl) {
      emptyNotice.hidden = true;
      emptyNotice.style.display = "none";
      iframe.hidden = false;
      iframe.style.display = "block";
      let targetUrl = resolveAssetUrl(theme.previewUrl);
      if (theme.musicUrl) {
        let musicResolved = resolveAssetUrl(theme.musicUrl);
        try {
          musicResolved = new URL(musicResolved, window.location.href).href;
        } catch (e) {}
        const sep = targetUrl.includes("?") ? "&" : "?";
        targetUrl += `${sep}music=${encodeURIComponent(musicResolved)}`;
      }
      iframe.src = targetUrl;
    } else {
      iframe.src = "about:blank";
      iframe.hidden = true;
      iframe.style.display = "none";
      emptyNotice.hidden = false;
      emptyNotice.style.display = "flex";
    }

    modal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closePreviewModal() {
    const modal = document.getElementById("previewModal");
    const iframe = document.getElementById("previewIframe");
    if (!modal) return;
    modal.hidden = true;
    if (iframe) iframe.src = "about:blank";
    document.body.style.overflow = "";
  }

  // 7.5 Light / Dark Theme Mode Controller
  function initThemeModeToggle() {
    const THEME_KEY = "UNDANGANTA_UI_THEME";
    const SUN_SVG = '<circle cx="12" cy="12" r="4" /><path d="M12 2.5V5 M12 19V21.5 M4.9 4.9L6.7 6.7 M17.3 17.3L19.1 19.1 M2.5 12H5 M19 12H21.5 M4.9 19.1L6.7 17.3 M17.3 6.7L19.1 4.9" />';
    const MOON_SVG = '<path d="M20.2 14.8A8.5 8.5 0 0 1 9.2 3.8a8.5 8.5 0 1 0 11 11z" />';

    function getTheme() {
      return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
    }

    function applyTheme(mode) {
      const next = mode === "light" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch (e) {}

      // Show button label/icon for the mode user can switch to (or current mode clearly)
      const isLight = next === "light";
      document.querySelectorAll("[data-theme-icon]").forEach((svg) => {
        svg.innerHTML = isLight ? MOON_SVG : SUN_SVG;
      });
      document.querySelectorAll("[data-theme-label]").forEach((el) => {
        el.textContent = isLight ? "Gelap" : "Terang";
      });
      document.querySelectorAll("[data-theme-label-full]").forEach((el) => {
        el.textContent = isLight ? "Ganti ke Tema Gelap" : "Ganti ke Tema Terang";
      });
    }

    const saved = (() => {
      try {
        return localStorage.getItem(THEME_KEY);
      } catch (e) {
        return null;
      }
    })();
    applyTheme(saved === "light" ? "light" : "dark");

    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyTheme(getTheme() === "light" ? "dark" : "light");
      });
    });

    window.addEventListener("storage", (e) => {
      if (e.key === THEME_KEY && (e.newValue === "light" || e.newValue === "dark")) {
        applyTheme(e.newValue);
      }
    });
  }

  // 8. Interactive Utilities
  function initInteractions() {
    initThemeModeToggle();

    const closeBtn = document.getElementById("closePreviewBtn");
    const backdrop = document.getElementById("closePreviewBackdrop");
    if (closeBtn) closeBtn.addEventListener("click", closePreviewModal);
    if (backdrop) backdrop.addEventListener("click", closePreviewModal);

    const copyBtn = document.getElementById("copyRekBtn");
    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        navigator.clipboard?.writeText("882400123456").catch(() => {});
        const span = copyBtn.querySelector("span");
        const orig = span.textContent;
        span.textContent = "✓ Tersalin!";
        setTimeout(() => {
          span.textContent = orig;
        }, 1800);
      });
    }

    const params = new URLSearchParams(window.location.search);
    const toGuest = params.get("to");
    if (toGuest) {
      const paramEl = document.getElementById("liveGuestParam");
      const prevEl = document.getElementById("liveGuestPreview");
      if (paramEl) paramEl.textContent = toGuest.replace(/\s+/g, "+");
      if (prevEl) prevEl.textContent = toGuest;
    }

    // Active Navigation Highlight & Scroll-Spy (Desktop Navbar, Mobile Drawer & Bottom Dock)
    const navLinks = Array.from(document.querySelectorAll('.nav-link[href^="#"]'));
    const drawerLinks = Array.from(document.querySelectorAll('.drawer-link[href^="#"]'));
    const dockItems = Array.from(document.querySelectorAll('.dock-item[href^="#"]'));
    const spyOrder = ["katalog", "cara-pesan", "fitur", "faq"];
    const spyTargets = spyOrder
      .map((id) => ({ id, el: document.getElementById(id) }))
      .filter((item) => Boolean(item.el));

    let spyLockUntil = 0;

    function setActiveSection(id) {
      const targetHash = `#${id}`;
      navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === targetHash));
      drawerLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === targetHash));
      dockItems.forEach((d) => {
        const href = d.getAttribute("href");
        d.classList.toggle("active", href === targetHash);
      });
    }

    function bindNavClick(links) {
      links.forEach((link) => {
        link.addEventListener("click", () => {
          const href = link.getAttribute("href") || "";
          const id = href.replace(/^#/, "");
          if (!id) return;
          spyLockUntil = Date.now() + 900;
          setActiveSection(id);
        });
      });
    }

    bindNavClick(navLinks);
    bindNavClick(drawerLinks);
    bindNavClick(dockItems);

    let scrollTicking = false;
    function syncScrollSpy() {
      scrollTicking = false;
      if (Date.now() < spyLockUntil || !spyTargets.length) return;

      const triggerY = 170;
      const scrollY = window.scrollY || window.pageYOffset || 0;

      // At very top of page (Hero), highlight Home on dock and Katalog on navbar
      if (scrollY < 160) {
        navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#katalog"));
        drawerLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#katalog"));
        dockItems.forEach((d) => d.classList.toggle("active", d.getAttribute("href") === "#top"));
        return;
      }

      // If near bottom of page, highlight FAQ
      if (scrollY + window.innerHeight >= document.documentElement.scrollHeight - 40) {
        setActiveSection("faq");
        return;
      }

      let currentId = spyTargets[0].id;
      for (const item of spyTargets) {
        const rect = item.el.getBoundingClientRect();
        if (rect.top <= triggerY) {
          currentId = item.id;
        }
      }
      setActiveSection(currentId);
    }

    window.addEventListener(
      "scroll",
      () => {
        if (!scrollTicking) {
          scrollTicking = true;
          window.requestAnimationFrame(syncScrollSpy);
        }
      },
      { passive: true }
    );

    window.addEventListener("hashchange", () => {
      const id = (window.location.hash || "").replace(/^#/, "");
      if (id) setActiveSection(id);
    });

    if (window.location.hash) {
      const initialId = window.location.hash.replace(/^#/, "");
      if (spyOrder.includes(initialId) || initialId === "top") {
        setActiveSection(initialId);
      }
    } else {
      syncScrollSpy();
    }

    // Listen for live storage updates from CMS tab
    window.addEventListener("storage", (e) => {
      if (e.key === STORAGE_KEY) {
        config = loadActiveConfig();
        renderAll();
      }
    });
  }

  function renderSiteAppearanceAndContacts() {
    const appCfg = config.siteAppearance || {};
    document.querySelectorAll("[data-cms]").forEach((el) => {
      const key = el.getAttribute("data-cms");
      if (key && typeof appCfg[key] === "string" && appCfg[key].trim() !== "") {
        el.textContent = appCfg[key];
      }
    });
    document.querySelectorAll("[data-cms-contact]").forEach((el) => {
      const key = el.getAttribute("data-cms-contact");
      if (key && typeof config[key] === "string" && config[key].trim() !== "") {
        el.textContent = config[key];
      }
    });
    document.querySelectorAll("[data-cms-mailto]").forEach((el) => {
      const key = el.getAttribute("data-cms-mailto");
      if (key && config[key]) el.setAttribute("href", `mailto:${config[key]}`);
    });
    document.querySelectorAll("[data-cms-href]").forEach((el) => {
      const key = el.getAttribute("data-cms-href");
      if (key && config[key]) {
        const val = String(config[key]).trim();
        el.setAttribute("href", val || "#");
      }
    });
    // Respect CMS default theme mode if visitor has not manually picked a theme yet
    try {
      const userPicked = localStorage.getItem("UNDANGANTA_UI_THEME");
      if (!userPicked && (appCfg.defaultThemeMode === "light" || appCfg.defaultThemeMode === "dark")) {
        document.documentElement.setAttribute("data-theme", appCfg.defaultThemeMode);
      }
    } catch (e) {}
  }

  async function syncLiveCmsFromServer() {
    if (window.location.protocol === "file:") return;
    try {
      const res = await fetch("/api/cms?action=public", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      if (json && json.ok && json.data && typeof json.data === "object") {
        config = Object.assign({}, config, json.data);
        renderAll();
      }
    } catch (e) {
      // Static local Laragon / offline mode: silently keep bundled themes-data.js
    }
  }

  function renderAll() {
    renderSiteAppearanceAndContacts();
    bindWhatsAppLinks();
    renderMetrics();
    renderHeroPhoneSlot();
    initCatalogSearch();
    renderCatalogGrid();
    renderPricing();
    renderReviewsAndFaqs();
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderAll();
    initInteractions();
    syncLiveCmsFromServer();
  });
})();
