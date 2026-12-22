<?php
/**
 * King Decants — inc/seo.php
 * ---------------------------------------------------------------------------
 * SEO (Google) e GEO (respostas de IAs como ChatGPT/Bing e Gemini):
 *   - URLs amigáveis: /perfume/<slug>, /colecao/<slug>, /blog, /blog/<slug>,
 *     /perguntas-frequentes (regras no .htaccess). Desligável em Admin -> SEO
 *     caso o servidor não tenha mod_rewrite (aí voltam os links ?slug=).
 *   - <head>: título, descrição, canonical, robots, Open Graph/Twitter,
 *     verificação do Google Search Console e do Bing Webmaster Tools.
 *   - Dados estruturados (JSON-LD): OnlineStore + WebSite em todas as páginas;
 *     Product, BreadcrumbList, FAQPage, CollectionPage, Article e HowTo nas páginas.
 *   - IndexNow: avisa o Bing (e outros buscadores que usam o protocolo) quando um
 *     produto, coleção ou artigo é salvo — o índice do Bing é usado pelo ChatGPT.
 *   - Texto dos artigos em "markdown simples" (## H2, ### H3, listas, **negrito**,
 *     [link](url)) com índice automático.
 * ---------------------------------------------------------------------------
 */

// ===========================================================================
// CONFIGURAÇÃO (Admin -> SEO)
// ===========================================================================

function seo_cfg(string $key, string $default = ''): string
{
    $defaults = [
        'seo_site_name'      => 'King Decants e Perfumaria',
        'seo_specialty'      => 'Decants de Perfumes Importados',
        'seo_home_title'     => 'King Decants e Perfumaria - Decants de Perfumes Importados',
        'seo_home_desc'      => 'Decants de perfumes importados de 5 ml e 10 ml, envasados a partir do frasco original. Florais, amadeirados, frescos e noturnos. Envio para todo o Brasil.',
        'seo_clean_urls'     => '1',
        'seo_indexnow'       => '1',
    ];
    $v = setting($key, null);
    return $v !== null && $v !== '' ? $v : ($defaults[$key] ?? $default);
}

function seo_clean_urls(): bool
{
    return seo_cfg('seo_clean_urls') === '1';
}

// ===========================================================================
// URLs (relativas ao app; use url() ou absolute_url() em volta)
// ===========================================================================

function product_path(array $p): string
{
    return seo_clean_urls() ? 'perfume/' . rawurlencode((string) $p['slug']) : 'product.php?slug=' . rawurlencode((string) $p['slug']);
}

function collection_path(string $slug): string
{
    return seo_clean_urls() ? 'colecao/' . rawurlencode($slug) : 'collection.php?slug=' . rawurlencode($slug);
}

function blog_path(?string $slug = null): string
{
    if ($slug === null || $slug === '') {
        return seo_clean_urls() ? 'blog' : 'blog.php';
    }
    return seo_clean_urls() ? 'blog/' . rawurlencode($slug) : 'post.php?slug=' . rawurlencode($slug);
}

function faq_path(): string
{
    return seo_clean_urls() ? 'perguntas-frequentes' : 'faq.php';
}

/** URL absoluta a partir de uma URL já relativa ao domínio (ex.: saída de url()/asset()). */
function seo_abs(string $rootRelative): string
{
    if (preg_match('#^https?://#i', $rootRelative)) {
        return $rootRelative;
    }
    $p = parse_url(APP_URL);
    $origin = ($p['scheme'] ?? 'https') . '://' . ($p['host'] ?? '') . (isset($p['port']) ? ':' . $p['port'] : '');
    return $origin . '/' . ltrim($rootRelative, '/');
}

// ===========================================================================
// <head> E DADOS ESTRUTURADOS
// ===========================================================================

/**
 * Dados de SEO da página atual. As páginas chamam seo_page([...]) antes do header:
 *   title, description, canonical (relativo ao app), image (URL), type (website|product|article),
 *   noindex (bool), breadcrumbs [[nome, caminho relativo], ...]
 */
function seo_page(?array $set = null): array
{
    static $page = [];
    if ($set !== null) {
        $page = array_merge($page, $set);
    }
    return $page;
}

/** Acumula blocos JSON-LD para o <head>. */
function jsonld_add(array $data): void
{
    $GLOBALS['kd_jsonld'][] = $data;
}

function jsonld_render(): string
{
    $out = '';
    foreach ($GLOBALS['kd_jsonld'] ?? [] as $d) {
        $out .= '<script type="application/ld+json">' . json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) . "</script>\n";
    }
    return $out;
}

/** Contatos e redes cadastrados em Admin -> SEO (para o schema da loja). */
function seo_business(): array
{
    $wa = only_digits((string) setting('whatsapp_number', ''));
    $same = array_values(array_filter(array_map('trim', [
        (string) setting('seo_instagram', ''), (string) setting('seo_facebook', ''), (string) setting('seo_tiktok', ''),
        (string) setting('seo_youtube', ''), (string) setting('seo_gbp_url', ''),
    ]), fn($u) => preg_match('#^https://#i', $u)));
    return [
        'phone'   => $wa !== '' ? '+' . $wa : '',
        'email'   => (string) setting('seo_email', ''),
        'city'    => (string) setting('seo_city', ''),
        'state'   => strtoupper((string) setting('seo_state', '')),
        'street'  => (string) setting('seo_street', ''),
        'zip'     => only_digits((string) setting('seo_zip', '')),
        'sameAs'  => $same,
    ];
}

/** Schema da loja (OnlineStore) e do site (WebSite + busca interna) — todas as páginas. */
function seo_site_schema(): void
{
    $b = seo_business();
    $org = [
        '@context' => 'https://schema.org',
        '@type'    => 'OnlineStore',
        '@id'      => seo_abs(url('')) . '#loja',
        'name'     => seo_cfg('seo_site_name'),
        'alternateName' => 'King Decants',
        'description' => seo_cfg('seo_home_desc'),
        'url'      => seo_abs(url('')),
        'logo'     => seo_abs(url('assets/img/logo-king-decants.png')),
        'image'    => seo_abs(url('assets/img/logo-king-decants.png')),
        'currenciesAccepted' => 'BRL',
        'paymentAccepted'    => 'PIX, Cartão de crédito',
        'areaServed' => ['@type' => 'Country', 'name' => 'Brasil'],
    ];
    if ($b['sameAs']) {
        $org['sameAs'] = $b['sameAs'];
    }
    if ($b['phone'] || $b['email']) {
        $org['contactPoint'] = array_filter([
            '@type' => 'ContactPoint', 'contactType' => 'customer service', 'availableLanguage' => 'Portuguese',
            'telephone' => $b['phone'] ?: null, 'email' => $b['email'] ?: null,
        ]);
    }
    if ($b['city'] !== '') {
        $org['address'] = array_filter([
            '@type' => 'PostalAddress', 'streetAddress' => $b['street'] ?: null, 'addressLocality' => $b['city'],
            'addressRegion' => $b['state'] ?: null, 'postalCode' => $b['zip'] ?: null, 'addressCountry' => 'BR',
        ]);
    }
    jsonld_add($org);
    jsonld_add([
        '@context' => 'https://schema.org',
        '@type' => 'WebSite',
        '@id'   => seo_abs(url('')) . '#site',
        'name'  => seo_cfg('seo_site_name'),
        'url'   => seo_abs(url('')),
        'inLanguage' => 'pt-BR',
        'publisher' => ['@id' => seo_abs(url('')) . '#loja'],
        'potentialAction' => [
            '@type' => 'SearchAction',
            'target' => ['@type' => 'EntryPoint', 'urlTemplate' => seo_abs(url('index.php')) . '?q={search_term_string}'],
            'query-input' => 'required name=search_term_string',
        ],
    ]);
}

/** Migalhas (BreadcrumbList). $items = [[nome, caminho relativo ao app], ...] — o último é a página atual. */
function seo_breadcrumbs_schema(array $items): void
{
    $list = [];
    foreach (array_values($items) as $i => [$name, $path]) {
        $list[] = ['@type' => 'ListItem', 'position' => $i + 1, 'name' => $name, 'item' => seo_abs(url($path))];
    }
    jsonld_add(['@context' => 'https://schema.org', '@type' => 'BreadcrumbList', 'itemListElement' => $list]);
}

/** Perguntas frequentes de um escopo (home | product | collection:<slug> | post:<id>). */
function faqs_for(string $scope): array
{
    try {
        $st = db()->prepare('SELECT question, answer FROM faqs WHERE scope = ? AND is_active = 1 ORDER BY sort_order, id');
        $st->execute([$scope]);
        return $st->fetchAll();
    } catch (Throwable $e) {
        return [];
    }
}

function seo_faq_schema(array $faqs): void
{
    if (!$faqs) {
        return;
    }
    jsonld_add([
        '@context' => 'https://schema.org',
        '@type' => 'FAQPage',
        'mainEntity' => array_map(fn($f) => [
            '@type' => 'Question',
            'name' => $f['question'],
            'acceptedAnswer' => ['@type' => 'Answer', 'text' => seo_plain($f['answer'])],
        ], $faqs),
    ]);
}

/** Bloco visível de perguntas frequentes (acordeão), no visual da loja. */
function render_faq_block(array $faqs, string $title = 'Perguntas frequentes', string $headingTag = 'h2', string $id = 'perguntas-frequentes'): string
{
    if (!$faqs) {
        return '';
    }
    $h = '<' . $headingTag . ' class="text-sm font-medium uppercase tracking-[0.22em] text-white">' . e($title) . '</' . $headingTag . '>';
    $items = '';
    foreach ($faqs as $f) {
        $items .= '<details class="faq-item group border-b border-white/10 py-5">'
            . '<summary class="flex cursor-pointer list-none items-center justify-between gap-6 text-left">'
            . '<h3 class="font-serif text-xl text-white sm:text-2xl">' . e($f['question']) . '</h3>'
            . '<span class="faq-icon shrink-0 text-gold-400 transition-transform duration-300 group-open:rotate-45">' . icon('plus', 'h-5 w-5') . '</span></summary>'
            . '<p class="mt-3 max-w-3xl leading-relaxed text-ink-300">' . nl2br(seo_inline((string) $f['answer'])) . '</p></details>';
    }
    return '<div id="' . e($id) . '" class="scroll-mt-24">' . $h . '<div class="mt-4 border-t border-white/10">' . $items . '</div></div>';
}

/** Saída do <head> (chamada pelo inc/header.php). */
function seo_head(string $fallbackTitle, string $fallbackDesc): string
{
    $p = seo_page();
    $title = $p['title'] ?? $fallbackTitle;
    $desc = $p['description'] ?? $fallbackDesc;
    $desc = mb_substr(trim(preg_replace('/\s+/', ' ', strip_tags($desc))), 0, 300);
    $noindex = !empty($p['noindex']);
    $canonical = isset($p['canonical']) ? seo_abs(url($p['canonical'])) : null;
    $image = $p['image'] ?? seo_abs(asset('img/hero-video-poster.webp'));
    $image = seo_abs(preg_replace('/\?v=\d+$/', '', $image));
    $type = $p['type'] ?? 'website';

    $h = '<title>' . e($title) . "</title>\n";
    $h .= '    <meta name="description" content="' . e($desc) . "\">\n";
    $h .= '    <meta name="robots" content="' . ($noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1') . "\">\n";
    if ($canonical && !$noindex) {
        $h .= '    <link rel="canonical" href="' . e($canonical) . "\">\n";
    }
    if ($g = trim((string) setting('seo_google_verify', ''))) {
        $h .= '    <meta name="google-site-verification" content="' . e($g) . "\">\n";
    }
    if ($b = trim((string) setting('seo_bing_verify', ''))) {
        $h .= '    <meta name="msvalidate.01" content="' . e($b) . "\">\n";
    }
    $h .= '    <meta property="og:locale" content="pt_BR">' . "\n";
    $h .= '    <meta property="og:site_name" content="' . e(seo_cfg('seo_site_name')) . "\">\n";
    $h .= '    <meta property="og:type" content="' . e($type === 'product' ? 'product' : ($type === 'article' ? 'article' : 'website')) . "\">\n";
    $h .= '    <meta property="og:title" content="' . e($title) . "\">\n";
    $h .= '    <meta property="og:description" content="' . e($desc) . "\">\n";
    if ($canonical) {
        $h .= '    <meta property="og:url" content="' . e($canonical) . "\">\n";
    }
    $h .= '    <meta property="og:image" content="' . e($image) . "\">\n";
    $h .= '    <meta name="twitter:card" content="summary_large_image">' . "\n";
    $h .= '    <link rel="alternate" type="application/rss+xml" title="Blog King Decants e Perfumaria" href="' . e(url('feed.php')) . "\">\n";

    if (!$noindex) {
        seo_site_schema();
        if (!empty($p['breadcrumbs'])) {
            seo_breadcrumbs_schema($p['breadcrumbs']);
        }
    }
    return $h . '    ' . jsonld_render();
}

// ===========================================================================
// ARTIGOS: markdown simples, índice e links internos
// ===========================================================================

/** Converte "blog:slug", "colecao:slug" e "perfume:slug" em links internos. */
function seo_resolve_link(string $href): string
{
    if (preg_match('/^blog:([a-z0-9-]+)$/', $href, $m)) {
        return url(blog_path($m[1]));
    }
    if (preg_match('/^colecao:([a-z0-9-]+)$/', $href, $m)) {
        return url(collection_path($m[1]));
    }
    if (preg_match('/^perfume:([a-z0-9-]+)$/', $href, $m)) {
        return url(product_path(['slug' => $m[1]]));
    }
    if (preg_match('#^(https?://|/|\#)#i', $href)) {
        return $href;
    }
    return '#';
}

function seo_inline(string $text): string
{
    $t = e($text);
    $t = preg_replace('/\*\*(.+?)\*\*/', '<strong class="text-white">$1</strong>', $t);
    $t = preg_replace('/(?<![*\w])\*(?!\s)(.+?)(?<!\s)\*(?!\w)/', '<em>$1</em>', $t);
    return preg_replace_callback('/\[([^\]]+)\]\(([^)\s]+)\)/', function ($m) {
        $href = seo_resolve_link(html_entity_decode($m[2], ENT_QUOTES));
        $ext = preg_match('#^https?://#i', $href) && !str_starts_with($href, rtrim(APP_URL, '/'));
        return '<a href="' . e($href) . '" class="text-gold-300 underline decoration-gold-400/40 underline-offset-4 hover:text-gold-200"' . ($ext ? ' target="_blank" rel="noopener"' : '') . '>' . $m[1] . '</a>';
    }, $t);
}

/**
 * Markdown simples -> HTML seguro. Retorna [html, índice[[nível, id, texto]]].
 * $stepsHtml substitui o marcador [[passo-a-passo]].
 */
function seo_markdown(string $md, string $stepsHtml = ''): array
{
    $lines = preg_split('/\R/', trim($md));
    $html = '';
    $toc = [];
    $list = null;
    $para = [];
    $used = [];
    $flushPara = function () use (&$para, &$html) {
        if ($para) {
            $html .= '<p>' . seo_inline(implode(' ', $para)) . "</p>\n";
            $para = [];
        }
    };
    $closeList = function () use (&$list, &$html) {
        if ($list) {
            $html .= "</{$list}>\n";
            $list = null;
        }
    };
    foreach ($lines as $line) {
        $l = rtrim($line);
        if ($l === '') {
            $flushPara();
            $closeList();
            continue;
        }
        if (trim($l) === '[[passo-a-passo]]') {
            $flushPara();
            $closeList();
            $html .= $stepsHtml;
            continue;
        }
        if (preg_match('/^(#{2,3})\s+(.+)$/', $l, $m)) {
            $flushPara();
            $closeList();
            $level = strlen($m[1]);
            $id = trim(preg_replace('/[^a-z0-9]+/', '-', strtolower((string) iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $m[2]))), '-') ?: 'secao';
            $base = $id;
            $n = 2;
            while (isset($used[$id])) {
                $id = $base . '-' . $n++;
            }
            $used[$id] = true;
            $toc[] = [$level, $id, $m[2]];
            $html .= "<h{$level} id=\"{$id}\" class=\"scroll-mt-28\">" . seo_inline($m[2]) . "</h{$level}>\n";
            continue;
        }
        if (preg_match('/^(?:-|\*)\s+(.+)$/', $l, $m) || preg_match('/^\d+[.)]\s+(.+)$/', $l, $m2)) {
            $flushPara();
            $type = isset($m[1]) && $m ? 'ul' : 'ol';
            $content = $m[1] ?? $m2[1];
            if ($list !== $type) {
                $closeList();
                $html .= "<{$type}>\n";
                $list = $type;
            }
            $html .= '<li>' . seo_inline($content) . "</li>\n";
            continue;
        }
        $closeList();
        $para[] = $l;
    }
    $flushPara();
    $closeList();
    return [$html, $toc];
}

/** Texto sem marcações (para dados estruturados e llms.txt). */
function seo_plain(string $text): string
{
    $t = preg_replace('/\[([^\]]+)\]\([^)\s]+\)/', '$1', $text);
    return trim(str_replace(['**', '[[passo-a-passo]]'], '', (string) $t));
}

/** Lista "um item por linha" (resumo rápido / passo a passo). */
function seo_lines(?string $text): array
{
    return array_values(array_filter(array_map('trim', preg_split('/\R/', (string) $text)), 'strlen'));
}

// ===========================================================================
// BLOG
// ===========================================================================

function blog_post_by_slug(string $slug, bool $includeDraft = false): ?array
{
    $st = db()->prepare('SELECT * FROM blog_posts WHERE slug = ?' . ($includeDraft ? '' : " AND status = 'published'"));
    $st->execute([$slug]);
    return $st->fetch() ?: null;
}

function blog_published(int $limit = 100): array
{
    try {
        return db()->query("SELECT * FROM blog_posts WHERE status = 'published' ORDER BY FIELD(type,'pilar','cluster','pergunta'), published_at DESC LIMIT " . (int) $limit)->fetchAll();
    } catch (Throwable $e) {
        return [];
    }
}

function blog_type_label(string $t): string
{
    return ['pilar' => 'Guia completo', 'cluster' => 'Guia', 'pergunta' => 'Pergunta'][$t] ?? 'Artigo';
}

/** Token do link de pré-visualização de rascunho (só quem tem o link vê). */
function blog_preview_token(string $slug): string
{
    $secret = (string) setting('seo_preview_secret', '');
    if (strlen($secret) < 32) {
        $secret = bin2hex(random_bytes(24));
        setting_set('seo_preview_secret', $secret);
    }
    return substr(hash_hmac('sha256', 'post:' . $slug, $secret), 0, 24);
}

// ===========================================================================
// INDEXNOW (Bing e parceiros) — avisa quando uma URL é criada ou alterada
// ===========================================================================

function indexnow_key(): string
{
    $k = (string) setting('seo_indexnow_key', '');
    if (!preg_match('/^[a-f0-9]{32}$/', $k)) {
        $k = bin2hex(random_bytes(16));
        setting_set('seo_indexnow_key', $k);
    }
    return $k;
}

/** Envia URLs (relativas ao app) ao IndexNow. Silencioso: nunca quebra o salvamento. */
function indexnow_ping(array $paths): void
{
    if (seo_cfg('seo_indexnow') !== '1' || !function_exists('curl_init') || !$paths) {
        return;
    }
    $host = (string) parse_url(APP_URL, PHP_URL_HOST);
    if ($host === '' || $host === 'localhost' || filter_var($host, FILTER_VALIDATE_IP) || !str_starts_with(APP_URL, 'https://')) {
        return; // só em domínio real com https
    }
    $key = indexnow_key();
    $body = json_encode([
        'host' => $host, 'key' => $key, 'keyLocation' => seo_abs(url($key . '.txt')),
        'urlList' => array_values(array_map(fn($p) => seo_abs(url($p)), $paths)),
    ], JSON_UNESCAPED_SLASHES);
    $ch = curl_init('https://api.indexnow.org/indexnow');
    curl_setopt_array($ch, [
        CURLOPT_POST => true, CURLOPT_POSTFIELDS => $body, CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json; charset=utf-8'],
        CURLOPT_TIMEOUT => 4, CURLOPT_CONNECTTIMEOUT => 3,
    ]);
    curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    app_log('seo', 'IndexNow', ['status' => $status, 'urls' => $paths]);
}
