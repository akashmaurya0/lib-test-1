'use client'

import { useEffect, useRef } from 'react'
import { motion, useMotionValue, useTransform, animate } from 'framer-motion'
import { Card, CardContent } from '@/components/ui/card'
import { TrendingUp, TrendingDown } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StatCardProps {
  icon: React.ReactNode
  title: string
  value: string | number
  trend?: number
  trendLabel?: string
  gradient: string
  delay?: number
}

function AnimatedNumber({ value, delay = 0 }: { value: number; delay?: number }) {
  const motionVal = useMotionValue(0)
  const rounded = useTransform(motionVal, (latest) => {
    if (Number.isInteger(value)) {
      return Math.round(latest).toLocaleString('en-IN')
    }
    return latest.toLocaleString('en-IN', { maximumFractionDigits: 0 })
  })
  const nodeRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const controls = animate(motionVal, value, {
      duration: 1.2,
      delay: delay * 0.1,
      ease: 'easeOut',
    })
    return () => controls.stop()
  }, [value, delay, motionVal])

  useEffect(() => {
    const unsubscribe = rounded.on('change', (latest) => {
      if (nodeRef.current) {
        nodeRef.current.textContent = latest
      }
    })
    return unsubscribe
  }, [rounded])

  return <span ref={nodeRef}>0</span>
}

export function StatCard({
  icon,
  title,
  value,
  trend,
  trendLabel,
  gradient,
  delay = 0,
}: StatCardProps) {
  const numericValue = typeof value === 'string' ? parseFloat(value.replace(/[^0-9.-]/g, '')) : value
  const isCurrency = typeof value === 'string' && value.includes('₹')
  const isPercentage = typeof value === 'string' && value.includes('%')

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: delay * 0.08, ease: 'easeOut' }}
      whileHover={{ y: -2 }}
      className="h-full"
    >
      <Card className="relative overflow-hidden h-full transition-shadow hover:shadow-md">
        {/* Gradient accent line at top */}
        <div className={cn('absolute top-0 left-0 right-0 h-1 bg-gradient-to-r', gradient)} />

        <CardContent className="pt-5 pb-4 px-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider truncate">
                {title}
              </p>
              <p className="mt-2 text-2xl font-bold tracking-tight">
                {isCurrency && '₹'}
                <AnimatedNumber value={isNaN(numericValue) ? 0 : numericValue} delay={delay} />
                {isPercentage && '%'}
              </p>
            </div>
            <div
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-white',
                gradient
              )}
            >
              {icon}
            </div>
          </div>

          {/* Trend indicator */}
          {trend !== undefined && (
            <div className="mt-3 flex items-center gap-1.5">
              {trend >= 0 ? (
                <TrendingUp className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <TrendingDown className="h-3.5 w-3.5 text-red-600 dark:text-red-400" />
              )}
              <span
                className={cn(
                  'text-xs font-semibold',
                  trend >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-red-600 dark:text-red-400'
                )}
              >
                {trend >= 0 ? '+' : ''}
                {trend}%
              </span>
              {trendLabel && (
                <span className="text-xs text-muted-foreground">{trendLabel}</span>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  )
}
