<?php
/**
 * King Decants — admin/faqs.php (Perguntas frequentes)
 * ---------------------------------------------------------------------------
 * Cada pergunta tem um "lugar" (scope) onde aparece:
 *   home              -> página inicial e /perguntas-frequentes
 *   product           -> todas as páginas de produto (padrão)
 *   product:<id>      -> só um produto (substitui as padrão naquele produto)
 *   collection:<slug> -> página de uma coleção
 *   post:<id>         -> um artigo do blog
 * As perguntas também viram dados estruturados (FAQPage) para Google e IAs.
 * ---------------------------------------------------------------------------
 */
define('KD_ADMIN_AREA', true);
require dirname(__DIR__) . '/inc/bootstrap.php';
$admin = require_admin();

// Lugares disponíveis
$scopes = ['home' => 'Página inicial e página de perguntas', 'product' => 'Todos os produtos (padrão)'];
foreach (collections(true) as $slug => $c) {
    $scopes['collection:' . $slug] = 'Coleção: ' . $c['label'];
}
foreach (db()->query('SELECT id, name FROM products ORDER BY name')->fetchAll() as $p) {
    $scopes['product:' . $p['id']] = 'Produto: ' . $p['name'];
}
foreach (db()->query('SELECT id, title FROM blog_posts ORDER BY title')->fetchAll() as $p) {
    $scopes['post:' . $p['id']] = 'Artigo: ' . $p['title'];
}

$filter = (string) ($_GET['lugar'] ?? 'home');
if (!isset($scopes[$filter]) && $filter !== 'todos') {
    $filter = 'home';
}
$editId = int_param($_GET, 'editar');
$errors = [];
$back = fn(string $scope) => url('admin/faqs.php?lugar=' . rawurlencode($scope));

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_require();
    $action = $_POST['action'] ?? 'save';
    $id = int_param($_POST, 'id');
    $row = null;
    if ($id) {
        $st = db()->prepare('SELECT * FROM faqs WHERE id = ?');
        $st->execute([$id]);
        $row = $st->fetch() ?: null;
    }
    if ($action === 'delete' && $row) {
        db()->prepare('DELETE FROM faqs WHERE id = ?')->execute([$id]);
        admin_log('faq_delete', 'faq', $id, mb_substr($row['question'], 0, 80));
        flash('success', 'Pergunta excluída.');
        redirect($back($row['scope']));
    }
    if ($action === 'toggle' && $row) {
        db()->prepare('UPDATE faqs SET is_active = 1 - is_active WHERE id = ?')->execute([$id]);
        redirect($back($row['scope']));
    }
    if ($action === 'move' && $row) {
        $dir = ($_POST['dir'] ?? '') === 'up' ? -1 : 1;
        $st = db()->prepare('SELECT id FROM faqs WHERE scope = ? ORDER BY sort_order, id');
        $st->execute([$row['scope']]);
        $all = array_map('intval', $st->fetchAll(PDO::FETCH_COLUMN));
        $pos = array_search($id, $all, true);
        if ($pos !== false && isset($all[$pos + $dir])) {
            [$all[$pos], $all[$pos + $dir]] = [$all[$pos + $dir], $all[$pos]];
            $upd = db()->prepare('UPDATE faqs SET sort_order = ? WHERE id = ?');
            foreach ($all as $i => $fid) {
                $upd->execute([$i, $fid]);
            }
        }
        redirect($back($row['scope']));
    }

    $scope = (string) ($_POST['scope'] ?? '');
    $question = clean_string($_POST['question'] ?? '', 255);
    $answer = trim(str_replace("\r", '', (string) ($_POST['answer'] ?? '')));
    $isActive = isset($_POST['is_active']) ? 1 : 0;
    $editId = $id;
    if (!isset($scopes[$scope])) {
        $errors['scope'] = 'Escolha onde a pergunta aparece.';
    }
    if (mb_strlen($question) < 5) {
        $errors['question'] = 'Escreva a pergunta.';
    }
    if (mb_strlen($answer) < 5) {
        $errors['answer'] = 'Escreva a resposta.';
    }
    if (!$errors) {
        $answer = mb_substr($answer, 0, 3000);
        if ($row) {
            db()->prepare('UPDATE faqs SET scope = ?, question = ?, answer = ?, is_active = ? WHERE id = ?')->execute([$scope, $question, $answer, $isActive, $id]);
            admin_log('faq_update', 'faq', $id, mb_substr($question, 0, 80));
            flash('success', 'Pergunta atualizada.');
        } else {
            $next = db()->prepare('SELECT COALESCE(MAX(sort_order), -1) + 1 FROM faqs WHERE scope = ?');
            $next->execute([$scope]);
            db()->prepare('INSERT INTO faqs (scope, question, answer, sort_order, is_active) VALUES (?, ?, ?, ?, ?)')
                ->execute([$scope, $question, $answer, (int) $next->fetchColumn(), $isActive]);
            admin_log('faq_create', 'faq', (int) db()->lastInsertId(), mb_substr($question, 0, 80));
            flash('success', 'Pergunta adicionada.');
        }
        redirect($back($scope));
    }
}

if ($filter === 'todos') {
    $rows = db()->query('SELECT * FROM faqs ORDER BY scope, sort_order, id')->fetchAll();
} else {
    $st = db()->prepare('SELECT * FROM faqs WHERE scope = ? ORDER BY sort_order, id');
    $st->execute([$filter]);
    $rows = $st->fetchAll();
}
$counts = db()->query('SELECT scope, COUNT(*) n FROM faqs GROUP BY scope')->fetchAll(PDO::FETCH_KEY_PAIR);
$edit = null;
if ($editId) {
    $st = db()->prepare('SELECT * FROM faqs WHERE id = ?');
    $st->execute([$editId]);
    $edit = $st->fetch() ?: null;
}
$f = [
    'scope' => $_POST['scope'] ?? ($edit['scope'] ?? ($filter !== 'todos' ? $filter : 'home')),
    'question' => $_POST['question'] ?? ($edit['question'] ?? ''),
    'answer' => $_POST['answer'] ?? ($edit['answer'] ?? ''),
    'is_active' => $_POST ? isset($_POST['is_active']) : (int) ($edit['is_active'] ?? 1) === 1,
];
$err = fn(string $k) => isset($errors[$k]) ? '<p class="field-error">' . e($errors[$k]) . '</p>' : '';

$pageTitle = 'Perguntas frequentes';
$adminNav = 'faqs';
require dirname(__DIR__) . '/inc/admin_header.php';
?>
<p class="eyebrow">Conteúdo</p>
<h1 class="mt-2 font-serif text-4xl text-white">Perguntas frequentes</h1>
<p class="mt-2 max-w-3xl text-sm text-ink-400">Respostas diretas às dúvidas dos clientes. Aparecem nas páginas e são lidas pelo Google e pelas IAs. Escreva a resposta já na primeira frase.</p>
<div class="gold-divider my-8"></div>

<div class="grid gap-6 2xl:grid-cols-[420px_1fr]">
    <form method="post" action="<?= e(url('admin/faqs.php?lugar=' . rawurlencode($filter))) ?>" class="panel h-fit w-full max-w-xl space-y-4 p-6" data-loading novalidate>
        <?= csrf_field() ?>
        <input type="hidden" name="action" value="save">
        <input type="hidden" name="id" value="<?= (int) ($edit['id'] ?? 0) ?>">
        <h2 class="text-xs font-medium uppercase tracking-[0.22em] text-white"><?= $edit ? 'Editar pergunta' : 'Adicionar pergunta' ?></h2>
        <div>
            <label class="field-label" for="scope">Onde aparece</label>
            <select id="scope" name="scope" class="field !pr-9">
                <?php foreach ($scopes as $k => $label): ?><option value="<?= e($k) ?>" <?= $f['scope'] === $k ? 'selected' : '' ?>><?= e($label) ?></option><?php endforeach; ?>
            </select>
            <?= $err('scope') ?>
        </div>
        <div>
            <label class="field-label" for="question">Pergunta *</label>
            <input id="question" name="question" maxlength="255" class="field" placeholder="Ex.: Quanto tempo dura um decant de 5 ml?" value="<?= e($f['question']) ?>">
            <?= $err('question') ?>
        </div>
        <div>
            <label class="field-label" for="answer">Resposta *</label>
            <textarea id="answer" name="answer" rows="6" class="field"><?= e($f['answer']) ?></textarea>
            <?= $err('answer') ?>
            <p class="mt-1 text-[11px] text-ink-500">Aceita **negrito** e links: [texto](colecao:floral), [texto](blog:guia-decants-de-perfume), [texto](perfume:slug).</p>
        </div>
        <label class="flex items-center gap-3 text-sm text-ink-200"><input type="checkbox" name="is_active" value="1" class="accent-[#d4af37]" <?= $f['is_active'] ? 'checked' : '' ?>> Mostrar no site</label>
        <div class="flex flex-wrap gap-3">
            <button class="btn-gold btn-sm" data-loading-text="Salvando…"><?= $edit ? 'Salvar alterações' : 'Adicionar pergunta' ?></button>
            <?php if ($edit): ?><a href="<?= e($back($edit['scope'])) ?>" class="btn-outline btn-sm">Cancelar</a><?php endif; ?>
        </div>
    </form>

    <div class="space-y-4">
        <form method="get" class="flex flex-wrap items-center gap-3">
            <label class="text-xs uppercase tracking-[0.18em] text-ink-400" for="lugar">Mostrar</label>
            <select id="lugar" name="lugar" class="field !w-auto !pr-9" onchange="this.form.submit()">
                <option value="todos" <?= $filter === 'todos' ? 'selected' : '' ?>>Todas</option>
                <?php foreach ($scopes as $k => $label): ?><option value="<?= e($k) ?>" <?= $filter === $k ? 'selected' : '' ?>><?= e($label) ?> (<?= (int) ($counts[$k] ?? 0) ?>)</option><?php endforeach; ?>
            </select>
        </form>
        <div class="panel overflow-x-auto">
            <table class="table-lux">
                <thead><tr><th>Ordem</th><th>Pergunta</th><?= $filter === 'todos' ? '<th>Lugar</th>' : '' ?><th>Situação</th><th class="text-right"><span class="sr-only">Ações</span></th></tr></thead>
                <tbody>
                <?php if (!$rows): ?><tr><td colspan="5" class="py-10 text-center text-ink-400">Nenhuma pergunta aqui ainda.</td></tr><?php endif; ?>
                <?php foreach ($rows as $i => $r): ?>
                    <tr class="<?= (int) $r['is_active'] ? '' : 'opacity-50' ?>">
                        <td class="whitespace-nowrap">
                            <?php foreach (['up' => '↑', 'down' => '↓'] as $dir => $arrow): ?>
                                <form method="post" class="inline"><?= csrf_field() ?><input type="hidden" name="action" value="move"><input type="hidden" name="dir" value="<?= $dir ?>"><input type="hidden" name="id" value="<?= (int) $r['id'] ?>">
                                    <button class="rounded border border-white/10 px-2 py-0.5 text-ink-300 hover:border-gold-400/50 hover:text-gold-300" aria-label="Mover"><?= $arrow ?></button></form>
                            <?php endforeach; ?>
                        </td>
                        <td class="max-w-xl"><p class="text-white"><?= e($r['question']) ?></p><p class="mt-1 line-clamp-2 text-xs text-ink-400"><?= e($r['answer']) ?></p></td>
                        <?php if ($filter === 'todos'): ?><td class="text-xs text-ink-400"><?= e($scopes[$r['scope']] ?? $r['scope']) ?></td><?php endif; ?>
                        <td><?= (int) $r['is_active'] ? '<span class="text-xs uppercase tracking-wider text-emerald-300">No site</span>' : '<span class="text-xs uppercase tracking-wider text-ink-500">Oculta</span>' ?></td>
                        <td class="whitespace-nowrap text-right !pr-6">
                            <div class="inline-flex items-center gap-1">
                                <a class="icon-btn h-8 w-8 text-gold-400" href="<?= e(url('admin/faqs.php?lugar=' . rawurlencode($filter) . '&editar=' . $r['id'])) ?>" aria-label="Editar" title="Editar"><?= icon('edit', 'h-4 w-4') ?></a>
                                <form method="post"><?= csrf_field() ?><input type="hidden" name="action" value="toggle"><input type="hidden" name="id" value="<?= (int) $r['id'] ?>">
                                    <button class="rounded border border-gold-400/30 px-2 py-1 text-[11px] uppercase tracking-wider text-gold-300 hover:bg-gold-400/10"><?= (int) $r['is_active'] ? 'Ocultar' : 'Mostrar' ?></button></form>
                                <form method="post" onsubmit="return confirm('Excluir esta pergunta?')"><?= csrf_field() ?><input type="hidden" name="action" value="delete"><input type="hidden" name="id" value="<?= (int) $r['id'] ?>">
                                    <button class="icon-btn h-8 w-8 text-red-300" aria-label="Excluir" title="Excluir"><?= icon('trash', 'h-4 w-4') ?></button></form>
                            </div>
                        </td>
                    </tr>
                <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    </div>
</div>

<?php require dirname(__DIR__) . '/inc/admin_footer.php'; ?>
