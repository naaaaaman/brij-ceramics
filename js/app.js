/**
 * BRIJ CERAMIC — Pure Vanilla JavaScript Application
 * No React · No Three.js · No Backend · Compatible with Vite & VS Code Live Server
 */

import {
  BRIJ_CATEGORIES,
  BRIJ_PRODUCTS,
  BRIJ_FACTORY_GALLERY,
  BRIJ_MACHINES,
  BRIJ_CONTACT
} from "./products.js";

/* --------------------------------------------------------------------------
   STATE
   -------------------------------------------------------------------------- */
let activeCategorySlug = BRIJ_CATEGORIES[0].slug;
let currentModalList = [];
let currentModalIndex = 0;
let currentGalleryList = BRIJ_FACTORY_GALLERY;
let currentGalleryIndex = 0;

function getAllProducts() {
  return BRIJ_PRODUCTS;
}

function getCategoryBySlug(slug) {
  return BRIJ_CATEGORIES.find((c) => c.slug === slug) || BRIJ_CATEGORIES[0];
}

function getProductsByCategory(slug) {
  return getAllProducts().filter((p) => p.category === slug);
}

/* --------------------------------------------------------------------------
   SAFE HELPERS (Avoid raw HTML injection of untrusted user input)
   -------------------------------------------------------------------------- */
function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function createFallbackPlaceholder(title, label = "BRIJ CERAMIC") {
  const wrap = createEl("div", "img-fallback");
  wrap.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M8 3h8l1 5c1.5 1.8 2 4 2 6.5A5.5 5.5 0 0 1 13.5 20h-3A5.5 5.5 0 0 1 5 14.5c0-2.5.5-4.7 2-6.5L8 3z"></path>
      <path d="M9 3v3"></path>
      <path d="M15 3v3"></path>
    </svg>
  `;
  wrap.appendChild(createEl("div", "img-fallback-title", title));
  wrap.appendChild(createEl("div", "img-fallback-sub", label));
  return wrap;
}

function wireImageResilience(img, container, fallbackTitle, fallbackLabel) {
  if (!img.decoding) img.decoding = "async";
  const onLoad = () => {
    img.classList.add("is-loaded");
  };
  const onError = () => {
    if (container.querySelector(".img-fallback")) return;
    img.style.display = "none";
    container.appendChild(createFallbackPlaceholder(fallbackTitle, fallbackLabel));
  };
  img.addEventListener("load", onLoad, { once: true });
  img.addEventListener("error", onError, { once: true });
  if (img.complete) {
    if (img.naturalWidth > 0) onLoad();
    else onError();
  }
}

function buildWhatsAppUrl(message) {
  return `https://wa.me/${BRIJ_CONTACT.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

/* --------------------------------------------------------------------------
   ROUTING (Hash-based routing compatible with Vite & VS Code Live Server)
   Routes: #home | #collections | #category/:slug | #about | #contact
   -------------------------------------------------------------------------- */
function parseRouteFromHash() {
  const raw = (window.location.hash || "#home").replace(/^#\/?/, "").trim();
  if (!raw || raw === "home") return { view: "home" };
  if (raw === "collections") return { view: "collections" };
  if (raw === "about") return { view: "about" };
  if (raw === "contact") return { view: "contact" };
  if (raw.startsWith("category/")) {
    const slug = raw.slice("category/".length);
    const exists = BRIJ_CATEGORIES.some((c) => c.slug === slug);
    if (exists) return { view: "category", slug };
    return { view: "collections" };
  }
  return { view: "home" };
}

function navigateTo(hash) {
  const target = hash.startsWith("#") ? hash : `#${hash}`;
  if (window.location.hash === target) {
    applyRoute();
  } else {
    window.location.hash = target;
  }
  closeMobileDrawer();
}

function applyRoute() {
  const route = parseRouteFromHash();

  document.querySelectorAll(".view-section").forEach((sec) => {
    sec.classList.remove("is-active");
  });

  const viewEl = document.getElementById(`view-${route.view}`);
  if (viewEl) viewEl.classList.add("is-active");

  // Highlight active nav link
  const navKey = route.view === "category" ? "collections" : route.view;
  document.querySelectorAll(".nav-link, .mobile-nav-link").forEach((link) => {
    link.classList.toggle("is-active", link.dataset.route === navKey);
  });

  if (route.view === "category") {
    activeCategorySlug = route.slug;
    renderCategoryView(route.slug);
  } else if (route.view === "collections") {
    renderCollectionsShelf();
    renderCollectionsMuseum();
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
  refreshRevealObserver();
  if (typeof window.__brijOnRouteBg === "function") {
    requestAnimationFrame(() => window.__brijOnRouteBg(route.view));
  } else if (typeof window.__brijApplyBg3D === "function") {
    requestAnimationFrame(() => window.__brijApplyBg3D());
  }
}

/* --------------------------------------------------------------------------
   MOBILE NAVIGATION DRAWER
   -------------------------------------------------------------------------- */
function openMobileDrawer() {
  const drawer = document.getElementById("mobileNavDrawer");
  const btn = document.getElementById("mobileMenuOpen");
  drawer.classList.add("is-open");
  drawer.setAttribute("aria-hidden", "false");
  btn.setAttribute("aria-expanded", "true");
  document.body.style.overflow = "hidden";
}

function closeMobileDrawer() {
  const drawer = document.getElementById("mobileNavDrawer");
  const btn = document.getElementById("mobileMenuOpen");
  if (!drawer) return;
  drawer.classList.remove("is-open");
  drawer.setAttribute("aria-hidden", "true");
  btn.setAttribute("aria-expanded", "false");
  document.body.style.overflow = "";
}

/* --------------------------------------------------------------------------
   PRODUCT CARD BUILDER (Uniform 4:3, Lazy Load, Error Placeholder, No Price/Cart)
   -------------------------------------------------------------------------- */
function createProductCard(product, listRef, indexInList) {
  const card = createEl("article", "product-card");

  const mediaBtn = createEl("button", "product-media-btn");
  mediaBtn.type = "button";
  mediaBtn.setAttribute("aria-label", `Preview ${product.name}`);

  const img = document.createElement("img");
  img.src = product.imageUrl;
  img.alt = `${product.name} — ${product.categoryName} by BRIJ CERAMIC`;
  img.loading = "lazy";
  img.decoding = "async";
  img.referrerPolicy = "no-referrer";
  mediaBtn.appendChild(img);
  wireImageResilience(img, mediaBtn, product.name, product.categoryName);

  mediaBtn.addEventListener("click", () => openProductModal(listRef, indexInList));

  const body = createEl("div", "product-body");
  const meta = createEl("div", "product-meta");
  meta.appendChild(createEl("span", "", product.categoryName));
  meta.appendChild(createEl("span", "", "·"));
  meta.appendChild(createEl("span", "", product.finish));

  const title = createEl("h3", "product-name", product.name);
  const desc = createEl("p", "product-desc", product.description);

  const footer = createEl("div", "product-card-footer");
  const viewBtn = createEl("button", "view-product-btn");
  viewBtn.type = "button";
  viewBtn.innerHTML = `View Product <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>`;
  viewBtn.addEventListener("click", () => openProductModal(listRef, indexInList));

  const sku = createEl("span", "product-sku", product.sku);

  footer.append(viewBtn, sku);
  body.append(meta, title, desc, footer);
  card.append(mediaBtn, body);
  return card;
}

/* --------------------------------------------------------------------------
   HOME VIEW RENDERING
   -------------------------------------------------------------------------- */
function renderHomeHeroAndFeatures() {
  // Update dynamic counts
  const total = getAllProducts().length;
  const heroCount = document.getElementById("heroProductCount");
  const homeAllCount = document.getElementById("homeAllCount");
  if (heroCount) heroCount.textContent = `${total}+`;
  if (homeAllCount) homeAllCount.textContent = String(total);

  // Hero floating highlight cards over the full-bleed luxury ceramics background photo
  const heroGrid = document.getElementById("heroVisualGrid");
  if (heroGrid) {
    heroGrid.innerHTML = "";
    const highlights = [];

    const craftPhoto = BRIJ_FACTORY_GALLERY[0];
    if (craftPhoto) {
      highlights.push({
        href: "#about",
        label: "Khurja Heritage",
        title: "Handcrafted Excellence",
        sub: craftPhoto.title,
        imageUrl: craftPhoto.imageUrl,
        alt: craftPhoto.title
      });
    }

    const teaPick = getProductsByCategory("tea-sets")[2];
    if (teaPick) {
      highlights.push({
        href: "#category/tea-sets",
        label: "Tea Sets",
        title: teaPick.name,
        sub: teaPick.finish,
        imageUrl: teaPick.imageUrl,
        alt: teaPick.name
      });
    }

    const decorPick = getProductsByCategory("decoration-items")[0];
    if (decorPick) {
      highlights.push({
        href: "#category/decoration-items",
        label: "Decoration Items",
        title: decorPick.name,
        sub: decorPick.finish,
        imageUrl: decorPick.imageUrl,
        alt: decorPick.name
      });
    }

    highlights.forEach((item) => {
      const card = createEl("a", "hero-chip");
      card.href = item.href;

      const thumb = createEl("div", "hero-chip-thumb");
      const img = document.createElement("img");
      img.src = item.imageUrl;
      img.alt = item.alt;
      img.loading = "lazy";
      img.decoding = "async";
      img.referrerPolicy = "no-referrer";
      thumb.appendChild(img);
      wireImageResilience(img, thumb, item.title, item.label);

      const copy = createEl("div", "hero-chip-copy");
      copy.appendChild(createEl("div", "hero-frame-label", item.label));
      copy.appendChild(createEl("div", "hero-frame-title", item.title));
      if (item.sub) copy.appendChild(createEl("div", "hero-frame-sub", item.sub));

      card.append(thumb, copy);
      heroGrid.appendChild(card);
    });
  }

  // Factory split feature images (Home + About)
  const homeFacImg = document.getElementById("homeFactoryFeatureImg");
  if (homeFacImg && BRIJ_FACTORY_GALLERY[1]) {
    homeFacImg.src = BRIJ_FACTORY_GALLERY[1].imageUrl;
    wireImageResilience(homeFacImg, homeFacImg.parentElement, "BRIJ CERAMIC", "Manufacturing");
  }
  const aboutFacImg = document.getElementById("aboutFeatureImg");
  if (aboutFacImg && BRIJ_MACHINES[0]) {
    aboutFacImg.src = BRIJ_MACHINES[0].imageUrl;
    aboutFacImg.alt = BRIJ_MACHINES[0].title;
    wireImageResilience(aboutFacImg, aboutFacImg.parentElement, BRIJ_MACHINES[0].title, "Ceramic Machinery");
  }

  // Home 7-Category Bento Grid (1 featured double-width + 6 crisp cards = symmetrical 4-col grid!)
  const homeCatGrid = document.getElementById("homeCategoryGrid");
  if (homeCatGrid) {
    homeCatGrid.innerHTML = "";
    BRIJ_CATEGORIES.forEach((cat, idx) => {
      const count = getProductsByCategory(cat.slug).length;
      const card = createEl("button", idx === 0 ? "category-card category-card--featured" : "category-card");
      card.type = "button";
      card.addEventListener("click", () => navigateTo(`#category/${cat.slug}`));

      const media = createEl("div", "category-card-media");
      const img = document.createElement("img");
      img.src = cat.heroImg;
      img.alt = `${cat.name} ceramic collection`;
      img.loading = "lazy";
      img.decoding = "async";
      img.referrerPolicy = "no-referrer";
      media.appendChild(img);
      wireImageResilience(img, media, cat.name, "Collection");

      const body = createEl("div", "category-card-body");
      body.appendChild(createEl("div", "category-card-meta tabular-nums", `${count} Designs`));
      body.appendChild(createEl("h3", "category-card-title", cat.name));
      body.appendChild(createEl("p", "category-card-desc", cat.shortDesc));

      const cta = createEl("span", "category-card-link");
      cta.innerHTML = `Explore Collection <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>`;
      body.appendChild(cta);

      card.append(media, body);
      homeCatGrid.appendChild(card);
    });
  }

  // Home Featured Product Gallery: 8 curated pieces (1 from each category + 1 signature tea set)
  const featuredGrid = document.getElementById("homeFeaturedGrid");
  if (featuredGrid) {
    featuredGrid.innerHTML = "";
    const picks = [
      getProductsByCategory("cups-mugs")[0],
      getProductsByCategory("tea-sets")[0],
      getProductsByCategory("plates")[1],
      getProductsByCategory("bowls")[0],
      getProductsByCategory("flower-pots")[0],
      getProductsByCategory("decoration-items")[3],
      getProductsByCategory("others")[0],
      getProductsByCategory("tea-sets")[3]
    ].filter(Boolean);
    picks.forEach((p, idx) => featuredGrid.appendChild(createProductCard(p, picks, idx)));
  }
}

/* --------------------------------------------------------------------------
   ATMOSPHERIC MUSEUM GALLERY ENGINE (Collections & All Open Gallery Tabs)
   -------------------------------------------------------------------------- */
function createMuseumGallery(cfg) {
  const state = {
    items: [],
    activeIndex: 0,
    wired: false,
    swapTimer: 0
  };

  const els = () => ({
    stage: document.getElementById(cfg.stageId),
    backdrop: document.getElementById(cfg.backdropId),
    copy: document.getElementById(cfg.copyId),
    index: document.getElementById(cfg.indexId),
    eyebrow: document.getElementById(cfg.eyebrowId),
    title: document.getElementById(cfg.titleId),
    desc: document.getElementById(cfg.descId),
    chips: document.getElementById(cfg.chipsId),
    progress: document.getElementById(cfg.progressId),
    ribbon: document.getElementById(cfg.ribbonId),
    prev: document.getElementById(cfg.prevId),
    next: document.getElementById(cfg.nextId),
    action: document.getElementById(cfg.actionId)
  });

  const update = (silentSync = false) => {
    const dom = els();
    if (!dom.ribbon || !state.items.length) return;

    const len = state.items.length;
    const active = ((state.activeIndex % len) + len) % len;
    state.activeIndex = active;

    const frames = Array.from(dom.ribbon.querySelectorAll(".museum-frame"));
    const vw = window.innerWidth || 1200;
    const isPhone = vw <= 640;
    const isTablet = vw > 640 && vw <= 960;

    frames.forEach((frame, idx) => {
      // Shortest signed circular distance so wrapping feels infinite & smooth
      let offset = idx - active;
      if (len > 4) {
        if (offset > len / 2) offset -= len;
        if (offset < -len / 2) offset += len;
      }
      const abs = Math.abs(offset);
      const culled = offset < -1 || offset > (isPhone ? 2 : 3);
      frame.classList.toggle("is-culled", culled);
      frame.classList.toggle("is-active", offset === 0);
      frame.setAttribute("aria-selected", offset === 0 ? "true" : "false");

      if (culled) return;

      if (abs <= 2) {
        const img = frame.querySelector("img");
        if (img && img.loading === "lazy") img.loading = "eager";
      }

      let x = 0;
      let y = 0;
      let z = 0;
      let ry = 0;
      let scale = 1;
      let op = 1;
      let zi = 30;

      if (offset === -1) {
        // Departing frame glides softly left, enlarges & dissolves smoothly (pure GPU transform + opacity)
        x = isPhone ? -175 : isTablet ? -235 : -285;
        y = -6;
        z = 36;
        ry = 12;
        scale = isPhone ? 1.04 : 1.12;
        op = 0.22;
        zi = 25;
      } else if (offset === 0) {
        x = 0;
        y = 0;
        z = 90;
        ry = 0;
        scale = 1;
        op = 1;
        zi = 40;
      } else {
        // Upcoming artworks recede smoothly right in 3D gallery depth
        const stepX = isPhone ? 124 : isTablet ? 164 : 224;
        x = offset * stepX;
        y = offset * (isPhone ? 5 : 7);
        z = -offset * 86;
        ry = -Math.min(16, 6 + offset * 4);
        scale = Math.max(0.54, 0.8 - (offset - 1) * 0.14);
        op = Math.max(0.18, 0.72 - (offset - 1) * 0.24);
        zi = 30 - offset;
      }

      frame.style.setProperty("--mf-x", `${x.toFixed(1)}px`);
      frame.style.setProperty("--mf-y", `${y.toFixed(1)}px`);
      frame.style.setProperty("--mf-z", `${z.toFixed(1)}px`);
      frame.style.setProperty("--mf-ry", `${ry.toFixed(1)}deg`);
      frame.style.setProperty("--mf-scale", scale.toFixed(3));
      frame.style.setProperty("--mf-op", op.toFixed(3));
      frame.style.setProperty("--mf-zi", String(zi));
    });

    const item = state.items[active];
    if (!item) return;

    if (dom.backdrop) {
      dom.backdrop.style.backgroundImage = `url("${item.imageUrl}")`;
    }
    if (dom.progress) {
      const pct = len > 1 ? (active + 1) / len : 1;
      dom.progress.style.transform = `scaleX(${pct.toFixed(4)})`;
    }

    const pad = (n) => String(n).padStart(2, "0");
    if (dom.index) dom.index.textContent = `${pad(active + 1)} / ${pad(len)}`;

    if (dom.title && dom.title.textContent !== item.title) {
      clearTimeout(state.swapTimer);
      dom.copy?.classList.add("is-swapping");
      state.swapTimer = setTimeout(() => {
        if (dom.eyebrow) dom.eyebrow.textContent = item.eyebrow;
        if (dom.title) dom.title.textContent = item.title;
        if (dom.desc) dom.desc.textContent = item.desc;
        if (dom.chips) {
          dom.chips.innerHTML = (item.meta || [])
            .filter(Boolean)
            .map((m) => `<span class="museum-chip">${m}</span>`)
            .join("");
        }
        dom.copy?.classList.remove("is-swapping");
      }, 115);
    } else {
      if (dom.eyebrow) dom.eyebrow.textContent = item.eyebrow;
      if (dom.desc) dom.desc.textContent = item.desc;
      if (dom.chips) {
        dom.chips.innerHTML = (item.meta || [])
          .filter(Boolean)
          .map((m) => `<span class="museum-chip">${m}</span>`)
          .join("");
      }
    }

    if (!silentSync && typeof cfg.onActiveChange === "function") {
      cfg.onActiveChange(active, item, state.lastDir || 1);
    }
  };

  const setActive = (nextIdx, silentSync = false, explicitDir = 0) => {
    if (!state.items.length) return;
    const len = state.items.length;
    const prev = state.activeIndex;
    const resolved = ((nextIdx % len) + len) % len;
    if (explicitDir !== 0) {
      state.lastDir = explicitDir > 0 ? 1 : -1;
    } else if (resolved !== prev) {
      let diff = resolved - prev;
      if (len > 4) {
        if (diff > len / 2) diff -= len;
        if (diff < -len / 2) diff += len;
      }
      state.lastDir = diff >= 0 ? 1 : -1;
    }
    state.activeIndex = resolved;
    update(silentSync);
  };

  const wire = () => {
    if (state.wired) return;
    state.wired = true;
    const dom = els();
    if (!dom.stage) return;

    dom.prev?.addEventListener("click", () => setActive(state.activeIndex - 1));
    dom.next?.addEventListener("click", () => setActive(state.activeIndex + 1));
    dom.action?.addEventListener("click", () => {
      const item = state.items[state.activeIndex];
      if (item && typeof cfg.onAction === "function") cfg.onAction(state.activeIndex, item);
    });

    dom.stage.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setActive(state.activeIndex - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setActive(state.activeIndex + 1);
      } else if (e.key === "Enter") {
        const item = state.items[state.activeIndex];
        if (item && typeof cfg.onAction === "function") cfg.onAction(state.activeIndex, item);
      }
    });

    // Mobile horizontal swipe gliding (vertical scrolling stays 100% native)
    let sx = 0;
    let sy = 0;
    let locked = false;
    dom.stage.addEventListener(
      "touchstart",
      (e) => {
        if (!e.touches.length) return;
        sx = e.touches[0].clientX;
        sy = e.touches[0].clientY;
        locked = false;
      },
      { passive: true }
    );
    dom.stage.addEventListener(
      "touchmove",
      (e) => {
        if (!e.touches.length || locked) return;
        const dx = e.touches[0].clientX - sx;
        const dy = e.touches[0].clientY - sy;
        if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          locked = true;
          setActive(state.activeIndex + (dx < 0 ? 1 : -1));
        }
      },
      { passive: true }
    );

    window.addEventListener("resize", () => update(true), { passive: true });
  };

  const render = (items, initialIndex = 0) => {
    const dom = els();
    if (!dom.ribbon) return;
    wire();

    state.items = items;
    state.activeIndex = Math.min(Math.max(0, initialIndex), Math.max(0, items.length - 1));
    dom.ribbon.innerHTML = "";
    const frag = document.createDocumentFragment();

    items.forEach((item, idx) => {
      const frame = createEl("button", "museum-frame");
      frame.type = "button";
      frame.setAttribute("role", "option");
      frame.setAttribute("aria-label", item.title);

      const inner = createEl("div", "museum-frame-inner");
      const img = document.createElement("img");
      img.src = item.imageUrl;
      img.alt = `${item.title} — BRIJ CERAMIC`;
      img.loading = Math.abs(idx - state.activeIndex) <= 2 ? "eager" : "lazy";
      img.decoding = "async";
      img.referrerPolicy = "no-referrer";
      inner.appendChild(img);
      wireImageResilience(img, inner, item.title, item.eyebrow);
      frame.appendChild(inner);

      frame.addEventListener("click", () => {
        if (state.activeIndex === idx) {
          if (typeof cfg.onAction === "function") cfg.onAction(idx, item);
        } else {
          setActive(idx);
        }
      });

      frag.appendChild(frame);
    });

    dom.ribbon.appendChild(frag);
    update(true);
  };

  return { render, setActive };
}

const collectionsMuseum = createMuseumGallery({
  stageId: "colMuseumStage",
  backdropId: "colMuseumBackdrop",
  copyId: "colMuseumCopy",
  indexId: "colMuseumIndex",
  eyebrowId: "colMuseumEyebrow",
  titleId: "colMuseumTitle",
  descId: "colMuseumDesc",
  chipsId: "colMuseumChips",
  progressId: "colMuseumProgress",
  ribbonId: "colMuseumRibbon",
  prevId: "colMuseumPrev",
  nextId: "colMuseumNext",
  actionId: "colMuseumAction",
  onActiveChange: (idx, _item, dir) => {
    if (typeof window.__brijSlideBgTo === "function") {
      window.__brijSlideBgTo(idx, dir || 1);
    }
  },
  onAction: (_idx, item) => {
    if (item?.slug) navigateTo(`#category/${item.slug}`);
  }
});

let categoryMuseumProductsRef = [];
const categoryMuseum = createMuseumGallery({
  stageId: "catMuseumStage",
  backdropId: "catMuseumBackdrop",
  copyId: "catMuseumCopy",
  indexId: "catMuseumIndex",
  eyebrowId: "catMuseumEyebrow",
  titleId: "catMuseumTitle",
  descId: "catMuseumDesc",
  chipsId: "catMuseumChips",
  progressId: "catMuseumProgress",
  ribbonId: "catMuseumRibbon",
  prevId: "catMuseumPrev",
  nextId: "catMuseumNext",
  actionId: "catMuseumAction",
  onActiveChange: (idx, _item, dir) => {
    if (catShelfState.activeIndex !== idx) {
      catShelfState.activeIndex = idx;
      updateCategoryShelfPositions(true);
    }
    if (typeof window.__brijSlideBgTo === "function") {
      window.__brijSlideBgTo(idx, dir || 1);
    }
  },
  onAction: (idx) => {
    if (categoryMuseumProductsRef.length) {
      openProductModal(categoryMuseumProductsRef, idx);
    }
  }
});

function renderCollectionsMuseum() {
  const items = BRIJ_CATEGORIES.map((cat) => {
    const count = getProductsByCategory(cat.slug).length;
    return {
      slug: cat.slug,
      eyebrow: "Signature Collection",
      title: cat.name,
      desc: cat.shortDesc,
      meta: [`${count} Unique Designs`, `Code ${cat.code}`, "Wholesale & Export"],
      imageUrl: cat.heroImg
    };
  });
  collectionsMuseum.render(items, 0);
}

/* --------------------------------------------------------------------------
   3D INTERACTIVE COLLECTION SHELF (Bookshelf Spine Carousel & Spotlight)
   -------------------------------------------------------------------------- */
let shelfState = {
  items: [],
  activeIndex: 6,
  spotlightOpen: false,
  initialized: false
};

function buildCollectionShelfItems() {
  const catBySlug = (slug) => BRIJ_CATEGORIES.find((c) => c.slug === slug);
  const prod = (slug, idx) => getProductsByCategory(slug)[idx] || getProductsByCategory(slug)[0];
  const tones = ["espresso", "cream", "olive", "sage", "espresso", "cream", "olive", "sage", "cream", "olive", "espresso", "sage", "cream"];

  const entries = [
    { type: "product", data: prod("bowls", 1) },
    { type: "product", data: prod("flower-pots", 0) },
    { type: "category", data: catBySlug("cups-mugs") },
    { type: "product", data: prod("plates", 1) },
    { type: "category", data: catBySlug("tea-sets") },
    { type: "product", data: prod("decoration-items", 3) },
    { type: "category", data: catBySlug("plates") },
    { type: "product", data: prod("cups-mugs", 0) },
    { type: "category", data: catBySlug("bowls") },
    { type: "product", data: prod("tea-sets", 0) },
    { type: "category", data: catBySlug("flower-pots") },
    { type: "category", data: catBySlug("others") },
    { type: "category", data: catBySlug("decoration-items") }
  ].filter((entry) => Boolean(entry.data));

  return entries.map((entry, idx) => {
    if (entry.type === "category") {
      const cat = entry.data;
      const count = getProductsByCategory(cat.slug).length;
      return {
        id: `shelf-cat-${cat.slug}`,
        slug: cat.slug,
        code: cat.code,
        eyebrow: "Signature Category",
        title: cat.name,
        sub: `${cat.name} · ${count} Unique Designs`,
        desc: cat.shortDesc,
        meta: [`${count} Designs`, `Code ${cat.code}`, "Wholesale & Export"],
        imageUrl: cat.heroImg,
        badge: "Tap to Open",
        tone: tones[idx % tones.length]
      };
    }
    const p = entry.data;
    const cat = catBySlug(p.category);
    return {
      id: `shelf-prod-${p.id}`,
      slug: p.category,
      code: cat ? cat.code : "BC",
      eyebrow: `${p.categoryName} · ${p.finish}`,
      title: p.name,
      sub: `${p.categoryName} · ${p.finish}`,
      desc: p.description,
      meta: [p.finish, p.material, p.dimensions].filter(Boolean),
      imageUrl: p.imageUrl,
      badge: `${p.categoryName}`,
      tone: tones[idx % tones.length]
    };
  });
}

function updateShelfPositions() {
  const stage = document.getElementById("colShelfStage");
  const track = document.getElementById("colShelfTrack");
  if (!stage || !track) return;

  const cards = Array.from(track.querySelectorAll(".shelf-book"));
  const active = shelfState.activeIndex;
  const vw = window.innerWidth || 1200;
  const isPhone = vw <= 640;
  const isTablet = vw > 640 && vw <= 900;

  const activeHalf = isPhone ? 90 : isTablet ? 112 : 136;
  const spineGap = isPhone ? 31 : isTablet ? 41 : 51;
  const maxVisible = isPhone ? 4 : isTablet ? 5 : 6;

  cards.forEach((card, idx) => {
    const offset = idx - active;
    const abs = Math.abs(offset);
    const isActive = offset === 0;
    const hidden = abs > maxVisible;

    card.classList.toggle("is-active", isActive);
    card.classList.toggle("is-hidden-mobile", hidden);
    card.setAttribute("aria-selected", isActive ? "true" : "false");

    let x = 0;
    if (!isActive) {
      x = Math.sign(offset) * (activeHalf + (abs - 1) * spineGap);
    }
    const y = isActive ? -8 : abs * (isPhone ? 2.5 : 3);
    const z = isActive ? 70 : -abs * 18;
    const ry = isActive ? 0 : Math.sign(offset) * Math.min(28, 12 + abs * 2.5);
    const scale = isActive ? 1 : Math.max(0.58, 0.92 - (abs - 1) * (isPhone ? 0.085 : 0.068));
    const bright = isActive ? 1.04 : Math.max(0.46, 0.96 - abs * 0.085);
    const op = hidden ? 0 : Math.max(0.28, 1 - abs * (isPhone ? 0.14 : 0.095));

    card.style.setProperty("--sb-x", `${x.toFixed(1)}px`);
    card.style.setProperty("--sb-y", `${y.toFixed(1)}px`);
    card.style.setProperty("--sb-z", `${z.toFixed(1)}px`);
    card.style.setProperty("--sb-ry", `${ry.toFixed(1)}deg`);
    card.style.setProperty("--sb-scale", scale.toFixed(3));
    card.style.setProperty("--sb-bright", bright.toFixed(2));
    card.style.setProperty("--sb-op", op.toFixed(3));
    card.style.setProperty("--sb-zi", String(isActive ? 40 : 30 - abs));
  });

  const item = shelfState.items[active];
  if (!item) return;

  const capBody = document.querySelector(".col-shelf-caption-body");
  const titleEl = document.getElementById("colShelfTitle");
  const subEl = document.getElementById("colShelfSub");
  if (titleEl && subEl && titleEl.textContent !== item.title) {
    capBody?.classList.add("is-swapping");
    setTimeout(() => {
      titleEl.textContent = item.title;
      subEl.textContent = item.sub;
      capBody?.classList.remove("is-swapping");
    }, 110);
  }

  // Sync spotlight content smoothly
  const spotEyebrow = document.getElementById("colSpotEyebrow");
  const spotTitle = document.getElementById("colSpotTitle");
  const spotDesc = document.getElementById("colSpotDesc");
  const spotMeta = document.getElementById("colSpotMeta");
  const spotImg = document.getElementById("colSpotImg");
  if (spotEyebrow) spotEyebrow.textContent = item.eyebrow;
  if (spotTitle) spotTitle.textContent = item.title;
  if (spotDesc) spotDesc.textContent = item.desc;
  if (spotMeta) {
    spotMeta.innerHTML = item.meta.map((m) => `<span class="col-spot-chip">${m}</span>`).join("");
  }
  if (spotImg) {
    spotImg.decoding = "async";
    spotImg.src = item.imageUrl;
    spotImg.alt = `${item.title} — BRIJ CERAMIC`;
    spotImg.parentElement?.style.setProperty("--spot-bg", `url("${item.imageUrl}")`);
  }
}

function setShelfSpotlight(open) {
  const stage = document.getElementById("colShelfStage");
  const spot = document.getElementById("colShelfSpotlight");
  shelfState.spotlightOpen = open;
  if (stage) stage.classList.toggle("is-spotlight", open);
  if (spot) spot.setAttribute("aria-hidden", open ? "false" : "true");
}

function setShelfActive(nextIndex) {
  const len = shelfState.items.length;
  if (!len) return;
  const prev = shelfState.activeIndex;
  const resolved = ((nextIndex % len) + len) % len;
  let diff = resolved - prev;
  if (len > 4) {
    if (diff > len / 2) diff -= len;
    if (diff < -len / 2) diff += len;
  }
  const dir = diff === 0 ? 1 : diff > 0 ? 1 : -1;
  shelfState.activeIndex = resolved;
  updateShelfPositions();
  if (typeof window.__brijSlideBgTo === "function") {
    window.__brijSlideBgTo(resolved, dir);
  }
}

function renderCollectionsShelf() {
  const stage = document.getElementById("colShelfStage");
  const track = document.getElementById("colShelfTrack");
  if (!stage || !track) return;

  if (!shelfState.initialized) {
    shelfState.items = buildCollectionShelfItems();
    shelfState.activeIndex = Math.floor(shelfState.items.length / 2);
    track.innerHTML = "";

    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    shelfState.items.forEach((item, idx) => {
      const btn = createEl("button", "shelf-book");
      btn.type = "button";
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-label", `${item.title} — ${item.sub}`);

      const spine = createEl("div", `shelf-spine shelf-spine--${item.tone}`);
      spine.innerHTML = `<span class="shelf-spine-code">${item.code}</span><span class="shelf-spine-title">${item.title}</span><span class="shelf-spine-dot"></span>`;

      const cover = createEl("div", "shelf-cover");
      const img = document.createElement("img");
      img.src = item.imageUrl;
      img.alt = `${item.title} — BRIJ CERAMIC`;
      img.loading = Math.abs(idx - shelfState.activeIndex) <= 3 ? "eager" : "lazy";
      img.decoding = "async";
      img.referrerPolicy = "no-referrer";
      cover.appendChild(img);
      wireImageResilience(img, cover, item.title, "BRIJ CERAMIC");
      cover.appendChild(createEl("div", "shelf-cover-badge", item.badge));

      btn.append(spine, cover);

      if (canHover) {
        btn.addEventListener("pointerenter", () => {
          if (!shelfState.spotlightOpen && shelfState.activeIndex !== idx) {
            setShelfActive(idx);
          }
        });
      }

      btn.addEventListener("click", () => {
        if (shelfState.activeIndex === idx) {
          setShelfSpotlight(true);
        } else {
          setShelfActive(idx);
        }
      });

      track.appendChild(btn);
    });

    // Prev / Next arrow controls
    document.getElementById("colShelfPrev")?.addEventListener("click", () => setShelfActive(shelfState.activeIndex - 1));
    document.getElementById("colShelfNext")?.addEventListener("click", () => setShelfActive(shelfState.activeIndex + 1));

    // Spotlight controls
    document.getElementById("colSpotBack")?.addEventListener("click", () => setShelfSpotlight(false));
    document.getElementById("colSpotExplore")?.addEventListener("click", () => {
      const current = shelfState.items[shelfState.activeIndex];
      if (current?.slug) navigateTo(`#category/${current.slug}`);
    });
    document.getElementById("colSpotPrevNext")?.addEventListener("click", () => {
      setShelfActive(shelfState.activeIndex + 1);
    });

    // Keyboard navigation on the stage
    stage.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setShelfActive(shelfState.activeIndex - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setShelfActive(shelfState.activeIndex + 1);
      } else if (e.key === "Enter" && !shelfState.spotlightOpen) {
        e.preventDefault();
        setShelfSpotlight(true);
      } else if (e.key === "Escape" && shelfState.spotlightOpen) {
        e.preventDefault();
        setShelfSpotlight(false);
      }
    });

    // Touch swipe left/right on mobile phones (keeps vertical page scrolling smooth)
    let touchStartX = 0;
    let touchStartY = 0;
    let swipeLock = false;
    stage.addEventListener(
      "touchstart",
      (e) => {
        if (!e.touches.length || shelfState.spotlightOpen) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        swipeLock = false;
      },
      { passive: true }
    );
    stage.addEventListener(
      "touchmove",
      (e) => {
        if (!e.touches.length || swipeLock || shelfState.spotlightOpen) return;
        const dx = e.touches[0].clientX - touchStartX;
        const dy = e.touches[0].clientY - touchStartY;
        if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          swipeLock = true;
          setShelfActive(shelfState.activeIndex + (dx < 0 ? 1 : -1));
        }
      },
      { passive: true }
    );

    window.addEventListener("resize", () => updateShelfPositions(), { passive: true });
    shelfState.initialized = true;
  }

  setShelfSpotlight(false);
  updateShelfPositions();
}

/* --------------------------------------------------------------------------
   DEDICATED CATEGORY VIEW (7 Independent Galleries + 3D Product Shelf)
   -------------------------------------------------------------------------- */
let catShelfState = {
  items: [],
  productsRef: [],
  activeIndex: 0,
  spotlightOpen: false,
  wired: false,
  swapTimer: 0
};

function updateCategoryShelfPositions(skipMuseumSync = false) {
  const stage = document.getElementById("catShelfStage");
  const track = document.getElementById("catShelfTrack");
  if (!stage || !track) return;

  const cards = Array.from(track.querySelectorAll(".shelf-book"));
  const len = cards.length;
  if (!len) return;

  const active = Math.min(len - 1, Math.max(0, catShelfState.activeIndex));
  catShelfState.activeIndex = active;

  if (!skipMuseumSync && categoryMuseumProductsRef.length) {
    categoryMuseum.setActive(active, true);
  }

  const vw = window.innerWidth || 1200;
  const isPhone = vw <= 640;
  const isTablet = vw > 640 && vw <= 900;

  const activeHalf = isPhone ? 90 : isTablet ? 112 : 136;
  const spineGap = isPhone ? 31 : isTablet ? 41 : 51;
  const maxVisible = isPhone ? 4 : isTablet ? 5 : 6;

  cards.forEach((card, idx) => {
    const offset = idx - active;
    const abs = Math.abs(offset);
    const isActive = offset === 0;
    const culled = abs > maxVisible + 1;
    const hidden = abs > maxVisible;

    card.classList.toggle("is-active", isActive);
    card.classList.toggle("is-hidden-mobile", hidden);
    card.classList.toggle("is-culled", culled);
    card.setAttribute("aria-selected", isActive ? "true" : "false");

    if (culled) return;

    // Preload covers near the active index so rapid gliding never flashes empty
    if (abs <= 3) {
      const img = card.querySelector("img");
      if (img && img.loading === "lazy") img.loading = "eager";
    }

    let x = 0;
    if (!isActive) {
      x = Math.sign(offset) * (activeHalf + (abs - 1) * spineGap);
    }
    const y = isActive ? -8 : abs * (isPhone ? 2.5 : 3);
    const z = isActive ? 70 : -abs * 18;
    const ry = isActive ? 0 : Math.sign(offset) * Math.min(28, 12 + abs * 2.5);
    const scale = isActive ? 1 : Math.max(0.58, 0.92 - (abs - 1) * (isPhone ? 0.085 : 0.068));
    const bright = isActive ? 1.04 : Math.max(0.46, 0.96 - abs * 0.085);
    const op = hidden ? 0 : Math.max(0.28, 1 - abs * (isPhone ? 0.14 : 0.095));

    card.style.setProperty("--sb-x", `${x.toFixed(1)}px`);
    card.style.setProperty("--sb-y", `${y.toFixed(1)}px`);
    card.style.setProperty("--sb-z", `${z.toFixed(1)}px`);
    card.style.setProperty("--sb-ry", `${ry.toFixed(1)}deg`);
    card.style.setProperty("--sb-scale", scale.toFixed(3));
    card.style.setProperty("--sb-bright", bright.toFixed(2));
    card.style.setProperty("--sb-op", op.toFixed(3));
    card.style.setProperty("--sb-zi", String(isActive ? 40 : 30 - abs));
  });

  const p = catShelfState.productsRef[active];
  if (!p) return;

  // Sync live caption smoothly without overlapping timers
  const capBody = document.getElementById("catShelfCaptionBody");
  const titleEl = document.getElementById("catShelfTitle");
  const subEl = document.getElementById("catShelfSub");
  const nextSub = `${p.finish} · ${p.sku}`;
  if (titleEl && subEl && (titleEl.textContent !== p.name || subEl.textContent !== nextSub)) {
    clearTimeout(catShelfState.swapTimer);
    capBody?.classList.add("is-swapping");
    catShelfState.swapTimer = setTimeout(() => {
      titleEl.textContent = p.name;
      subEl.textContent = nextSub;
      capBody?.classList.remove("is-swapping");
    }, 95);
  }

  // Sync scrubber & counter
  const counterEl = document.getElementById("catShelfCounter");
  const rangeEl = document.getElementById("catShelfRange");
  if (counterEl) counterEl.textContent = `${active + 1} / ${len}`;
  if (rangeEl) {
    rangeEl.max = String(Math.max(0, len - 1));
    rangeEl.value = String(active);
    const pct = len > 1 ? (active / (len - 1)) * 100 : 100;
    rangeEl.style.setProperty("--scrub-pct", `${pct.toFixed(2)}%`);
  }

  // Sync split spotlight details
  const spotEyebrow = document.getElementById("catSpotEyebrow");
  const spotTitle = document.getElementById("catSpotTitle");
  const spotDesc = document.getElementById("catSpotDesc");
  const spotMeta = document.getElementById("catSpotMeta");
  const spotImg = document.getElementById("catSpotImg");
  if (spotEyebrow) spotEyebrow.textContent = `${p.categoryName} · ${p.finish}`;
  if (spotTitle) spotTitle.textContent = p.name;
  if (spotDesc) spotDesc.textContent = p.description;
  if (spotMeta) {
    spotMeta.innerHTML = [p.sku, p.material, p.dimensions]
      .filter(Boolean)
      .map((m) => `<span class="col-spot-chip">${m}</span>`)
      .join("");
  }
  if (spotImg) {
    spotImg.decoding = "async";
    spotImg.src = p.imageUrl;
    spotImg.alt = `${p.name} — ${p.categoryName}`;
    spotImg.parentElement?.style.setProperty("--spot-bg", `url("${p.imageUrl}")`);
  }
}

function setCatShelfSpotlight(open) {
  const stage = document.getElementById("catShelfStage");
  const spot = document.getElementById("catShelfSpotlight");
  catShelfState.spotlightOpen = open;
  if (stage) stage.classList.toggle("is-spotlight", open);
  if (spot) spot.setAttribute("aria-hidden", open ? "false" : "true");
}

function setCatShelfActive(nextIndex, wrap = true) {
  const len = catShelfState.productsRef.length;
  if (!len) return;
  const prev = catShelfState.activeIndex;
  const resolved = wrap ? ((nextIndex % len) + len) % len : Math.min(len - 1, Math.max(0, nextIndex));
  let diff = resolved - prev;
  if (wrap && len > 4) {
    if (diff > len / 2) diff -= len;
    if (diff < -len / 2) diff += len;
  }
  const dir = diff === 0 ? 1 : diff > 0 ? 1 : -1;
  catShelfState.activeIndex = resolved;
  updateCategoryShelfPositions();
  if (typeof window.__brijSlideBgTo === "function") {
    window.__brijSlideBgTo(resolved, dir);
  }
}

function wireCatShelfEvents() {
  if (catShelfState.wired) return;
  catShelfState.wired = true;

  const stage = document.getElementById("catShelfStage");
  if (!stage) return;

  document.getElementById("catShelfPrev")?.addEventListener("click", () => setCatShelfActive(catShelfState.activeIndex - 1));
  document.getElementById("catShelfNext")?.addEventListener("click", () => setCatShelfActive(catShelfState.activeIndex + 1));

  document.getElementById("catShelfRange")?.addEventListener("input", (e) => {
    const idx = parseInt(e.target.value, 10);
    if (!Number.isNaN(idx)) setCatShelfActive(idx, false);
  });

  document.getElementById("catSpotBack")?.addEventListener("click", () => setCatShelfSpotlight(false));
  document.getElementById("catSpotPrev")?.addEventListener("click", () => setCatShelfActive(catShelfState.activeIndex - 1));
  document.getElementById("catSpotNext")?.addEventListener("click", () => setCatShelfActive(catShelfState.activeIndex + 1));

  const openActiveModal = () => {
    if (!catShelfState.productsRef.length) return;
    openProductModal(catShelfState.productsRef, catShelfState.activeIndex);
  };
  document.getElementById("catSpotInspect")?.addEventListener("click", openActiveModal);
  document.getElementById("catSpotCover")?.addEventListener("click", openActiveModal);

  stage.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setCatShelfActive(catShelfState.activeIndex - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setCatShelfActive(catShelfState.activeIndex + 1);
    } else if (e.key === "Enter" && !catShelfState.spotlightOpen) {
      e.preventDefault();
      setCatShelfSpotlight(true);
    } else if (e.key === "Escape" && catShelfState.spotlightOpen) {
      e.preventDefault();
      setCatShelfSpotlight(false);
    }
  });

  // Responsive multi-step swipe on mobile phones (keeps vertical scrolling native & silky)
  let touchStartX = 0;
  let touchStartY = 0;
  let lastStepX = 0;
  let swipeMode = false;
  stage.addEventListener(
    "touchstart",
    (e) => {
      if (!e.touches.length || catShelfState.spotlightOpen) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      lastStepX = touchStartX;
      swipeMode = false;
    },
    { passive: true }
  );
  stage.addEventListener(
    "touchmove",
    (e) => {
      if (!e.touches.length || catShelfState.spotlightOpen) return;
      const cx = e.touches[0].clientX;
      const cy = e.touches[0].clientY;
      if (!swipeMode && Math.abs(cx - touchStartX) > 26 && Math.abs(cx - touchStartX) > Math.abs(cy - touchStartY) * 1.35) {
        swipeMode = true;
      }
      if (swipeMode && Math.abs(cx - lastStepX) >= 34) {
        const dir = cx < lastStepX ? 1 : -1;
        lastStepX = cx;
        setCatShelfActive(catShelfState.activeIndex + dir, false);
      }
    },
    { passive: true }
  );

  window.addEventListener("resize", () => updateCategoryShelfPositions(), { passive: true });
}

function renderCategoryShelf(products, cat) {
  const band = document.getElementById("catShelfBand");
  const track = document.getElementById("catShelfTrack");
  const scrubWrap = document.getElementById("catShelfScrubberWrap");
  if (!band || !track) return;

  wireCatShelfEvents();

  if (!products.length) {
    band.style.display = "none";
    return;
  }
  band.style.display = "";

  // Dynamic ambient flanking words matching the active category
  const ambL = document.getElementById("catShelfAmbientL");
  const ambR = document.getElementById("catShelfAmbientR");
  if (cat && ambL && ambR) {
    const words = cat.name.replace(/&/g, " ").trim().split(/\s+/).filter(Boolean);
    ambL.textContent = (words[0] || "BRIJ").toUpperCase().slice(0, 8);
    ambR.textContent = (words[1] || "CERAMIC").toUpperCase().slice(0, 8);
  }

  catShelfState.productsRef = products;
  catShelfState.activeIndex = Math.min(Math.floor(products.length / 2), products.length - 1);
  if (products.length <= 6) catShelfState.activeIndex = Math.floor(products.length / 2);

  if (scrubWrap) scrubWrap.style.display = products.length > 1 ? "" : "none";

  const tones = ["olive", "cream", "sage", "espresso"];
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const frag = document.createDocumentFragment();
  track.innerHTML = "";

  products.forEach((p, idx) => {
    const btn = createEl("button", "shelf-book");
    btn.type = "button";
    btn.setAttribute("role", "option");
    btn.setAttribute("aria-label", `${p.name} — ${p.finish}`);

    const spine = createEl("div", `shelf-spine shelf-spine--${tones[idx % tones.length]}`);
    const shortCode = (p.sku || "").split("-").pop() || String(idx + 1).padStart(2, "0");
    spine.innerHTML = `<span class="shelf-spine-code">${shortCode}</span><span class="shelf-spine-title">${p.name}</span><span class="shelf-spine-dot"></span>`;

    const cover = createEl("div", "shelf-cover");
    const img = document.createElement("img");
    img.src = p.imageUrl;
    img.alt = `${p.name} — ${p.categoryName}`;
    img.loading = Math.abs(idx - catShelfState.activeIndex) <= 3 ? "eager" : "lazy";
    img.decoding = "async";
    img.referrerPolicy = "no-referrer";
    cover.appendChild(img);
    wireImageResilience(img, cover, p.name, p.categoryName);
    cover.appendChild(createEl("div", "shelf-cover-badge", p.finish || "Tap to Open"));

    btn.append(spine, cover);

    if (canHover) {
      btn.addEventListener("pointerenter", () => {
        if (!catShelfState.spotlightOpen && catShelfState.activeIndex !== idx) {
          setCatShelfActive(idx, false);
        }
      });
    }

    btn.addEventListener("click", () => {
      if (catShelfState.activeIndex === idx) {
        setCatShelfSpotlight(true);
      } else {
        setCatShelfActive(idx, false);
      }
    });

    frag.appendChild(btn);
  });

  track.appendChild(frag);
  setCatShelfSpotlight(false);
  updateCategoryShelfPositions();
}

function renderCategoryView(slug) {
  const cat = getCategoryBySlug(slug);
  document.getElementById("catBreadcrumbName").textContent = cat.name;
  document.getElementById("catBannerTitle").textContent = cat.name;
  document.getElementById("catBannerDesc").textContent = cat.shortDesc;

  const tabsWrap = document.getElementById("catQuickTabs");
  if (tabsWrap) {
    tabsWrap.innerHTML = "";
    BRIJ_CATEGORIES.forEach((c) => {
      const btn = createEl("button", c.slug === slug ? "filter-tab is-active" : "filter-tab", `${c.name} (${getProductsByCategory(c.slug).length})`);
      btn.type = "button";
      btn.addEventListener("click", () => navigateTo(`#category/${c.slug}`));
      tabsWrap.appendChild(btn);
    });
  }

  renderCategoryGrid(slug);
}

function renderCategoryGrid(slug) {
  const cat = getCategoryBySlug(slug);
  const allInCat = getProductsByCategory(slug);
  categoryMuseumProductsRef = allInCat;

  renderCategoryShelf(allInCat, cat);
  categoryMuseum.render(
    allInCat.map((p) => ({
      eyebrow: `${p.categoryName} · ${p.finish}`,
      title: p.name,
      desc: p.description,
      meta: [p.sku, p.material, p.dimensions].filter(Boolean),
      imageUrl: p.imageUrl
    })),
    Math.min(Math.floor(allInCat.length / 2), Math.max(0, allInCat.length - 1))
  );
}

/* --------------------------------------------------------------------------
   ABOUT US — 5 DIFFERENT CERAMIC INDUSTRY MACHINES GRID
   -------------------------------------------------------------------------- */
function renderAboutMachines() {
  const grid = document.getElementById("aboutMachinesGrid");
  if (!grid) return;
  grid.innerHTML = "";

  const machinesList = BRIJ_MACHINES.slice(1, 6);
  machinesList.forEach((item, idx) => {
    const card = createEl("button", idx === 0 ? "gallery-card machine-card--featured" : "gallery-card");
    card.type = "button";
    card.addEventListener("click", () => openGalleryModal(idx, machinesList));

    const media = createEl("div", "gallery-media machine-media");
    const img = document.createElement("img");
    img.src = item.imageUrl;
    img.alt = `${item.title} — ${item.stage}`;
    img.loading = "lazy";
    img.decoding = "async";
    img.referrerPolicy = "no-referrer";
    media.appendChild(img);
    wireImageResilience(img, media, item.title, item.stage);

    const body = createEl("div", "gallery-body");
    body.appendChild(createEl("div", "gallery-stage", item.stage));
    body.appendChild(createEl("h3", "gallery-title", item.title));
    body.appendChild(createEl("p", "gallery-desc", item.description));

    card.append(media, body);
    grid.appendChild(card);
  });
}

/* --------------------------------------------------------------------------
   PRODUCT LIGHTBOX MODAL
   -------------------------------------------------------------------------- */
function openProductModal(list, index) {
  currentModalList = list;
  currentModalIndex = index;
  updateProductModalContent();
  const modal = document.getElementById("productModal");
  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeProductModal() {
  const modal = document.getElementById("productModal");
  if (!modal.classList.contains("is-open")) return;
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

function preloadAdjacentImages(list, index) {
  if (!list || list.length <= 1) return;
  const len = list.length;
  [-1, 1].forEach((d) => {
    const neighbor = list[(index + d + len) % len];
    if (neighbor && neighbor.imageUrl) {
      const pre = new Image();
      pre.decoding = "async";
      pre.referrerPolicy = "no-referrer";
      pre.src = neighbor.imageUrl;
    }
  });
}

function updateProductModalContent() {
  const p = currentModalList[currentModalIndex];
  if (!p) return;

  const wrap = document.getElementById("pmMediaWrap");
  const existingFallback = wrap.querySelector(".img-fallback");
  if (existingFallback) existingFallback.remove();

  wrap.style.setProperty("--modal-bg-url", `url("${p.imageUrl}")`);

  const img = document.getElementById("pmImg");
  img.style.display = "block";
  img.decoding = "async";
  img.classList.remove("is-loaded");
  img.src = p.imageUrl;
  img.alt = `${p.name} — ${p.categoryName}`;
  wireImageResilience(img, wrap, p.name, p.categoryName);
  preloadAdjacentImages(currentModalList, currentModalIndex);

  document.getElementById("pmKicker").textContent = `${p.categoryName} · ${p.sku}`;
  document.getElementById("pmTitle").textContent = p.name;
  document.getElementById("pmDesc").textContent = p.description;
  document.getElementById("pmCategory").textContent = p.categoryName;
  document.getElementById("pmSku").textContent = p.sku;
  document.getElementById("pmFinish").textContent = p.finish;
  document.getElementById("pmMaterial").textContent = p.material;
  document.getElementById("pmDimensions").textContent = p.dimensions;

  const waBtn = document.getElementById("pmWhatsAppBtn");
  waBtn.href = buildWhatsAppUrl(
    `Hello BRIJ CERAMIC, I would like to enquire about wholesale details for "${p.name}" (${p.sku}, ${p.categoryName}).`
  );

  const showNav = currentModalList.length > 1;
  document.getElementById("pmPrev").style.display = showNav ? "inline-flex" : "none";
  document.getElementById("pmNext").style.display = showNav ? "inline-flex" : "none";
}

function stepProductModal(delta) {
  if (!currentModalList.length) return;
  currentModalIndex = (currentModalIndex + delta + currentModalList.length) % currentModalList.length;
  updateProductModalContent();
  if (typeof window.__brijSlideBgTo === "function") {
    window.__brijSlideBgTo(currentModalIndex, delta >= 0 ? 1 : -1);
  }
}

/* --------------------------------------------------------------------------
   FACTORY GALLERY LIGHTBOX MODAL
   -------------------------------------------------------------------------- */
function openGalleryModal(index, listRef = BRIJ_FACTORY_GALLERY) {
  currentGalleryList = listRef;
  currentGalleryIndex = index;
  updateGalleryModalContent();
  const modal = document.getElementById("galleryModal");
  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeGalleryModal() {
  const modal = document.getElementById("galleryModal");
  if (!modal.classList.contains("is-open")) return;
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

function updateGalleryModalContent() {
  const item = currentGalleryList[currentGalleryIndex];
  if (!item) return;

  const wrap = document.getElementById("gmMediaWrap");
  const oldFallback = wrap.querySelector(".img-fallback");
  if (oldFallback) oldFallback.remove();

  wrap.style.setProperty("--modal-bg-url", `url("${item.imageUrl}")`);

  const img = document.getElementById("gmImg");
  img.style.display = "block";
  img.decoding = "async";
  img.classList.remove("is-loaded");
  img.src = item.imageUrl;
  img.alt = item.title;
  wireImageResilience(img, wrap, item.title, item.stage);
  preloadAdjacentImages(currentGalleryList, currentGalleryIndex);

  document.getElementById("gmStage").textContent = item.stage;
  document.getElementById("gmTitle").textContent = item.title;
  document.getElementById("gmDesc").textContent = item.description;

  const showNav = currentGalleryList.length > 1;
  const gPrev = document.getElementById("gmPrev");
  const gNext = document.getElementById("gmNext");
  if (gPrev) gPrev.style.display = showNav ? "inline-flex" : "none";
  if (gNext) gNext.style.display = showNav ? "inline-flex" : "none";
}

function stepGalleryModal(delta) {
  if (!currentGalleryList.length) return;
  currentGalleryIndex = (currentGalleryIndex + delta + currentGalleryList.length) % currentGalleryList.length;
  updateGalleryModalContent();
}

/* --------------------------------------------------------------------------
   CONTACT FORM (Pure Frontend Validation + WhatsApp Handoff Link)
   -------------------------------------------------------------------------- */
function initContactForm() {
  const form = document.getElementById("contactForm");
  const feedback = document.getElementById("contactFeedback");
  if (!form || !feedback) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("cfName").value.trim();
    const company = document.getElementById("cfCompany").value.trim();
    const phone = document.getElementById("cfPhone").value.trim();
    const email = document.getElementById("cfEmail").value.trim();
    const type = document.getElementById("cfType").value;
    const category = document.getElementById("cfCategory").value;
    const city = document.getElementById("cfCity").value.trim();
    const message = document.getElementById("cfMessage").value.trim();

    if (!name || !phone || !message) {
      feedback.className = "form-feedback is-visible is-error";
      feedback.textContent = "Please fill in your full name, phone/WhatsApp number, and enquiry message.";
      return;
    }

    const summary = `Hello BRIJ CERAMIC,\nEnquiry Type: ${type}\nName: ${name}${company ? ` (${company})` : ""}\nPhone: ${phone}${email ? `\nEmail: ${email}` : ""}${city ? `\nLocation: ${city}` : ""}\nCategory: ${category}\nMessage: ${message}`;
    const waUrl = buildWhatsAppUrl(summary);

    feedback.className = "form-feedback is-visible is-success";
    feedback.innerHTML = "";
    feedback.appendChild(
      createEl(
        "div",
        "",
        `Thank you, ${name}. Your ${type.toLowerCase()} summary is prepared locally (no backend storage). Continue directly via WhatsApp or copy your enquiry details.`
      )
    );
    const waLink = createEl("a", "btn btn--green btn--sm", "Send This Enquiry on WhatsApp");
    waLink.href = waUrl;
    waLink.target = "_blank";
    waLink.rel = "noopener noreferrer";
    waLink.style.marginTop = "0.75rem";
    feedback.appendChild(waLink);
  });

  form.addEventListener("reset", () => {
    feedback.className = "form-feedback";
    feedback.textContent = "";
  });
}

/* --------------------------------------------------------------------------
   POPULATE SHARED NAVIGATION LISTS & SELECT DROPDOWNS
   -------------------------------------------------------------------------- */
function populateSharedLists() {
  const footerCats = document.getElementById("footerCatLinks");
  const mobileCats = document.getElementById("mobileCatLinks");
  const cfCatSelect = document.getElementById("cfCategory");

  if (cfCatSelect) {
    cfCatSelect.innerHTML = "";
    const optAll = document.createElement("option");
    optAll.value = "All Ceramic Categories";
    optAll.textContent = "All Ceramic Categories";
    cfCatSelect.appendChild(optAll);
  }

  BRIJ_CATEGORIES.forEach((cat) => {
    if (footerCats) {
      const li = document.createElement("li");
      const a = createEl("a", "", cat.name);
      a.href = `#category/${cat.slug}`;
      a.addEventListener("click", (e) => {
        e.preventDefault();
        navigateTo(`#category/${cat.slug}`);
      });
      li.appendChild(a);
      footerCats.appendChild(li);
    }

    if (mobileCats) {
      const a = createEl("a", "mobile-cat-link", cat.name);
      a.href = `#category/${cat.slug}`;
      a.addEventListener("click", (e) => {
        e.preventDefault();
        navigateTo(`#category/${cat.slug}`);
      });
      mobileCats.appendChild(a);
    }

    if (cfCatSelect) {
      const opt = document.createElement("option");
      opt.value = cat.name;
      opt.textContent = cat.name;
      cfCatSelect.appendChild(opt);
    }
  });

  const yearEl = document.getElementById("footerYear");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
}

/* --------------------------------------------------------------------------
   BOOT & GLOBAL LISTENERS
   -------------------------------------------------------------------------- */
function init() {
  populateSharedLists();
  renderHomeHeroAndFeatures();
  renderCollectionsShelf();
  renderCollectionsMuseum();
  renderAboutMachines();
  initContactForm();
  initLuxuryEffects();

  // Route clicks on any link with [data-route]
  document.addEventListener("click", (e) => {
    const routeTarget = e.target.closest("[data-route]");
    if (routeTarget) {
      e.preventDefault();
      navigateTo(`#${routeTarget.dataset.route}`);
    }
  });

  window.addEventListener("hashchange", applyRoute);

  // Mobile drawer
  document.getElementById("mobileMenuOpen")?.addEventListener("click", openMobileDrawer);
  document.getElementById("mobileMenuClose")?.addEventListener("click", closeMobileDrawer);
  document.getElementById("mobileNavDrawer")?.addEventListener("click", (e) => {
    if (e.target.id === "mobileNavDrawer") closeMobileDrawer();
  });

  // Product modal controls
  document.getElementById("pmClose")?.addEventListener("click", closeProductModal);
  document.getElementById("pmPrev")?.addEventListener("click", () => stepProductModal(-1));
  document.getElementById("pmNext")?.addEventListener("click", () => stepProductModal(1));
  document.getElementById("productModal")?.addEventListener("click", (e) => {
    if (e.target.id === "productModal") closeProductModal();
  });
  document.getElementById("pmContactBtn")?.addEventListener("click", () => {
    const p = currentModalList[currentModalIndex];
    closeProductModal();
    navigateTo("#contact");
    if (p) {
      const catSel = document.getElementById("cfCategory");
      const msgEl = document.getElementById("cfMessage");
      if (catSel) catSel.value = p.categoryName;
      if (msgEl) {
        msgEl.value = `Enquiry regarding wholesale availability for ${p.name} (${p.sku}, ${p.categoryName}).`;
      }
    }
  });

  // Gallery modal controls
  document.getElementById("gmClose")?.addEventListener("click", closeGalleryModal);
  document.getElementById("gmPrev")?.addEventListener("click", () => stepGalleryModal(-1));
  document.getElementById("gmNext")?.addEventListener("click", () => stepGalleryModal(1));
  document.getElementById("galleryModal")?.addEventListener("click", (e) => {
    if (e.target.id === "galleryModal") closeGalleryModal();
  });

  // Smooth horizontal touch swipe inside Product & Gallery lightbox modals
  const wireModalSwipe = (wrapId, stepFn) => {
    const el = document.getElementById(wrapId);
    if (!el) return;
    let sx = 0;
    let sy = 0;
    let locked = false;
    el.addEventListener("touchstart", (e) => {
      if (!e.touches.length) return;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      locked = false;
    }, { passive: true });
    el.addEventListener("touchmove", (e) => {
      if (!e.touches.length || locked) return;
      const dx = e.touches[0].clientX - sx;
      const dy = e.touches[0].clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        locked = true;
        stepFn(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
  };
  wireModalSwipe("pmMediaWrap", stepProductModal);
  wireModalSwipe("gmMediaWrap", stepGalleryModal);

  // Keyboard navigation for modals & drawer
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeProductModal();
      closeGalleryModal();
      closeMobileDrawer();
    }
    if (document.getElementById("productModal").classList.contains("is-open")) {
      if (e.key === "ArrowLeft") stepProductModal(-1);
      if (e.key === "ArrowRight") stepProductModal(1);
    }
    if (document.getElementById("galleryModal").classList.contains("is-open")) {
      if (e.key === "ArrowLeft") stepGalleryModal(-1);
      if (e.key === "ArrowRight") stepGalleryModal(1);
    }
  });

  // Initial route
  applyRoute();
}

/* --------------------------------------------------------------------------
   LUXURY ANIMATIONS & INTERACTIVE EFFECTS
   Scroll progress · Header depth · Reveal stagger · Card spotlight · Counter
   -------------------------------------------------------------------------- */
let revealObserver = null;

function refreshRevealObserver() {
  const activeView = document.querySelector(".view-section.is-active");
  if (!activeView) return;

  const targets = activeView.querySelectorAll(
    ".band-header, .split-media, .split-copy, .exterior-frame, .map-frame, .category-card, .product-card, .gallery-card, .pillar-card, .contact-info-card, .contact-form-card"
  );

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion || !("IntersectionObserver" in window)) {
    targets.forEach((el) => el.classList.add("reveal", "is-visible"));
    return;
  }

  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: "220px 0px 260px 0px" }
    );
  }

  const vh = window.innerHeight || 800;
  let lastParent = null;
  let siblingIdx = 0;
  targets.forEach((el) => {
    if (el.classList.contains("is-visible")) return;
    el.classList.add("reveal");

    // Fast O(1) sibling stagger capped for snappy scrolling
    const parent = el.parentElement;
    if (
      parent &&
      (parent.classList.contains("product-grid") ||
        parent.classList.contains("category-grid") ||
        parent.classList.contains("machines-grid") ||
        parent.classList.contains("pillars-grid") ||
        parent.classList.contains("gallery-grid"))
    ) {
      if (parent !== lastParent) {
        lastParent = parent;
        siblingIdx = 0;
      } else {
        siblingIdx++;
      }
      const delay = (siblingIdx % 4) * 32;
      el.style.setProperty("--reveal-delay", `${delay}ms`);
    } else {
      el.style.setProperty("--reveal-delay", "0ms");
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < vh * 1.15 && rect.bottom > -200) {
      el.classList.add("is-visible");
    } else {
      revealObserver.observe(el);
    }
  });

  if (typeof window.__brijRefreshPhotoZoom === "function") {
    window.__brijRefreshPhotoZoom();
  }
}

function animateHeroCounter() {
  const el = document.getElementById("heroProductCount");
  if (!el) return;
  const target = getAllProducts().length;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    el.textContent = `${target}+`;
    return;
  }
  const duration = 1100;
  const start = performance.now();
  function tick(now) {
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    const val = Math.round(eased * target);
    el.textContent = `${val}+`;
    if (progress < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function initLuxuryEffects() {
  // Inject 3D scroll-driven 12-scene Olive Green & Cream ceramic-industry backgrounds
  const BG_SCENES = [
    { src: "/assets/aistudio/hero_olive_cream_stage_1798351909638_4b903b21.jpg", tone: "studio" },
    { src: "https://images.unsplash.com/photo-1621846323386-a60faf26f962?auto=format&fit=crop&w=1280&q=78", tone: "studio" },
    { src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d3/Ball_mill_with_ceramic_beads.JPG/1280px-Ball_mill_with_ceramic_beads.JPG", tone: "machine" },
    { src: "https://images.unsplash.com/photo-1574781388952-2489b7e87327?auto=format&fit=crop&w=1280&q=78", tone: "studio" },
    { src: "https://images.unsplash.com/photo-1720036237334-9263cd28c3d4?auto=format&fit=crop&w=1280&q=78", tone: "machine" },
    { src: "https://images.unsplash.com/photo-1731162694267-1e49d7911474?auto=format&fit=crop&w=1280&q=78", tone: "studio" },
    { src: "https://tiimg.tistatic.com/fp/1/005/836/paper-cup-forming-machine-909.jpg", tone: "machine" },
    { src: "https://images.unsplash.com/photo-1701328778019-e95dedbf5346?auto=format&fit=crop&w=1280&q=78", tone: "studio" },
    { src: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTx5HEOV0nyyawqz3CQ6zh1eOPRsx7a0vX92AkyAiPaG7OgY5CeE5PS-2U&s=10", tone: "machine" },
    { src: "https://images.unsplash.com/photo-1771830938061-6571ff3567e1?auto=format&fit=crop&w=1280&q=78", tone: "studio" },
    { src: "https://pub-36eea33d6f1540d281c285671ffb8664.r2.dev/2026/10/23/metal_parts_roller_hearth_annealing_furnace_KEf.webp", tone: "machine-warm" },
    { src: "https://images.unsplash.com/photo-1571769562670-f1080680566b?auto=format&fit=crop&w=1280&q=78", tone: "machine" },
  ];
  let bg3dNodes = [];
  let bg3dImgs = [];
  if (!document.getElementById("scrollBg3D")) {
    const bg3d = document.createElement("div");
    bg3d.id = "scrollBg3D";
    bg3d.className = "scroll-bg-3d";
    bg3d.setAttribute("aria-hidden", "true");
    bg3d.innerHTML =
      BG_SCENES.map(
        (scene, i) =>
          `<div class="bg3d-layer${i === 0 ? " is-active is-composited" : ""}" data-scene="${i}" data-tone="${scene.tone}" style="opacity:${i === 0 ? "1" : "0"};visibility:${i === 0 ? "visible" : "hidden"};"><img src="${scene.src}" alt="" loading="${i <= 2 ? "eager" : "lazy"}" decoding="async" referrerpolicy="no-referrer" /></div>`
      ).join("") + `<div class="bg3d-scrim"></div>`;
    document.body.prepend(bg3d);
    bg3dNodes = Array.from(bg3d.querySelectorAll(".bg3d-layer"));
    bg3dImgs = Array.from(bg3d.querySelectorAll(".bg3d-layer img"));
  } else {
    bg3dNodes = Array.from(document.querySelectorAll("#scrollBg3D .bg3d-layer"));
    bg3dImgs = Array.from(document.querySelectorAll("#scrollBg3D .bg3d-layer img"));
  }

  // Keep a very lightweight subtle olive-and-cream silk sheen softly ABOVE the 3D scenes (zero SVG blur filters)
  if (!document.getElementById("emeraldSilkBg")) {
    const silk = document.createElement("div");
    silk.id = "emeraldSilkBg";
    silk.className = "emerald-silk-bg";
    silk.setAttribute("aria-hidden", "true");
    silk.innerHTML = `
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="ribbonMain" x1="0%" y1="0%" x2="100%" y2="85%">
            <stop offset="0%" stop-color="#e5edd5" stop-opacity="0"/>
            <stop offset="35%" stop-color="#879e58" stop-opacity="0.28"/>
            <stop offset="52%" stop-color="#f7f1e1" stop-opacity="0.38"/>
            <stop offset="72%" stop-color="#4e6132" stop-opacity="0.2"/>
            <stop offset="100%" stop-color="#182012" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <path d="M-120,690 C220,520 420,860 820,610 C1120,420 1280,540 1560,310" fill="none" stroke="url(#ribbonMain)" stroke-width="24" opacity="0.1"/>
        <path d="M-120,690 C220,520 420,860 820,610 C1120,420 1280,540 1560,310" fill="none" stroke="url(#ribbonMain)" stroke-width="2" opacity="0.4"/>
      </svg>
    `;
    const bg3dRef = document.getElementById("scrollBg3D");
    if (bg3dRef && bg3dRef.parentNode) {
      bg3dRef.parentNode.insertBefore(silk, bg3dRef.nextSibling);
    } else {
      document.body.prepend(silk);
    }
  }

  const progressBar = document.getElementById("scrollProgress");
  const header = document.querySelector(".site-header");
  const topBtn = document.getElementById("backToTopBtn");
  const parallaxWrap = document.getElementById("heroParallaxWrap");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  let mouseTiltX = 0;
  let mouseTiltY = 0;
  let lastProgress = 0;

  const getViewSceneOffset = () => {
    const hash = window.location.hash || "#home";
    if (hash.startsWith("#contact")) return 0.82;
    if (hash.startsWith("#about")) return 0.91;
    if (hash.startsWith("#collections") || hash.startsWith("#category")) return 0.45;
    return 0;
  };

  const preloadNearbyScenes = (activeIndex) => {
    const start = Math.max(0, activeIndex - 1);
    const end = Math.min(bg3dImgs.length - 1, activeIndex + 2);
    for (let i = start; i <= end; i++) {
      const img = bg3dImgs[i];
      if (img && img.loading === "lazy") {
        img.loading = "eager";
        if (img.decode) img.decode().catch(() => {});
      }
    }
  };

  let slideSceneMode = false;
  let slideSceneIndex = -1;
  let slideCleanupTimer = 0;
  const bg3dHost = document.getElementById("scrollBg3D");

  const slideBgTo = (targetIdx, dir = 1) => {
    if (!bg3dNodes.length || !bg3dHost) return;
    const count = bg3dNodes.length;
    const nextIdx = ((targetIdx % count) + count) % count;
    if (nextIdx === slideSceneIndex && slideSceneMode) return;

    const prevIdx = slideSceneIndex >= 0 ? slideSceneIndex : 0;
    const stepDir = dir >= 0 ? 1 : -1;
    slideSceneMode = true;
    slideSceneIndex = nextIdx;
    preloadNearbyScenes(nextIdx);

    const incoming = bg3dNodes[nextIdx];
    const outgoing = prevIdx !== nextIdx ? bg3dNodes[prevIdx] : null;
    if (!incoming) return;

    clearTimeout(slideCleanupTimer);

    if (reducedMotion) {
      bg3dNodes.forEach((n, i) => {
        const active = i === nextIdx;
        n.classList.toggle("is-active", active);
        n.classList.toggle("is-composited", active);
        n.style.opacity = active ? "1" : "0";
        n.style.visibility = active ? "visible" : "hidden";
        n.style.transform = "translate3d(0, 0, 0)";
        n.style.zIndex = active ? "1" : "0";
      });
      return;
    }

    // Hide unrelated layers completely so the GPU only composites incoming & outgoing
    bg3dNodes.forEach((n, i) => {
      if (i !== nextIdx && i !== prevIdx) {
        n.classList.remove("is-active", "is-composited");
        n.style.opacity = "0";
        n.style.visibility = "hidden";
        n.style.zIndex = "0";
        n.style.transform = "translate3d(0, 0, 0) scale(1.04)";
      }
    });

    // Ensure incoming image is eagerly loaded
    const inImg = bg3dImgs[nextIdx];
    if (inImg && inImg.loading === "lazy") inImg.loading = "eager";

    // Stage incoming off-axis in slide direction with transitions paused for 1 crisp paint
    bg3dHost.classList.remove("is-sliding");
    incoming.classList.add("is-composited");
    incoming.style.zIndex = "2";
    incoming.style.visibility = "visible";
    incoming.style.opacity = "0.18";
    incoming.style.transform = `translate3d(${stepDir * 12}%, 0, 0) scale(1.06)`;
    if (outgoing) {
      outgoing.classList.add("is-composited");
      outgoing.style.zIndex = "1";
      outgoing.style.visibility = "visible";
      outgoing.style.opacity = "1";
      outgoing.style.transform = "translate3d(0, 0, 0) scale(1.04)";
    }

    // Commit reflow once so the horizontal slide animates smoothly at 60/120fps
    void incoming.offsetWidth;
    bg3dHost.classList.add("is-sliding");

    incoming.classList.add("is-active");
    incoming.style.opacity = "1";
    incoming.style.transform = "translate3d(0, 0, 0) scale(1.04)";

    if (outgoing) {
      outgoing.classList.remove("is-active");
      outgoing.style.opacity = "0";
      outgoing.style.transform = `translate3d(${stepDir * -10}%, 0, 0) scale(1.06)`;
    }

    slideCleanupTimer = setTimeout(() => {
      if (outgoing && slideSceneIndex !== prevIdx) {
        outgoing.classList.remove("is-composited");
        outgoing.style.visibility = "hidden";
        outgoing.style.zIndex = "0";
        outgoing.style.transform = "translate3d(0, 0, 0) scale(1.04)";
      }
      bg3dHost.classList.remove("is-sliding");
    }, 880);
  };

  const applyBg3D = (scrollPct) => {
    if (!bg3dNodes.length) return;
    if (slideSceneMode) {
      const hash = window.location.hash || "#home";
      if (hash.startsWith("#collections") || hash.startsWith("#category")) {
        return; // Keep the slid background scene pinned while exploring the collection
      }
      slideSceneMode = false;
      slideSceneIndex = -1;
      bg3dHost?.classList.remove("is-sliding");
      bg3dNodes.forEach((n) => {
        n.style.zIndex = "";
      });
    }

    const count = bg3dNodes.length;
    const offset = getViewSceneOffset();
    const mapped = Math.min(1, Math.max(0, scrollPct * (1 - offset * 0.5) + offset));
    const exact = mapped * (count - 1);
    const isDesktop = window.innerWidth > 640;

    preloadNearbyScenes(Math.round(exact));

    for (let i = 0; i < count; i++) {
      const dist = i - exact;
      const absDist = Math.abs(dist);
      // Crisp cinematic cross-fade so each of the 12 ceramic scenes stands out clearly on scroll
      const opacity = absDist >= 0.92 ? 0 : Math.max(0, 1 - absDist / 0.92);
      const node = bg3dNodes[i];
      if (opacity <= 0.005) {
        if (node.style.visibility !== "hidden") {
          node.style.opacity = "0";
          node.style.visibility = "hidden";
          node.style.pointerEvents = "none";
          node.classList.remove("is-active", "is-composited");
        }
        continue;
      }
      node.classList.add("is-active", "is-composited");
      node.style.visibility = "visible";
      node.style.opacity = opacity.toFixed(3);
      if (!reducedMotion) {
        const scale = isDesktop ? 1.04 + absDist * 0.05 : 1.02;
        const tx = isDesktop ? mouseTiltX * -4.2 : 0;
        const ty = dist * (isDesktop ? 24 : 8) + (isDesktop ? mouseTiltY * 3.0 : 0);
        node.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
      } else {
        node.style.transform = "translate3d(0, 0, 0)";
      }
    }
  };
  window.__brijApplyBg3D = () => applyBg3D(lastProgress);
  window.__brijSlideBgTo = slideBgTo;
  window.__brijOnRouteBg = (view) => {
    if (view !== "collections" && view !== "category") {
      slideSceneMode = false;
      slideSceneIndex = -1;
      bg3dHost?.classList.remove("is-sliding");
      bg3dNodes.forEach((n) => {
        n.style.zIndex = "";
      });
    } else if (!slideSceneMode) {
      // Seed starting scene index on first entry to Collections / Category
      const count = bg3dNodes.length || 12;
      slideSceneIndex = Math.round(getViewSceneOffset() * (count - 1));
    }
    applyBg3D(lastProgress);
  };



  // Inject floating olive-green & warm-cream glossy bubbles across the whole site (pure CSS GPU animation)
  if (!document.getElementById("floatingBubbles") && !reducedMotion) {
    const bubblesWrap = document.createElement("div");
    bubblesWrap.id = "floatingBubbles";
    bubblesWrap.className = "floating-bubbles";
    bubblesWrap.setAttribute("aria-hidden", "true");

    // Evenly distributed horizontal slots with varied sizes, sway, durations & negative delays for instant presence
    const bubbleSpecs = [
      { left: 5, size: 14, dur: 17, delay: -3, sway: 14, tone: "cream", mob: true },
      { left: 11, size: 9, dur: 14, delay: -10, sway: -12, tone: "olive", mob: true },
      { left: 16, size: 22, dur: 22, delay: -7, sway: 18, tone: "sage", mob: false },
      { left: 22, size: 11, dur: 16, delay: -12, sway: -10, tone: "cream", mob: true },
      { left: 27, size: 7, dur: 13, delay: -5, sway: 12, tone: "olive", mob: false },
      { left: 32, size: 16, dur: 19, delay: -15, sway: -16, tone: "olive", mob: true },
      { left: 38, size: 10, dur: 15, delay: -2, sway: 10, tone: "cream", mob: true },
      { left: 43, size: 24, dur: 24, delay: -18, sway: -14, tone: "sage", mob: false },
      { left: 48, size: 8, dur: 14, delay: -8, sway: 14, tone: "olive", mob: true },
      { left: 54, size: 13, dur: 18, delay: -13, sway: -12, tone: "cream", mob: true },
      { left: 59, size: 19, dur: 21, delay: -4, sway: 16, tone: "olive", mob: false },
      { left: 64, size: 10, dur: 15, delay: -11, sway: -10, tone: "sage", mob: true },
      { left: 69, size: 26, dur: 25, delay: -16, sway: 14, tone: "cream", mob: false },
      { left: 74, size: 12, dur: 17, delay: -6, sway: -16, tone: "olive", mob: true },
      { left: 79, size: 8, dur: 13, delay: -9, sway: 12, tone: "cream", mob: true },
      { left: 84, size: 18, dur: 20, delay: -14, sway: -14, tone: "sage", mob: false },
      { left: 89, size: 11, dur: 16, delay: -1, sway: 10, tone: "cream", mob: true },
      { left: 94, size: 15, dur: 19, delay: -11, sway: -12, tone: "olive", mob: true },
      { left: 8, size: 12, dur: 20, delay: -17, sway: 12, tone: "sage", mob: false },
      { left: 46, size: 13, dur: 18, delay: -6, sway: 14, tone: "cream", mob: true },
      { left: 71, size: 9, dur: 15, delay: -3, sway: -10, tone: "olive", mob: true },
      { left: 92, size: 20, dur: 23, delay: -19, sway: 16, tone: "cream", mob: false },
    ];

    bubblesWrap.innerHTML = bubbleSpecs
      .map(
        (b) =>
          `<span class="float-bubble float-bubble--${b.tone}${b.mob ? "" : " is-desktop-only"}" style="left:${b.left}%;--b-size:${b.size}px;--b-dur:${b.dur}s;--b-delay:${b.delay}s;--b-sway:${b.sway}px;"></span>`
      )
      .join("");
    document.body.appendChild(bubblesWrap);
  }

  // Universal scroll-zoom engine: only animates photos currently intersecting the viewport (silky 60/120fps)
  const PHOTO_ZOOM_SELECTOR =
    ".product-media-btn img, .category-card-media img, .gallery-media img, .split-media img, .exterior-media img, .hero-chip-thumb img";
  const heroBgImgEl = document.querySelector(".hero-bg-img");
  const activeZoomImgs = new Set();
  const observedZoomImgs = new WeakSet();
  let photoZoomObserver = null;

  const updateVisiblePhotoZoom = (scrollTop) => {
    if (reducedMotion) return;
    const isPhone = window.innerWidth <= 640;
    const vh = window.innerHeight || 760;

    // 1. Hero background smooth scroll-linked zoom-in (desktop only — zero mobile scroll jank)
    if (heroBgImgEl && !isPhone && finePointer) {
      if (scrollTop <= 920) {
        const hp = Math.min(1, Math.max(0, scrollTop / 920));
        const hScale = 1 + hp * 0.14;
        heroBgImgEl.style.setProperty("--hero-zoom", hScale.toFixed(4));
      }
    }

    // 2. Skip per-frame getBoundingClientRect() layout reads on touch/mobile screens for locked 60/120fps scrolling
    if (isPhone || !finePointer) return;

    const zoomRange = 0.07;
    const baseScale = 1.0;
    activeZoomImgs.forEach((img) => {
      if (!img.isConnected) {
        activeZoomImgs.delete(img);
        return;
      }
      const rect = img.getBoundingClientRect();
      const total = vh + rect.height;
      const t = total > 0 ? Math.min(1, Math.max(0, (vh - rect.top) / total)) : 0.5;
      const scale = baseScale + t * zoomRange;
      img.style.setProperty("--pz-scale", scale.toFixed(4));
    });
  };

  const refreshPhotoZoomObserver = () => {
    if (reducedMotion || !("IntersectionObserver" in window)) return;
    if (!photoZoomObserver) {
      photoZoomObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const img = entry.target;
            if (entry.isIntersecting) {
              activeZoomImgs.add(img);
              img.classList.add("is-pz-active");
            } else {
              activeZoomImgs.delete(img);
              img.classList.remove("is-pz-active");
            }
          });
          updateVisiblePhotoZoom(window.scrollY || document.documentElement.scrollTop || 0);
        },
        { threshold: 0, rootMargin: "120px 0px 120px 0px" }
      );
    }

    const activeView = document.querySelector(".view-section.is-active") || document;
    const imgs = activeView.querySelectorAll(PHOTO_ZOOM_SELECTOR);
    imgs.forEach((img) => {
      if (!observedZoomImgs.has(img)) {
        observedZoomImgs.add(img);
        photoZoomObserver.observe(img);
      }
    });
    updateVisiblePhotoZoom(window.scrollY || document.documentElement.scrollTop || 0);
  };

  window.__brijRefreshPhotoZoom = refreshPhotoZoomObserver;
  refreshPhotoZoomObserver();

  // Cache viewport & document scroll dimensions so onScroll performs zero synchronous layout thrashing
  let cachedWinW = window.innerWidth || 1200;
  let cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const refreshScrollMetrics = () => {
    cachedWinW = window.innerWidth || 1200;
    cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  };
  if ("ResizeObserver" in window) {
    const docRO = new ResizeObserver(refreshScrollMetrics);
    docRO.observe(document.documentElement);
  }

  // Scroll progress bar + header shadow + back-to-top + subtle hero parallax + 3D background crossfade + photo zoom
  let scrollTicking = false;
  const onScroll = () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const pct = Math.min(1, Math.max(0, scrollTop / cachedMaxScroll));
      lastProgress = pct;
      if (progressBar) progressBar.style.transform = `scaleX(${pct.toFixed(4)})`;
      if (header) header.classList.toggle("is-scrolled", scrollTop > 24);
      if (topBtn) topBtn.classList.toggle("is-visible", scrollTop > 420);
      if (parallaxWrap && !reducedMotion && scrollTop < 1100 && cachedWinW > 640) {
        parallaxWrap.style.setProperty("--hero-parallax", `${(scrollTop * 0.2).toFixed(1)}px`);
      } else if (parallaxWrap && cachedWinW <= 640) {
        parallaxWrap.style.setProperty("--hero-parallax", "0px");
      }
      applyBg3D(pct);
      updateVisiblePhotoZoom(scrollTop);
      scrollTicking = false;
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener(
    "resize",
    () => {
      refreshScrollMetrics();
      updateVisiblePhotoZoom(window.scrollY || document.documentElement.scrollTop || 0);
    },
    { passive: true }
  );
  window.addEventListener("hashchange", () =>
    requestAnimationFrame(() => {
      refreshScrollMetrics();
      applyBg3D(lastProgress);
      refreshPhotoZoomObserver();
    })
  );
  onScroll();

  // Subtle 3D mouse depth shift on desktop (lightweight, zero layout cost)
  if (finePointer && !reducedMotion) {
    let mouseRaf = false;
    document.addEventListener(
      "pointermove",
      (e) => {
        if (mouseRaf) return;
        mouseRaf = true;
        requestAnimationFrame(() => {
          const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
          const ny = e.clientY / Math.max(1, window.innerHeight) - 0.5;
          mouseTiltX = nx * 2.8;
          mouseTiltY = -ny * 2.2;
          applyBg3D(lastProgress);
          mouseRaf = false;
        });
      },
      { passive: true }
    );
  }

  topBtn?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // Smooth hero scroll-down cue
  document.getElementById("heroScrollCue")?.addEventListener("click", (e) => {
    e.preventDefault();
    const target = document.getElementById("homeCategoryGrid")?.closest(".band");
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  // Ambient floating champagne-gold dust motes inside the hero
  const particleHost = document.getElementById("heroParticles");
  if (particleHost && !reducedMotion) {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 24; i += 1) {
      const mote = document.createElement("span");
      mote.className = "gold-mote";
      const size = (2 + Math.random() * 4).toFixed(1);
      mote.style.width = `${size}px`;
      mote.style.height = `${size}px`;
      mote.style.left = `${(Math.random() * 100).toFixed(2)}%`;
      mote.style.setProperty("--dur", `${(10 + Math.random() * 12).toFixed(1)}s`);
      mote.style.setProperty("--delay", `${(-Math.random() * 18).toFixed(1)}s`);
      mote.style.setProperty("--drift", `${((Math.random() - 0.5) * 70).toFixed(0)}px`);
      mote.style.setProperty("--alpha", (0.28 + Math.random() * 0.45).toFixed(2));
      frag.appendChild(mote);
    }
    particleHost.appendChild(frag);
  }

  // Delegated cursor-tracking radial gold spotlight + deep 3D tilt + ambient cursor aura (desktop)
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches && !reducedMotion) {
    const aura = document.createElement("div");
    aura.className = "luxury-cursor-aura";
    aura.setAttribute("aria-hidden", "true");
    document.body.appendChild(aura);

    let auraX = -999;
    let auraY = -999;
    let targetX = -999;
    let targetY = -999;
    let auraActive = false;

    const tickAura = () => {
      auraX += (targetX - auraX) * 0.12;
      auraY += (targetY - auraY) * 0.12;
      aura.style.transform = `translate3d(${auraX.toFixed(1)}px, ${auraY.toFixed(1)}px, 0)`;
      if (Math.abs(targetX - auraX) > 0.25 || Math.abs(targetY - auraY) > 0.25) {
        requestAnimationFrame(tickAura);
      } else {
        auraActive = false;
      }
    };

    let activeTiltCard = null;
    const TILT_SELECTOR =
      ".product-card, .category-card, .gallery-card, .pillar-card, .hero-chip, .exterior-frame, .split-media, .contact-info-card";

    const clearTilt = (card) => {
      if (!card) return;
      card.classList.remove("is-tilting");
      card.style.removeProperty("--rx");
      card.style.removeProperty("--ry");
    };

    const heroEl = document.querySelector(".hero");

    document.addEventListener(
      "pointermove",
      (e) => {
        targetX = e.clientX;
        targetY = e.clientY;
        if (!auraActive) {
          auraActive = true;
          requestAnimationFrame(tickAura);
        }

        // Subtle 3D mouse depth inside the Hero background
        if (heroEl && parallaxWrap && e.target.closest(".hero")) {
          const hr = heroEl.getBoundingClientRect();
          const hx = ((e.clientX - hr.left) / hr.width - 0.5) * -14;
          const hy = ((e.clientY - hr.top) / hr.height - 0.5) * -10;
          const baseScroll = (window.scrollY || 0) * 0.2;
          parallaxWrap.style.setProperty("--hero-parallax", `${(baseScroll + hy).toFixed(1)}px`);
          parallaxWrap.style.transform = `translate3d(${hx.toFixed(1)}px, ${(baseScroll + hy).toFixed(1)}px, 0)`;
        }

        const card = e.target.closest(TILT_SELECTOR);
        if (activeTiltCard && activeTiltCard !== card) {
          clearTilt(activeTiltCard);
          activeTiltCard = null;
        }
        if (!card) return;
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        card.style.setProperty("--mx", `${px * 100}%`);
        card.style.setProperty("--my", `${py * 100}%`);

        const isLarge = card.matches(".exterior-frame, .split-media, .contact-info-card");
        const maxDeg = isLarge ? 4.5 : 10;
        const rx = (0.5 - py) * maxDeg;
        const ry = (px - 0.5) * maxDeg;
        card.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
        card.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
        card.classList.add("is-tilting");
        activeTiltCard = card;
      },
      { passive: true }
    );

    document.addEventListener("pointerleave", () => {
      clearTilt(activeTiltCard);
      activeTiltCard = null;
    });
  }

  // Luxury crystalline glass shatter effect on clicking any option
  if (!reducedMotion) {
    let shatterLayer = document.getElementById("glassShatterLayer");
    if (!shatterLayer) {
      shatterLayer = document.createElement("div");
      shatterLayer.id = "glassShatterLayer";
      shatterLayer.className = "glass-shatter-layer";
      shatterLayer.setAttribute("aria-hidden", "true");
      document.body.appendChild(shatterLayer);
    }

    const SHARD_CLIPS = [
      "polygon(50% 0%, 100% 70%, 12% 100%)",
      "polygon(0% 18%, 92% 0%, 100% 88%, 22% 100%)",
      "polygon(50% 0%, 96% 42%, 56% 100%, 4% 48%)",
      "polygon(12% 0%, 100% 24%, 64% 100%, 0% 76%)",
      "polygon(0% 0%, 100% 38%, 34% 100%)",
      "polygon(30% 0%, 100% 14%, 84% 100%, 0% 62%)",
    ];

    const SHARD_GRADIENTS = [
      "linear-gradient(135deg, rgba(255,255,255,0.92) 0%, rgba(235,58,86,0.58) 48%, rgba(44,6,12,0.5) 100%)",
      "linear-gradient(145deg, rgba(255,235,240,0.88) 0%, rgba(196,26,52,0.56) 52%, rgba(20,4,7,0.44) 100%)",
      "linear-gradient(125deg, rgba(255,250,248,0.94) 0%, rgba(226,184,122,0.58) 46%, rgba(255,255,255,0.2) 100%)",
      "linear-gradient(160deg, rgba(255,255,255,0.86) 0%, rgba(255,154,172,0.46) 55%, rgba(132,16,36,0.42) 100%)",
    ];

    const OPTION_SELECTOR = [
      "button",
      "a",
      ".nav-link",
      ".filter-tab",
      ".mobile-nav-link",
      ".mobile-cat-link",
      ".category-card",
      ".product-card",
      ".gallery-card",
      ".hero-chip",
      ".btn",
      ".footer-links a",
      ".footer-links button",
      ".breadcrumbs a",
      ".back-to-top",
      ".modal-close",
      ".modal-nav-btn",
      ".mobile-menu-btn",
      ".mobile-nav-close",
    ].join(", ");

    const triggerGlassShatter = (x, y, targetEl) => {
      const burst = document.createElement("div");
      burst.className = "glass-shatter-burst";
      burst.style.left = `${x}px`;
      burst.style.top = `${y}px`;

      // Crisp crystalline impact flash
      const flash = document.createElement("span");
      flash.className = "shatter-flash";
      burst.appendChild(flash);

      // Radial hairline glass-crack SVG
      const svgNS = "http://www.w3.org/2000/svg";
      const crack = document.createElementNS(svgNS, "svg");
      crack.setAttribute("viewBox", "0 0 100 100");
      crack.setAttribute("class", "shatter-crack");
      const crackCount = 7;
      for (let i = 0; i < crackCount; i++) {
        const angle = (Math.PI * 2 * i) / crackCount + (Math.random() - 0.5) * 0.45;
        const midR = 14 + Math.random() * 14;
        const midA = angle + (Math.random() - 0.5) * 0.35;
        const endR = 34 + Math.random() * 16;
        const mx = 50 + Math.cos(midA) * midR;
        const my = 50 + Math.sin(midA) * midR;
        const ex = 50 + Math.cos(angle) * endR;
        const ey = 50 + Math.sin(angle) * endR;
        const line = document.createElementNS(svgNS, "path");
        line.setAttribute("d", `M50 50 L${mx.toFixed(1)} ${my.toFixed(1)} L${ex.toFixed(1)} ${ey.toFixed(1)}`);
        line.setAttribute("stroke", i % 2 === 0 ? "rgba(255,252,240,0.9)" : "rgba(241,215,154,0.82)");
        line.setAttribute("stroke-width", i % 3 === 0 ? "1.35" : "0.85");
        line.setAttribute("fill", "none");
        line.setAttribute("stroke-linecap", "round");
        crack.appendChild(line);
      }
      burst.appendChild(crack);

      // Polygonal crystalline shards flying outward with 3D spin
      const shardCount = window.innerWidth <= 640 ? 11 : 15;
      for (let i = 0; i < shardCount; i++) {
        const shard = document.createElement("span");
        shard.className = "shatter-shard";
        const angle = (Math.PI * 2 * i) / shardCount + (Math.random() - 0.5) * 0.42;
        const dist = (window.innerWidth <= 640 ? 48 : 66) + Math.random() * 68;
        const tx = Math.cos(angle) * dist;
        const ty = Math.sin(angle) * dist + 24 + Math.random() * 26;
        const w = 8 + Math.random() * 14;
        const h = 8 + Math.random() * 14;
        const dur = 480 + Math.random() * 280;
        const deg = (Math.random() > 0.5 ? 1 : -1) * (160 + Math.random() * 260);
        const clip = SHARD_CLIPS[i % SHARD_CLIPS.length];
        const bg = SHARD_GRADIENTS[Math.floor(Math.random() * SHARD_GRADIENTS.length)];

        shard.style.setProperty("--s-w", `${w.toFixed(1)}px`);
        shard.style.setProperty("--s-h", `${h.toFixed(1)}px`);
        shard.style.setProperty("--s-tx", `${tx.toFixed(1)}px`);
        shard.style.setProperty("--s-ty", `${ty.toFixed(1)}px`);
        shard.style.setProperty("--s-rot0", `${(Math.random() * 360).toFixed(0)}deg`);
        shard.style.setProperty("--s-deg", `${deg.toFixed(0)}deg`);
        shard.style.setProperty("--s-ax", (Math.random() - 0.5).toFixed(2));
        shard.style.setProperty("--s-ay", (Math.random() - 0.5).toFixed(2));
        shard.style.setProperty("--s-az", (Math.random() * 0.9 + 0.1).toFixed(2));
        shard.style.setProperty("--s-sc", (0.18 + Math.random() * 0.25).toFixed(2));
        shard.style.setProperty("--s-dur", `${dur.toFixed(0)}ms`);
        shard.style.setProperty("--s-clip", clip);
        shard.style.setProperty("--s-bg", bg);
        burst.appendChild(shard);
      }

      shatterLayer.appendChild(burst);
      setTimeout(() => burst.remove(), 820);

      // Brief tactile crystal-impact flare on the clicked option
      if (targetEl && !targetEl.classList.contains("is-glass-hit")) {
        targetEl.classList.add("is-glass-hit");
        setTimeout(() => targetEl.classList.remove("is-glass-hit"), 340);
      }
    };

    document.addEventListener("click", (e) => {
      const target = e.target.closest?.(OPTION_SELECTOR);
      if (!target) return;
      let x = e.clientX;
      let y = e.clientY;
      if (x === 0 && y === 0) {
        const rect = target.getBoundingClientRect();
        x = rect.left + rect.width / 2;
        y = rect.top + rect.height / 2;
      }
      triggerGlassShatter(x, y, target);

      // Keep subtle expanding gold ripple inside pill buttons
      const btn = e.target.closest?.(".btn");
      if (btn) {
        const rect = btn.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const ripple = document.createElement("span");
        ripple.className = "btn-ripple";
        ripple.style.width = `${size}px`;
        ripple.style.height = `${size}px`;
        ripple.style.left = `${x - rect.left - size / 2}px`;
        ripple.style.top = `${y - rect.top - size / 2}px`;
        btn.appendChild(ripple);
        ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
      }
    });
  }

  animateHeroCounter();
}

init();
