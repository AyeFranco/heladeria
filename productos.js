// ============================================================
// HELADERÍA MONROIG - Página de Productos
// ============================================================

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let sections = [];
let products = [];
let flavors = [];
let flavorCategories = [];
let productOptions = {};
let cart = [];
let currentProduct = null;
let currentSelections = [];
let paymentMethod = 'efectivo';
let toastTimer = null;

// ---- DARK MODE ----

function toggleDarkMode() {
    document.body.classList.toggle('dark');
    const isDark = document.body.classList.contains('dark');
    localStorage.setItem('darkMode', isDark ? 'true' : 'false');
    document.getElementById('darkIcon').textContent = isDark ? '☀️' : '🌙';
}

function loadDarkMode() {
    if (localStorage.getItem('darkMode') === 'true') {
        document.body.classList.add('dark');
        document.getElementById('darkIcon').textContent = '☀️';
    }
}

// ---- DATA ----

async function loadData() {
    try {
        const [secRes, prodRes, fcRes, flRes, optRes] = await Promise.all([
            db.from('product_sections').select('*').order('display_order'),
            db.from('products').select('*').eq('active', true).order('display_order'),
            db.from('flavor_categories').select('*').order('display_order'),
            db.from('flavors').select('*').eq('active', true),
            db.from('product_options').select('*').eq('active', true),
        ]);

        if (secRes.error) throw secRes.error;
        if (prodRes.error) throw prodRes.error;

        sections = secRes.data;
        products = prodRes.data;
        flavorCategories = fcRes.data || [];
        flavors = flRes.data || [];

        productOptions = {};
        (optRes.data || []).forEach(opt => {
            if (!productOptions[opt.product_id]) productOptions[opt.product_id] = [];
            productOptions[opt.product_id].push(opt);
        });

        document.getElementById('loading').classList.add('hidden');
        renderProducts();
        buildProductWheel();
    } catch (err) {
        console.error('Error:', err);
        document.getElementById('loading').innerHTML = `
            <p style="color:#c0392b;text-align:center;padding:2rem;">
                Error al cargar los productos.<br><small>${err.message || ''}</small>
            </p>`;
    }
}

// ---- TOAST ----

function showToast(message) {
    const toast = document.getElementById('toast');
    document.getElementById('toastMsg').textContent = message;
    if (toastTimer) clearTimeout(toastTimer);
    toast.classList.add('show');
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
}

// ---- RENDER ----

function renderProducts() {
    const container = document.getElementById('products-container');
    let html = '';

    sections.forEach(section => {
        const sp = products.filter(p => p.section_id === section.id);
        if (sp.length === 0) return;

        html += `<section><h2>${section.name}</h2><div class="product-grid">`;
        sp.forEach(product => {
            const img = product.image_url
                ? `<img src="${product.image_url}" alt="${product.name}">`
                : '🍨';
            html += `
                <div class="product-card">
                    <div class="product-image">${img}</div>
                    <div class="product-info">
                        <div class="product-name">${product.name}</div>
                        <div class="product-price">$${product.price.toLocaleString('es-AR')}</div>
                        ${product.local_only
                            ? '<div class="local-only">📍 Solo disponible en local</div>'
                            : `<button class="btn-add" onclick="addToCart(${product.id})">🛒 Agregar</button>`}
                    </div>
                </div>`;
        });
        html += `</div></section>`;
    });

    container.innerHTML = html;
}

// ---- CART ----

function addToCart(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    if (product.selection_type) {
        currentProduct = product;
        currentSelections = [];
        openSelectionModal();
    } else {
        cart.push({ ...product, selections: [], cartId: Date.now() });
        updateCartBadge();
        showToast(`${product.name} agregado al carrito`);
    }
}

function openSelectionModal() {
    const p = currentProduct;
    const isOpt = p.selection_type === 'options';
    const lblS = isOpt ? 'opción' : 'sabor';
    const lblP = isOpt ? 'opciones' : 'sabores';

    document.getElementById('selectionTitle').textContent =
        isOpt ? `Elegí tu ${lblS}` : 'Elegí tus sabores';

    document.getElementById('selectionInstruction').innerHTML = `
        ${p.name} — Seleccioná ${p.min_selections === p.max_selections ? p.min_selections : `de ${p.min_selections} a ${p.max_selections}`} ${p.max_selections === 1 ? lblS : lblP}
        <span style="color:var(--blue-primary);font-weight:bold;margin-left:0.5rem;">(${currentSelections.length}/${p.max_selections})</span>`;

    let html = '';

    if (p.selection_type === 'flavors') {
        flavorCategories.forEach(cat => {
            const cf = flavors.filter(f => f.category_id === cat.id);
            if (cf.length === 0) return;
            html += `<div class="flavor-category"><h3>${cat.icon || ''} ${(cat.name || '').toUpperCase()}</h3><div class="flavor-grid">`;
            cf.forEach(fl => {
                const sel = currentSelections.includes(fl.name);
                const dis = !sel && currentSelections.length >= p.max_selections;
                html += `<button class="flavor-btn ${sel ? 'selected' : ''}" ${dis ? 'disabled' : ''}
                    onclick="toggleSelection('${fl.name.replace(/'/g, "\\'")}')">${fl.name}</button>`;
            });
            html += `</div></div>`;
        });
    } else if (isOpt) {
        const opts = productOptions[p.id] || [];
        html += '<div class="option-grid">';
        opts.forEach(opt => {
            const sel = currentSelections.includes(opt.name);
            const dis = !sel && currentSelections.length >= p.max_selections;
            html += `<button class="option-btn ${sel ? 'selected' : ''}" ${dis ? 'disabled' : ''}
                onclick="toggleSelection('${opt.name.replace(/'/g, "\\'")}')">${opt.name}</button>`;
        });
        html += '</div>';
    }

    document.getElementById('selectionContent').innerHTML = html;
    updateConfirmButton();
    document.getElementById('selectionModal').classList.add('show');
}

function closeSelectionModal() {
    document.getElementById('selectionModal').classList.remove('show');
    currentProduct = null;
    currentSelections = [];
}

function toggleSelection(name) {
    if (currentSelections.includes(name)) {
        currentSelections = currentSelections.filter(s => s !== name);
    } else if (currentSelections.length < currentProduct.max_selections) {
        currentSelections.push(name);
    }
    openSelectionModal();
}

function updateConfirmButton() {
    const btn = document.getElementById('confirmSelectionBtn');
    const p = currentProduct;
    const ok = currentSelections.length >= p.min_selections;
    btn.disabled = !ok;
    if (!ok) {
        const l = p.selection_type === 'options' ? 'opción' : 'sabor';
        const lp = p.selection_type === 'options' ? 'opciones' : 'sabores';
        btn.textContent = `Seleccioná al menos ${p.min_selections} ${p.min_selections === 1 ? l : lp}`;
    } else {
        btn.textContent = 'Confirmar';
    }
}

function confirmSelection() {
    if (!currentProduct || currentSelections.length < currentProduct.min_selections) return;
    const name = currentProduct.name;
    cart.push({ ...currentProduct, selections: [...currentSelections], cartId: Date.now() });
    updateCartBadge();
    closeSelectionModal();
    showToast(`${name} agregado al carrito`);
}

function updateCartBadge() {
    const badge = document.getElementById('cartBadge');
    if (cart.length > 0) {
        badge.style.display = 'flex';
        badge.textContent = cart.length;
    } else { badge.style.display = 'none'; }
}

function openCart() { renderCart(); document.getElementById('cartModal').classList.add('show'); }
function closeCart() { document.getElementById('cartModal').classList.remove('show'); }

function renderCart() {
    const c = document.getElementById('cartItems');
    if (cart.length === 0) {
        c.innerHTML = '<p style="text-align:center;color:var(--text-light);padding:2rem;">Tu carrito está vacío</p>';
        document.getElementById('cartTotal').style.display = 'none';
        document.getElementById('checkoutBtn').style.display = 'none';
        return;
    }

    c.innerHTML = cart.map(item => `
        <div class="cart-item">
            <div class="cart-item-info">
                <h3>${item.name}</h3>
                ${item.selections?.length ? `<div class="cart-item-selections">${item.selections.join(', ')}</div>` : ''}
                <div class="cart-item-price">$${item.price.toLocaleString('es-AR')}</div>
            </div>
            <button class="btn-remove" onclick="removeFromCart(${item.cartId})">🗑️</button>
        </div>
    `).join('');

    const total = cart.reduce((s, i) => s + i.price, 0);
    document.getElementById('totalPrice').textContent = `$${total.toLocaleString('es-AR')}`;
    document.getElementById('cartTotal').style.display = 'flex';
    document.getElementById('checkoutBtn').style.display = 'block';
}

function removeFromCart(cartId) {
    cart = cart.filter(i => i.cartId !== cartId);
    updateCartBadge();
    renderCart();
}

// ---- CHECKOUT ----

function openCheckout() { closeCart(); document.getElementById('checkoutModal').classList.add('show'); }
function closeCheckout() { document.getElementById('checkoutModal').classList.remove('show'); }

function selectPayment(method, btn) {
    paymentMethod = method;
    document.querySelectorAll('.payment-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
}

async function trackFlavorOrders() {
    // Recopilar todos los sabores del pedido (solo de productos con selection_type='flavors')
    const flavorNames = [];
    cart.forEach(item => {
        if (item.selection_type === 'flavors' && item.selections?.length) {
            item.selections.forEach(name => flavorNames.push(name));
        }
    });

    // Incrementar el contador de cada sabor
    for (const name of flavorNames) {
        try {
            await db.rpc('increment_flavor_count', { flavor_name: name });
        } catch (err) {
            console.error('Error tracking flavor:', name, err);
        }
    }
}

function sendWhatsApp() {
    // Track flavor orders before sending
    trackFlavorOrders();

    let message = "🍦 *Pedido Heladería Monroig*\n\n";
    cart.forEach((item, i) => {
        message += `${i + 1}. ${item.name}`;
        if (item.selections?.length) message += ` (${item.selections.join(', ')})`;
        message += '\n';
    });
    message += `\n💳 *Pago: ${paymentMethod === 'efectivo' ? 'Efectivo' : 'Transferencia'}*`;

    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank');
}

function callPhone() {
    // Also track flavors on phone call
    trackFlavorOrders();
    window.open(`tel:${PHONE_NUMBER.replace(/\s/g, '')}`, '_self');
}

// ---- WHEEL (Productos) ----

const WHEEL_COLORS = [
    '#0b3d6e','#1e6bb8','#3a8fd4','#ff6b8a','#4ecdc4',
    '#142a50','#2d8a56','#e05070','#1a5a90','#7bbce6',
    '#0d4e8a','#ff8fa8','#236b43','#3a6fb0','#c44d6a',
    '#1b5e96','#d94f6b','#389e7f','#2a4d7a','#e87d9a'
];

let wheelItems = [];
let isWheelSpinning = false;
let currentWheelRotation = 0;

function buildProductWheel() {
    wheelItems = products.filter(p => !p.local_only).map(p => p.name);
    drawWheel();
}

function drawWheel() {
    const canvas = document.getElementById('wheelCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const size = 700;
    const cx = size/2, cy = size/2, r = size/2 - 4;
    ctx.clearRect(0, 0, size, size);

    if (wheelItems.length === 0) {
        ctx.fillStyle = '#ccc'; ctx.font = '20px Lato'; ctx.textAlign = 'center';
        ctx.fillText('Sin datos', cx, cy); return;
    }

    const count = wheelItems.length;
    const arc = (2 * Math.PI) / count;

    for (let i = 0; i < count; i++) {
        const sa = arc * i + (currentWheelRotation * Math.PI / 180);
        const ea = sa + arc;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, sa, ea); ctx.closePath();
        ctx.fillStyle = WHEEL_COLORS[i % WHEEL_COLORS.length]; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 1; ctx.stroke();

        ctx.save(); ctx.translate(cx, cy); ctx.rotate(sa + arc/2);
        ctx.fillStyle = '#fff';
        ctx.font = `bold ${count > 15 ? 15 : count > 10 ? 17 : 20}px Lato, sans-serif`;
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        const text = wheelItems[i].length > 16 ? wheelItems[i].substring(0,15)+'…' : wheelItems[i];
        ctx.fillText(text, r - 22, 0);
        ctx.restore();
    }

    ctx.beginPath(); ctx.arc(cx, cy, 32, 0, 2*Math.PI);
    ctx.fillStyle = document.body.classList.contains('dark') ? '#121e2b' : '#fff'; ctx.fill();
    ctx.strokeStyle = WHEEL_COLORS[0]; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = WHEEL_COLORS[0]; ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('📦', cx, cy);
}

function spinWheel() {
    if (isWheelSpinning || wheelItems.length === 0) return;
    isWheelSpinning = true;
    document.getElementById('spinBtn').disabled = true;
    document.getElementById('wheelResult').classList.add('hidden');

    const count = wheelItems.length;
    const arc = 360 / count;
    const winIndex = Math.floor(Math.random() * count);
    const extraSpins = 360 * (5 + Math.floor(Math.random() * 3));
    const targetRotation = extraSpins + (270 - (arc * winIndex + arc / 2));
    const startRotation = currentWheelRotation;
    const duration = 4000;
    const startTime = performance.now();

    function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

    function animate(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        currentWheelRotation = startRotation + targetRotation * easeOut(progress);
        drawWheel();
        if (progress < 1) { requestAnimationFrame(animate); }
        else {
            currentWheelRotation = currentWheelRotation % 360;
            isWheelSpinning = false;
            document.getElementById('spinBtn').disabled = false;
            document.getElementById('wheelResult').classList.remove('hidden');
            document.getElementById('resultText').textContent = wheelItems[winIndex];
            launchConfetti();
        }
    }
    requestAnimationFrame(animate);
}

function launchConfetti() {
    const canvas = document.getElementById('confettiCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth; canvas.height = window.innerHeight;
    const colors = ['#ff6b8a','#1e6bb8','#4ecdc4','#3a8fd4','#ff8fa8','#0b3d6e','#7bbce6','#e05070'];
    const particles = [];
    for (let i = 0; i < 120; i++) {
        particles.push({ x: canvas.width/2+(Math.random()-0.5)*200, y: canvas.height/2,
            vx: (Math.random()-0.5)*16, vy: Math.random()*-18-4,
            w: Math.random()*8+4, h: Math.random()*6+3,
            color: colors[Math.floor(Math.random()*colors.length)],
            rotation: Math.random()*360, rotSpeed: (Math.random()-0.5)*12,
            gravity: 0.25+Math.random()*0.15, opacity: 1 });
    }
    let frame = 0; const maxFrames = 150;
    function anim() {
        ctx.clearRect(0, 0, canvas.width, canvas.height); frame++;
        if (frame > maxFrames*0.6) {
            const fp = (frame - maxFrames*0.6)/(maxFrames*0.4);
            particles.forEach(p => p.opacity = Math.max(0, 1-fp));
        }
        particles.forEach(p => {
            p.x += p.vx; p.vy += p.gravity; p.y += p.vy; p.vx *= 0.98; p.rotation += p.rotSpeed;
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rotation*Math.PI/180);
            ctx.globalAlpha = p.opacity; ctx.fillStyle = p.color;
            ctx.fillRect(-p.w/2, -p.h/2, p.w, p.h); ctx.restore();
        });
        if (frame < maxFrames) requestAnimationFrame(anim);
        else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(anim);
}

// ---- INIT ----

document.addEventListener('DOMContentLoaded', () => {
    loadDarkMode();
    loadData();
});
