<?php
/**
 * King Decants — collection.php (página de coleção: /colecao/<slug>)
 * ---------------------------------------------------------------------------
 * Página "especialista" de fundo de funil para cada coleção (ex.: Perfumes
 * florais em decant): H1 próprio, texto de introdução, produtos, perguntas
 * frequentes da coleção e links para os guias do blog relacionados.
 * Textos editáveis em Admin -> Coleções (título SEO, descrição, H1 e introdução).
 * ---------------------------------------------------------------------------
 */
require __DIR__ . '/inc/bootstrap.php';

$slug = clean_string($_GET['slug'] ?? '', 40);
$all = collections();
$col = $all[$slug] ?? null;
if ($col) {
    $st = db()->prepare('SELECT * FROM collections WHERE slug = ?');
    $st->execute([$slug]);
    $row = $st->fetch() ?: [];
}
if (!$col) {
    http_response_code(404);
    $pageTitle = 'Coleção não encontrada — King Decants e Perfumaria';
    seo_page(['noindex' => true]);
    require __DIR__ . '/inc/header.php';
    echo '<section class="mx-auto max-w-xl px-5 py-32 text-center"><p class="eyebrow">404</p><h1 class="mt-4 font-serif text-4xl text-white">Coleção não encontrada</h1><a class="btn-gold mt-8" href="' . e(url('index.php#colecoes')) . '">Ver coleções</a></section>';
    require __DIR__ . '/inc/footer.php';
    exit;
}
// Endereço antigo collection.php?slug= -> URL amigável (301)
if (seo_clean_urls() && str_contains((string) ($_SERVER['REQUEST_URI'] ?? ''), 'collection.php')) {
    header('Location: ' . url(collection_path($slug)), true, 301);
    exit;
}

$stmt = db()->prepare(
    'SELECT p.*, r.rating_avg, COALESCE(r.rating_count, 0) AS rating_count
       FROM products p
       LEFT JOIN (SELECT product_id, AVG(rating) AS rating_avg, COUNT(*) AS rating_count
                    FROM product_reviews WHERE is_visible = 1 GROUP BY product_id) r ON r.product_id = p.id
      WHERE p.is_active = 1 AND p.collection = ? ORDER BY p.sort_order ASC, p.sold_count DESC LIMIT 60'
);
$stmt->execute([$slug]);
$products = $stmt->fetchAll();

$h1 = trim((string) ($row['h1'] ?? '')) ?: 'Perfumes ' . $col['label'] . ' em decant';
$intro = trim((string) ($row['intro'] ?? ''));
$faqs = faqs_for('collection:' . $slug);
// Guias do blog que citam esta coleção (links internos: blog <-> página de conversão)
$guides = array_values(array_filter(blog_published(50), fn($p) => str_contains((string) $p['body'], 'colecao:' . $slug)));

$pageTitle = trim((string) ($row['seo_title'] ?? '')) ?: $h1 . ' | King Decants e Perfumaria';
$metaDescription = trim((string) ($row['meta_description'] ?? '')) ?: ($intro !== '' ? mb_strimwidth(strip_tags($intro), 0, 155, '…') : $h1 . ' na King Decants e Perfumaria. Envio para todo o Brasil.');
seo_page([
    'title' => $pageTitle, 'description' => $metaDescription, 'canonical' => collection_path($slug),
    'image' => $products ? product_image_src((string) $products[0]['image_url']) : null,
    'breadcrumbs' => [['Início', ''], ['Coleções', 'index.php#colecoes'], [$col['label'], collection_path($slug)]],
]);
jsonld_add([
    '@context' => 'https://schema.org', '@type' => 'CollectionPage', 'name' => $h1, 'description' => $metaDescription,
    'url' => seo_abs(url(collection_path($slug))), 'isPartOf' => ['@id' => seo_abs(url('')) . '#site'],
    'mainEntity' => ['@type' => 'ItemList', 'numberOfItems' => count($products),
        'itemListElement' => array_map(fn($i, $p) => ['@type' => 'ListItem', 'position' => $i + 1, 'url' => seo_abs(url(product_path($p))), 'name' => $p['name']],
            array_keys($products), $products)],
]);
seo_faq_schema($faqs);
$activeNav = 'colecoes';
require __DIR__ . '/inc/header.php';
?>

<section class="mx-auto max-w-7xl px-5 py-8 lg:px-8 lg:py-12">
    <nav class="mb-8 text-[11px] uppercase tracking-[0.2em] text-ink-500" aria-label="Breadcrumb">
        <a href="<?= e(url('index.php')) ?>" class="hover:text-gold-300">Início</a>
        <span class="mx-2 text-gold-600">/</span>
        <a href="<?= e(url('index.php#colecoes')) ?>" class="hover:text-gold-300">Coleções</a>
        <span class="mx-2 text-gold-600">/</span>
        <span class="text-ink-300"><?= e($col['label']) ?></span>
    </nav>

    <header class="grid items-center gap-8 md:grid-cols-[auto_1fr]">
        <span class="collection-ring has-art mx-auto !h-28 !w-28 md:mx-0 md:!h-36 md:!w-36">
            <?php if ($colImg = collection_image_url($slug, $col)): ?>
                <img src="<?= e($colImg) ?>" alt="Coleção <?= e($col['label']) ?> de decants de perfume" width="144" height="144">
            <?php else: ?><?= icon($col['icon'], 'h-10 w-10') ?><?php endif; ?>
        </span>
        <div class="text-center md:text-left">
            <p class="eyebrow">Coleção <?= e($col['label']) ?></p>
            <h1 class="mt-3 font-serif text-4xl leading-tight text-white sm:text-5xl"><?= e($h1) ?></h1>
            <?php if ($intro !== ''): ?>
                <div class="mt-5 max-w-3xl space-y-3 leading-relaxed text-ink-300">
                    <?php foreach (preg_split('/\R{2,}/', $intro) as $para): ?><p><?= seo_inline(preg_replace("/\\s+/", " ", trim($para))) ?></p><?php endforeach; ?>
                </div>
            <?php endif; ?>
        </div>
    </header>
</section>

<div class="gold-divider mx-auto max-w-7xl"></div>

<section id="produtos" class="mx-auto max-w-7xl px-5 py-10 lg:px-8">
    <div class="mb-6 flex items-end justify-between gap-4">
        <h2 class="text-sm font-medium uppercase tracking-[0.22em] text-white"><?= count($products) ?> <?= count($products) === 1 ? 'fragrância' : 'fragrâncias' ?> na coleção <?= e($col['label']) ?></h2>
    </div>
    <?php if (!$products): ?>
        <div class="panel px-6 py-16 text-center">
            <p class="font-serif text-2xl text-white">Novas fragrâncias em breve.</p>
            <a href="<?= e(url('index.php#mais-vendidos')) ?>" class="btn-outline mt-6">Ver todos os decants</a>
        </div>
    <?php else: ?>
        <div class="grid gap-5 lg:grid-cols-2">
            <?php foreach ($products as $index => $product): ?>
                <?php include __DIR__ . '/inc/product_card_wide.php'; ?>
            <?php endforeach; ?>
        </div>
    <?php endif; ?>
</section>

<?php if ($guides): ?>
<section class="mx-auto max-w-7xl px-5 pb-6 lg:px-8">
    <h2 class="mb-6 text-sm font-medium uppercase tracking-[0.22em] text-white">Guias para escolher</h2>
    <div class="grid gap-5 md:grid-cols-3">
        <?php foreach (array_slice($guides, 0, 3) as $g): ?>
            <a href="<?= e(url(blog_path($g['slug']))) ?>" class="panel group block p-6 transition-colors hover:border-gold-400/40">
                <p class="eyebrow"><?= e(blog_type_label($g['type'])) ?></p>
                <h3 class="mt-3 font-serif text-2xl leading-snug text-white group-hover:text-gold-200"><?= e($g['title']) ?></h3>
            </a>
        <?php endforeach; ?>
    </div>
</section>
<?php endif; ?>

<?php if ($faqs): ?>
<section class="mx-auto max-w-4xl px-5 pt-14 lg:px-8">
    <?= render_faq_block($faqs, 'Perguntas frequentes sobre a coleção ' . $col['label']) ?>
</section>
<?php endif; ?>

<!-- Outras coleções (links internos) -->
<section class="mx-auto max-w-7xl px-5 pt-16 lg:px-8">
    <h2 class="mb-6 text-sm font-medium uppercase tracking-[0.22em] text-white">Outras coleções</h2>
    <div class="grid grid-cols-3 gap-y-8 sm:grid-cols-5">
        <?php foreach ($all as $oslug => $oc): if ($oslug === $slug) { continue; } ?>
            <a href="<?= e(url(collection_path($oslug))) ?>" class="group flex flex-col items-center gap-3 text-center">
                <span class="collection-ring has-art">
                    <?php if ($oImg = collection_image_url($oslug, $oc)): ?>
                        <img src="<?= e($oImg) ?>" alt="Coleção <?= e($oc['label']) ?>" width="120" height="120" loading="lazy">
                    <?php else: ?><?= icon($oc['icon'], 'h-9 w-9') ?><?php endif; ?>
                </span>
                <span class="text-[15px] text-ink-100 group-hover:text-white"><?= e($oc['label']) ?></span>
            </a>
        <?php endforeach; ?>
    </div>
</section>

<?php require __DIR__ . '/inc/footer.php'; ?>
