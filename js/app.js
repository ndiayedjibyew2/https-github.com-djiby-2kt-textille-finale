// =============================================
// 2KT-TEXTILLE - APPLICATION JAVASCRIPT
// =============================================

const API = 'php/api.php';
const WA_NUMBER = '221784609242';

// ===== ÉTAT GLOBAL =====
let state = {
  produits: [],
  categories: [],
  panier: JSON.parse(localStorage.getItem('2kt_panier') || '[]'),
  wishlist: JSON.parse(localStorage.getItem('2kt_wishlist') || '[]'),
  pageCourante: 'home',
  filtre: { categorie: 0, search: '', sort: 'default', prixMin: 0, prixMax: 999999, rating: 0 },
  client: null,
  selectedPayment: ''
};

// ===== UTILITAIRES =====
function fmt(n) { return Number(n).toLocaleString('fr-FR') + ' FCFA'; }

function toast(msg, type = 'success') {
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  const el = document.createElement('div');
  el.className = `toast-custom ${type} fade-in`;
  el.innerHTML = `<span class="toast-icon">${icons[type]}</span><span class="toast-msg">${msg}</span>`;
  document.getElementById('toastContainer').appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

function showPage(page, data = null) {
  document.querySelectorAll('.page-section').forEach(p => p.classList.add('d-none'));
  const target = document.getElementById(`page-${page}`);
  if (target) {
    target.classList.remove('d-none');
    target.classList.add('fade-in');
  }
  state.pageCourante = page;
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Mettre à jour nav active
  document.querySelectorAll('.nav-link-main').forEach(l => l.classList.remove('active'));
  const navLink = document.querySelector(`[data-page="${page}"]`);
  if (navLink) navLink.classList.add('active');

  // Charger selon la page
  switch (page) {
    case 'home': loadHome(); break;
    case 'shop': loadShop(); break;
    case 'wishlist': renderWishlist(); break;
    case 'account': checkSession(); break;
    case 'checkout': renderCheckout(); break;
    case 'product': if (data) loadProduct(data); break;
    case 'orders': loadOrders(); break;
  }
}

// ===== LOADER =====
window.addEventListener('load', async () => {
  await loadCategories();
  renderCartBadge();
  renderWishlistBadge();
  await checkSession();
  showPage('home');
  setTimeout(() => {
    const loader = document.getElementById('loader');
    if (loader) { loader.style.opacity = '0'; setTimeout(() => loader.remove(), 500); }
  }, 1000);
});

// ===== API CALLS =====
async function api(action, params = {}, method = 'GET') {
  try {
    let url = `${API}?action=${action}`;
    let options = { method };
    if (method === 'POST') {
      options.headers = { 'Content-Type': 'application/json' };
      options.body = JSON.stringify(params);
    } else {
      Object.entries(params).forEach(([k, v]) => url += `&${k}=${encodeURIComponent(v)}`);
    }
    const res = await fetch(url, options);
    return await res.json();
  } catch (e) {
    console.error('API Error:', e);
    return { success: false, message: 'Erreur réseau' };
  }
}

// ===== CATEGORIES =====
async function loadCategories() {
  const data = await api('categories');
  if (data.success) {
    state.categories = data.categories;
    renderCategories();
    renderFilterCategories();
    renderFooterCategories();
  }
}

const catEmojis = {
  'tissus-wax': '🌍', 'boubous': '👘', 'robes-tenues': '👗',
  'chemises-batik': '👕', 'accessoires': '👜', 'bazin': '✨'
};

function renderCategories() {
  const grid = document.getElementById('catGrid');
  if (!grid) return;
  grid.innerHTML = state.categories.map(c => `
    <div class="col-6 col-md-4 col-lg-2">
      <div class="cat-card" onclick="filterByCategory(${c.id}, '${c.nom}')">
        <div class="cat-emoji">${catEmojis[c.slug] || '🧵'}</div>
        <div class="cat-name">${c.nom}</div>
        <div class="cat-count">${c.nb_produits} produits</div>
      </div>
    </div>`).join('');
}

function filterByCategory(id, nom) {
  state.filtre.categorie = id;
  showPage('shop');
  setTimeout(() => {
    const btn = document.querySelector(`[data-cat="${id}"]`);
    if (btn) { 
      document.querySelectorAll('.cat-filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    }
  }, 100);
}

// ===== HOME =====
async function loadHome() {
  await Promise.all([loadFeatured(), loadNew()]);
}

async function loadFeatured() {
  const data = await api('produits', { vedette: 1, limit: 8 });
  if (data.success) renderProductGrid('featuredGrid', data.produits);
}

async function loadNew() {
  const data = await api('produits', { nouveau: 1, limit: 8 });
  if (data.success) renderProductGrid('newGrid', data.produits);
}

// ===== SHOP =====
async function loadShop() {
  const f = state.filtre;
  const params = {
    sort: f.sort, limit: 24,
    ...(f.categorie ? { categorie: f.categorie } : {}),
    ...(f.search ? { q: f.search } : {})
  };
  const data = await api('produits', params);
  if (data.success) {
    // Filtrer par prix et rating côté client
    let filtered = data.produits.filter(p => {
      const prix = p.prix_promo || p.prix;
      return prix >= f.prixMin && prix <= f.prixMax && p.note_moyenne >= f.rating;
    });
    state.produits = filtered;
    renderProductGrid('shopGrid', filtered);
    const cnt = document.getElementById('productCount');
    if (cnt) cnt.textContent = `${filtered.length} produit(s) trouvé(s)`;
  }
}

function renderFilterCategories() {
  const el = document.getElementById('filterCats');
  if (!el) return;
  el.innerHTML = `
    <div class="filter-check">
      <input type="checkbox" class="cat-filter-btn" data-cat="0" id="cat-all" checked onchange="onCatFilter(0)">
      <label for="cat-all" class="form-check-label">Toutes</label>
    </div>` +
    state.categories.map(c => `
    <div class="filter-check">
      <input type="checkbox" class="cat-filter-btn" data-cat="${c.id}" id="cat-${c.id}" onchange="onCatFilter(${c.id})">
      <label for="cat-${c.id}" class="filter-check">${catEmojis[c.slug] || '🧵'} ${c.nom} <small class="text-muted">(${c.nb_produits})</small></label>
    </div>`).join('');
}

function onCatFilter(id) {
  state.filtre.categorie = id;
  loadShop();
}

function onSortChange(val) { state.filtre.sort = val; loadShop(); }

function onPriceChange() {
  const min = parseInt(document.getElementById('priceMin')?.value || 0);
  const max = parseInt(document.getElementById('priceMax')?.value || 999999);
  state.filtre.prixMin = min;
  state.filtre.prixMax = max;
  if (document.getElementById('priceMinLabel')) document.getElementById('priceMinLabel').textContent = fmt(min);
  if (document.getElementById('priceMaxLabel')) document.getElementById('priceMaxLabel').textContent = fmt(max);
  loadShop();
}

function onSearch(e) {
  if (e.key === 'Enter' || e.type === 'click') {
    const val = document.getElementById('searchInput')?.value || '';
    state.filtre.search = val;
    showPage('shop');
  }
}

// ===== PRODUCT GRID RENDERER =====
function renderProductGrid(containerId, produits) {
  const el = document.getElementById(containerId);
  if (!el) return;
  if (!produits || produits.length === 0) {
    el.innerHTML = `<div class="col-12"><div class="empty-state"><div class="empty-icon">🔍</div><h4>Aucun produit trouvé</h4><p>Essayez d'autres filtres</p></div></div>`;
    return;
  }
  el.innerHTML = produits.map(p => productCard(p)).join('');
}

function productCard(p) {
  const prix = p.prix_promo || p.prix;
  const isWished = state.wishlist.some(w => w.id === p.id);
  const stars = '⭐'.repeat(Math.round(p.note_moyenne || 0));
  
  // Gestion des images : supporte les chemins relatifs et absolus
  let imageUrl = '';
  if (p.images && p.images.length > 0) {
    const firstImage = p.images[0];
    // Si c'est un chemin relatif, ajouter le préfixe images/products/
    if (firstImage.startsWith('http://') || firstImage.startsWith('https://') || firstImage.startsWith('/')) {
      imageUrl = firstImage;
    } else {
      // Chemin relatif depuis la racine
      imageUrl = `images/products/${firstImage}`;
    }
  }
  
  return `
    <div class="col-6 col-md-4 col-lg-3 mb-4">
      <div class="product-card h-100">
        <div class="product-img" onclick="showProductDetail(${p.id})">
          ${imageUrl ? `<img src="${imageUrl}" alt="${p.nom}" loading="lazy" onerror="this.style.display='none'; this.parentElement.innerHTML+='<div style=\\'font-size:64px;opacity:0.6\\'>${catEmojis[p.categorie_slug] || '🧵'}</div>';">` : `<div style="font-size:64px;opacity:0.6">${catEmojis[p.categorie_slug] || '🧵'}</div>`}
          <div class="product-badges">
            ${p.prix_promo ? `<span class="badge-promo">-${p.reduction}%</span>` : ''}
            ${p.nouveau ? `<span class="badge-new">Nouveau</span>` : ''}
          </div>
          <button class="product-wish ${isWished ? 'active' : ''}" onclick="event.stopPropagation(); toggleWishlist(${p.id})">
            ${isWished ? '❤️' : '🤍'}
          </button>
        </div>
        <div class="product-body d-flex flex-column">
          <div class="product-cat">${p.categorie_nom || ''}</div>
          <div class="product-name" onclick="showProductDetail(${p.id})">${p.nom}</div>
          <div class="product-rating">${stars || '☆☆☆☆☆'} <small class="text-muted">(${p.nb_avis || 0})</small></div>
          <div class="product-pricing mt-auto">
            <span class="product-price">${fmt(prix)}</span>
            ${p.prix_promo ? `<span class="product-old-price">${fmt(p.prix)}</span>` : ''}
          </div>
          <div class="product-actions">
            <button class="btn-cart" onclick="addToCart(${p.id}, '${p.nom.replace(/'/g,"\\'")}', ${prix}, '')">
              <span>🛒 Ajouter</span>
            </button>
            <button class="btn-view" onclick="showProductDetail(${p.id})" title="Voir détail">👁</button>
          </div>
        </div>
      </div>
    </div>`;
}

// ===== PRODUCT DETAIL =====
async function showProductDetail(id) {
  const data = await api('produit', { id });
  if (!data.success) { toast('Produit introuvable', 'error'); return; }
  const p = data.produit;
  state.currentProduct = { ...p, selectedColor: '', selectedSize: '', qty: 1 };

  const prix = p.prix_promo || p.prix;
  const stars = Array.from({ length: 5 }, (_, i) => i < Math.round(p.note_moyenne) ? '⭐' : '☆').join('');

  document.getElementById('productDetailContent').innerHTML = `
    <div class="container py-5">
      <nav aria-label="breadcrumb" class="mb-4">
        <ol class="breadcrumb">
          <li class="breadcrumb-item"><a href="#" onclick="showPage('home')">Accueil</a></li>
          <li class="breadcrumb-item"><a href="#" onclick="showPage('shop')">${p.categorie_nom}</a></li>
          <li class="breadcrumb-item active">${p.nom}</li>
        </ol>
      </nav>
      <div class="row g-5">
        <div class="col-md-6">
          <div class="product-detail-img">
            ${(() => {
              let imgUrl = '';
              if (p.images && p.images.length > 0) {
                const firstImg = p.images[0];
                imgUrl = (firstImg.startsWith('http://') || firstImg.startsWith('https://') || firstImg.startsWith('/')) 
                  ? firstImg 
                  : `images/products/${firstImg}`;
                return `<img src="${imgUrl}" alt="${p.nom}" onerror="this.style.display='none'; this.parentElement.innerHTML+='<div style=\\'font-size:80px;opacity:0.5\\'>${catEmojis[p.categorie_slug] || '🧵'}</div>';" />`;
              }
              return `<div style="font-size:80px;opacity:0.5">${catEmojis[p.categorie_slug] || '🧵'}</div>`;
            })()}
          </div>
        </div>
        <div class="col-md-6">
          <div class="tag tag-blue mb-3">${p.categorie_nom}</div>
          <h1 style="font-family:'Playfair Display',serif;font-size:32px;font-weight:900;color:var(--bleu-fonce);">${p.nom}</h1>
          <div class="d-flex align-items-center gap-3 my-3">
            <span style="color:var(--or);font-size:20px;">${stars}</span>
            <span class="text-muted">${p.note_moyenne || '0'} (${p.nb_avis || 0} avis)</span>
            <span class="${p.stock > 0 ? 'text-success' : 'text-danger'} fw-bold">${p.stock > 0 ? '✅ En stock' : '❌ Rupture'}</span>
          </div>
          <div class="d-flex align-items-center gap-3 mb-4">
            <span style="font-size:32px;font-weight:900;color:var(--bleu-fonce);">${fmt(prix)}</span>
            ${p.prix_promo ? `<span class="product-old-price fs-5">${fmt(p.prix)}</span><span class="badge-promo">-${p.reduction}%</span>` : ''}
          </div>
          <p class="text-muted mb-4" style="line-height:1.8;">${p.description_courte || p.description || ''}</p>

          ${p.couleurs && p.couleurs.length ? `
          <div class="mb-4">
            <label class="form-label-2kt">Couleur</label>
            <div class="d-flex flex-wrap gap-2" id="colorSwatches">
              ${p.couleurs.map(c => `
                <button class="color-swatch" style="background:${colorToHex(c)};width:34px;height:34px;"
                  onclick="selectColor('${c}')" title="${c}" data-color="${c}">
                </button>`).join('')}
            </div>
            <small class="text-muted" id="selectedColorLabel">Sélectionnez une couleur</small>
          </div>` : ''}

          ${p.tailles && p.tailles.length ? `
          <div class="mb-4">
            <label class="form-label-2kt">Taille</label>
            <div class="d-flex flex-wrap gap-2" id="sizeButtons">
              ${p.tailles.map(t => `<button class="size-btn" onclick="selectSize('${t}')" data-size="${t}">${t}</button>`).join('')}
            </div>
          </div>` : ''}

          <div class="d-flex align-items-center gap-3 mb-4">
            <label class="form-label-2kt mb-0">Quantité</label>
            <div class="d-flex align-items-center gap-2">
              <button class="qty-btn-c" onclick="changeQty(-1)">−</button>
              <span class="fw-bold fs-5" id="detailQty">1</span>
              <button class="qty-btn-c" onclick="changeQty(1)">+</button>
            </div>
          </div>

          <div class="d-flex gap-3 flex-wrap">
            <button class="btn-2kt flex-fill" onclick="addToCartFromDetail(${p.id}, '${p.nom.replace(/'/g,"\\'")}', ${prix})">
              🛒 Ajouter au panier
            </button>
            <button class="btn-outline-2kt" onclick="toggleWishlist(${p.id})">♡ Favoris</button>
          </div>

          <div class="mt-4 p-3" style="background:var(--bleu-ultra);border-radius:12px;">
            <div class="d-flex gap-4">
              <div class="text-center"><div style="font-size:24px;">🚚</div><small>Livraison rapide</small></div>
              <div class="text-center"><div style="font-size:24px;">🔒</div><small>Paiement sécurisé</small></div>
              <div class="text-center"><div style="font-size:24px;">💬</div><small>Support WhatsApp</small></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Description complète -->
      <div class="row mt-5">
        <div class="col-12">
          <ul class="nav nav-tabs mb-4" id="productTabs">
            <li class="nav-item"><button class="nav-link active" onclick="switchTab('desc')">Description</button></li>
            <li class="nav-item"><button class="nav-link" onclick="switchTab('avis')">Avis (${p.nb_avis || 0})</button></li>
          </ul>
          <div id="tabDesc">
            <p style="line-height:1.9;color:var(--gris-600);">${p.description || 'Aucune description disponible.'}</p>
          </div>
          <div id="tabAvis" style="display:none;">
            ${p.avis && p.avis.length > 0 ? p.avis.map(a => `
              <div class="card mb-3 border-0" style="background:var(--gris-50);border-radius:12px;">
                <div class="card-body">
                  <div class="d-flex justify-content-between">
                    <strong>${a.nom}</strong>
                    <span>${'⭐'.repeat(a.note)}</span>
                  </div>
                  <p class="text-muted mt-2 mb-0">${a.commentaire}</p>
                  <small class="text-muted">${new Date(a.created_at).toLocaleDateString('fr-FR')}</small>
                </div>
              </div>`).join('') : '<p class="text-muted">Aucun avis pour ce produit.</p>'}
            <div class="mt-4 p-4" style="background:var(--bleu-ultra);border-radius:16px;">
              <h5 class="fw-700 text-dark-blue mb-3">Laisser un avis</h5>
              <div class="stars-input mb-3" id="starRating">
                ${[1,2,3,4,5].map(i => `<span class="star-input" onclick="setRating(${i})" data-val="${i}">★</span>`).join('')}
              </div>
              <input class="form-control-2kt mb-2" id="avisNom" placeholder="Votre nom">
              <textarea class="form-control-2kt mb-3" id="avisComment" rows="3" placeholder="Votre commentaire..."></textarea>
              <button class="btn-2kt" onclick="submitAvis(${p.id})">Envoyer l'avis</button>
            </div>
          </div>
        </div>
      </div>

      ${p.similaires && p.similaires.length ? `
      <div class="mt-5">
        <h3 style="font-family:'Playfair Display',serif;color:var(--bleu-fonce);">Produits similaires</h3>
        <div class="row mt-3">
          ${p.similaires.map(s => productCard(s)).join('')}
        </div>
      </div>` : ''}
    </div>`;

  showPage('product');
}

function colorToHex(name) {
  const map = { 'Rouge': '#ef4444','Bleu': '#3b82f6','Vert': '#22c55e','Jaune': '#eab308','Orange': '#f97316','Noir': '#1e293b','Blanc': '#f8fafc','Rose': '#ec4899','Violet': '#8b5cf6','Marron': '#92400e','Beige': '#d4b483','Gris': '#94a3b8','Or': '#f59e0b','Argent': '#cbd5e1','Bleu royal': '#1e3a8a','Bordeaux': '#881337','Bleu ciel': '#38bdf8','Vert émeraude': '#059669','Bleu indigo': '#4f46e5','Bleu/Jaune': '#3b82f6','Rouge/Noir': '#ef4444','Vert/Orange': '#22c55e','Bleu/Gris': '#3b82f6','Multicolore': 'linear-gradient(to right,#ef4444,#f59e0b,#22c55e,#3b82f6)' };
  return map[name] || '#94a3b8';
}

function selectColor(color) {
  state.currentProduct.selectedColor = color;
  document.querySelectorAll('[data-color]').forEach(b => b.classList.remove('active'));
  document.querySelector(`[data-color="${color}"]`)?.classList.add('active');
  const lbl = document.getElementById('selectedColorLabel');
  if (lbl) lbl.textContent = `Couleur: ${color}`;
}

function selectSize(size) {
  state.currentProduct.selectedSize = size;
  document.querySelectorAll('[data-size]').forEach(b => b.classList.remove('active'));
  document.querySelector(`[data-size="${size}"]`)?.classList.add('active');
}

function changeQty(delta) {
  state.currentProduct.qty = Math.max(1, (state.currentProduct.qty || 1) + delta);
  const el = document.getElementById('detailQty');
  if (el) el.textContent = state.currentProduct.qty;
}

function addToCartFromDetail(id, nom, prix) {
  const p = state.currentProduct;
  for (let i = 0; i < (p.qty || 1); i++) {
    addToCart(id, nom, prix, p.selectedColor, p.selectedSize);
  }
}

function switchTab(tab) {
  document.getElementById('tabDesc').style.display = tab === 'desc' ? '' : 'none';
  document.getElementById('tabAvis').style.display = tab === 'avis' ? '' : 'none';
  document.querySelectorAll('#productTabs .nav-link').forEach(b => b.classList.remove('active'));
  event.target.classList.add('active');
}

let currentRating = 0;
function setRating(val) {
  currentRating = val;
  document.querySelectorAll('.star-input').forEach((s, i) => {
    s.classList.toggle('active', i < val);
  });
}

async function submitAvis(produitId) {
  if (!currentRating) { toast('Sélectionnez une note', 'warning'); return; }
  const nom = document.getElementById('avisNom')?.value || 'Anonyme';
  const comment = document.getElementById('avisComment')?.value || '';
  const data = await api('ajouter_avis', { produit_id: produitId, nom, note: currentRating, commentaire: comment }, 'POST');
  toast(data.message || 'Avis envoyé!', data.success ? 'success' : 'error');
}

// ===== PANIER =====
function addToCart(id, nom, prix, couleur = '', taille = '') {
  const existing = state.panier.find(i => i.id === id && i.couleur === couleur && i.taille === taille);
  if (existing) {
    existing.qty++;
  } else {
    state.panier.push({ id, nom, prix, couleur, taille, qty: 1, emoji: '🧵' });
  }
  saveCart();
  toast(`${nom} ajouté au panier!`, 'success');
}

function removeFromCart(id, couleur, taille) {
  state.panier = state.panier.filter(i => !(i.id === id && i.couleur === couleur && i.taille === taille));
  saveCart();
  renderCart();
}

function updateCartQty(id, couleur, taille, delta) {
  const item = state.panier.find(i => i.id === id && i.couleur === couleur && i.taille === taille);
  if (item) {
    item.qty = Math.max(1, item.qty + delta);
    if (item.qty === 0) removeFromCart(id, couleur, taille);
    else { saveCart(); renderCart(); }
  }
}

function saveCart() {
  localStorage.setItem('2kt_panier', JSON.stringify(state.panier));
  renderCartBadge();
  renderCart();
}

function renderCartBadge() {
  const total = state.panier.reduce((s, i) => s + i.qty, 0);
  document.querySelectorAll('.cart-badge').forEach(b => b.textContent = total);
}

function renderCart() {
  const el = document.getElementById('cartItems');
  if (!el) return;
  if (state.panier.length === 0) {
    el.innerHTML = `<div class="empty-state p-4 text-center"><div style="font-size:60px">🛒</div><p class="mt-3 text-muted">Votre panier est vide</p><button class="btn-2kt mt-2" onclick="toggleCart();showPage('shop')">Voir les produits</button></div>`;
    document.getElementById('cartTotal').textContent = '0 FCFA';
    return;
  }
  el.innerHTML = state.panier.map(item => {
    // Chercher l'image du produit dans la liste des produits
    const prod = state.produits.find(p => p.id === item.id);
    let imgHtml = '';
    if (prod && prod.images && prod.images.length > 0) {
      const imgUrl = prod.images[0].startsWith('http://') || prod.images[0].startsWith('https://') || prod.images[0].startsWith('/')
        ? prod.images[0]
        : `images/products/${prod.images[0]}`;
      imgHtml = `<img src="${imgUrl}" alt="${item.nom}" onerror="this.style.display='none'; this.parentElement.innerHTML='<div style=\\'font-size:32px\\'>${item.emoji || '🧵'}</div>';" />`;
    } else {
      imgHtml = `<div style="font-size:32px">${item.emoji || '🧵'}</div>`;
    }
    return `
    <div class="cart-item-custom">
      <div class="cart-item-img-c">${imgHtml}</div>
      <div class="flex-fill">
        <div class="cart-item-name">${item.nom}</div>
        <div class="cart-item-meta">
          ${item.couleur ? `Couleur: ${item.couleur}` : ''}
          ${item.taille ? ` | Taille: ${item.taille}` : ''}
        </div>
        <div class="cart-item-price">${fmt(item.prix * item.qty)}</div>
        <div class="qty-controls">
          <button class="qty-btn-c" onclick="updateCartQty(${item.id},'${item.couleur}','${item.taille}',-1)">−</button>
          <span class="qty-val">${item.qty}</span>
          <button class="qty-btn-c" onclick="updateCartQty(${item.id},'${item.couleur}','${item.taille}',1)">+</button>
          <button class="qty-btn-c ms-2" onclick="removeFromCart(${item.id},'${item.couleur}','${item.taille}')" style="color:var(--rouge)">🗑</button>
        </div>
      </div>
    </div>`;
  }).join('');
  const total = state.panier.reduce((s, i) => s + i.prix * i.qty, 0);
  document.getElementById('cartTotal').textContent = fmt(total);
}

function toggleCart() {
  const offcanvas = document.getElementById('cartOffcanvas');
  if (offcanvas) {
    const bsOffcanvas = bootstrap.Offcanvas.getOrCreateInstance(offcanvas);
    bsOffcanvas.toggle();
    renderCart();
  }
}

// ===== WISHLIST =====
function toggleWishlist(id) {
  const idx = state.wishlist.findIndex(w => w.id === id);
  if (idx > -1) {
    state.wishlist.splice(idx, 1);
    toast('Retiré des favoris', 'info');
  } else {
    const prod = state.produits.find(p => p.id === id);
    if (prod) state.wishlist.push(prod);
    toast('Ajouté aux favoris ❤️', 'success');
  }
  localStorage.setItem('2kt_wishlist', JSON.stringify(state.wishlist));
  renderWishlistBadge();
}

function renderWishlistBadge() {
  document.querySelectorAll('.wishlist-badge').forEach(b => b.textContent = state.wishlist.length);
}

function renderWishlist() {
  const el = document.getElementById('wishlistGrid');
  if (!el) return;
  if (state.wishlist.length === 0) {
    el.innerHTML = `<div class="col-12"><div class="empty-state"><div class="empty-icon">💔</div><h4>Vos favoris sont vides</h4><p>Explorez nos produits et ajoutez vos favoris</p><button class="btn-2kt" onclick="showPage('shop')">Voir les produits</button></div></div>`;
    return;
  }
  el.innerHTML = state.wishlist.map(p => productCard(p)).join('');
}

// ===== CHECKOUT =====
function renderCheckout() {
  if (state.panier.length === 0) {
    toast('Votre panier est vide!', 'warning');
    showPage('shop');
    return;
  }
  const el = document.getElementById('orderItems');
  if (!el) return;
  const sous_total = state.panier.reduce((s, i) => s + i.prix * i.qty, 0);
  const frais = 2000;
  const total = sous_total + frais;

  el.innerHTML = state.panier.map(item => `
    <div class="order-item-row">
      <div>
        <div class="fw-600">${item.nom}</div>
        <small class="text-muted">Qté: ${item.qty} ${item.couleur ? '| ' + item.couleur : ''} ${item.taille ? '| ' + item.taille : ''}</small>
      </div>
      <div class="fw-700">${fmt(item.prix * item.qty)}</div>
    </div>`).join('');

  document.getElementById('orderSubtotal').textContent = fmt(sous_total);
  document.getElementById('orderShipping').textContent = fmt(frais);
  document.getElementById('orderGrandTotal').textContent = fmt(total);
}

function selectPayment(method) {
  state.selectedPayment = method;
  document.querySelectorAll('.payment-method-card').forEach(c => c.classList.remove('selected'));
  document.querySelector(`[data-payment="${method}"]`)?.classList.add('selected');
  document.getElementById('waveInstructions').style.display = method === 'wave' ? '' : 'none';
  document.getElementById('orangeInstructions').style.display = method === 'orange_money' ? '' : 'none';
}

async function placeOrder() {
  const prenom = document.getElementById('firstName')?.value?.trim();
  const nom = document.getElementById('lastName')?.value?.trim();
  const tel = document.getElementById('phone')?.value?.trim();
  const adresse = document.getElementById('address')?.value?.trim();
  const ville = document.getElementById('city')?.value;
  const quartier = document.getElementById('district')?.value?.trim();
  const notes = document.getElementById('deliveryNotes')?.value?.trim();
  const email = document.getElementById('email')?.value?.trim();

  if (!prenom || !nom || !tel || !adresse || !ville) { toast('Veuillez remplir tous les champs requis', 'error'); return; }
  if (!state.selectedPayment) { toast('Veuillez sélectionner un mode de paiement', 'warning'); return; }
  if (state.panier.length === 0) { toast('Votre panier est vide', 'warning'); return; }

  const payload = {
    prenom, nom, email, telephone: tel, adresse, ville, quartier, notes,
    mode_paiement: state.selectedPayment,
    panier: state.panier.map(i => ({ produit_id: i.id, quantite: i.qty, couleur: i.couleur, taille: i.taille }))
  };

  const btn = document.getElementById('placeOrderBtn');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Traitement...'; }

  const data = await api('passer_commande', payload, 'POST');

  if (btn) { btn.disabled = false; btn.innerHTML = '📱 Commander via WhatsApp'; }

  if (data.success) {
    state.panier = [];
    saveCart();
    toast(`Commande ${data.numero} créée! Redirection WhatsApp...`, 'success');
    setTimeout(() => { window.open(data.whatsapp_url, '_blank'); }, 1000);
    setTimeout(() => showPage('home'), 2000);
  } else {
    toast(data.message || 'Erreur lors de la commande', 'error');
  }
}

// ===== AUTH =====
async function checkSession() {
  const data = await api('session');
  state.client = data.logged_in ? data : null;
  renderAccountUI();
}

function renderAccountUI() {
  const dashboard = document.getElementById('accountDashboard');
  const loginForm = document.getElementById('accountLoginForm');
  if (!dashboard || !loginForm) return;
  if (state.client?.logged_in) {
    dashboard.classList.remove('d-none');
    loginForm.classList.add('d-none');
    document.getElementById('accountName').textContent = state.client.nom;
    document.getElementById('accountEmail').textContent = state.client.email;
  } else {
    dashboard.classList.add('d-none');
    loginForm.classList.remove('d-none');
  }
}

function switchAuthTab(tab) {
  document.getElementById('loginPanel').style.display = tab === 'login' ? '' : 'none';
  document.getElementById('registerPanel').style.display = tab === 'register' ? '' : 'none';
  document.querySelectorAll('.auth-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
}

async function loginUser() {
  const email = document.getElementById('loginEmail')?.value;
  const pass = document.getElementById('loginPass')?.value;
  if (!email || !pass) { toast('Remplissez tous les champs', 'warning'); return; }
  const data = await api('connexion', { email, mot_de_passe: pass }, 'POST');
  toast(data.message || (data.success ? 'Connecté!' : 'Erreur'), data.success ? 'success' : 'error');
  if (data.success) { state.client = { logged_in: true, ...data.client }; renderAccountUI(); }
}

async function registerUser() {
  const prenom = document.getElementById('regFirst')?.value;
  const nom = document.getElementById('regLast')?.value;
  const email = document.getElementById('regEmail')?.value;
  const telephone = document.getElementById('regPhone')?.value;
  const pass = document.getElementById('regPass')?.value;
  if (!email || !pass || !prenom) { toast('Remplissez tous les champs', 'warning'); return; }
  const data = await api('inscription', { prenom, nom, email, telephone, mot_de_passe: pass }, 'POST');
  toast(data.message || (data.success ? 'Compte créé!' : 'Erreur'), data.success ? 'success' : 'error');
  if (data.success) { state.client = { logged_in: true }; renderAccountUI(); }
}

async function logoutUser() {
  await api('deconnexion');
  state.client = null;
  renderAccountUI();
  toast('Déconnecté', 'info');
}

async function loadOrders() {
  const data = await api('mes_commandes');
  const el = document.getElementById('myOrdersList');
  if (!el) return;
  if (!data.success || !data.commandes?.length) {
    el.innerHTML = '<p class="text-muted">Aucune commande pour le moment.</p>';
    return;
  }
  el.innerHTML = data.commandes.map(c => `
    <div class="card border-0 mb-3" style="background:var(--gris-50);border-radius:12px;">
      <div class="card-body">
        <div class="d-flex justify-content-between align-items-center">
          <div>
            <strong class="text-blue">#${c.numero}</strong>
            <div class="text-muted small">${new Date(c.created_at).toLocaleDateString('fr-FR')}</div>
            <div class="small mt-1">${c.articles || ''}</div>
          </div>
          <div class="text-end">
            <div class="fw-800 fs-5" style="color:var(--bleu-fonce);">${fmt(c.total)}</div>
            <span class="badge bg-${statusColor(c.statut_commande)}">${c.statut_commande}</span>
          </div>
        </div>
      </div>
    </div>`).join('');
}

function statusColor(s) {
  return { nouvelle:'primary', confirmee:'info', en_preparation:'warning', expediee:'secondary', livree:'success', annulee:'danger' }[s] || 'secondary';
}

// ===== NEWSLETTER =====
async function subscribeNewsletter() {
  const email = document.getElementById('newsletterEmail')?.value;
  if (!email) { toast('Entrez votre email', 'warning'); return; }
  const fd = new FormData();
  fd.append('action', 'newsletter');
  fd.append('email', email);
  const res = await fetch(API, { method: 'POST', body: fd });
  const data = await res.json();
  toast(data.message, data.success ? 'success' : 'error');
}

// ===== CONTACT WA =====
function contactWhatsApp() {
  const msg = encodeURIComponent('Bonjour 2KT-TEXTILLE, j\'ai une question sur vos produits.');
  window.open(`https://wa.me/${WA_NUMBER}?text=${msg}`, '_blank');
}

// ===== FOOTER NAV =====
function renderFooterCategories() {
  const el = document.getElementById('footerCats');
  if (!el) return;
  el.innerHTML = state.categories.slice(0, 5).map(c => `
    <a class="footer-link" onclick="filterByCategory(${c.id}, '${c.nom}');showPage('shop')">${c.nom}</a>`).join('');
}

// ===== INIT EVENTS =====
document.addEventListener('DOMContentLoaded', () => {
  // Search
  document.getElementById('searchInput')?.addEventListener('keydown', onSearch);
  document.getElementById('searchInputMobile')?.addEventListener('keydown', onSearch);

  // Price range
  document.getElementById('priceMin')?.addEventListener('input', onPriceChange);
  document.getElementById('priceMax')?.addEventListener('input', onPriceChange);

  // Sort
  document.getElementById('sortSelect')?.addEventListener('change', e => onSortChange(e.target.value));

  // Navbar scroll effect
  let lastScroll = 0;
  const navbar = document.querySelector('.navbar-main');
  window.addEventListener('scroll', () => {
    const currentScroll = window.pageYOffset;
    if (currentScroll > 50) {
      navbar?.classList.add('scrolled');
    } else {
      navbar?.classList.remove('scrolled');
    }
    lastScroll = currentScroll;
  });

  // Intersection Observer for fade-in animations
  const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  };
  
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
      }
    });
  }, observerOptions);

  // Observe all sections and cards
  document.querySelectorAll('.section, .product-card, .cat-card, .testimonial-card').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(30px)';
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(el);
  });

  // Add ripple effect to buttons
  document.querySelectorAll('.btn-2kt, .btn-outline-2kt, .btn-cart').forEach(btn => {
    btn.addEventListener('click', function(e) {
      const ripple = document.createElement('span');
      const rect = this.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const x = e.clientX - rect.left - size / 2;
      const y = e.clientY - rect.top - size / 2;
      
      ripple.style.width = ripple.style.height = size + 'px';
      ripple.style.left = x + 'px';
      ripple.style.top = y + 'px';
      ripple.classList.add('ripple');
      
      this.appendChild(ripple);
      
      setTimeout(() => ripple.remove(), 600);
    });
  });
});
