# DigitalPulse Google reviews (v0.11.73)

The bottom of the homepage now includes a Google Maps review section, Swiper 11 carousel
and a native accessible review dialog. All 14 configured site languages are included:
EN, LV, RU, FR, ES, DE, PL, LT, ET, DA, NO, SV, FI and IS.

## Deployment

Deploy the changed files, keeping existing `data.json` and `.secrets.php` intact.
Clear the LPCMS and CDN page caches after deployment. PHP 8+ is required by LPCMS;
the optional review feed also requires cURL. No extra JavaScript dependencies are required.

The Add a review dialog and the Google Maps link work without an API key.
The default link is the Maps share URL supplied by the site owner, not a verified direct review URL.
For a direct review dialog, copy the official **Get more reviews** link from the Google Business
Profile and set it as `DP_GOOGLE_REVIEW_URL` in the web server environment.

### Enable the real review slider (optional)

1. Enable Places API (New) in the business's Google Cloud project and configure billing,
   API/IP restrictions, spending alerts and quotas.
2. Obtain and verify the place ID for the correct SIA Kalns RTL listing.
3. Set these server-side environment variables (do not add them to Git or public CMS JSON):

    - `DP_GOOGLE_PLACE_ID`: the listing's Google Place ID.
    - `DP_GOOGLE_PLACES_API_KEY`: a restricted server API key.
    - `DP_GOOGLE_REVIEW_URL`: optional official Business Profile write-review URL.

The feed loads only when the section enters the viewport. Google requests may incur charges,
and the per-IP endpoint limit does not replace Google Cloud quotas. The endpoint requests up to
five reviews, keeping Google's relevance order without filtering by star rating. It does not
store reviews or API responses. The service worker also bypasses external images so it does not store Google reviewer avatars. Google attribution, reviewer metadata, individual source
links, translations/original text and a review-policy link are shown when available.
If the API is disabled or unavailable the section still offers Google Maps and the review
modal. There are no sample or synthetic reviews.

Review the current Google Maps Platform terms (including EEA-specific terms if applicable)
and update the production privacy policy to cover Google Maps content when enabling the feed.

A customer may optionally draft text and select a rating in the modal, copy their text,
then choose their rating and publish on Google Maps. No website submission, private
feedback storage, rating gate or automatic Google posting is implemented.

## Verification

Run the dependency-free component-structure smoke test from the repository root:

```sh
node tests/google-reviews-smoke.cjs
```

The test uses mocked React hooks and synthetic fixtures solely for verification; it is not a browser test.

- Check public homepages for all 14 locales, mobile and desktop.
- With credentials absent, verify the direct Google Maps link and review modal.
- With verified credentials, verify the actual listing name, review text, attribution,
  responsive carousel, pagination and Google write-review link.
- Check non-home routes do not render the section.
- Test keyboard navigation, Escape closing, focus restoration and clipboard fallback.
