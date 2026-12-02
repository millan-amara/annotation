import React from 'react';
import { AudioLines, Camera, FileText } from 'lucide-react';

/** A small animated diagram of Peskaya's three data work streams. */
export default function HeroSignal() {
  return (
    <div className="hero-graphic" role="img" aria-label="Animated diagram linking speech, image and text work to a managed contributor team">
      <svg className="hero-graphic__paths" viewBox="0 0 560 390" aria-hidden="true">
        <defs>
          <linearGradient id="stream-violet" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#a98aff" />
            <stop offset="1" stopColor="#6d28d9" />
          </linearGradient>
        </defs>
        <circle cx="280" cy="192" r="118" fill="none" stroke="#e9e1f6" strokeWidth="1.5" />
        <circle className="hero-graphic__orbit" cx="280" cy="192" r="150" fill="none" stroke="#eee9f4" strokeWidth="1" strokeDasharray="3 8" />
        <path className="hero-graphic__stream hero-graphic__stream--one" d="M96 74C175 74 181 190 280 192" fill="none" stroke="url(#stream-violet)" strokeWidth="2" strokeLinecap="round" />
        <path className="hero-graphic__stream hero-graphic__stream--two" d="M467 78C383 82 377 191 280 192" fill="none" stroke="url(#stream-violet)" strokeWidth="2" strokeLinecap="round" />
        <path className="hero-graphic__stream hero-graphic__stream--three" d="M96 312C183 306 196 199 280 192" fill="none" stroke="url(#stream-violet)" strokeWidth="2" strokeLinecap="round" />
        <circle cx="96" cy="74" r="5" fill="#8a5be8" />
        <circle cx="467" cy="78" r="5" fill="#8a5be8" />
        <circle cx="96" cy="312" r="5" fill="#8a5be8" />
        <circle className="hero-graphic__hub-ring" cx="280" cy="192" r="28" fill="#fff" stroke="#d8c8f2" strokeWidth="1.5" />
        <circle cx="280" cy="192" r="9" fill="#6d28d9" />
      </svg>
      <div className="hero-graphic__hub"><img src="/logo.svg" alt="" /><span>PEOPLE<br />IN THE LOOP</span></div>
      <div className="hero-graphic__label hero-graphic__label--speech"><AudioLines size={16} /><span>SPEECH<br /><b>Transcription</b></span></div>
      <div className="hero-graphic__label hero-graphic__label--image"><Camera size={16} /><span>IMAGE<br /><b>Collection</b></span></div>
      <div className="hero-graphic__label hero-graphic__label--text"><FileText size={16} /><span>TEXT<br /><b>Model review</b></span></div>
      <div className="hero-graphic__caption">DATA OPERATIONS · NAIROBI, KENYA</div>
    </div>
  );
}
