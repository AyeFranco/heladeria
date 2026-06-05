-- ============================================================
-- HELADERÍA MONROIG - Esquema de Base de Datos (Supabase)
-- ============================================================

-- 1. TABLAS
-- ============================================================

-- Categorías de sabores (cremas, chocolates, frutales, dulces)
CREATE TABLE flavor_categories (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  display_order INT DEFAULT 0
);

-- Sabores de helado
CREATE TABLE flavors (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  category_id INT REFERENCES flavor_categories(id) ON DELETE CASCADE,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Secciones de productos (helados, individuales, tortas, cucuruchos)
CREATE TABLE product_sections (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  display_order INT DEFAULT 0
);

-- Productos
-- selection_type: 'flavors' = elige sabores generales, 'options' = elige opciones específicas del producto, NULL = agregar directo
CREATE TABLE products (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  price INT NOT NULL,
  image_url TEXT,
  section_id INT REFERENCES product_sections(id) ON DELETE CASCADE,
  selection_type TEXT CHECK (selection_type IN ('flavors', 'options') OR selection_type IS NULL),
  min_selections INT DEFAULT 0,
  max_selections INT DEFAULT 0,
  local_only BOOLEAN DEFAULT false,
  active BOOLEAN DEFAULT true,
  display_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Opciones específicas por producto (ej: Cubanitos → "Dulce de Leche" / "Chocolate")
CREATE TABLE product_options (
  id SERIAL PRIMARY KEY,
  product_id INT REFERENCES products(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  active BOOLEAN DEFAULT true
);

-- 2. STORAGE (ejecutar desde el dashboard de Supabase)
-- ============================================================
-- Crear bucket: product-images (público)
INSERT INTO storage.buckets (id, name, public) VALUES ('product-images', 'product-images', true);

-- Política: cualquiera puede leer imágenes
CREATE POLICY "Public read product images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'product-images');

-- Política: solo usuarios autenticados pueden subir/modificar/eliminar
CREATE POLICY "Admin upload product images"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'product-images' AND auth.role() = 'authenticated');

CREATE POLICY "Admin update product images"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'product-images' AND auth.role() = 'authenticated');

CREATE POLICY "Admin delete product images"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'product-images' AND auth.role() = 'authenticated');

-- 3. ROW LEVEL SECURITY (RLS)
-- ============================================================

ALTER TABLE flavor_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE flavors ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_options ENABLE ROW LEVEL SECURITY;

-- Lectura pública (clientes pueden ver todo lo activo)
CREATE POLICY "Public read flavor_categories" ON flavor_categories FOR SELECT USING (true);
CREATE POLICY "Public read flavors" ON flavors FOR SELECT USING (active = true);
CREATE POLICY "Public read product_sections" ON product_sections FOR SELECT USING (true);
CREATE POLICY "Public read products" ON products FOR SELECT USING (active = true);
CREATE POLICY "Public read product_options" ON product_options FOR SELECT USING (active = true);

-- Escritura solo para usuarios autenticados (admin)
CREATE POLICY "Admin insert flavor_categories" ON flavor_categories FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin update flavor_categories" ON flavor_categories FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Admin delete flavor_categories" ON flavor_categories FOR DELETE USING (auth.role() = 'authenticated');

CREATE POLICY "Admin insert flavors" ON flavors FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin update flavors" ON flavors FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Admin delete flavors" ON flavors FOR DELETE USING (auth.role() = 'authenticated');

CREATE POLICY "Admin insert product_sections" ON product_sections FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin update product_sections" ON product_sections FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Admin delete product_sections" ON product_sections FOR DELETE USING (auth.role() = 'authenticated');

CREATE POLICY "Admin insert products" ON products FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin update products" ON products FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Admin delete products" ON products FOR DELETE USING (auth.role() = 'authenticated');

CREATE POLICY "Admin insert product_options" ON product_options FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Admin update product_options" ON product_options FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Admin delete product_options" ON product_options FOR DELETE USING (auth.role() = 'authenticated');

-- 4. DATOS INICIALES (SEED)
-- ============================================================

-- Categorías de sabores
INSERT INTO flavor_categories (name, display_order) VALUES
  ('Cremas', 1),
  ('Chocolates', 2),
  ('Dulces', 3),
  ('Frutales', 4);

-- Sabores
INSERT INTO flavors (name, category_id) VALUES
  ('Americana', 1), ('Granizado', 1), ('Oreo', 1), ('Flan con caramelo', 1), ('Tiramisú', 1), 
  ('Vainilla', 1), ('Vainilla tostada', 1), ('Banana con dulce', 1),('Menta granizada', 1),
  ('Mascarpone', 1),('Kinder bonno', 1), ('Marroc', 1), ('Pistacho', 1), 
  ('Pesca golosa (Duraznos horneados con amaretis)', 1), ('Frutilla', 1), ('Cereza', 1), ('Lemon Pie', 1),
  ('Sambayon', 1), ('Lampone cranch (Frambuesa con chocolate blanco)', 1),
  ('Chocolate', 2), ('Chocolate blanco', 2), ('Chocolate Monroig (Con chocolate blanco y mantecol)', 2), 
  ('Chocolate con almendras', 2), ('Chocolate tentación (Con dulce de leche y nutella)', 2), 
  ('Chocolate black (Amargo)',2), ('Chocolate Dubai',2), ('Dulce de Leche', 3), 
  ('Granidulce (dulce de leche granizado)', 3), ('Dulce Monroig (Con crocantes,nueces,almendras 
  caramelizadas y dulce de leche repostero)', 3),
  ('Arándanos', 4), ('Limón', 4), ('Caribe', 4), ('Frambuesa', 4), ('Ananá', 4), ('Durazno', 4);

-- Secciones de productos
INSERT INTO product_sections (name, display_order) VALUES
  ('HELADOS', 1),
  ('INDIVIDUALES', 2),
  ('TORTAS', 3),
  ('CUCURUCHOS', 4);

-- Productos: HELADOS (section_id = 1)
INSERT INTO products (name, price, section_id, selection_type, min_selections, max_selections, local_only, display_order) VALUES
  ('1kg',         23000, 1, 'flavors', 1, 4, false, 1),
  ('1/2 kg',       14000, 1, 'flavors', 1, 3, false, 2),
  ('1/4 kg',       8500, 1, 'flavors', 1, 3, false, 3),
  ('Una Bocha',    5000, 1, NULL,       0, 0, true,  4),
  ('Dos Bochas',   6000, 1, NULL,       0, 0, true,  5),
  ('Capelina',     8000, 1, NULL,       0, 0, true,  6),
  ('Batido',       7000, 1, 'flavors',  1, 1, false, 7);

-- Productos: INDIVIDUALES (section_id = 2)
INSERT INTO products (name, price, section_id, selection_type, min_selections, max_selections, local_only, display_order) VALUES
  ('Paleta de Frutilla',    4500, 2, NULL, 0, 0, false, 1),
  ('Paleta de Chocolate',   4500, 2, NULL, 0, 0, false, 2),
  ('Paleta de Pistacho',    5500, 2, NULL, 0, 0, false, 3),
  ('Cubanitos',             4000, 2, 'options', 1, 1, false, 4),
  ('Cubanito Pistacho',     5500, 2, NULL, 0, 0, false, 5),
  ('Palito Bombón',         2500, 2, NULL, 0, 0, false, 6),
  ('Tabletas',              3500, 2, 'options', 1, 1, false, 7),
  ('Mini Porción Oreo',     4500, 2, NULL, 0, 0, false, 8),
  ('Mini Porción Tiramisú', 4500, 2, NULL, 0, 0, false, 9),
  ('Mini Porción Mascarpone', 4500, 2, NULL, 0, 0, false, 10),
  ('Bombón Escocés',        4000, 2, NULL, 0, 0, false, 11),
  ('Bombón Pistacho',       5500, 2, NULL, 0, 0, false, 12);

-- Productos: TORTAS (section_id = 3)
INSERT INTO products (name, price, section_id, selection_type, min_selections, max_selections, local_only, display_order) VALUES
  ('Torta Bombón',           18000, 3, NULL, 0, 0, false, 1),
  ('Torta Oreo',             18000, 3, NULL, 0, 0, false, 2),
  ('Torta Tiramisú',         18000, 3, NULL, 0, 0, false, 3),
  ('Barra Charlotte',        22000, 3, NULL, 0, 0, false, 4),
  ('Media Barra Charlotte',  12000, 3, NULL, 0, 0, false, 5),
  ('Selva Negra',            19000, 3, NULL, 0, 0, false, 6);

-- Productos: CUCURUCHOS (section_id = 4)
INSERT INTO products (name, price, section_id, selection_type, min_selections, max_selections, local_only, display_order) VALUES
  ('Cucuruchos Dulces x3',  3000, 4, NULL, 0, 0, false, 1),
  ('Cucurucho Dulce',        1000, 4, NULL, 0, 0, false, 2),
  ('Cucuruchos Comunes x3', 2800, 4, NULL, 0, 0, false, 3),
  ('Cucurucho Común',        900, 4, NULL, 0, 0, false, 4),
  ('Vasitos de Pasta',       900, 4, NULL, 0, 0, false, 5);

-- Opciones para Cubanitos (product_id depende del ID generado, ajustar según corresponda)
-- Asumiendo que Cubanitos tiene id = 11 (4to producto de individuales, después de 7 helados + 3 paletas)
INSERT INTO product_options (product_id, name) VALUES
  ((SELECT id FROM products WHERE name = 'Cubanitos' LIMIT 1), 'Dulce de Leche'),
  ((SELECT id FROM products WHERE name = 'Cubanitos' LIMIT 1), 'Chocolate');

-- Opciones para Tabletas
INSERT INTO product_options (product_id, name) VALUES
  ((SELECT id FROM products WHERE name = 'Tabletas' LIMIT 1), 'Dulce de Leche'),
  ((SELECT id FROM products WHERE name = 'Tabletas' LIMIT 1), 'Chocolate'),
  ((SELECT id FROM products WHERE name = 'Tabletas' LIMIT 1), 'Frutilla'),
  ((SELECT id FROM products WHERE name = 'Tabletas' LIMIT 1), 'Limón'),
  ((SELECT id FROM products WHERE name = 'Tabletas' LIMIT 1), 'Vainilla'),
  ((SELECT id FROM products WHERE name = 'Tabletas' LIMIT 1), 'Granizado');
