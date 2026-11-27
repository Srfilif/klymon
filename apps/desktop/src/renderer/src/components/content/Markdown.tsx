import { Fragment, useMemo } from 'react';
import { invoke } from '../../lib/api';

/**
 * Minimal, safe Markdown renderer for Modrinth project bodies. No HTML is ever
 * interpreted: the source is parsed as text into React nodes, links open
 * through the system browser and images only load over HTTPS.
 */
export function Markdown({ text }: { text: string }): React.JSX.Element {
  const blocks = useMemo(() => parseBlocks(text.slice(0, 120_000)), [text]);
  return (
    <div className="flex flex-col gap-2 text-[13px] leading-relaxed">
      {blocks.map((block, index) => (
        <Fragment key={index}>{block}</Fragment>
      ))}
    </div>
  );
}

function openExternal(url: string): void {
  void invoke('app:open-external', { url }).catch(() => undefined);
}

function isSafeUrl(url: string): boolean {
  return url.startsWith('https://') || url.startsWith('http://');
}

/** Inline spans: `code`, **bold**, *italic*, ![img](url), [text](url). */
function renderInline(source: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // image | link | code | bold | italic
  const pattern = /!\[([^\]]*)\]\(([^)\s]+)\)|\[([^\]]+)\]\(([^)\s]+)\)|`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  const pushText = (value: string): void => {
    if (value) nodes.push(<Fragment key={`${keyPrefix}-${key++}`}>{value}</Fragment>);
  };
  while ((match = pattern.exec(source)) !== null) {
    pushText(source.slice(last, match.index));
    const [full, imgAlt, imgUrl, linkText, linkUrl, code, bold, italic] = match;
    if (imgUrl !== undefined && isSafeUrl(imgUrl) && imgUrl.startsWith('https://')) {
      nodes.push(
        <img
          key={`${keyPrefix}-${key++}`}
          src={imgUrl}
          alt={imgAlt ?? ''}
          loading="lazy"
          className="my-1 max-h-72 rounded-md border border-border/60 object-contain"
        />,
      );
    } else if (linkUrl !== undefined) {
      if (isSafeUrl(linkUrl)) {
        nodes.push(
          <button
            key={`${keyPrefix}-${key++}`}
            type="button"
            onClick={() => openExternal(linkUrl)}
            className="focus-ring text-primary underline underline-offset-2"
          >
            {linkText}
          </button>,
        );
      } else {
        pushText(linkText ?? full);
      }
    } else if (code !== undefined) {
      nodes.push(
        <code key={`${keyPrefix}-${key++}`} className="rounded bg-muted px-1 py-0.5 font-mono text-[12px]">
          {code}
        </code>,
      );
    } else if (bold !== undefined) {
      nodes.push(<strong key={`${keyPrefix}-${key++}`}>{bold}</strong>);
    } else if (italic !== undefined) {
      nodes.push(<em key={`${keyPrefix}-${key++}`}>{italic}</em>);
    } else {
      pushText(full);
    }
    last = match.index + full.length;
  }
  pushText(source.slice(last));
  return nodes;
}

function parseBlocks(source: string): React.ReactNode[] {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let paragraph: string[] = [];
  let list: string[] | null = null;
  let code: string[] | null = null;
  let codeFence = '';

  const flushParagraph = (): void => {
    if (paragraph.length === 0) return;
    blocks.push(<p key={blocks.length}>{renderInline(paragraph.join(' '), `p${blocks.length}`)}</p>);
    paragraph = [];
  };
  const flushList = (): void => {
    if (!list || list.length === 0) {
      list = null;
      return;
    }
    const items = list;
    list = null;
    blocks.push(
      <ul key={blocks.length} className="flex list-disc flex-col gap-0.5 pl-5">
        {items.map((item, index) => (
          <li key={index}>{renderInline(item, `li${blocks.length}-${index}`)}</li>
        ))}
      </ul>,
    );
  };
  const flushCode = (): void => {
    if (!code) return;
    const content = code.join('\n');
    code = null;
    blocks.push(
      <pre key={blocks.length} className="overflow-x-auto rounded-md border border-border/60 bg-muted/50 p-3 font-mono text-[12px]">
        {content}
      </pre>,
    );
  };

  for (const line of lines) {
    const fence = /^(`{3,}|~{3,})/.exec(line.trim());
    if (code) {
      if (fence && line.trim().startsWith(codeFence)) {
        flushCode();
      } else {
        code.push(line);
      }
      continue;
    }
    if (fence) {
      flushParagraph();
      flushList();
      code = [];
      codeFence = fence[1] ?? '```';
      continue;
    }
    if (line.trim() === '') {
      flushParagraph();
      flushList();
      continue;
    }
    const heading = /^(#{1,4})\s+(.*)$/.exec(line);
    if (heading) {
      flushParagraph();
      flushList();
      const level = heading[1]?.length ?? 1;
      const text = heading[2] ?? '';
      const sizes = ['text-lg font-bold', 'text-[15px] font-bold', 'text-sm font-semibold', 'text-[13px] font-semibold'];
      blocks.push(<p key={blocks.length} className={sizes[Math.min(level, 4) - 1]}>{renderInline(text, `h${blocks.length}`)}</p>);
      continue;
    }
    const quote = /^>\s?(.*)$/.exec(line);
    if (quote) {
      flushParagraph();
      flushList();
      blocks.push(
        <blockquote key={blocks.length} className="border-l-2 border-primary/50 pl-3 text-muted-foreground">
          {renderInline(quote[1] ?? '', `q${blocks.length}`)}
        </blockquote>,
      );
      continue;
    }
    const bullet = /^[-*+]\s+(.*)$/.exec(line);
    if (bullet) {
      flushParagraph();
      if (!list) list = [];
      list.push(bullet[1] ?? '');
      continue;
    }
    const ordered = /^\d+[.)]\s+(.*)$/.exec(line);
    if (ordered) {
      flushParagraph();
      if (!list) list = [];
      list.push(ordered[1] ?? '');
      continue;
    }
    const tableRow = /^\|.*\|\s*$/.test(line);
    if (tableRow) {
      // Tables degrade to plain lines instead of breaking the layout.
      flushParagraph();
      flushList();
      blocks.push(
        <p key={blocks.length} className="text-muted-foreground">
          {line.replace(/\|/g, ' ').replace(/\s+/g, ' ').trim()}
        </p>,
      );
      continue;
    }
    if (list) flushList();
    paragraph.push(line.trim());
  }
  flushParagraph();
  flushList();
  flushCode();
  return blocks;
}
