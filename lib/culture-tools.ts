function activity(slug: string, title: string, summary: string, invitation: string) {
  return {
    slug,
    title,
    href: '/tools/' + slug,
    description: summary + ' ' + invitation,
    facts: [summary, invitation] as [string, string],
  };
}

export const cultureTools = [
  activity(
    'kpop-stage-name',
    'K-pop Debut Quiz & Stage Name Generator',
    'Five choices reveal your stage name and role.',
    'Invite three friends to complete your group.',
  ),
  activity(
    'korean-name',
    'Korean Name Card Generator',
    'Choose a style and draw a Korean name.',
    'Save a card with your name in Hangul.',
  ),
  activity(
    'korean-food-quiz',
    'Which Korean Food Are You?',
    'Find the dish that matches your personality.',
    'Trade food cards with your friends.',
  ),
  activity(
    'korean-city-quiz',
    'Which Korean City Fits You?',
    'Match your everyday preferences to a city.',
    'Compare your picks before planning a trip.',
  ),
  activity(
    'korean-typing-test',
    'Korean Typing Challenge',
    'Try a timed round of typing in Hangul.',
    'Save your score and challenge a friend.',
  ),
  activity(
    'convenience-store-meals',
    'Korean Convenience Store Combos',
    'Build a snack combination for your next stop.',
    'Send a friend your picks.',
  ),
];

export const culturePaths = cultureTools.map((tool) => tool.href);
