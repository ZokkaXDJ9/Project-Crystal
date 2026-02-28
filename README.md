# Project Crystal

A pixel-perfect, feature-rich chat application UI built entirely in the browser with **React**, **TypeScript**, **Tailwind CSS**, and **Zustand**. Everything runs client-side — no backend, no database, no accounts. This is a **proof of concept / frontend prototype** demonstrating that a complex, real-time-feeling communication interface can be built as a single-page app with realistic interactions and state management.

> **Important:** This project has no actual networking, authentication, or persistence beyond your browser's local storage. All data is seeded on first load and lives only in your browser. It is a UI/UX prototype, not a production messaging platform.

---

## Live Demo

**[Launch Project Crystal](https://ZokkaXDJ9.github.io/Project-Crystal/)**

---

## What You Can Do

Everything below works in the browser right now. All interactions happen client-side with mock data.

### Servers & Channels

- Browse **3 pre-seeded servers** (Gaming Hub, Dev Team, Music Lounge) with multiple categories and channels each
- **Create new servers** with a name and icon
- **Create channels** (text, voice, forum, announcement) via right-click context menus on categories
- **Create categories** via right-click context menus on the server sidebar
- **Rename, edit topic, and delete** channels and categories through context menus
- **Drag-and-drop reorder** channels within categories and categories within servers
- **Collapse/expand** categories in the sidebar
- **Switch between servers** using the server list on the left

### Messaging

- **Send messages** in any text channel with a full message composer
- **Edit and delete** your own messages
- **Reply** to messages (with a reply preview above the message)
- **Pin and unpin** messages (with a pinned messages panel)
- **Markdown formatting**: bold, italic, strikethrough, code blocks, inline code, blockquotes, spoiler tags
- **@mention users** with autocomplete (`@username`) — mentioned users are highlighted
- **Emoji reactions** — add, remove, and see who reacted
- **Emoji picker** with search, categories, and recently-used tracking
- **GIF picker** (powered by Tenor API)
- **Sticker picker** with server custom stickers
- **Typing indicators** — simulated bot typing activity
- **Message timestamps** with relative formatting
- **Message grouping** — consecutive messages from the same author are visually grouped

### Threads & Forums

- **Create threads** from any message in a text channel
- **Browse threads** via the Threads panel
- **Forum channels** with full post creation (title, tags, content)
- **Forum tag system** — filter posts by tags, create posts with multiple tags
- **Forum post views** — open a post to see its discussion thread
- **Pin and lock** forum posts (admins/moderators)
- **Forum post context menus** with moderation options

### Direct Messages

- **1-on-1 DMs** and **group DMs** with multi-participant support
- **DM sidebar** with conversation list and unread indicators
- **Create new DMs** by clicking users or through the friend list
- **Group DM member list** panel

### User Profiles & Presence

- **User profile popups** (left-click any avatar) — compact card with status, roles, and quick actions
- **Full profile modal** (click "View Profile") — detailed view with mutual servers, mutual friends, notes, and moderation actions
- **Upload profile pictures** — crop tool with circular crop and zoom/pan
- **Upload banners** — crop tool with rectangular crop and zoom/pan
- **Custom status** — set via the status picker in the bottom-left user panel
- **Presence statuses** — Online, Idle, Do Not Disturb, Offline (with appropriate dot indicators)
- **Friend system** — send/accept/decline requests, remove friends
- **Block and ignore** users
- **User notes** — private per-user notes that persist in local storage

### Permissions & Roles

- **32-bit permission bitfield system** with 30+ individual permissions
- **Role hierarchy** with drag-and-drop reordering
- **Role color display** throughout the UI (member list, profile cards, messages)
- **Channel-specific permission overrides** — allow/deny/neutral per-role per-channel
- **Category-level permission overrides** that channels inherit from
- **Channel overrides show only channel-relevant permissions** (no server-level permissions like "Manage Server" appearing in channel settings)
- **Server Settings panel** — manage roles, permissions, server info, emoji, stickers

### Server Administration

- **Server Settings** — edit server name, description, banner
- **Role management** — create, edit, reorder, delete roles with full permission editing
- **Custom emoji management** — add, rename, delete server emojis
- **Custom sticker management** — add images as stickers
- **Invite system** — generate invite links, join other servers by invite code
- **Member management** — view members, their roles, and join dates
- **Announcement channels** — designated channels for announcements
- **Rules channel** designation

### Settings & Customization

- **Full settings panel** with multiple tabs:
  - **My Account** — view profile card with uploadable avatar and banner
  - **Profiles** — edit display name, avatar color, custom status with live preview
  - **Appearance** — theme (dark/light), density (cozy/compact), font size slider, custom font selection, custom theme colors with presets
  - **Accessibility** — reduced motion, larger text toggles
  - **Voice & Video** — mock audio device settings
  - **Keybinds** — reference for keyboard shortcuts
  - **About** — credits and version info
  - **Reset Demo Data** — wipe local storage and start fresh

### Navigation & Search

- **URL-based navigation** — deep links to servers, channels, DMs (browser back/forward works)
- **Search panel** (`Ctrl+F`) — search messages within the current channel
- **Command palette** (`Ctrl+K`) — quick navigation to any channel or server
- **Keyboard shortcuts** — Escape to close modals, Enter to send messages, etc.

### UI Polish

- **Context menus** everywhere — right-click on servers, channels, categories, messages, users, roles for relevant actions
- **Toasts** — success/error notifications for actions
- **Modal system** — consistent modal dialogs for editing, confirming, and creating
- **Smooth animations** — fade-ins, slide-ups, transitions
- **Bot engine** — automated bot messages and presence changes to make the mock feel alive
- **Unread indicators** — bold channel names and notification badges for unread messages
- **Member list** — right sidebar with online/offline grouping and role sections
- **Side panel** (right drawer) for threads browser, pinned messages
- **Image crop modal** — full drag-to-pan, zoom slider, circle/rectangle crop for avatars and banners
- **Multi-tab sync** via BroadcastChannel — changes in one tab reflect in others
- **Responsive layout** with flexible panel widths

---

## Tech Stack

| Layer     | Technology                          |
| --------- | ----------------------------------- |
| Framework | React 18                            |
| Language  | TypeScript 5.6 (strict mode)        |
| Styling   | Tailwind CSS 3.4                    |
| State     | Zustand 4.5 with persist middleware |
| Build     | Vite 6                              |
| Icons     | Lucide React                        |
| Dates     | date-fns                            |

Zero backend dependencies. No WebSocket, no REST API, no database. All state lives in Zustand with localStorage persistence.

---

## Getting Started

### Prerequisites

- Node.js 18+ and npm

### Local Development

```bash
# Clone the repository
git clone https://github.com/ZokkaXDJ9/Project-Crystal.git
cd Project-Crystal

# Install dependencies
npm install

# Start dev server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Production Build

```bash
npm run build
npm run preview
```

---

## Project Structure

```
src/
├── components/
│   ├── chat/        # ChatArea, MessageList, Message, MessageComposer, etc.
│   ├── server/      # ServerList, ChannelSidebar, ServerSettings, MemberList
│   ├── dm/          # DMList, DmMemberPanel
│   ├── forum/       # ForumView, ForumPostView
│   ├── user/        # UserPanel, UserProfilePopup, FullProfileModal, etc.
│   ├── modals/      # EditChannelModal, CommandPalette, ImageCropModal, etc.
│   ├── pickers/     # EmojiPicker, GifPicker, StickerPicker
│   ├── layout/      # SidePanel, Toast
│   ├── settings/    # UserSettingsPanel
│   └── ui/          # Avatar, ContextMenu, Modal, StatusIcon, InputModal
├── data/            # Seed data (initial demo state)
├── engine/          # Bot engine (automated activity simulation)
├── hooks/           # Custom hooks (keyboard, URL navigation, click outside)
├── lib/             # Utilities, permissions, markdown renderer
├── store/           # Zustand store (single source of truth)
├── types.ts         # TypeScript type definitions
└── App.tsx          # Root layout
```

---

## Disclaimer

This is a **proof of concept**. It is not affiliated with, endorsed by, or connected to Discord Inc. in any way. The project exists purely as a frontend engineering exercise and UI demonstration. No real communication functionality exists — all interactions are simulated locally in your browser.

---

## License

MIT
