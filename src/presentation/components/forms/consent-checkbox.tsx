import type { ChangeEventHandler, ReactNode } from 'react'
import { FieldError } from '@/presentation/components/forms/field-error'
import { fieldId } from '@/presentation/components/forms/text-field'

type ConsentCheckboxProps = Readonly<{
  name: string
  label: ReactNode
  error?: string
  /** For a form that reacts while the person ticks, such as a button enabled once it is ticked. */
  onChange?: ChangeEventHandler<HTMLInputElement>
}>

/** A required consent checkbox (age, terms) - distinct from the optional `CheckboxField` used by
 * member forms: this one is always required and reads a validation error like `TextField`'s. */
export function ConsentCheckbox({ name, label, error, onChange }: ConsentCheckboxProps) {
  const inputId = fieldId(name)
  const errorId = `${inputId}-error`
  return (
    <div className="space-y-1">
      <div className="flex items-start gap-2">
        <input
          id={inputId}
          name={name}
          type="checkbox"
          required
          onChange={onChange}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="mt-1 size-4 shrink-0"
        />
        <label htmlFor={inputId} className="text-sm">
          {label}
        </label>
      </div>
      {error && <FieldError id={errorId} message={error} />}
    </div>
  )
}
