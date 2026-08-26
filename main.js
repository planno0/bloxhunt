(function () {
  "use strict";

  const $ = (sel, scope) => (scope || document).querySelector(sel);
  const $$ = (sel, scope) => Array.from((scope || document).querySelectorAll(sel));
  const fineHover = matchMedia("(hover: hover) and (pointer: fine)").matches;

  function safe(fn, name) {
    try { fn(); } catch (e) { console.warn("[" + name + "] failed:", e); }
  }

  const ALL_GAMES = (typeof GAMES !== "undefined" ? GAMES : []);
  const PAGE_SIZE = 60;

  const state = { search: "", genres: new Set(), sort: "playing-desc", visible: PAGE_SIZE };

  /* ---------------- Nav ---------------- */
  function initNav() {
    const nav = $("[data-nav]");
    if (!nav) return;
    const onScroll = () => nav.classList.toggle("is-solid", window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------------- Smooth anchor scroll ---------------- */
  function initSmoothScroll() {
    document.addEventListener("click", e => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute("href");
      if (!id || id === "#") return;
      const el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      window.scrollTo({
        top: el.getBoundingClientRect().top + window.scrollY - 80,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
    });
  }

  /* ---------------- Scroll reveals ---------------- */
  function initReveals() {
    const targets = $$("[data-reveal]");
    if (!targets.length) return;
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add("is-visible"); io.unobserve(entry.target); }
      });
    }, { threshold: 0.01, rootMargin: "0px 0px -2% 0px" });
    targets.forEach(el => io.observe(el));
    setTimeout(() => {
      targets.forEach(el => { if (!el.classList.contains("is-visible") && el.getBoundingClientRect().top < window.innerHeight) el.classList.add("is-visible"); });
    }, 6000);
  }

  /* ---------------- Count-up ---------------- */
  function initCountUp() {
    const nodes = $$("[data-count-to]");
    if (!nodes.length) return;
    const done = new WeakSet();
    const animate = (el) => {
      const target = parseFloat(el.getAttribute("data-count-to"));
      const suffix = el.getAttribute("data-suffix") || "";
      const dur = 1500, start = performance.now();
      function tick(now) {
        const p = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased).toLocaleString("es-ES") + suffix;
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    };
    const run = (el) => { if (done.has(el)) return; done.add(el); animate(el); };
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) { run(entry.target); io.unobserve(entry.target); } });
    }, { threshold: 0.01 });
    nodes.forEach(el => io.observe(el));
    setTimeout(() => { nodes.forEach(el => { if (el.getBoundingClientRect().top < window.innerHeight) run(el); }); }, 6000);
  }

  /* ---------------- Hero glow ---------------- */
  function initHeroGlow() {
    const hero = $("[data-hero-glow]");
    if (!hero || !fineHover) return;
    hero.addEventListener("mousemove", e => {
      const rect = hero.getBoundingClientRect();
      hero.style.setProperty("--mx", ((e.clientX - rect.left) / rect.width) * 100 + "%");
      hero.style.setProperty("--my", ((e.clientY - rect.top) / rect.height) * 100 + "%");
    }, { passive: true });
  }

  /* ---------------- Tilt ---------------- */
  function initTilt() {
    if (!fineHover) return;
    $$("[data-tilt]").forEach(card => {
      card.addEventListener("mousemove", e => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width, py = (e.clientY - rect.top) / rect.height;
        const rx = (0.5 - py) * 8, ry = (px - 0.5) * 8;
        card.style.transform = `perspective(800px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-3px)`;
      });
      card.addEventListener("mouseleave", () => { card.style.transform = ""; });
    });
  }

  /* ---------------- Custom cursor ---------------- */
  function initCursor() {
    const root = $("[data-cursor-root]");
    if (!root || !fineHover) return;
    const ring = $(".cursor-ring", root), dot = $(".cursor-dot", root);
    let tx = 0, ty = 0, rx = 0, ry = 0, ready = false;
    document.addEventListener("mousemove", e => {
      tx = e.clientX; ty = e.clientY;
      if (dot) dot.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
      if (!ready) { ready = true; rx = tx; ry = ty; root.classList.add("is-ready"); }
    }, { passive: true });
    function tick() {
      rx += (tx - rx) * 0.2; ry += (ty - ry) * 0.2;
      if (ring) ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    const HOVERABLES = "a, button, .card, summary, input, select";
    document.addEventListener("mouseover", e => { if (e.target.closest(HOVERABLES)) root.classList.add("is-interactive"); });
    document.addEventListener("mouseout", e => { if (e.target.closest(HOVERABLES) && !e.relatedTarget?.closest?.(HOVERABLES)) root.classList.remove("is-interactive"); });
  }

  /* ---------------- FAQ ---------------- */
  function initFaq() {
    const items = $$("[data-faq] details");
    items.forEach(d => d.addEventListener("toggle", () => { if (d.open) items.forEach(o => { if (o !== d) o.open = false; }); }));
  }

  /* ---------------- Catalog: genre chips ---------------- */
  function buildGenreFilters() {
    const counts = {};
    ALL_GAMES.forEach(g => { counts[g.genre] = (counts[g.genre] || 0) + 1; });
    const genres = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
    const wrap = $("#genre-filters");
    genres.forEach(g => {
      const b = document.createElement("button");
      b.className = "chip"; b.dataset.genre = g;
      b.innerHTML = g + ' <span class="count">' + counts[g] + '</span>';
      wrap.appendChild(b);
    });
  }

  function initGenreChips() {
    $$("#genre-filters .chip").forEach(chip => {
      chip.addEventListener("click", () => {
        const val = chip.dataset.genre;
        if (state.genres.has(val)) { state.genres.delete(val); chip.classList.remove("is-active"); }
        else { state.genres.add(val); chip.classList.add("is-active"); }
        state.visible = PAGE_SIZE;
        render();
      });
    });
  }

  function initSearch() {
    $("#search").addEventListener("input", e => {
      state.search = e.target.value.trim().toLowerCase();
      state.visible = PAGE_SIZE;
      render();
    });
  }

  function initSort() {
    $("#sort").addEventListener("change", e => { state.sort = e.target.value; state.visible = PAGE_SIZE; render(); });
  }

  function initClear() {
    $("#clear-filters").addEventListener("click", () => {
      state.search = ""; state.genres.clear(); state.sort = "playing-desc"; state.visible = PAGE_SIZE;
      $("#search").value = ""; $("#sort").value = "playing-desc";
      $$(".chip").forEach(c => c.classList.remove("is-active"));
      render();
    });
  }

  function matches(g) {
    if (state.search && g.name.toLowerCase().indexOf(state.search) === -1 && g.genre.toLowerCase().indexOf(state.search) === -1) return false;
    if (state.genres.size && !state.genres.has(g.genre)) return false;
    return true;
  }

  function sortList(list) {
    const s = state.sort;
    return list.slice().sort((a, b) => {
      if (s === "playing-desc") return (b.playing || 0) - (a.playing || 0);
      if (s === "rating-desc") return (b.rating || 0) - (a.rating || 0);
      if (s === "favorites-desc") return (b.favorites || 0) - (a.favorites || 0);
      if (s === "visits-desc") return (b.visits || 0) - (a.visits || 0);
      if (s === "name-asc") return a.name.localeCompare(b.name, "es");
      if (s === "new-desc") return new Date(b.updated) - new Date(a.updated);
      return 0;
    });
  }

  function fmtNum(n) {
    if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "k";
    return String(n || 0);
  }

  function cardHTML(g) {
    return (
      '<button class="card" data-tilt data-open="' + g.id + '">' +
        '<div class="card-top">' +
          '<span class="card-icon"><img src="' + g.icon + '" alt="" loading="lazy" width="56" height="56"></span>' +
          '<div><div class="card-name">' + g.name + '</div><div class="card-genre">' + g.genre + '</div></div>' +
        '</div>' +
        '<div class="card-metrics">' +
          '<span class="card-playing"><span class="dot"></span>' + fmtNum(g.playing) + ' jugando</span>' +
          (g.rating !== null ? '<span class="card-rating"><strong>' + g.rating + '%</strong> valorado</span>' : '<span class="card-rating">Sin valorar</span>') +
        '</div>' +
      '</button>'
    );
  }

  function render() {
    const filtered = sortList(ALL_GAMES.filter(matches));
    const list = filtered.slice(0, state.visible);
    const grid = $("#grid");
    grid.innerHTML = list.map(cardHTML).join("");
    $("#result-count").textContent = filtered.length;
    $("#empty-state").classList.toggle("is-shown", filtered.length === 0);
    grid.hidden = filtered.length === 0;
    const loadMore = $("#load-more");
    loadMore.hidden = filtered.length <= state.visible;
    safe(initTilt, "initTilt");
  }

  function initLoadMore() {
    $("#load-more").addEventListener("click", () => { state.visible += PAGE_SIZE; render(); });
  }

  /* ---------------- Featured (top by playing) ---------------- */
  function renderFeatured() {
    const top = ALL_GAMES.slice().sort((a, b) => (b.playing || 0) - (a.playing || 0)).slice(0, 10);
    const wrap = $("#featured-grid");
    wrap.innerHTML = top.map((g, i) =>
      '<div class="feat-card" data-tilt data-open="' + g.id + '" role="button" tabindex="0">' +
        '<span class="feat-rank">#' + (i + 1) + '</span>' +
        '<img src="' + g.icon + '" alt="" loading="lazy">' +
        '<div class="feat-overlay"><div><span class="name">' + g.name + '</span><span class="playing">' + fmtNum(g.playing) + ' jugando</span></div></div>' +
      '</div>'
    ).join("");
    $$('.feat-card', wrap).forEach(el => el.addEventListener("click", () => openModal(parseInt(el.dataset.open, 10))));
    $$('.feat-card', wrap).forEach(el => el.addEventListener("keydown", e => { if (e.key === "Enter") openModal(parseInt(el.dataset.open, 10)); }));
  }

  /* ---------------- Stats ---------------- */
  function updateStats() {
    const total = ALL_GAMES.length;
    const genres = new Set(ALL_GAMES.map(g => g.genre)).size;
    const playingSum = ALL_GAMES.reduce((s, g) => s + (g.playing || 0), 0);
    const rated = ALL_GAMES.filter(g => g.rating !== null);
    const avgRating = rated.length ? Math.round(rated.reduce((s, g) => s + g.rating, 0) / rated.length) : 0;
    $("#stat-total").setAttribute("data-count-to", total);
    $("#stat-genres").setAttribute("data-count-to", genres);
    $("#stat-playing").setAttribute("data-count-to", playingSum);
    $("#stat-rating").setAttribute("data-count-to", avgRating);
  }

  /* ---------------- Modal ---------------- */
  function openModal(id) {
    const g = ALL_GAMES.find(x => x.id === id);
    if (!g) return;
    const body = $("#modal-body");
    body.innerHTML =
      '<button class="modal-close" data-close aria-label="Cerrar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>' +
      '<div class="modal-head">' +
        '<span class="modal-icon"><img src="' + g.icon + '" alt=""></span>' +
        '<div><h2>' + g.name + '</h2><p class="modal-genre">' + g.genre + (g.genreL2 ? " · " + g.genreL2 : "") + '</p></div>' +
      '</div>' +
      (g.desc ? '<p class="modal-desc">' + g.desc + '</p>' : '') +
      '<div class="modal-grid">' +
        '<div class="mi"><div class="v mono">' + fmtNum(g.playing) + '</div><div class="l">Jugando ahora</div></div>' +
        '<div class="mi"><div class="v mono">' + fmtNum(g.visits) + '</div><div class="l">Visitas totales</div></div>' +
        '<div class="mi"><div class="v mono">' + fmtNum(g.favorites) + '</div><div class="l">Favoritos</div></div>' +
        '<div class="mi"><div class="v mono">' + (g.rating !== null ? g.rating + '%' : 's/d') + '</div><div class="l">Valoración</div></div>' +
      '</div>' +
      '<p class="modal-creator">Creado por <strong>' + (g.creator || "desconocido") + '</strong>' + (g.creatorVerified ? ' ✓' : '') + ' · actualizado ' + (g.updated || "s/d") + '</p>' +
      '<a class="btn btn-solid modal-play" href="' + g.playUrl + '" target="_blank" rel="noopener">Jugar en Roblox →</a>';
    $("#modal-overlay").classList.add("is-open");
    document.body.style.overflow = "hidden";
  }
  function closeModal() {
    $("#modal-overlay").classList.remove("is-open");
    document.body.style.overflow = "";
  }
  function initModal() {
    $("#grid").addEventListener("click", e => { const b = e.target.closest("[data-open]"); if (b) openModal(parseInt(b.dataset.open, 10)); });
    $("#modal-overlay").addEventListener("click", e => { if (e.target === $("#modal-overlay") || e.target.closest("[data-close]")) closeModal(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });
  }

  function boot() {
    safe(initNav, "initNav");
    safe(initSmoothScroll, "initSmoothScroll");
    safe(initReveals, "initReveals");
    safe(initHeroGlow, "initHeroGlow");
    safe(initCursor, "initCursor");
    safe(initFaq, "initFaq");
    safe(buildGenreFilters, "buildGenreFilters");
    safe(initGenreChips, "initGenreChips");
    safe(initSearch, "initSearch");
    safe(initSort, "initSort");
    safe(initClear, "initClear");
    safe(initLoadMore, "initLoadMore");
    safe(initModal, "initModal");
    safe(renderFeatured, "renderFeatured");
    safe(updateStats, "updateStats");
    safe(initCountUp, "initCountUp");
    safe(render, "render");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
