// ============================================================
// build.js - Genera supabase-config.js desde variables de entorno
// Se ejecuta automáticamente en Vercel antes del deploy
// ============================================================

const fs = require('fs');

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error('❌ ERROR: Falta SUPABASE_URL o SUPABASE_ANON_KEY en las variables de entorno.');
  console.error('   Configurá estas variables en Vercel → Settings → Environment Variables');
  process.exit(1);
}

const content = `// Generado automáticamente por build.js - No editar manualmente
const SUPABASE_URL = '${url}';
const SUPABASE_ANON_KEY = '${key}';
`;

fs.writeFileSync('supabase-config.js', content);
console.log('✅ supabase-config.js generado correctamente');
