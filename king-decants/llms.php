<?php
/**
 * King Decants — llms.txt (gerado na hora)
 * Resumo em texto simples (Markdown) para assistentes de IA (ChatGPT, Gemini,
 * Perplexity, Claude): quem é a loja, coleções, perguntas frequentes, guias e perfumes.
 */
require __DIR__ . '/inc/bootstrap.php';

header('Content-Type: text/plain; charset=utf-8');
$abs = fn($p) => seo_abs(url($p));
$clean = fn($s) => trim(preg_replace('/\s+/', ' ', strip_tags((string) $s)));
$out = [];
$out[] = '# ' . seo_cfg('seo_site_name') . ' - ' . seo_cfg('seo_specialty');
$out[] = '';
$out[] = '> ' . $clean(seo_cfg('seo_home_desc'));
$out[] = '';
$biz = seo_business();
$contact = [];
if (!empty($biz['phone'])) {
    $contact[] = 'WhatsApp: ' . $biz['phone'];
}
if (!empty($biz['email'])) {
    $contact[] = 'E-mail: ' . $biz['email'];
}
if ($contact) {
    $out[] = implode(' | ', $contact);
    $out[] = '';
}
$out[] = '## Páginas principais';
$out[] = '- [Loja](' . $abs('') . ')';
$out[] = '- [Perguntas frequentes](' . $abs(faq_path()) . ')';
$posts = blog_published(200);
if ($posts) {
    $out[] = '- [Blog / guias de perfumes](' . $abs(blog_path()) . ')';
}
$out[] = '';
$out[] = '## Coleções';
foreach (collections() as $slug => $c) {
    $out[] = '- [' . $c['label'] . '](' . $abs(collection_path($slug)) . ')';
}
if ($posts) {
    $out[] = '';
    $out[] = '## Guias';
    foreach ($posts as $p) {
        $out[] = '- [' . $p['title'] . '](' . $abs(blog_path($p['slug'])) . ')' . ($p['meta_description'] ? ': ' . $clean($p['meta_description']) : '');
    }
}
$products = db()->query('SELECT * FROM products WHERE is_active = 1 ORDER BY sold_count DESC, id LIMIT 200')->fetchAll();
if ($products) {
    $out[] = '';
    $out[] = '## Perfumes';
    foreach ($products as $p) {
        $out[] = '- [' . $p['name'] . '](' . $abs(product_path($p)) . '): ' . $clean(strip_tags(product_price_label($p))) . ' — ' . $clean($p['short_description']);
    }
}
$faqs = array_merge(faqs_for('home'), faqs_for('product'));
if ($faqs) {
    $out[] = '';
    $out[] = '## Perguntas frequentes';
    foreach ($faqs as $f) {
        $out[] = '';
        $out[] = '### ' . $clean($f['question']);
        $out[] = $clean(seo_plain($f["answer"]));
    }
}
echo implode("\n", $out) . "\n";
