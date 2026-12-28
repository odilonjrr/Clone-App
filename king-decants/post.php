<?php
/**
 * King Decants — post.php (/blog/<slug>)
 * ---------------------------------------------------------------------------
 * Artigo do blog no formato "otimizado para citações de IA":
 *   breadcrumbs -> H1 -> resumo rápido (key takeaways) -> imagem com ALT ->
 *   índice clicável (H2/H3) -> corpo -> passo a passo (HowTo) -> perguntas
 *   frequentes -> chamada para compra (produtos/coleções) -> artigos relacionados.
 * Dados estruturados: BlogPosting, BreadcrumbList, HowTo e FAQPage.
 * Rascunhos podem ser vistos pelo admin com o link de pré-visualização.
 * ---------------------------------------------------------------------------
 */
require __DIR__ . '/inc/bootstrap.php';

$slug = clean_string($_GET['slug'] ?? '', 160);
$previewKey = (string) ($_GET['preview'] ?? '');
$post = blog_post_by_slug($slug, true);
$isPreview = $post && $post['status'] !== 'published' && $previewKey !== '' && hash_equals(blog_preview_token($post['slug']), $previewKey);
if (!$post || ($post['status'] !== 'published' && !$isPreview)) {
    http_response_code(404);
    $pageTitle = 'Artigo não encontrado — King Decants e Perfumaria';
    seo_page(['noindex' => true]);
    require __DIR__ . '/inc/header.php';
    echo '<section class="mx-auto max-w-xl px-5 py-32 text-center"><p class="eyebrow">404</p><h1 class="mt-4 font-serif text-4xl text-white">Artigo não encontrado</h1><a class="btn-gold mt-8" href="' . e(url(blog_path())) . '">Ver o blog</a></section>';
    require __DIR__ . '/inc/footer.php';
    exit;
}
if (!$isPreview && seo_clean_urls() && str_contains((string) ($_SERVER['REQUEST_URI'] ?? ''), 'post.php')) {
    header('Location: ' . url(blog_path($post['slug'])), true, 301);
    exit;
}

$parent = null;
if ($post['parent_id']) {
    $st = db()->prepare("SELECT * FROM blog_posts WHERE id = ? AND status = 'published'");
    $st->execute([$post['parent_id']]);
    $parent = $st->fetch() ?: null;
}
$steps = seo_lines($post['steps']);
$stepsHtml = '';
if ($steps) {
    $stepsHtml = '<ol class="kd-steps">';
    foreach ($steps as $i => $stp) {
        $stepsHtml .= '<li id="passo-' . ($i + 1) . '"><span class="kd-step-n">' . ($i + 1) . '</span><span>' . seo_inline($stp) . '</span></li>';
    }
    $stepsHtml .= '</ol>';
}
$hasStepsMarker = str_contains((string) $post['body'], '[[passo-a-passo]]');
[$bodyHtml, $toc] = seo_markdown((string) $post['body'], $stepsHtml);
if ($steps && !$hasStepsMarker) {
    $bodyHtml .= '<h2 id="passo-a-passo" class="scroll-mt-28">Passo a passo</h2>' . $stepsHtml;
    $toc[] = [2, 'passo-a-passo', 'Passo a passo'];
}
$takeaways = seo_lines($post['takeaways']);
$faqs = faqs_for('post:' . $post['id']);
if ($faqs) {
    $toc[] = [2, 'perguntas-frequentes', 'Perguntas frequentes'];
}
$words = str_word_count(strip_tags($bodyHtml . ' ' . implode(' ', $takeaways)), 0, 'áàâãéêíóôõúçÁÀÂÃÉÊÍÓÔÕÚÇ');
$readMin = max(1, (int) round($words / 200));

// Produtos citados (chamada para compra) e artigos relacionados (mesmo pilar)
$products = [];
$ids = array_filter(array_map('intval', explode(',', (string) $post['product_ids'])));
if ($ids) {
    $pq = db()->prepare('SELECT p.*, NULL AS rating_avg, 0 AS rating_count FROM products p WHERE p.is_active = 1 AND p.id IN (' . implode(',', array_fill(0, count($ids), '?')) . ') LIMIT 4');
    $pq->execute(array_values($ids));
    $products = $pq->fetchAll();
}
if (!$products) {
    $products = db()->query('SELECT p.*, NULL AS rating_avg, 0 AS rating_count FROM products p WHERE p.is_active = 1 ORDER BY p.sold_count DESC LIMIT 2')->fetchAll();
}
$rootId = (int) ($post['type'] === 'pilar' ? $post['id'] : ($post['parent_id'] ?: 0));
$rel = db()->prepare("SELECT * FROM blog_posts WHERE status = 'published' AND id <> ? AND (id = ? OR parent_id = ?) ORDER BY FIELD(type,'pilar','cluster','pergunta'), id LIMIT 4");
$rel->execute([$post['id'], $rootId, $rootId]);
$related = $rel->fetchAll();

$coverSrc = $post['cover_image'] ? product_image_src($post['cover_image']) : null;
$crumbs = [['Início', ''], ['Blog', blog_path()]];
if ($parent) {
    $crumbs[] = [$parent['title'], blog_path($parent['slug'])];
}
$crumbs[] = [$post['title'], blog_path($post['slug'])];
$pageTitle = trim((string) $post['seo_title']) ?: $post['title'] . ' | King Decants e Perfumaria';
seo_page([
    'title' => $pageTitle,
    'description' => $post['meta_description'] ?: ($takeaways[0] ?? $post['title']),
    'canonical' => blog_path($post['slug']),
    'image' => $coverSrc,
    'type' => 'article',
    'noindex' => $isPreview,
    'breadcrumbs' => $crumbs,
]);
$published = $post['published_at'] ?: $post['created_at'];
jsonld_add(array_filter([
    '@context' => 'https://schema.org', '@type' => 'BlogPosting',
    'headline' => $post['title'], 'description' => $post['meta_description'] ?: null,
    'datePublished' => date('c', strtotime((string) $published)), 'dateModified' => date('c', strtotime((string) ($post['updated_at'] ?: $published))),
    'inLanguage' => 'pt-BR', 'wordCount' => $words,
    'image' => $coverSrc ? seo_abs($coverSrc) : seo_abs(url('assets/img/logo-king-decants.png')),
    'author' => ['@type' => 'Organization', 'name' => seo_cfg('seo_site_name'), 'url' => seo_abs(url(''))],
    'publisher' => ['@id' => seo_abs(url('')) . '#loja'],
    'mainEntityOfPage' => seo_abs(url(blog_path($post['slug']))),
    'abstract' => $takeaways ? implode(' ', $takeaways) : null,
]));
if ($steps) {
    jsonld_add(['@context' => 'https://schema.org', '@type' => 'HowTo', 'name' => $post['title'],
        'step' => array_map(fn($i, $t) => ['@type' => 'HowToStep', 'position' => $i + 1, 'name' => strip_tags($t), 'text' => strip_tags($t),
            'url' => seo_abs(url(blog_path($post['slug']))) . '#passo-' . ($i + 1)], array_keys($steps), $steps)]);
}
seo_faq_schema($faqs);
require __DIR__ . '/inc/header.php';
?>

<article class="mx-auto max-w-3xl px-5 py-8 lg:py-12">
    <?php if ($isPreview): ?>
        <div class="alert alert-error mb-6">Pré-visualização de rascunho: este artigo ainda não está publicado.</div>
    <?php endif; ?>
    <nav class="mb-8 text-[11px] uppercase tracking-[0.2em] text-ink-500" aria-label="Breadcrumb">
        <?php foreach ($crumbs as $i => [$name, $path]): ?>
            <?php if ($i === count($crumbs) - 1): ?>
                <span class="text-ink-300"><?= e(mb_strimwidth($name, 0, 60, '…')) ?></span>
            <?php else: ?>
                <a href="<?= e(url($path)) ?>" class="hover:text-gold-300"><?= e($name) ?></a><span class="mx-2 text-gold-600">/</span>
            <?php endif; ?>
        <?php endforeach; ?>
    </nav>

    <p class="eyebrow"><?= e(blog_type_label($post['type'])) ?></p>
    <h1 class="mt-3 font-serif text-4xl leading-tight text-white sm:text-5xl"><?= e($post['title']) ?></h1>
    <p class="mt-4 text-xs uppercase tracking-[0.18em] text-ink-500">
        Atualizado em <time datetime="<?= e(date('Y-m-d', strtotime((string) ($post['updated_at'] ?: $published)))) ?>"><?= e(date_br((string) ($post['updated_at'] ?: $published), false)) ?></time> · <?= $readMin ?> min de leitura
    </p>

    <?php if ($takeaways): ?>
        <aside class="panel mt-8 p-6" aria-labelledby="resumo">
            <h2 id="resumo" class="text-xs font-medium uppercase tracking-[0.22em] text-gold-300">Resumo rápido</h2>
            <ul class="mt-4 space-y-2.5 text-ink-200">
                <?php foreach ($takeaways as $t): ?>
                    <li class="flex gap-3"><span class="mt-1 text-gold-400"><?= icon('check', 'h-4 w-4') ?></span><span><?= seo_inline($t) ?></span></li>
                <?php endforeach; ?>
            </ul>
        </aside>
    <?php endif; ?>

    <?php if ($coverSrc): ?>
        <figure class="mt-8 overflow-hidden rounded-xl border border-white/10">
            <img src="<?= e($coverSrc) ?>" alt="<?= e($post['cover_alt'] ?: $post['title']) ?>" class="w-full object-cover" loading="lazy">
            <?php if ($post['cover_alt']): ?><figcaption class="px-4 py-2 text-xs text-ink-500"><?= e($post['cover_alt']) ?></figcaption><?php endif; ?>
        </figure>
    <?php endif; ?>

    <?php if (count($toc) > 1): ?>
        <nav class="mt-8 rounded-xl border border-white/10 p-6" aria-label="Índice do artigo">
            <p class="text-xs font-medium uppercase tracking-[0.22em] text-white">Neste artigo</p>
            <ol class="mt-4 space-y-2 text-sm">
                <?php foreach ($toc as [$lvl, $id, $txt]): ?>
                    <li class="<?= $lvl === 3 ? 'pl-5' : '' ?>"><a href="#<?= e($id) ?>" class="text-ink-300 hover:text-gold-300"><?= e(strip_tags($txt)) ?></a></li>
                <?php endforeach; ?>
            </ol>
        </nav>
    <?php endif; ?>

    <div class="kd-prose mt-10"><?= $bodyHtml ?></div>

    <?php if ($faqs): ?>
        <div class="mt-14"><?= render_faq_block($faqs) ?></div>
    <?php endif; ?>

    <!-- Chamada para compra: liga o conteúdo educativo aos produtos -->
    <?php if ($products): ?>
        <section class="mt-16">
            <h2 class="text-sm font-medium uppercase tracking-[0.22em] text-white">Experimente na pele</h2>
            <div class="mt-6 grid gap-5">
                <?php foreach ($products as $index => $product): ?>
                    <?php include __DIR__ . '/inc/product_card_wide.php'; ?>
                <?php endforeach; ?>
            </div>
        </section>
    <?php endif; ?>

    <?php if ($related): ?>
        <section class="mt-16">
            <h2 class="text-sm font-medium uppercase tracking-[0.22em] text-white">Continue lendo</h2>
            <div class="mt-6 grid gap-5 sm:grid-cols-2">
                <?php foreach ($related as $rp): ?>
                    <a href="<?= e(url(blog_path($rp['slug']))) ?>" class="panel group block p-6 transition-colors hover:border-gold-400/40">
                        <p class="eyebrow"><?= e(blog_type_label($rp['type'])) ?></p>
                        <h3 class="mt-3 font-serif text-2xl leading-snug text-white group-hover:text-gold-200"><?= e($rp['title']) ?></h3>
                    </a>
                <?php endforeach; ?>
            </div>
        </section>
    <?php endif; ?>
</article>

<?php require __DIR__ . '/inc/footer.php'; ?>
