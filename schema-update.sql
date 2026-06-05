-- ============================================================
-- ACTUALIZACIÓN: Reviews + Tracking de sabores pedidos
-- Ejecutar en el SQL Editor de Supabase
-- ============================================================

-- Columna para contar pedidos de cada sabor (ranking real)
ALTER TABLE flavors ADD COLUMN IF NOT EXISTS order_count INT DEFAULT 0;

-- Tabla de reseñas
CREATE TABLE IF NOT EXISTS reviews (
    id SERIAL PRIMARY KEY,
    author_name TEXT NOT NULL,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read reviews" ON reviews FOR SELECT USING (true);
CREATE POLICY "Public insert reviews" ON reviews FOR INSERT WITH CHECK (true);
CREATE POLICY "Admin delete reviews" ON reviews FOR DELETE USING (auth.role() = 'authenticated');
CREATE POLICY "Admin update reviews" ON reviews FOR UPDATE USING (auth.role() = 'authenticated');

-- Función para incrementar el contador de un sabor
CREATE OR REPLACE FUNCTION increment_flavor_count(flavor_name TEXT)
RETURNS void AS $$
BEGIN
    UPDATE flavors SET order_count = order_count + 1 WHERE name = flavor_name;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Reseñas de ejemplo
INSERT INTO reviews (author_name, rating, comment) VALUES
    ('María G.', 5, 'Los mejores helados de Rafaela, sin dudas. El dulce de leche es espectacular.'),
    ('Carlos R.', 4, 'Muy buenos helados, siempre frescos. La atención es excelente.'),
    ('Laura P.', 5, 'Las tortas heladas son increíbles. Pedimos la Selva Negra y todos quedaron encantados.'),
    ('Juan M.', 5, 'El helado de pistacho es una delicia. Siempre vuelvo por más.');

-- Datos iniciales de orden para que el ranking no empiece vacío
UPDATE flavors SET order_count = 48 WHERE name = 'Dulce de Leche';
UPDATE flavors SET order_count = 41 WHERE name = 'Chocolate';
UPDATE flavors SET order_count = 35 WHERE name = 'Crema Americana';
UPDATE flavors SET order_count = 30 WHERE name = 'Frutilla';
UPDATE flavors SET order_count = 27 WHERE name = 'Tramontana';
UPDATE flavors SET order_count = 22 WHERE name = 'Sambayón';
UPDATE flavors SET order_count = 18 WHERE name = 'Mascarpone';
UPDATE flavors SET order_count = 15 WHERE name = 'Limón';
UPDATE flavors SET order_count = 12 WHERE name = 'Chocolate Amargo';
UPDATE flavors SET order_count = 10 WHERE name = 'Oreo';
