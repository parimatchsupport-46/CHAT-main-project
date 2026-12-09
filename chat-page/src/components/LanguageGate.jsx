import { useState } from 'react';
import { NavArrowRight } from 'iconoir-react';
import Flag from './Flags.jsx';
import { LANGUAGES } from '../data/constants.js';

/**
 * Doosra popup — welcome message ke baad language chunni hoti hai.
 * Language chunte hi wo bhi chat me message ban kar jati hai.
 */
export default function LanguageGate({ busy = false, onPick, error }) {
  const [selected, setSelected] = useState('');
  const current = LANGUAGES.find((l) => l.id === selected);

  const submit = () => {
    if (!selected || busy) return;
    onPick(selected);
  };

  return (
    <div className="gate-layer" role="dialog" aria-modal="true" aria-label="Choose language">
      <div className="gate-card">
        <h2 className="gate-title center">Select your language</h2>
        <p className="gate-sub center">Choose your language</p>

        <div className="lang-list" role="radiogroup" aria-label="Language list">
          {LANGUAGES.map((l) => (
            <button
              key={l.id}
              type="button"
              role="radio"
              aria-checked={selected === l.id}
              className={`lang-option${selected === l.id ? ' is-on' : ''}`}
              onClick={() => setSelected(l.id)}
              disabled={busy}
            >
              <Flag code={l.flag} size={30} />
              <span className="lang-label">{l.label}</span>
              <span className="lang-native">{l.native}</span>
              <span className="gate-radio" aria-hidden="true" />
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
          {busy ? 'Saving…' : `Continue in ${current?.label || 'English'}`}
          {!busy && <NavArrowRight width={18} height={18} strokeWidth={2.2} color="#fff" />}
        </button>
      </div>
    </div>
  );
}
