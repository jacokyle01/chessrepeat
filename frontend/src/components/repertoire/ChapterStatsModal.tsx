import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftIcon } from 'lucide-react';
import { useTrainerStore } from '../../store/state';
import { PLAYGROUND_KEY, useAuthStore } from '../../store/auth';
import { chapterStats, SCHEDULE_BUCKETS, trainingUsers } from '../../util/chapterStats';
import SegmentedControl from '../common/SegmentedControl';
import '../modals/modals.css';
import './ChapterStatsModal.css';

const percent = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0);

/**
 * Per-chapter training stats, laid out like Settings: whose progress (a tab
 * per user with training in the chapter), how far through it they are, and
 * when their trained moves next come up.
 */
const ChapterStatsModal: React.FC<{ chapterId: string; onClose: () => void }> = ({ chapterId, onClose }) => {
  const chapter = useTrainerStore((s) => s.repertoire.find((c) => c.uuid === chapterId));
  const authUser = useAuthStore((s) => s.user);
  const me = authUser?.username ?? PLAYGROUND_KEY;

  const users = useMemo(() => (chapter ? trainingUsers(chapter, me) : []), [chapter, me]);
  const [user, setUser] = useState(me);
  const stats = useMemo(() => (chapter ? chapterStats(chapter, user) : null), [chapter, user]);
  // the bar under the pointer, for its tooltip
  const [hovered, setHovered] = useState<number | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!chapter || !stats) return null;

  const label = (key: string) => (key === me ? 'You' : key);
  const peak = Math.max(1, ...stats.schedule);

  return (
    <dialog open className="modal-dialog modal-dialog-lg stats-dialog" aria-label={`${chapter.name} stats`}>
      <div className="stats-topbar">
        <button type="button" className="stats-back-btn" aria-label="Back" title="Back" onClick={onClose}>
          <ArrowLeftIcon />
        </button>
        <div className="modal-heading">
          <h2 className="modal-heading-title">{chapter.name}</h2>
          <p className="modal-heading-subtitle">
            Training progress · {chapter.trainAs === 'white' ? 'White' : 'Black'} · {stats.total} move
            {stats.total === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      {/* whose progress: you first, then anyone else training this chapter */}
      <SegmentedControl<string>
        className="modal-heading-tabs"
        ariaLabel="Whose progress"
        value={user}
        onChange={(u) => {
          setUser(u);
          setHovered(null);
        }}
        options={users.map((u) => ({ value: u, label: label(u) }))}
      />

      <div className="stats-body">
        <section className="stats-section" aria-labelledby="stats-progress-title">
          <h3 id="stats-progress-title" className="stats-group-title">
            Progress
          </h3>
          <div className="stats-group">
            <div className="stats-tiles">
              <div className="stats-tile">
                <span className="stats-tile-value">{stats.trained}</span>
                <span className="stats-tile-label">Trained</span>
                <span className="stats-tile-sub">{percent(stats.trained, stats.total)}% of moves</span>
              </div>
              <div className="stats-tile">
                <span className="stats-tile-value">{stats.dueNow}</span>
                <span className="stats-tile-label">Due now</span>
                <span className="stats-tile-sub">for review</span>
              </div>
              <div className="stats-tile">
                <span className="stats-tile-value">{stats.unseen}</span>
                <span className="stats-tile-label">New</span>
                <span className="stats-tile-sub">never seen</span>
              </div>
            </div>
            {/* the same blue-on-gray as the chapter's progress bar: the share
                that's trained and not due */}
            <div
              className="stats-progress"
              role="img"
              aria-label={`${stats.trained - stats.dueNow} of ${stats.total} moves trained and not due`}
            >
              <span
                className="stats-progress-fill"
                style={{ width: `${percent(stats.trained - stats.dueNow, stats.total)}%` }}
              />
            </div>
          </div>
        </section>

        <section className="stats-section" aria-labelledby="stats-schedule-title">
          <h3 id="stats-schedule-title" className="stats-group-title">
            Schedule
          </h3>
          <div className="stats-group">
            <p className="stats-caption">When this player's trained moves are next due.</p>
            {stats.trained === 0 ? (
              <p className="stats-empty">Nothing trained yet, so nothing is scheduled.</p>
            ) : (
              <div className="stats-chart" aria-hidden="true" onMouseLeave={() => setHovered(null)}>
                {stats.schedule.map((count, i) => (
                  <div
                    key={SCHEDULE_BUCKETS[i].label}
                    className={`stats-col ${hovered === i ? 'is-hovered' : ''}`}
                    onMouseEnter={() => setHovered(i)}
                  >
                    <span className="stats-col-value">{count || ''}</span>
                    <div className="stats-col-track">
                      {count > 0 && (
                        <div className="stats-col-bar" style={{ height: `${(count / peak) * 100}%` }} />
                      )}
                    </div>
                    <span className="stats-col-label">{SCHEDULE_BUCKETS[i].label}</span>
                    {hovered === i && (
                      <div className="stats-tooltip" role="presentation">
                        <span className="stats-tooltip-title">{SCHEDULE_BUCKETS[i].title}</span>
                        <span>
                          {count} move{count === 1 ? '' : 's'} · {percent(count, stats.trained)}%
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            {/* the chart's numbers for screen readers */}
            <table className="visually-hidden">
              <caption>Trained moves by when they're next due</caption>
              <tbody>
                {stats.schedule.map((count, i) => (
                  <tr key={SCHEDULE_BUCKETS[i].label}>
                    <th scope="row">{SCHEDULE_BUCKETS[i].title}</th>
                    <td>{count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </dialog>
  );
};

export default ChapterStatsModal;
