<?php
/**
 * King Decants — feed RSS do blog (/feed). Ajuda leitores e buscadores a
 * descobrirem artigos novos.
 */
require __DIR__ . '/inc/bootstrap.php';

header('Content-Type: application/rss+xml; charset=utf-8');
$x = fn($s) => htmlspecialchars((string) $s, ENT_XML1 | ENT_QUOTES, 'UTF-8');
$posts = array_slice(blog_published(200), 0, 30);
usort($posts, fn($a, $b) => strcmp((string) $b['published_at'], (string) $a['published_at']));
echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
echo '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>' . "\n";
echo '<title>' . $x('Blog ' . seo_cfg('seo_site_name')) . '</title>';
echo '<link>' . $x(seo_abs(url(blog_path()))) . '</link>';
echo '<atom:link href="' . $x(seo_abs(url(seo_clean_urls() ? 'feed' : 'feed.php'))) . '" rel="self" type="application/rss+xml"/>';
echo '<description>' . $x('Guias e respostas sobre perfumes e decants.') . '</description><language>pt-BR</language>' . "\n";
foreach ($posts as $p) {
    $link = seo_abs(url(blog_path($p['slug'])));
    echo '<item><title>' . $x($p['title']) . '</title><link>' . $x($link) . '</link><guid isPermaLink="true">' . $x($link) . '</guid>'
        . '<pubDate>' . $x(date(DATE_RSS, strtotime((string) ($p['published_at'] ?: $p['created_at'])))) . '</pubDate>'
        . '<description>' . $x($p['meta_description']) . '</description></item>' . "\n";
}
echo '</channel></rss>' . "\n";
