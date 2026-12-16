import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { connect, Rejected, type RemotePost } from './buffer';
import { renderCard } from './card';
import { campaigns, cardAltText, directory, SocialError, type CampaignPost } from './campaign';
import { publicPost, verifyGuide } from './verification';

type Status =
  'scheduled' | 'sending' | 'unverified' | 'published' | 'rejected' | 'unknown' | 'failed';
interface RecordEntry extends CampaignPost {
  channelId: string;
  attempts: number;
  status: Status;
  postId?: string;
  media?: { sha256: string; altText: string; verifiedAssetId?: string };
  sentAt?: string;
  externalLink?: string;
  verifiedAt?: string;
  reason?: string;
  retryAt?: number;
}
type Outcome = Pick<CampaignPost, 'contentId' | 'channel' | 'version' | 'dueAt'> & {
  status: Status | 'missed' | 'held';
  reason?: string;
};

export function incompleteDelivery({ status }: Outcome) {
  return !['published', 'scheduled', 'sending'].includes(status);
}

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
    if (row.status !== 'published') {
      delete row.sentAt;
      delete row.externalLink;
      delete row.verifiedAt;
    }
    records.set(key(row), row);
    fs.writeFileSync(state + '.tmp', JSON.stringify([...records.values()], null, 2), {
      mode: 0o600,
      flush: true,
    });
    fs.renameSync(state + '.tmp', state);
  }
  return { records, save };
}

function sameSlot(record: RecordEntry, other: Pick<RemotePost, 'channelId' | 'dueAt'>) {
  return (
    record.channelId === other.channelId &&
    other.dueAt !== null &&
    Date.parse(record.dueAt) === Date.parse(other.dueAt)
  );
}

function hasDestination(record: RecordEntry, remote: RemotePost) {
  return record.channel === 'pinterest'
    ? remote.metadata?.url === record.url
    : remote.text.split('\n\n').includes(record.url);
}

const cardHash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');

async function matchesCard(record: RecordEntry, remote: RemotePost) {
  // Older receipts predate image-bearing Threads posts. Never infer their artwork after the fact.
  const expected = record.media;
  if (expected === undefined) return true;
  const photo = remote.assets?.[0];
  if (
    remote.assets?.length !== 1 ||
    !photo?.id ||
    photo.type !== 'image' ||
    photo.mimeType !== 'image/jpeg' ||
    photo.status !== 'ready' ||
    !expected.altText ||
    photo.image?.altText !== expected.altText ||
    !photo.source
  )
    return false;
  // Buffer creates a separate asset ID per post, even if all three use the same upload.
  const url = URL.parse(photo.source);
  if (
    url?.protocol !== 'https:' ||
    url.origin !== 'https://buffer-media-uploads.s3.amazonaws.com' ||
    url.username ||
    url.password
  )
    return false;
  if (record.status === 'published' && expected.verifiedAssetId === photo.id) return true;
  try {
    const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(15000) });
    if (!response.ok || !response.headers.get('content-type')?.startsWith('image/jpeg'))
      return false;
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (cardHash(bytes) !== expected.sha256) return false;
    expected.verifiedAssetId = photo.id;
    return true;
  } catch {
    return false;
  }
}

async function observe(record: RecordEntry, remote: RemotePost) {
  record.postId = remote.id;
  delete record.reason;
  if (
    !sameSlot(record, remote) ||
    remote.schedulingType !== 'automatic' ||
    remote.text !== record.text ||
    !hasDestination(record, remote)
  ) {
    record.status = 'unverified';
    record.reason = 'Check the Buffer account, mode, slot, copy and destination against approval.';
  } else if (!(await matchesCard(record, remote))) {
    record.status = 'unverified';
    record.reason = 'Check the existing Buffer postcard, image description and media status.';
  } else if (remote.status === 'sent') {
    const sent = Date.parse(remote.sentAt ?? '');
    if (!remote.sentAt || !(sent >= Date.parse(record.dueAt) && sent <= Date.now())) {
      record.status = 'unverified';
      record.reason = 'Check the actual send time against the approved slot.';
    } else if (
      record.status === 'published' &&
      record.sentAt === remote.sentAt &&
      record.externalLink === remote.externalLink
    ) {
      return;
    } else if (await publicPost(record.channel, remote.externalLink)) {
      record.status = 'published';
      record.sentAt = remote.sentAt;
      record.externalLink = remote.externalLink;
      record.verifiedAt = new Date().toISOString();
    } else record.status = 'unverified';
  } else if (remote.status === 'scheduled' || remote.status === 'sending') {
    record.status = remote.status;
  } else {
    record.status = 'failed';
    record.reason = 'Check the existing Buffer post before taking action.';
  }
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
  function matching(record: RecordEntry) {
    // Recover a lost response only from a post that another version has not already claimed.
    return buffer.posts.filter((p) =>
      record.postId
        ? p.id === record.postId
        : sameSlot(record, p) &&
          (p.text === record.text || hasDestination(record, p)) &&
          !records.values().some((row) => row.postId === p.id),
    );
  }
  for (const record of records.values()) {
    // A definitive refusal has no post to reconcile. A replacement may now own that slot.
    if (record.status !== 'rejected') {
      const before = JSON.stringify(record);
      const matches = matching(record);
      if (matches.length === 1) await observe(record, matches[0]);
      else if (matches.length || record.status !== 'published' || !record.sentAt) {
        record.status = 'unknown';
        record.reason = 'Review missing or ambiguous delivery in Buffer.';
      }
      if (JSON.stringify(record) !== before) save(record);
    }
    report(record, record.status, record.reason);
  }

  for (const campaign of queue) {
    let verified = false;
    let assetId: string | undefined;
    let bytes: Buffer | undefined;
    async function prepareCard(record: RecordEntry) {
      bytes ??= await renderCard(campaign);
      record.media = { sha256: cardHash(bytes), altText: cardAltText(campaign) };
      return bytes;
    }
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
      const ledgerRows = [...records.values()];
      if (ledgerRows.some((p) => p.status !== 'rejected' && sameSlot(record, p))) {
        report(post, 'held', 'Another campaign already reserves this channel and time.');
        continue;
      }
      const existing = matching(record);
      if (existing.length) {
        await prepareCard(record);
        if (existing.length === 1) await observe(record, existing[0]);
        save(record);
        report(record, record.status, record.reason);
        continue;
      }
      if (buffer.posts.some((p) => sameSlot(record, p))) {
        report(post, 'held', 'Buffer already has a post for this channel and time.');
        continue;
      }
      const pending = buffer.posts.filter(
        (p) => p.channelId === account.id && ['scheduled', 'sending'].includes(p.status),
      );
      const uncertain = ledgerRows.filter(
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
        const image = await prepareCard(record);
        assetId ??= await buffer.upload(image, campaign.card);
        if (Date.parse(post.dueAt) <= Date.now()) {
          report(post, 'missed', 'Slot passed during verification.');
          continue;
        }
        save(record);
        submitted = true;
        const result = await buffer.schedule(account, campaign, post, assetId);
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
