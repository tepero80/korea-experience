import type { PhrasingContent, Root, RootContent } from 'mdast';

export function localizedMarkdownOnly() {
  return (root: Root) => {
    function visit(node: Root | RootContent | PhrasingContent) {
      if (node.type === 'mdxJsxFlowElement') {
        const hasPhotoFields = ['id', 'caption'].every((key) => node.attributes.some(
          (attribute) => attribute.type === 'mdxJsxAttribute' && attribute.name === key && typeof attribute.value === 'string',
        ));
        if (node.name !== 'GuidePhoto' || !hasPhotoFields || node.attributes.length !== 2 || node.children.length) {
          throw Error('Localized guides accept only GuidePhoto with literal id and caption.');
        }
      } else if (node.type.startsWith('mdx') || node.type === 'html') {
        throw Error('Localized guides accept Markdown and reviewed photographs.');
      } else if (node.type === 'image' || node.type === 'imageReference') {
        throw Error('Localized guide photographs require GuidePhoto and a reviewed media ID.');
      }
      if ('children' in node) node.children.forEach(visit);
    }

    visit(root);
  };
}
