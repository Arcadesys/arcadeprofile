function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeHref(value: string): string | null {
  const href = value.trim();
  return /^(?:https?:\/\/|mailto:|\/|#)/i.test(href) ? href : null;
}

function inlineMarkdownToHtml(value: string): string {
  let html = escapeHtml(value).replace(/ {2,}\n/g, '<br />').replace(/\n/g, ' ');
  html = html.replace(/!\[([^\]]+)\]\(([^\s)]+)\)/g, (_match, alt: string, src: string) => {
    const safe = safeHref(src);
    return safe ? `<img src="${escapeHtml(safe)}" alt="${escapeHtml(alt)}" />` : escapeHtml(_match);
  });
  html = html.replace(/\[([^\]]+)\]\(([^\s)]+)\)/g, (_match, label: string, href: string) => {
    const safe = safeHref(href);
    return safe ? `<a href="${escapeHtml(safe)}">${label}</a>` : escapeHtml(_match);
  });
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  const protectedMarkup: string[] = [];
  html = html.replace(/<code>[\s\S]*?<\/code>|<[^>]+>/g, (markup) => {
    const token = `\uE000${protectedMarkup.length}\uE001`;
    protectedMarkup.push(markup);
    return token;
  });
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  html = html.replace(/(?<![\w/])_([^_\n]+?)_(?![\w])/g, '<em>$1</em>');
  html = html.replace(/\uE000(\d+)\uE001/g, (_match, index: string) => protectedMarkup[Number(index)] ?? '');
  return html;
}

/**
 * A standalone `![alt](url "caption")` line is a figure; the optional title is
 * its caption. Images inside a paragraph stay inline.
 */
function figureHtml(alt: string, src: string, caption: string | undefined): string | null {
  const safe = safeHref(src);
  if (!safe) return null;
  const image = `<img src="${escapeHtml(safe)}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async" />`;
  const figcaption = caption?.trim() ? `<figcaption>${inlineMarkdownToHtml(caption.trim())}</figcaption>` : '';
  return `<figure>${image}${figcaption}</figure>`;
}

function youtubeLink(id: string, label: string, isWatch: boolean): string {
  const videoUrl = isWatch ? `https://www.youtube.com/watch?v=${id}` : `https://www.youtube.com/shorts/${id}`;
  const safeLabel = escapeHtml(label);
  return `<a href="${videoUrl}" target="_blank" rel="noopener noreferrer">${safeLabel}</a>`;
}

/** Convert the intentionally small repository Markdown contract to safe HTML. */
export function markdownToSafeHtml(markdown: string, options: { allowEmbeds?: boolean } = {}): string {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const blocks: string[] = [];
  let paragraph: string[] = [];
  const flushParagraph = () => {
    if (paragraph.length) blocks.push(`<p>${inlineMarkdownToHtml(paragraph.join('\n'))}</p>`);
    paragraph = [];
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    const heading = /^(#{1,6})\s+(.+)$/.exec(line);
    const list = /^(\s*)(-|\d+\.)\s+(.+)$/.exec(line);
    const youtube = /^@\[youtube(-watch)?\]\(([A-Za-z0-9_-]{11}) "([^"\n]+)"\)$/.exec(line);
    const figure = /^!\[([^\]]+)\]\(([^\s)]+)(?:\s+"([^"\n]*)")?\)$/.exec(line.trim());
    const figureBlock = figure ? figureHtml(figure[1], figure[2], figure[3]) : null;
    if (!line.trim()) {
      flushParagraph();
    } else if (figureBlock) {
      flushParagraph();
      blocks.push(figureBlock);
    } else if (youtube) {
      flushParagraph();
      const [, watch, id, label] = youtube;
      const link = youtubeLink(id, label, Boolean(watch));
      blocks.push(options.allowEmbeds
        ? `<figure class="prose-video"><div class="prose-video__frame"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${escapeHtml(label)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div><figcaption>${link}</figcaption></figure>`
        : `<p>${link}</p>`);
    } else if (heading) {
      flushParagraph();
      const level = heading[1].length;
      blocks.push(`<h${level}>${inlineMarkdownToHtml(heading[2])}</h${level}>`);
    } else if (line === '---') {
      flushParagraph();
      blocks.push('<hr />');
    } else if (line.startsWith('> ')) {
      flushParagraph();
      const quoted: string[] = [];
      while (index < lines.length && lines[index]?.startsWith('> ')) {
        quoted.push((lines[index] ?? '').slice(2));
        index += 1;
      }
      index -= 1;
      const rendered = quoted.map((raw) => {
        const hardBreak = /(?: {2,}|\\)$/.test(raw);
        return {
          html: inlineMarkdownToHtml(hardBreak ? raw.replace(/(?: {2,}|\\)$/, '') : raw),
          hardBreak,
        };
      });
      const quoteBody = rendered.map((line, quoteIndex) => {
        const separator = quoteIndex === 0 ? '' : rendered[quoteIndex - 1].hardBreak ? '<br />' : ' ';
        return separator + line.html;
      }).join('');
      blocks.push(`<blockquote><p>${quoteBody}</p></blockquote>`);
    } else if (list) {
      flushParagraph();
      const ordered = /\d+\./.test(list[2]);
      const items: string[] = [];
      const pattern = ordered ? /^\s*\d+\.\s+(.+)$/ : /^\s*-\s+(.+)$/;
      while (index < lines.length) {
        const item = pattern.exec(lines[index] ?? '');
        if (!item) break;
        items.push(`<li>${inlineMarkdownToHtml(item[1])}</li>`);
        index += 1;
      }
      index -= 1;
      const tag = ordered ? 'ol' : 'ul';
      blocks.push(`<${tag}>${items.join('')}</${tag}>`);
    } else {
      paragraph.push(line);
    }
  }
  flushParagraph();
  return blocks.join('\n');
}

export function markdownToPlaintext(markdown: string, linkTarget?: (href: string) => string | undefined): string {
  const targets: string[] = [];
  return markdown
    .replace(/@\[youtube(?:-watch)?\]\([A-Za-z0-9_-]{11} "([^"\n]+)"\)/g, '$1')
    .replace(/!\[([^\]]*)\]\([^\s)]*(?:\s+"[^"\n]*")?\)/g, '$1')
    .replace(/\[([^\]]+)\]\(([^)]*)\)/g, (_match, label: string, href: string) => {
      const target = linkTarget?.(href);
      if (!target) return label;
      return `${label} (\uE100${targets.push(target) - 1}\uE101)`;
    })
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/^\s*(?:-|\d+\.)\s+/gm, '')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\uE100(\d+)\uE101/g, (token, index: string) => targets[Number(index)] ?? token);
}
