import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { getPostBySlug } from '../lib/posts';
import { guidePreviewImage } from '../lib/seo';
import { generatedArchiveCoverHash } from '../lib/media';

test('archived illustrations retain their exact source and point only to the same article card', () => {
  const rules = fs.readFileSync('public/_redirects', 'utf8').trim().split(/\r?\n/);
  const covers = fs.readdirSync('assets/legacy-covers');
  assert.ok(covers.length);
  for (const name of covers) {
    assert.match(name, /^[a-z0-9-]+\.webp$/);
    const slug = name.slice(0, -5);
    const route = '/images/' + name;
    const bytes = fs.readFileSync('assets/legacy-covers/' + name);
    const original = createHash('sha1')
      .update('blob ' + bytes.length + '\0')
      .update(bytes)
      .digest('hex');
    assert.equal(original, generatedArchiveCoverHash(slug, route), slug);
    assert(!fs.existsSync('public' + route));
    const post = getPostBySlug(slug);
    if (!post) {
      assert(!rules.some((rule) => rule.startsWith(route + ' ')));
      continue;
    }
    const target = '/images/cards/' + slug + '.jpg';
    assert.equal(guidePreviewImage(post), target);
    assert.notEqual(post.image, route);
    assert(fs.statSync('public' + target).isFile());
    assert.deepEqual(
      rules.filter((rule) => rule.startsWith(route + ' ')),
      [route + ' ' + target + ' 302'],
    );
  }
});
