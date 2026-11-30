import { isLocalizedLocale } from '../lib/i18n';
import { getGuideReviewDigests, getLocalizationProgress, getPublishedLocalizedPaths } from '../lib/localized-content';
import { LOCALIZATION_COHORT, HOME_GUIDE_SLUGS } from '../lib/localization-cohort';

const [command, slug, locale] = process.argv.slice(2);
if (command === '--digest') {
  const digests = locale && isLocalizedLocale(locale) && getGuideReviewDigests(locale, slug);
  if (!digests) {
    console.error('Specify a guide slug and a locale with a translation draft.');
    process.exit(1);
  }
  console.log(`sourceDigest: '${digests.sourceDigest}'\ntranslationDigest: '${digests.translationDigest}'`);
  process.exit(0);
}

const locales = getLocalizationProgress();
console.log(JSON.stringify({
  targets: LOCALIZATION_COHORT.length,
  homeGuides: HOME_GUIDE_SLUGS.length,
  totalTranslations: locales.length * LOCALIZATION_COHORT.length,
  publishedRoutes: getPublishedLocalizedPaths().length,
  locales,
}, null, 2));
if (command === '--first-release' && locales.some((locale) =>
    locale.homepageGuidesApproved !== HOME_GUIDE_SLUGS.length)) {
  console.error('The first release requires current approval on every homepage guide in every locale.');
  process.exitCode = 1;
}
