// ============================================================
// HELADERÍA MONROIG - Página de Sabores
// ============================================================

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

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

async function loadSabores() {
    try {
        const [fcRes, flRes] = await Promise.all([
            db.from('flavor_categories').select('*').order('display_order'),
            db.from('flavors').select('*').eq('active', true).order('name'),
        ]);

        if (fcRes.error) throw fcRes.error;
        if (flRes.error) throw flRes.error;

        document.getElementById('loading').classList.add('hidden');

        const container = document.getElementById('sabores-container');
        const categories = fcRes.data || [];
        const flavors = flRes.data || [];

        // Build wheel with all flavors
        buildWheel(flavors);

        if (categories.length === 0) {
            container.innerHTML = '<p style="text-align:center;padding:3rem;color:var(--text-light);">No hay sabores disponibles.</p>';
            return;
        }

        container.innerHTML = categories.map(cat => {
            const cf = flavors.filter(f => f.category_id === cat.id);
            if (cf.length === 0) return '';
            return `
                <div class="sabores-category">
                    <h2>${cat.icon || ''} ${cat.name || ''}</h2>
                    <div class="sabores-flow">
                        ${cf.map(f => `<span class="sabor-pill">${f.name}</span>`).join('')}
                    </div>
                </div>`;
        }).join('');

    } catch (err) {
        console.error('Error:', err);
        document.getElementById('loading').innerHTML = '<p style="color:#c0392b;text-align:center;padding:2rem;">Error al cargar sabores.</p>';
    }
}

// ---- WHEEL (Sabores) ----

const WHEEL_COLORS = [
    '#0b3d6e','#1e6bb8','#3a8fd4','#ff6b8a','#4ecdc4',
    '#142a50','#2d8a56','#e05070','#1a5a90','#7bbce6',
    '#0d4e8a','#ff8fa8','#236b43','#3a6fb0','#c44d6a',
    '#1b5e96','#d94f6b','#389e7f','#2a4d7a','#e87d9a'
];

let wheelItems = [];
let isSpinning = false;
let currentRotation = 0;

function buildWheel(flavors) {
    wheelItems = flavors.map(f => f.name);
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
        const sa = arc * i + (currentRotation * Math.PI / 180);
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
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🍨', cx, cy);
}

function spinWheel() {
    if (isSpinning || wheelItems.length === 0) return;
    isSpinning = true;
    document.getElementById('spinBtn').disabled = true;
    document.getElementById('wheelResult').classList.add('hidden');

    const count = wheelItems.length;
    const arc = 360 / count;
    const winIndex = Math.floor(Math.random() * count);
    const extraSpins = 360 * (5 + Math.floor(Math.random() * 3));
    const targetRotation = extraSpins + (270 - (arc * winIndex + arc / 2));
    const startRotation = currentRotation;
    const duration = 4000;
    const startTime = performance.now();

    function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

    function animate(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        currentRotation = startRotation + targetRotation * easeOut(progress);
        drawWheel();
        if (progress < 1) { requestAnimationFrame(animate); }
        else {
            currentRotation = currentRotation % 360;
            isSpinning = false;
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

document.addEventListener('DOMContentLoaded', () => {
    loadDarkMode();
    loadSabores();
});
