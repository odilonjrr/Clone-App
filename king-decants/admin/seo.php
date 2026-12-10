<?php
/**
 * King Decants — admin/seo.php (Google e IAs)
 * ---------------------------------------------------------------------------
 * Configurações de SEO (Google/Bing) e GEO (ChatGPT, Gemini, Perplexity):
 *   - nome, especialidade, título e descrição da página inicial;
 *   - códigos de verificação do Google Search Console e do Bing Webmaster Tools;
 *   - dados da empresa usados nos dados estruturados (Schema) e no rodapé;
 *   - URLs amigáveis e IndexNow;
 *   - roteiro passo a passo (Perfil de Empresa no Google, Search Console, Bing).
 * ---------------------------------------------------------------------------
 */
define('KD_ADMIN_AREA', true);
require dirname(__DIR__) . '/inc/bootstrap.php';
$admin = require_admin();

$text = [
    'seo_site_name' => ['Nome da loja', 80], 'seo_specialty' => ['Especialidade', 80],
    'seo_home_title' => ['Título da página inicial no Google', 70], 'seo_home_desc' => ['Descrição da página inicial no Google', 300],
    'seo_email' => ['E-mail de atendimento', 120], 'seo_hours' => ['Horário de atendimento', 80],
    'seo_street' => ['Endereço (rua e número)', 150], 'seo_city' => ['Cidade', 80], 'seo_state' => ['UF', 2], 'seo_zip' => ['CEP', 9],
    'seo_instagram' => ['Instagram (link)', 200], 'seo_facebook' => ['Facebook (link)', 200], 'seo_tiktok' => ['TikTok (link)', 200],
    'seo_youtube' => ['YouTube (link)', 200], 'seo_gbp_url' => ['Perfil de Empresa no Google (link)', 300],
];
$errors = [];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_require();
    $in = [];
    foreach ($text as $k => [$label, $max]) {
        $in[$k] = clean_string($_POST[$k] ?? '', $max);
    }
    foreach (['seo_instagram', 'seo_facebook', 'seo_tiktok', 'seo_youtube', 'seo_gbp_url'] as $k) {
        if ($in[$k] !== '' && !preg_match('#^https://#i', $in[$k])) {
            $errors[$k] = 'Use o link completo começando com https://';
        }
    }
    if ($in['seo_email'] !== '' && !filter_var($in['seo_email'], FILTER_VALIDATE_EMAIL)) {
        $errors['seo_email'] = 'E-mail inválido.';
    }
    // Verificação: aceita só o código ou a tag <meta ... content="..."> inteira
    $verify = function (string $raw): string {
        if (preg_match('/content\s*=\s*["\']([^"\']+)["\']/i', $raw, $m)) {
            $raw = $m[1];
        }
        return preg_replace('/[^A-Za-z0-9_\-]/', '', $raw) ?? '';
    };
    $google = $verify((string) ($_POST['seo_google_verify'] ?? ''));
    $bing = $verify((string) ($_POST['seo_bing_verify'] ?? ''));
    if (!$errors) {
        foreach ($in as $k => $val) {
            setting_set($k, $val !== '' ? ($k === 'seo_state' ? strtoupper($val) : $val) : null);
        }
        setting_set('seo_google_verify', $google !== '' ? $google : null);
        setting_set('seo_bing_verify', $bing !== '' ? $bing : null);
        setting_set('seo_clean_urls', isset($_POST['seo_clean_urls']) ? '1' : '0');
        setting_set('seo_indexnow', isset($_POST['seo_indexnow']) ? '1' : '0');
        admin_log('seo_settings', 'settings', null, 'SEO atualizado');
        flash('success', 'Configurações de SEO salvas.');
        redirect(url('admin/seo.php'));
    }
}

$val = fn(string $k) => e($_POST[$k] ?? (string) setting($k, ''));
$cfg = fn(string $k) => e($_POST[$k] ?? seo_cfg($k));
$err = fn(string $k) => isset($errors[$k]) ? '<p class="field-error">' . e($errors[$k]) . '</p>' : '';
$siteUrl = seo_abs(url(''));
$isHttps = str_starts_with($siteUrl, 'https://');
$gbpName = seo_cfg('seo_site_name') !== '' ? 'King Decants - ' . seo_cfg('seo_specialty') : '';
$gbpDesc = 'A King Decants e Perfumaria é especialista em decants de perfumes importados: pequenas porções de 5 ml e 10 ml envasadas a partir do frasco original, para você experimentar fragrâncias de alta perfumaria antes de investir no frasco inteiro. Trabalhamos com perfumes florais, amadeirados, frescos e noturnos, além da linha Assinatura King. Cada decant é preparado com cuidado, em frasco com atomizador, e enviado para todo o Brasil. Atendimento pelo WhatsApp para ajudar você a escolher a fragrância ideal para o dia a dia, para a noite ou para presentear. Compre pelo site com pagamento seguro e acompanhe seu pedido online.';
$counts = [
    'faqs' => (int) db()->query('SELECT COUNT(*) FROM faqs WHERE is_active = 1')->fetchColumn(),
    'posts' => (int) db()->query("SELECT COUNT(*) FROM blog_posts WHERE status = 'published'")->fetchColumn(),
    'drafts' => (int) db()->query("SELECT COUNT(*) FROM blog_posts WHERE status = 'draft'")->fetchColumn(),
    'reviews' => (int) db()->query('SELECT COUNT(*) FROM product_reviews WHERE is_visible = 1')->fetchColumn(),
];

$pageTitle = 'Google e IAs (SEO)';
$adminNav = 'seo';
require dirname(__DIR__) . '/inc/admin_header.php';
?>
<p class="eyebrow">Marketing</p>
<h1 class="mt-2 font-serif text-4xl text-white">Google e IAs (SEO)</h1>
<p class="mt-2 max-w-3xl text-sm text-ink-400">Ajustes para a loja aparecer no Google, no Bing e nas respostas de IAs como ChatGPT, Gemini e Perplexity.</p>
<div class="gold-divider my-8"></div>

<div class="grid gap-6 2xl:grid-cols-[1fr_440px]">
<form method="post" action="<?= e(url('admin/seo.php')) ?>" class="space-y-6" data-loading novalidate>
    <?= csrf_field() ?>
    <section class="panel space-y-4 p-6">
        <h2 class="text-xs font-medium uppercase tracking-[0.22em] text-white">Identidade e página inicial</h2>
        <div class="grid gap-4 sm:grid-cols-2">
            <div><label class="field-label" for="seo_site_name">Nome da loja</label><input id="seo_site_name" name="seo_site_name" maxlength="80" class="field" value="<?= $cfg('seo_site_name') ?>"></div>
            <div><label class="field-label" for="seo_specialty">Especialidade</label><input id="seo_specialty" name="seo_specialty" maxlength="80" class="field" value="<?= $cfg('seo_specialty') ?>"></div>
        </div>
        <div><label class="field-label" for="seo_home_title">Título da página inicial no Google <span class="text-ink-500" data-count-for="seo_home_title"></span></label>
            <input id="seo_home_title" name="seo_home_title" maxlength="70" class="field" value="<?= $cfg('seo_home_title') ?>" data-count></div>
        <div><label class="field-label" for="seo_home_desc">Descrição da página inicial no Google <span class="text-ink-500" data-count-for="seo_home_desc"></span></label>
            <textarea id="seo_home_desc" name="seo_home_desc" rows="3" maxlength="300" class="field" data-count><?= $cfg('seo_home_desc') ?></textarea></div>
        <p class="text-[11px] text-ink-500">Ideal: título até ~60 caracteres e descrição até ~155. Use o nome da loja + o que vende.</p>
    </section>

    <section class="panel space-y-4 p-6">
        <h2 class="text-xs font-medium uppercase tracking-[0.22em] text-white">Verificação de propriedade</h2>
        <div><label class="field-label" for="seo_google_verify">Google Search Console (tag HTML)</label>
            <input id="seo_google_verify" name="seo_google_verify" class="field" placeholder='Cole a tag &lt;meta name="google-site-verification" ...&gt; ou só o código' value="<?= $val('seo_google_verify') ?>"></div>
        <div><label class="field-label" for="seo_bing_verify">Bing Webmaster Tools (tag HTML, opcional)</label>
            <input id="seo_bing_verify" name="seo_bing_verify" class="field" placeholder='Cole a tag &lt;meta name="msvalidate.01" ...&gt; ou só o código' value="<?= $val('seo_bing_verify') ?>"></div>
        <p class="text-[11px] text-ink-500">Pode colar a tag inteira: o sistema guarda só o código.</p>
    </section>

    <section class="panel space-y-4 p-6">
        <h2 class="text-xs font-medium uppercase tracking-[0.22em] text-white">Dados da empresa</h2>
        <p class="text-xs text-ink-400">Use exatamente os mesmos dados do Perfil de Empresa no Google. Aparecem no rodapé e nos dados estruturados. Deixe em branco o que não quiser mostrar.</p>
        <div class="grid gap-4 sm:grid-cols-2">
            <div><label class="field-label" for="seo_email">E-mail de atendimento</label><input id="seo_email" name="seo_email" type="email" maxlength="120" class="field" value="<?= $val('seo_email') ?>"><?= $err('seo_email') ?></div>
            <div><label class="field-label" for="seo_hours">Horário de atendimento</label><input id="seo_hours" name="seo_hours" maxlength="80" class="field" placeholder="Seg. a sex., 9h às 18h" value="<?= $val('seo_hours') ?>"></div>
            <div class="sm:col-span-2"><label class="field-label" for="seo_street">Endereço (rua e número)</label><input id="seo_street" name="seo_street" maxlength="150" class="field" placeholder="Opcional — loja online pode deixar em branco" value="<?= $val('seo_street') ?>"></div>
            <div><label class="field-label" for="seo_city">Cidade</label><input id="seo_city" name="seo_city" maxlength="80" class="field" value="<?= $val('seo_city') ?>"></div>
            <div class="grid grid-cols-2 gap-4">
                <div><label class="field-label" for="seo_state">UF</label><input id="seo_state" name="seo_state" maxlength="2" class="field uppercase" value="<?= $val('seo_state') ?>"></div>
                <div><label class="field-label" for="seo_zip">CEP</label><input id="seo_zip" name="seo_zip" maxlength="9" class="field" value="<?= $val('seo_zip') ?>"></div>
            </div>
        </div>
        <p class="text-[11px] text-ink-500">O WhatsApp vem de Admin → Aparência.</p>
        <div class="grid gap-4 sm:grid-cols-2">
            <?php foreach (['seo_instagram', 'seo_facebook', 'seo_tiktok', 'seo_youtube', 'seo_gbp_url'] as $k): ?>
                <div class="<?= $k === 'seo_gbp_url' ? 'sm:col-span-2' : '' ?>"><label class="field-label" for="<?= $k ?>"><?= e($text[$k][0]) ?></label>
                    <input id="<?= $k ?>" name="<?= $k ?>" type="url" maxlength="300" class="field" placeholder="https://..." value="<?= $val($k) ?>"><?= $err($k) ?></div>
            <?php endforeach; ?>
        </div>
    </section>

    <section class="panel space-y-3 p-6">
        <h2 class="text-xs font-medium uppercase tracking-[0.22em] text-white">Endereços e avisos automáticos</h2>
        <label class="flex items-start gap-3 text-sm text-ink-200"><input type="checkbox" name="seo_clean_urls" value="1" class="mt-1 accent-[#d4af37]" <?= seo_clean_urls() ? 'checked' : '' ?>>
            <span>URLs amigáveis (ex.: <code class="text-gold-300">/perfume/nome-do-perfume</code>). Desligue só se as páginas novas derem erro 404 na hospedagem.</span></label>
        <label class="flex items-start gap-3 text-sm text-ink-200"><input type="checkbox" name="seo_indexnow" value="1" class="mt-1 accent-[#d4af37]" <?= seo_cfg('seo_indexnow') === '1' ? 'checked' : '' ?>>
            <span>IndexNow: avisar o Bing (base do ChatGPT) sempre que um produto, coleção ou artigo for salvo. Funciona só no domínio com https.</span></label>
    </section>

    <button class="btn-gold" data-loading-text="Salvando…">Salvar configurações</button>
</form>

<aside class="space-y-6">
    <section class="panel p-6">
        <h2 class="text-xs font-medium uppercase tracking-[0.22em] text-white">Situação</h2>
        <ul class="mt-4 space-y-2 text-sm">
            <?php
            $checks = [
                ['Site com https', $isHttps],
                ['Google Search Console verificado (tag)', (string) setting('seo_google_verify', '') !== ''],
                ['Bing verificado (tag ou importação do Google)', (string) setting('seo_bing_verify', '') !== ''],
                ['Perguntas frequentes ativas: ' . $counts['faqs'], $counts['faqs'] > 0],
                ['Artigos publicados: ' . $counts['posts'] . ($counts['drafts'] ? ' (' . $counts['drafts'] . ' rascunhos)' : ''), $counts['posts'] > 0],
                ['Avaliações de clientes: ' . $counts['reviews'], $counts['reviews'] > 0],
                ['Link do Perfil de Empresa no Google', (string) setting('seo_gbp_url', '') !== ''],
            ];
            foreach ($checks as [$label, $ok]): ?>
                <li class="flex gap-2"><span class="<?= $ok ? 'text-emerald-300' : 'text-ink-500' ?>"><?= icon($ok ? 'check' : 'info', 'h-4 w-4') ?></span><span class="<?= $ok ? 'text-ink-200' : 'text-ink-400' ?>"><?= e($label) ?></span></li>
            <?php endforeach; ?>
        </ul>
        <div class="mt-5 space-y-1 text-xs text-ink-400">
            <p>Sitemap: <a class="text-gold-300 underline" target="_blank" href="<?= e(url(seo_clean_urls() ? 'sitemap.xml' : 'sitemap.php')) ?>"><?= e(seo_abs(url(seo_clean_urls() ? 'sitemap.xml' : 'sitemap.php'))) ?></a></p>
            <p>Robots: <a class="text-gold-300 underline" target="_blank" href="<?= e(url(seo_clean_urls() ? 'robots.txt' : 'robots.php')) ?>">robots.txt</a> · Resumo para IAs: <a class="text-gold-300 underline" target="_blank" href="<?= e(url(seo_clean_urls() ? 'llms.txt' : 'llms.php')) ?>">llms.txt</a></p>
        </div>
    </section>

    <section class="panel p-6 text-sm leading-relaxed text-ink-300">
        <h2 class="text-xs font-medium uppercase tracking-[0.22em] text-white">Passo a passo</h2>
        <details class="mt-4" open><summary class="cursor-pointer text-gold-300">1. Perfil de Empresa no Google</summary>
            <ol class="mt-3 list-decimal space-y-2 pl-5">
                <li>Acesse <a class="text-gold-300 underline" href="https://business.google.com/" target="_blank" rel="noopener">business.google.com</a> e crie/reivindique o perfil.</li>
                <li>Nome sugerido (formato "Nome - Especialidade"): <strong class="text-white"><?= e($gbpName) ?></strong>. Confira as regras de nome do Google antes de usar a especialidade no nome.</li>
                <li>Preencha tudo: categoria, horário, telefone, site (<?= e($siteUrl) ?>), produtos e fotos.</li>
                <li>No campo de agendamento/contato, use o link do WhatsApp: <code class="text-gold-300">https://wa.me/<?= e(only_digits((string) setting('whatsapp_number', '')) ?: 'SEUNUMERO') ?></code></li>
                <li>Peça avaliações a clientes reais (link/QR code do próprio Google em "Pedir avaliações"). Não ofereça brindes em troca.</li>
                <li>Cole o link do perfil no campo "Perfil de Empresa no Google" ao lado.</li>
            </ol>
            <p class="mt-3 text-xs text-ink-400">Descrição sugerida (até 750 caracteres — revise antes de usar):</p>
            <textarea readonly rows="7" class="field mt-2 !text-xs" onclick="this.select()"><?= e($gbpDesc) ?></textarea>
            <p class="mt-1 text-[11px] text-ink-500"><?= mb_strlen($gbpDesc) ?> caracteres</p>
        </details>
        <details class="mt-4"><summary class="cursor-pointer text-gold-300">2. Google Search Console</summary>
            <ol class="mt-3 list-decimal space-y-2 pl-5">
                <li>Em <a class="text-gold-300 underline" href="https://search.google.com/search-console" target="_blank" rel="noopener">search.google.com/search-console</a>, adicione a propriedade "Prefixo do URL": <?= e($siteUrl) ?></li>
                <li>Escolha "Tag HTML", copie a tag, cole no campo ao lado e salve. Volte ao Google e clique em "Verificar". (Alternativa: registro TXT no DNS da Hostinger.)</li>
                <li>Em "Sitemaps", envie: <code class="text-gold-300"><?= e(seo_clean_urls() ? 'sitemap.xml' : 'sitemap.php') ?></code></li>
                <li>Em "Inspeção de URL", cole o endereço da página inicial e das principais páginas e clique em "Solicitar indexação".</li>
                <li>Teste os dados estruturados em <a class="text-gold-300 underline" href="https://search.google.com/test/rich-results" target="_blank" rel="noopener">Teste de pesquisa aprimorada</a>.</li>
            </ol>
        </details>
        <details class="mt-4"><summary class="cursor-pointer text-gold-300">3. Bing Webmaster Tools (ChatGPT)</summary>
            <ol class="mt-3 list-decimal space-y-2 pl-5">
                <li>Em <a class="text-gold-300 underline" href="https://www.bing.com/webmasters" target="_blank" rel="noopener">bing.com/webmasters</a>, escolha "Importar do Google Search Console" (mais rápido) ou verifique pela tag.</li>
                <li>Envie o sitemap e use "Envio de URL" para as páginas principais.</li>
                <li>Com o IndexNow ligado, produtos, coleções e artigos salvos são avisados automaticamente.</li>
            </ol>
        </details>
        <details class="mt-4"><summary class="cursor-pointer text-gold-300">4. Conteúdo (blog e perguntas)</summary>
            <ol class="mt-3 list-decimal space-y-2 pl-5">
                <li>Revise e publique os artigos em <a class="text-gold-300 underline" href="<?= e(url('admin/blog.php')) ?>">Blog</a> (começam como rascunho).</li>
                <li>Ajuste as respostas em <a class="text-gold-300 underline" href="<?= e(url('admin/faqs.php')) ?>">Perguntas frequentes</a> com dados reais da loja.</li>
                <li>Escreva um artigo novo por semana respondendo dúvidas reais dos clientes.</li>
            </ol>
        </details>
    </section>
</aside>
</div>
<script>
document.querySelectorAll('[data-count]').forEach(function (el) {
    var out = document.querySelector('[data-count-for="' + el.id + '"]');
    var upd = function () { out.textContent = '(' + el.value.length + ')'; };
    el.addEventListener('input', upd); upd();
});
</script>
<?php require dirname(__DIR__) . '/inc/admin_footer.php'; ?>
