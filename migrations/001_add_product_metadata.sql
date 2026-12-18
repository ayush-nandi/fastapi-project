BEGIN;

ALTER TABLE products
    ADD COLUMN IF NOT EXISTS product_id VARCHAR(40),
    ADD COLUMN IF NOT EXISTS date_added DATE;

UPDATE products
SET product_id = 'PRD-' || lpad(id::text, 6, '0')
WHERE product_id IS NULL;

ALTER TABLE products
    ALTER COLUMN product_id SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_products_product_id_lower
    ON products (lower(product_id));

COMMIT;
