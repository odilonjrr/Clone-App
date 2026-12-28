-- Campos usados pelo catálogo (catalogo.php). Aplicado automaticamente por inc/migrate.php.
ALTER TABLE products
    ADD COLUMN gender       VARCHAR(10) NULL,
    ADD COLUMN brand        VARCHAR(80) NULL,
    ADD COLUMN scent_family VARCHAR(60) NULL,
    ADD COLUMN wear         VARCHAR(10) NULL;
