import { track } from './analytics';
import { guideQueryTerms } from './guide-search';
import { searchIntent } from './search-intents';

export function reportMissingSearch(query: string, reported: Set<string>) {
  const termCount = guideQueryTerms(query).length;
  if (!termCount) return;
  const intent = searchIntent(query);
  if (!reported.has(intent) && track('search_no_results', { term_count: termCount, intent })) {
    reported.add(intent);
  }
}
