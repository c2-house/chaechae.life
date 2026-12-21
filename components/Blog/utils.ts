export const slugify = (str: string) => {
  return str
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-\uAC00-\uD7AF]/g, '');
};

export function tagSlug(value: string) {
  const slug = slugify(value.normalize('NFC'));
  return slug === 'githubactions' ? 'github-actions' : slug;
}

export function tagLabel(value: string) {
  return tagSlug(value) === 'github-actions' ? 'GitHub Actions' : value;
}

export function collectTags(posts: { tags: string[] }[]) {
  const bySlug = new Map<string, string>();
  for (const { tags } of posts) {
    for (const tag of tags) {
      const key = tagSlug(tag);
      if (key && !bySlug.has(key)) bySlug.set(key, tagLabel(tag));
    }
  }
  return [...bySlug.values()].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
}

export function resolveTag(param: string, tags: string[]) {
  let decoded: string;
  try {
    decoded = decodeURIComponent(param).normalize('NFC');
  } catch {
    return;
  }
  if (!/^[a-z0-9\s가-힣-]+$/i.test(decoded)) return;
  const slug = tagSlug(decoded);
  const label = tags.find((name) => tagSlug(name) === slug);
  if (label) return { slug, label };
}
