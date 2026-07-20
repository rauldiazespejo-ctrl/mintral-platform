import { type ReactNode } from 'react'
import {
  AlertCircle, RefreshCw, Loader2, Search,
} from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

/* ─── Loading Spinner ───────────────────────────────────── */

interface LoadingSpinnerProps {
  label?: string
  size?: 'sm' | 'md' | 'lg'
}

export function LoadingSpinner({ label, size = 'md' }: LoadingSpinnerProps) {
  const sizeMap = { sm: 'h-4 w-4', md: 'h-6 w-6', lg: 'h-8 w-8' }
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-8">
      <Loader2 className={`${sizeMap[size]} animate-spin text-[#c8753d]`} strokeWidth={2} />
      {label && <p className="text-xs text-[#aeb9be]">{label}</p>}
    </div>
  )
}

/* ─── Error Alert ───────────────────────────────────────── */

interface ErrorAlertProps {
  message: string
  onRetry?: () => void
}

export function ErrorAlert({ message, onRetry }: ErrorAlertProps) {
  return (
    <div className="flex justify-center py-8">
      <Alert variant="destructive" className="max-w-lg">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>
          <p className="text-sm">{message}</p>
          {onRetry && (
            <Button
              variant="outline"
              size="sm"
              onClick={onRetry}
              className="mt-3"
            >
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} />
              Reintentar
            </Button>
          )}
        </AlertDescription>
      </Alert>
    </div>
  )
}

/* ─── Page Skeleton ─────────────────────────────────────── */

interface PageSkeletonProps {
  rows?: number
}

export function PageSkeleton({ rows = 4 }: PageSkeletonProps) {
  return (
    <div className="space-y-3 py-4">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          // eslint-disable-next-line react/no-array-index-key
          key={i}
          className="flex items-center gap-4 rounded-lg border border-[#2a353a] bg-[#090d0f] p-4 animate-pulse"
        >
          <div className="h-4 w-24 rounded bg-[#1a2328]" />
          <div className="h-4 flex-1 rounded bg-[#1a2328]" />
          <div className="h-4 w-16 rounded bg-[#1a2328]" />
          <div className="h-4 w-20 rounded bg-[#1a2328]" />
        </div>
      ))}
    </div>
  )
}

/* ─── Empty State ───────────────────────────────────────── */

interface EmptyStateProps {
  icon?: ReactNode
  title: string
  description: string
}

export function EmptyState({ icon, title, description }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-xl border border-[#2a353a] bg-[#131a1e]">
        {icon ?? <Search className="h-8 w-8 text-[#748188]" strokeWidth={1.5} />}
      </div>
      <h3 className="mb-1 text-sm font-semibold text-[#edf1f2]">{title}</h3>
      <p className="text-xs text-[#aeb9be]">{description}</p>
    </div>
  )
}

/* ─── QueryBoundary ─────────────────────────────────────── */

interface QueryBoundaryProps {
  isLoading: boolean
  isError: boolean
  errorMessage?: string
  onRetry?: () => void
  loading?: ReactNode
  error?: ReactNode
  children: ReactNode
}

export default function QueryBoundary({
  isLoading,
  isError,
  errorMessage,
  onRetry,
  loading,
  error,
  children,
}: QueryBoundaryProps) {
  if (isLoading) {
    return loading ?? <LoadingSpinner label="Cargando…" />
  }

  if (isError) {
    return (
      error ?? <ErrorAlert message={errorMessage ?? 'Ocurrió un error inesperado.'} onRetry={onRetry} />
    )
  }

  return <>{children}</>
}
