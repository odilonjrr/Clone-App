<?php
/**
 * King Decants — faq.php (/perguntas-frequentes)
 * ---------------------------------------------------------------------------
 * Todas as perguntas frequentes da loja numa página só, com dados estruturados
 * FAQPage: fonte direta para respostas do Google e de IAs (ChatGPT, Gemini).
 * Perguntas editáveis em Admin -> Perguntas frequentes.
 * ---------------------------------------------------------------------------
 */
require __DIR__ . '/inc/bootstrap.php';

if (seo_clean_urls() && str_contains((string) ($_SERVER['REQUEST_URI'] ?? ''), 'faq.php')) {
    header('Location: ' . url(faq_path()), true, 301);
    exit;
}

$groups = [
    'Sobre os decants e a loja' => faqs_for('home'),
    'Sobre os produtos'         => faqs_for('product'),
];
foreach (collections() as $slug => $c) {
    if ($f = faqs_for('collection:' . $slug)) {
        $groups['Coleção ' . $c['label']] = $f;
    }
}
$groups = array_filter($groups);
$all = array_merge(...array_values($groups ?: [[]]));

$pageTitle = 'Perguntas frequentes sobre decants de perfume | King Decants e Perfumaria';
seo_page([
    'title' => $pageTitle,
    'description' => 'Respostas sobre decants de perfume: o que é, se é original, quantos borrifos rende, como conservar, entrega e formas de pagamento na King Decants e Perfumaria.',
    'canonical' => faq_path(),
    'breadcrumbs' => [['Início', ''], ['Perguntas frequentes', faq_path()]],
]);
seo_faq_schema($all);
require __DIR__ . '/inc/header.php';
?>

<section class="mx-auto max-w-4xl px-5 py-8 lg:px-8 lg:py-12">
    <nav class="mb-8 text-[11px] uppercase tracking-[0.2em] text-ink-500" aria-label="Breadcrumb">
        <a href="<?= e(url('index.php')) ?>" class="hover:text-gold-300">Início</a>
        <span class="mx-2 text-gold-600">/</span>
        <span class="text-ink-300">Perguntas frequentes</span>
    </nav>
    <p class="eyebrow">Atendimento</p>
    <h1 class="mt-3 font-serif text-4xl leading-tight text-white sm:text-5xl">Perguntas frequentes sobre decants de perfume</h1>
    <p class="mt-5 max-w-2xl leading-relaxed text-ink-300">Tudo o que você precisa saber antes de escolher o seu decant. Não encontrou a sua dúvida? Fale com a gente<?= whatsapp_link() ? ' pelo <a class="text-gold-300 underline underline-offset-4" href="' . e(whatsapp_link()) . '" target="_blank" rel="noopener">WhatsApp</a>' : '' ?>.</p>

    <?php $n = 0; foreach ($groups as $title => $faqs): ?>
        <div class="mt-14"><?= render_faq_block($faqs, $title, 'h2', 'faq-' . ($n++)) ?></div>
    <?php endforeach; ?>

    <div class="panel mt-16 flex flex-col items-center gap-4 p-8 text-center sm:flex-row sm:justify-between sm:text-left">
        <p class="font-serif text-2xl text-white">Pronto para descobrir sua próxima assinatura?</p>
        <a href="<?= e(url('index.php#mais-vendidos')) ?>" class="btn-gold">Ver decants <?= icon('arrow', 'h-4 w-4') ?></a>
    </div>
</section>

<?php require __DIR__ . '/inc/footer.php'; ?>
