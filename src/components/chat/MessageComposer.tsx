/* ═══════════════════════════════════════════════════════
   Message Composer – input, attachments, emoji, gif, sticker
   ═══════════════════════════════════════════════════════ */

import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import clsx from 'clsx';
import {
  PlusCircle, Smile, X, Image as ImageIcon, AtSign,
  Hash as HashIcon, Send, StickerIcon, Bold, Italic,
  Underline, Strikethrough, Code, EyeOff, ClipboardPaste,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { usePermissions } from '@/lib/usePermissions';
import { EmojiPicker } from '../pickers/EmojiPicker';
import { GifPicker } from '../pickers/GifPicker';
import { StickerPicker } from '../pickers/StickerPicker';
import type { Attachment } from '@/types';

interface Props {
  channelId: string;
}

export const MessageComposer: React.FC<Props> = ({ channelId }) => {
  const [content, setContent] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [showGif, setShowGif] = useState(false);
  const [showSticker, setShowSticker] = useState(false);
  const [showFormatMenu, setShowFormatMenu] = useState<{ x: number; y: number } | null>(null);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sendMessage = useStore((s) => s.sendMessage);
  const replyingToId = useStore((s) => s.replyingToId);
  const setReplyingTo = useStore((s) => s.setReplyingTo);
  const editingMessageId = useStore((s) => s.editingMessageId);
  const setEditingMessage = useStore((s) => s.setEditingMessage);
  const editMessage = useStore((s) => s.editMessage);
  const messages = useStore((s) => s.messages[channelId] ?? []);
  const users = useStore((s) => s.users);
  const currentUserId = useStore((s) => s.currentUserId);
  const channels = useStore((s) => s.channels);
  const dms = useStore((s) => s.dms);
  const setTyping = useStore((s) => s.setTyping);
  const roles = useStore((s) => s.roles);
  const members = useStore((s) => s.members);
  const activeServerId = useStore((s) => s.activeServerId);
  const pendingMention = useStore((s) => s.pendingMention);
  const setPendingMention = useStore((s) => s.setPendingMention);
  const { canSend, canAttach } = usePermissions(channelId);

  /* ── Pending mention from context menu ─── */
  useEffect(() => {
    if (pendingMention) {
      setContent((prev) => {
        const space = prev.length > 0 && !prev.endsWith(' ') ? ' ' : '';
        return prev + space + pendingMention + ' ';
      });
      setPendingMention(null);
      // Focus textarea
      setTimeout(() => textareaRef.current?.focus(), 0);
    }
  }, [pendingMention, setPendingMention]);

  /* ── @mention autocomplete state ─────────── */
  const [mentionQuery, setMentionQuery] = useState<string | null>(null); // null = popup hidden
  const [mentionIdx, setMentionIdx] = useState(0); // selected index in popup
  const mentionAnchor = useRef<number | null>(null); // cursor position of the `@` char
  const popupRef = useRef<HTMLDivElement>(null);

  /* ── #channel autocomplete state ─────────── */
  const [channelQuery, setChannelQuery] = useState<string | null>(null);
  const [channelIdx, setChannelIdx] = useState(0);
  const channelAnchor = useRef<number | null>(null);
  const channelPopupRef = useRef<HTMLDivElement>(null);
  const servers = useStore((s) => s.servers);
  const categories = useStore((s) => s.categories);

  /* ── Compute mention suggestions ─────────── */
  type MentionItem = { type: 'special' | 'user' | 'role'; id: string; label: string; color?: string; subtext?: string };

  const mentionItems: MentionItem[] = useMemo(() => {
    if (mentionQuery === null) return [];
    const q = mentionQuery.toLowerCase();

    const items: MentionItem[] = [];

    // @everyone / @here
    if ('everyone'.startsWith(q)) items.push({ type: 'special', id: 'everyone', label: '@everyone', subtext: 'Notify all members' });
    if ('here'.startsWith(q)) items.push({ type: 'special', id: 'here', label: '@here', subtext: 'Notify online members' });

    // Users in the current server
    if (activeServerId) {
      const serverMembers = Object.values(members).filter((m) => m.serverId === activeServerId);
      for (const mem of serverMembers) {
        const user = users[mem.userId];
        if (!user) continue;
        if (user.displayName.toLowerCase().includes(q)) {
          items.push({ type: 'user', id: user.id, label: user.displayName, color: user.avatarColor });
        }
      }
    } else {
      // DM context – show all users
      for (const user of Object.values(users)) {
        if (user.displayName.toLowerCase().includes(q)) {
          items.push({ type: 'user', id: user.id, label: user.displayName, color: user.avatarColor });
        }
      }
    }

    // Roles
    if (activeServerId) {
      const serverRoles = Object.values(roles).filter((r) => r.serverId === activeServerId);
      for (const role of serverRoles) {
        if (role.name.toLowerCase().includes(q)) {
          items.push({ type: 'role', id: role.id, label: `@${role.name}`, color: role.color });
        }
      }
    }

    return items.slice(0, 15);
  }, [mentionQuery, activeServerId, members, users, roles]);

  /* ── Compute channel suggestions ─────────── */
  type ChannelItem = { id: string; name: string; categoryName?: string };

  const channelItems: ChannelItem[] = useMemo(() => {
    if (channelQuery === null) return [];
    const q = channelQuery.toLowerCase();

    const items: ChannelItem[] = [];

    if (activeServerId) {
      const server = servers[activeServerId];
      if (server) {
        for (const catId of server.categoryIds) {
          const cat = categories[catId];
          if (!cat) continue;
          for (const chId of cat.channelIds) {
            const ch = channels[chId];
            if (!ch || ch.type !== 'text') continue;
            if (ch.name.toLowerCase().includes(q)) {
              items.push({ id: ch.id, name: ch.name, categoryName: cat.name });
            }
          }
        }
      }
    }

    return items.slice(0, 15);
  }, [channelQuery, activeServerId, servers, categories, channels]);

  /* ── Insert a selected channel ─────────── */
  const insertChannel = useCallback((item: ChannelItem) => {
    const anchorPos = channelAnchor.current;
    if (anchorPos === null) return;
    const before = content.slice(0, anchorPos);
    const afterCursor = content.slice(anchorPos + 1 + (channelQuery?.length ?? 0));

    const inserted = `<#${item.id}> `;
    const newContent = before + inserted + afterCursor;
    setContent(newContent);
    setChannelQuery(null);
    channelAnchor.current = null;
    setChannelIdx(0);

    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        const cursorPos = before.length + inserted.length;
        textareaRef.current.selectionStart = cursorPos;
        textareaRef.current.selectionEnd = cursorPos;
      }
    }, 0);
  }, [content, channelQuery]);

  /* ── Insert a selected mention ─────────── */
  const insertMention = useCallback((item: MentionItem) => {
    const anchorPos = mentionAnchor.current;
    if (anchorPos === null) return;
    const before = content.slice(0, anchorPos); // text before the @
    const afterCursor = content.slice(anchorPos + 1 + (mentionQuery?.length ?? 0)); // text after typed query

    let inserted: string;
    if (item.type === 'special') {
      inserted = `@${item.id} `; // @everyone or @here (literal)
    } else if (item.type === 'user') {
      inserted = `<@${item.id}> `;
    } else {
      inserted = `<@&${item.id}> `;
    }

    const newContent = before + inserted + afterCursor;
    setContent(newContent);
    setMentionQuery(null);
    mentionAnchor.current = null;
    setMentionIdx(0);

    // Restore focus & cursor position
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        const cursorPos = before.length + inserted.length;
        textareaRef.current.selectionStart = cursorPos;
        textareaRef.current.selectionEnd = cursorPos;
      }
    }, 0);
  }, [content, mentionQuery]);

  const replyMsg = replyingToId ? messages.find((m) => m.id === replyingToId) : null;
  const replyAuthor = replyMsg ? users[replyMsg.authorId] : null;

  const channel = channels[channelId];
  const dm = dms[channelId];
  const placeholder = channel
    ? `Message #${channel.name}`
    : dm
      ? 'Type a message...'
      : 'Type a message...';

  /* ── Wrap selected text with formatting delimiters ── */
  const wrapSelection = useCallback((prefix: string, suffix: string) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const before = content.slice(0, start);
    const selected = content.slice(start, end);
    const after = content.slice(end);
    const newText = `${before}${prefix}${selected || 'text'}${suffix}${after}`;
    setContent(newText);
    // place cursor inside the delimiters if nothing was selected
    requestAnimationFrame(() => {
      ta.focus();
      if (selected) {
        ta.selectionStart = start;
        ta.selectionEnd = start + prefix.length + selected.length + suffix.length;
      } else {
        ta.selectionStart = start + prefix.length;
        ta.selectionEnd = start + prefix.length + 4; // 'text'
      }
    });
    setShowFormatMenu(null);
  }, [content]);

  /* ── Right-click context menu on textarea ── */
  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setShowFormatMenu({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  }, []);

  /* ── Close format menu on outside click / key ── */
  useEffect(() => {
    if (!showFormatMenu) return;
    const close = () => setShowFormatMenu(null);
    window.addEventListener('click', close);
    window.addEventListener('keydown', close);
    return () => { window.removeEventListener('click', close); window.removeEventListener('keydown', close); };
  }, [showFormatMenu]);

  /* ── Send a sticker or GIF (no text required) ── */
  const sendSpecial = useCallback((extra: { stickerId?: string; gifUrl?: string }) => {
    sendMessage(channelId, '', undefined, replyingToId ?? undefined, undefined, extra);
    if (replyingToId) setReplyingTo(null);
    textareaRef.current?.focus();
  }, [channelId, replyingToId, sendMessage, setReplyingTo]);

  const handleSend = useCallback(() => {
    if (!canSend) return;
    const text = content.trim();
    if (!text && attachments.length === 0) return;
    sendMessage(channelId, text, undefined, replyingToId ?? undefined, attachments.length > 0 ? attachments : undefined);
    setContent('');
    setAttachments([]);
    setMentionQuery(null);
    mentionAnchor.current = null;
    setChannelQuery(null);
    channelAnchor.current = null;
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    textareaRef.current?.focus();
  }, [content, attachments, channelId, replyingToId, sendMessage]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Channel popup navigation
    if (channelQuery !== null && channelItems.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setChannelIdx((i) => (i + 1) % channelItems.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setChannelIdx((i) => (i - 1 + channelItems.length) % channelItems.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        insertChannel(channelItems[channelIdx]);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setChannelQuery(null);
        channelAnchor.current = null;
        return;
      }
    }

    // Mention popup navigation
    if (mentionQuery !== null && mentionItems.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setMentionIdx((i) => (i + 1) % mentionItems.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setMentionIdx((i) => (i - 1 + mentionItems.length) % mentionItems.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        insertMention(mentionItems[mentionIdx]);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setMentionQuery(null);
        mentionAnchor.current = null;
        return;
      }
    }

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
      return;
    }

    // Up arrow to edit last own message (when content is empty)
    if (e.key === 'ArrowUp' && content === '') {
      const myMessages = messages.filter((m) => m.authorId === currentUserId);
      if (myMessages.length > 0) {
        const last = myMessages[myMessages.length - 1];
        setEditingMessage(last.id);
      }
    }
  };

  const handleInput = (val: string) => {
    setContent(val);
    // Typing indicator
    if (val.length > 0) {
      setTyping(channelId, currentUserId, true);
    } else {
      setTyping(channelId, currentUserId, false);
    }

    // @mention detection
    const cursorPos = textareaRef.current?.selectionStart ?? val.length;
    const textBeforeCursor = val.slice(0, cursorPos);
    // Find the last @ that isn't part of an already-completed mention (i.e. <@...)
    const atIdx = textBeforeCursor.lastIndexOf('@');
    if (atIdx >= 0) {
      // Make sure it's not inside a <@mention> tag
      const charBefore = atIdx > 0 ? textBeforeCursor[atIdx - 1] : ' ';
      if (charBefore !== '<') {
        // Also check the char before @ is a space, newline, or start of string
        if (atIdx === 0 || /[\s]/.test(charBefore)) {
          const query = textBeforeCursor.slice(atIdx + 1);
          // Only allow alphanumeric + spaces in the query, no newlines
          if (/^[a-zA-Z0-9_ ]{0,30}$/.test(query)) {
            setMentionQuery(query);
            mentionAnchor.current = atIdx;
            setMentionIdx(0);
            return;
          }
        }
      }
    }
    // Close popup if no valid @ found
    setMentionQuery(null);
    mentionAnchor.current = null;

    // #channel detection
    const hashIdx = textBeforeCursor.lastIndexOf('#');
    if (hashIdx >= 0) {
      const charBeforeHash = hashIdx > 0 ? textBeforeCursor[hashIdx - 1] : ' ';
      // Make sure it's not inside a <#channel> tag
      if (charBeforeHash !== '<') {
        if (hashIdx === 0 || /[\s]/.test(charBeforeHash)) {
          const chQuery = textBeforeCursor.slice(hashIdx + 1);
          if (/^[a-zA-Z0-9_\- ]{0,30}$/.test(chQuery)) {
            setChannelQuery(chQuery);
            channelAnchor.current = hashIdx;
            setChannelIdx(0);
            return;
          }
        }
      }
    }
    // Close channel popup if no valid # found
    setChannelQuery(null);
    channelAnchor.current = null;
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    for (const file of Array.from(files)) {
      const reader = new FileReader();
      reader.onload = () => {
        setAttachments((prev) => [
          ...prev,
          {
            name: file.name,
            url: reader.result as string,
            type: file.type,
            size: file.size,
          },
        ]);
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const removeAttachment = (idx: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== idx));
  };

  // Auto-resize textarea
  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    handleInput(e.target.value);
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 200) + 'px';
  };

  return (
    <div className="px-4 pb-6 pt-2 shrink-0">
      {/* Reply bar */}
      {replyMsg && replyAuthor && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-t-lg text-sm" style={{ backgroundColor: 'var(--bg-secondary)' }}>
          <span className="text-dc-muted">Replying to</span>
          <span className="font-medium text-dc-primary">{replyAuthor.displayName}</span>
          <span className="text-dc-muted truncate flex-1">{replyMsg.content.slice(0, 60)}</span>
          <button onClick={() => setReplyingTo(null)} className="text-dc-muted hover:text-dc-primary p-0.5">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Attachment preview */}
      {attachments.length > 0 && (
        <div className="flex gap-2 px-3 py-2 bg-dc-secondary rounded-t-lg flex-wrap">
          {attachments.map((att, i) => (
            <div key={i} className="relative group/att">
              {att.type.startsWith('image/') ? (
                <img src={att.url} alt={att.name} className="h-20 rounded-md object-cover" />
              ) : (
                <div className="h-20 px-4 flex items-center rounded-md bg-dc-hover text-sm text-dc-secondary">
                  {att.name}
                </div>
              )}
              <button
                onClick={() => removeAttachment(i)}
                className="absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center bg-[var(--red)] text-white opacity-0 group-hover/att:opacity-100 transition-opacity"
              >
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Composer bar */}
      <div
        className="relative flex items-end gap-2 rounded-lg px-3 py-1"
        style={{
          backgroundColor: 'var(--input-bg)',
          borderTopLeftRadius: replyMsg || attachments.length > 0 ? 0 : undefined,
          borderTopRightRadius: replyMsg || attachments.length > 0 ? 0 : undefined,
        }}
      >
        {/* @mention autocomplete popup */}
        {mentionQuery !== null && mentionItems.length > 0 && (
          <div
            ref={popupRef}
            className="absolute left-0 right-0 bottom-full mb-1 rounded-lg shadow-lg overflow-hidden z-50"
            style={{ backgroundColor: 'var(--bg-floating)', border: '1px solid var(--border-subtle)' }}
          >
            <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              {activeServerId ? 'Members, Roles & More' : 'Users'}
            </div>
            <div className="max-h-[200px] overflow-y-auto">
              {mentionItems.map((item, idx) => (
                <button
                  key={`${item.type}-${item.id}`}
                  ref={idx === mentionIdx ? (el) => el?.scrollIntoView({ block: 'nearest' }) : undefined}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-sm transition-colors text-left"
                  style={{
                    backgroundColor: idx === mentionIdx ? 'var(--bg-modifier-selected)' : 'transparent',
                    color: 'var(--text-primary)',
                  }}
                  onMouseEnter={() => setMentionIdx(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault(); // prevent textarea blur
                    insertMention(item);
                  }}
                >
                  {item.type === 'user' && (
                    <div className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] text-white shrink-0" style={{ backgroundColor: item.color }}>
                      {item.label[0]?.toUpperCase()}
                    </div>
                  )}
                  {item.type === 'role' && (
                    <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0" style={{ border: `2px solid ${item.color}` }}>
                      <AtSign size={12} style={{ color: item.color }} />
                    </div>
                  )}
                  {item.type === 'special' && (
                    <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: 'var(--brand)' }}>
                      <AtSign size={12} className="text-white" />
                    </div>
                  )}
                  <div className="flex flex-col min-w-0">
                    <span className="font-medium truncate" style={{ color: item.type === 'role' ? item.color : undefined }}>
                      {item.label}
                    </span>
                    {item.subtext && (
                      <span className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>{item.subtext}</span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
        {/* #channel autocomplete popup */}
        {channelQuery !== null && channelItems.length > 0 && (
          <div
            ref={channelPopupRef}
            className="absolute left-0 right-0 bottom-full mb-1 rounded-lg shadow-lg overflow-hidden z-50"
            style={{ backgroundColor: 'var(--bg-floating)', border: '1px solid var(--border-subtle)' }}
          >
            <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Text Channels
            </div>
            <div className="max-h-[200px] overflow-y-auto">
              {channelItems.map((item, idx) => (
                <button
                  key={item.id}
                  ref={idx === channelIdx ? (el) => el?.scrollIntoView({ block: 'nearest' }) : undefined}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-sm transition-colors text-left"
                  style={{
                    backgroundColor: idx === channelIdx ? 'var(--bg-modifier-selected)' : 'transparent',
                    color: 'var(--text-primary)',
                  }}
                  onMouseEnter={() => setChannelIdx(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    insertChannel(item);
                  }}
                >
                  <HashIcon size={16} className="shrink-0" style={{ color: 'var(--text-muted)' }} />
                  <div className="flex flex-col min-w-0">
                    <span className="font-medium truncate">{item.name}</span>
                    {item.categoryName && (
                      <span className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>{item.categoryName}</span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
        <button
          onClick={() => canAttach && fileInputRef.current?.click()}
          className={clsx(
            'p-1.5 transition-colors mb-0.5',
            canAttach ? 'text-dc-interactive hover:text-dc-interactive-hover' : 'text-dc-muted cursor-not-allowed opacity-50'
          )}
          aria-label="Attach file"
        >
          <PlusCircle size={20} />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,.pdf,.txt,.md"
          className="hidden"
          onChange={handleFileSelect}
        />

        <textarea
          ref={textareaRef}
          value={content}
          onChange={handleTextareaChange}
          onKeyDown={handleKeyDown}
          onContextMenu={handleContextMenu}
          placeholder={canSend ? placeholder : 'You do not have permission to send messages in this channel'}
          disabled={!canSend}
          rows={1}
          className="flex-1 bg-transparent text-dc-primary placeholder:text-dc-muted text-[15px] resize-none outline-none py-2 pl-1 max-h-[200px] leading-[1.375rem] disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ caretColor: 'var(--text-primary)' }}
        />

        {/* ── Right-click format menu ── */}
        {showFormatMenu && (
          <div
            className="absolute z-[60] rounded-lg shadow-lg py-1 min-w-[160px]"
            style={{
              left: showFormatMenu.x,
              bottom: `calc(100% - ${showFormatMenu.y}px + 8px)`,
              backgroundColor: 'var(--bg-floating)',
              border: '1px solid var(--border-subtle)',
            }}
            onMouseDown={(e) => e.preventDefault()}
          >
            {[
              { icon: <ClipboardPaste size={16} />, label: 'Paste', action: async () => { const t = await navigator.clipboard.readText(); setContent((c) => c + t); setShowFormatMenu(null); } },
              { divider: true },
              { icon: <Bold size={16} />, label: 'Bold', action: () => wrapSelection('**', '**') },
              { icon: <Italic size={16} />, label: 'Italic', action: () => wrapSelection('*', '*') },
              { icon: <Underline size={16} />, label: 'Underline', action: () => wrapSelection('__', '__') },
              { icon: <Strikethrough size={16} />, label: 'Strikethrough', action: () => wrapSelection('~~', '~~') },
              { icon: <EyeOff size={16} />, label: 'Spoiler', action: () => wrapSelection('||', '||') },
              { icon: <Code size={16} />, label: 'Code', action: () => wrapSelection('`', '`') },
            ].map((item, i) =>
              'divider' in item ? (
                <div key={i} className="my-1 mx-2 border-t" style={{ borderColor: 'var(--border-subtle)' }} />
              ) : (
                <button
                  key={i}
                  className="w-full flex items-center gap-2.5 px-3 py-1.5 text-sm hover:bg-[var(--bg-modifier-hover)] transition-colors text-left"
                  style={{ color: 'var(--text-primary)' }}
                  onClick={item.action}
                >
                  <span style={{ color: 'var(--text-muted)' }}>{item.icon}</span>
                  {item.label}
                </button>
              )
            )}
          </div>
        )}

        {/* ── GIF button ── */}
        <div className="relative mb-0.5">
          <button
            onClick={() => { setShowGif(!showGif); setShowSticker(false); setShowEmoji(false); }}
            className="p-1.5 text-dc-interactive hover:text-dc-interactive-hover transition-colors"
            aria-label="GIF"
          >
            <span className="text-[13px] font-bold leading-none px-0.5 border rounded" style={{ borderColor: 'currentColor' }}>GIF</span>
          </button>
          {showGif && (
            <GifPicker
              onSelect={(url) => {
                sendSpecial({ gifUrl: url });
                setShowGif(false);
              }}
              onClose={() => setShowGif(false)}
            />
          )}
        </div>

        {/* ── Sticker button ── */}
        <div className="relative mb-0.5">
          <button
            onClick={() => { setShowSticker(!showSticker); setShowGif(false); setShowEmoji(false); }}
            className="p-1.5 text-dc-interactive hover:text-dc-interactive-hover transition-colors"
            aria-label="Sticker"
          >
            <StickerIcon size={20} />
          </button>
          {showSticker && (
            <StickerPicker
              onSelect={(sticker) => {
                sendSpecial({ stickerId: sticker.id });
                setShowSticker(false);
              }}
              onClose={() => setShowSticker(false)}
            />
          )}
        </div>

        {/* ── Emoji button ── */}
        <div className="relative mb-0.5">
          <button
            onClick={() => { setShowEmoji(!showEmoji); setShowGif(false); setShowSticker(false); }}
            className="p-1.5 text-dc-interactive hover:text-dc-interactive-hover transition-colors"
            aria-label="Emoji"
          >
            <Smile size={20} />
          </button>
          {showEmoji && (
            <EmojiPicker
              onSelect={(emoji) => {
                setContent((c) => c + emoji);
                textareaRef.current?.focus();
              }}
              onClose={() => setShowEmoji(false)}
            />
          )}
        </div>

        {/* ── Send button ── */}
        {(content.trim().length > 0 || attachments.length > 0) && (
          <button
            onClick={handleSend}
            className="p-1.5 mb-0.5 rounded transition-colors"
            style={{ color: 'white', backgroundColor: 'var(--brand)' }}
            aria-label="Send message"
          >
            <Send size={18} />
          </button>
        )}
      </div>
    </div>
  );
};
