"use client"

import { useEffect, useId, useRef, type ComponentProps, type ReactNode } from "react"
import Link from "next/link"
import { Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { fieldLook, Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { COUNTRIES, hasAI } from "@/lib/ai/countries"
import { CODE_LENGTH, PASSWORD_LENGTH } from "@/lib/auth"
import { cn } from "@/lib/utils"

interface FieldProps extends Omit<ComponentProps<"input">, "onChange" | "value"> {
  label: string
  value: string
  onChange: (value: string) => void
  hint?: ReactNode
}

export function Field({ label, hint, value, onChange, className, ...props }: FieldProps) {
  const id = useId()

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={cn("h-12", className)}
        {...props}
      />
      {hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

type SimpleField = Pick<FieldProps, "value" | "onChange" | "label" | "autoFocus"> & { disabled?: boolean }

export const EmailField = (props: Partial<SimpleField> & Pick<SimpleField, "value" | "onChange">) => (
  <Field label="Email" type="email" autoComplete="email" required maxLength={254} {...props} />
)

export const NewPasswordField = (props: Partial<SimpleField> & Pick<SimpleField, "value" | "onChange">) => (
  <Field
    label="Password"
    type="password"
    autoComplete="new-password"
    required
    minLength={PASSWORD_LENGTH}
    maxLength={72}
    hint={`At least ${PASSWORD_LENGTH} characters.`}
    {...props}
  />
)

export const PasswordField = (props: Partial<SimpleField> & Pick<SimpleField, "value" | "onChange">) => (
  <Field label="Password" type="password" autoComplete="current-password" required {...props} />
)

export const CodeField = (props: Partial<SimpleField> & Pick<SimpleField, "value" | "onChange">) => (
  <Field
    label="Code from the email"
    inputMode="numeric"
    autoComplete="one-time-code"
    required
    pattern={`\\s*(\\d\\s*){${CODE_LENGTH}}`}
    title={`The code has ${CODE_LENGTH} digits.`}
    className="text-center font-mono text-xl tracking-[0.3em] md:text-xl"
    {...props}
  />
)

interface SelectFieldProps extends Omit<ComponentProps<"select">, "onChange" | "value"> {
  label: string
  value: string
  onChange: (value: string) => void
  hint?: ReactNode
}

export function SelectField({ label, hint, value, onChange, children, ...props }: SelectFieldProps) {
  const id = useId()

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={cn(fieldLook, "h-12 w-full rounded-2xl px-3 text-base md:text-sm [&>option]:bg-popover")}
        {...props}
      >
        {children}
      </select>
      {hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export const CountryField = ({ value, onChange }: Pick<SelectFieldProps, "value" | "onChange">) => (
  <SelectField
    label="Country"
    value={value}
    onChange={onChange}
    autoComplete="country"
    hint={value && !hasAI(value) ? "OpenAI doesn't offer its services there, so the AI is switched off for you." : null}
  >
    <option value="" disabled>
      Choose your country
    </option>
    {COUNTRIES.map(({ code, name }) => (
      <option key={code} value={code}>
        {name}
      </option>
    ))}
  </SelectField>
)

export function ConsentField({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex items-start gap-3 text-sm leading-6">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        required
        className="mt-0.5 size-5 shrink-0 accent-sky-edge"
      />
      <span>
        I&apos;m 18 or older and accept the{" "}
        <Link href="/privacy" target="_blank" className="font-extrabold underline underline-offset-4">
          privacy page
        </Link>
        .
      </span>
    </label>
  )
}

interface SubmitButtonProps extends ComponentProps<typeof Button> {
  busy: boolean
}

export function SubmitButton({ busy, disabled, className, children, ...props }: SubmitButtonProps) {
  return (
    <Button
      type="submit"
      disabled={busy || disabled}
      size="lg"
      className={cn("w-full", className)}
      {...props}
    >
      {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-label="One moment" /> : null}
      {children}
    </Button>
  )
}

export function FormError({ children }: { children: string }) {
  const ref = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    // On a small screen it could be just out of sight.
    ref.current?.scrollIntoView({ block: "nearest" })
  }, [children])

  return children ? (
    <p ref={ref} role="alert" className="rounded-2xl bg-coral-soft px-4 py-3 text-sm font-bold leading-6 text-coral-ink">
      {children}
    </p>
  ) : null
}
