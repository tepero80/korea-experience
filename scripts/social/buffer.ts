import fs from 'node:fs';
import path from 'node:path';
import {
  cardAltText,
  channels,
  directory,
  SocialError,
  type Campaign,
  type CampaignPost,
  type Channel,
} from './campaign';

interface Account {
  id: string;
  serviceId: string;
  boardServiceId?: string;
}
interface Accounts extends Partial<Record<Channel, Account>> {
  organizationId: string;
}

interface Connection extends Account {
  organizationId: string;
  service: string;
  type: string;
  isDisconnected: boolean;
  isLocked: boolean;
  isQueuePaused: boolean;
  allowedActions: string[];
  metadata?: { boards?: { serviceId: string }[]; defaultToReminders?: boolean };
}

export interface RemotePost {
  id: string;
  channelId: string;
  status: string;
  schedulingType: string;
  dueAt: string | null;
  sentAt: string | null;
  text: string;
  externalLink?: string;
  assets?: {
    id?: string;
    type?: string;
    mimeType?: string;
    status?: string;
    source?: string;
    image?: { altText?: string };
  }[];
  metadata?: { url?: string };
}

const fields = `id channelId status schedulingType dueAt sentAt text externalLink
  assets { ... on ImageAsset { id type mimeType status source image { altText } } }
  metadata { ... on PinterestPostMetadata { url } }`;
const accountQuery = `query Accounts($organizationId: OrganizationId!) {
  account { organizations { id limits { channels scheduledPosts } } }
  channels(input: { organizationId: $organizationId }) {
    id serviceId service organizationId type isDisconnected isLocked isQueuePaused allowedActions
    metadata {
      ... on PinterestMetadata { boards { serviceId } }
      ... on InstagramMetadata { defaultToReminders }
    }
  }
}`;
const postsQuery = `query Queue($input: PostsInput!, $after: String) {
  posts(input: $input, first: 50, after: $after) {
    edges { node { ${fields} } }
    pageInfo { hasNextPage endCursor }
  }
}`;
const mutation = `mutation Schedule($input: CreatePostInput!) {
  createPost(input: $input) {
    __typename
    ... on PostActionSuccess { post { ${fields} } }
  }
}`;

// Only a definitive refusal is retryable. An interrupted mutation may already have succeeded.
export class Rejected extends SocialError {
  constructor(
    message: string,
    readonly retryAt?: number,
  ) {
    super(message);
  }
}

async function send(token: string, url: string, headers: Record<string, string>, body: BodyInit) {
  const response = await fetch(url, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(30000),
    headers: { Authorization: 'Bearer ' + token, ...headers },
    body,
  });
  if (response.status === 429) {
    const delay = Number(response.headers.get('retry-after')) || 900;
    const retryAt = Date.now() + delay * 1000;
    throw new Rejected(
      'Buffer request limit reached. Retry after ' + new Date(retryAt).toISOString(),
      retryAt,
    );
  }
  if (!response.ok) throw new SocialError('Buffer HTTP ' + response.status + '.');
  if (Number(response.headers.get('buffer-ratelimit-credits')) > 0)
    throw new SocialError('Use a free Buffer key without paid API credits.');
  return response;
}

async function queryBuffer<T>(token: string, query: string, variables: unknown): Promise<T> {
  const response = await send(
    token,
    'https://api.buffer.com',
    { 'Content-Type': 'application/json' },
    JSON.stringify({ query, variables }),
  );
  const result = await response.json();
  if (!result.data || result.errors?.length)
    throw new SocialError('Buffer GraphQL request failed.');
  return result.data;
}

export async function discoverAccounts(token: string) {
  const { account } = await queryBuffer<{
    account: { organizations: { id: string; name: string }[] };
  }>(token, 'query Organizations { account { organizations { id name } } }', {});
  const organizations = [];
  for (const org of account.organizations) {
    const { channels: candidates } = await queryBuffer<{
      channels: (Connection & { name: string })[];
    }>(
      token,
      `query AvailableChannels($organizationId: OrganizationId!) {
        channels(input: {organizationId: $organizationId}) {
          id name service serviceId type isDisconnected isLocked
          metadata { ... on PinterestMetadata { boards { name serviceId } } }
        }
      }`,
      { organizationId: org.id },
    );
    organizations.push({
      organizationId: org.id,
      name: org.name,
      candidates: candidates.filter((item) => channels.some((channel) => item.service === channel)),
    });
  }
  return organizations;
}

export async function connect(token: string) {
  const configFile = directory + '/accounts.json';
  if (!fs.existsSync(configFile))
    throw new SocialError('Configure the private Buffer account allowlist.');
  const config: Accounts = JSON.parse(fs.readFileSync(configFile, 'utf8'));
  const { organizationId } = config;
  const accountIds = channels.map((c) => config[c]?.id).filter(Boolean);
  if (!organizationId || !accountIds.length || new Set(accountIds).size !== accountIds.length)
    throw new SocialError('Invalid Buffer account allowlist.');

  const graph = <T>(query: string, variables: unknown) => queryBuffer<T>(token, query, variables);

  const data = await graph<{
    account: {
      organizations: { id: string; limits: { channels: number; scheduledPosts: number } }[];
    };
    channels: Connection[];
  }>(accountQuery, { organizationId });
  const limits = data.account.organizations.find((org) => org.id === organizationId)?.limits;
  if (limits?.channels !== 3 || !(limits.scheduledPosts > 0 && limits.scheduledPosts <= 30))
    throw new SocialError('Could not verify a free Buffer organization.');

  function target(channel: Channel) {
    const account = config[channel];
    const match = data.channels.find(
      (c) =>
        c.id === account?.id &&
        c.serviceId === account?.serviceId &&
        c.organizationId === organizationId &&
        c.service === channel,
    );
    if (
      !account?.id ||
      !account.serviceId ||
      !match ||
      match.isDisconnected !== false ||
      match.isLocked !== false ||
      match.isQueuePaused !== false ||
      !match.allowedActions.includes('scheduleUpdates')
    )
      return;
    if (
      channel === 'instagram' &&
      (!['business', 'account'].includes(match.type) ||
        match.metadata?.defaultToReminders !== false)
    )
      return;
    if (
      channel === 'pinterest' &&
      (!account.boardServiceId ||
        !match.metadata?.boards?.some((b) => b.serviceId === account.boardServiceId))
    )
      return;
    return account;
  }

  const posts: RemotePost[] = [];
  const cursors = new Set<string>();
  let after: string | null = null;
  do {
    const page: {
      posts: {
        edges: { node: RemotePost }[];
        pageInfo: { hasNextPage: boolean; endCursor: string };
      };
    } = await graph(postsQuery, {
      input: {
        organizationId,
        filter: {
          channelIds: accountIds,
          status: ['draft', 'needs_approval', 'scheduled', 'sending', 'sent', 'error'],
        },
      },
      after,
    });
    const { edges, pageInfo } = page.posts;
    for (const { node } of edges) {
      if (
        !node.id ||
        !accountIds.includes(node.channelId) ||
        !node.status ||
        typeof node.text !== 'string'
      )
        throw new SocialError('Buffer returned incomplete post data.');
      posts.push(node);
    }
    if (pageInfo.hasNextPage === false) break;
    after = pageInfo.endCursor;
    if (!after || cursors.has(after)) throw new SocialError('Buffer queue pagination incomplete.');
    cursors.add(after);
  } while (after);

  async function upload(image: Buffer, file: string): Promise<string> {
    const encode = (text: string) => Buffer.from(text).toString('base64');
    const response = await send(
      token,
      'https://uploads.buffer.com/uploads',
      {
        'Tus-Resumable': '1.0.0',
        'Content-Type': 'application/offset+octet-stream',
        'Upload-Length': String(image.byteLength),
        'Upload-Metadata':
          'filename ' + encode(path.basename(file)) + ',organizationId ' + encode(organizationId),
      },
      new Uint8Array(image),
    );
    const asset = await response.json();
    if (
      response.status !== 201 ||
      asset.status !== 'ready' ||
      asset.type !== 'image' ||
      asset.mimeType !== 'image/jpeg' ||
      !asset.id
    )
      throw new Rejected('Buffer did not accept the photo.');
    return asset.id;
  }

  async function schedule(
    account: Account,
    campaign: Campaign,
    post: CampaignPost,
    assetId: string,
  ) {
    const metadata =
      post.channel === 'pinterest'
        ? {
            pinterest: {
              title: campaign.title,
              boardServiceId: account.boardServiceId,
              url: post.url,
            },
          }
        : post.channel === 'instagram'
          ? { instagram: { type: 'post', shouldShareToFeed: true } }
          : undefined;
    const input = {
      channelId: account.id,
      text: post.text,
      dueAt: post.dueAt,
      schedulingType: 'automatic',
      mode: 'customScheduled',
      metadata,
      saveToDraft: false,
      needsApproval: false,
      assets: [
        {
          image: {
            id: assetId,
            metadata: { altText: cardAltText(campaign) },
          },
        },
      ],
    };
    const { createPost } = await graph<{ createPost: { __typename: string; post?: RemotePost } }>(
      mutation,
      { input },
    );
    if (
      ['LimitReachedError', 'InvalidInputError', 'NotFoundError', 'UnauthorizedError'].includes(
        createPost.__typename,
      )
    )
      throw new Rejected('Buffer rejected scheduling (' + createPost.__typename + ').');
    if (createPost.__typename !== 'PostActionSuccess' || !createPost.post?.id)
      throw new SocialError('Buffer scheduling outcome unknown.');
    return createPost.post;
  }

  return { posts, target, upload, schedule };
}
