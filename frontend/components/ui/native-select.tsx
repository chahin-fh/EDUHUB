import * as React from 'react'

import { cn } from '@/lib/utils'

// Liste déroulante native : clavier et sélecteur mobile inclus
function NativeSelect({ className, ...props }: React.ComponentProps<'select'>) {
  return (
    <select
      className={cn(
        'h-10 w-full rounded-md border border-input bg-card px-3 text-base text-foreground shadow-xs outline-none disabled:opacity-50 md:text-sm',
        className,
      )}
      {...props}
    />
  )
}

export { NativeSelect }
