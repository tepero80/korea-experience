import fs from 'node:fs';
import { connect, Rejected, type RemotePost } from './buffer';
import { campaigns, directory, renderCard, SocialError, type CampaignPost } from './campaign';
import { publicPost, verifyGuide } from './verification';

type Status =
  'scheduled' | 'sending' | 'unverified' | 'published' | 'rejected' | 'unknown' | 'failed';
interface RecordEntry extends CampaignPost {
  channelId: string;
  attempts: number;
  status: Status;
  postId?: string;
  externalLink?: string;
  verifiedAt?: string;
  reason?: string;
  retryAt?: number;
}
type Outcome = Pick<CampaignPost, 'contentId' | 'channel' | 'version' | 'dueAt'> & {
  status: Status | 'missed' | 'held';
  reason?: string;
};

const state = directory + '/state.json';
const lock = directory + '/delivery.lock';
const key = (p: CampaignPost) => JSON.stringify([p.guideId, p.channel, p.version]);

function ledger() {
  const rows: RecordEntry[] = fs.existsSync(state)
    ? JSON.parse(fs.readFileSync(state, 'utf8'))
    : [];
  if (
    !Array.isArray(rows) ||
    rows.some((p) => !p.guideId || !p.channelId || !Number.isSafeInteger(p.attempts) || !p.status)
  )
    throw new SocialError('Invalid private delivery ledger.');
  const records = new Map(rows.map((row) => [key(row), row]));
  if (records.size !== rows.length) throw new SocialError('Duplicate private delivery records.');
  function save(row: RecordEntry) {
    records.set(key(row), row);
    fs.writeFileSync(state + '.tmp', JSON.stringify([...records.values()], null, 2), {
      mode: 0o600,
      flush: true,
    });
    fs.renameSync(state + '.tmp', state);
  }
  return { records, save };
}

async function observe(record: RecordEntry, remote: RemotePost) {
  record.postId = remote.id;
  delete record.reason;
  if (remote.channelId !== record.channelId || remote.schedulingType !== 'automatic') {
    record.status = 'failed';
    record.reason = 'Verify the unexpected account or publishing mode in Buffer.';
  } else if (remote.status === 'sent') {
    record.status = 'unverified';
    if (await publicPost(record.channel, remote.externalLink)) {
      record.status = 'published';
      record.externalLink = remote.externalLink;
      record.verifiedAt = new Date().toISOString();
    }
  } else if (remote.status === 'scheduled' || remote.status === 'sending') {
    record.status = remote.status;
  } else {
    record.status = 'failed';
    record.reason = 'Check the existing Buffer post before taking action.';
  }
}

function matching(posts: RemotePost[], record: RecordEntry) {
  return posts.filter(
    (p) =>
      p.channelId === record.channelId &&
      (record.postId
        ? p.id === record.postId
        : p.dueAt &&
          Date.parse(p.dueAt) === Date.parse(record.dueAt) &&
          (p.text === record.text ||
            p.text.includes(record.url) ||
            p.metadata?.url === record.url)),
  );
}

async function deliver(command: 'publish' | 'reconcile', token: string) {
  const { records, save } = ledger();
  const queue = command === 'publish' ? campaigns() : [];
  const outcomes = new Map<string, Outcome>();
  function report(post: CampaignPost, status: Outcome['status'], reason?: string) {
    const { contentId, channel, version, dueAt } = post;
    outcomes.set(key(post), { contentId, channel, version, dueAt, status, reason });
  }
  const deferred = [...records.values()].find((p) => p.retryAt && p.retryAt > Date.now());
  if (deferred) throw new SocialError(deferred.reason ?? 'Buffer request limit reached.');
  const buffer = await connect(token);
  // Keep following accepted posts even after the manifest or the seasonal campaign expires.
  for (const record of records.values()) {
    if (record.status !== 'published') {
      const matches = matching(buffer.posts, record);
      if (matches.length === 1) await observe(record, matches[0]);
      else if (matches.length || record.status !== 'rejected') {
        record.status = 'unknown';
        record.reason = 'Review missing or ambiguous delivery in Buffer.';
      }
      save(record);
    }
    report(record, record.status, record.reason);
  }

  for (const campaign of queue) {
    let verified = false;
    let assetId: string | undefined;
    for (const post of campaign.posts) {
      const previous = records.get(key(post));
      if (previous && previous.status !== 'rejected') continue;
      if (Date.parse(post.dueAt) <= Date.now()) {
        report(post, 'missed', 'Slot already passed in Korea.');
        continue;
      }
      const account = buffer.target(post.channel);
      if (!account || (previous && previous.channelId !== account.id)) {
        report(
          post,
          'held',
          'Check the approved account, board and automatic publishing permissions.',
        );
        continue;
      }
      if (previous && previous.attempts >= 4) {
        report(post, 'held', 'Retry budget exhausted.');
        continue;
      }
      const record: RecordEntry = {
        ...post,
        channelId: account.id,
        attempts: previous?.attempts ?? 0,
        status: 'unknown',
      };
      const existing = matching(buffer.posts, record);
      if (existing.length) {
        if (existing.length === 1) await observe(record, existing[0]);
        save(record);
        report(record, record.status, record.reason);
        continue;
      }
      const pending = buffer.posts.filter(
        (p) => p.channelId === account.id && ['scheduled', 'sending'].includes(p.status),
      );
      const uncertain = [...records.values()].filter(
        (p) => p.channelId === account.id && p.status === 'unknown',
      );
      if (pending.length + uncertain.length >= 10) {
        report(post, 'held', 'Buffer Free queue is full.');
        continue;
      }
      if (!verified) {
        await verifyGuide(campaign);
        verified = true;
      }
      let submitted = false;
      record.attempts++;
      try {
        const image = post.channel !== 'threads';
        if (image && !assetId)
          assetId = await buffer.upload(await renderCard(campaign), campaign.card);
        if (Date.parse(post.dueAt) <= Date.now()) {
          report(post, 'missed', 'Slot passed during verification.');
          continue;
        }
        // Persist uncertainty before the mutation. Even a crash between send and reply cannot unlock a retry.
        save(record);
        submitted = true;
        const result = await buffer.schedule(account, campaign, post, image ? assetId : undefined);
        buffer.posts.push(result);
        await observe(record, result);
      } catch (error) {
        if (error instanceof Rejected || !submitted) {
          record.status = 'rejected';
          record.reason =
            error instanceof SocialError ? error.message : 'Card generation or upload failed.';
          if (error instanceof Rejected) record.retryAt = error.retryAt;
        } else {
          record.status = 'unknown';
          record.reason = 'Scheduling outcome unknown. Reconcile before any action.';
        }
      }
      save(record);
      if (record.retryAt) throw new SocialError(record.reason);
      report(record, record.status, record.reason);
    }
  }
  return { command, posts: [...outcomes.values()] };
}

export async function runSocial(
  command: 'publish' | 'reconcile',
  env: { KE_SOCIAL_PUBLISH?: string; BUFFER_ACCESS_TOKEN?: string },
) {
  if (command === 'publish' && env.KE_SOCIAL_PUBLISH !== '1')
    throw new SocialError('Set KE_SOCIAL_PUBLISH=1 to enable automatic publishing.');
  if (!env.BUFFER_ACCESS_TOKEN) throw new SocialError('Missing BUFFER_ACCESS_TOKEN.');
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  try {
    fs.writeFileSync(lock, String(process.pid), { flag: 'wx', mode: 0o600 });
  } catch {
    throw new SocialError('Check the private delivery lock. Another run may be active.');
  }
  try {
    return await deliver(command, env.BUFFER_ACCESS_TOKEN);
  } finally {
    fs.unlinkSync(lock);
  }
}
