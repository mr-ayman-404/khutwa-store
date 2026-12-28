import { useEffect } from 'react';
import { useLang } from '../i18n/LangContext';

interface SizeGuideModalProps {
  open: boolean;
  selectedEu: number | null;
  onClose: () => void;
}

const SIZE_CONVERSIONS = [
  { eu: 39, us: '6.5', uk: '5.5', cm: '24.7' },
  { eu: 40, us: '7.5', uk: '6.5', cm: '25.3' },
  { eu: 41, us: '8', uk: '7', cm: '26.0' },
  { eu: 42, us: '9', uk: '8', cm: '26.7' },
  { eu: 43, us: '10', uk: '9', cm: '27.3' },
  { eu: 44, us: '10.5', uk: '9.5', cm: '28.0' },
  { eu: 45, us: '11.5', uk: '10.5', cm: '28.7' },
  { eu: 46, us: '12.5', uk: '11.5', cm: '29.3' },
] as const;

export function SizeGuideModal({ open, selectedEu, onClose }: SizeGuideModalProps) {
  const { t } = useLang();
  const guide = t.product.sizeGuide;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="size-guide-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <h2 id="size-guide-title" className="modal-title">{guide.title}</h2>
            <p className="modal-subtitle">{guide.subtitle}</p>
          </div>
          <button
            type="button"
            className="drawer-close"
            onClick={onClose}
            aria-label={guide.close}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d="M4 4L14 14M14 4L4 14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="size-table-wrap">
          <table className="size-table tnums">
            <thead>
              <tr>
                <th scope="col">{guide.headers.eu}</th>
                <th scope="col">{guide.headers.us}</th>
                <th scope="col">{guide.headers.uk}</th>
                <th scope="col">{guide.headers.cm}</th>
              </tr>
            </thead>
            <tbody>
              {SIZE_CONVERSIONS.map((row) => {
                const isSelected = selectedEu === row.eu;
                return (
                  <tr key={row.eu} className={isSelected ? 'is-highlighted' : undefined}>
                    <td>{row.eu}</td>
                    <td>{row.us}</td>
                    <td>{row.uk}</td>
                    <td>{row.cm}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <p className="modal-tip">{guide.tip}</p>
      </div>
    </div>
  );
}
