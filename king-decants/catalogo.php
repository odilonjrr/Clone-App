<?php
/**
 * King Decants — catalogo.php (catálogo para o link da bio)
 * ---------------------------------------------------------------------------
 * Página única: capa + uma seção por coleção e gênero. O layout de cada seção
 * depende da quantidade de perfumes:
 *   1     -> destaque (foto grande, notas e quando usar)
 *   2 e 3 -> colunas
 *   4+    -> lista
 * Tudo vem do banco (Admin -> Produtos): fotos, preços por tamanho, notas,
 * gênero, grife, família olfativa e quando usar.
 * ---------------------------------------------------------------------------
 */
require __DIR__ . '/inc/bootstrap.php';

$genders = ['feminino' => 'Femininos', 'masculino' => 'Masculinos', 'unissex' => 'Unissex', '' => ''];

$products = db()->query('SELECT * FROM products WHERE is_active = 1 ORDER BY sort_order, id')->fetchAll();

$sizes = [];
foreach (db()->query('SELECT product_id, volume_ml, label, price, stock FROM product_variants WHERE is_active = 1 ORDER BY sort_order, volume_ml, id')->fetchAll() as $v) {
    $sizes[(int) $v['product_id']][] = $v;
}

// Agrupa por coleção (ordem do admin) e, dentro dela, por gênero.
$collections = collections();
$sections = [];
foreach ($collections as $slug => $c) {
    foreach ($genders as $g => $gLabel) {
        $items = array_values(array_filter($products, fn($p) => $p['collection'] === $slug && (string) ($p['gender'] ?? '') === $g));
        if ($items) {
            $sections[] = ['id' => $slug . ($g !== '' ? '-' . $g : ''), 'title' => $c['label'], 'gender' => $gLabel, 'items' => $items];
        }
    }
}

$productSizes = function (array $p) use ($sizes): array {
    return $sizes[(int) $p['id']] ?? [[
        'label' => $p['volume_ml'] ? (int) $p['volume_ml'] . ' ml' : 'Unidade',
        'price' => $p['price'],
        'stock' => $p['stock'],
    ]];
};

$prices = function (array $p) use ($productSizes): string {
    $html = '<div class="prices">';
    foreach ($productSizes($p) as $s) {
        $out = (int) $s['stock'] <= 0;
        $html .= '<a class="price' . ($out ? ' is-out' : '') . '" href="' . e(url(product_path($p))) . '">'
            . '<span>' . e($s['label']) . '</span><strong>' . e($out ? 'Esgotado' : money($s['price'])) . '</strong></a>';
    }
    return $html . '</div>';
};

$heading = function (array $p): string {
    $brand = trim((string) ($p['brand'] ?? ''));
    return '<p class="num">Nº ' . str_pad((string) (int) $p['id'], 2, '0', STR_PAD_LEFT) . '</p>'
        . '<h3><a href="' . e(url(product_path($p))) . '">' . e($p['name']) . '</a></h3>'
        . ($brand !== '' ? '<p class="brand">' . e($brand) . '</p>' : '')
        . ((int) ($p['is_decant'] ?? 1) === 0 ? '<p class="original">Perfume original inteiro</p>' : '');
};

$family = function (array $p): string {
    $f = trim((string) ($p['scent_family'] ?? ''));
    return $f !== '' ? '<p class="family">' . e($f) . '</p>' : '';
};

$notes = function (array $p): string {
    $rows = '';
    foreach (['Saída' => 'notes_top', 'Corpo' => 'notes_heart', 'Fundo' => 'notes_base'] as $label => $col) {
        $v = trim((string) ($p[$col] ?? ''));
        if ($v !== '') {
            $rows .= '<p><b>' . $label . ':</b> ' . e($v) . '</p>';
        }
    }
    return $rows !== '' ? '<div class="notes"><h4>Principais notas</h4>' . $rows . '</div>' : '';
};

$wear = function (array $p): string {
    $w = (string) ($p['wear'] ?? '');
    if (!in_array($w, ['dia', 'noite', 'ambos'], true)) {
        return '';
    }
    $items = [];
    if ($w !== 'noite') {
        $items[] = '<span>☀ Dia</span>';
    }
    if ($w !== 'dia') {
        $items[] = '<span>☾ Noite</span>';
    }
    return '<div class="wear"><h4>Quando se usa</h4><p>' . implode('<i></i>', $items) . '</p></div>';
};

$photo = fn(array $p): string => '<a class="photo" href="' . e(url(product_path($p))) . '">' . product_img($p) . '</a>';

$logo = '<picture><source srcset="' . e(asset('img/logo-king-decants.webp')) . '" type="image/webp">'
    . '<img class="logo" src="' . e(asset('img/logo-king-decants.png')) . '" alt="King Decants e Perfumaria" width="640" height="129"></picture>';

$wa = whatsapp_link('Olá! Vi o catálogo da King Decants e quero fazer um pedido.');

$reasons = [
    ['Do frasco original', 'Cada decant é envasado a partir do perfume original.'],
    ['Experimente antes', 'Conheça a fragrância sem pagar pelo frasco inteiro.'],
    ['Cabe na bolsa', 'Frascos pequenos para levar no dia a dia e em viagens.'],
    ['Envio para todo o Brasil', 'Pague com PIX ou cartão e receba em casa.'],
];
?>
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <?= seo_head('Catálogo — King Decants e Perfumaria', 'Catálogo de decants de perfumes importados: fragrâncias, notas, tamanhos e preços.') ?>
    <link rel="icon" href="<?= e(url('assets/img/favicon.svg')) ?>" type="image/svg+xml">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,500&family=Inter:wght@300;400;500;600&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="<?= e(asset('css/catalogo.css')) ?>">
</head>
<body>
<main class="catalog">

    <header class="cover">
        <?= $logo ?>
        <img class="cover-art" src="<?= e(asset('img/hero-video-poster.webp')) ?>" alt="" width="1140" height="804">
        <h1>Os grandes nomes da perfumaria <em>em decants</em></h1>
        <p class="lead">com preço mais acessível</p>
        <h2>Por que escolher a King Decants?</h2>
        <ul class="reasons">
            <?php foreach ($reasons as [$t, $d]): ?>
                <li><b><?= e($t) ?></b><span><?= e($d) ?></span></li>
            <?php endforeach; ?>
        </ul>
        <p class="disclaimer">Decant é uma porção do perfume original transferida para um frasco menor. As marcas citadas pertencem aos seus donos; a King Decants não é afiliada a elas.</p>
        <?php if (count($sections) > 1): ?>
            <nav class="index" aria-label="Seções do catálogo">
                <?php foreach ($sections as $s): ?>
                    <a href="#<?= e($s['id']) ?>"><?= e(trim($s['title'] . ' ' . $s['gender'])) ?></a>
                <?php endforeach; ?>
            </nav>
        <?php endif; ?>
    </header>

    <?php if (!$sections): ?>
        <p class="empty">Nenhum perfume disponível no momento.</p>
    <?php endif; ?>

    <?php foreach ($sections as $s): $n = count($s['items']); ?>
        <section id="<?= e($s['id']) ?>">
            <?= $logo ?>
            <h2 class="title"><?= e($s['title']) ?></h2>
            <?php if ($s['gender'] !== ''): ?><p class="gender"><?= e($s['gender']) ?></p><?php endif; ?>

            <?php if ($n === 1): $p = $s['items'][0]; ?>
                <article class="feature">
                    <div class="feature-grid">
                        <?= $photo($p) ?>
                        <div class="feature-info">
                            <?= $heading($p) ?>
                            <?= $family($p) ?>
                            <?= $notes($p) ?>
                            <?= $wear($p) ?>
                            <p class="desc"><?= e($p['short_description']) ?></p>
                        </div>
                    </div>
                    <?= $prices($p) ?>
                </article>
            <?php elseif ($n <= 3): ?>
                <div class="columns columns-<?= $n ?>">
                    <?php foreach ($s['items'] as $p): ?>
                        <article>
                            <?= $heading($p) ?>
                            <?= $family($p) ?>
                            <?= $photo($p) ?>
                            <?= $notes($p) ?>
                            <?= $wear($p) ?>
                            <?= $prices($p) ?>
                        </article>
                    <?php endforeach; ?>
                </div>
            <?php else: ?>
                <div class="list">
                    <?php foreach ($s['items'] as $p): ?>
                        <article>
                            <?= $photo($p) ?>
                            <div class="info">
                                <?= $heading($p) ?>
                                <p class="desc"><?= e($p['short_description']) ?></p>
                            </div>
                            <?= $family($p) ?>
                            <?= $prices($p) ?>
                        </article>
                    <?php endforeach; ?>
                </div>
            <?php endif; ?>
        </section>
    <?php endforeach; ?>

    <footer>
        <?= $logo ?>
        <p><a href="<?= e(url('index.php')) ?>">Ir para a loja</a></p>
    </footer>
</main>

<?php if ($wa): ?>
    <a class="whatsapp" href="<?= e($wa) ?>" target="_blank" rel="noopener">Pedir no WhatsApp</a>
<?php endif; ?>
</body>
</html>
