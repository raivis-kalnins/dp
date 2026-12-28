<?php
require __DIR__ . '/../google-reviews.php';

function expect_review(bool $condition, string $message): void {
  if (!$condition) throw new RuntimeException($message);
}

$draft = ['name'=>'Draft', 'company'=>'', 'text'=>'Private draft', 'language'=>'en', 'rating'=>0, 'approved'=>false];
$published = ['name'=>'Customer', 'company'=>'Example', 'text'=>'Approved feedback', 'language'=>'lv', 'rating'=>4, 'approved'=>true, 'private'=>'not public'];
$settings = ['googleApproved'=>false, 'items'=>[$draft, $published]];
expect_review(dp_customer_reviews_validate($settings) === '', 'Valid review settings rejected.');
$public = dp_customer_reviews_public(['settings'=>['customerReviews'=>$settings]]);
expect_review($public['googleApproved'] === false, 'Google feed should be disabled.');
expect_review(count($public['items']) === 1 && $public['items'][0]['text'] === 'Approved feedback', 'Only approved reviews should be public.');
expect_review(!array_key_exists('private', $public['items'][0]), 'Private fields should be removed.');
$settings['items'][1]['text'] = '';
expect_review(dp_customer_reviews_validate($settings) !== '', 'An empty published review must be rejected.');
$settings['items'][1] = $published;
$settings['items'][1]['rating'] = 6;
expect_review(dp_customer_reviews_validate($settings) !== '', 'An invalid rating must be rejected.');
$settings['items'][1] = $published;
$settings['items'][1]['language'] = 'invalid';
expect_review(dp_customer_reviews_validate($settings) !== '', 'An invalid language must be rejected.');
$settings['items'][1] = $published;
$settings['items'][1]['translations'] = ['en'=>'Approved translation'];
expect_review(dp_customer_reviews_validate($settings) === '', 'Valid review translation rejected.');
$public = dp_customer_reviews_public(['settings'=>['customerReviews'=>$settings]]);
expect_review($public['items'][0]['translations']['en'] === 'Approved translation', 'Published translation should be public.');
$settings['items'][1]['translations'] = ['invalid'=>'text'];
expect_review(dp_customer_reviews_validate($settings) !== '', 'An invalid translation language must be rejected.');
echo "Customer review validation and public filtering passed.\n";
