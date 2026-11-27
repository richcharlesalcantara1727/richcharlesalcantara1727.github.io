/* ==========================================================
   Pyrisse's shop – app.js
   1. Data            5. Cart drawer
   2. Helpers         6. Order form
   3. Theme + greeting 7. Contact form + bonus fetch()
   4. Products & cart 8. Small extras
   ========================================================== */
"use strict";

/* ---------- 1. Data ---------- */
// Each product is one of the shop's "projects".
const PRODUCTS = [
  { id: 1,  name: "Lavender Soy Candle",    cat: "Candles",     price: 280,  icon: "🕯️", color: "#e6d9f5", tag: "Bestseller", desc: "Calming lavender in a reusable glass jar. 40 hour burn." },
  { id: 2,  name: "Vanilla Bean Candle",    cat: "Candles",     price: 300,  icon: "🕯️", color: "#fbe9c8", tag: "",           desc: "Warm, creamy vanilla that makes any room cosy." },
  { id: 3,  name: "Hand-painted Mug",       cat: "Ceramics",    price: 420,  icon: "☕",  color: "#ffd9cf", tag: "New",        desc: "Each mug is painted by hand, so no two are alike." },
  { id: 4,  name: "Mini Plant Pot",         cat: "Ceramics",    price: 250,  icon: "🪴",  color: "#d6efd8", tag: "",           desc: "Small glazed pot with a drainage hole, ideal for succulents." },
  { id: 5,  name: "Canvas Tote Bag",        cat: "Bags",        price: 350,  icon: "👜",  color: "#d8e8fa", tag: "Bestseller", desc: "Sturdy cotton tote with an inside pocket and bold print." },
  { id: 6,  name: "Beaded Phone Charm",     cat: "Accessories", price: 150,  icon: "📿",  color: "#fbd5e8", tag: "",           desc: "Colourful glass beads strung on a strong cord." },
  { id: 7,  name: "Crochet Bucket Hat",     cat: "Accessories", price: 550,  icon: "👒",  color: "#fff0b8", tag: "New",        desc: "Soft cotton yarn, crocheted in a summery stitch." },
  { id: 8,  name: "Sticker Pack (10 pcs)",  cat: "Stationery",  price: 120,  icon: "⭐",  color: "#ffe0a8", tag: "",           desc: "Waterproof vinyl stickers drawn by Pyrisse." },
  { id: 9,  name: "Pressed Flower Bookmark",cat: "Stationery",  price: 90,   icon: "🔖",  color: "#e4f2c9", tag: "",           desc: "Real dried flowers sealed in a tiny laminated bookmark." },
  { id: 10, name: "Deluxe Gift Box Set",    cat: "Gifts",       price: 1200, icon: "🎁",  color: "#f9d1d1", tag: "Popular",    desc: "A candle, a mug, a bookmark and stickers, beautifully boxed." }
];

const DELIVERY_FEE = 80;          // pesos
const FREE_DELIVERY_OVER = 1500;  // pesos
const CART_KEY = "pyrisse-cart";
const THEME_KEY = "pyrisse-theme";
const NAME_KEY = "pyrisse-name";

// State
let cart = {};            // { productId: quantity }
let activeCategory = "All";
let searchText = "";

/* ---------- 2. Helpers ---------- */
const $ = (selector) => document.querySelector(selector);
const peso = (n) => "₱" + n.toLocaleString("en-PH");

// localStorage can be blocked (private mode), so always wrap it
function save(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* ignore */ } }
function load(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }

let toastTimer;
function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
}

/* ---------- 3. Theme (dark-mode button) + greeting ---------- */
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const btn = $("#theme-toggle");
  btn.textContent = theme === "dark" ? "☀️" : "🌙";
  btn.setAttribute("aria-pressed", String(theme === "dark"));
  btn.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
}

function initTheme() {
  // Use saved choice, otherwise follow the visitor's system setting
  const saved = load(THEME_KEY);
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(saved || (prefersDark ? "dark" : "light"));

  $("#theme-toggle").addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    save(THEME_KEY, next);
  });
}

function timeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function showGreeting(name) {
  const who = name ? ", " + name : "";
  $("#greeting").textContent = timeGreeting() + who + "! 👋";
}

function initGreeting() {
  const savedName = load(NAME_KEY) || "";
  $("#visitor-name").value = savedName;
  showGreeting(savedName);

  $("#greet-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = $("#visitor-name").value.trim();
    save(NAME_KEY, name);
    showGreeting(name);
    if ($("#o-name") && !$("#o-name").value) $("#o-name").value = name; // pre-fill order form
  });
}

/* ---------- 4. Products & cart ---------- */
function renderFilters() {
  const categories = ["All", ...new Set(PRODUCTS.map((p) => p.cat))];
  $("#filters").innerHTML = categories
    .map((c) => `<button type="button" class="chip${c === activeCategory ? " active" : ""}" data-cat="${c}" aria-pressed="${c === activeCategory}">${c}</button>`)
    .join("");
}

function renderProducts() {
  const term = searchText.toLowerCase();
  const list = PRODUCTS.filter((p) =>
    (activeCategory === "All" || p.cat === activeCategory) &&
    (p.name + " " + p.desc + " " + p.cat).toLowerCase().includes(term)
  );

  $("#result-count").textContent = `Showing ${list.length} of ${PRODUCTS.length} products`;

  if (list.length === 0) {
    $("#product-grid").innerHTML = `<p class="empty">No products match your search. Try something else! 🔎</p>`;
    return;
  }

  $("#product-grid").innerHTML = list.map((p) => `
    <article class="product">
      <div class="product-img" style="background:${p.color}" aria-hidden="true">
        ${p.tag ? `<span class="badge">${p.tag}</span>` : ""}${p.icon}
      </div>
      <div class="product-body">
        <h3>${p.name}</h3>
        <p>${p.desc}</p>
        <div class="product-foot">
          <span class="price">${peso(p.price)}</span>
          <button class="btn btn-sm" type="button" data-add="${p.id}" aria-label="Add ${p.name} to cart">Add to cart</button>
        </div>
      </div>
    </article>`).join("");
}

// Cart maths
const findProduct = (id) => PRODUCTS.find((p) => p.id === Number(id));
const cartItems = () => Object.keys(cart).map((id) => ({ product: findProduct(id), qty: cart[id] }));
const itemCount = () => cartItems().reduce((sum, i) => sum + i.qty, 0);
const subtotal = () => cartItems().reduce((sum, i) => sum + i.product.price * i.qty, 0);

function deliveryCost() {
  const method = document.querySelector('input[name="delivery"]:checked').value;
  if (method === "pickup" || subtotal() === 0) return 0;
  return subtotal() >= FREE_DELIVERY_OVER ? 0 : DELIVERY_FEE;
}

function addToCart(id) {
  cart[id] = (cart[id] || 0) + 1;
  updateCart();
  toast(`Added ${findProduct(id).name} 🛒`);
  const badge = $("#cart-count");
  badge.classList.remove("bump");
  void badge.offsetWidth;            // restart the animation
  badge.classList.add("bump");
}

function changeQty(id, delta) {
  cart[id] = (cart[id] || 0) + delta;
  if (cart[id] <= 0) delete cart[id];
  updateCart();
}

function updateCart() {
  save(CART_KEY, JSON.stringify(cart));
  const items = cartItems();

  // Header badge
  $("#cart-count").textContent = itemCount();

  // Drawer list
  $("#cart-list").innerHTML = items.length === 0
    ? `<li class="cart-empty">Your cart is empty.<br>Add something lovely! 💜</li>`
    : items.map(({ product: p, qty }) => `
      <li class="cart-item">
        <div class="thumb" style="background:${p.color}" aria-hidden="true">${p.icon}</div>
        <div>
          <h4>${p.name}</h4>
          <small>${peso(p.price)} each</small>
          <div class="qty">
            <button type="button" data-dec="${p.id}" aria-label="Decrease quantity of ${p.name}">−</button>
            <span aria-label="Quantity">${qty}</span>
            <button type="button" data-inc="${p.id}" aria-label="Increase quantity of ${p.name}">+</button>
          </div>
        </div>
        <button class="remove" type="button" data-remove="${p.id}" aria-label="Remove ${p.name}">🗑</button>
      </li>`).join("");
  $("#drawer-subtotal").textContent = peso(subtotal());

  // Order summary next to the form
  $("#summary-list").innerHTML = items.length === 0
    ? `<li class="none">Nothing yet. Add products above.</li>`
    : items.map(({ product: p, qty }) => `<li><span>${qty} × ${p.name}</span><span>${peso(p.price * qty)}</span></li>`).join("");
  $("#sum-subtotal").textContent = peso(subtotal());
  $("#sum-delivery").textContent = deliveryCost() === 0 ? "Free" : peso(deliveryCost());
  $("#sum-total").textContent = peso(subtotal() + deliveryCost());
}

function initProducts() {
  renderFilters();
  renderProducts();

  // Event delegation: one listener for all buttons
  $("#filters").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-cat]");
    if (!chip) return;
    activeCategory = chip.dataset.cat;
    renderFilters();
    renderProducts();
  });
  $("#search").addEventListener("input", (e) => { searchText = e.target.value.trim(); renderProducts(); });
  $("#product-grid").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-add]");
    if (btn) addToCart(btn.dataset.add);
  });
  $("#cart-list").addEventListener("click", (e) => {
    const t = e.target;
    if (t.dataset.inc) changeQty(t.dataset.inc, 1);
    if (t.dataset.dec) changeQty(t.dataset.dec, -1);
    if (t.dataset.remove) changeQty(t.dataset.remove, -cart[t.dataset.remove]);
  });
  $("#clear-cart").addEventListener("click", () => { cart = {}; updateCart(); });

  // Restore the cart from last visit
  try {
    const stored = JSON.parse(load(CART_KEY) || "{}");
    Object.keys(stored).forEach((id) => { if (findProduct(id) && stored[id] > 0) cart[id] = stored[id]; });
  } catch (e) { cart = {}; }
  updateCart();
}

/* ---------- 5. Cart drawer ---------- */
function setDrawer(open) {
  $("#cart-drawer").classList.toggle("open", open);
  $("#cart-drawer").setAttribute("aria-hidden", String(!open));
  $("#overlay").hidden = !open;
  document.body.style.overflow = open ? "hidden" : "";
  if (open) $("#cart-close").focus();
}

function initDrawer() {
  $("#cart-open").addEventListener("click", () => setDrawer(true));
  $("#cart-close").addEventListener("click", () => setDrawer(false));
  $("#overlay").addEventListener("click", () => setDrawer(false));
  $("#checkout-link").addEventListener("click", () => setDrawer(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setDrawer(false); });

  // Mobile hamburger menu
  const menu = $("#main-nav");
  $("#menu-toggle").addEventListener("click", (e) => {
    const open = menu.classList.toggle("open");
    e.currentTarget.setAttribute("aria-expanded", String(open));
  });
  menu.addEventListener("click", (e) => {
    if (e.target.tagName === "A") { menu.classList.remove("open"); $("#menu-toggle").setAttribute("aria-expanded", "false"); }
  });
}

/* ---------- 6. Order form ---------- */
function setError(inputId, message) {
  const input = document.getElementById(inputId);
  const out = document.querySelector(`[data-error-for="${inputId}"]`);
  if (out) out.textContent = message;
  if (input) input.classList.toggle("invalid", Boolean(message));
  return !message;
}

function initOrderForm() {
  const form = $("#order-form");

  // Show/hide the address box and refresh the totals when delivery method changes
  form.querySelectorAll('input[name="delivery"]').forEach((radio) =>
    radio.addEventListener("change", () => {
      $("#address-field").hidden = form.delivery.value === "pickup";
      updateCart();
    }));

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    if (itemCount() === 0) {
      toast("Your cart is empty. Add a product first 🛍️");
      $("#projects").scrollIntoView();
      return;
    }

    // Validation
    const name = form.name.value.trim();
    const phone = form.phone.value.replace(/\s|-/g, "");
    const email = form.email.value.trim();
    const needsAddress = form.delivery.value === "delivery";
    const okName = setError("o-name", name.length < 2 ? "Please enter your full name." : "");
    const okPhone = setError("o-phone", /^(\+63|0)9\d{9}$/.test(phone) ? "" : "Enter a valid PH mobile number, e.g. 09171234567.");
    const okEmail = setError("o-email", email && !/^\S+@\S+\.\S+$/.test(email) ? "That email doesn't look right." : "");
    const okAddress = setError("o-address", needsAddress && form.address.value.trim().length < 8 ? "Please enter your full delivery address." : "");
    if (!(okName && okPhone && okEmail && okAddress)) {
      toast("Please fix the highlighted fields.");
      return;
    }

    // Build the confirmation
    const orderNo = "PS-" + Math.floor(100000 + Math.random() * 900000);
    const total = subtotal() + deliveryCost();
    $("#confirm-text").textContent =
      `Thank you, ${name}! Order ${orderNo} (${itemCount()} item${itemCount() > 1 ? "s" : ""}, total ${peso(total)}) ` +
      `has been received. We'll message you at ${form.phone.value} to confirm ${needsAddress ? "delivery" : "pick-up"}.`;
    $("#confirm-dialog").showModal();

    cart = {};
    updateCart();
    form.reset();
    $("#address-field").hidden = false;
  });

  // Clear an error as soon as the user edits the field
  form.addEventListener("input", (e) => { if (e.target.id) setError(e.target.id, ""); });
  $("#confirm-close").addEventListener("click", () => { $("#confirm-dialog").close(); $("#projects").scrollIntoView(); });
}

/* ---------- 7. Contact form + BONUS fetch() ---------- */
function initContact() {
  const form = $("#contact-form");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const okName = setError("c-name", $("#c-name").value.trim() ? "" : "Please tell us your name.");
    const okEmail = setError("c-email", /^\S+@\S+\.\S+$/.test($("#c-email").value.trim()) ? "" : "Enter a valid email.");
    const okMsg = setError("c-message", $("#c-message").value.trim().length >= 10 ? "" : "Message must be at least 10 characters.");
    if (!(okName && okEmail && okMsg)) return;
    $("#contact-status").textContent = "Thanks! Your message was sent (demo). We'll reply soon 💌";
    form.reset();
  });

  // BONUS: call the Express /hello route with fetch()
  $("#hello-btn").addEventListener("click", async () => {
    const out = $("#hello-result");
    // On your computer the server runs on port 3000; on GitHub Pages there is no server
    const isLocal = ["localhost", "127.0.0.1", ""].includes(location.hostname);
    const url = (location.port === "3000" || !isLocal) ? "/hello" : "http://localhost:3000/hello";
    out.textContent = "Calling " + url + " …";
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error("HTTP " + response.status);
      const data = await response.json();
      out.textContent = "✅ Server says: " + data.message;
    } catch (error) {
      out.textContent = "⚠️ Server not reachable. GitHub Pages is static; run `node server.js` locally to test /hello.";
    }
  });
}

/* ---------- 8. Small extras ---------- */
// Count-up numbers + fade-in on scroll using IntersectionObserver
function initScrollEffects() {
  document.querySelectorAll(".section .container, .stats li").forEach((el) => el.classList.add("reveal"));

  const animateCount = (el) => {
    const target = Number(el.dataset.count);
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - start) / 1200, 1);
      el.textContent = Math.round(target * progress).toLocaleString("en-PH") + (target === 1200 && progress === 1 ? "+" : "");
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  if (!("IntersectionObserver" in window)) {      // very old browsers: just show everything
    document.querySelectorAll(".reveal").forEach((el) => el.classList.add("visible"));
    document.querySelectorAll("[data-count]").forEach((el) => (el.textContent = el.dataset.count));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("visible");
      entry.target.querySelectorAll("[data-count]").forEach(animateCount);
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
}

/* ---------- Start everything ---------- */
document.addEventListener("DOMContentLoaded", () => {
  $("#year").textContent = new Date().getFullYear();
  initTheme();
  initGreeting();
  initProducts();
  initDrawer();
  initOrderForm();
  initContact();
  initScrollEffects();
});
