'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { api } from '@/lib/api'
import { toast } from 'sonner'
import { Tag } from 'lucide-react'

const shiftSchema = z.object({
  shiftName: z.string().min(1, 'Shift name is required'),
  startTime: z.string().min(1, 'Start time is required').regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid time format (HH:mm)'),
  endTime: z.string().min(1, 'End time is required').regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid time format (HH:mm)'),
  totalSeats: z.coerce.number().min(1, 'Must have at least 1 seat'),
  isActive: z.boolean(),
})

type ShiftFormValues = z.infer<typeof shiftSchema>

interface Shift {
  id: string
  shiftName: string
  startTime: string
  endTime: string
  totalSeats: number
  availableSeats: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

interface ShiftFormProps {
  open: boolean
  onClose: () => void
  shift: Shift | null
  onSaved: () => void
}

const shiftPresets: Record<string, { startTime: string; endTime: string; fee: number }> = {
  Morning: { startTime: '06:00', endTime: '12:00', fee: 350 },
  Noon: { startTime: '12:00', endTime: '18:00', fee: 350 },
  Both: { startTime: '06:00', endTime: '18:00', fee: 600 },
}

export function ShiftForm({ open, onClose, shift, onSaved }: ShiftFormProps) {
  const isEditing = !!shift

  const form = useForm<ShiftFormValues>({
    resolver: zodResolver(shiftSchema),
    defaultValues: {
      shiftName: '',
      startTime: '06:00',
      endTime: '12:00',
      totalSeats: 50,
      isActive: true,
    },
  })

  const watchShiftName = form.watch('shiftName')

  // Reset form when dialog opens or shift changes
  useEffect(() => {
    if (open) {
      if (shift) {
        form.reset({
          shiftName: shift.shiftName,
          startTime: shift.startTime,
          endTime: shift.endTime,
          totalSeats: shift.totalSeats,
          isActive: shift.isActive,
        })
      } else {
        form.reset({
          shiftName: '',
          startTime: '06:00',
          endTime: '12:00',
          totalSeats: 50,
          isActive: true,
        })
      }
    }
  }, [open, shift, form])

  // Auto-set times when shift name changes (only for new shifts)
  useEffect(() => {
    if (!isEditing && watchShiftName && shiftPresets[watchShiftName]) {
      const preset = shiftPresets[watchShiftName]
      form.setValue('startTime', preset.startTime)
      form.setValue('endTime', preset.endTime)
    }
  }, [watchShiftName, isEditing, form])

  const onSubmit = async (values: ShiftFormValues) => {
    try {
      if (isEditing && shift) {
        await api.put(`/shifts/${shift.id}`, values)
        toast.success(`Shift "${values.shiftName}" updated successfully`)
      } else {
        await api.post('/shifts', values)
        toast.success(`Shift "${values.shiftName}" created successfully`)
      }
      onSaved()
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to save shift'
      toast.error(errorMessage)
    }
  }

  const currentPreset = shiftPresets[watchShiftName]

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Edit Shift' : 'Create New Shift'}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {/* Shift Name */}
            <FormField
              control={form.control}
              name="shiftName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Shift Name</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select shift type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Morning">Morning</SelectItem>
                      <SelectItem value="Noon">Noon</SelectItem>
                      <SelectItem value="Both">Both (Full Day)</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Pricing Info */}
            {currentPreset && (
              <Card className="bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200/50 dark:border-emerald-800/30">
                <CardContent className="py-3 px-4 flex items-center gap-3">
                  <Tag className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Monthly Fee:</span>
                    <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300 border-0">
                      ₹{currentPreset.fee}
                    </Badge>
                    {watchShiftName === 'Both' && (
                      <Badge className="bg-teal-100 text-teal-700 dark:bg-teal-900 dark:text-teal-300 border-0 text-[10px]">
                        Save ₹100
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Start Time */}
            <FormField
              control={form.control}
              name="startTime"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Start Time</FormLabel>
                  <FormControl>
                    <Input type="time" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* End Time */}
            <FormField
              control={form.control}
              name="endTime"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>End Time</FormLabel>
                  <FormControl>
                    <Input type="time" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Total Seats */}
            <FormField
              control={form.control}
              name="totalSeats"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Total Seats</FormLabel>
                  <FormControl>
                    <Input type="number" min={1} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Active Switch */}
            <FormField
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between rounded-lg border p-3">
                  <div className="space-y-0.5">
                    <FormLabel className="text-sm">Active</FormLabel>
                    <p className="text-xs text-muted-foreground">
                      Inactive shifts won&apos;t be available for new students
                    </p>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={form.formState.isSubmitting}
                className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white border-0"
              >
                {form.formState.isSubmitting
                  ? 'Saving...'
                  : isEditing
                    ? 'Update Shift'
                    : 'Create Shift'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
