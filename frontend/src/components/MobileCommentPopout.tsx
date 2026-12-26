import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { MessageSquareTextIcon, PencilIcon } from 'lucide-react';
import { useTrainerStore, MAX_COMMENT_CHARS } from '../store/state';
import { commentText } from '../util/comment';
import './MobileCommentPopout.css';

/**
 * Phone-only slot at the far right of the row under the board. On phones the
 * PGN tree (where comments normally live) is hidden while studying, so when
 * the current move carries a comment a button appears here, and tapping it
 * pops the comment out of the button as a bubble to read or edit.
 *
 * The slot itself is always rendered, so the rest of the row keeps its place
 * whether or not a move has a comment.
 */
const MobileCommentPopout: React.FC = () => {
  const trainingMethod = useTrainerStore((s) => s.trainingMethod);
  const selectedNode = useTrainerStore((s) => s.selectedNode);
  const selectedPath = useTrainerStore((s) => s.selectedPath) || '';
  const selectedChapterId = useTrainerStore((s) => s.selectedChapterId);

  const comment: string = (selectedNode as any)?.data?.comment ?? '';
  // a comment that's only arrows and highlights has nothing to read
  const hasComment = trainingMethod === 'study' && !!commentText(comment);

  return (
    <div className="comment-slot">
      {/* keyed on the move, so moving on closes the bubble */}
      {hasComment && (
        <CommentBubble key={`${selectedChapterId}:${selectedPath}`} comment={comment} path={selectedPath} />
      )}
    </div>
  );
};

const CommentBubble = ({ comment, path }: { comment: string; path: string }) => {
  const setCommentAt = useTrainerStore((s) => s.setCommentAt);
  const [open, setOpen] = useState(false);
  // the text being edited, or null while just reading
  const [draft, setDraft] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const editing = draft !== null;

  const close = () => {
    setOpen(false);
    setDraft(null);
  };

  useEffect(() => {
    if (!open) return;
    // A tap elsewhere dismisses the bubble, but never throws away an edit.
    const onPointerDown = (e: PointerEvent) => {
      if (!editing && !rootRef.current?.contains(e.target as Node)) close();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, editing]);

  // Cap the bubble to the screen left below it, so a long comment scrolls
  // inside the bubble instead of running off the bottom.
  useLayoutEffect(() => {
    const bubble = bubbleRef.current;
    if (!open || !bubble) return;
    const fit = () => {
      // the row's edge rather than the bubble's, which is mid-animation
      const top = rootRef.current!.getBoundingClientRect().bottom;
      bubble.style.setProperty('--bubble-room', `${window.innerHeight - top}px`);
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [open]);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!editing || !ta) return;
    ta.focus();
    ta.setSelectionRange(ta.value.length, ta.value.length);
  }, [editing]);

  const save = async () => {
    if (draft === null) return;
    await setCommentAt(draft, path);
    close();
  };

  return (
    <div ref={rootRef}>
      <div className="control-tab">
        <button
          type="button"
          onClick={() => (open ? close() : setOpen(true))}
          className={`control-tab-btn comment-slot-btn ${open ? 'is-open' : ''}`}
          aria-expanded={open}
          aria-label="Move comment"
          title="Move comment"
        >
          <MessageSquareTextIcon size={18} />
        </button>
      </div>

      {open && (
        <div ref={bubbleRef} className="comment-bubble" role="dialog" aria-label="Move comment">
          {editing ? (
            <>
              <textarea
                ref={textareaRef}
                rows={4}
                value={draft}
                maxLength={MAX_COMMENT_CHARS}
                aria-label="Comment"
                placeholder="Add comment…"
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    void save();
                  }
                }}
                className="comment-bubble-textarea"
              />
              <div className="comment-bubble-actions">
                <button type="button" onClick={() => setDraft(null)} className="comment-bubble-cancel">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void save()}
                  disabled={draft === comment}
                  className="comment-bubble-save"
                >
                  Save
                </button>
              </div>
            </>
          ) : (
            <>
              {/* focusable, so it scrolls from the keyboard too */}
              <div className="comment-bubble-text" tabIndex={0}>
                {commentText(comment)}
              </div>
              <button
                type="button"
                onClick={() => setDraft(comment)}
                className="comment-bubble-edit"
                aria-label="Edit comment"
                title="Edit comment"
              >
                <PencilIcon size={16} />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default MobileCommentPopout;
