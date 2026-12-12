import React, { useEffect, useRef } from 'react';

type CheckoutDialogProps = {
  event: any;
  quantity: number;
  total: number;
  busy: boolean;
  onClose: () => void;
  onConfirm: () => void;
};

export default function CheckoutDialog({ event, quantity, total, busy, onClose, onConfirm }: CheckoutDialogProps) {
  const closeButton = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLElement>(null);

  useEffect(() => {
    closeButton.current?.focus();
    const handleKeyDown = (keyboardEvent: KeyboardEvent) => {
      if (keyboardEvent.key === 'Escape' && !busy) onClose();
      if (keyboardEvent.key === 'Tab' && !busy) {
        const controls = dialog.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
        if (!controls?.length) return;
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (keyboardEvent.shiftKey && document.activeElement === first) {
          keyboardEvent.preventDefault();
          last.focus();
        } else if (!keyboardEvent.shiftKey && document.activeElement === last) {
          keyboardEvent.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [busy, onClose]);

  const eventDate = new Date(event.event_date);
  const dateText = eventDate.toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });

  return (
    <div className="checkout-backdrop" onMouseDown={e => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <section ref={dialog} className="checkout-dialog" role="dialog" aria-modal="true" aria-labelledby="checkout-title" aria-describedby="checkout-description">
        <button ref={closeButton} className="checkout-close" type="button" aria-label="Close confirmation" onClick={onClose} disabled={busy}>×</button>
        <span className="eyebrow">ONE LAST LOOK</span>
        <h2 id="checkout-title">Confirm your tickets</h2>
        <p id="checkout-description" className="checkout-event-name">{event.name}</p>
        <div className="checkout-details">
          <div><span>WHEN</span><b>{dateText}</b></div>
          <div><span>WHERE</span><b>{event.venue}</b></div>
          <div><span>TICKETS</span><b>{quantity}</b></div>
          <div className="checkout-total"><span>TOTAL</span><b>₹{total.toLocaleString('en-IN')}</b></div>
        </div>
        <p className="checkout-payment-note">This is a reservation only. No payment will be collected.</p>
        <div className="checkout-actions">
          <button className="checkout-back-btn" type="button" onClick={onClose} disabled={busy}>Go back</button>
          <button className="primary-btn" type="button" onClick={onConfirm} disabled={busy}>{busy ? 'Confirming…' : 'Confirm booking'}</button>
        </div>
      </section>
    </div>
  );
}
