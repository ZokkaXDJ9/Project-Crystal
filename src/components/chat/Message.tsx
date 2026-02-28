/* ═══════════════════════════════════════════════════════
   Message – single message row
   ═══════════════════════════════════════════════════════ */

import React, { useState, useCallback, useRef, useEffect } from 'react';
import clsx from 'clsx';
import {
  Smile, MessageSquare, Pin, Pencil, Trash2, Reply, MoreHorizontal,
  Copy, Link, Hash, Bell, Eye,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Avatar } from '../ui/Avatar';
import { UserProfilePopup } from '../user/UserProfilePopup';
import { FullProfileModal } from '../user/FullProfileModal';
import { renderMarkdown } from '@/lib/markdown';
import { formatTimestamp, formatShortTime } from '@/lib/utils';
import { EmojiPicker } from '../pickers/EmojiPicker';
import { useContextMenu, ContextMenu } from '../ui/ContextMenu';
import { usePermissions } from '@/lib/usePermissions';
import { ConfirmModal } from '../ui/InputModal';
import { getStickerImageUrl } from '../pickers/StickerPicker';
import { buildUserContextSections } from '../user/UserContextMenu';
import type { ContextMenuSection } from '../ui/ContextMenu';
import type { Message as MessageType } from '@/types';

interface Props {
  message: MessageType;
  isGrouped: boolean;
  channelId: string;
}

export const MessageComponent: React.FC<Props> = ({ message, isGrouped, channelId }) => {
  const users = useStore((s) => s.users);
  const currentUserId = useStore((s) => s.currentUserId);
  const messages = useStore((s) => s.messages[channelId] ?? []);
  const allMessages = useStore((s) => s.messages);
  const roles = useStore((s) => s.roles);
  const channels = useStore((s) => s.channels);
  const members = useStore((s) => s.members);
  const threads = useStore((s) => s.threads);
  const servers = useStore((s) => s.servers);
  const stickers = useStore((s) => s.stickers);
  const forumPosts = useStore((s) => s.forumPosts);
  const addReaction = useStore((s) => s.addReaction);
  const removeReaction = useStore((s) => s.removeReaction);
  const deleteMessage = useStore((s) => s.deleteMessage);
  const togglePin = useStore((s) => s.togglePin);
  const setReplyingTo = useStore((s) => s.setReplyingTo);
  const setEditingMessage = useStore((s) => s.setEditingMessage);
  const editMessage = useStore((s) => s.editMessage);
  const setActiveThread = useStore((s) => s.setActiveThread);
  const setActiveChannel = useStore((s) => s.setActiveChannel);
  const openSidePanel = useStore((s) => s.openSidePanel);
  const openThreadPreview = useStore((s) => s.openThreadPreview);
  const editingMessageId = useStore((s) => s.editingMessageId);
  const activeServerId = useStore((s) => s.activeServerId);
  const density = useStore((s) => s.density);
  const isCompact = density === 'compact';
  const { canManageMessages, canPinMessages, canCreateThreads, canAddReactions } = usePermissions(channelId);

  // Get server emojis for markdown rendering
  const serverEmojis = activeServerId ? servers[activeServerId]?.emojis : undefined;
  const markdownCtx = { users, roles, channels, onChannelClick: setActiveChannel, serverEmojis, messages: allMessages };

  const [hovered, setHovered] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [emojiDirection, setEmojiDirection] = useState<'up' | 'down'>('up');
  const [showActions, setShowActions] = useState(false);
  const [editContent, setEditContent] = useState(message.content);
  const [profilePopup, setProfilePopup] = useState<{ userId: string; rect: { top: number; left: number; bottom: number } } | null>(null);
  const [fullProfileUserId, setFullProfileUserId] = useState<string | null>(null);
  const [showPinConfirm, setShowPinConfirm] = useState(false);
  const ctxMenu = useContextMenu();
  const nameCtxMenu = useContextMenu();

  const emojiAnchorRef = useRef<HTMLDivElement>(null);

  // Compute direction when emoji picker opens
  useEffect(() => {
    if (showEmojiPicker && emojiAnchorRef.current) {
      const rect = emojiAnchorRef.current.getBoundingClientRect();
      // The picker is ~340px tall (search bar + emoji grid)
      const pickerHeight = 340;
      const spaceAbove = rect.top;
      const spaceBelow = window.innerHeight - rect.bottom;
      setEmojiDirection(spaceAbove < pickerHeight && spaceBelow > spaceAbove ? 'down' : 'up');
    }
  }, [showEmojiPicker]);

  const handleNameClick = useCallback((userId: string, e: React.MouseEvent) => {
    const rect = (e.target as HTMLElement).getBoundingClientRect();
    setProfilePopup({ userId, rect: { top: rect.top, left: rect.left, bottom: rect.bottom } });
  }, []);

  const handleNameContext = useCallback((userId: string, e: React.MouseEvent) => {
    const sections = buildUserContextSections({
      userId,
      onProfile: () => setFullProfileUserId(userId),
      onOpenNote: () => setFullProfileUserId(userId),
      serverId: activeServerId ?? undefined,
    });
    nameCtxMenu.open(e, sections);
  }, [nameCtxMenu, activeServerId]);

  const author = users[message.authorId];
  const isMe = message.authorId === currentUserId;
  const isEditing = editingMessageId === message.id;

  // Reply context
  const replyMsg = message.replyToId ? messages.find((m) => m.id === message.replyToId) : null;
  const replyAuthor = replyMsg ? users[replyMsg.authorId] : null;

  // Thread info
  const thread = Object.values(threads).find((t) => t.parentMessageId === message.id);

  // Author role color
  let authorColor = 'var(--text-primary)';
  if (activeServerId && author) {
    const memberKey = `${activeServerId}:${author.id}`;
    const member = members[memberKey];
    if (member) {
      const memberRoles = member.roleIds
        .map((rid) => roles[rid])
        .filter(Boolean)
        .sort((a, b) => b.position - a.position);
      if (memberRoles.length > 0 && memberRoles[0].name !== '@everyone') {
        authorColor = memberRoles[0].color;
      }
    }
  }

  const handleEditSave = () => {
    if (editContent.trim() && editContent !== message.content) {
      editMessage(channelId, message.id, editContent.trim());
    } else {
      setEditingMessage(null);
    }
  };

  const buildMessageContextMenu = useCallback((): ContextMenuSection[] => {
    const sections: ContextMenuSection[] = [];
    // Section 1: React, Reply, Thread
    sections.push({
      items: [
        ...(canAddReactions ? [{ id: 'react', label: 'Add Reaction', icon: <Smile size={16} />, onClick: () => setShowEmojiPicker(true) }] : []),
        { id: 'reply', label: 'Reply', icon: <Reply size={16} />, onClick: () => setReplyingTo(message.id) },
        ...(!thread && canCreateThreads ? [{ id: 'thread', label: 'Create Thread', icon: <MessageSquare size={16} />, onClick: () => openThreadPreview(channelId, message.id, message.content.slice(0, 30) + '...') }] : []),
      ],
    });
    // Section 2: Edit, Pin
    const editItems: ContextMenuSection['items'] = [];
    if (isMe) editItems.push({ id: 'edit', label: 'Edit Message', icon: <Pencil size={16} />, onClick: () => { setEditingMessage(message.id); setEditContent(message.content); } });
    if (isMe || canManageMessages || canPinMessages) editItems.push({ id: 'pin', label: message.pinned ? 'Unpin Message' : 'Pin Message', icon: <Pin size={16} />, onClick: () => setShowPinConfirm(true) });
    if (editItems.length > 0) sections.push({ items: editItems });
    // Section 3: Copy, ID
    sections.push({
      items: [
        { id: 'copy', label: 'Copy Text', icon: <Copy size={16} />, onClick: () => navigator.clipboard.writeText(message.content) },
        { id: 'copy-link', label: 'Copy Message Link', icon: <Link size={16} />, onClick: () => {
          const ch = channels[channelId];
          const forumPost = forumPosts[channelId];
          let url: string;
          if (ch?.serverId) {
            url = `${window.location.origin}/channels/${ch.serverId}/${channelId}/${message.id}`;
          } else if (forumPost) {
            // Forum post: channelId is actually postId, need forumChannel's serverId
            const forumChannel = channels[forumPost.channelId];
            url = forumChannel?.serverId
              ? `${window.location.origin}/channels/${forumChannel.serverId}/${forumPost.channelId}/${forumPost.id}/${message.id}`
              : `${window.location.origin}/channels/@me/${channelId}/${message.id}`;
          } else {
            url = `${window.location.origin}/channels/@me/${channelId}/${message.id}`;
          }
          navigator.clipboard.writeText(url);
        } },
        { id: 'copy-id', label: 'Copy Message ID', icon: <Hash size={16} />, onClick: () => navigator.clipboard.writeText(message.id) },
      ],
    });
    // Section 4: Delete (own messages or manage messages permission)
    if (isMe || canManageMessages) {
      sections.push({
        items: [{ id: 'delete', label: 'Delete Message', icon: <Trash2 size={16} />, danger: true, onClick: () => deleteMessage(channelId, message.id) }],
      });
    }
    return sections;
  }, [message, isMe, canManageMessages, thread, channelId]);

  if (!author) return null;

  return (
    <div
      className={clsx(
        'message-group relative group rounded transition-colors',
        isCompact ? 'px-0 py-px' : 'px-0 py-0.5',
        !isCompact && !isGrouped && 'mt-[1.0625rem] pt-1',
        hovered && 'bg-dc-hover'
      )}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); setShowActions(false); }}
      onContextMenu={(e) => ctxMenu.open(e, buildMessageContextMenu())}
    >
      {/* Reply context */}
      {replyMsg && replyAuthor && (
        <div className={clsx('flex items-center gap-1.5 mb-0.5 text-sm text-dc-muted', isCompact ? 'pl-[68px]' : 'pl-[72px]')}>
          <Reply size={12} className="rotate-180 shrink-0" />
          <div
            className="w-4 h-4 rounded-full shrink-0"
            style={{ backgroundColor: replyAuthor.avatarColor }}
          />
          <span className="font-medium text-dc-secondary text-xs">
            {replyAuthor.displayName}
          </span>
          <span className="truncate text-xs">{replyMsg.content.slice(0, 80)}</span>
        </div>
      )}

      {isCompact ? (
        /* ── Compact layout: timestamp + name inline with content ── */
        <div className="flex items-baseline pl-1 pr-12">
          <span className={clsx(
            'w-[62px] shrink-0 text-right pr-2 text-[11px] text-dc-muted select-none',
            isGrouped ? 'opacity-0 group-hover:opacity-100' : ''
          )}>
            {formatShortTime(message.timestamp)}
          </span>
          <div className="flex-1 min-w-0">
            {!isGrouped && (
              <>
                <span
                  className="font-medium text-[inherit] hover:underline cursor-pointer mr-1"
                  style={{ color: authorColor }}
                  onClick={(e) => handleNameClick(message.authorId, e)}
                  onContextMenu={(e) => handleNameContext(message.authorId, e)}
                >
                  {author.displayName}
                </span>
                {author.isBot && (
                  <span className="text-[9px] px-1 py-0 rounded font-medium mr-1" style={{ backgroundColor: 'var(--brand)', color: 'white' }}>
                    BOT
                  </span>
                )}
              </>
            )}
            {/* Message body (inline) */}
            {isEditing ? (
              <div className="mt-0.5">
                <textarea
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleEditSave(); }
                    if (e.key === 'Escape') setEditingMessage(null);
                  }}
                  className="w-full px-3 py-1.5 rounded-lg bg-dc-input text-dc-primary text-sm resize-none outline-none"
                  rows={1}
                  autoFocus
                />
                <div className="text-[10px] text-dc-muted mt-0.5">
                  escape to <button onClick={() => setEditingMessage(null)} className="text-dc-link cursor-pointer">cancel</button> · enter to <button onClick={handleEditSave} className="text-dc-link cursor-pointer">save</button>
                </div>
              </div>
            ) : (
              <span className="message-content text-dc-primary leading-[1.25rem] break-words">
                {renderMarkdown(message.content, markdownCtx)}
                {message.editedAt && (
                  <span className="text-[10px] text-dc-muted ml-1">(edited)</span>
                )}
              </span>
            )}

            {/* Sticker */}
            {message.stickerId && (() => {
              const sticker = stickers.find((s) => s.id === message.stickerId);
              if (!sticker) return null;
              return (
                <div className="mt-0.5">
                  <img src={getStickerImageUrl(sticker)} alt={sticker.name} title={sticker.name} className="w-[120px] h-[120px] object-contain" />
                </div>
              );
            })()}

            {/* GIF */}
            {message.gifUrl && (
              <div className="mt-0.5 rounded-lg overflow-hidden border border-dc inline-block max-w-[200px]">
                <img src={message.gifUrl} alt="GIF" className="w-full object-cover" />
              </div>
            )}

            {/* Attachments */}
            {message.attachments && message.attachments.length > 0 && (
              <div className="mt-0.5 flex flex-wrap gap-1">
                {message.attachments.map((att, i) => (
                  <div key={i} className="rounded-lg overflow-hidden border border-dc max-w-xs">
                    {att.type.startsWith('image/') ? (
                      <img src={att.url} alt={att.name} className="max-h-[200px] object-contain" />
                    ) : (
                      <div className="px-2 py-1 text-sm text-dc-link">{att.name}</div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Reactions */}
            {message.reactions && message.reactions.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-0.5">
                {message.reactions.map((r) => {
                  const hasReacted = r.userIds.includes(currentUserId);
                  return (
                    <button
                      key={r.emoji}
                      onClick={() => hasReacted
                        ? removeReaction(channelId, message.id, r.emoji)
                        : addReaction(channelId, message.id, r.emoji)
                      }
                      className={clsx(
                        'flex items-center gap-1 px-1 py-0 rounded text-xs border transition-colors',
                        hasReacted
                          ? 'border-[var(--brand)] bg-[var(--mention-bg)]'
                          : 'border-dc hover:bg-dc-hover'
                      )}
                    >
                      <span>{r.emoji}</span>
                      <span className={clsx('text-[10px] font-medium', hasReacted ? 'text-[var(--brand)]' : 'text-dc-muted')}>
                        {r.userIds.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Pinned / Thread */}
            {message.pinned && (
              <div className="flex items-center gap-1 mt-0.5 text-[10px] text-dc-muted">
                <Pin size={10} /> <span>Pinned</span>
              </div>
            )}
            {thread && (
              <button
                onClick={() => openSidePanel('thread', thread.id)}
                className="flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded text-xs font-medium transition-colors hover:bg-dc-hover"
                style={{ color: 'var(--brand)' }}
              >
                <MessageSquare size={14} /> <span>{thread.name}</span> <span className="text-dc-muted">›</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        /* ── Cozy layout: avatar on the left ── */
        <div className="flex items-start">
          {/* Avatar / timestamp gutter */}
          <div className="w-[72px] shrink-0 flex justify-center pt-0.5">
            {isGrouped ? (
              <span className="text-[10px] text-dc-muted opacity-0 group-hover:opacity-100 mt-1 select-none">
                {formatShortTime(message.timestamp)}
              </span>
            ) : (
              <div className="cursor-pointer" onClick={(e) => handleNameClick(message.authorId, e)} onContextMenu={(e) => handleNameContext(message.authorId, e)}>
                <Avatar
                  name={author.displayName}
                  color={author.avatarColor}
                  size={40}
                  isBot={author.isBot}
                  avatarUrl={author.avatarUrl}
                />
              </div>
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0 pr-12">
            {!isGrouped && (
              <div className="flex items-baseline gap-2">
                <span
                  className="font-medium text-[15px] hover:underline cursor-pointer"
                  style={{ color: authorColor }}
                  onClick={(e) => handleNameClick(message.authorId, e)}
                  onContextMenu={(e) => handleNameContext(message.authorId, e)}
                >
                  {author.displayName}
                </span>
                {author.isBot && (
                  <span className="text-[10px] px-1 py-0.5 rounded font-medium" style={{ backgroundColor: 'var(--brand)', color: 'white' }}>
                    BOT
                  </span>
                )}
                <span className="text-[11px] text-dc-muted">{formatTimestamp(message.timestamp)}</span>
              </div>
            )}

            {/* Message body */}
            {isEditing ? (
              <div className="mt-1">
                <textarea
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleEditSave(); }
                    if (e.key === 'Escape') setEditingMessage(null);
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-dc-input text-dc-primary text-sm resize-none outline-none"
                  rows={2}
                  autoFocus
                />
                <div className="text-[11px] text-dc-muted mt-1">
                  escape to <button onClick={() => setEditingMessage(null)} className="text-dc-link cursor-pointer">cancel</button> · enter to <button onClick={handleEditSave} className="text-dc-link cursor-pointer">save</button>
                </div>
              </div>
            ) : (
              <div className="message-content text-[15px] text-dc-primary leading-[1.375rem] break-words">
                {renderMarkdown(message.content, markdownCtx)}
                {message.editedAt && (
                  <span className="text-[10px] text-dc-muted ml-1">(edited)</span>
                )}
              </div>
            )}

            {/* Sticker */}
            {message.stickerId && (() => {
              const sticker = stickers.find((s) => s.id === message.stickerId);
              if (!sticker) return null;
              return (
                <div className="mt-1">
                  <img src={getStickerImageUrl(sticker)} alt={sticker.name} title={sticker.name} className="w-[160px] h-[160px] object-contain" />
                </div>
              );
            })()}

            {/* GIF */}
            {message.gifUrl && (
              <div className="mt-1 rounded-lg overflow-hidden border border-dc inline-block max-w-[300px]">
                <img src={message.gifUrl} alt="GIF" className="w-full object-cover" />
              </div>
            )}

            {/* Attachments */}
            {message.attachments && message.attachments.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-2">
                {message.attachments.map((att, i) => (
                  <div key={i} className="rounded-lg overflow-hidden border border-dc max-w-sm">
                    {att.type.startsWith('image/') ? (
                      <img src={att.url} alt={att.name} className="max-h-[300px] object-contain" />
                    ) : (
                      <div className="px-3 py-2 text-sm text-dc-link">{att.name}</div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Reactions */}
            {message.reactions && message.reactions.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-1">
                {message.reactions.map((r) => {
                  const hasReacted = r.userIds.includes(currentUserId);
                  return (
                    <button
                      key={r.emoji}
                      onClick={() => hasReacted
                        ? removeReaction(channelId, message.id, r.emoji)
                        : addReaction(channelId, message.id, r.emoji)
                      }
                      className={clsx(
                        'flex items-center gap-1 px-1.5 py-0.5 rounded-md text-sm border transition-colors',
                        hasReacted
                          ? 'border-[var(--brand)] bg-[var(--mention-bg)]'
                          : 'border-dc hover:bg-dc-hover'
                      )}
                    >
                      <span>{r.emoji}</span>
                      <span className={clsx('text-xs font-medium', hasReacted ? 'text-[var(--brand)]' : 'text-dc-muted')}>
                        {r.userIds.length}
                      </span>
                    </button>
                  );
                })}
                <button
                  onClick={() => setShowEmojiPicker(true)}
                  className="flex items-center px-1.5 py-0.5 rounded-md text-sm border border-dc hover:bg-dc-hover text-dc-muted transition-colors opacity-0 group-hover:opacity-100"
                >
                  <Smile size={14} />
                </button>
              </div>
            )}

            {/* Pinned indicator */}
            {message.pinned && (
              <div className="flex items-center gap-1 mt-1 text-[11px] text-dc-muted">
                <Pin size={12} />
                <span>Pinned</span>
              </div>
            )}

            {/* Thread button */}
            {thread && (
              <button
                onClick={() => openSidePanel('thread', thread.id)}
                className="flex items-center gap-1.5 mt-1 px-2 py-1 rounded text-sm font-medium transition-colors hover:bg-dc-hover"
                style={{ color: 'var(--brand)' }}
              >
                <MessageSquare size={16} />
                <span>{thread.name}</span>
                <span className="text-dc-muted text-xs">›</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Action buttons (shown on hover) */}
      {hovered && !isEditing && (
        <div
          className="absolute -top-3 right-4 flex items-center rounded-md shadow-md overflow-hidden animate-fade-in"
          style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-subtle)' }}
        >
          {canAddReactions && <ActionBtn icon={<Smile size={16} />} label="React" onClick={() => setShowEmojiPicker(!showEmojiPicker)} />}
          {!thread && canCreateThreads && (
            <ActionBtn icon={<MessageSquare size={16} />} label="Thread" onClick={() => openThreadPreview(channelId, message.id, message.content.slice(0, 30) + '...')} />
          )}
          <ActionBtn icon={<Reply size={16} />} label="Reply" onClick={() => setReplyingTo(message.id)} />
          {isMe && <ActionBtn icon={<Pencil size={16} />} label="Edit" onClick={() => { setEditingMessage(message.id); setEditContent(message.content); }} />}
          {(isMe || canPinMessages || canManageMessages) && <ActionBtn icon={<Pin size={16} />} label={message.pinned ? 'Unpin' : 'Pin'} onClick={() => setShowPinConfirm(true)} />}
          {(isMe || canManageMessages) && <ActionBtn icon={<Trash2 size={16} />} label="Delete" onClick={() => deleteMessage(channelId, message.id)} danger />}
        </div>
      )}

      {/* Emoji picker (absolute, viewport-aware direction) */}
      {showEmojiPicker && (
        <div ref={emojiAnchorRef} className={clsx('absolute right-4 z-50', emojiDirection === 'down' ? 'top-full mt-1' : '-top-4')}>
          <EmojiPicker
            onSelect={(emoji) => addReaction(channelId, message.id, emoji)}
            onClose={() => setShowEmojiPicker(false)}
            direction={emojiDirection}
          />
        </div>
      )}

      {/* User profile popup (left-click) */}
      {profilePopup && (
        <UserProfilePopup
          userId={profilePopup.userId}
          anchorRect={profilePopup.rect}
          onClose={() => setProfilePopup(null)}
        />
      )}

      {/* Full profile modal (context menu Profile / Add Note) */}
      {fullProfileUserId && (
        <FullProfileModal
          userId={fullProfileUserId}
          onClose={() => setFullProfileUserId(null)}
        />
      )}

      {/* Pin confirmation modal */}
      <ConfirmModal
        open={showPinConfirm}
        onClose={() => setShowPinConfirm(false)}
        title={message.pinned ? 'Unpin Message' : 'Pin Message'}
        description={message.pinned
          ? 'Are you sure you want to unpin this message?'
          : 'Are you sure you want to pin this message to this channel? It will be visible to everyone.'}
        confirmText={message.pinned ? 'Unpin' : 'Pin'}
        onConfirm={() => togglePin(channelId, message.id)}
      />

      {/* Context menu */}
      {ctxMenu.menu && <ContextMenu state={ctxMenu.menu} onClose={ctxMenu.close} />}
      {nameCtxMenu.menu && <ContextMenu state={nameCtxMenu.menu} onClose={nameCtxMenu.close} />}
    </div>
  );
};

/* ── Action button ──────────────────────────────────── */
const ActionBtn: React.FC<{ icon: React.ReactNode; label: string; onClick: () => void; danger?: boolean }> = ({
  icon, label, onClick, danger,
}) => (
  <button
    onClick={onClick}
    className={clsx(
      'p-1.5 transition-colors',
      danger
        ? 'text-dc-interactive hover:text-[var(--red)] hover:bg-[rgba(237,66,69,0.1)]'
        : 'text-dc-interactive hover:text-dc-interactive-hover hover:bg-dc-hover'
    )}
    aria-label={label}
    title={label}
  >
    {icon}
  </button>
);
