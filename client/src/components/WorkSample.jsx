import { useState } from 'react';
import { AudioLines, Languages, Scan, Scale, Check } from 'lucide-react';

const samples = [
  ['Speech', AudioLines, 'Speaker segmentation', 'en-US'],
  ['Text', Languages, 'Translation review', 'en → sw'],
  ['Vision', Scan, 'Object annotation', '640 × 320'],
  ['Evaluation', Scale, 'Response ranking', 'Accuracy'],
];

const lines = [
  ['00:00.0', 'A', 'Which train goes to Boston?'],
  ['00:02.2', 'B', 'The express leaves at three.'],
  ['00:04.4', 'A', 'Great, thank you.'],
];

function Transcript() {
  const [active, setActive] = useState(1);
  return (
    <>
      <svg viewBox="0 0 440 108" aria-hidden="true" className="w-full">
        <rect x={active * 160} width={active === 2 ? 120 : 160} height="108" fill="#eee7ff" rx="6" />
        {Array.from({ length: 110 }, (_, i) => {
          const segment = Math.floor(i / 40);
          const phase = i % 40;
          const h = 3 + 84 * Math.abs(Math.sin(phase * 0.41) * Math.cos(i * 2.13)) * Math.min(1, phase / 5, (39 - phase) / 6, (109 - i) / 6);
          return <rect key={i} x={i * 4 + 1} y={54 - h / 2} width="2.5" height={h} rx="1.25"
            fill={segment === active ? '#6d28d9' : '#ada0cb'} />;
        })}
      </svg>
      <div className="mt-5 grid gap-1">
        {lines.map(([time, speaker, text], index) => (
          <button key={time} type="button" aria-pressed={index === active} onClick={() => setActive(index)}
            className="sample-line grid items-center gap-2 rounded-lg px-2 py-2.5 text-left text-sm hover:bg-ink-50">
            <span className="font-mono text-xs">{time}</span>
            <strong className="grid size-6 place-items-center rounded-full bg-accent-100 text-xs text-accent-700">{speaker}</strong>
            <span>{text}</span>
          </button>
        ))}
      </div>
    </>
  );
}

function ObjectAnnotation() {
  const [marked, setMarked] = useState(true);
  return (
    <>
      <svg viewBox="0 0 640 320" className="w-full rounded-lg" role="img" aria-label="Illustrated ceramic mug with optional object boundary">
        <rect width="640" height="320" fill="#eeeae4"/>
        <path d="M0 218H640V320H0Z" fill="#dbd6cc"/>
        <ellipse cx="340" cy="253" rx="145" ry="13" fill="#37302c" opacity=".12"/>
        <path d="M374 125 C490 88 472 227 376 207" stroke="#436054" strokeWidth="24" fill="none"/>
        <path d="M204 88 H402 L390 232 Q385 263 303 263 T216 232Z" fill="#547362"/>
        <path d="M223 106 L234 225 Q236 238 267 240 L260 108Z" fill="#72917e"/>
        <ellipse cx="303" cy="88" rx="99" ry="20" fill="#a9c2b2"/>
        <ellipse cx="303" cy="88" rx="90" ry="15" fill="#34493e"/>
        {marked && <g fill="#6325cc">
          <rect x="204" y="68" width="263" height="195" fill="none" stroke="#6325cc" strokeWidth="3"/>
          <rect x="204" y="34" width="87" height="34"/>
          <text x="217" y="58" fill="white" fontSize="22">mug</text>
        </g>}
      </svg>
      <button type="button" className="mt-3 min-h-11 text-sm font-medium text-accent-700" onClick={() => setMarked(!marked)}>
        {marked ? 'Hide bounding box' : 'Show bounding box'}
      </button>
      <p className="font-mono text-xs text-ink-600">x 204 · y 68 · width 263 · height 195</p>
    </>
  );
}

function LanguageExample({ review }) {
  const rows = review ? [
    ['Prompt', 'The express leaves at 3 pm. What is that in 24-hour time?'],
    ['Response A', '03:00'],
    ['Response B · preferred', '15:00'],
    ['Reviewer note', 'A gives the morning departure. B preserves the afternoon time.'],
  ] : [
    ['Source · English', 'The train leaves tomorrow.'],
    ['Draft · Swahili', 'Treni inaondoka leo.'],
    ['Reviewed translation', 'Treni itaondoka kesho.'],
    ['Reviewer note', '“Leo” means today. “Kesho” preserves the departure date.'],
  ];
  return <dl className="space-y-2">
    {rows.map(([label, value], i) => <div key={label} className={i === 2 ? 'rounded-lg bg-accent-50 p-3' : 'px-3 py-1'}>
      <dt className="mb-1 text-xs font-semibold text-accent-700">{label}</dt>
      <dd className="text-sm" lang={!review && (i === 1 || i === 2) ? 'sw' : 'en'}>{value}</dd>
    </div>)}
  </dl>;
}

export default function WorkSample({ initial = 0 }) {
  const [active, setActive] = useState(initial);
  return (
    <figure className="sample-stage">
      <div className="sample-card">
        <div className="grid grid-cols-4 gap-1 border-b border-ink-100 p-2" role="group" aria-label="Choose a work sample">
          {samples.map(([name, Icon], i) => <button key={name} type="button" aria-pressed={active === i}
            onClick={() => setActive(i)} className="sample-button">
            <Icon size={17} aria-hidden="true" />{name}
          </button>)}
        </div>
        <div className="sample-content" aria-live="polite">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <strong className="font-display text-lg tracking-tight">{samples[active][2]}</strong>
            <span className="font-mono text-xs text-ink-600">{samples[active][3]}</span>
          </div>
          {active === 0 ? <Transcript /> : active === 2 ? <ObjectAnnotation /> : <LanguageExample review={active === 3} />}
        </div>
        <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-ink-100 px-5 py-4 text-xs text-ink-600">
          <span>Illustrative sample</span>
          <span className="inline-flex items-center gap-1.5"><Check size={15} className="text-signal-success"/> No client data</span>
        </figcaption>
      </div>
    </figure>
  );
}
