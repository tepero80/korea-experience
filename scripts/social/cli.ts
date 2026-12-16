import { runSocial } from './delivery';
import { campaigns, renderCard, SocialError } from './campaign';

async function main() {
  const [command = 'preview', ...extra] = process.argv.slice(2);
  if (extra.length || !['preview', 'publish', 'reconcile'].includes(command))
    throw new SocialError('Use preview, publish or reconcile.');
  if (command === 'publish' || command === 'reconcile') {
    const { KE_SOCIAL_PUBLISH, BUFFER_ACCESS_TOKEN } = process.env;
    const result = await runSocial(command, { KE_SOCIAL_PUBLISH, BUFFER_ACCESS_TOKEN });
    console.log(JSON.stringify(result, null, 2));
    if (result.posts.some((p) => !['scheduled', 'sending', 'published'].includes(p.status)))
      process.exitCode = 1;
    return;
  }
  const queue = campaigns();
  for (const campaign of queue) await renderCard(campaign);
  console.log(
    JSON.stringify(
      {
        command,
        posts: queue.flatMap((c) =>
          c.posts.map((p) =>
            p.channel === 'threads' ? p : { ...p, title: c.title, card: c.card },
          ),
        ),
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(
    error instanceof SocialError
      ? error.message
      : 'Check the social input files and local environment.',
  );
  process.exitCode = 1;
});
