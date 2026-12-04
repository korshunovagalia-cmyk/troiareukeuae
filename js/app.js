(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const CUR = CONFIG.CURRENCY;
  const fmt = (n) => `${CUR} ${n.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const byId = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));
  const waBase = () => `https://wa.me/${CONFIG.WHATSAPP_NUMBER}`;

  // ---------- State ----------
  const state = { brand: "ALL", cat: "ALL", q: "", sort: "featured" };
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem("troi-cart") || "[]").filter((i) => byId[i.id]); } catch { cart = []; }
  const save = () => { try { localStorage.setItem("troi-cart", JSON.stringify(cart)); } catch {} };

  const BRANDS = [
    ["ALL", "All"], ["TROIAREUKE", "TROIAREUKE"], ["ACSEN", "ACSEN"], ["PRO", "Professional"],
  ];

  const minPrice = (p) => {
    const ps = p.variants.filter((v) => v.price != null && !v.pro).map((v) => v.price);
    const all = p.variants.filter((v) => v.price != null).map((v) => v.price);
    return ps.length ? Math.min(...ps) : all.length ? Math.min(...all) : null;
  };
  const isPro = (p) => p.cat === "pro" || p.brand === "VVS" || p.variants.some((v) => v.pro);
  const matchBrand = (p) => {
    switch (state.brand) {
      case "ALL": return true;
      case "PRO": return isPro(p);
      default: return p.brand === state.brand;
    }
  };

  const media = (p, cls = "") =>
    p.img
      ? `<img src="${p.img}" alt="${esc(p.name)}" loading="lazy" class="${cls}" />`
      : `<div class="placeholder"><img src="assets/seal-rose.png" alt="" /></div>`;

  // ---------- Filters ----------
  function renderChips() {
    $("#brandChips").innerHTML = BRANDS.map(([k, l]) =>
      `<button class="chip ${state.brand === k ? "active" : ""}" data-brand="${k}" role="tab" aria-selected="${state.brand === k}">${l}</button>`
    ).join("");
    const cats = [...new Set(PRODUCTS.filter(matchBrand).map((p) => p.cat))];
    const order = Object.keys(CATEGORIES);
    cats.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    if (state.cat !== "ALL" && !cats.includes(state.cat)) state.cat = "ALL";
    $("#catChips").innerHTML = [`<button class="chip ${state.cat === "ALL" ? "active" : ""}" data-cat="ALL">All categories</button>`]
      .concat(cats.map((c) => `<button class="chip ${state.cat === c ? "active" : ""}" data-cat="${c}">${CATEGORIES[c]}</button>`))
      .join("");
    $$(".brand-card").forEach((b) => b.classList.toggle("active", b.dataset.brand === state.brand));
  }

  function renderGrid() {
    const q = state.q.trim().toLowerCase();
    let list = PRODUCTS.filter(matchBrand)
      .filter((p) => state.cat === "ALL" || p.cat === state.cat)
      .filter((p) => !q || [p.name, p.brand, p.desc, p.key, p.skin, CATEGORIES[p.cat]].join(" ").toLowerCase().includes(q));
    const price = (p) => minPrice(p) ?? Infinity;
    if (state.sort === "low") list = [...list].sort((a, b) => price(a) - price(b));
    if (state.sort === "high") list = [...list].sort((a, b) => (minPrice(b) ?? -1) - (minPrice(a) ?? -1));
    if (state.sort === "az") list = [...list].sort((a, b) => a.name.localeCompare(b.name));

    $("#grid").innerHTML = list.map(card).join("");
    $("#empty").hidden = list.length > 0;
    $("#resultCount").textContent = `${list.length} product${list.length === 1 ? "" : "s"}`;
  }

  function card(p) {
    const mp = minPrice(p);
    const retail = p.variants.filter((v) => !v.pro);
    const sizes = (retail.length ? retail : p.variants).map((v) => v.label).join(" · ");
    const multi = p.variants.length > 1;
    const badge = p.cat === "pro" ? `<span class="badge">Professional</span>` : "";
    return `
      <article class="card">
        <button class="card-media" data-open="${p.id}" aria-label="View ${esc(p.name)}">
          ${media(p)}${badge}
          ${p.color ? `<span class="dot" style="background:${p.color}"></span>` : ""}
        </button>
        <div class="card-body">
          <span class="card-brand">${esc(p.brand)}</span>
          <button class="card-title" data-open="${p.id}">${esc(p.name)}</button>
          <span class="card-sizes">${esc(sizes)}</span>
          <div class="card-foot">
            <span class="price">${mp == null ? "Price on request" : `${multi ? "<small>from</small> " : ""}${fmt(mp)}`}</span>
            ${multi
              ? `<button class="add-btn outline" data-open="${p.id}">Choose</button>`
              : `<button class="add-btn" data-add="${p.id}" data-v="0">Add to bag</button>`}
          </div>
        </div>
      </article>`;
  }

  // ---------- Modal ----------
  let modalState = null;
  function openModal(id) {
    const p = byId[id];
    const firstRetail = Math.max(0, p.variants.findIndex((v) => !v.pro));
    modalState = { id, v: firstRetail, qty: 1 };
    renderModal();
    $("#modal").hidden = false;
    $("#modalOverlay").hidden = false;
    document.body.style.overflow = "hidden";
    $(".modal-close").focus();
  }
  function renderModal() {
    const p = byId[modalState.id];
    const v = p.variants[modalState.v];
    $("#modalBody").innerHTML = `
      <div class="modal-media">${media(p)}</div>
      <div class="modal-info">
        <span class="card-brand">${esc(p.brand)} · ${CATEGORIES[p.cat]}</span>
        <h2 id="modalTitle">${esc(p.name)}</h2>
        <div class="modal-price">${v.price == null ? "Price on request" : fmt(v.price)}</div>
        <p>${esc(p.desc)}</p>
        ${p.variants.length > 1 || v.label ? `
          <span class="variant-label">Size / option</span>
          <div class="variants">
            ${p.variants.map((x, i) => `<button class="variant ${i === modalState.v ? "active" : ""}" data-variant="${i}">
              ${esc(x.label)}<small>${x.price == null ? "On request" : fmt(x.price)}${x.pro ? " · Pro" : ""}</small></button>`).join("")}
          </div>` : ""}
        <div class="buy-row">
          <div class="qty"><button data-mq="-1" aria-label="Decrease">−</button><span>${modalState.qty}</span><button data-mq="1" aria-label="Increase">+</button></div>
          <button class="btn btn-primary" data-madd>Add to bag</button>
        </div>
        <div class="details">
          ${p.skin ? `<details open><summary>Best for</summary><p>${esc(p.skin)}</p></details>` : ""}
          ${p.key ? `<details><summary>Key ingredients</summary><p>${esc(p.key)}</p></details>` : ""}
          ${p.how ? `<details><summary>How to use</summary><p>${esc(p.how)}</p></details>` : ""}
        </div>
      </div>`;
  }
  function closeModal() {
    $("#modal").hidden = true;
    if ($("#drawer").hidden) { $("#modalOverlay").hidden = true; document.body.style.overflow = ""; }
  }

  // ---------- Cart ----------
  function addToCart(id, v, qty = 1) {
    const found = cart.find((i) => i.id === id && i.v === v);
    if (found) found.qty += qty; else cart.push({ id, v, qty });
    save(); renderCart();
    const c = $("#cartCount"); c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump");
    toast(`Added: ${byId[id].name}`);
  }
  const lineInfo = (i) => { const p = byId[i.id]; const v = p.variants[i.v]; return { p, v }; };

  function renderCart() {
    const count = cart.reduce((s, i) => s + i.qty, 0);
    $("#cartCount").textContent = count;
    $("#emptyCart").hidden = cart.length > 0;
    $("#checkout").hidden = cart.length === 0;
    $("#drawerFoot").hidden = cart.length === 0;
    let total = 0, onReq = false;
    $("#cartItems").innerHTML = cart.map((i, idx) => {
      const { p, v } = lineInfo(i);
      if (v.price == null) onReq = true; else total += v.price * i.qty;
      return `<div class="cart-item">
        <div class="thumb">${media(p)}</div>
        <div><div class="ci-name">${esc(p.name)}</div><div class="ci-var">${esc(v.label)}${v.price != null ? ` · ${fmt(v.price)}` : ""}</div></div>
        <div class="ci-right">
          <span class="ci-price">${v.price == null ? "On request" : fmt(v.price * i.qty)}</span>
          <div class="qty"><button data-cq="-1" data-i="${idx}" aria-label="Decrease">−</button><span>${i.qty}</span><button data-cq="1" data-i="${idx}" aria-label="Increase">+</button></div>
          <button class="remove" data-rm="${idx}">Remove</button>
        </div>
      </div>`;
    }).join("");
    $("#cartTotal").textContent = fmt(total);
    $("#onRequestNote").hidden = !onReq;
  }
  function openDrawer() {
    $("#drawer").hidden = false; $("#modalOverlay").hidden = false; document.body.style.overflow = "hidden";
  }
  function closeDrawer() {
    $("#drawer").hidden = true;
    if ($("#modal").hidden) { $("#modalOverlay").hidden = true; document.body.style.overflow = ""; }
  }

  // ---------- WhatsApp ----------
  function buildMessage(f) {
    let total = 0;
    const lines = cart.map((i, n) => {
      const { p, v } = lineInfo(i);
      const sub = v.price == null ? "price on request" : fmt(v.price * i.qty);
      if (v.price != null) total += v.price * i.qty;
      return `${n + 1}. ${p.name} (${v.label}) × ${i.qty} — ${sub}`;
    });
    return [
      `Hello ${CONFIG.SHOP_NAME}! I'd like to place an order:`,
      "",
      ...lines,
      "",
      `*Subtotal: ${fmt(total)}*`,
      "",
      `Name: ${f.name}`,
      `Phone: ${f.phone}`,
      `${f.method === "Delivery" ? "Delivery to" : "Option"}: ${f.method === "Delivery" ? `${f.address}, ${f.emirate}` : `Pick up at clinic (${f.emirate})`}`,
      f.notes ? `Notes: ${f.notes}` : "",
      "",
      "Please confirm availability and delivery. Thank you!",
    ].filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n");
  }

  $("#checkout").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    try { localStorage.setItem("troi-customer", JSON.stringify({ ...f, notes: "" })); } catch {}
    const url = `${waBase()}?text=${encodeURIComponent(buildMessage(f))}`;
    window.open(url, "_blank", "noopener");
  });
  // address field only required for delivery
  $("#checkout").addEventListener("change", (e) => {
    if (e.target.name === "method") $("#checkout [name=address]").required = e.target.value === "Delivery";
  });
  try {
    const c = JSON.parse(localStorage.getItem("troi-customer") || "null");
    if (c) for (const [k, v] of Object.entries(c)) {
      const el = $(`#checkout [name="${k}"]`);
      if (!el) continue;
      if (el.type === "radio") { const r = $(`#checkout [name="${k}"][value="${v}"]`); if (r) r.checked = true; }
      else el.value = v;
    }
  } catch {}

  // ---------- Toast ----------
  let tt;
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove("show"), 1800);
  }

  // ---------- Events ----------
  document.addEventListener("click", (e) => {
    const t = e.target.closest("button, a");
    if (!t) return;
    const d = t.dataset;
    if (d.brand && (t.classList.contains("chip") || t.classList.contains("brand-card"))) {
      state.brand = d.brand; state.cat = "ALL"; renderChips(); renderGrid();
      if (t.classList.contains("brand-card")) $("#shop").scrollIntoView();
    } else if (d.jump) {
      state.brand = d.jump; state.cat = "ALL"; renderChips(); renderGrid();
    } else if (d.cat) { state.cat = d.cat; renderChips(); renderGrid(); }
    else if (d.open) openModal(d.open);
    else if (d.add) addToCart(d.add, +d.v);
    else if (d.variant) { modalState.v = +d.variant; renderModal(); }
    else if (d.mq) { modalState.qty = Math.max(1, modalState.qty + +d.mq); renderModal(); }
    else if ("madd" in d) { addToCart(modalState.id, modalState.v, modalState.qty); closeModal(); }
    else if ("close" in d) closeModal();
    else if (t.id === "openCart") openDrawer();
    else if ("closeDrawer" in d) closeDrawer();
    else if (d.cq) { const i = cart[+d.i]; i.qty += +d.cq; if (i.qty < 1) cart.splice(+d.i, 1); save(); renderCart(); }
    else if (d.rm) { cart.splice(+d.rm, 1); save(); renderCart(); }
    else if (t.classList.contains("js-wa-link")) {
      e.preventDefault();
      window.open(`${waBase()}?text=${encodeURIComponent(`Hello ${CONFIG.SHOP_NAME}! I have a question about your products.`)}`, "_blank", "noopener");
    }
  });
  $("#modalOverlay").addEventListener("click", () => { closeModal(); closeDrawer(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeModal(); closeDrawer(); } });
  $("#search").addEventListener("input", (e) => { state.q = e.target.value; renderGrid(); });
  $("#sort").addEventListener("change", (e) => { state.sort = e.target.value; renderGrid(); });
  $("#year").textContent = new Date().getFullYear();

  renderChips(); renderGrid(); renderCart();
})();
