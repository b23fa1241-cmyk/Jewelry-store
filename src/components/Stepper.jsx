// Явцын шугам: current = одоогийн алхмын индекс (өмнөх алхмууд дууссан), current >= steps.length бол бүгд дууссан
export default function Stepper({ steps, current }) {
  return (
    <ol className="flex items-start">
      {steps.map((label, i) => {
        const done = i < current
        const active = i === current
        return (
          <li key={label} className="relative flex flex-1 flex-col items-center text-center">
            {i > 0 && <span className={`absolute left-[-50%] top-4 h-0.5 w-full ${i <= current ? 'bg-gold' : 'bg-stone-200'}`} />}
            <span className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-medium ${
              done ? 'border-gold bg-gold text-white' : active ? 'border-gold bg-white text-gold' : 'border-stone-300 bg-white text-stone-400'}`}>
              {done ? '✓' : i + 1}
            </span>
            <span className={`mt-2 px-1 text-xs ${done || active ? 'font-medium text-stone-900' : 'text-stone-400'}`}>{label}</span>
          </li>
        )
      })}
    </ol>
  )
}