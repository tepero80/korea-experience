import assert from 'node:assert/strict';
import test from 'node:test';
import { accountPath, EDITION_ORDER, type Locale } from '../../../lib/i18n';
import type { Env } from '../src/env';
import { app } from '../src/index';

const env = {
  SITE_URL: 'https://example.invalid',
  COMMUNITY_ENABLED: 'true',
  BETTER_AUTH_SECRET: 'account-wording-local-in-memory-fixture',
} as Env;

// Use independent excerpts so a mistranslated dictionary row cannot validate itself.
const wording = {
  en: ['published posts and comments', 'published replies from others', 'Browser copies stay'],
  ko: ['공개된 글과 댓글', '다른 사람이 공개한 답글', '사본은 남습니다'],
  ja: ['公開済みの投稿とコメント', '他の人が公開した返信', 'コピーは残ります'],
  'zh-hans': ['已发布的帖子和评论', '其他人已发布的回复', '副本会保留'],
  'zh-hant': ['已發布的貼文與留言', '其他人已發布的回覆', '副本會保留'],
  vi: [
    'bài viết và bình luận đã đăng',
    'phản hồi đã đăng của người khác',
    'trình duyệt này vẫn còn',
  ],
  id: [
    'kiriman dan komentar yang sudah diterbitkan',
    'balasan orang lain yang sudah diterbitkan',
    'browser ini tetap ada',
  ],
  th: [
    'โพสต์และความคิดเห็นที่เผยแพร่แล้ว',
    'คำตอบของผู้อื่นที่เผยแพร่แล้ว',
    'เบราว์เซอร์นี้จะยังอยู่',
  ],
} satisfies Record<Locale, [string, string, string]>;

test('each account deletion form explains which comments, replies and browser copies survive', async () => {
  for (const locale of EDITION_ORDER) {
    const response = await app.request(env.SITE_URL + accountPath(locale), {}, env);
    assert.equal(response.status, 200);
    const html = await response.text();
    const [kept, removed, browser] = wording[locale];
    const text = (key: string) =>
      html.match(new RegExp('data-account-label="' + key + '">([^<]+)'))?.[1];
    assert.ok(text('anonymize')?.includes(kept), locale);
    assert.ok(text('unpublished')?.includes(removed), locale);
    assert.ok(text('deleteInfo')?.includes(browser), locale);
  }
});
