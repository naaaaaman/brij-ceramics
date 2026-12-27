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
let industryFilterSlug = "all";
let industryQuery = "";
let categoryQuery = "";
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
function escapeAttr(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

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
   Routes: #home | #industry-products | #collections | #category/:slug | #about | #contact
   -------------------------------------------------------------------------- */
function parseRouteFromHash() {
  const raw = (window.location.hash || "#home").replace(/^#\/?/, "").trim();
  if (!raw || raw === "home") return { view: "home" };
  if (raw === "industry-products") return { view: "industry-products" };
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
    categoryQuery = "";
    const catSearch = document.getElementById("catSearch");
    if (catSearch) catSearch.value = "";
    renderCategoryView(route.slug);
  } else if (route.view === "industry-products") {
    renderIndustryView();
  } else if (route.view === "collections") {
    renderCollectionsCategoryGrid();
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
  refreshRevealObserver();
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
  const indTotalCount = document.getElementById("indTotalCount");
  if (heroCount) heroCount.textContent = `${total}+`;
  if (homeAllCount) homeAllCount.textContent = String(total);
  if (indTotalCount) indTotalCount.textContent = String(total);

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
   COLLECTIONS OVERVIEW (All 7 Categories Grid)
   -------------------------------------------------------------------------- */
function renderCollectionsCategoryGrid() {
  const grid = document.getElementById("collectionsCategoryGrid");
  if (!grid) return;
  grid.innerHTML = "";
  BRIJ_CATEGORIES.forEach((cat) => {
    const count = getProductsByCategory(cat.slug).length;
    const card = createEl("button", "category-card");
    card.type = "button";
    card.addEventListener("click", () => navigateTo(`#category/${cat.slug}`));

    const media = createEl("div", "category-card-media");
    const img = document.createElement("img");
    img.src = cat.heroImg;
    img.alt = `${cat.name} by BRIJ CERAMIC`;
    img.loading = "lazy";
    img.decoding = "async";
    img.referrerPolicy = "no-referrer";
    media.appendChild(img);
    wireImageResilience(img, media, cat.name, "BRIJ CERAMIC");

    const body = createEl("div", "category-card-body");
    body.appendChild(createEl("div", "category-card-meta tabular-nums", `${count} Unique Products`));
    body.appendChild(createEl("h3", "category-card-title", cat.name));
    body.appendChild(createEl("p", "category-card-desc", cat.shortDesc));

    const cta = createEl("span", "category-card-link");
    cta.innerHTML = `Open Gallery <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>`;
    body.appendChild(cta);

    card.append(media, body);
    grid.appendChild(card);
  });
}

/* --------------------------------------------------------------------------
   INDUSTRY PRODUCTS VIEW (All 294+ items + Filter Tabs + Live Search)
   -------------------------------------------------------------------------- */
function renderIndustryView() {
  const tabsWrap = document.getElementById("industryFilterTabs");
  if (tabsWrap && tabsWrap.childElementCount === 0) {
    const allTab = createEl("button", "filter-tab is-active", `All (${getAllProducts().length})`);
    allTab.type = "button";
    allTab.dataset.slug = "all";
    allTab.addEventListener("click", () => {
      industryFilterSlug = "all";
      updateIndustryTabs();
      renderIndustryGrid();
    });
    tabsWrap.appendChild(allTab);

    BRIJ_CATEGORIES.forEach((cat) => {
      const btn = createEl("button", "filter-tab", `${cat.name} (${getProductsByCategory(cat.slug).length})`);
      btn.type = "button";
      btn.dataset.slug = cat.slug;
      btn.addEventListener("click", () => {
        industryFilterSlug = cat.slug;
        updateIndustryTabs();
        renderIndustryGrid();
      });
      tabsWrap.appendChild(btn);
    });
  } else {
    updateIndustryTabCounts();
  }
  updateIndustryTabs();
  renderIndustryGrid();
}

function updateIndustryTabCounts() {
  const tabs = document.querySelectorAll("#industryFilterTabs .filter-tab");
  tabs.forEach((btn) => {
    const slug = btn.dataset.slug;
    if (slug === "all") btn.textContent = `All (${getAllProducts().length})`;
    else {
      const c = getCategoryBySlug(slug);
      btn.textContent = `${c.name} (${getProductsByCategory(slug).length})`;
    }
  });
}

function updateIndustryTabs() {
  document.querySelectorAll("#industryFilterTabs .filter-tab").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.slug === industryFilterSlug);
  });
}

function renderIndustryGrid() {
  const grid = document.getElementById("industryProductGrid");
  const countEl = document.getElementById("industryResultCount");
  const totalEl = document.getElementById("indTotalCount");
  if (!grid) return;

  const q = industryQuery.trim().toLowerCase();
  const list = getAllProducts().filter((p) => {
    if (industryFilterSlug !== "all" && p.category !== industryFilterSlug) return false;
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.categoryName.toLowerCase().includes(q) ||
      p.finish.toLowerCase().includes(q) ||
      p.material.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q)
    );
  });

  if (totalEl) totalEl.textContent = String(getAllProducts().length);
  if (countEl) countEl.textContent = `Showing ${list.length} ${list.length === 1 ? "product" : "products"}`;
  grid.innerHTML = "";

  if (!list.length) {
    const empty = createEl("div", "empty-state");
    empty.appendChild(createEl("h3", "", "No Matching Designs Found"));
    empty.appendChild(createEl("p", "", "Try clearing your search term or selecting another category."));
    const resetBtn = createEl("button", "btn btn--primary", "Show All Products");
    resetBtn.type = "button";
    resetBtn.addEventListener("click", () => {
      industryQuery = "";
      industryFilterSlug = "all";
      const s = document.getElementById("industrySearch");
      if (s) s.value = "";
      updateIndustryTabs();
      renderIndustryGrid();
    });
    empty.appendChild(resetBtn);
    grid.appendChild(empty);
    return;
  }

  const frag = document.createDocumentFragment();
  list.forEach((p, idx) => frag.appendChild(createProductCard(p, list, idx)));
  grid.appendChild(frag);
}

/* --------------------------------------------------------------------------
   DEDICATED CATEGORY VIEW (7 Independent Galleries)
   -------------------------------------------------------------------------- */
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
  const grid = document.getElementById("categoryProductGrid");
  const countEl = document.getElementById("catResultCount");
  if (!grid) return;

  const q = categoryQuery.trim().toLowerCase();
  const allInCat = getProductsByCategory(slug);
  const filtered = q
    ? allInCat.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.finish.toLowerCase().includes(q) ||
          p.material.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      )
    : allInCat;

  if (countEl) {
    countEl.textContent = `${filtered.length} ${filtered.length === 1 ? "design" : "designs"}`;
  }
  grid.innerHTML = "";

  if (!filtered.length) {
    const empty = createEl("div", "empty-state");
    empty.appendChild(createEl("h3", "", "No Designs Match Your Filter"));
    empty.appendChild(createEl("p", "", "Clear your search filter to view all ceramic designs in this category."));
    const clearBtn = createEl("button", "btn btn--primary", "Reset Filter");
    clearBtn.type = "button";
    clearBtn.addEventListener("click", () => {
      categoryQuery = "";
      const s = document.getElementById("catSearch");
      if (s) s.value = "";
      renderCategoryGrid(slug);
    });
    empty.appendChild(clearBtn);
    grid.appendChild(empty);
    return;
  }

  const frag = document.createDocumentFragment();
  filtered.forEach((p, idx) => frag.appendChild(createProductCard(p, filtered, idx)));
  grid.appendChild(frag);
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

function updateProductModalContent() {
  const p = currentModalList[currentModalIndex];
  if (!p) return;

  const wrap = document.getElementById("pmMediaWrap");
  const existingFallback = wrap.querySelector(".img-fallback");
  if (existingFallback) existingFallback.remove();

  const img = document.getElementById("pmImg");
  img.style.display = "block";
  img.classList.remove("is-loaded");
  img.src = p.imageUrl;
  img.alt = `${p.name} — ${p.categoryName}`;
  wireImageResilience(img, wrap, p.name, p.categoryName);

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

  const img = document.getElementById("gmImg");
  img.style.display = "block";
  img.src = item.imageUrl;
  img.alt = item.title;
  wireImageResilience(img, wrap, item.title, item.stage);

  document.getElementById("gmStage").textContent = item.stage;
  document.getElementById("gmTitle").textContent = item.title;
  document.getElementById("gmDesc").textContent = item.description;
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
  renderCollectionsCategoryGrid();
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

  // Search inputs
  document.getElementById("industrySearch")?.addEventListener("input", (e) => {
    industryQuery = e.target.value;
    renderIndustryGrid();
    refreshRevealObserver();
  });
  document.getElementById("catSearch")?.addEventListener("input", (e) => {
    categoryQuery = e.target.value;
    renderCategoryGrid(activeCategorySlug);
    refreshRevealObserver();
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
  // Inject 3D scroll-driven 12-scene ceramic-industry backgrounds (machines, factory lines, craft & products)
  const BG_SCENES = [
    { src: "/src/assets/images/hero_red_sculpture_stage_1798269019454.jpg", tone: "studio" },
    { src: "/src/assets/images/bg_ceramic_glaze_pour_1798342714734.jpg", tone: "studio" },
    { src: "/src/assets/images/machine_mixing_drum_1798105162465.jpg", tone: "machine" },
    { src: "/src/assets/images/bg_ceramic_bisque_shelves_1798342716144.jpg", tone: "studio" },
    { src: "/src/assets/images/machine_hydraulic_press_1798105164781.jpg", tone: "machine" },
    { src: "/src/assets/images/bg_ceramic_hand_painting_1798342715336.jpg", tone: "studio" },
    { src: "/src/assets/images/machine_mug_maker_1798105162931.jpg", tone: "machine" },
    { src: "/src/assets/images/bg_ceramic_conveyor_line_1798342716467.jpg", tone: "studio" },
    { src: "/src/assets/images/machine_glaze_booth_1798105162713.jpg", tone: "machine" },
    { src: "/src/assets/images/bg_ceramic_planter_gallery_1798342715051.jpg", tone: "studio" },
    { src: "/src/assets/images/machine_heating_chamber_1798105165786.jpg", tone: "machine-warm" },
    { src: "/src/assets/images/bg_red_kiln_artisan_1798269021673.jpg", tone: "studio" },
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
          `<div class="bg3d-layer${i === 0 ? " is-active" : ""}" data-scene="${i}" data-tone="${scene.tone}"><img src="${scene.src}" alt="" decoding="async" referrerpolicy="no-referrer" loading="${i < 3 ? "eager" : "lazy"}" /></div>`
      ).join("") + `<div class="bg3d-scrim"></div>`;
    document.body.prepend(bg3d);
    bg3dNodes = Array.from(bg3d.querySelectorAll(".bg3d-layer"));
    bg3dImgs = Array.from(bg3d.querySelectorAll(".bg3d-layer img"));
  } else {
    bg3dNodes = Array.from(document.querySelectorAll("#scrollBg3D .bg3d-layer"));
    bg3dImgs = Array.from(document.querySelectorAll("#scrollBg3D .bg3d-layer img"));
  }

  // Keep a very lightweight subtle red silk sheen over the 3D scenes (zero SVG blur filters)
  if (!document.getElementById("emeraldSilkBg")) {
    const silk = document.createElement("div");
    silk.id = "emeraldSilkBg";
    silk.className = "emerald-silk-bg";
    silk.setAttribute("aria-hidden", "true");
    silk.innerHTML = `
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="ribbonMain" x1="0%" y1="0%" x2="100%" y2="85%">
            <stop offset="0%" stop-color="#ff8599" stop-opacity="0"/>
            <stop offset="35%" stop-color="#d9213e" stop-opacity="0.34"/>
            <stop offset="52%" stop-color="#ffe5ea" stop-opacity="0.48"/>
            <stop offset="72%" stop-color="#8f0f24" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#2b040a" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <path d="M-120,690 C220,520 420,860 820,610 C1120,420 1280,540 1560,310" fill="none" stroke="url(#ribbonMain)" stroke-width="24" opacity="0.1"/>
        <path d="M-120,690 C220,520 420,860 820,610 C1120,420 1280,540 1560,310" fill="none" stroke="url(#ribbonMain)" stroke-width="2" opacity="0.42"/>
      </svg>
    `;
    document.body.prepend(silk);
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
    if (hash.startsWith("#industry")) return 0.18;
    return 0;
  };

  const preloadNearbyScenes = (activeIndex) => {
    const start = Math.max(0, activeIndex - 1);
    const end = Math.min(bg3dImgs.length - 1, activeIndex + 2);
    for (let i = start; i <= end; i++) {
      const img = bg3dImgs[i];
      if (img && img.loading === "lazy") {
        img.loading = "eager";
      }
    }
  };

  const applyBg3D = (scrollPct) => {
    if (!bg3dNodes.length) return;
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
      const opacity = absDist >= 0.9 ? 0 : Math.max(0, 1 - absDist / 0.9);
      const node = bg3dNodes[i];
      if (opacity <= 0.005) {
        if (node.style.opacity !== "0") {
          node.style.opacity = "0";
          node.style.visibility = "hidden";
        }
        continue;
      }
      node.style.visibility = "visible";
      node.style.opacity = opacity.toFixed(3);
      if (!reducedMotion) {
        // 3D depth zoom & subtle architectural tilt on desktop; gentle framing-safe parallax on mobile phones
        const scale = isDesktop ? 1.04 + absDist * 0.1 + 0.03 : 1.01 + absDist * 0.02;
        const ty = dist * (isDesktop ? 36 : 10);
        const rx = isDesktop ? Math.max(-4, Math.min(4, dist * 3.4 + mouseTiltY)) : 0;
        const ry = isDesktop ? mouseTiltX : 0;
        node.style.transform = isDesktop
          ? `translate3d(${(ry * -3.2).toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`
          : `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
      } else {
        node.style.transform = "none";
      }
    }
  };

  // Scroll progress bar + header shadow + back-to-top + subtle hero parallax + 3D background crossfade
  let scrollTicking = false;
  const onScroll = () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.min(1, Math.max(0, scrollTop / maxScroll));
      lastProgress = pct;
      if (progressBar) progressBar.style.width = `${(pct * 100).toFixed(2)}%`;
      if (header) header.classList.toggle("is-scrolled", scrollTop > 24);
      if (topBtn) topBtn.classList.toggle("is-visible", scrollTop > 420);
      if (parallaxWrap && !reducedMotion && scrollTop < 1100 && window.innerWidth > 640) {
        parallaxWrap.style.setProperty("--hero-parallax", `${(scrollTop * 0.2).toFixed(1)}px`);
      } else if (parallaxWrap && window.innerWidth <= 640) {
        parallaxWrap.style.setProperty("--hero-parallax", "0px");
      }
      applyBg3D(pct);
      scrollTicking = false;
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("hashchange", () => requestAnimationFrame(() => applyBg3D(lastProgress)));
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

  // Re-trigger staggered reveals whenever industry filter tab buttons are clicked
  document.getElementById("industryFilterTabs")?.addEventListener("click", () => {
    setTimeout(refreshRevealObserver, 16);
  });

  animateHeroCounter();
}

init();
