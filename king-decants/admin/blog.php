<?php
/**
 * King Decants — admin/blog.php (lista de artigos)
 * ---------------------------------------------------------------------------
 * Blog de Autoridade Tópica: Pilar (guia completo) -> Clusters (subtemas)
 * -> Perguntas (dúvidas exatas). Artigos novos começam como rascunho.
 * ---------------------------------------------------------------------------
 */
define('KD_ADMIN_AREA', true);
require dirname(__DIR__) . '/inc/bootstrap.php';
require_once dirname(__DIR__) . '/inc/uploads.php';
$admin = require_admin();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_require();
    $id = int_param($_POST, 'id');
    $st = db()->prepare('SELECT * FROM blog_posts WHERE id = ?');
    $st->execute([$id]);
    $row = $st->fetch();
    if ($row && ($_POST['action'] ?? '') === 'toggle') {
        $pub = $row['status'] !== 'published';
        db()->prepare("UPDATE blog_posts SET status = ?, published_at = COALESCE(published_at, ?) WHERE id = ?")
            ->execute([$pub ? 'published' : 'draft', $pub ? date('Y-m-d H:i:s') : null, $id]);
        if ($pub) {
            indexnow_ping([blog_path($row['slug']), blog_path()]);
        }
        admin_log('post_' . ($pub ? 'publish' : 'unpublish'), 'post', $id, $row['slug']);
        flash('success', $pub ? 'Artigo publicado.' : 'Artigo voltou para rascunho.');
    }
    if ($row && ($_POST['action'] ?? '') === 'delete') {
        db()->prepare('UPDATE blog_posts SET parent_id = NULL WHERE parent_id = ?')->execute([$id]);
        db()->prepare('DELETE FROM faqs WHERE scope = ?')->execute(['post:' . $id]);
        db()->prepare('DELETE FROM blog_posts WHERE id = ?')->execute([$id]);
        product_image_delete($row['cover_image']);
        admin_log('post_delete', 'post', $id, $row['slug']);
        flash('success', 'Artigo excluído.');
    }
    redirect(url('admin/blog.php'));
}

$rows = db()->query("SELECT b.*, p.title AS parent_title FROM blog_posts b LEFT JOIN blog_posts p ON p.id = b.parent_id
                      ORDER BY COALESCE(b.parent_id, b.id), FIELD(b.type,'pilar','cluster','pergunta'), b.id")->fetchAll();

$pageTitle = 'Blog';
$adminNav = 'blog';
require dirname(__DIR__) . '/inc/admin_header.php';
?>
<div class="flex flex-wrap items-end justify-between gap-4">
    <div>
        <p class="eyebrow">Conteúdo</p>
        <h1 class="mt-2 font-serif text-4xl text-white">Blog</h1>
        <p class="mt-2 max-w-3xl text-sm text-ink-400">Guias que respondem dúvidas reais dos clientes e levam para as páginas de compra. Organize em <strong class="text-ink-200">Pilar</strong> (guia completo), <strong class="text-ink-200">Clusters</strong> (subtemas ligados ao pilar) e <strong class="text-ink-200">Perguntas</strong> (uma dúvida exata por artigo).</p>
    </div>
    <a href="<?= e(url('admin/post_edit.php')) ?>" class="btn-gold btn-sm"><?= icon('plus', 'h-4 w-4') ?> Novo artigo</a>
</div>
<div class="gold-divider my-8"></div>

<div class="panel overflow-x-auto">
    <table class="table-lux">
        <thead><tr><th>Artigo</th><th>Tipo</th><th>Situação</th><th class="text-right"><span class="sr-only">Ações</span></th></tr></thead>
        <tbody>
        <?php if (!$rows): ?><tr><td colspan="4" class="py-10 text-center text-ink-400">Nenhum artigo ainda.</td></tr><?php endif; ?>
        <?php foreach ($rows as $r): $pub = $r['status'] === 'published'; ?>
            <tr>
                <td class="max-w-xl <?= $r['parent_id'] ? 'pl-10' : '' ?>">
                    <a class="text-white hover:text-gold-300" href="<?= e(url('admin/post_edit.php?id=' . $r['id'])) ?>"><?= e($r['title']) ?></a>
                    <p class="mt-1 text-xs text-ink-500">/<?= e(blog_path($r['slug'])) ?><?= $r['parent_title'] ? ' · ligado a: ' . e($r['parent_title']) : '' ?></p>
                </td>
                <td class="text-xs uppercase tracking-wider text-ink-300"><?= e(['pilar' => 'Pilar', 'cluster' => 'Cluster', 'pergunta' => 'Pergunta'][$r['type']] ?? $r['type']) ?></td>
                <td><?= $pub ? '<span class="text-xs uppercase tracking-wider text-emerald-300">Publicado</span>' : '<span class="text-xs uppercase tracking-wider text-amber-300">Rascunho</span>' ?></td>
                <td class="whitespace-nowrap text-right !pr-6">
                    <div class="inline-flex items-center gap-1">
                        <a class="icon-btn h-8 w-8 text-gold-400" target="_blank" title="Ver" aria-label="Ver"
                           href="<?= e(url(blog_path($r['slug'])) . ($pub ? '' : (str_contains(blog_path($r['slug']), '?') ? '&' : '?') . 'preview=' . blog_preview_token($r['slug']))) ?>"><?= icon('eye', 'h-4 w-4') ?></a>
                        <a class="icon-btn h-8 w-8 text-gold-400" href="<?= e(url('admin/post_edit.php?id=' . $r['id'])) ?>" aria-label="Editar" title="Editar"><?= icon('edit', 'h-4 w-4') ?></a>
                        <form method="post"><?= csrf_field() ?><input type="hidden" name="action" value="toggle"><input type="hidden" name="id" value="<?= (int) $r['id'] ?>">
                            <button class="rounded border border-gold-400/30 px-2 py-1 text-[11px] uppercase tracking-wider text-gold-300 hover:bg-gold-400/10"><?= $pub ? 'Despublicar' : 'Publicar' ?></button></form>
                        <form method="post" onsubmit="return confirm('Excluir este artigo?')"><?= csrf_field() ?><input type="hidden" name="action" value="delete"><input type="hidden" name="id" value="<?= (int) $r['id'] ?>">
                            <button class="icon-btn h-8 w-8 text-red-300" aria-label="Excluir" title="Excluir"><?= icon('trash', 'h-4 w-4') ?></button></form>
                    </div>
                </td>
            </tr>
        <?php endforeach; ?>
        </tbody>
    </table>
</div>

<?php require dirname(__DIR__) . '/inc/admin_footer.php'; ?>
