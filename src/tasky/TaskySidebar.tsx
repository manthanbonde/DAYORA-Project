import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';

export interface TaskyConversationSummary {
  id: string;
  title: string;
  messageCount: number;
  updatedAt: number;
  archived?: boolean;
}

export interface TaskySidebarSnapshot {
  conversations: TaskyConversationSummary[];
  currentId: string;
  search: string;
  tab: 'active' | 'archived';
}

type SidebarBridgeWindow = Window & {
  getTaskySidebarSnapshot?: () => TaskySidebarSnapshot;
  auraNewConversation?: () => void;
  setTaskySidebarSearch?: (val: string) => void;
  setTaskySidebarTab?: (tab: 'active' | 'archived') => void;
  switchAuraConversation?: (id: string) => void;
  renameAuraConversation?: (id: string) => void;
  archiveAuraConversation?: (id: string) => void;
  deleteAuraConversation?: (id: string) => void;
  closeTaskySidebarDrawer?: () => void;
};

const sidebarListeners = new Set<() => void>();

export function notifyTaskySidebarChange() {
  sidebarListeners.forEach((fn) => fn());
}

function readSnapshot(): TaskySidebarSnapshot {
  const w = window as SidebarBridgeWindow;
  if (typeof w.getTaskySidebarSnapshot === 'function') {
    return w.getTaskySidebarSnapshot();
  }
  return { conversations: [], currentId: '', search: '', tab: 'active' };
}

export function TaskySidebarPanel() {
  const [snap, setSnap] = useState<TaskySidebarSnapshot>(() => readSnapshot());
  const [searchFocused, setSearchFocused] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    const sync = () => setSnap(readSnapshot());
    sync();
    sidebarListeners.add(sync);
    return () => {
      sidebarListeners.delete(sync);
    };
  }, []);

  const w = window as SidebarBridgeWindow;
  const query = snap.search.trim().toLowerCase();
  const activeCount = snap.conversations.filter((c) => !c.archived).length;
  const archivedCount = snap.conversations.filter((c) => !!c.archived).length;
  const filtered = snap.conversations
    .filter((c) => (snap.tab === 'archived' ? !!c.archived : !c.archived))
    .filter((c) => !query || c.title.toLowerCase().includes(query))
    .sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <MotionConfig reducedMotion="user">
      <div className="tasky-sb">
        {/* 1. Liquid-Glass New Chat Pill Button */}
        <motion.button
          type="button"
          className="tasky-sb-newchat"
          whileHover={reduced ? undefined : { y: -1.5, scale: 1.01 }}
          whileTap={reduced ? undefined : { scale: 0.975 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          onClick={() => {
            w.closeTaskySidebarDrawer?.();
            w.auraNewConversation?.();
          }}
        >
          <span className="tasky-sb-newchat-sheen" aria-hidden="true" />
          <span className="tasky-sb-newchat-plus" aria-hidden="true">＋</span>
          <span>New chat</span>
        </motion.button>

        {/* 2. Frosted Search Input with Animated Focus Ring */}
        <div className={`tasky-sb-search-wrap ${searchFocused ? 'is-focused' : ''}`}>
          <svg
            className="tasky-sb-search-icon"
            viewBox="0 0 24 24"
            width="13"
            height="13"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            type="text"
            className="tasky-sb-search"
            placeholder="Search conversations"
            aria-label="Search conversations"
            value={snap.search}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            onChange={(e) => {
              w.setTaskySidebarSearch?.(e.target.value);
              setSnap(readSnapshot());
            }}
          />
          {snap.search && (
            <button
              type="button"
              className="tasky-sb-search-clear"
              aria-label="Clear search"
              title="Clear search"
              onClick={() => {
                w.setTaskySidebarSearch?.('');
                setSnap(readSnapshot());
              }}
            >
              ×
            </button>
          )}
        </div>

        {/* 3. Active / Archived Segmented Control */}
        <div className="tasky-sb-tabs" role="tablist" aria-label="Conversation filter">
          {(['active', 'archived'] as const).map((tabKey) => {
            const isSelected = snap.tab === tabKey;
            const count = tabKey === 'active' ? activeCount : archivedCount;
            return (
              <button
                key={tabKey}
                type="button"
                role="tab"
                aria-selected={isSelected}
                className={`tasky-sb-tab ${isSelected ? 'is-active' : ''}`}
                onClick={() => {
                  w.setTaskySidebarTab?.(tabKey);
                  setSnap(readSnapshot());
                }}
              >
                {isSelected && (
                  <motion.span
                    layoutId="taskySidebarTabPill"
                    className="tasky-sb-tab-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
                <span className="tasky-sb-tab-label">
                  {tabKey === 'active' ? 'Active' : 'Archived'}
                  {count > 0 && <em className="tasky-sb-tab-count">{count}</em>}
                </span>
              </button>
            );
          })}
        </div>

        {/* 4. HISTORY Heading */}
        <div className="tasky-sb-heading">HISTORY</div>

        {/* 5. Conversation Cards or Empty State */}
        <div className="tasky-sb-list" id="auraHistoryList">
          <AnimatePresence mode="wait" initial={false}>
            {filtered.length > 0 ? (
              <motion.div
                key={`list-${snap.tab}`}
                className="tasky-sb-cards"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
              >
                {filtered.map((c) => {
                  const isActive = c.id === snap.currentId;
                  return (
                    <motion.div
                      key={c.id}
                      layout={reduced ? false : 'position'}
                      className={`tasky-sb-card ${isActive ? 'is-active' : ''}`}
                      whileHover={reduced ? undefined : { x: 2 }}
                      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <button
                        type="button"
                        className="tasky-sb-card-main"
                        onClick={() => {
                          w.closeTaskySidebarDrawer?.();
                          w.switchAuraConversation?.(c.id);
                        }}
                      >
                        <strong title={c.title}>{c.title}</strong>
                        <small>
                          {c.messageCount} {c.messageCount === 1 ? 'message' : 'messages'} ·{' '}
                          {new Date(c.updatedAt).toLocaleDateString()}
                        </small>
                      </button>
                      <div className="tasky-sb-card-actions">
                        <button
                          type="button"
                          title="Rename"
                          aria-label={`Rename ${c.title}`}
                          onClick={() => w.renameAuraConversation?.(c.id)}
                        >
                          ✎
                        </button>
                        <button
                          type="button"
                          title={c.archived ? 'Restore to Active' : 'Archive'}
                          aria-label={c.archived ? `Restore ${c.title}` : `Archive ${c.title}`}
                          onClick={() => w.archiveAuraConversation?.(c.id)}
                        >
                          {c.archived ? '↩' : '▢'}
                        </button>
                        <button
                          type="button"
                          className="tasky-sb-delete-btn"
                          title="Delete chat"
                          aria-label={`Delete chat ${c.title}`}
                          onClick={() => w.deleteAuraConversation?.(c.id)}
                        >
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M3 6h18" />
                            <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                            <line x1="10" y1="11" x2="10" y2="17" />
                            <line x1="14" y1="11" x2="14" y2="17" />
                          </svg>
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </motion.div>
            ) : (
              <motion.div
                key={`empty-${snap.tab}`}
                className="tasky-sb-empty"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                {snap.tab === 'archived'
                  ? 'No archived conversations yet.'
                  : 'Your conversations will appear here.'}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}
