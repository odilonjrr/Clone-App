<?php
/**
 * King Decants — sitemap.xml (gerado na hora)
 * Lista as páginas públicas para Google e Bing: início, perguntas frequentes,
 * blog e artigos publicados, coleções e perfumes ativos (com imagem).
 * Envie https://SEU-DOMINIO/sitemap.xml no Google Search Console e no Bing Webmaster Tools.
 */
require __DIR__ . '/inc/bootstrap.php';

header('Content-Type: application/xml; charset=utf-8');
header('X-Robots-Tag: noindex');

$items = []; // [path, lastmod|null, image|null]
$items[] = ['', null, null];
$items[] = [faq_path(), null, null];
$posts = blog_published(1000);
if ($posts) {
    $items[] = [blog_path(), date('Y-m-d', strtotime((string) ($posts[0]['updated_at'] ?: $posts[0]['published_at']))), null];
    foreach ($posts as $p) {
        $items[] = [blog_path($p['slug']), date('Y-m-d', strtotime((string) ($p['updated_at'] ?: $p['published_at'] ?: $p['created_at']))),
            $p['cover_image'] ? product_image_src($p['cover_image']) : null];
    }
}
$items[] = ['catalogo.php', null, null];
foreach (collections() as $slug => $c) {
    $items[] = [collection_path($slug), null, null];
}
$rows = db()->query('SELECT id, slug, name, image_url, updated_at, created_at FROM products WHERE is_active = 1 ORDER BY id')->fetchAll();
foreach ($rows as $p) {
    $items[] = [product_path($p), date('Y-m-d', strtotime((string) ($p['updated_at'] ?: $p['created_at']))),
        $p['image_url'] ? product_image_src((string) $p['image_url']) : null];
}

$x = fn($s) => htmlspecialchars((string) $s, ENT_XML1 | ENT_QUOTES, 'UTF-8');
echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">' . "\n";
foreach ($items as [$path, $lastmod, $img]) {
    echo '  <url><loc>' . $x(seo_abs(url($path))) . '</loc>';
    if ($lastmod) {
        echo '<lastmod>' . $x($lastmod) . '</lastmod>';
    }
    if ($img) {
        echo '<image:image><image:loc>' . $x(seo_abs($img)) . '</image:loc></image:image>';
    }
    echo "</url>\n";
}
echo "</urlset>\n";
