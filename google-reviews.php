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

function dp_google_reviews_api(string $method): void {
  if ($method !== 'GET') cms_json(['ok'=>false], 405);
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
