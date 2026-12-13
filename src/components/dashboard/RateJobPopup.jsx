import { useEffect, useRef, useState } from 'react';
import { Star, CheckCircle2, X } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { useLiveUpdates } from '../../hooks/useLiveUpdates';
import './RateJobPopup.css';
import { createPortal } from 'react-dom';

const COMMENT_MAX = 500;
const LABELS = ['', 'Poor', 'Below average', 'Good', 'Very good', 'Excellent'];
const DISMISSED_KEY = 'wingman_rating_dismissed';

// Jobs the customer closed with "Not now" (this browser only)
function readDismissed() {
    try {
        return JSON.parse(localStorage.getItem(DISMISSED_KEY)) || [];
    } catch {
        return [];
    }
}
function rememberDismissed(code) {
    try {
        const list = readDismissed().filter((c) => c !== code);
        list.push(code);
        localStorage.setItem(DISMISSED_KEY, JSON.stringify(list.slice(-20)));
    } catch {
        // Storage blocked: the popup may just appear again next time
    }
}

// Opens a rating popup for the newest completed job that can still be rated.
// Re-checks instantly when a job changes status (the mechanic marks it completed).
export default function RateJobPopup() {
    const [tick, setTick] = useState(0);
    const [job, setJob] = useState(null);

    useLiveUpdates(['job:status'], () => setTick((t) => t + 1));

    useEffect(() => {
        let cancelled = false;
        apiFetch('/api/requests?status=completed&limit=5')
            .then((data) => {
                if (cancelled) return;
                const dismissed = readDismissed();
                setJob(data.requests.find((r) => r.can_review && !dismissed.includes(r.request_code)) || null);
            })
            .catch(() => {
                // Network problem: no popup this time
            });
        return () => {
            cancelled = true;
        };
    }, [tick]);

    if (!job) return null;

    const close = () => {
        rememberDismissed(job.request_code);
        setJob(null);
    };

    // Portal: draw the popup directly in <body>, so no parent card can clip or trap it
    return createPortal(
        <RatingDialog key={job.request_code} job={job} onClose={close} />,
        document.body
    );
}

function RatingDialog({ job, onClose }) {
    const [rating, setRating] = useState(0);
    const [hover, setHover] = useState(0);
    const [comment, setComment] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [done, setDone] = useState(false);

    // Latest onClose without re-running the effect below on every render
    const onCloseRef = useRef(onClose);
    useEffect(() => {
        onCloseRef.current = onClose;
    });

    // On open: focus the first star, and let Escape close the popup
    const firstStarRef = useRef(null);
    useEffect(() => {
        firstStarRef.current?.focus();
        const onKey = (e) => {
            if (e.key === 'Escape') onCloseRef.current();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    const shown = hover || rating;
    const mechanicName = job.mechanic?.full_name || 'your mechanic';

    const submit = async () => {
        if (!rating || busy) return;
        setBusy(true);
        setError('');
        try {
            await apiFetch(`/api/requests/${job.request_code}/review`, {
                method: 'POST',
                body: { rating, comment: comment.trim() || undefined },
            });
            setDone(true);
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="rate-pop__overlay" onClick={onClose}>
            <div
                className="rate-pop"
                role="dialog"
                aria-modal="true"
                aria-labelledby="rate-pop-title"
                onClick={(e) => e.stopPropagation()}
            >
                <button type="button" className="rate-pop__close" onClick={onClose} aria-label="Close">
                    <X size={18} />
                </button>

                {done ? (
                    <div className="rate-pop__done">
                        <CheckCircle2 size={44} />
                        <h3 id="rate-pop-title">Thanks for rating {mechanicName}!</h3>
                        <p>Your feedback helps other drivers choose the right mechanic.</p>
                        <button type="button" className="rate-pop__submit" onClick={onClose}>
                            Close
                        </button>
                    </div>
                ) : (
                    <>
                        <span className="rate-pop__eyebrow">JOB COMPLETED • {job.request_code}</span>
                        <h3 id="rate-pop-title" className="rate-pop__title">How was {mechanicName}?</h3>
                        <p className="rate-pop__sub">{job.service?.name} • {job.location_text}</p>

                        <div className="rate-pop__stars" onMouseLeave={() => setHover(0)}>
                            {[1, 2, 3, 4, 5].map((n) => (
                                <button
                                    key={n}
                                    ref={n === 1 ? firstStarRef : undefined}
                                    type="button"
                                    className="rate-pop__star"
                                    aria-label={`${n} star${n > 1 ? 's' : ''}`}
                                    aria-pressed={rating === n}
                                    onMouseEnter={() => setHover(n)}
                                    onClick={() => setRating(n)}
                                >
                                    <Star size={34} fill={n <= shown ? '#EAB308' : 'none'} color="#EAB308" />
                                </button>
                            ))}
                        </div>
                        <div className="rate-pop__label">{LABELS[shown] || 'Tap a star'}</div>

                        <textarea
                            className="rate-pop__comment"
                            rows={3}
                            maxLength={COMMENT_MAX}
                            placeholder="Anything to add? (optional)"
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                        />
                        <div className="rate-pop__count">{comment.length}/{COMMENT_MAX}</div>

                        {error && <p className="rate-pop__error">{error}</p>}

                        <div className="rate-pop__actions">
                            <button type="button" className="rate-pop__later" onClick={onClose}>
                                Not now
                            </button>
                            <button type="button" className="rate-pop__submit" onClick={submit} disabled={!rating || busy}>
                                {busy ? 'Sending…' : 'Submit rating'}
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}