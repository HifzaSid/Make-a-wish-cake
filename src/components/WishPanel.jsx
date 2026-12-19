import { useEffect, useRef } from 'react';

export default function WishPanel({ wish, index, total, openedCount, onClose, onNext }) {
  const closeRef = useRef(null);

  useEffect(() => {
    if (!wish) return undefined;

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', onKeyDown);
    const focusTimer = window.setTimeout(() => closeRef.current?.focus({ preventScroll: true }), 80);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [wish, onClose]);

  if (!wish) return null;

  return (
    <div className="wish-layer">
      <button
        type="button"
        className="wish-backdrop"
        onClick={onClose}
        tabIndex={-1}
        aria-label="Close this wish"
      />
      <aside
        className="wish-panel"
        role="dialog"
        aria-modal="false"
        aria-labelledby="wish-panel-title"
        style={{ '--accent': wish.color }}
        key={wish.no}
      >
        <span className="wish-panel-tape" aria-hidden="true" />
        <button
          ref={closeRef}
          type="button"
          className="wish-close"
          onClick={onClose}
          aria-label="Close this wish"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
        </button>

        <div className="wish-panel-head">
          <span className="wish-seal" aria-hidden="true">
            {wish.no}
          </span>
          <div>
            <p className="wish-kicker">Slice {index + 1} of {total}</p>
            <p className="wish-opened">Wish opened</p>
          </div>
        </div>

        <h3 id="wish-panel-title">{wish.title}</h3>
        <p className="wish-text">{wish.text}</p>

        <div className="wish-panel-foot">
          <span className="wish-count">
            {openedCount} of {total} opened
          </span>
          <button type="button" className="wish-next" onClick={onNext}>
            Next wish
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 12h15M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>
      </aside>
    </div>
  );
}
