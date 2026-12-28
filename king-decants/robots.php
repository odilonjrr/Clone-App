<?php
/**
 * King Decants — robots.txt (gerado na hora, com o endereço do sitemap).
 * Libera o site para buscadores e IAs e bloqueia áreas privadas.
 */
require __DIR__ . '/inc/bootstrap.php';

header('Content-Type: text/plain; charset=utf-8');
$lines = [
    'User-agent: *',
    'Allow: /',
    'Disallow: ' . url('admin/'),
    'Disallow: ' . url('auth/'),
    'Disallow: ' . url('cart.php'),
    'Disallow: ' . url('checkout.php'),
    'Disallow: ' . url('account.php'),
    'Disallow: ' . url('wishlist.php'),
    'Disallow: ' . url('callback.php'),
    'Disallow: ' . url('storage/'),
    'Disallow: ' . url('inc/'),
    'Disallow: ' . url('*?q='),
    '',
    'Sitemap: ' . seo_abs(url(seo_clean_urls() ? 'sitemap.xml' : 'sitemap.php')),
];
echo implode("\n", $lines) . "\n";
