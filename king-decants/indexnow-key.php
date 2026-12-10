<?php
/**
 * King Decants — arquivo de chave do IndexNow (/<chave>.txt).
 * O Bing confere este arquivo para aceitar os avisos de páginas novas/alteradas.
 */
require __DIR__ . '/inc/bootstrap.php';

$k = (string) ($_GET['k'] ?? '');
if (seo_cfg('seo_indexnow') === '1' && preg_match('/^[a-f0-9]{32}$/', $k) && hash_equals(indexnow_key(), $k)) {
    header('Content-Type: text/plain; charset=utf-8');
    echo $k;
    exit;
}
http_response_code(404);
header('Content-Type: text/plain; charset=utf-8');
echo 'Not found';
