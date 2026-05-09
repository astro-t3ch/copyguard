'use client'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import { MAX_CONTENT_LEN } from '@/lib/utils'

type InputMode = 'text' | 'url'

interface ContentInputProps {
  label: 'A' | 'B'
  value: string
  onChange: (v: string) => void
  contentType: 'text' | 'code'
  placeholder?: string
  className?: string
}

export function ContentInput({
  label,
  value,
  onChange,
  contentType,
  className,
}: ContentInputProps) {
  const [mode, setMode] = useState<InputMode>('text')
  const isUrl = mode === 'url'
  const isCode = contentType === 'code'
  const charCount = value.length
  const isNearLimit = charCount > MAX_CONTENT_LEN * 0.85
  const isAtLimit = charCount >= MAX_CONTENT_LEN

  const handleModeSwitch = (m: InputMode) => {
    setMode(m)
    onChange('')
  }

  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl border transition-all',
        'border-border bg-bg-2 focus-within:border-border-md',
        className
      )}
    >
      {/* Panel header */}
      <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
        <span className="font-mono text-[10.5px] tracking-[0.08em] text-text-tertiary">
          WORK <span className="text-text-secondary font-medium">{label}</span>
        </span>
        <div className="flex gap-0.5">
          {(['text', 'url'] as InputMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => handleModeSwitch(m)}
              className={cn(
                'rounded px-2 py-0.5 font-mono text-[10.5px] transition-all',
                mode === m
                  ? 'bg-bg-4 text-text-secondary'
                  : 'text-text-tertiary hover:text-text-secondary'
              )}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Input */}
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value.slice(0, MAX_CONTENT_LEN))}
        placeholder={
          isUrl
            ? 'https://…'
            : isCode
            ? '// Paste code here…'
            : 'Paste or type text content here…'
        }
        rows={isUrl ? 2 : 8}
        className={cn(
          'w-full resize-y bg-transparent px-3.5 py-3 text-[13px] leading-relaxed',
          'text-text-primary placeholder:text-text-tertiary outline-none',
          isCode || isUrl ? 'font-mono text-[12px]' : 'font-sans'
        )}
      />

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-border px-3.5 py-1.5">
        <span
          className={cn(
            'font-mono text-[10px] transition-colors',
            isAtLimit
              ? 'text-coral'
              : isNearLimit
              ? 'text-amber'
              : 'text-text-tertiary'
          )}
        >
          {charCount.toLocaleString()} / {MAX_CONTENT_LEN.toLocaleString()}
        </span>
        {isUrl && value.startsWith('http') && (
          <span className="rounded border border-accent/30 bg-accent-dim px-1.5 py-0.5 font-mono text-[10px] text-accent">
            URL
          </span>
        )}
      </div>
    </div>
  )
}
