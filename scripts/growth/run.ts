import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { recordOperations } from './operations';
import { previewCampaigns } from '../social/card';
import { incompleteDelivery, runSocial } from '../social/delivery';

function run(script: string, ...args: string[]) {
  execFileSync(process.execPath, ['--import', 'tsx', 'scripts/' + script + '.ts', ...args], {
    stdio: 'inherit',
  });
}

async function main() {
  const mode = process.argv[2];
  if (mode !== 'daily' && mode !== 'after-release') throw Error('Invalid operation.');
  if (mode === 'daily') {
    run('inspect-urls', '--due');
    run('fetch-metrics');
  } else {
    run('health-check');
    run('growth/release', 'record');
  }
  run('growth/coverage');
  try {
    const connected =
      process.env.BUFFER_ACCESS_TOKEN && fs.existsSync('.private/social/accounts.json');
    const publish = process.env.KE_SOCIAL_PUBLISH === '1';
    if (connected) {
      const result = await runSocial(publish ? 'publish' : 'reconcile', {
        KE_SOCIAL_PUBLISH: process.env.KE_SOCIAL_PUBLISH,
        BUFFER_ACCESS_TOKEN: process.env.BUFFER_ACCESS_TOKEN,
      });
      console.log(JSON.stringify(result));
      if (result.posts.some(incompleteDelivery)) {
        process.exitCode = 1;
      }
    }
    if (!connected || !publish) {
      await previewCampaigns();
      console.log('Social preview only. Verify account mappings, key and publishing switch.');
      if (publish && !connected) process.exitCode = 1;
    }
  } finally {
    const report = recordOperations();
    console.log(
      report.today,
      'Korea time ·',
      report.newGuideAvailable ? 'up to one verified guide if justified' : 'no new guide slot',
    );
    console.table(report.upcoming);
    console.log('Article ad placement:', report.adPlacementDecision);
  }
}

main().catch(() => {
  console.error(
    'Growth run incomplete. Check release evidence, private inputs and connection status before retrying.',
  );
  process.exitCode = 1;
});
