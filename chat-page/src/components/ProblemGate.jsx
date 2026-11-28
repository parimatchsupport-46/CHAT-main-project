import { useState } from 'react';
import { NavArrowRight } from 'iconoir-react';
import { BRAND, PROBLEMS } from '../data/constants.js';

/**
 * Sabse pehla popup — user ko apni UID dikhti hai aur problem chunni hoti hai.
 * Problem chunte hi onboarding shuru (UID + problem message chat me jata hai).
 */
export default function ProblemGate({ uid, busy = false, onPick, error }) {
  const [selected, setSelected] = useState('');

  const submit = () => {
    if (!selected || busy) return;
    onPick(selected);
  };

  return (
    <div className="gate-layer" role="dialog" aria-modal="true" aria-label="Your details">
      <div className="gate-card">
        <p className="gate-brand">{BRAND.fullName}</p>

        <div className="uid-box">
          <span className="uid-cap">Your user ID</span>
          <span className="uid-value">{uid}</span>
          <span className="uid-note">Save this ID — support isi se aapko pehchanega</span>
        </div>

        <h2 className="gate-title">What problem are you facing?</h2>
        <p className="gate-sub">Apni problem chuno, taaki hum jaldi help kar sakein</p>

        <div className="gate-options" role="radiogroup" aria-label="Problem list">
          {PROBLEMS.map((p) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={selected === p.id}
              className={`gate-option${selected === p.id ? ' is-on' : ''}`}
              onClick={() => setSelected(p.id)}
              disabled={busy}
            >
              <span className="gate-radio" aria-hidden="true" />
              <span className="gate-option-label">{p.label}</span>
            </button>
          ))}
        </div>

        {error && <p className="gate-error">{error}</p>}

        <button
          type="button"
          className="gate-cta"
          onClick={submit}
          disabled={!selected || busy}
        >
          {busy ? 'Starting chat…' : 'Continue to chat'}
          {!busy && <NavArrowRight width={18} height={18} strokeWidth={2.2} color="#fff" />}
        </button>
      </div>
    </div>
  );
}
