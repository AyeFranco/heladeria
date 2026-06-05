// ============================================================
// HELADERÍA MONROIG - Homepage
// ============================================================

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let allFlavors = [], allFlavorCategories = [], allProducts = [], allReviews = [];
let reviewRating = 0;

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

// ---- CAROUSEL ----
let currentSlide = 0;
function goToSlide(i) {
    document.querySelectorAll('.carousel-slide').forEach((s, j) => s.classList.toggle('active', j === i));
    document.querySelectorAll('.indicator').forEach((d, j) => d.classList.toggle('active', j === i));
    currentSlide = i;
}
setInterval(() => { currentSlide = (currentSlide + 1) % 3; goToSlide(currentSlide); }, 4000);

// ---- DATA ----
async function loadHomeData() {
    try {
        const [fcRes, flRes, prodRes, revRes] = await Promise.all([
            db.from('flavor_categories').select('*').order('display_order'),
            db.from('flavors').select('*').eq('active', true).order('order_count', { ascending: false }),
            db.from('products').select('*').eq('active', true).eq('local_only', false).order('display_order'),
            db.from('reviews').select('*').order('created_at', { ascending: false }).limit(20),
        ]);
        allFlavorCategories = fcRes.data || [];
        allFlavors = flRes.data || [];
        allProducts = prodRes.data || [];
        allReviews = revRes.data || [];
        renderRanking();
        renderReviews();
    } catch (err) { console.error('Error:', err); }
}

// ---- WEATHER ----
async function loadWeather() {
    // Intentar con wttr.in primero
    try {
        const res = await fetch('https://wttr.in/Rafaela+Santa+Fe?format=j1');
        if (!res.ok) throw new Error('wttr failed');
        const d = await res.json();
        const temp = parseInt(d.current_condition[0].temp_C);
        if (isNaN(temp)) throw new Error('invalid temp');
        renderWeather(temp);
        return;
    } catch (e) {
        console.warn('wttr.in falló, probando open-meteo...', e);
    }

    // Respaldo: Open-Meteo (Rafaela coords: -31.25, -61.49)
    try {
        const res = await fetch('https://api.open-meteo.com/v1/forecast?latitude=-31.25&longitude=-61.49&current_weather=true');
        if (!res.ok) throw new Error('open-meteo failed');
        const d = await res.json();
        const temp = Math.round(d.current_weather.temperature);
        if (isNaN(temp)) throw new Error('invalid temp');
        renderWeather(temp);
        return;
    } catch (e) {
        console.warn('open-meteo falló también', e);
    }

    // Si ambos fallan
    renderWeather(null);
}

function renderWeather(temp) {
    const iconEl = document.getElementById('weatherBigIcon');
    const tempEl = document.getElementById('weatherTemp');
    const msgEl = document.getElementById('weatherMsg');
    const bgEl = document.getElementById('weatherBg');

    if (temp === null) {
        iconEl.textContent = '🍦'; tempEl.textContent = '';
        msgEl.textContent = '¡Siempre es buen momento para un helado!';
        buildDecos(bgEl, 'default'); return;
    }
    tempEl.textContent = `${temp}°C`;
    let icon, msg, scene;
    if (temp >= 35)      { icon='🔥'; msg='¡Urgente un helado!'; scene='hot'; }
    else if (temp >= 30) { icon='☀️'; msg='¡Perfecto para un helado!'; scene='sunny'; }
    else if (temp >= 25) { icon='🌤️'; msg='Ideal para disfrutar un helado'; scene='warm'; }
    else if (temp >= 18) { icon='⛅'; msg='Un helado siempre viene bien'; scene='cloudy'; }
    else if (temp >= 10) { icon='🌥️'; msg='¡Un helado levanta cualquier día!'; scene='cool'; }
    else                 { icon='❄️'; msg='¡Los valientes comen helado todo el año!'; scene='cold'; }
    iconEl.textContent = icon; msgEl.textContent = msg;
    buildDecos(bgEl, scene);
}

function buildDecos(el, scene) {
    const sets = {
        hot: ['🍦','🍧','☀️','🌡️','🍦','☀️','🍨','🔥'],
        sunny: ['☀️','🍦','⛱️','🍨','☀️','🍧','🌊','🍦'],
        warm: ['🌤️','🍦','🍨','☁️','🍧','🌤️','🍦','⛅'],
        cloudy: ['⛅','☁️','🍦','☁️','🍨','⛅','☁️','🍦'],
        cool: ['🌥️','☁️','🍦','🌧️','☁️','🍨','🌥️','☁️'],
        cold: ['❄️','⛄','🍦','❄️','☁️','⛄','❄️','🍨'],
        default: ['🍦','🍨','🍧','🍦','🍨','🍧','🍦','🍨'],
    };
    const items = sets[scene] || sets.default;
    el.innerHTML = items.map((e, i) => {
        const l = 5 + i * 12 + Math.random() * 4;
        const t = 10 + Math.random() * 60;
        const s = 1.2 + Math.random() * 1.2;
        const o = 0.08 + Math.random() * 0.08;
        return `<span class="weather-deco" style="left:${l}%;top:${t}%;font-size:${s}rem;opacity:${o};">${e}</span>`;
    }).join('');
}

// ---- RANKING ----
function renderRanking() {
    const c = document.getElementById('rankingList');
    const top5 = allFlavors.filter(f => (f.order_count || 0) > 0).slice(0, 5);
    if (top5.length === 0) { c.innerHTML = '<p style="text-align:center;color:var(--text-light);padding:2rem;">Aún no hay datos</p>'; return; }
    const max = top5[0].order_count || 1;
    const medals = ['🥇','🥈','🥉'];
    c.innerHTML = top5.map((f, i) => {
        const cat = allFlavorCategories.find(c => c.id === f.category_id);
        const pct = Math.round(((f.order_count || 0) / max) * 100);
        return `<div class="ranking-item">
            ${i < 3 ? `<div class="ranking-medal">${medals[i]}</div>` : `<div class="ranking-pos">${i+1}</div>`}
            <div class="ranking-info">
                <div class="ranking-name">${f.name}</div>
                <div class="ranking-count">${cat ? `${cat.icon||''} ${cat.name}` : ''} · ${f.order_count||0} pedidos</div>
            </div>
            <div class="ranking-bar-wrap"><div class="ranking-bar" style="width:${pct}%;"></div></div>
        </div>`;
    }).join('');
}

// ---- REVIEWS ----
let reviewPage = 0;
const REVIEWS_PER_PAGE = 6;

function renderReviews() {
    const c = document.getElementById('reviewsGrid');
    if (allReviews.length === 0) {
        c.innerHTML = '<p style="text-align:center;color:var(--text-light);padding:2rem;grid-column:1/-1;">Sé el primero en dejar una reseña</p>';
        document.getElementById('reviewsPrev').classList.add('hidden');
        document.getElementById('reviewsNext').classList.add('hidden');
        document.getElementById('reviewsPageInfo').textContent = '';
        return;
    }

    const totalPages = Math.ceil(allReviews.length / REVIEWS_PER_PAGE);
    if (reviewPage >= totalPages) reviewPage = totalPages - 1;
    if (reviewPage < 0) reviewPage = 0;

    const start = reviewPage * REVIEWS_PER_PAGE;
    const pageReviews = allReviews.slice(start, start + REVIEWS_PER_PAGE);

    c.innerHTML = pageReviews.map(r => {
        const s = '★'.repeat(r.rating) + '☆'.repeat(5-r.rating);
        const d = new Date(r.created_at).toLocaleDateString('es-AR',{day:'numeric',month:'short',year:'numeric'});
        return `<div class="review-card">
            <div class="review-header"><span class="review-author">${esc(r.author_name)}</span><span class="review-stars-display">${s}</span></div>
            <p class="review-comment">${esc(r.comment)}</p><span class="review-date">${d}</span>
        </div>`;
    }).join('');

    // Arrows
    document.getElementById('reviewsPrev').classList.toggle('hidden', reviewPage === 0);
    document.getElementById('reviewsNext').classList.toggle('hidden', reviewPage >= totalPages - 1);

    // Page info
    if (totalPages > 1) {
        document.getElementById('reviewsPageInfo').textContent = `${reviewPage + 1} / ${totalPages}`;
    } else {
        document.getElementById('reviewsPageInfo').textContent = '';
    }
}

function changeReviewPage(dir) {
    reviewPage += dir;
    renderReviews();
}

function esc(t) { const d = document.createElement('div'); d.textContent = t; return d.innerHTML; }

function setRating(n) {
    reviewRating = n;
    document.querySelectorAll('#reviewStars .star').forEach((s,i) => s.classList.toggle('active', i < n));
}

async function submitReview() {
    const name = document.getElementById('reviewName').value.trim();
    const comment = document.getElementById('reviewComment').value.trim();
    if (!name) { alert('Ingresá tu nombre'); return; }
    if (reviewRating === 0) { alert('Seleccioná una calificación'); return; }
    if (!comment) { alert('Escribí un comentario'); return; }

    const btn = document.querySelector('.btn-submit-review');
    btn.disabled = true; btn.textContent = 'Enviando...';
    const { error } = await db.from('reviews').insert({ author_name: name, rating: reviewRating, comment });
    btn.disabled = false; btn.textContent = 'Enviar reseña';
    if (error) { alert('Error: ' + error.message); return; }

    document.getElementById('reviewName').value = '';
    document.getElementById('reviewComment').value = '';
    reviewRating = 0;
    document.querySelectorAll('#reviewStars .star').forEach(s => s.classList.remove('active'));

    const { data } = await db.from('reviews').select('*').order('created_at',{ascending:false}).limit(20);
    allReviews = data || [];
    reviewPage = 0;
    renderReviews();
    alert('¡Gracias por tu reseña!');
}

// ---- PROMO CAROUSELS ----

function initPromoCarousels() {
    document.querySelectorAll('.promo-carousel').forEach((carousel, cIndex) => {
        const slidesArray = Array.from(carousel.querySelectorAll('.promo-slide'));

        // Shuffle slides randomly
        for (let i = slidesArray.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            carousel.appendChild(slidesArray[j]);
            [slidesArray[i], slidesArray[j]] = [slidesArray[j], slidesArray[i]];
        }

        // Reset active state
        slidesArray.forEach((s, i) => s.classList.toggle('active', i === 0));

        let current = 0;

        setInterval(() => {
            slidesArray[current].classList.remove('active');
            current = (current + 1) % slidesArray.length;
            slidesArray[current].classList.add('active');
        }, 3500 + (cIndex * 700));
    });
}

// ---- INIT ----
document.addEventListener('DOMContentLoaded', () => {
    loadDarkMode();
    loadHomeData();
    loadWeather();
    initPromoCarousels();
});