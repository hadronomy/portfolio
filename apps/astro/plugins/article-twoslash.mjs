import { rendererRich } from '@shikijs/twoslash';

const text = (value) => ({ type: 'text', value });

/** Keep the parameter name and its description separate, even when either wraps. */
function renderTag(value, context) {
  const parameter =
    context === 'tag:param' && /^(\S+)\s+(?:-\s+)?([\s\S]+)$/.exec(value);
  if (!parameter) return [text(value)];
  return [
    {
      type: 'element',
      tagName: 'samp',
      properties: { class: 'type-parameter' },
      children: [text(parameter[1])],
    },
    text(parameter[2]),
  ];
}

// Only the content scrolls. The pointer stays attached to the name.
const popup = {
  children: (children) => [
    {
      type: 'element',
      tagName: 'span',
      properties: { class: 'type-hint-body' },
      children,
    },
  ],
};

const rich = rendererRich({
  queryRendering: 'line',
  renderMarkdownInline: renderTag,
  hast: {
    hoverPopup: popup,
    errorPopup: popup,
    queryToken: { class: 'type-query-name' },
  },
});

export const articleTwoslash = {
  ...rich,
  lineQuery(query, token) {
    const rows = rich.lineQuery.call(this, query, token);
    for (const row of rows) {
      // The renderer uses spaces for the offset. A measured indent can shrink on phones.
      row.properties.style = `--query-column: ${query.character}ch`;
    }
    return rows;
  },
};
