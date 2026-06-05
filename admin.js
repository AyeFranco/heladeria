// ============================================================
// HELADERÍA MONROIG - Panel de Administración
// ============================================================

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let adminSections = [];
let adminProducts = [];
let adminFlavors = [];
let adminFlavorCategories = [];
let adminOptions = [];
let adminReviews = [];

// ---- AUTH ----

async function checkSession() {
    const { data: { session } } = await db.auth.getSession();
    if (session) showDashboard(session.user);
}

async function login() {
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const errorEl = document.getElementById('loginError');
    const btn = document.getElementById('loginBtn');

    if (!email || !password) { errorEl.textContent = 'Completá email y contraseña'; return; }

    btn.disabled = true;
    btn.textContent = 'Ingresando...';
    errorEl.textContent = '';

    const { data, error } = await db.auth.signInWithPassword({ email, password });

    btn.disabled = false;
    btn.textContent = 'Ingresar';

    if (error) { errorEl.textContent = 'Credenciales incorrectas'; return; }
    showDashboard(data.user);
}

async function logout() {
    await db.auth.signOut();
    document.getElementById('dashboard').classList.add('hidden');
    document.getElementById('loginScreen').style.display = 'flex';
}

function showDashboard(user) {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('dashboard').classList.remove('hidden');
    document.getElementById('userEmail').textContent = user.email;
    loadAllData();
}

document.getElementById('loginPassword').addEventListener('keydown', e => {
    if (e.key === 'Enter') login();
});

// ---- DATA ----

async function loadAllData() {
    const [secRes, prodRes, fcRes, flRes, optRes, revRes] = await Promise.all([
        db.from('product_sections').select('*').order('display_order'),
        db.from('products').select('*').order('section_id, display_order'),
        db.from('flavor_categories').select('*').order('display_order'),
        db.from('flavors').select('*').order('category_id, name'),
        db.from('product_options').select('*').order('product_id, name'),
        db.from('reviews').select('*').order('created_at', { ascending: false }),
    ]);

    adminSections = secRes.data || [];
    adminProducts = prodRes.data || [];
    adminFlavorCategories = fcRes.data || [];
    adminFlavors = flRes.data || [];
    adminOptions = optRes.data || [];
    adminReviews = revRes.data || [];

    renderProductsTable();
    renderFlavorsTable();
    renderOptionsTable();
    renderSectionsTable();
    renderReviewsTable();
}

// ---- TABS ----

function switchTab(name, btn) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${name}`).classList.add('active');
}

// ---- MODAL ----

function openFormModal(title, bodyHtml) {
    document.getElementById('formTitle').textContent = title;
    document.getElementById('formBody').innerHTML = bodyHtml;
    document.getElementById('formModal').classList.add('show');
}

function closeFormModal() {
    document.getElementById('formModal').classList.remove('show');
}

// ============================================================
// PRODUCTOS
// ============================================================

function renderProductsTable() {
    const c = document.getElementById('productsTable');
    if (adminProducts.length === 0) { c.innerHTML = '<p class="empty-msg">No hay productos.</p>'; return; }

    let html = `<table><thead><tr>
        <th>Img</th><th>Nombre</th><th>Precio</th><th>Sección</th><th>Selección</th><th>Estado</th><th>Acciones</th>
    </tr></thead><tbody>`;

    adminProducts.forEach(p => {
        const sec = adminSections.find(s => s.id === p.section_id);
        const img = p.image_url ? `<img src="${p.image_url}" class="table-img">` : `<span class="table-emoji">🍨</span>`;
        let badge = '<span class="badge badge-gray">Directo</span>';
        if (p.selection_type === 'flavors') badge = '<span class="badge badge-blue">Sabores</span>';
        if (p.selection_type === 'options') badge = '<span class="badge badge-yellow">Opciones</span>';

        html += `<tr>
            <td>${img}</td>
            <td><strong>${p.name}</strong>${p.local_only ? ' <span class="badge badge-gray">Local</span>' : ''}</td>
            <td>$${p.price.toLocaleString('es-AR')}</td>
            <td>${sec ? sec.name : '-'}</td>
            <td>${badge}${p.selection_type ? ` (${p.min_selections}-${p.max_selections})` : ''}</td>
            <td><span class="badge ${p.active ? 'badge-green' : 'badge-gray'}">${p.active ? 'Activo' : 'Inactivo'}</span></td>
            <td class="actions">
                <button class="btn-edit" onclick="openProductForm(${p.id})">Editar</button>
                <button class="btn-delete" onclick="deleteProduct(${p.id})">Eliminar</button>
            </td>
        </tr>`;
    });

    html += '</tbody></table>';
    c.innerHTML = html;
}

function openProductForm(editId = null) {
    const p = editId ? adminProducts.find(x => x.id === editId) : null;
    const secOpts = adminSections.map(s =>
        `<option value="${s.id}" ${p && p.section_id === s.id ? 'selected' : ''}>${s.name}</option>`
    ).join('');

    const html = `
        <div class="form-group"><label>Nombre *</label>
            <input type="text" id="pName" value="${p ? p.name : ''}"></div>
        <div class="form-row">
            <div class="form-group"><label>Precio *</label>
                <input type="number" id="pPrice" value="${p ? p.price : ''}" min="0"></div>
            <div class="form-group"><label>Sección *</label>
                <select id="pSection">${secOpts}</select></div>
        </div>
        <div class="form-group">
            <label>Imagen ${editId ? '' : '*'}</label>
            <input type="file" id="pImage" accept="image/*">
            ${p && p.image_url ? `<img src="${p.image_url}" class="img-preview">` : ''}
            <p class="form-hint">${editId ? 'Dejá vacío para mantener la actual.' : 'Obligatoria para crear.'}</p>
        </div>
        <div class="form-group"><label>Tipo de selección</label>
            <select id="pSelType" onchange="toggleSelectionFields()">
                <option value="" ${!p || !p.selection_type ? 'selected' : ''}>Ninguna</option>
                <option value="flavors" ${p && p.selection_type === 'flavors' ? 'selected' : ''}>Sabores generales</option>
                <option value="options" ${p && p.selection_type === 'options' ? 'selected' : ''}>Opciones del producto</option>
            </select></div>
        <div id="selectionFields" class="form-row" style="display:${p && p.selection_type ? 'grid' : 'none'};">
            <div class="form-group"><label>Mínimo</label>
                <input type="number" id="pMinSel" value="${p ? (p.min_selections||0) : 1}" min="0"></div>
            <div class="form-group"><label>Máximo</label>
                <input type="number" id="pMaxSel" value="${p ? (p.max_selections||0) : 1}" min="0"></div>
        </div>
        <div class="form-row">
            <div class="form-check"><input type="checkbox" id="pLocalOnly" ${p && p.local_only ? 'checked' : ''}>
                <label for="pLocalOnly">Solo en local</label></div>
            <div class="form-check"><input type="checkbox" id="pActive" ${!p || p.active ? 'checked' : ''}>
                <label for="pActive">Activo</label></div>
        </div>
        <div class="form-group"><label>Orden</label>
            <input type="number" id="pOrder" value="${p ? (p.display_order||0) : 0}" min="0"></div>
        <button class="btn-submit" onclick="saveProduct(${editId || 'null'})">${editId ? 'Guardar' : 'Crear'}</button>`;

    openFormModal(editId ? 'Editar Producto' : 'Nuevo Producto', html);
}

function toggleSelectionFields() {
    document.getElementById('selectionFields').style.display =
        document.getElementById('pSelType').value ? 'grid' : 'none';
}

async function uploadImage(file) {
    const name = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;
    const { error } = await db.storage.from('product-images').upload(name, file, { cacheControl: '3600', upsert: false });
    if (error) throw error;
    return db.storage.from('product-images').getPublicUrl(name).data.publicUrl;
}

async function saveProduct(editId) {
    const name = document.getElementById('pName').value.trim();
    const price = parseInt(document.getElementById('pPrice').value);
    const sectionId = parseInt(document.getElementById('pSection').value);
    const selType = document.getElementById('pSelType').value || null;
    const minSel = selType ? parseInt(document.getElementById('pMinSel').value) : 0;
    const maxSel = selType ? parseInt(document.getElementById('pMaxSel').value) : 0;
    const localOnly = document.getElementById('pLocalOnly').checked;
    const active = document.getElementById('pActive').checked;
    const order = parseInt(document.getElementById('pOrder').value) || 0;
    const imageFile = document.getElementById('pImage').files[0];

    if (!name || isNaN(price)) { alert('Completá nombre y precio.'); return; }
    if (!editId && !imageFile) { alert('Subí una imagen.'); return; }

    let imageUrl = editId ? (adminProducts.find(p => p.id === editId)?.image_url || null) : null;
    if (imageFile) {
        try { imageUrl = await uploadImage(imageFile); }
        catch (err) { alert('Error imagen: ' + err.message); return; }
    }

    const record = { name, price, image_url: imageUrl, section_id: sectionId, selection_type: selType,
        min_selections: minSel, max_selections: maxSel, local_only: localOnly, active, display_order: order };

    const result = editId
        ? await db.from('products').update(record).eq('id', editId)
        : await db.from('products').insert(record);

    if (result.error) { alert('Error: ' + result.error.message); return; }
    closeFormModal();
    await loadAllData();
}

async function deleteProduct(id) {
    if (!confirm('¿Eliminar este producto?')) return;
    await db.from('products').delete().eq('id', id);
    await loadAllData();
}

// ============================================================
// SABORES
// ============================================================

function renderFlavorsTable() {
    const c = document.getElementById('flavorsTable');
    if (adminFlavors.length === 0) { c.innerHTML = '<p class="empty-msg">No hay sabores.</p>'; return; }

    let html = `<table><thead><tr><th>Nombre</th><th>Categoría</th><th>Pedidos</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>`;

    adminFlavors.forEach(f => {
        const cat = adminFlavorCategories.find(c => c.id === f.category_id);
        html += `<tr>
            <td><strong>${f.name}</strong></td>
            <td>${cat ? `${cat.icon || ''} ${cat.name}` : '-'}</td>
            <td>${f.order_count || 0}</td>
            <td><span class="badge ${f.active ? 'badge-green' : 'badge-gray'}">${f.active ? 'Activo' : 'Inactivo'}</span></td>
            <td class="actions">
                <button class="btn-edit" onclick="openFlavorForm(${f.id})">Editar</button>
                <button class="btn-delete" onclick="deleteFlavor(${f.id})">Eliminar</button>
            </td>
        </tr>`;
    });

    html += '</tbody></table>';
    c.innerHTML = html;
}

function openFlavorForm(editId = null) {
    const f = editId ? adminFlavors.find(x => x.id === editId) : null;
    const catOpts = adminFlavorCategories.map(c =>
        `<option value="${c.id}" ${f && f.category_id === c.id ? 'selected' : ''}>${c.icon || ''} ${c.name}</option>`
    ).join('');

    const html = `
        <div class="form-group"><label>Nombre *</label>
            <input type="text" id="fName" value="${f ? f.name : ''}"></div>
        <div class="form-group"><label>Categoría *</label>
            <select id="fCategory">${catOpts}</select></div>
        <div class="form-group"><label>Pedidos acumulados</label>
            <input type="number" id="fOrderCount" value="${f ? (f.order_count || 0) : 0}" min="0">
            <p class="form-hint">Se incrementa automáticamente con cada pedido. Podés ajustarlo manualmente.</p></div>
        <div class="form-check"><input type="checkbox" id="fActive" ${!f || f.active ? 'checked' : ''}>
            <label for="fActive">Activo</label></div>
        <button class="btn-submit" onclick="saveFlavor(${editId || 'null'})">${editId ? 'Guardar' : 'Crear Sabor'}</button>`;

    openFormModal(editId ? 'Editar Sabor' : 'Nuevo Sabor', html);
}

async function saveFlavor(editId) {
    const name = document.getElementById('fName').value.trim();
    const categoryId = parseInt(document.getElementById('fCategory').value);
    const orderCount = parseInt(document.getElementById('fOrderCount').value) || 0;
    const active = document.getElementById('fActive').checked;

    if (!name) { alert('Ingresá un nombre.'); return; }

    const record = { name, category_id: categoryId, order_count: orderCount, active };
    const result = editId
        ? await db.from('flavors').update(record).eq('id', editId)
        : await db.from('flavors').insert(record);

    if (result.error) { alert('Error: ' + result.error.message); return; }
    closeFormModal();
    await loadAllData();
}

async function deleteFlavor(id) {
    if (!confirm('¿Eliminar?')) return;
    await db.from('flavors').delete().eq('id', id);
    await loadAllData();
}

// ============================================================
// OPCIONES
// ============================================================

function renderOptionsTable() {
    const c = document.getElementById('optionsTable');
    if (adminOptions.length === 0) { c.innerHTML = '<p class="empty-msg">No hay opciones.</p>'; return; }

    let html = `<table><thead><tr><th>Opción</th><th>Producto</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>`;

    adminOptions.forEach(opt => {
        const prod = adminProducts.find(p => p.id === opt.product_id);
        html += `<tr>
            <td><strong>${opt.name}</strong></td>
            <td>${prod ? prod.name : '-'}</td>
            <td><span class="badge ${opt.active ? 'badge-green' : 'badge-gray'}">${opt.active ? 'Activo' : 'Inactivo'}</span></td>
            <td class="actions">
                <button class="btn-edit" onclick="openOptionForm(${opt.id})">Editar</button>
                <button class="btn-delete" onclick="deleteOption(${opt.id})">Eliminar</button>
            </td>
        </tr>`;
    });

    html += '</tbody></table>';
    c.innerHTML = html;
}

function openOptionForm(editId = null) {
    const opt = editId ? adminOptions.find(x => x.id === editId) : null;
    const prods = adminProducts.filter(p => p.selection_type === 'options');
    if (prods.length === 0) { alert('No hay productos con tipo "Opciones".'); return; }

    const prodOpts = prods.map(p =>
        `<option value="${p.id}" ${opt && opt.product_id === p.id ? 'selected' : ''}>${p.name}</option>`
    ).join('');

    const html = `
        <div class="form-group"><label>Producto *</label><select id="optProduct">${prodOpts}</select></div>
        <div class="form-group"><label>Nombre *</label><input type="text" id="optName" value="${opt ? opt.name : ''}"></div>
        <div class="form-check"><input type="checkbox" id="optActive" ${!opt || opt.active ? 'checked' : ''}>
            <label for="optActive">Activo</label></div>
        <button class="btn-submit" onclick="saveOption(${editId || 'null'})">${editId ? 'Guardar' : 'Crear'}</button>`;

    openFormModal(editId ? 'Editar Opción' : 'Nueva Opción', html);
}

async function saveOption(editId) {
    const productId = parseInt(document.getElementById('optProduct').value);
    const name = document.getElementById('optName').value.trim();
    const active = document.getElementById('optActive').checked;
    if (!name) { alert('Ingresá un nombre.'); return; }

    const record = { product_id: productId, name, active };
    const result = editId
        ? await db.from('product_options').update(record).eq('id', editId)
        : await db.from('product_options').insert(record);

    if (result.error) { alert('Error: ' + result.error.message); return; }
    closeFormModal();
    await loadAllData();
}

async function deleteOption(id) {
    if (!confirm('¿Eliminar?')) return;
    await db.from('product_options').delete().eq('id', id);
    await loadAllData();
}

// ============================================================
// SECCIONES
// ============================================================

function renderSectionsTable() {
    const c = document.getElementById('sectionsTable');
    if (adminSections.length === 0) { c.innerHTML = '<p class="empty-msg">No hay secciones.</p>'; return; }

    let html = `<table><thead><tr><th>Nombre</th><th>Orden</th><th>Productos</th><th>Acciones</th></tr></thead><tbody>`;

    adminSections.forEach(s => {
        const count = adminProducts.filter(p => p.section_id === s.id).length;
        html += `<tr>
            <td><strong>${s.name}</strong></td><td>${s.display_order}</td><td>${count}</td>
            <td class="actions">
                <button class="btn-edit" onclick="openSectionForm(${s.id})">Editar</button>
                <button class="btn-delete" onclick="deleteSection(${s.id})">Eliminar</button>
            </td>
        </tr>`;
    });

    html += '</tbody></table>';
    c.innerHTML = html;
}

function openSectionForm(editId = null) {
    const s = editId ? adminSections.find(x => x.id === editId) : null;
    const html = `
        <div class="form-group"><label>Nombre *</label>
            <input type="text" id="secName" value="${s ? s.name : ''}"></div>
        <div class="form-group"><label>Orden</label>
            <input type="number" id="secOrder" value="${s ? (s.display_order||0) : 0}" min="0"></div>
        <button class="btn-submit" onclick="saveSection(${editId || 'null'})">${editId ? 'Guardar' : 'Crear'}</button>`;

    openFormModal(editId ? 'Editar Sección' : 'Nueva Sección', html);
}

async function saveSection(editId) {
    const name = document.getElementById('secName').value.trim();
    const order = parseInt(document.getElementById('secOrder').value) || 0;
    if (!name) { alert('Ingresá un nombre.'); return; }

    const record = { name, display_order: order };
    const result = editId
        ? await db.from('product_sections').update(record).eq('id', editId)
        : await db.from('product_sections').insert(record);

    if (result.error) { alert('Error: ' + result.error.message); return; }
    closeFormModal();
    await loadAllData();
}

async function deleteSection(id) {
    const count = adminProducts.filter(p => p.section_id === id).length;
    if (count > 0) { alert(`Tiene ${count} productos. Movelos o eliminalos primero.`); return; }
    if (!confirm('¿Eliminar?')) return;
    await db.from('product_sections').delete().eq('id', id);
    await loadAllData();
}

// ============================================================
// RESEÑAS
// ============================================================

function renderReviewsTable() {
    const c = document.getElementById('reviewsTable');
    if (adminReviews.length === 0) { c.innerHTML = '<p class="empty-msg">No hay reseñas.</p>'; return; }

    let html = `<table><thead><tr><th>Autor</th><th>Rating</th><th>Comentario</th><th>Fecha</th><th>Acciones</th></tr></thead><tbody>`;

    adminReviews.forEach(r => {
        const stars = '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating);
        const date = new Date(r.created_at).toLocaleDateString('es-AR');
        const comment = r.comment.length > 80 ? r.comment.substring(0, 80) + '...' : r.comment;

        html += `<tr>
            <td><strong>${r.author_name}</strong></td>
            <td style="color:#c9a96e;">${stars}</td>
            <td>${comment}</td>
            <td>${date}</td>
            <td class="actions">
                <button class="btn-delete" onclick="deleteReview(${r.id})">Eliminar</button>
            </td>
        </tr>`;
    });

    html += '</tbody></table>';
    c.innerHTML = html;
}

async function deleteReview(id) {
    if (!confirm('¿Eliminar esta reseña?')) return;
    const { error } = await db.from('reviews').delete().eq('id', id);
    if (error) { alert('Error: ' + error.message); return; }
    await loadAllData();
}

// ---- INIT ----
checkSession();
