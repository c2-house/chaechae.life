import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluate } from '@mdx-js/mdx';
import { load } from 'cheerio';
import { renderToStaticMarkup } from 'react-dom/server';
import * as runtime from 'react/jsx-runtime';
import rehypeSlug from 'rehype-slug';
import remarkArticleToc from './remark-article-toc.mjs';

async function render(source) {
  const { default: Body } = await evaluate(source, {
    ...runtime,
    remarkPlugins: [remarkArticleToc],
    rehypePlugins: [rehypeSlug],
  });
  return load(renderToStaticMarkup(runtime.jsx(Body, {})));
}

test('the numbered MDX outline keeps nested links, duplicate slugs and reference exclusions', async () => {
  const $ = await render('### 목차\n\n## 시작\n\n### 예시\n\n## 시작\n\n## 참고자료');
  const toc = $('nav[aria-labelledby="목차"] > #목차 + ol');
  assert.equal(toc.children('li').length, 2);
  assert.equal(toc.find('li > ol > li > a').text(), '예시');
  const targets = toc
    .find('a')
    .toArray()
    .map((a) => decodeURIComponent(a.attribs.href));
  assert.deepEqual(targets, ['#시작', '#예시', '#시작-1']);
  for (const target of targets) assert.equal($(target).length, 1);
});

test('only levels with authored numbers opt out of automatic numbering', async () => {
  const $ = await render('### 목차\n\n## 소개\n\n## 1. 준비\n\n### 0.0.0.0 주소\n\n## 2. 실행');
  assert.equal($('#목차 + ul > li').length, 3);
  assert.equal($('#목차 + ul > li > a').eq(1).text(), '1. 준비');
  assert.equal($('#목차 + ul ol a').text(), '0.0.0.0 주소');
  assert.equal($('h2').eq(1).text(), '1. 준비');
});

test('articles without a table of contents keep their regular lists', async () => {
  const $ = await render('## 본문\n\n- 하나\n- 둘');
  assert.equal($('nav').length, 0);
  assert.equal($('h2 + ul > li').length, 2);
});
