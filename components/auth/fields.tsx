"use client"

import { useId, type ComponentProps, type ReactNode } from "react"
import Link from "next/link"
import { Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { COUNTRIES, hasAI } from "@/lib/ai/countries"
import { CODE_LENGTH, PASSWORD_LENGTH } from "@/lib/auth"
import { cn } from "@/lib/utils"

const box = "h-12 rounded-2xl border-border/70 bg-background/60"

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
        className={cn(box, className)}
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
        className={cn(
          box,
          "w-full border px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm dark:bg-input/30 [&>option]:bg-background",
        )}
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
        className="mt-1 h-4 w-4 shrink-0 accent-primary"
      />
      <span>
        I&apos;m 18 or older and accept the{" "}
        <Link href="/privacy" target="_blank" className="font-medium underline underline-offset-4">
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
      className={cn("h-12 w-full rounded-2xl text-base", className)}
      {...props}
    >
      {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-label="One moment" /> : null}
      {children}
    </Button>
  )
}

export const FormError = ({ children }: { children: string }) =>
  children ? (
    <p role="alert" className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm leading-6 text-destructive">
      {children}
    </p>
  ) : null
