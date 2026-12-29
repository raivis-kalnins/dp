<?php
/** Public SEO routes and readable HTML fallback for LPCMS. */
if (!defined('CMS_VERSION')) { http_response_code(403); exit; }

function dp_seo_published(array $item): bool {
    return (!isset($item['enabled']) || (bool)$item['enabled'])
        && !in_array(strtolower((string)($item['status']??'')),['draft','private','unpublished','trash'],true);
}
function dp_seo_indexable(array $item): bool {
    return dp_seo_published($item) && !preg_match('/\b(?:noindex|none)\b/i',(string)($item['seo']['robots']??''));
}
function dp_seo_text(string $value): string {
    $value=preg_replace('~<(?:script|style)\b[^>]*>.*?</(?:script|style)>~is','',$value)??'';
    $value=preg_replace('~<(?:br\s*/?|/(?:p|div|li|h[1-6]|blockquote|tr))\s*>~i',"\n",$value)??'';
    return trim(html_entity_decode(strip_tags($value),ENT_QUOTES|ENT_HTML5,'UTF-8'));
}
function dp_seo_paragraphs(string $value): void {
    foreach(preg_split('/\R+/',dp_seo_text($value))?:[] as $line)if(trim($line)!=='')echo '<p>'.cms_e(trim($line)).'</p>';
}
function dp_content_groups(): array {
    return [
        'solutions' => ['services','wpThemes','features','growth','industries','cards'],
        'our-work' => ['gallery','apps','products'],
        'pricing' => ['pricing'],
        'about-us' => ['about','stats','process','team','logos','testimonials','adminShowcase','contentList'],
        'insights' => ['blog'],
        'questions' => ['faq'],
        'get-in-touch' => ['contact','demoIntake','booking'],
        'all-sections' => [],
    ];
}
function dp_directory_labels(): array {
    return ['en'=>'All sections','lv'=>'Visas sadaļas','ru'=>'Все разделы','fr'=>'Toutes les rubriques',
        'es'=>'Todas las secciones','de'=>'Alle Bereiche','pl'=>'Wszystkie sekcje','lt'=>'Visi skyriai',
        'et'=>'Kõik jaotised','da'=>'Alle sektioner','no'=>'Alle seksjoner','sv'=>'Alla sektioner',
        'fi'=>'Kaikki osiot','is'=>'Allir flokkar'];
}
function dp_content_group_item(array $cms, string $slug): ?array {
    $groups=dp_content_groups();
    if(!array_key_exists($slug,$groups))return null;
    $sections=$groups[$slug];
    $directory=$slug==='all-sections';
    $primary=$cms[$sections[0]??'']??[];
    $item=['slug'=>$slug,'enabled'=>true,'dpSections'=>$sections,'i18n'=>[]];
    if($directory)$item['dpDirectory']=true;
    $default=strtolower((string)($cms['settings']['defaultLang']??'en'));
    foreach(cms_language_codes($cms) as $lang){
        $title=$directory?(dp_directory_labels()[$lang]??dp_directory_labels()['en']):(string)cms_localized_value($cms,$primary,'title',$lang,ucfirst($slug));
        $excerpt=(string)cms_localized_value($cms,$primary,'subtitle',$lang,'');
        $lines=[];
        foreach($sections as $section){
            $part=$cms[$section]??[];
            if(empty($part['enabled']))continue;
            foreach(['title','subtitle','body','text'] as $field){
                $value=cms_localized_value($cms,$part,$field,$lang,'');
                if(is_string($value)&&trim($value)!=='')$lines[]=dp_seo_text($value);
            }
            foreach($part['items']??[] as $entry){
                if(!is_array($entry)||!dp_seo_published($entry))continue;
                foreach(['title','question','text','excerpt','answer'] as $field){
                    $value=cms_localized_value($cms,$entry,$field,$lang,'');
                    if(is_string($value)&&trim($value)!=='')$lines[]=dp_seo_text($value);
                }
            }
        }
        $localized=['title'=>$title,'excerpt'=>dp_seo_text($excerpt),'body'=>$directory?$title:implode("\n",$lines)];
        if($lang===$default)$item=array_merge($item,$localized);
        else $item['i18n'][$lang]=$localized;
    }
    return $item;
}
function dp_content_group_fallback(array $cms,array $item,string $lang): void {
    $aliases=['wpThemes'=>'wp-themes','contentList'=>'content-list','adminShowcase'=>'admin-tools','demoIntake'=>'demo-request'];
    if(!empty($item['dpDirectory'])){
        foreach(dp_content_groups() as $slug=>$sections){
            if(!$sections)continue;
            echo '<section><ul>';
            foreach($sections as $section){
                $part=$cms[$section]??[];
                if(empty($part['enabled']))continue;
                $title=(string)cms_localized_value($cms,$part,'title',$lang,$section);
                $href=rtrim(cms_route_prefix(),'/').cms_pretty_path('pages',$slug,$cms,$lang).'#'.($aliases[$section]??$section);
                echo '<li><a href="'.cms_e($href).'">'.cms_e($title).'</a></li>';
            }
            echo '</ul></section>';
        }
        return;
    }
    foreach($item['dpSections']??[] as $section){
        $part=$cms[$section]??[];
        if(empty($part['enabled']))continue;
        echo '<section id="'.cms_e($aliases[$section]??$section).'">';
        $title=(string)cms_localized_value($cms,$part,'title',$lang,'');
        if($title!=='')echo '<h2>'.cms_e($title).'</h2>';
        foreach(['subtitle','body','text'] as $field){
            $value=cms_localized_value($cms,$part,$field,$lang,'');
            if(is_string($value)&&$value!=='')dp_seo_paragraphs($value);
        }
        foreach($part['items']??[] as $entry){
            if(!is_array($entry)||!dp_seo_published($entry))continue;
            $name=(string)cms_localized_value($cms,$entry,'title',$lang,'');
            if($name==='')$name=(string)cms_localized_value($cms,$entry,'question',$lang,'');
            if($name!==''){
                $url='';
                if($section==='blog'&&!empty($entry['slug']))$url=rtrim(cms_route_prefix(),'/').cms_pretty_path('blog',(string)$entry['slug'],$cms,$lang);
                elseif(in_array($section,['apps','gallery'],true)&&preg_match('~^https://[^\s]+$~i',(string)($entry['url']??'')))$url=(string)$entry['url'];
                echo '<h3>'.($url!==''?'<a href="'.cms_e($url).'">'.cms_e($name).'</a>':cms_e($name)).'</h3>';
            }
            foreach(['text','excerpt','answer'] as $field){
                $value=cms_localized_value($cms,$entry,$field,$lang,'');
                if(is_string($value)&&$value!=='')dp_seo_paragraphs($value);
            }
        }
        echo '</section>';
    }
}
function dp_seo_languages(array $cms,array $item): array {
    $default=strtolower((string)($cms['settings']['defaultLang']??'en'));
    $original=trim((string)cms_localized_value($cms,$item,'body',$default,''));
    $codes=[$default];
    foreach(cms_language_codes($cms) as $code){
        if($code===$default)continue;
        $body=trim((string)cms_localized_value($cms,$item,'body',$code,''));
        if($body!=='' && $body!==$original)$codes[]=$code;
    }
    return array_values(array_unique($codes));
}
function dp_seo_home(array $cms,string $lang): string {
    return rtrim(cms_route_prefix(),'/').cms_language_home_path($cms,$lang);
}
function dp_seo_path(string $slug=''): string {
    return rtrim(cms_route_prefix(),'/').'/services/'.($slug!==''?$slug.'/':'');
}
function dp_seo_url(array $cms,string $slug=''): string {
    return rtrim(cms_base_url($cms),'/').'/services/'.($slug!==''?$slug.'/':'');
}
function dp_seo_404(array $cms): void {
    http_response_code(404);
    header('Content-Type: text/html; charset=utf-8');
    header('X-Robots-Tag: noindex');
    header('Cache-Control: no-store');
    echo '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found | DigitalPulse</title></head><body><main><h1>Page not found</h1><p><a href="'.cms_e(dp_seo_home($cms,cms_current_language($cms))).'">Return to DigitalPulse</a></p></main></body></html>';
    exit;
}
function dp_seo_validate(array $cms): void {
    if(cms_is_admin()||!in_array($_SERVER['REQUEST_METHOD']??'GET',['GET','HEAD'],true))return;
    foreach(['api','login','admin','install','pwa','asset'] as $key)if(array_key_exists($key,$_GET))return;
    $path=cms_request_relative_path();
    $parts=$path===''?[]:explode('/',$path);
    if($parts&&in_array(strtolower($parts[0]),cms_language_codes($cms),true))array_shift($parts);
    $route=cms_find_route_item($cms);$item=$route['item']??null;
    $home=!$parts||$parts===['index.php'];
    $explicit=isset($_GET['cms_route'],$_GET['slug']);
    if(is_array($item)){
        if(!dp_seo_published($item))dp_seo_404($cms);
        $map=['page'=>'pages','pages'=>'pages','blog'=>'blog','post'=>'blog','posts'=>'blog','product'=>'products','products'=>'products'];
        $valid=($home&&$explicit)||(count($parts)===1&&$route['group']==='pages'&&cms_slug($parts[0])===$route['slug'])||(count($parts)===2&&($map[strtolower($parts[0])]??'')===$route['group']&&cms_slug($parts[1])===$route['slug']);
        if(!$valid)dp_seo_404($cms);
        $target=rtrim(cms_route_prefix(),'/').$route['path'];
    }else{
        if(!$home||$explicit)dp_seo_404($cms);
        $target=dp_seo_home($cms,cms_current_language($cms));
    }
    if((string)(parse_url($_SERVER['REQUEST_URI']??'/',PHP_URL_PATH)?:'/')!==$target&&(string)(parse_url($_SERVER['REQUEST_URI']??'/',PHP_URL_QUERY)??'')===''){
        header('Location: '.$target,true,301);exit;
    }
}
function dp_seo_meta(array $cms,array $route,array &$meta): array {
    $base=rtrim(cms_base_url($cms),'/');$default=strtolower((string)($cms['settings']['defaultLang']??'en'));
    $lang=$route['lang']??cms_current_language($cms);$item=$route['item']??null;$alt=[];
    if(is_array($item)){
        $group=(string)$route['group'];$slug=(string)$route['slug'];$codes=dp_seo_languages($cms,$item);
        $canonicalLang=in_array($lang,$codes,true)?$lang:$default;
        $canonical=$base.cms_pretty_path($group,$slug,$cms,$canonicalLang);
        $custom=trim((string)($item['seo']['canonical']??''));
        if($custom!==''&&preg_match('~^https?://~i',$custom)&&filter_var($custom,FILTER_VALIDATE_URL))$canonical=$custom;
        if(isset($item['seo']['robots']))$meta['robots']=(string)$item['seo']['robots'];
        if(!dp_seo_indexable($item)||empty($cms[$group]['enabled']))$meta['robots']='noindex,follow';
        if($custom===''&&$canonicalLang===$lang&&!preg_match('/\b(?:noindex|none)\b/i',(string)($meta['robots']??'')))foreach($codes as $code)$alt[$code]=$base.cms_pretty_path($group,$slug,$cms,$code);
    }else{
        $canonical=$base.cms_language_home_path($cms,$lang);
        $custom=trim((string)($meta['canonical']??''));
        if($lang===$default&&preg_match('~^https?://~i',$custom)&&filter_var($custom,FILTER_VALIDATE_URL))$canonical=$custom;
        if(!preg_match('/\b(?:noindex|none)\b/i',(string)($meta['robots']??'')))foreach(cms_language_codes($cms) as $code)$alt[$code]=$base.cms_language_home_path($cms,$code);
        if($custom!==''&&isset($alt[$default])&&$custom!==$alt[$default])$alt=[];
    }
    if(isset($alt[$default]))$alt['x-default']=$alt[$default];
    $meta['description']=dp_seo_text((string)($meta['description']??''));
    $meta['title']=dp_seo_text((string)($meta['title']??''));
    if(!preg_match('/\b(?:noindex|none|max-image-preview)\b/i',(string)($meta['robots']??'')))$meta['robots']=rtrim((string)($meta['robots']??'index,follow'),',').',max-image-preview:large';
    return ['canonical'=>$canonical,'alternates'=>$alt];
}
function dp_seo_services(): array {
    return [
        'wordpress-plugin-development'=>[
            'title'=>'Custom WordPress Plugin Development',
            'intro'=>'DigitalPulse develops bespoke WordPress plugins, Gutenberg blocks, ACF integrations and administration tools for business workflows.',
            'sections'=>[
                'Custom functionality'=>'A focused plugin can connect WordPress to internal systems, automate repeatable tasks or simplify editorial workflows. Start with the required behaviour, hosting and installed plugins. Use supported WordPress hooks and APIs rather than modifying core files.',
                'Gutenberg blocks and ACF'=>'Custom blocks and field groups provide editors with repeatable layouts, structured content and clear controls. A useful brief describes fields, validation, responsive layouts, permissions and how existing content should be migrated.',
                'Reliable integrations'=>'For API integrations, define authentication, retries, error handling and data mapping. Review capability checks, nonces, input validation and output escaping, and agree on a staging and update process before release.',
                'Request a development quote'=>'Describe the current website, workflow, user roles, required integrations and acceptance criteria. Screenshots or a prototype help define the scope. Existing plugins can be extended where supported hooks and licensing permit.'
            ],
            'blog'=>'custom-wordpress-business-website','blogTitle'=>'What a custom WordPress business website should include',
        ],
        'woocommerce-development'=>[
            'title'=>'Custom WooCommerce & E-commerce Development',
            'intro'=>'DigitalPulse builds and extends WooCommerce solutions for complex catalogues, product variations, B2B pricing, delivery rules and checkout workflows.',
            'sections'=>[
                'Catalogue and pricing'=>'Map product types, attributes, stock rules, customer groups and pricing before development. Structured product data improves filtering and reduces manual maintenance. B2B and variable pricing need clear rules throughout the buying journey.',
                'Checkout and integrations'=>'Plan how payments, tax, shipping, orders and fulfilment connect. For an existing store, audit extensions and data before changing checkout. Test the complete customer journey, including failed payments, refunds and order notifications.',
                'Performance and product discovery'=>'A fast catalogue benefits from suitable image sizes, caching, efficient product queries and usable filters. Product structured data should reflect actual prices and availability. Category pages need meaningful content and crawlable navigation.',
                'Request a WooCommerce quote'=>'The scope depends on catalogue complexity, pricing, payment, shipping and integrations. Separate initial development from ongoing maintenance, and review existing data and hosting before a store migration.'
            ],
            'blog'=>'woocommerce-launch-checklist','blogTitle'=>'WooCommerce launch checklist: beyond adding products',
        ],
        'php-react-web-applications'=>[
            'title'=>'Bespoke PHP & React Web Application Development',
            'intro'=>'DigitalPulse develops custom PHP and React applications for business dashboards, client portals, calculators, reporting, booking and API-connected workflows.',
            'sections'=>[
                'Define the operational problem'=>'Identify the people using the application, their current process, the data they need and tasks that consume time. Define an initial release around the most valuable workflows rather than a large feature list.',
                'PHP backend and React interface'=>'PHP can handle application rules, data access and APIs, while React provides an interactive interface. Architecture should address authentication, permissions, validation, audit records and mobile usability. Public content can use server rendering where search visibility matters.',
                'Reporting and field-service applications'=>'Reporting tools need reliable data entry, useful exports and permissions. The DigitalPulse portfolio includes GKI Maintenance Reports, a field-service web app for recording plumbing maintenance jobs, site checks, photos and job reports.',
                'Plan deployment and maintenance'=>'React is not required for every project. A server-rendered PHP site may be simpler for content-led websites. API integrations can be scoped after reviewing the external system, authentication, permissions and data format.'
            ],
            'blog'=>'when-react-web-app-makes-sense','blogTitle'=>'When a React web app makes sense',
        ],
        'flat-file-cms-development'=>[
            'title'=>'LPCMS Flat-file CMS & PHP Website Development',
            'intro'=>'LPCMS is DigitalPulse’s flat-file CMS for landing pages and compact business websites. It uses PHP, JSON and React, with no database required for core content storage.',
            'sections'=>[
                'When a flat-file CMS is suitable'=>'A compact brochure site, portfolio or landing page may not need a database-driven CMS. A flat-file design can simplify deployment and backups, but the right choice depends on editorial complexity, concurrent editing and integrations.',
                'Content and presentation'=>'LPCMS supports multilingual content, clean URLs, forms, galleries, headless REST and GraphQL APIs, and optional commerce tools. Define content types and navigation before building the design.',
                'Hosting and migration'=>'A migration needs a content inventory, URL redirect map, metadata, asset checks and a rollback plan. Hosting must support the required PHP and routing configuration. Larger editorial or commerce projects may be better suited to a different platform.',
                'Explore LPCMS'=>'The core CMS stores content in JSON files. Integrations may have separate storage requirements. Compare the project documentation and the WordPress comparison article before choosing a platform.'
            ],
            'blog'=>'lpcms-vs-wordpress','blogTitle'=>'LPCMS vs WordPress: choosing the right CMS',
        ],
        'ai-integration-automation'=>[
            'title'=>'AI Integration & Business Automation',
            'intro'=>'DigitalPulse helps businesses integrate AI into WordPress, WooCommerce and custom applications to support practical workflows.',
            'sections'=>[
                'Start with a useful task'=>'Identify the work that consumes time and the people who will review the results. Suitable starting points can include enquiry sorting, search, draft content and document data extraction.',
                'Integrate with existing tools'=>'Plan how the website or application connects to approved data sources and APIs. Define access permissions, error handling and an appropriate way to hand complex requests to a person.',
                'Review privacy and quality'=>'Agree on the information that can be shared with a provider and how outputs will be checked. Important decisions and actions should remain subject to human review.',
                'Discuss your project'=>'Share the current workflow, tools and desired outcome. Integration scope, provider costs and ongoing maintenance can then be agreed before development.',
            ],
            'blog'=>'whatsapp-chat-or-ai-chatbot','blogTitle'=>'WhatsApp chat or AI chatbot?',
        ],
        'agency-white-label-partnerships'=>[
            'title'=>'Agency & White-label Development Partnerships',
            'intro'=>'DigitalPulse works with agencies and businesses on WordPress, WooCommerce and custom web application development.',
            'sections'=>[
                'Flexible development support'=>'Discuss support for an existing project, a defined feature or ongoing technical work. The scope, responsibilities and communication process are agreed for each engagement.',
                'WordPress and WooCommerce'=>'Work can include custom plugins, Gutenberg or ACF components, integrations, catalogue requirements and maintenance of existing websites.',
                'Custom web applications'=>'PHP, React, APIs and business workflows can be scoped alongside the wider project team. Requirements, access and acceptance criteria are agreed before implementation.',
                'Working together'=>'Share a brief, timescale and preferred collaboration model. Confidentiality, client communication and white-label arrangements can be discussed before work begins.',
            ],
            'blog'=>'custom-wordpress-business-website','blogTitle'=>'What a custom WordPress business website should include',
        ],
    ];
}
function dp_seo_service_links(): void {
    foreach(dp_seo_services() as $slug=>$service)echo '<li><a lang="en" hreflang="en" href="'.cms_e(dp_seo_path($slug)).'">'.cms_e($service['title']).'</a></li>';
}
function dp_seo_service_handle(array $cms,string $path): void {
    if(!in_array($_SERVER['REQUEST_METHOD']??'GET',['GET','HEAD'],true))return;
    foreach(['api','login','admin','install','pwa','asset'] as $key)if(isset($_GET[$key]))return;
    if($path!=='services'&&!str_starts_with($path,'services/'))return;
    $slug=$path==='services'?'':substr($path,9);$services=dp_seo_services();
    if($slug!==''&&!isset($services[$slug]))dp_seo_404($cms);
    $target=dp_seo_path($slug);
    if((string)(parse_url($_SERVER['REQUEST_URI']??'/',PHP_URL_PATH)?:'/')!==$target){
        $query=(string)(parse_url($_SERVER['REQUEST_URI']??'/',PHP_URL_QUERY)??'');
        header('Location: '.$target.($query!==''?'?'.$query:''),true,301);exit;
    }
    $service=$slug!==''?$services[$slug]:null;
    $title=$service['title']??'WordPress, WooCommerce & Custom Web Development Services';
    $intro=$service['intro']??'DigitalPulse provides custom WordPress plugins, WooCommerce development, bespoke PHP and React applications, and LPCMS websites for UK and European businesses.';
    $canonical=dp_seo_url($cms,$slug);$base=rtrim(cms_base_url($cms),'/');$root=rtrim(cms_route_prefix(),'/');
    $org=dp_loc_org_graph($cms);
    $crumbs=[['@type'=>'ListItem','position'=>1,'name'=>'Home','item'=>$base.'/'],['@type'=>'ListItem','position'=>2,'name'=>'Services','item'=>dp_seo_url($cms)]];
    if($service)$crumbs[]=['@type'=>'ListItem','position'=>3,'name'=>$title,'item'=>$canonical];
    $graph=[$org,['@type'=>$service?'WebPage':'CollectionPage','@id'=>$canonical.'#webpage','url'=>$canonical,'name'=>$title,'description'=>$intro,'inLanguage'=>'en','publisher'=>['@id'=>$org['@id']]],['@type'=>'BreadcrumbList','itemListElement'=>$crumbs]];
    if($service)$graph[]=['@type'=>'Service','@id'=>$canonical.'#service','name'=>$title,'serviceType'=>$title,'description'=>$intro,'url'=>$canonical,'provider'=>['@id'=>$org['@id']],'areaServed'=>['United Kingdom','Europe']];
    header('Content-Type: text/html; charset=utf-8');
    ?>
<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title><?= cms_e($title) ?> | DigitalPulse</title><meta name="description" content="<?= cms_e($intro) ?>"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="<?= cms_e($canonical) ?>">
<meta property="og:type" content="website"><meta property="og:site_name" content="DigitalPulse"><meta property="og:title" content="<?= cms_e($title) ?> | DigitalPulse"><meta property="og:description" content="<?= cms_e($intro) ?>"><meta property="og:url" content="<?= cms_e($canonical) ?>"><meta property="og:image" content="<?= cms_e($base.'/assets/img/digitalpulse-og.png') ?>"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="<?= cms_e(cms_favicon_href($cms)) ?>"><link rel="stylesheet" href="<?= cms_e($root.'/assets/css/location-pages.css?v=3') ?>">
<style>.dp-seo-header{padding:1rem 0;border-bottom:1px solid #d9e1e8}.dp-seo-header .dp-wrap,.dp-seo-header nav{display:flex;align-items:center;gap:1rem;flex-wrap:wrap}.dp-seo-copy{max-width:850px;padding:2rem 0}.dp-seo-copy h1{font-size:clamp(2rem,5vw,3.5rem);line-height:1.12}.dp-seo-copy h2{margin-top:2rem}.dp-seo-copy p{line-height:1.75}.dp-seo-copy li{margin:.7rem 0}.dp-seo-copy a:not(.dp-btn){text-decoration:underline;text-underline-offset:3px}</style>
<script type="application/ld+json"><?= json_encode(['@context'=>'https://schema.org','@graph'=>$graph],JSON_UNESCAPED_SLASHES|JSON_UNESCAPED_UNICODE|JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT) ?></script>
</head><body class="dp-loc-page">
<header class="dp-seo-header"><div class="dp-wrap"><a href="<?= cms_e($root.'/') ?>"><img src="<?= cms_e($root.'/assets/img/digitalpulse-logo.svg') ?>" width="180" height="44" alt="DigitalPulse"></a><nav aria-label="Main navigation"><a href="<?= cms_e($root.'/') ?>">Home</a><a href="<?= cms_e(dp_seo_path()) ?>">Services</a><a href="<?= cms_e($root.'/locations/') ?>">Locations</a><a href="<?= cms_e($root.'/#gallery') ?>">Portfolio</a><a href="<?= cms_e($root.'/#blog') ?>">Blog</a><a href="<?= cms_e($root.'/#contact') ?>">Contact</a></nav></div></header>
<main id="content" class="dp-wrap"><article class="dp-seo-copy"><nav class="dp-breadcrumbs" aria-label="Breadcrumb"><a href="<?= cms_e($root.'/') ?>">Home</a> / <?php if($service): ?><a href="<?= cms_e(dp_seo_path()) ?>">Services</a> / <?php endif; ?><span aria-current="page"><?= cms_e($service?$title:'Services') ?></span></nav>
<h1><?= cms_e($title) ?></h1><p class="dp-intro"><?= cms_e($intro) ?></p><p><a class="dp-btn dp-btn-primary" href="<?= cms_e($root.'/#contact') ?>">Discuss your project</a></p>
<?php if($service): ?>
<?php foreach($service['sections'] as $heading=>$copy): ?><section><h2><?= cms_e($heading) ?></h2><p><?= cms_e($copy) ?></p></section><?php endforeach; ?>
<?php foreach($cms['blog']['items']??[] as $post): if(($post['slug']??'')===$service['blog']&&dp_seo_indexable($post)&&!empty($cms['blog']['enabled'])): ?><p>Related reading: <a href="<?= cms_e($root.cms_pretty_path('blog',$service['blog'],$cms,'en')) ?>"><?= cms_e($service['blogTitle']) ?></a></p><?php break; endif; endforeach; ?>
<?php if($slug==='flat-file-cms-development'): ?><p><a href="https://lpcms.dev4.click/">Visit the LPCMS project website</a>.</p><?php endif; ?>
<h2>Explore other development services</h2>
<?php else: ?><h2>Explore our development services</h2><?php endif; ?>
<ul><?php foreach($services as $key=>$entry): if($key===$slug)continue; ?><li><a href="<?= cms_e(dp_seo_path($key)) ?>"><?= cms_e($entry['title']) ?></a><?php if(!$service): ?><p><?= cms_e($entry['intro']) ?></p><?php endif; ?></li><?php endforeach; ?></ul>
<p>See <a href="<?= cms_e($root.'/locations/') ?>">markets served</a>, browse <a href="<?= cms_e($root.'/#gallery') ?>">portfolio projects</a>, or <a href="<?= cms_e($root.'/#contact') ?>">contact DigitalPulse</a>.</p>
</article></main><footer class="dp-footer"><div class="dp-wrap"><a href="<?= cms_e($root.'/') ?>">DigitalPulse</a> · <a href="<?= cms_e($root.'/#contact') ?>">Contact</a></div></footer></body></html>
<?php exit;
}
