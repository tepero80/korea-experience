import type { NextConfig } from "next";
import localization from './data/localization/release.json';

const localizationPreview = process.env.KE_LOCALIZATION_PREVIEW === '1';
if (localizationPreview && process.env.CF_PAGES) {
  throw Error('Draft localization preview is available only in local builds.');
}
const pageExtensions = ['tsx', 'ts', 'jsx', 'js'];
// Static export requires every registered dynamic page to produce at least one path.
if (localization.published || localizationPreview) pageExtensions.unshift('localized.tsx');

const nextConfig: NextConfig = {
  output: 'export',
  pageExtensions,
  experimental: {
    globalNotFound: true,
  },
};

export default nextConfig;
