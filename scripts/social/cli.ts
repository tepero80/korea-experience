import fs from 'node:fs';
import { previewCampaigns } from './card';
import { incompleteDelivery, runSocial } from './delivery';
import { discoverAccounts } from './buffer';
import { directory, SocialError } from './campaign';

async function main() {
  const [command = 'preview', ...extra] = process.argv.slice(2);
  if (extra.length || !['preview', 'accounts', 'publish', 'reconcile'].includes(command))
    throw new SocialError('Use preview, accounts, publish or reconcile.');
  if (command === 'accounts') {
    if (!process.env.BUFFER_ACCESS_TOKEN) throw new SocialError('Missing BUFFER_ACCESS_TOKEN.');
    const companies = await discoverAccounts(process.env.BUFFER_ACCESS_TOKEN);
    fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
    const file = directory + '/candidates.json';
    fs.writeFileSync(file, JSON.stringify(companies, null, 2), { mode: 0o600 });
    console.log(
      'Review official channel IDs and boards in ' + file + ' before updating accounts.json.',
    );
    return;
  }
  if (command === 'publish' || command === 'reconcile') {
    const { KE_SOCIAL_PUBLISH, BUFFER_ACCESS_TOKEN } = process.env;
    const result = await runSocial(command, { KE_SOCIAL_PUBLISH, BUFFER_ACCESS_TOKEN });
    console.log(JSON.stringify(result, null, 2));
    if (result.posts.some(incompleteDelivery)) process.exitCode = 1;
    return;
  }
  const queue = await previewCampaigns();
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
