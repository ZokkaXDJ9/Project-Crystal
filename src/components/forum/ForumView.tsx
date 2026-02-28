/* ═══════════════════════════════════════════════════════
   ForumView – main view for a forum channel (post list + create)
   ═══════════════════════════════════════════════════════ */

import React, { useState, useMemo, useRef, useCallback } from 'react';
import clsx from 'clsx';
import {
  Plus, Pin, Lock, MessageSquare, ArrowUpDown,
  Search, Tag, X, ChevronDown, Copy, Link, Trash2, LockOpen, PinOff, ExternalLink, Smile,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { Avatar } from '../ui/Avatar';
import { useContextMenu, ContextMenu } from '../ui/ContextMenu';
import { usePermissions } from '@/lib/usePermissions';
import { formatTimestamp } from '@/lib/utils';
import { EmojiPicker } from '../pickers/EmojiPicker';
import type { ForumPost, ForumTag } from '@/types';

interface Props {
  channelId: string;
}

type SortMode = 'latest' | 'creation';

export const ForumView: React.FC<Props> = ({ channelId }) => {
  const channel = useStore((s) => s.channels[channelId]);
  const forumPosts = useStore((s) => s.forumPosts);
  const messages = useStore((s) => s.messages);
  const users = useStore((s) => s.users);
  const createForumPost = useStore((s) => s.createForumPost);
  const setActiveForumPost = useStore((s) => s.setActiveForumPost);
  const openSidePanel = useStore((s) => s.openSidePanel);
  const toggleForumPostPin = useStore((s) => s.toggleForumPostPin);
  const toggleForumPostLock = useStore((s) => s.toggleForumPostLock);
  const deleteForumPost = useStore((s) => s.deleteForumPost);
  const addForumPostReaction = useStore((s) => s.addForumPostReaction);
  const removeForumPostReaction = useStore((s) => s.removeForumPostReaction);
  const updateForumPostTags = useStore((s) => s.updateForumPostTags);
  const currentUserId = useStore((s) => s.currentUserId);
  const addForumTag = useStore((s) => s.addForumTag);
  const removeForumTag = useStore((s) => s.removeForumTag);
  const postCtx = useContextMenu();
  const { canManageMessages, canCreatePosts } = usePermissions();
  const [emojiPickerPostId, setEmojiPickerPostId] = useState<string | null>(null);
  const [editingTagsPostId, setEditingTagsPostId] = useState<string | null>(null);

  const [sortMode, setSortMode] = useState<SortMode>(channel?.defaultForumSort ?? 'latest');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const [showTagFilter, setShowTagFilter] = useState(false);
  const [showManageTags, setShowManageTags] = useState(false);
  const [newForumTagName, setNewForumTagName] = useState('');
  const [newForumTagEmoji, setNewForumTagEmoji] = useState('');

  const availableTags = channel?.availableTags ?? [];

  const posts = useMemo(() => {
    let list = Object.values(forumPosts).filter((p) => p.channelId === channelId);

    // Filter by search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((p) => p.title.toLowerCase().includes(q));
    }

    // Filter by selected tags
    if (selectedTagIds.length > 0) {
      list = list.filter((p) => selectedTagIds.some((tid) => p.tagIds.includes(tid)));
    }

    // Sort: pinned first, then by sort mode
    const pinned = list.filter((p) => p.pinned);
    const unpinned = list.filter((p) => !p.pinned);

    const sorter = (a: ForumPost, b: ForumPost) =>
      sortMode === 'latest'
        ? b.lastActivityAt - a.lastActivityAt
        : b.createdAt - a.createdAt;

    return [...pinned.sort(sorter), ...unpinned.sort(sorter)];
  }, [forumPosts, channelId, searchQuery, selectedTagIds, sortMode]);

  const getReplyCount = (postId: string) => {
    const msgs = messages[postId] ?? [];
    return Math.max(0, msgs.length - 1); // subtract original post message
  };

  const getLastReply = (postId: string) => {
    const msgs = messages[postId] ?? [];
    return msgs.length > 1 ? msgs[msgs.length - 1] : null;
  };

  const getPreview = (postId: string) => {
    const msgs = messages[postId] ?? [];
    return msgs.length > 0 ? msgs[0].content.slice(0, 120) : '';
  };

  const toggleTagFilter = (tagId: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((t) => t !== tagId) : [...prev, tagId]
    );
  };

  const handlePostContext = useCallback((e: React.MouseEvent, post: ForumPost) => {
    postCtx.open(e, [
      {
        items: [
          { id: 'open', label: 'Open Post', icon: <ExternalLink size={16} />, onClick: () => setActiveForumPost(post.id) },
        ],
      },
      {
        items: [
          ...(canManageMessages ? [{ id: 'pin', label: post.pinned ? 'Unpin Post' : 'Pin Post', icon: post.pinned ? <PinOff size={16} /> : <Pin size={16} />, onClick: () => toggleForumPostPin(post.id) }] : []),
          ...(canManageMessages ? [{ id: 'lock', label: post.locked ? 'Unlock Post' : 'Lock Post', icon: post.locked ? <LockOpen size={16} /> : <Lock size={16} />, onClick: () => toggleForumPostLock(post.id) }] : []),
          { id: 'copy-link', label: 'Copy Post Link', icon: <Link size={16} />, onClick: () => navigator.clipboard.writeText(`${window.location.origin}/channels/${channel.serverId}/${channelId}/${post.id}`) },
          { id: 'copy-id', label: 'Copy Post ID', icon: <Copy size={16} />, onClick: () => navigator.clipboard.writeText(post.id) },
          { id: 'edit-tags', label: 'Edit Tags', icon: <Tag size={16} />, onClick: () => setEditingTagsPostId(post.id) },
        ],
      },
      ...(canManageMessages ? [{
        items: [
          { id: 'delete', label: 'Delete Post', icon: <Trash2 size={16} />, danger: true, onClick: () => deleteForumPost(post.id) },
        ],
      }] : []),
    ]);
  }, [postCtx, canManageMessages, channel, channelId, setActiveForumPost, toggleForumPostPin, toggleForumPostLock, deleteForumPost]);

  if (!channel) return null;

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
      {/* Forum header bar */}
      <div className="px-4 py-3 border-b border-dc shrink-0">
        {/* Topic/guidelines */}
        {channel.topic && (
          <p className="text-sm text-dc-muted mb-3 leading-relaxed">{channel.topic}</p>
        )}

        {/* Controls row */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Create post button */}
          {canCreatePosts && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium text-white transition-colors"
            style={{ backgroundColor: 'var(--brand)' }}
          >
            <Plus size={16} />
            New Post
          </button>
          )}

          {/* Search */}
          <div className="relative flex-1 min-w-[180px] max-w-[300px]">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-dc-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search posts..."
              className="w-full pl-8 pr-3 py-1.5 rounded text-sm bg-dc-input text-dc-primary placeholder:text-dc-muted outline-none"
            />
          </div>

          {/* Tag filter */}
          {availableTags.length > 0 && (
            <div className="relative">
              <button
                onClick={() => setShowTagFilter(!showTagFilter)}
                className={clsx(
                  'flex items-center gap-1.5 px-2.5 py-1.5 rounded text-sm transition-colors',
                  selectedTagIds.length > 0
                    ? 'bg-[var(--brand)] text-white'
                    : 'bg-dc-tertiary text-dc-secondary hover:bg-dc-hover'
                )}
              >
                <Tag size={14} />
                Tags
                {selectedTagIds.length > 0 && (
                  <span className="ml-0.5 text-xs opacity-80">({selectedTagIds.length})</span>
                )}
                <ChevronDown size={12} />
              </button>
              {showTagFilter && (
                <div
                  className="absolute top-full left-0 mt-1 w-[200px] rounded-lg shadow-xl overflow-hidden z-50"
                  style={{ backgroundColor: 'var(--bg-floating)', border: '1px solid var(--border-subtle)' }}
                >
                  <div className="p-2">
                    {availableTags.map((tag) => (
                      <button
                        key={tag.id}
                        onClick={() => toggleTagFilter(tag.id)}
                        className={clsx(
                          'w-full flex items-center gap-2 px-2 py-1.5 rounded text-sm text-left transition-colors',
                          selectedTagIds.includes(tag.id)
                            ? 'bg-[var(--brand)]/20 text-[var(--brand)]'
                            : 'text-dc-secondary hover:bg-dc-hover'
                        )}
                      >
                        {tag.emoji && <span>{tag.emoji}</span>}
                        <span className="truncate">{tag.name}</span>
                      </button>
                    ))}
                    {selectedTagIds.length > 0 && (
                      <button
                        onClick={() => setSelectedTagIds([])}
                        className="w-full text-center text-xs text-dc-muted hover:text-dc-secondary py-1.5 transition-colors mt-1 border-t border-dc"
                      >
                        Clear filters
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Manage Tags (admin) */}
          {canManageMessages && (
            <div className="relative">
              <button
                onClick={() => setShowManageTags(!showManageTags)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded text-sm text-dc-secondary bg-dc-tertiary hover:bg-dc-hover transition-colors"
              >
                <Tag size={14} />
                Manage Tags
              </button>
              {showManageTags && (
                <div
                  className="absolute top-full left-0 mt-1 w-[260px] rounded-lg shadow-xl overflow-hidden z-50"
                  style={{ backgroundColor: 'var(--bg-floating)', border: '1px solid var(--border-subtle)' }}
                >
                  <div className="p-3">
                    <div className="text-xs font-semibold text-dc-muted uppercase mb-2">Forum Tags</div>
                    {availableTags.length > 0 && (
                      <div className="flex flex-col gap-1 mb-2">
                        {availableTags.map((tag) => (
                          <div key={tag.id} className="flex items-center justify-between px-2 py-1.5 rounded hover:bg-dc-hover group/tag">
                            <div className="flex items-center gap-1.5 text-sm text-dc-secondary">
                              {tag.emoji && <span>{tag.emoji}</span>}
                              <span>{tag.name}</span>
                            </div>
                            <button
                              onClick={() => removeForumTag(channelId, tag.id)}
                              className="opacity-0 group-hover/tag:opacity-100 p-0.5 text-dc-muted hover:text-[var(--red)] transition-all"
                              title="Remove tag"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    {availableTags.length === 0 && (
                      <p className="text-xs text-dc-muted mb-2">No tags yet. Add one below.</p>
                    )}
                    <div className="flex gap-1.5 items-center border-t border-dc pt-2">
                      <input
                        type="text"
                        value={newForumTagEmoji}
                        onChange={(e) => setNewForumTagEmoji(e.target.value)}
                        placeholder="😀"
                        className="w-10 text-center px-1 py-1 rounded text-sm bg-dc-input text-dc-primary placeholder:text-dc-muted outline-none"
                        maxLength={2}
                      />
                      <input
                        type="text"
                        value={newForumTagName}
                        onChange={(e) => setNewForumTagName(e.target.value)}
                        placeholder="Tag name"
                        className="flex-1 min-w-0 px-2 py-1 rounded text-sm bg-dc-input text-dc-primary placeholder:text-dc-muted outline-none"
                        maxLength={20}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && newForumTagName.trim()) {
                            addForumTag(channelId, { id: `tag-${Date.now()}`, name: newForumTagName.trim(), emoji: newForumTagEmoji.trim() || undefined });
                            setNewForumTagName('');
                            setNewForumTagEmoji('');
                          }
                        }}
                      />
                      <button
                        onClick={() => {
                          if (newForumTagName.trim()) {
                            addForumTag(channelId, { id: `tag-${Date.now()}`, name: newForumTagName.trim(), emoji: newForumTagEmoji.trim() || undefined });
                            setNewForumTagName('');
                            setNewForumTagEmoji('');
                          }
                        }}
                        disabled={!newForumTagName.trim()}
                        className="p-1 rounded text-white transition-colors disabled:opacity-30"
                        style={{ backgroundColor: 'var(--brand)' }}
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Sort */}
          <div className="relative ml-auto">
            <button
              onClick={() => setShowSortDropdown(!showSortDropdown)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded text-sm text-dc-secondary bg-dc-tertiary hover:bg-dc-hover transition-colors"
            >
              <ArrowUpDown size={14} />
              {sortMode === 'latest' ? 'Latest Activity' : 'Creation Date'}
            </button>
            {showSortDropdown && (
              <div
                className="absolute top-full right-0 mt-1 w-[180px] rounded-lg shadow-xl overflow-hidden z-50"
                style={{ backgroundColor: 'var(--bg-floating)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="p-1">
                  <button
                    onClick={() => { setSortMode('latest'); setShowSortDropdown(false); }}
                    className={clsx(
                      'w-full text-left px-3 py-1.5 rounded text-sm transition-colors',
                      sortMode === 'latest' ? 'bg-[var(--brand)]/20 text-[var(--brand)]' : 'text-dc-secondary hover:bg-dc-hover'
                    )}
                  >
                    Latest Activity
                  </button>
                  <button
                    onClick={() => { setSortMode('creation'); setShowSortDropdown(false); }}
                    className={clsx(
                      'w-full text-left px-3 py-1.5 rounded text-sm transition-colors',
                      sortMode === 'creation' ? 'bg-[var(--brand)]/20 text-[var(--brand)]' : 'text-dc-secondary hover:bg-dc-hover'
                    )}
                  >
                    Creation Date
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Post list */}
      <div className="flex-1 overflow-y-auto px-4 py-2">
        {posts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <MessageSquare size={48} className="text-dc-muted opacity-30 mb-4" />
            <h3 className="text-lg font-semibold text-dc-primary mb-1">No posts yet</h3>
            <p className="text-sm text-dc-muted max-w-[300px]">
              {searchQuery
                ? `No posts matching "${searchQuery}"`
                : 'Be the first to create a post in this forum!'}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {posts.map((post) => {
              const author = users[post.authorId];
              const replyCount = getReplyCount(post.id);
              const lastReply = getLastReply(post.id);
              const lastReplyAuthor = lastReply ? users[lastReply.authorId] : null;
              const preview = getPreview(post.id);
              const postTags = availableTags.filter((t) => post.tagIds.includes(t.id));

              return (
                <div
                  key={post.id}
                  onClick={() => openSidePanel('forumPost', post.id)}
                  onContextMenu={(e) => handlePostContext(e, post)}
                  className="w-full text-left rounded-lg p-4 transition-colors hover:bg-dc-hover group/post cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  {/* Title row */}
                  <div className="flex items-start gap-2 mb-1.5">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                      {post.pinned && (
                        <Pin size={14} className="shrink-0 text-[var(--brand)]" />
                      )}
                      {post.locked && (
                        <Lock size={14} className="shrink-0 text-dc-muted" />
                      )}
                      <h4 className="text-[15px] font-semibold text-dc-primary truncate">
                        {post.title}
                      </h4>
                    </div>
                  </div>

                  {/* Preview text */}
                  {preview && (
                    <p className="text-sm text-dc-muted leading-[1.3] mb-2 line-clamp-2">
                      {preview}
                    </p>
                  )}

                  {/* Tags */}
                  {postTags.length > 0 && (
                    <div className="flex gap-1.5 mb-2 flex-wrap">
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

                  {/* Footer row: author, replies, last activity */}
                  <div className="flex items-center gap-3 text-xs text-dc-muted">
                    {author && (
                      <div className="flex items-center gap-1.5">
                        <Avatar
                          name={author.displayName}
                          color={author.avatarColor}
                          size={16}
                          avatarUrl={author.avatarUrl}
                        />
                        <span>{author.displayName}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-1">
                      <MessageSquare size={12} />
                      <span>{replyCount} {replyCount === 1 ? 'reply' : 'replies'}</span>
                    </div>
                    {lastReplyAuthor && lastReply && (
                      <span className="ml-auto">
                        Last reply by {lastReplyAuthor.displayName} · {formatTimestamp(lastReply.timestamp)}
                      </span>
                    )}
                    {!lastReply && (
                      <span className="ml-auto">
                        {formatTimestamp(post.createdAt)}
                      </span>
                    )}
                  </div>

                  {/* Reactions */}
                  <div className="flex flex-wrap gap-1 mt-2 items-center" onClick={(e) => e.stopPropagation()}>
                      {(post.reactions || []).map((r) => {
                        const hasReacted = r.userIds.includes(currentUserId);
                        return (
                          <button
                            key={r.emoji}
                            onClick={(e) => {
                              e.stopPropagation();
                              hasReacted
                                ? removeForumPostReaction(post.id, r.emoji)
                                : addForumPostReaction(post.id, r.emoji);
                            }}
                            className={clsx(
                              'flex items-center gap-1 px-1.5 py-0.5 rounded text-xs border transition-colors',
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
                      <div className="relative">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEmojiPickerPostId(emojiPickerPostId === post.id ? null : post.id);
                          }}
                          className="flex items-center gap-0.5 px-1.5 py-0.5 rounded text-xs border border-dc hover:bg-dc-hover text-dc-muted transition-colors"
                          title="Add Reaction"
                        >
                          <Smile size={12} />
                          <Plus size={10} />
                        </button>
                        {emojiPickerPostId === post.id && (
                          <EmojiPicker
                            onSelect={(emoji) => {
                              addForumPostReaction(post.id, emoji);
                              setEmojiPickerPostId(null);
                            }}
                            onClose={() => setEmojiPickerPostId(null)}
                            align="left"
                          />
                        )}
                      </div>
                    </div>

                  {/* Inline Tag Editor */}
                  {editingTagsPostId === post.id && (
                    <div
                      className="mt-2 p-2 rounded-lg border border-dc"
                      style={{ backgroundColor: 'var(--bg-floating)' }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-semibold text-dc-muted uppercase">Edit Tags</span>
                        <button
                          onClick={(e) => { e.stopPropagation(); setEditingTagsPostId(null); }}
                          className="p-0.5 rounded text-dc-muted hover:text-dc-primary hover:bg-dc-hover transition-colors"
                        >
                          <X size={14} />
                        </button>
                      </div>
                      <div className="flex gap-1.5 flex-wrap">
                        {availableTags.map((tag) => {
                          const isSelected = post.tagIds.includes(tag.id);
                          return (
                            <button
                              key={tag.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                const newTagIds = isSelected
                                  ? post.tagIds.filter((t) => t !== tag.id)
                                  : [...post.tagIds, tag.id];
                                updateForumPostTags(post.id, newTagIds);
                              }}
                              className={clsx(
                                'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium transition-colors',
                                isSelected
                                  ? 'bg-[var(--brand)] text-white'
                                  : 'bg-dc-tertiary text-dc-secondary hover:bg-dc-hover'
                              )}
                            >
                              {tag.emoji && <span>{tag.emoji}</span>}
                              {tag.name}
                            </button>
                          );
                        })}
                        {availableTags.length === 0 && (
                          <span className="text-xs text-dc-muted">No tags available. Create tags in the forum settings above.</span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Post context menu */}
      {postCtx.menu && <ContextMenu state={postCtx.menu} onClose={postCtx.close} />}

      {/* Create Post Modal */}
      {showCreateModal && (
        <CreatePostModal
          channelId={channelId}
          availableTags={availableTags}
          onClose={() => setShowCreateModal(false)}
          onAddTag={(tag) => addForumTag(channelId, tag)}
          onCreate={(title, content, tagIds) => {
            createForumPost(channelId, title, content, tagIds);
            setShowCreateModal(false);
          }}
        />
      )}
    </div>
  );
};

/* ── Create Post Modal ─────────────────────────────── */

interface CreatePostModalProps {
  channelId: string;
  availableTags: ForumTag[];
  onClose: () => void;
  onAddTag: (tag: ForumTag) => void;
  onCreate: (title: string, content: string, tagIds: string[]) => void;
}

const CreatePostModal: React.FC<CreatePostModalProps> = ({ availableTags, onClose, onAddTag, onCreate }) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [newTagName, setNewTagName] = useState('');

  const toggleTag = (tagId: string) => {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((t) => t !== tagId) : [...prev, tagId]
    );
  };

  const handleAddTag = () => {
    const name = newTagName.trim();
    if (!name) return;
    // Avoid duplicates
    if (availableTags.some((t) => t.name.toLowerCase() === name.toLowerCase())) {
      const existing = availableTags.find((t) => t.name.toLowerCase() === name.toLowerCase());
      if (existing && !selectedTags.includes(existing.id)) {
        setSelectedTags((prev) => [...prev, existing.id]);
      }
    } else {
      const id = 'tag-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const tag: ForumTag = { id, name };
      onAddTag(tag);
      setSelectedTags((prev) => [...prev, id]);
    }
    setNewTagName('');
  };

  const canSubmit = title.trim().length > 0 && content.trim().length > 0;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[60]">
      <div
        className="w-[520px] rounded-lg shadow-2xl overflow-hidden animate-fade-in"
        style={{ backgroundColor: 'var(--bg-primary)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-dc">
          <h3 className="text-base font-semibold text-dc-primary">Create Post</h3>
          <button
            onClick={onClose}
            className="p-1 rounded text-dc-muted hover:text-dc-primary hover:bg-dc-hover transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-4">
          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-dc-muted uppercase mb-1">
              Post Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give your post a title"
              className="w-full px-3 py-2 rounded bg-dc-input text-dc-primary text-sm outline-none placeholder:text-dc-muted"
              maxLength={100}
              autoFocus
            />
          </div>

          {/* Content */}
          <div>
            <label className="block text-xs font-semibold text-dc-muted uppercase mb-1">
              Message
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Start your post..."
              className="w-full px-3 py-2 rounded bg-dc-input text-dc-primary text-sm outline-none placeholder:text-dc-muted resize-none"
              rows={5}
            />
          </div>

          {/* Tags */}
          <div>
            <label className="block text-xs font-semibold text-dc-muted uppercase mb-1.5">
              Tags
            </label>
            <div className="flex gap-1.5 flex-wrap mb-2">
              {availableTags.map((tag) => (
                <button
                  key={tag.id}
                  onClick={() => toggleTag(tag.id)}
                  className={clsx(
                    'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-colors',
                    selectedTags.includes(tag.id)
                      ? 'bg-[var(--brand)] text-white'
                      : 'bg-dc-tertiary text-dc-secondary hover:bg-dc-hover'
                  )}
                >
                  {tag.emoji && <span>{tag.emoji}</span>}
                  {tag.name}
                </button>
              ))}
            </div>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={newTagName}
                onChange={(e) => setNewTagName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddTag(); } }}
                placeholder="Add a new tag..."
                className="flex-1 px-2.5 py-1 rounded bg-dc-input text-dc-primary text-xs outline-none placeholder:text-dc-muted"
                maxLength={40}
              />
              <button
                onClick={handleAddTag}
                disabled={!newTagName.trim()}
                className={clsx(
                  'px-2.5 py-1 rounded text-xs font-medium text-white transition-colors',
                  newTagName.trim() ? 'opacity-100 cursor-pointer' : 'opacity-50 cursor-not-allowed'
                )}
                style={{ backgroundColor: 'var(--brand)' }}
              >
                Add
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 px-4 py-3 border-t border-dc">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded text-sm font-medium text-dc-secondary hover:text-dc-primary transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => canSubmit && onCreate(title.trim(), content.trim(), selectedTags)}
            disabled={!canSubmit}
            className={clsx(
              'px-4 py-2 rounded text-sm font-medium text-white transition-colors',
              canSubmit
                ? 'opacity-100 cursor-pointer'
                : 'opacity-50 cursor-not-allowed'
            )}
            style={{ backgroundColor: 'var(--brand)' }}
          >
            Post
          </button>
        </div>
      </div>
    </div>
  );
};
