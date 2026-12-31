<?php
define('CMS_VERSION', 'test');
define('DATA_FILE', __DIR__.'/nonexistent-test-data.json');
function cms_route_prefix(): string { return '/site/'; }
function cms_base_url(array $cms): string { return 'https://example.test/site'; }
function cms_e($value): string { return htmlspecialchars((string)$value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function cms_language_codes(array $cms): array { return $cms['languages']; }
function cms_language_home_path(array $cms, ?string $lang=null): string { return $lang==='lv'?'/lv/':'/'; }
function cms_pretty_path(string $group,string $slug,array $cms=[],?string $lang=null): string {
    return ($lang==='lv'?'/lv':'').'/'.($group==='pages'?'page':$group).'/'.$slug;
}
function cms_favicon_href(array $cms): string { return '/site/favicon.ico'; }
function cms_active_theme_assets(array $cms): array { return []; }
function dp_loc_org_graph(array $cms): array { return ['@id'=>'https://example.test/site/#organization']; }
function dp_loc_path(array $cms,string $lang,string $slug=''): string { return '/site/'.($lang==='lv'?'lv/':'').'locations/'; }
function cms_current_language(array $cms): string { return 'en'; }
function cms_localized_value(array $cms,array $item,string $key,?string $lang=null,$fallback='') { return $item['i18n'][$lang][$key]??$item[$key]??$fallback; }
require dirname(__DIR__).'/seo-public.php';

$cms=['languages'=>['en','lv'],'blog'=>['enabled'=>false,'items'=>[]], 'gallery'=>['enabled'=>true,'items'=>[
    ['title'=>'Warehouse Central','url'=>'https://example.test/warehouse'],
    ['title'=>'GKI Maintenance Reports','url'=>'https://example.test/gki'],
    ['title'=>'AM Jonis','url'=>'https://example.test/jonis','enabled'=>false],
]]];
if(($argv[1]??'')==='render'){
    $lang=$argv[2];$slug=$argv[3];
    $_SERVER['REQUEST_METHOD']='GET';
    $_SERVER['REQUEST_URI']=dp_seo_path($slug,$lang);
    dp_seo_service_handle($cms,($lang==='lv'?'lv/':'').'services/'.$slug);
    exit(1);
}
function check(bool $value,string $message): void { if(!$value)throw new RuntimeException($message); }
function render(string $lang,string $slug): string {
    $cmd=escapeshellarg(PHP_BINARY).' '.escapeshellarg(__FILE__).' render '.escapeshellarg($lang).' '.escapeshellarg($slug);
    exec($cmd,$output,$status);
    check($status===0,'Failed to render '.$lang.' '.$slug);
    return implode("\n",$output);
}
$services=dp_seo_services();
foreach(['ai-integration-automation','agency-white-label-partnerships'] as $slug){
    check(dp_seo_service_languages($cms,$services[$slug])===['en','lv'],'Available languages');
    foreach(['en','lv'] as $lang){
        $html=render($lang,$slug);
        $url=dp_seo_url($cms,$slug,$lang);
        check(str_contains($html,'<html lang="'.$lang.'" '),'HTML language');
        check(str_contains($html,'rel="canonical" href="'.$url.'"'),'Canonical URL');
        check(str_contains($html,'hreflang="en" href="'.dp_seo_url($cms,$slug,'en').'"'),'English alternate');
        check(str_contains($html,'hreflang="lv" href="'.dp_seo_url($cms,$slug,'lv').'"'),'Latvian alternate');
        check(str_contains($html,'hreflang="x-default" href="'.dp_seo_url($cms,$slug,'en').'"'),'Default alternate');
        $title=$lang==='lv'?$services[$slug]['i18n']['lv']['title']:$services[$slug]['title'];
        check(str_contains($html,'<h1>'.cms_e($title).'</h1>'),'Localized heading');
        check(str_contains($html,'"inLanguage":"'.$lang.'"'),'Structured data language');
        check(str_contains($html,'id="dp-service-header-fallback"')&&str_contains($html,'id="dp-service-footer-fallback"'),'Navigation and footer remain available without JavaScript');
        check(str_contains($html,'href="https://x.com/RaivisKaln89871"'),'X profile is available in the service-page fallback footer');
        check(str_contains($html,'id="dp-service-header-react"')&&str_contains($html,'id="dp-service-footer-react"'),'Shared header and footer mount points');
        check(substr_count($html,'class="dp-seo-section"')===count($services[$slug]['sections']),'Each service section is rendered as a card');
        check(str_contains($html,'class="dp-seo-related-list"'),'Related services list is rendered');
        check(str_contains($html,'href="/site'.($lang==='lv'?'/lv':'').'/page/our-work#gallery"'),'Portfolio links use the real gallery route');
        if($slug==='agency-white-label-partnerships'){
            check(str_contains($html,'href="/site'.($lang==='lv'?'/lv':'').'/page/get-in-touch?enquiry=agency#contact"'),'Agency CTA opens the prefilled enquiry');
            check(str_contains($html,'https://example.test/warehouse')&&str_contains($html,'https://example.test/gki'),'Published portfolio projects are shown');
            check(!str_contains($html,'https://example.test/jonis'),'Disabled portfolio projects are not shown');
        }
        foreach($services as $key=>$entry){
            if($key===$slug)continue;
            $linkLang=$lang==='lv'&&in_array('lv',dp_seo_service_languages($cms,$entry),true)?'lv':'en';
            check(str_contains($html,'href="'.dp_seo_path($key,$linkLang).'"'),'Related service link '.$key);
        }
    }
}
check(dp_seo_service_languages(['languages'=>['en']],$services['ai-integration-automation'])===['en'],'Disabled Latvian is not advertised');
check(dp_seo_service_languages($cms,$services['woocommerce-development'])===['en'],'Untranslated page remains English');
check(!str_contains(render('en','woocommerce-development'),'hreflang="lv"'),'No alternate for untranslated page');
echo "Localized service pages, canonical URLs and alternates passed.\n";
