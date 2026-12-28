<?php
/**
 * King Decants — inc/migrate.php
 * ---------------------------------------------------------------------------
 * Atualização AUTOMÁTICA do banco de dados.
 *
 * Ao enviar uma versão nova do site, as tabelas/colunas que faltarem são
 * criadas sozinhas na primeira visita — não é preciso importar os arquivos de
 * migrations/ no phpMyAdmin (eles continuam lá como documentação/alternativa).
 *
 * Seguro para rodar várias vezes (idempotente): cada passo verifica antes se a
 * coluna/tabela já existe. Funciona em MySQL 5.7+/8 e MariaDB.
 *
 * Desempenho: depois de aplicar, grava storage/schema-version.txt e as
 * próximas requisições só leem esse arquivo (nenhuma consulta extra).
 * Requisito: o usuário do banco precisa de permissão ALTER/CREATE (padrão na
 * Hostinger e no cPanel para o usuário do próprio banco).
 * ---------------------------------------------------------------------------
 */

const KD_SCHEMA_VERSION = 13;

function kd_schema_marker(): string
{
    return dirname(__DIR__) . '/storage/schema-version.txt';
}

/** Chamada pelo bootstrap. Não faz nada se o banco já estiver na versão atual. */
function kd_ensure_schema(): void
{
    $marker = kd_schema_marker();
    if (is_file($marker) && (int) trim((string) @file_get_contents($marker)) >= KD_SCHEMA_VERSION) {
        return;
    }

    $pdo = db();
    $hasColumn = function (string $table, string $column) use ($pdo): bool {
        $st = $pdo->prepare('SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?');
        $st->execute([$table, $column]);
        return (int) $st->fetchColumn() > 0;
    };

    // ---------------- Versão 1: página de produto (migrations/001_pagina_produto.sql)
    $newColumns = [
        'concentration'     => "VARCHAR(60) NULL AFTER tagline",
        'notes_top'         => "VARCHAR(255) NULL AFTER description",
        'notes_heart'       => "VARCHAR(255) NULL AFTER notes_top",
        'notes_base'        => "VARCHAR(255) NULL AFTER notes_heart",
        'notes_top_image'   => "VARCHAR(500) NULL AFTER notes_base",
        'notes_heart_image' => "VARCHAR(500) NULL AFTER notes_top_image",
        'notes_base_image'  => "VARCHAR(500) NULL AFTER notes_heart_image",
    ];
    $addedConcentration = false;
    foreach ($newColumns as $col => $def) {
        if (!$hasColumn('products', $col)) {
            $pdo->exec("ALTER TABLE products ADD COLUMN {$col} {$def}");
            $addedConcentration = $addedConcentration || $col === 'concentration';
        }
    }

    $pdo->exec("CREATE TABLE IF NOT EXISTS product_images (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        product_id INT UNSIGNED NOT NULL,
        image_url VARCHAR(500) NOT NULL,
        sort_order INT NOT NULL DEFAULT 0,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        KEY idx_product_images_product (product_id, sort_order),
        CONSTRAINT fk_product_images_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    $pdo->exec("CREATE TABLE IF NOT EXISTS product_reviews (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        product_id INT UNSIGNED NOT NULL,
        user_id INT UNSIGNED NOT NULL,
        rating TINYINT UNSIGNED NOT NULL,
        comment VARCHAR(1000) NULL,
        is_visible TINYINT(1) NOT NULL DEFAULT 1,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_review_user_product (user_id, product_id),
        KEY idx_reviews_product (product_id, is_visible),
        CONSTRAINT fk_reviews_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
        CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    $pdo->exec("CREATE TABLE IF NOT EXISTS wishlists (
        user_id INT UNSIGNED NOT NULL,
        product_id INT UNSIGNED NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (user_id, product_id),
        CONSTRAINT fk_wishlist_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_wishlist_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    // Conteúdo de exemplo da pirâmide para os 4 produtos iniciais — só na primeira vez.
    if ($addedConcentration) {
        $seed = [
            'KD-BAS-005' => ['Eau de Toilette', 'Bergamota, Limão siciliano', 'Lavanda, Neroli', 'Almíscar branco, Cedro'],
            'KD-INT-010' => ['Eau de Parfum', 'Pera, Mandarina', 'Rosa, Jasmim, Peônia', 'Baunilha, Almíscar'],
            'KD-AVC-010' => ['Eau de Parfum', 'Bergamota, Pimenta-preta', 'Rosa, Patchouli, Açafrão', 'Oud, Âmbar, Baunilha'],
            'KD-SIG-015' => ['Extrait de Parfum', 'Cardamomo, Toranja', 'Íris, Couro', 'Âmbar cinzento, Sândalo, Fava-tonka'],
        ];
        $upd = $pdo->prepare('UPDATE products SET concentration = COALESCE(concentration, ?), notes_top = COALESCE(notes_top, ?),
                              notes_heart = COALESCE(notes_heart, ?), notes_base = COALESCE(notes_base, ?) WHERE sku = ?');
        foreach ($seed as $sku => $v) {
            $upd->execute([...$v, $sku]);
        }
    }

    // ---------------- Versão 2: endereços do cliente (migrations/002_conta_cliente.sql)
    $pdo->exec("CREATE TABLE IF NOT EXISTS user_addresses (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id INT UNSIGNED NOT NULL,
        label VARCHAR(40) NOT NULL DEFAULT 'Casa',
        recipient VARCHAR(150) NOT NULL,
        cep CHAR(8) NOT NULL,
        street VARCHAR(180) NOT NULL,
        number VARCHAR(20) NOT NULL,
        complement VARCHAR(120) NULL,
        district VARCHAR(120) NOT NULL,
        city VARCHAR(120) NOT NULL,
        state CHAR(2) NOT NULL,
        is_default TINYINT(1) NOT NULL DEFAULT 0,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
        KEY idx_addresses_user (user_id, is_default),
        CONSTRAINT fk_addresses_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    // ---------------- Versão 3: configurações da loja (banner da home etc.)
    $pdo->exec("CREATE TABLE IF NOT EXISTS settings (
        setting_key VARCHAR(60) NOT NULL PRIMARY KEY,
        setting_value TEXT NULL,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    // ---------------- Versão 4: InfinitePay (provedor no pedido, recibo e slug do pagamento)
    if (!$hasColumn('orders', 'payment_provider')) {
        $pdo->exec("ALTER TABLE orders ADD COLUMN payment_provider VARCHAR(20) NOT NULL DEFAULT 'mercadopago' AFTER payment_method");
    }
    $pdo->exec("ALTER TABLE orders MODIFY payment_method ENUM('pix','card','infinitepay') NOT NULL DEFAULT 'card'");
    if (!$hasColumn('payments', 'receipt_url')) {
        $pdo->exec("ALTER TABLE payments ADD COLUMN receipt_url VARCHAR(500) NULL AFTER pix_expires_at");
    }
    if (!$hasColumn('payments', 'external_slug')) {
        $pdo->exec("ALTER TABLE payments ADD COLUMN external_slug VARCHAR(80) NULL AFTER mp_payment_id");
    }

    // ---------------- Versão 5: variações de tamanho (5 ml, 10 ml...)
    $pdo->exec("CREATE TABLE IF NOT EXISTS product_variants (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        product_id INT UNSIGNED NOT NULL,
        label VARCHAR(40) NOT NULL,
        volume_ml SMALLINT UNSIGNED NULL,
        sku VARCHAR(40) NOT NULL,
        price DECIMAL(10,2) NOT NULL,
        stock INT NOT NULL DEFAULT 0,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        sort_order INT NOT NULL DEFAULT 0,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_variant_sku (sku),
        KEY idx_variants_product (product_id, is_active, sort_order),
        CONSTRAINT fk_variants_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    if (!$hasColumn('cart_items', 'variant_id')) {
        // A sacola passa a identificar o item por produto + tamanho.
        $pdo->exec('ALTER TABLE cart_items ADD COLUMN variant_id INT UNSIGNED NOT NULL DEFAULT 0 AFTER product_id,
                    DROP PRIMARY KEY, ADD PRIMARY KEY (user_id, product_id, variant_id)');
    }
    if (!$hasColumn('order_items', 'variant_id')) {
        $pdo->exec('ALTER TABLE order_items ADD COLUMN variant_id INT UNSIGNED NULL AFTER product_id,
                    ADD COLUMN variant_label VARCHAR(40) NULL AFTER name');
    }

    // ---------------- Versão 6: cupons de desconto + desconto no pedido
    $pdo->exec("CREATE TABLE IF NOT EXISTS coupons (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        code VARCHAR(30) NOT NULL,
        type ENUM('percent','fixed') NOT NULL DEFAULT 'percent',
        value DECIMAL(10,2) NOT NULL,
        min_subtotal DECIMAL(10,2) NULL,
        max_uses INT UNSIGNED NULL,
        used_count INT UNSIGNED NOT NULL DEFAULT 0,
        starts_at DATETIME NULL,
        expires_at DATETIME NULL,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_coupons_code (code)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    if (!$hasColumn('orders', 'discount')) {
        $pdo->exec('ALTER TABLE orders ADD COLUMN discount DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER subtotal,
                    ADD COLUMN coupon_code VARCHAR(30) NULL AFTER discount');
    }

    // ---------------- Versão 7: SuperFrete (serviço de entrega escolhido + etiqueta)
    if (!$hasColumn('orders', 'shipping_service_id')) {
        $pdo->exec('ALTER TABLE orders
            ADD COLUMN shipping_service_id INT NULL AFTER shipping,
            ADD COLUMN shipping_service VARCHAR(60) NULL AFTER shipping_service_id,
            ADD COLUMN shipping_package VARCHAR(255) NULL AFTER shipping_service,
            ADD COLUMN sf_order_id VARCHAR(40) NULL,
            ADD COLUMN sf_status VARCHAR(20) NULL,
            ADD COLUMN sf_price DECIMAL(10,2) NULL,
            ADD COLUMN sf_label_url VARCHAR(500) NULL,
            ADD INDEX idx_orders_sf (sf_order_id)');
    }

    // ---------------- Versão 8: estoque da loja parceira (link + última leitura)
    if (!$hasColumn('products', 'partner_url')) {
        $pdo->exec('ALTER TABLE products
            ADD COLUMN partner_url VARCHAR(500) NULL,
            ADD COLUMN partner_variant VARCHAR(100) NULL,
            ADD COLUMN partner_status VARCHAR(12) NULL,
            ADD COLUMN partner_checked_at DATETIME NULL,
            ADD COLUMN partner_price DECIMAL(10,2) NULL');
    }

    // ---------------- Versão 9: coleções editáveis no admin
    $pdo->exec("CREATE TABLE IF NOT EXISTS collections (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        slug VARCHAR(30) NOT NULL,
        label VARCHAR(60) NOT NULL,
        icon VARCHAR(20) NOT NULL DEFAULT 'crown',
        image VARCHAR(255) NULL,
        sort_order INT NOT NULL DEFAULT 0,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_collections_slug (slug)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    if ((int) $pdo->query('SELECT COUNT(*) FROM collections')->fetchColumn() === 0) {
        $ins = $pdo->prepare('INSERT INTO collections (slug, label, icon, sort_order) VALUES (?, ?, ?, ?)');
        $n = 0;
        foreach (collections_default() as $slug => $c) {
            $ins->execute([$slug, $c['label'], $c['icon'], $n++]);
        }
    }

    // ---------------- Versão 10: tipo do produto (decant envasado x perfume inteiro original)
    if (!$hasColumn('products', 'is_decant')) {
        $pdo->exec('ALTER TABLE products ADD COLUMN is_decant TINYINT(1) NOT NULL DEFAULT 1');
    }

    // ---------------- Versão 11: SEO e GEO (perguntas frequentes, blog, campos de SEO)
    $pdo->exec("CREATE TABLE IF NOT EXISTS faqs (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        scope VARCHAR(60) NOT NULL DEFAULT 'home',
        question VARCHAR(255) NOT NULL,
        answer TEXT NOT NULL,
        sort_order INT NOT NULL DEFAULT 0,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        KEY idx_faqs_scope (scope, is_active, sort_order)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    $pdo->exec("CREATE TABLE IF NOT EXISTS blog_posts (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        slug VARCHAR(160) NOT NULL,
        type ENUM('pilar','cluster','pergunta') NOT NULL DEFAULT 'cluster',
        parent_id INT UNSIGNED NULL,
        title VARCHAR(200) NOT NULL,
        seo_title VARCHAR(200) NULL,
        meta_description VARCHAR(320) NULL,
        takeaways TEXT NULL,
        body MEDIUMTEXT NULL,
        steps TEXT NULL,
        cover_image VARCHAR(255) NULL,
        cover_alt VARCHAR(200) NULL,
        product_ids VARCHAR(255) NULL,
        status ENUM('draft','published') NOT NULL DEFAULT 'draft',
        published_at DATETIME NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_blog_slug (slug),
        KEY idx_blog_status (status, published_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    foreach (['seo_title' => 'VARCHAR(200) NULL', 'meta_description' => 'VARCHAR(320) NULL', 'h1' => 'VARCHAR(200) NULL', 'intro' => 'TEXT NULL'] as $col => $def) {
        if (!$hasColumn('collections', $col)) {
            $pdo->exec("ALTER TABLE collections ADD COLUMN {$col} {$def}");
        }
    }
    foreach (['seo_title' => 'VARCHAR(200) NULL', 'meta_description' => 'VARCHAR(320) NULL'] as $col => $def) {
        if (!$hasColumn('products', $col)) {
            $pdo->exec("ALTER TABLE products ADD COLUMN {$col} {$def}");
        }
    }
    require_once __DIR__ . '/seo_seed.php';
    if ((int) $pdo->query('SELECT COUNT(*) FROM faqs')->fetchColumn() === 0) {
        $ins = $pdo->prepare('INSERT INTO faqs (scope, question, answer, sort_order) VALUES (?, ?, ?, ?)');
        foreach (seo_seed_faqs() as $i => [$scope, $q, $a]) {
            $ins->execute([$scope, $q, $a, $i]);
        }
    }
    $upc = $pdo->prepare("UPDATE collections SET seo_title = COALESCE(seo_title, ?), meta_description = COALESCE(meta_description, ?),
                          h1 = COALESCE(h1, ?), intro = COALESCE(intro, ?) WHERE slug = ?");
    foreach (seo_seed_collections() as $slug => [$t, $m, $h, $intro]) {
        $upc->execute([$t, $m, $h, $intro, $slug]);
    }
    if ((int) $pdo->query('SELECT COUNT(*) FROM blog_posts')->fetchColumn() === 0) {
        $ins = $pdo->prepare('INSERT INTO blog_posts (slug, type, parent_id, title, meta_description, takeaways, body, steps, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, \'draft\')');
        $faqIns = $pdo->prepare('INSERT INTO faqs (scope, question, answer, sort_order) VALUES (?, ?, ?, ?)');
        $ids = [];
        foreach (seo_seed_posts() as $p) {
            $ins->execute([$p['slug'], $p['type'], $p['parent'] ? ($ids[$p['parent']] ?? null) : null, $p['title'], $p['meta'], $p['takeaways'], $p['body'], $p['steps'] ?: null]);
            $ids[$p['slug']] = (int) $pdo->lastInsertId();
            foreach ($p['faq'] as $i => [$q, $a]) {
                $faqIns->execute(['post:' . $ids[$p['slug']], $q, $a, $i]);
            }
        }
    }

    // v12 — rebranding: "King Decants" -> "King Decants e Perfumaria" nos textos
    // gravados (coleções, artigos e perguntas). Idempotente: o nome completo
    // é protegido antes da troca para não virar "e Perfumaria e Perfumaria".
    $brand = fn(string $col) => "REPLACE(REPLACE(REPLACE({$col}, 'King Decants e Perfumaria', '{{KDP}}'), 'King Decants', 'King Decants e Perfumaria'), '{{KDP}}', 'King Decants e Perfumaria')";
    $brandCols = [
        'collections' => ['seo_title', 'meta_description', 'h1', 'intro'],
        'blog_posts'  => ['title', 'seo_title', 'meta_description', 'takeaways', 'body', 'steps', 'cover_alt'],
        'faqs'        => ['question', 'answer'],
    ];
    foreach ($brandCols as $table => $cols) {
        $set = implode(', ', array_map(fn($c) => "{$c} = " . $brand($c), $cols));
        $where = implode(' OR ', array_map(fn($c) => "{$c} LIKE '%King Decants%'", $cols));
        $pdo->exec("UPDATE {$table} SET {$set} WHERE {$where}");
    }
    // Configurações que ainda estão com o texto padrão antigo
    $oldDefaults = [
        'seo_home_title' => ['King Decants - Decants de Perfumes Importados | Luxo em cada gota', 'King Decants e Perfumaria - Decants de Perfumes Importados'],
        'sf_from_name'   => ['Loja King Decants', 'King Decants e Perfumaria'],
    ];
    $upSet = $pdo->prepare('UPDATE settings SET setting_value = ? WHERE setting_key = ? AND setting_value = ?');
    foreach ($oldDefaults as $key => [$old, $new]) {
        $upSet->execute([$new, $key, $old]);
    }

    // ---------------- Versão 13: campos do catálogo (migrations/003_catalogo.sql)
    foreach (['gender' => 'VARCHAR(10)', 'brand' => 'VARCHAR(80)', 'scent_family' => 'VARCHAR(60)', 'wear' => 'VARCHAR(10)'] as $col => $def) {
        if (!$hasColumn('products', $col)) {
            $pdo->exec("ALTER TABLE products ADD COLUMN {$col} {$def} NULL");
        }
    }

    @file_put_contents($marker, (string) KD_SCHEMA_VERSION, LOCK_EX);
    app_log('migrate', 'Banco atualizado para a versão ' . KD_SCHEMA_VERSION);
}
