<?php
// DigitalPulse Google reviews. Configure only on the server; never put API keys in data.json.
function dp_google_reviews_copy(string $lang): array {
  static $pack = null;
  if ($pack === null) {
    $pack = json_decode((string)@file_get_contents(__DIR__ . '/assets/google-reviews-i18n.json'), true) ?: [];
  }
  return $pack[$lang] ?? $pack['en'] ?? [];
}

function dp_google_review_url(): string {
  $url = trim((string)getenv('DP_GOOGLE_REVIEW_URL'));
  $host = strtolower((string)parse_url($url, PHP_URL_HOST));
  if (filter_var($url, FILTER_VALIDATE_URL) && parse_url($url, PHP_URL_SCHEME) === 'https'
      && in_array($host, ['g.page', 'maps.app.goo.gl', 'www.google.com', 'maps.google.com', 'search.google.com'], true)) {
    return $url;
  }
  return 'https://maps.app.goo.gl/fRbd5BHsRhPb4Kq89?g_st=ac';
}

function dp_google_reviews_enabled(): bool {
  return function_exists('curl_init')
    && preg_match('/^[A-Za-z0-9_-]{5,256}$/D', trim((string)getenv('DP_GOOGLE_PLACE_ID'))) === 1
    && trim((string)getenv('DP_GOOGLE_PLACES_API_KEY')) !== '';
}

function dp_manual_review_translation_label(string $lang): string {
  $labels = [
    'en'=>'Translation', 'lv'=>'Tulkojums', 'ru'=>'Перевод', 'fr'=>'Traduction',
    'es'=>'Traducción', 'de'=>'Übersetzung', 'pl'=>'Tłumaczenie', 'lt'=>'Vertimas',
    'et'=>'Tõlge', 'da'=>'Oversættelse', 'no'=>'Oversettelse', 'sv'=>'Översättning',
    'fi'=>'Käännös', 'is'=>'Þýðing',
  ];
  return $labels[$lang] ?? $labels['en'];
}

function dp_customer_reviews_public(array $data): array {
  $settings = $data['settings']['customerReviews'] ?? [];
  $items = is_array($settings['items'] ?? null) ? $settings['items'] : [];
  $published = [];
  foreach ($items as $item) {
    if (!is_array($item) || ($item['approved'] ?? false) !== true) continue;
    $name = trim((string)($item['name'] ?? ''));
    $text = trim((string)($item['text'] ?? ''));
    if ($name === '' || $text === '') continue;
    $translations = is_array($item['translations'] ?? null) ? $item['translations'] : [];
    $translations = array_intersect_key($translations, array_flip(['en','lv','ru','fr','es','de','pl','lt','et','da','no','sv','fi','is']));
    $translations = array_filter($translations, 'is_string');
    $published[] = [
      'name'=>$name,
      'company'=>trim((string)($item['company'] ?? '')),
      'text'=>$text,
      'language'=>(string)($item['language'] ?? ''),
      'rating'=>(int)($item['rating'] ?? 0),
      'translations'=>$translations,
    ];
  }
  return ['googleApproved'=>($settings['googleApproved'] ?? false) === true, 'items'=>$published];
}

function dp_customer_reviews_validate($settings): string {
  if (!is_array($settings) || !is_bool($settings['googleApproved'] ?? null) || !is_array($settings['items'] ?? null)) return 'Invalid review settings.';
  if (count($settings['items']) > 200) return 'Too many manual reviews.';
  $languages = ['','en','lv','ru','fr','es','de','pl','lt','et','da','no','sv','fi','is'];
  foreach ($settings['items'] as $item) {
    if (!is_array($item) || !is_bool($item['approved'] ?? null)) return 'Invalid manual review.';
    foreach (['name'=>800, 'company'=>800, 'text'=>20000] as $field=>$limit) {
      if (!is_string($item[$field] ?? null) || strlen($item[$field]) > $limit) return 'Invalid manual review ' . $field . '.';
    }
    if (!is_string($item['language'] ?? null) || !in_array($item['language'], $languages, true)) return 'Invalid review language.';
    if (!is_int($item['rating'] ?? null) || $item['rating'] < 0 || $item['rating'] > 5) return 'Invalid review rating.';
    if (isset($item['translations'])) {
      if (!is_array($item['translations']) || count($item['translations']) > 14) return 'Invalid review translations.';
      foreach ($item['translations'] as $lang=>$text) {
        if ($lang === '' || !in_array($lang, $languages, true) || !is_string($text) || strlen($text) > 20000) return 'Invalid review translation.';
      }
    }
    if ($item['approved'] && (trim($item['name']) === '' || trim($item['text']) === '')) return 'Published reviews require a name and review text.';
  }
  return '';
}

function dp_google_reviews_api(string $method, bool $preview = false): void {
  if ($method !== 'GET') cms_json(['ok'=>false], 405);
  if (!$preview && !dp_customer_reviews_public(cms_load_data())['googleApproved']) cms_json(['ok'=>true, 'enabled'=>false]);
  if (!dp_google_reviews_enabled()) cms_json(['ok'=>true, 'enabled'=>false]);
  if (!cms_rate_limit_consume('google-places-reviews', 10, 600)) cms_json(['ok'=>false], 429);

  $lang = strtolower(trim((string)($_GET['lang'] ?? 'en')));
  if (!in_array($lang, ['en','lv','ru','fr','es','de','pl','lt','et','da','no','sv','fi','is'], true)) $lang = 'en';
  // Google uses nb (Norwegian Bokmål) for the site's no locale.
  $googleLang = $lang === 'no' ? 'nb' : $lang;
  $placeId = trim((string)getenv('DP_GOOGLE_PLACE_ID'));
  $key = trim((string)getenv('DP_GOOGLE_PLACES_API_KEY'));
  if (preg_match('/[\r\n]/', $key)) cms_json(['ok'=>false], 503);
  $url = 'https://places.googleapis.com/v1/places/' . rawurlencode($placeId) . '?languageCode=' . rawurlencode($googleLang);
  $ch = curl_init($url);
  if ($ch === false) cms_json(['ok'=>false], 503);
  curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER=>true, CURLOPT_CONNECTTIMEOUT=>3, CURLOPT_TIMEOUT=>8,
    CURLOPT_FOLLOWLOCATION=>false, CURLOPT_SSL_VERIFYPEER=>true, CURLOPT_SSL_VERIFYHOST=>2,
    CURLOPT_HTTPHEADER=>[
      'Accept: application/json',
      'X-Goog-Api-Key: ' . $key,
      'X-Goog-FieldMask: displayName,rating,userRatingCount,reviews,googleMapsLinks,attributions'
    ]
  ]);
  $body = curl_exec($ch);
  $http = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
  curl_close($ch);
  $place = is_string($body) ? json_decode($body, true) : null;
  if ($http !== 200 || !is_array($place)) cms_json(['ok'=>false], 502);

  // Return the fresh result only, in Google's original relevance order. No review storage.
  cms_json(['ok'=>true, 'enabled'=>true, 'place'=>$place]);
}
