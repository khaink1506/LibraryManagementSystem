import { motion } from 'motion/react'

// segmented control: options [{ value, label }]; `id` keeps the sliding pill separate per control
export default function Segmented({ id, value, onChange, options, label }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-control border border-line bg-surface-2 p-1">
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className="relative rounded-[9px] px-3.5 py-1.5 text-sm font-medium whitespace-nowrap"
          >
            {active && (
              <motion.span
                layoutId={`segmented-${id}`}
                className="absolute inset-0 rounded-[9px] border border-line bg-surface shadow-soft"
                transition={{ type: 'spring', stiffness: 500, damping: 38 }}
              />
            )}
            <span className={`relative ${active ? 'text-fg' : 'text-muted transition-colors hover:text-fg'}`}>{option.label}</span>
          </button>
        )
      })}
    </div>
  )
}
