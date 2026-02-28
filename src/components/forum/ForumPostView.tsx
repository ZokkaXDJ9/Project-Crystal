/* ═══════════════════════════════════════════════════════
   ForumPostView – view for a single forum post (thread-like)
   ═══════════════════════════════════════════════════════ */

import React, { useMemo, useState, useCallback } from 'react';
import clsx from 'clsx';
import {
  ArrowLeft, Pin, Lock, Unlock, Trash2, Hash, Smile, Plus, Copy, Link, LogOut,
  Bell, BellOff, Check, Settings,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { MessageList } from '../chat/MessageList';
import { MessageComposer } from '../chat/MessageComposer';
import { TypingIndicator } from '../chat/TypingIndicator';
import { Avatar } from '../ui/Avatar';
import { EmojiPicker } from '../pickers/EmojiPicker';
import { useContextMenu, ContextMenu } from '../ui/ContextMenu';
import { formatTimestamp } from '@/lib/utils';
import { usePermissions } from '@/lib/usePermissions';

interface Props {
  postId: string;
}

export const ForumPostView: React.FC<Props> = ({ postId }) => {
  const post = useStore((s) => s.forumPosts[postId]);
  const users = useStore((s) => s.users);
  const channels = useStore((s) => s.channels);
  const setActiveForumPost = useStore((s) => s.setActiveForumPost);
  const toggleForumPostPin = useStore((s) => s.toggleForumPostPin);
  const toggleForumPostLock = useStore((s) => s.toggleForumPostLock);
  const deleteForumPost = useStore((s) => s.deleteForumPost);
  const leaveForumPost = useStore((s) => s.leaveForumPost);
  const joinForumPost = useStore((s) => s.joinForumPost);
  const addForumPostReaction = useStore((s) => s.addForumPostReaction);
  const removeForumPostReaction = useStore((s) => s.removeForumPostReaction);
  const currentUserId = useStore((s) => s.currentUserId);
  const { canManageMessages } = usePermissions(post?.channelId);
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const postCtx = useContextMenu();

  const handlePostTitleContext = useCallback((e: React.MouseEvent) => {
    if (!post) return;
    const sections = [];
    if (canManageMessages) {
      sections.push({
        items: [
          { id: 'pin', label: post.pinned ? 'Unpin Post' : 'Pin Post', icon: <Pin size={16} />, onClick: () => toggleForumPostPin(postId) },
          { id: 'lock', label: post.locked ? 'Unlock Post' : 'Lock Post', icon: post.locked ? <Unlock size={16} /> : <Lock size={16} />, onClick: () => toggleForumPostLock(postId) },
          { id: 'delete', label: 'Delete Post', icon: <Trash2 size={16} />, danger: true, onClick: () => deleteForumPost(postId) },
        ],
      });
    }
    sections.push({
      items: [
        { id: 'leave-post', label: 'Leave Post', icon: <LogOut size={16} />, onClick: () => { leaveForumPost(postId); setActiveForumPost(null); } },
      ],
    });
    sections.push({
      items: [
        { id: 'copy-link', label: 'Copy Post Link', icon: <Link size={16} />, onClick: () => navigator.clipboard.writeText(`${window.location.origin}/channels/${post.channelId}/${post.id}`) },
        { id: 'copy-id', label: 'Copy Post ID', icon: <Copy size={16} />, onClick: () => navigator.clipboard.writeText(post.id) },
      ],
    });
    postCtx.open(e, sections);
  }, [post, canManageMessages, postCtx, postId, toggleForumPostPin, toggleForumPostLock, deleteForumPost]);

  if (!post) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <span className="text-dc-muted text-sm">Post not found</span>
      </div>
    );
  }

  const author = users[post.authorId];
  const forumChannel = channels[post.channelId];
  const availableTags = forumChannel?.availableTags ?? [];
  const postTags = availableTags.filter((t) => post.tagIds.includes(t.id));
  const isFollowing = post.participantIds?.includes(currentUserId) ?? false;

  /* ─── Banner header (rendered inside scroll area as headerContent slot) ─── */
  const bannerHeader = (
    <div className="pt-6 pb-3 mb-4 border-b border-dc">
      {/* Large avatar */}
      {author && (
        <Avatar
          name={author.displayName}
          color={author.avatarColor}
          size={40}
          avatarUrl={author.avatarUrl}
          isBot={author.isBot}
        />
      )}

      {/* Post title */}
      <h2
        className="text-xl font-bold text-dc-primary mt-3 flex items-center gap-2 cursor-pointer"
        onContextMenu={handlePostTitleContext}
      >
        {post.pinned && <Pin size={16} className="shrink-0 text-[var(--brand)]" />}
        {post.locked && <Lock size={16} className="shrink-0 text-dc-muted" />}
        {post.title}
      </h2>

      {/* Tags below title */}
      {postTags.length > 0 && (
        <div className="flex gap-1.5 mt-2 flex-wrap">
          {postTags.map((tag) => (
            <span
              key={tag.id}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium"
              style={{
                backgroundColor: 'var(--bg-modifier-accent)',
                color: 'var(--text-secondary)',
              }}
            >
              {tag.emoji && <span>{tag.emoji}</span>}
              {tag.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );

  /* ─── React to Post bar (rendered after first message inside scroll area) ─── */
  const reactToPostBar = (
    <div className="border-t border-dc mt-2 mb-2">
      <div className="flex items-center justify-between py-2">
        {/* Left: reactions + add reaction */}
        <div className="flex flex-wrap gap-1.5 items-center">
          {(post.reactions || []).map((r) => {
            const hasReacted = r.userIds.includes(currentUserId);
            return (
              <button
                key={r.emoji}
                onClick={() => hasReacted ? removeForumPostReaction(postId, r.emoji) : addForumPostReaction(postId, r.emoji)}
                className={clsx(
                  'flex items-center gap-1 px-2 py-1 rounded text-xs border transition-colors',
                  hasReacted
                    ? 'border-[var(--brand)] bg-[var(--mention-bg)]'
                    : 'border-dc hover:bg-dc-hover'
                )}
              >
                <span>{r.emoji}</span>
                <span className={clsx('text-xs font-medium', hasReacted ? 'text-[var(--brand)]' : 'text-dc-muted')}>{r.userIds.length}</span>
              </button>
            );
          })}
          <div className="relative">
            <button
              onClick={() => setShowReactionPicker(!showReactionPicker)}
              className="flex items-center gap-1.5 px-2 py-1 rounded text-xs border border-dc hover:bg-dc-hover text-dc-muted transition-colors"
              title="React to Post"
            >
              <Smile size={14} />
              <span>React to Post</span>
            </button>
            {showReactionPicker && (
              <EmojiPicker
                onSelect={(emoji) => { addForumPostReaction(postId, emoji); setShowReactionPicker(false); }}
                onClose={() => setShowReactionPicker(false)}
                align="left"
              />
            )}
          </div>
        </div>

        {/* Right: Following / Follow button + settings */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => isFollowing ? leaveForumPost(postId) : joinForumPost(postId)}
            className={clsx(
              'flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition-colors',
              isFollowing
                ? 'bg-dc-tertiary text-dc-primary hover:bg-dc-hover'
                : 'text-white'
            )}
            style={!isFollowing ? { backgroundColor: 'var(--brand)' } : undefined}
          >
            {isFollowing ? (
              <>
                <Check size={14} />
                Following
              </>
            ) : (
              <>
                <Bell size={14} />
                Follow
              </>
            )}
          </button>
          {canManageMessages && (
            <button
              onClick={(e) => handlePostTitleContext(e)}
              className="p-1 rounded text-dc-muted hover:text-dc-primary hover:bg-dc-hover transition-colors"
              title="Post settings"
            >
              <Settings size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex-1 flex flex-col min-w-0">
      {/* Messages flow – postId is used as the "channelId" for messages */}
      <MessageList channelId={postId} headerContent={bannerHeader} afterFirstMessage={reactToPostBar} />

      {/* Typing indicator */}
      <TypingIndicator channelId={postId} />

      {/* Composer (hidden if locked, unless user can manage messages) */}
      {post.locked && !canManageMessages ? (
        <div className="px-4 py-3 border-t border-dc text-center text-sm text-dc-muted shrink-0">
          <Lock size={14} className="inline mr-1.5" />
          This post is locked. Only moderators can reply.
        </div>
      ) : (
        <MessageComposer channelId={postId} />
      )}

      {/* Post title context menu */}
      {postCtx.menu && <ContextMenu state={postCtx.menu} onClose={postCtx.close} />}
    </div>
  );
};
