import { Component, type ReactNode, type ErrorInfo } from 'react'
import { AlertCircle, RefreshCw } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

/* ─── ErrorFallback (standalone) ────────────────────────── */

interface ErrorFallbackProps {
  error: Error
  resetErrorBoundary?: () => void
}

export function ErrorFallback({ error, resetErrorBoundary }: ErrorFallbackProps) {
  return (
    <div className="flex min-h-[300px] items-center justify-center p-4">
      <Alert variant="destructive" className="max-w-lg">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error inesperado</AlertTitle>
        <AlertDescription>
          <p className="mb-3 text-sm">
            {error.message || 'Algo salió mal. Intentá de nuevo.'}
          </p>
          {resetErrorBoundary && (
            <Button
              variant="outline"
              size="sm"
              onClick={resetErrorBoundary}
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

/* ─── ErrorBoundary (class component) ───────────────────── */

interface ErrorBoundaryProps {
  children: ReactNode
  fallback?: ReactNode | ((error: Error, reset: () => void) => ReactNode)
  onError?: (error: Error, info: ErrorInfo) => void
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    this.props.onError?.(error, info)
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null })
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    const { fallback } = this.props
    const { error } = this.state

    if (typeof fallback === 'function') {
      return fallback(error!, this.handleReset)
    }

    if (fallback) {
      return fallback
    }

    return (
      <ErrorFallback
        error={error ?? new Error('Error desconocido')}
        resetErrorBoundary={this.handleReset}
      />
    )
  }
}
