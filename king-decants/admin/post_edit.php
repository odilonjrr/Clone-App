<?php
/**
 * King Decants — admin/post_edit.php (criar / editar artigo)
 * ---------------------------------------------------------------------------
 * Estrutura "otimizada para IA": H1 (título), resumo rápido, imagem com texto
 * alternativo, corpo com subtítulos (## e ###), passo a passo, perguntas
 * frequentes do artigo e produtos para a chamada de compra.
 * ---------------------------------------------------------------------------
 */
define('KD_ADMIN_AREA', true);
require dirname(__DIR__) . '/inc/bootstrap.php';
require_once dirname(__DIR__) . '/inc/uploads.php';
$admin = require_admin();

$id = int_param($_GET, 'id');
$post = null;
if ($id) {
    $st = db()->prepare('SELECT * FROM blog_posts WHERE id = ?');
    $st->execute([$id]);
    $post = $st->fetch() ?: null;
    if (!$post) {
        flash('error', 'Artigo não encontrado.');
        redirect(url('admin/blog.php'));
    }
}
$errors = [];

/** Pares "P: pergunta / R: resposta" <-> linhas da tabela faqs. */
function post_faq_text(int $postId): string
{
    $out = [];
    foreach (faqs_for('post:' . $postId) as $f) {
        $out[] = 'P: ' . $f['question'] . "\nR: " . $f['answer'];
    }
    return implode("\n\n", $out);
}
function post_faq_parse(string $text): array
{
    $pairs = [];
    foreach (preg_split('/\n\s*\n/', str_replace("\r", '', trim($text))) as $block) {
        if (preg_match('/^\s*P:\s*(.+?)\n\s*R:\s*(.+)$/su', trim($block), $m)) {
            $pairs[] = [mb_substr(trim($m[1]), 0, 255), mb_substr(trim($m[2]), 0, 3000)];
        }
    }
    return $pairs;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && empty($_POST) && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) {
    flash('error', 'O envio excedeu o limite do servidor. Use uma imagem menor.');
    redirect(url('admin/post_edit.php' . ($id ? '?id=' . $id : '')));
}

$nl = fn($k) => trim(str_replace("\r", '', (string) ($_POST[$k] ?? '')));
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_require();
    if (($_POST['action'] ?? '') === 'remove_cover' && $post) {
        db()->prepare('UPDATE blog_posts SET cover_image = NULL WHERE id = ?')->execute([$id]);
        product_image_delete($post['cover_image']);
        redirect(url('admin/post_edit.php?id=' . $id));
    }
    $in = [
        'title' => clean_string($_POST['title'] ?? '', 200),
        'slug' => slugify(clean_string($_POST['slug'] ?? '', 160)),
        'type' => in_array($_POST['type'] ?? '', ['pilar', 'cluster', 'pergunta'], true) ? $_POST['type'] : 'cluster',
        'parent_id' => int_param($_POST, 'parent_id') ?: null,
        'seo_title' => clean_string($_POST['seo_title'] ?? '', 70),
        'meta_description' => clean_string($_POST['meta_description'] ?? '', 170),
        'takeaways' => mb_substr($nl('takeaways'), 0, 2000),
        'body' => mb_substr($nl('body'), 0, 60000),
        'steps' => mb_substr($nl('steps'), 0, 4000),
        'cover_alt' => clean_string($_POST['cover_alt'] ?? '', 200),
        'product_ids' => implode(',', array_slice(array_unique(array_filter(array_map('intval', (array) ($_POST['product_ids'] ?? [])))), 0, 4)),
        'status' => isset($_POST['publish']) ? 'published' : 'draft',
    ];
    if ($in['slug'] === '') {
        $in['slug'] = slugify($in['title']);
    }
    $in['slug'] = substr($in['slug'], 0, 160);
    if ($in['type'] === 'pilar' || $in['parent_id'] === $id) {
        $in['parent_id'] = null;
    }
    if (mb_strlen($in['title']) < 5) {
        $errors['title'] = 'Escreva o título (H1) do artigo.';
    }
    if ($in['slug'] === '') {
        $errors['slug'] = 'Endereço inválido.';
    } else {
        $dup = db()->prepare('SELECT COUNT(*) FROM blog_posts WHERE slug = ? AND id <> ?');
        $dup->execute([$in['slug'], $id]);
        if ((int) $dup->fetchColumn() > 0) {
            $errors['slug'] = 'Já existe um artigo com esse endereço.';
        }
    }
    if (mb_strlen($in['body']) < 50) {
        $errors['body'] = 'Escreva o texto do artigo.';
    }
    $cover = null;
    if (!$errors) {
        try {
            $cover = product_image_upload($_FILES['cover'] ?? null, 600);
        } catch (RuntimeException $e) {
            $errors['cover'] = $e->getMessage();
        }
    }
    if (!$errors) {
        $publishedAt = $in['status'] === 'published' ? ($post['published_at'] ?? null ?: date('Y-m-d H:i:s')) : ($post['published_at'] ?? null);
        $cols = ['title', 'slug', 'type', 'parent_id', 'seo_title', 'meta_description', 'takeaways', 'body', 'steps', 'cover_alt', 'product_ids', 'status'];
        $vals = array_map(fn($c) => $in[$c] === '' ? null : $in[$c], $cols);
        $vals[array_search('title', $cols)] = $in['title'];
        $vals[array_search('body', $cols)] = $in['body'];
        $cols[] = 'published_at';
        $vals[] = $publishedAt;
        if ($cover) {
            $cols[] = 'cover_image';
            $vals[] = $cover;
        }
        if ($post) {
            db()->prepare('UPDATE blog_posts SET ' . implode(', ', array_map(fn($c) => "$c = ?", $cols)) . ' WHERE id = ?')->execute([...$vals, $id]);
            if ($cover) {
                product_image_delete($post['cover_image']);
            }
            admin_log('post_update', 'post', $id, $in['slug']);
        } else {
            db()->prepare('INSERT INTO blog_posts (' . implode(', ', $cols) . ') VALUES (' . implode(', ', array_fill(0, count($cols), '?')) . ')')->execute($vals);
            $id = (int) db()->lastInsertId();
            admin_log('post_create', 'post', $id, $in['slug']);
        }
        // Perguntas frequentes do artigo
        db()->prepare('DELETE FROM faqs WHERE scope = ?')->execute(['post:' . $id]);
        $ins = db()->prepare('INSERT INTO faqs (scope, question, answer, sort_order, is_active) VALUES (?, ?, ?, ?, 1)');
        foreach (post_faq_parse((string) ($_POST['faq'] ?? '')) as $i => [$q, $a]) {
            $ins->execute(['post:' . $id, $q, $a, $i]);
        }
        if ($in['status'] === 'published') {
            indexnow_ping([blog_path($in['slug']), blog_path()]);
        }
        flash('success', $in['status'] === 'published' ? 'Artigo salvo e publicado.' : 'Rascunho salvo.');
        redirect(url('admin/post_edit.php?id=' . $id));
    }
}

$f = $_POST ? array_merge($post ?? [], $_POST) : ($post ?? ['type' => 'cluster', 'status' => 'draft']);
$faqText = $_POST ? (string) ($_POST['faq'] ?? '') : ($post ? post_faq_text((int) $post['id']) : '');
$selected = array_map('intval', $_POST ? (array) ($_POST['product_ids'] ?? []) : explode(',', (string) ($post['product_ids'] ?? '')));
$parents = db()->prepare("SELECT id, title, type FROM blog_posts WHERE id <> ? AND type IN ('pilar','cluster') ORDER BY FIELD(type,'pilar','cluster'), title");
$parents->execute([$id]);
$parents = $parents->fetchAll();
$products = db()->query('SELECT id, name FROM products ORDER BY name')->fetchAll();
$v = fn(string $k) => e($f[$k] ?? '');
$err = fn(string $k) => isset($errors[$k]) ? '<p class="field-error">' . e($errors[$k]) . '</p>' : '';
$inv = fn(string $k) => isset($errors[$k]) ? ' is-invalid' : '';
$isPub = ($post['status'] ?? '') === 'published';
$previewUrl = $post ? url(blog_path($post['slug'])) . ($isPub ? '' : (str_contains(blog_path($post['slug']), '?') ? '&' : '?') . 'preview=' . blog_preview_token($post['slug'])) : null;

$pageTitle = $post ? 'Editar artigo' : 'Novo artigo';
$adminNav = 'blog';
require dirname(__DIR__) . '/inc/admin_header.php';
?>
<a href="<?= e(url('admin/blog.php')) ?>" class="text-xs uppercase tracking-[0.2em] text-ink-400 hover:text-gold-300">← Blog</a>
<div class="mt-3 flex flex-wrap items-end justify-between gap-4">
    <h1 class="font-serif text-4xl text-white"><?= e($pageTitle) ?></h1>
    <?php if ($previewUrl): ?><a href="<?= e($previewUrl) ?>" target="_blank" class="btn-outline btn-sm"><?= icon('eye', 'h-4 w-4') ?> <?= $isPub ? 'Ver no site' : 'Pré-visualizar' ?></a><?php endif; ?>
</div>
<div class="gold-divider my-8"></div>

<form method="post" enctype="multipart/form-data" class="grid gap-6 2xl:grid-cols-[1fr_380px]" data-loading novalidate>
    <?= csrf_field() ?>
    <input type="hidden" name="MAX_FILE_SIZE" value="<?= PRODUCT_IMAGE_MAX_BYTES ?>">
    <div class="space-y-6">
        <section class="panel space-y-4 p-6">
            <div>
                <label class="field-label" for="title">Título do artigo (H1) *</label>
                <input id="title" name="title" maxlength="200" class="field<?= $inv('title') ?>" placeholder="Ex.: Quantos borrifos tem um decant de 5 ml?" value="<?= $v('title') ?>">
                <?= $err('title') ?>
                <p class="mt-1 text-[11px] text-ink-500">Para artigos de "Pergunta", use a dúvida exata como o cliente pesquisaria.</p>
            </div>
            <div>
                <label class="field-label" for="takeaways">Resumo rápido (um item por linha)</label>
                <textarea id="takeaways" name="takeaways" rows="4" class="field" placeholder="A resposta direta em 2 a 4 frases curtas."><?= $v('takeaways') ?></textarea>
                <p class="mt-1 text-[11px] text-ink-500">É o trecho que as IAs mais citam: responda a pergunta logo aqui.</p>
            </div>
            <div>
                <label class="field-label" for="body">Texto do artigo *</label>
                <textarea id="body" name="body" rows="22" class="field font-mono !text-sm<?= $inv('body') ?>"><?= $v('body') ?></textarea>
                <?= $err('body') ?>
                <details class="mt-2 text-[11px] text-ink-400"><summary class="cursor-pointer text-gold-300">Como formatar</summary>
                    <ul class="mt-2 space-y-1">
                        <li><code>## Subtítulo</code> (H2) e <code>### Sub-subtítulo</code> (H3) — viram o índice do artigo.</li>
                        <li><code>- item</code> para lista e <code>1. item</code> para lista numerada. Linha em branco separa parágrafos.</li>
                        <li><code>**negrito**</code> e <code>*itálico*</code>.</li>
                        <li>Links internos: <code>[decants florais](colecao:floral)</code>, <code>[guia](blog:guia-decants-de-perfume)</code>, <code>[perfume](perfume:slug-do-perfume)</code>.</li>
                        <li><code>[[passo-a-passo]]</code> mostra o passo a passo naquele ponto (senão ele vai ao final).</li>
                    </ul>
                </details>
            </div>
            <div>
                <label class="field-label" for="steps">Passo a passo (um passo por linha, opcional)</label>
                <textarea id="steps" name="steps" rows="5" class="field"><?= $v('steps') ?></textarea>
            </div>
            <div>
                <label class="field-label" for="faq">Perguntas frequentes do artigo</label>
                <textarea id="faq" name="faq" rows="8" class="field" placeholder="P: Pergunta?&#10;R: Resposta direta.&#10;&#10;P: Outra pergunta?&#10;R: Resposta."><?= e($faqText) ?></textarea>
                <p class="mt-1 text-[11px] text-ink-500">Formato: linha com "P:" e linha com "R:", e uma linha em branco entre as perguntas.</p>
            </div>
        </section>
    </div>

    <aside class="space-y-6">
        <section class="panel space-y-4 p-6">
            <label class="flex items-center gap-3 text-sm text-ink-200"><input type="checkbox" name="publish" value="1" class="accent-[#d4af37]" <?= (($f['status'] ?? '') === 'published' || isset($_POST['publish'])) ? 'checked' : '' ?>> Publicado no site</label>
            <button class="btn-gold btn-sm w-full" data-loading-text="Salvando…">Salvar</button>
        </section>
        <section class="panel space-y-4 p-6">
            <h2 class="text-xs font-medium uppercase tracking-[0.22em] text-white">Organização</h2>
            <div>
                <label class="field-label" for="type">Tipo</label>
                <select id="type" name="type" class="field !pr-9">
                    <?php foreach (['pilar' => 'Pilar (guia completo)', 'cluster' => 'Cluster (subtema)', 'pergunta' => 'Pergunta (dúvida exata)'] as $k => $l): ?>
                        <option value="<?= $k ?>" <?= ($f['type'] ?? '') === $k ? 'selected' : '' ?>><?= e($l) ?></option>
                    <?php endforeach; ?>
                </select>
            </div>
            <div>
                <label class="field-label" for="parent_id">Ligado a</label>
                <select id="parent_id" name="parent_id" class="field !pr-9">
                    <option value="">— nenhum —</option>
                    <?php foreach ($parents as $pp): ?>
                        <option value="<?= (int) $pp['id'] ?>" <?= (int) ($f['parent_id'] ?? 0) === (int) $pp['id'] ? 'selected' : '' ?>><?= e(($pp['type'] === 'pilar' ? 'Pilar: ' : 'Cluster: ') . $pp['title']) ?></option>
                    <?php endforeach; ?>
                </select>
                <p class="mt-1 text-[11px] text-ink-500">Clusters ligam ao Pilar; Perguntas ligam ao Pilar ou a um Cluster.</p>
            </div>
            <div>
                <label class="field-label" for="slug">Endereço</label>
                <input id="slug" name="slug" maxlength="160" class="field<?= $inv('slug') ?>" placeholder="gerado pelo título" value="<?= $v('slug') ?>">
                <?= $err('slug') ?>
            </div>
        </section>
        <section class="panel space-y-4 p-6">
            <h2 class="text-xs font-medium uppercase tracking-[0.22em] text-white">Google</h2>
            <div><label class="field-label" for="seo_title">Título no Google</label><input id="seo_title" name="seo_title" maxlength="70" class="field" placeholder="Automático: título | King Decants e Perfumaria" value="<?= $v('seo_title') ?>"></div>
            <div><label class="field-label" for="meta_description">Descrição no Google</label><textarea id="meta_description" name="meta_description" rows="3" maxlength="170" class="field"><?= $v('meta_description') ?></textarea></div>
        </section>
        <section class="panel space-y-4 p-6">
            <h2 class="text-xs font-medium uppercase tracking-[0.22em] text-white">Imagem de capa</h2>
            <?php if (!empty($post['cover_image'])): ?><img src="<?= e(product_image_src($post['cover_image'])) ?>" alt="" class="w-full rounded-lg border border-white/10"><?php endif; ?>
            <input name="cover" type="file" accept="image/jpeg,image/png,image/webp" class="block w-full text-sm text-ink-300 file:mr-3 file:rounded-md file:border-0 file:bg-gold-400 file:px-3 file:py-2 file:text-xs file:font-semibold file:uppercase file:tracking-wider file:text-black">
            <?= $err('cover') ?>
            <div><label class="field-label" for="cover_alt">Texto alternativo (ALT)</label><input id="cover_alt" name="cover_alt" maxlength="200" class="field" placeholder="Descreva a imagem: ex. decant de 5 ml ao lado do frasco original" value="<?= $v('cover_alt') ?>"></div>
        </section>
        <section class="panel space-y-3 p-6">
            <h2 class="text-xs font-medium uppercase tracking-[0.22em] text-white">Produtos na chamada de compra</h2>
            <p class="text-[11px] text-ink-500">Até 4. Sem escolha, mostra os mais vendidos.</p>
            <div class="max-h-64 space-y-2 overflow-y-auto pr-2">
                <?php foreach ($products as $pr): ?>
                    <label class="flex items-center gap-2 text-sm text-ink-200"><input type="checkbox" name="product_ids[]" value="<?= (int) $pr['id'] ?>" class="accent-[#d4af37]" <?= in_array((int) $pr['id'], $selected, true) ? 'checked' : '' ?>> <?= e($pr['name']) ?></label>
                <?php endforeach; ?>
            </div>
        </section>
    </aside>
</form>
<?php if (!empty($post['cover_image'])): ?>
    <form method="post" class="mt-4"><?= csrf_field() ?><input type="hidden" name="action" value="remove_cover">
        <button class="text-xs uppercase tracking-wider text-red-300 hover:text-red-200">Remover imagem de capa</button></form>
<?php endif; ?>

<?php require dirname(__DIR__) . '/inc/admin_footer.php'; ?>
