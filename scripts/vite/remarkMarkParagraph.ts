/**
 * Remark plugin: a `<mark>…</mark>` that fills a whole line is parsed by MDX as a block (flow) element, so it
 * renders as a bare inline <mark> between paragraphs, with no paragraph spacing. This wraps such a mark in a
 * paragraph, so a highlighted line looks like any other paragraph with a highlighted sentence.
 * List items are left alone (their text is already in an <li>).
 */
interface Node {
  type: string
  name?: string | null
  children?: Node[]
  [key: string]: unknown
}

export function remarkMarkParagraph() {
  const walk = (node: Node) => {
    const kids = node.children
    if (!kids) return
    node.children = kids.map((child) => {
      if (child.type === 'mdxJsxFlowElement' && child.name === 'mark' && node.type !== 'listItem') {
        const inner = child.children ?? []
        // a flow element's content may come as one paragraph: use its phrasing children
        const phrasing = inner.length === 1 && inner[0].type === 'paragraph' ? (inner[0].children ?? []) : inner
        return { type: 'paragraph', children: [{ ...child, type: 'mdxJsxTextElement', children: phrasing }] }
      }
      walk(child)
      return child
    })
  }
  return (tree: Node) => walk(tree)
}
