import cohort from '../data/localization/cohort.json';

export const LOCALIZATION_COHORT = cohort;
export const HOME_GUIDE_SLUGS = cohort.filter((guide) => guide.scope === 'home').map((guide) => guide.slug);
