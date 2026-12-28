<?php
/**
 * King Decants — blog.php (/blog)
 * ---------------------------------------------------------------------------
 * Índice do blog organizado por Autoridade Tópica:
 *   Pilar (guia completo) -> Clusters (subtemas) -> Perguntas (dúvidas exatas).
 * Só aparecem artigos publicados (Admin -> Blog).
 * ---------------------------------------------------------------------------
 */
require __DIR__ . '/inc/bootstrap.php';

if (seo_clean_urls() && str_contains((string) ($_SERVER['REQUEST_URI'] ?? ''), 'blog.php')) {
    header('Location: ' . url(blog_path()), true, 301);
    exit;
}

$posts = blog_published(200);
$byId = [];
foreach ($posts as $p) {
    $byId[(int) $p['id']] = $p;
}
$pillars = array_filter($posts, fn($p) => $p['type'] === 'pilar');
$children = [];
$orphans = [];
foreach ($posts as $p) {
    if ($p['type'] === 'pilar') {
        continue;
    }
    if ($p['parent_id'] && isset($byId[(int) $p['parent_id']])) {
        $children[(int) $p['parent_id']][] = $p;
    } else {
        $orphans[] = $p;
    }
}

$pageTitle = 'Blog de perfumes: guias e dicas sobre decants | King Decants e Perfumaria';
seo_page([
    'title' => $pageTitle,
    'description' => 'Guias e respostas sobre perfumes e decants: famílias olfativas, concentrações, rendimento, conservação e como escolher a fragrância certa.',
    'canonical' => blog_path(),
    'noindex' => !$posts,
    'breadcrumbs' => [['Início', ''], ['Blog', blog_path()]],
]);
if ($posts) {
    jsonld_add(['@context' => 'https://schema.org', '@type' => 'Blog', 'name' => 'Blog King Decants e Perfumaria', 'url' => seo_abs(url(blog_path())),
        'publisher' => ['@id' => seo_abs(url('')) . '#loja'],
        'blogPost' => array_map(fn($p) => ['@type' => 'BlogPosting', 'headline' => $p['title'], 'url' => seo_abs(url(blog_path($p['slug'])))], array_slice($posts, 0, 20))]);
}
require __DIR__ . '/inc/header.php';

$card = function (array $p, bool $big = false): string {
    return '<a href="' . e(url(blog_path($p['slug']))) . '" class="panel group block p-6 transition-colors hover:border-gold-400/40' . ($big ? ' lg:p-10' : '') . '">'
        . '<p class="eyebrow">' . e(blog_type_label($p['type'])) . '</p>'
        . '<' . ($big ? 'h2' : 'h3') . ' class="mt-3 font-serif ' . ($big ? 'text-3xl sm:text-4xl' : 'text-2xl') . ' leading-snug text-white group-hover:text-gold-200">' . e($p['title']) . '</' . ($big ? 'h2' : 'h3') . '>'
        . '<p class="mt-3 text-sm leading-relaxed text-ink-400">' . e(mb_strimwidth((string) $p['meta_description'], 0, 170, '…')) . '</p>'
        . '<span class="mt-5 inline-flex items-center gap-1 text-xs uppercase tracking-[0.2em] text-gold-400">Ler ' . icon('chevron', 'h-4 w-4') . '</span></a>';
};
?>

<section class="mx-auto max-w-7xl px-5 py-8 lg:px-8 lg:py-12">
    <nav class="mb-8 text-[11px] uppercase tracking-[0.2em] text-ink-500" aria-label="Breadcrumb">
        <a href="<?= e(url('index.php')) ?>" class="hover:text-gold-300">Início</a>
        <span class="mx-2 text-gold-600">/</span>
        <span class="text-ink-300">Blog</span>
    </nav>
    <p class="eyebrow">Guia de perfumes</p>
    <h1 class="mt-3 font-serif text-4xl leading-tight text-white sm:text-5xl">Blog King Decants e Perfumaria: guias sobre perfumes e decants</h1>
    <p class="mt-5 max-w-2xl leading-relaxed text-ink-300">Aprenda a escolher, usar e conservar suas fragrâncias, com respostas diretas para as dúvidas mais comuns.</p>

    <?php if (!$posts): ?>
        <div class="panel mt-12 px-6 py-16 text-center"><p class="font-serif text-2xl text-white">Novos guias em breve.</p></div>
    <?php endif; ?>

    <?php foreach ($pillars as $pl): ?>
        <div class="mt-14 space-y-5">
            <?= $card($pl, true) ?>
            <?php if (!empty($children[(int) $pl['id']])): ?>
                <div class="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                    <?php foreach ($children[(int) $pl['id']] as $ch): ?><?= $card($ch) ?><?php endforeach; ?>
                </div>
            <?php endif; ?>
        </div>
    <?php endforeach; ?>

    <?php if ($orphans): ?>
        <h2 class="mt-16 text-sm font-medium uppercase tracking-[0.22em] text-white">Mais artigos</h2>
        <div class="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            <?php foreach ($orphans as $op): ?><?= $card($op) ?><?php endforeach; ?>
        </div>
    <?php endif; ?>
</section>

<?php require __DIR__ . '/inc/footer.php'; ?>
