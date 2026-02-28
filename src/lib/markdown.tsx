/* ═══════════════════════════════════════════════════════
   Markdown – safe renderer
   Supports: code blocks, inline code, bold, italic,
   bold+italic, underline, strikethrough, spoilers,
   block quotes, headers, lists, mentions, links
   ═══════════════════════════════════════════════════════ */

import React, { useState } from 'react';
import type { User, Role, Channel, ServerEmoji, Message } from '@/types';
import { useStore } from '@/store/useStore';

interface RenderCtx {
  users: Record<string, User>;
  roles?: Record<string, Role>;
  channels?: Record<string, Channel>;
  onChannelClick?: (channelId: string) => void;
  serverEmojis?: ServerEmoji[];
  messages?: Record<string, Message[]>;
  onMessageLinkClick?: (channelId: string, messageId: string) => void;
}

export function renderMarkdown(raw: string, ctx: RenderCtx): React.ReactNode[] {
  // First split by code blocks – language tag only applies when followed by a newline
  const codeBlockRe = /```(?:(\w+)\n)([\s\S]*?)```|```([\s\S]*?)```/g;
  const segments: { type: 'text' | 'code'; content: string; lang?: string }[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = codeBlockRe.exec(raw)) !== null) {
    if (match.index > lastIdx) {
      segments.push({ type: 'text', content: raw.slice(lastIdx, match.index) });
    }
    // match[1]+match[2] = with language tag; match[3] = without language tag
    if (match[1] != null) {
      segments.push({ type: 'code', content: match[2], lang: match[1] });
    } else {
      segments.push({ type: 'code', content: match[3] });
    }
    lastIdx = match.index + match[0].length;
  }
  if (lastIdx < raw.length) {
    segments.push({ type: 'text', content: raw.slice(lastIdx) });
  }

  const parts: React.ReactNode[] = [];
  let key = 0;

  for (const seg of segments) {
    if (seg.type === 'code') {
      parts.push(
        <pre
          key={`cb-${key++}`}
          className="my-1 rounded bg-[#2b2d31] border border-[var(--border-subtle)] p-3 text-sm overflow-x-auto"
        >
          <code>{seg.content}</code>
        </pre>
      );
    } else {
      parts.push(...renderBlock(seg.content, ctx, key));
      key += 1000;
    }
  }

  return parts;
}

/* ── Block-level: quotes, headers, lists ───────────── */

function renderBlock(text: string, ctx: RenderCtx, startKey: number): React.ReactNode[] {
  const lines = text.split('\n');
  const nodes: React.ReactNode[] = [];
  let key = startKey;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // ── Block quote: > text  ──
    if (/^>\s/.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^>\s?/, ''));
        i++;
      }
      nodes.push(
        <div
          key={`bq-${key++}`}
          className="pl-3 my-1 border-l-[3px] rounded-[1px]"
          style={{ borderColor: 'var(--text-muted)' }}
        >
          {renderBlock(quoteLines.join('\n'), ctx, key)}
        </div>
      );
      key += 500;
      continue;
    }

    // ── Headers: # ## ### ──
    const headerMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headerMatch) {
      const level = headerMatch[1].length as 1 | 2 | 3;
      const sizes = { 1: 'text-2xl', 2: 'text-xl', 3: 'text-lg' } as const;
      nodes.push(
        <div key={`h-${key++}`} className={`${sizes[level]} font-bold text-dc-primary mt-2 mb-1`}>
          {parseLine(headerMatch[2], ctx, key)}
        </div>
      );
      key += 50;
      i++;
      continue;
    }

    // ── Subtext: -# text (subtext heading) ──
    const subtextMatch = line.match(/^-#\s+(.+)$/);
    if (subtextMatch) {
      nodes.push(
        <div key={`sub-${key++}`} className="text-[12px] text-dc-muted leading-snug mt-0.5">
          {parseLine(subtextMatch[1], ctx, key)}
        </div>
      );
      key += 50;
      i++;
      continue;
    }

    // ── Unordered list: - item or * item ──
    if (/^[\-\*]\s/.test(line)) {
      const listItems: string[] = [];
      while (i < lines.length && /^[\-\*]\s/.test(lines[i])) {
        listItems.push(lines[i].replace(/^[\-\*]\s/, ''));
        i++;
      }
      nodes.push(
        <ul key={`ul-${key++}`} className="list-disc list-inside my-0.5 ml-1">
          {listItems.map((item, li) => (
            <li key={li} className="text-dc-primary">{parseLine(item, ctx, key + li)}</li>
          ))}
        </ul>
      );
      key += listItems.length + 10;
      continue;
    }

    // ── Ordered list: 1. item ──
    if (/^\d+\.\s/.test(line)) {
      const listItems: string[] = [];
      while (i < lines.length && /^\d+\.\s/.test(lines[i])) {
        listItems.push(lines[i].replace(/^\d+\.\s/, ''));
        i++;
      }
      nodes.push(
        <ol key={`ol-${key++}`} className="list-decimal list-inside my-0.5 ml-1">
          {listItems.map((item, li) => (
            <li key={li} className="text-dc-primary">{parseLine(item, ctx, key + li)}</li>
          ))}
        </ol>
      );
      key += listItems.length + 10;
      continue;
    }

    // ── Regular line ──
    if (i > 0) nodes.push(<br key={`br-${key++}`} />);
    nodes.push(...parseLine(line, ctx, key));
    key += 50;
    i++;
  }

  return nodes;
}

/* ── Inline: code, bold+italic, bold, underline, italic, strikethrough, spoilers, mentions, links ── */

function parseLine(text: string, ctx: RenderCtx, startKey: number): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  let key = startKey;

  // Regex with groups ordered by precedence (longer delimiters first)
  // 1=inline code, 2=bold+italic, 3=bold, 4=underline, 5=italic,
  // 6=strikethrough, 7=spoiler, 8=@everyone, 9=@here,
  // 10=user mention (11=userId), 12=role mention (13=roleId),
  // 14=channel mention (15=channelId), 16=msg link (17=chId, 18=msgId),
  // 19=custom emoji (20=name), 21=link
  const re =
    /(`[^`]+`)|(\*\*\*[^*]+\*\*\*)|(\*\*[^*]+\*\*)|(__[^_]+__)|(\*[^*]+\*|_[^_]+_)|(~~[^~]+~~)|(\|\|[^|]+\|\|)|(@everyone)|(@here)|(<@([^>]+)>)|(<@&([^>]+)>)|(<#([^>]+)>)|(<msg:([^:>]+):([^>]+)>)|(:([a-zA-Z0-9_]{2,32}):)|(https?:\/\/[^\s<]+)/g;

  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = re.exec(text)) !== null) {
    if (match.index > lastIdx) {
      tokens.push(text.slice(lastIdx, match.index));
    }

    if (match[1]) {
      // Inline code
      tokens.push(
        <code key={`ic-${key++}`} className="px-1 py-0.5 rounded bg-[#2b2d31] text-[#e8912d] text-[0.85em] font-mono">
          {match[1].slice(1, -1)}
        </code>
      );
    } else if (match[2]) {
      // Bold + Italic ***text***
      tokens.push(
        <strong key={`bi-${key++}`} className="font-bold"><em>{match[2].slice(3, -3)}</em></strong>
      );
    } else if (match[3]) {
      // Bold **text**
      tokens.push(
        <strong key={`b-${key++}`} className="font-bold">{match[3].slice(2, -2)}</strong>
      );
    } else if (match[4]) {
      // Underline __text__
      tokens.push(
        <u key={`u-${key++}`}>{match[4].slice(2, -2)}</u>
      );
    } else if (match[5]) {
      // Italic *text* or _text_
      tokens.push(
        <em key={`i-${key++}`}>{match[5].slice(1, -1)}</em>
      );
    } else if (match[6]) {
      // Strikethrough ~~text~~
      tokens.push(
        <s key={`s-${key++}`} className="text-dc-muted">{match[6].slice(2, -2)}</s>
      );
    } else if (match[7]) {
      // Spoiler ||text||
      tokens.push(<SpoilerText key={`sp-${key++}`} text={match[7].slice(2, -2)} />);
    } else if (match[8]) {
      // @everyone
      tokens.push(
        <span key={`ev-${key++}`} className="rounded px-0.5 font-medium cursor-pointer hover:bg-[var(--mention-hover)]" style={{ backgroundColor: 'var(--mention-bg)', color: '#c9cdfb' }}>
          @everyone
        </span>
      );
    } else if (match[9]) {
      // @here
      tokens.push(
        <span key={`hr-${key++}`} className="rounded px-0.5 font-medium cursor-pointer hover:bg-[var(--mention-hover)]" style={{ backgroundColor: 'var(--mention-bg)', color: '#c9cdfb' }}>
          @here
        </span>
      );
    } else if (match[10]) {
      // User mention <@userId>
      const userId = match[11];
      const user = ctx.users[userId];
      tokens.push(
        <span key={`m-${key++}`} className="rounded px-0.5 font-medium cursor-pointer hover:bg-[var(--mention-hover)]" style={{ backgroundColor: 'var(--mention-bg)', color: '#c9cdfb' }}>
          @{user?.displayName ?? userId}
        </span>
      );
    } else if (match[12]) {
      // Role mention <@&roleId>
      const roleId = match[13];
      const role = ctx.roles?.[roleId];
      tokens.push(
        <span key={`rm-${key++}`} className="rounded px-0.5 font-medium cursor-pointer hover:bg-[var(--mention-hover)]" style={{ backgroundColor: 'var(--mention-bg)', color: role?.color ?? '#c9cdfb' }}>
          @{role?.name ?? roleId}
        </span>
      );
    } else if (match[14]) {
      // Channel mention <#channelId>
      const channelId = match[15];
      const channel = ctx.channels?.[channelId];
      tokens.push(
        <span
          key={`ch-${key++}`}
          className="rounded px-0.5 font-medium cursor-pointer hover:bg-[var(--mention-hover)]"
          style={{ backgroundColor: 'var(--mention-bg)', color: '#c9cdfb' }}
          onClick={() => ctx.onChannelClick?.(channelId)}
        >
          #{channel?.name ?? channelId}
        </span>
      );
    } else if (match[16]) {
      // Message link <msg:channelId:messageId>
      const linkChId = match[17];
      const linkMsgId = match[18];
      const linkChannel = ctx.channels?.[linkChId];
      const linkMsg = ctx.messages?.[linkChId]?.find((m) => m.id === linkMsgId);
      const linkAuthor = linkMsg ? ctx.users[linkMsg.authorId] : null;
      tokens.push(
        <span
          key={`ml-${key++}`}
          className="inline-flex items-center gap-1 rounded px-1 py-0.5 font-medium cursor-pointer hover:bg-[var(--mention-hover)] align-baseline"
          style={{ backgroundColor: 'var(--mention-bg)', color: '#c9cdfb' }}
          onClick={() => {
            ctx.onChannelClick?.(linkChId);
            ctx.onMessageLinkClick?.(linkChId, linkMsgId);
          }}
          title={linkMsg ? `${linkAuthor?.displayName}: ${linkMsg.content.slice(0, 60)}` : 'Jump to message'}
        >
          <span className="text-[inherit]">#</span>
          <span>{linkChannel?.name ?? 'unknown'}</span>
          {linkMsg && (
            <span className="text-[0.85em] opacity-70 truncate max-w-[120px]">
              › {linkMsg.content.slice(0, 30)}{linkMsg.content.length > 30 ? '…' : ''}
            </span>
          )}
        </span>
      );
    } else if (match[19]) {
      // Custom emoji :name:
      const emojiName = match[20];
      const serverEmoji = ctx.serverEmojis?.find((e) => e.name === emojiName);
      if (serverEmoji) {
        tokens.push(
          <img
            key={`se-${key++}`}
            src={serverEmoji.url}
            alt={`:${emojiName}:`}
            title={`:${emojiName}:`}
            className="inline-block w-5 h-5 object-contain align-text-bottom mx-0.5"
          />
        );
      } else {
        // Not a known server emoji, render as-is
        tokens.push(match[0]);
      }
    } else if (match[21]) {
      // Link – detect internal /channels/... URLs and render as in-app navigation
      const url = match[21];
      // Match /channels/... with up to 4 segments
      const internalMatch = url.match(/\/channels\/(@me(?:\/[^/?#]+){0,3}|[^@][^/?#]*(?:\/[^/?#]+){0,3})/);
      if (internalMatch) {
        const internalPath = '/channels/' + internalMatch[1];
        const parts = internalMatch[1].split('/');
        let label: React.ReactNode = url;
        let navPath = internalPath;

        if (parts[0] === '@me') {
          label = parts[1] ? '💬 Direct Message' : '💬 Direct Messages';
        } else {
          const serverId = parts[0];
          const linkChId = parts[1];
          const segment3 = parts[2]; // could be messageId or forumPostId
          const segment4 = parts[3]; // messageId within a forum post
          const channel = linkChId ? ctx.channels?.[linkChId] : null;
          navPath = linkChId ? `/channels/${serverId}/${linkChId}` : `/channels/${serverId}`;

          // Check if this is a forum post link: /channels/server/forumChannel/postId/messageId
          if (channel?.type === 'forum' && segment3) {
            // segment3 = postId, segment4 = messageId (optional)
            navPath = `/channels/${serverId}/${linkChId}/${segment3}`;
            const linkMsg = segment4 ? ctx.messages?.[segment3]?.find((m) => m.id === segment4) : null;
            const linkAuthor = linkMsg ? ctx.users[linkMsg.authorId] : null;
            tokens.push(
              <span
                key={`ml-${key++}`}
                className="inline-flex items-center gap-1 rounded px-1 py-0.5 font-medium cursor-pointer hover:bg-[var(--mention-hover)] align-baseline"
                style={{ backgroundColor: 'var(--mention-bg)', color: '#c9cdfb' }}
                onClick={(e) => {
                  e.preventDefault();
                  window.history.pushState(null, '', navPath);
                  window.dispatchEvent(new PopStateEvent('popstate'));
                }}
                title={linkMsg ? `${linkAuthor?.displayName}: ${linkMsg.content.slice(0, 60)}` : `Forum post in #${channel.name}`}
              >
                <span className="text-[inherit]">#</span>
                <span>{channel.name}</span>
                {linkMsg && (
                  <span className="text-[0.85em] opacity-70 truncate max-w-[120px]">
                    › {linkMsg.content.slice(0, 30)}{linkMsg.content.length > 30 ? '…' : ''}
                  </span>
                )}
              </span>
            );
            lastIdx = match.index + match[0].length;
            continue;
          } else if (segment3 && channel) {
            // Regular message link – render with message preview
            const messageId = segment3;
            const linkMsg = ctx.messages?.[linkChId]?.find((m) => m.id === messageId);
            const linkAuthor = linkMsg ? ctx.users[linkMsg.authorId] : null;
            tokens.push(
              <span
                key={`ml-${key++}`}
                className="inline-flex items-center gap-1 rounded px-1 py-0.5 font-medium cursor-pointer hover:bg-[var(--mention-hover)] align-baseline"
                style={{ backgroundColor: 'var(--mention-bg)', color: '#c9cdfb' }}
                onClick={(e) => {
                  e.preventDefault();
                  window.history.pushState(null, '', navPath);
                  window.dispatchEvent(new PopStateEvent('popstate'));
                  ctx.onChannelClick?.(linkChId);
                  ctx.onMessageLinkClick?.(linkChId, messageId);
                }}
                title={linkMsg ? `${linkAuthor?.displayName}: ${linkMsg.content.slice(0, 60)}` : 'Jump to message'}
              >
                <span className="text-[inherit]">#</span>
                <span>{channel.name}</span>
                {linkMsg && (
                  <span className="text-[0.85em] opacity-70 truncate max-w-[120px]">
                    › {linkMsg.content.slice(0, 30)}{linkMsg.content.length > 30 ? '…' : ''}
                  </span>
                )}
              </span>
            );
            lastIdx = match.index + match[0].length;
            continue;
          } else if (channel) {
            label = `#${channel.name}`;
          }
        }

        tokens.push(
          <a
            key={`il-${key++}`}
            href={navPath}
            className="rounded px-1 py-0.5 font-medium cursor-pointer hover:bg-[var(--mention-hover)] text-dc-link hover:underline"
            style={{ backgroundColor: 'var(--mention-bg)', color: '#c9cdfb' }}
            onClick={(e) => {
              e.preventDefault();
              window.history.pushState(null, '', navPath);
              window.dispatchEvent(new PopStateEvent('popstate'));
            }}
          >
            {label}
          </a>
        );
      } else {
        // Check if this is an invite link for the current app (same origin or /invite/ path)
        const inviteMatch = url.match(/(?:^https?:\/\/[^/]+)?\/invite\/([^/?#]+)/);
        if (inviteMatch) {
          const inviteCode = inviteMatch[1];
          tokens.push(
            <a
              key={`inv-${key++}`}
              href={url}
              className="text-dc-link hover:underline"
              onClick={(e) => {
                e.preventDefault();
                // Handle invite in-app
                const state = useStore.getState();
                const success = state.useInvite(inviteCode);
                if (success) {
                  state.addToast({ message: 'Successfully joined server!', type: 'success' });
                } else {
                  const invite = state.invites.find((inv) => inv.code === inviteCode);
                  if (invite) {
                    const memberKey = `${invite.serverId}:${state.currentUserId}`;
                    if (state.members[memberKey]) {
                      state.setActiveServer(invite.serverId);
                      state.addToast({ message: 'You are already a member of this server.', type: 'info' });
                    } else {
                      state.addToast({ message: 'This invite is invalid or has expired.', type: 'error' });
                    }
                  } else {
                    state.addToast({ message: 'Invalid invite link.', type: 'error' });
                  }
                }
              }}
            >
              {url}
            </a>
          );
        } else {
          tokens.push(
            <a key={`a-${key++}`} href={url} target="_blank" rel="noopener noreferrer" className="text-dc-link hover:underline">
              {url}
            </a>
          );
        }
      }
    }

    lastIdx = match.index + match[0].length;
  }

  if (lastIdx < text.length) {
    tokens.push(text.slice(lastIdx));
  }

  return tokens;
}

/* ── Spoiler component (click to reveal) ──────────── */

const SpoilerText: React.FC<{ text: string }> = ({ text }) => {
  const [revealed, setRevealed] = useState(false);
  return (
    <span
      onClick={() => setRevealed(true)}
      className="rounded px-0.5 cursor-pointer transition-all duration-200"
      style={{
        backgroundColor: revealed ? 'rgba(255,255,255,0.1)' : '#1e1f22',
        color: revealed ? 'inherit' : 'transparent',
      }}
    >
      {text}
    </span>
  );
};
