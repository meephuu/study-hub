import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import styles from './Button.module.css'

type Variant = 'primary' | 'ghost' | 'quiet'
type Size = 'md' | 'sm'

export const buttonClass = (variant: Variant = 'primary', size: Size = 'md', extra = '') =>
  [styles.btn, styles[variant], size === 'sm' ? styles.sm : '', extra].filter(Boolean).join(' ')

/** Black pill button (Highlighted Sheet). `ghost` = outlined, `quiet` = text only. */
export function Button({
  variant,
  size,
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button type="button" className={buttonClass(variant, size, className)} {...rest} />
}

export function ButtonLink({
  variant,
  size,
  className,
  children,
  ...rest
}: LinkProps & { variant?: Variant; size?: Size; children: ReactNode }) {
  return (
    <Link className={buttonClass(variant, size, className)} {...rest}>
      {children}
    </Link>
  )
}
