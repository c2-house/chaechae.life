import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import { collectTags, resolveTag, tagSlug } from '../../components/Blog/utils.ts';
import imageSizeLoader from './image-size-loader.mjs';

test('the tag list is derived from article metadata and groups spelling variants', () => {
  const tags = collectTags([
    { tags: ['VibeCoding', 'GithubActions', '오름캠프'] },
    { tags: ['Github Actions', 'Streamlit', '오름캠프'.normalize('NFD')] },
    { tags: ['vibecoding', 'AI'] },
  ]);
  assert.deepEqual(tags, ['AI', 'GitHub Actions', 'Streamlit', 'VibeCoding', '오름캠프']);
  assert.equal(tagSlug('Prompt Engineering'), 'prompt-engineering');
});

test('existing GitHub Actions URLs share the canonical tag and article selection', () => {
  const labels = ['GithubActions', 'GitHub Actions', 'Git'];
  const tags = collectTags([{ tags: labels }]);
  for (const url of ['githubactions', 'github-actions', 'GitHub%20Actions']) {
    const match = resolveTag(url, tags);
    assert.deepEqual(match, { slug: 'github-actions', label: 'GitHub Actions' });
    assert.deepEqual(
      labels.filter((tag) => tagSlug(tag) === match.slug),
      labels.slice(0, 2),
    );
  }
});

test('tag links accept Korean URL encoding and reject malformed or unknown paths', () => {
  const tags = ['기타', 'AI'];
  for (const name of ['기타', encodeURIComponent('기타'.normalize('NFD'))]) {
    assert.deepEqual(resolveTag(name, tags), { slug: '기타', label: '기타' });
  }
  for (const invalid of ['%', '%E0%A4', 'AI%2F', 'AI?', 'unknown', '']) {
    assert.equal(resolveTag(invalid, tags), undefined);
  }
});

test('the image loader exports intrinsic WebP dimensions without image bytes', async () => {
  const buffer = await sharp({
    create: { width: 37, height: 59, channels: 3, background: 'white' },
  })
    .webp()
    .toBuffer();
  const output = await imageSizeLoader(buffer);
  assert.equal(output, 'export default {"width":37,"height":59};');
});

test('the image loader fails the build on an unreadable asset', async () => {
  await assert.rejects(imageSizeLoader(Buffer.from('invalid')));
});
