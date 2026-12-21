import remarkToc from 'remark-toc';

const heading = '목차';

// Keep the author's numbering for the whole level, including any unnumbered intro or closing.
function numberSections(list) {
  list.ordered = !list.children.some((item) => {
    const link = item.children[0]?.children?.[0];
    return link?.type === 'link' && /^\d+[.)]\s+/u.test(link.children[0]?.value);
  });

  for (const item of list.children) {
    for (const child of item.children) {
      if (child.type === 'list') numberSections(child);
    }
  }
}

export default function remarkArticleToc() {
  const generate = remarkToc({ heading, maxDepth: 3, skip: '참고자료' });
  return (tree) => {
    generate(tree);
    const index = tree.children.findIndex(
      (node) => node.type === 'heading' && node.children[0]?.value === heading,
    );
    if (index === -1) return;
    const list = tree.children[index + 1];
    if (list?.type !== 'list') return;

    numberSections(list);
    tree.children.splice(index, 2, {
      type: 'tableOfContents',
      data: { hName: 'nav', hProperties: { ariaLabelledBy: heading } },
      children: [tree.children[index], list],
    });
  };
}
