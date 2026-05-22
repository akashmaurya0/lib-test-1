'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { api } from '@/lib/api'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Mail,
  MessageCircle,
  Send,
  Users,
  Megaphone,
  CalendarDays,
  IndianRupee,
  FileText,
  PenLine,
  Loader2,
  Clock,
  CheckCircle,
  AlertCircle,
  History,
} from 'lucide-react'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0 },
}

type Channel = 'email' | 'whatsapp' | 'both'
type TemplateType = 'fee_reminder' | 'holiday' | 'payment_due' | 'general_notice' | 'custom'
type StudentFilter = 'all' | 'unpaid' | 'partial' | 'paid' | 'specific'

interface AnnouncementHistory {
  id: string
  channel: string
  templateType: string
  subject?: string
  message: string
  studentFilter: string
  recipientCount: number
  status: string
  createdAt: string
}

const templateOptions: { value: TemplateType; label: string; icon: React.ElementType; description: string; autoFill: boolean }[] = [
  { value: 'fee_reminder', label: 'Fee Reminder', icon: IndianRupee, description: 'Auto-fills subject & message', autoFill: true },
  { value: 'holiday', label: 'Holiday Notice', icon: CalendarDays, description: 'Auto-fills from holiday details', autoFill: true },
  { value: 'payment_due', label: 'Payment Due', icon: AlertCircle, description: 'Auto-fills subject & message', autoFill: true },
  { value: 'general_notice', label: 'General Notice', icon: FileText, description: 'Auto-fills subject only', autoFill: true },
  { value: 'custom', label: 'Custom', icon: PenLine, description: 'Write your own message', autoFill: false },
]

// Template definitions for auto-fill
const templateDefaults: Record<Exclude<TemplateType, 'custom' | 'holiday'>, { subject: string; message: string }> = {
  fee_reminder: {
    subject: 'Fee Reminder - Ishika Digital Library ⚠️',
    message: 'This is a friendly reminder that your library fees are pending. Please clear your dues at the earliest to continue enjoying uninterrupted library services.\n\n⚠️ Action Required: Please visit the library or contact us to complete your payment.',
  },
  payment_due: {
    subject: 'Payment Due Notice - Ishika Digital Library 💳',
    message: 'Your library fee payment is now due. Please arrange for the payment at your earliest convenience.\n\n⚠️ Payment Overdue: Kindly clear your dues to avoid disruption of library services.',
  },
  general_notice: {
    subject: 'Important Notice - Ishika Digital Library 📢',
    message: '',
  },
}

function getHolidayTemplate(holidayName: string, holidayDate: string, holidayDescription: string) {
  const displayName = holidayName || '[Holiday Name]'
  const displayDate = holidayDate ? new Date(holidayDate + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : '[Date]'
  return {
    subject: `Holiday Notice: ${displayName} - Ishika Digital Library 🏖️`,
    message: `The library will remain closed on account of ${displayName} on ${displayDate}.${holidayDescription ? '\n\n' + holidayDescription : ''}\n\nWe wish you a wonderful time! 🎉`,
  }
}

export function AnnouncementsPage() {
  // Form state
  const [channel, setChannel] = useState<Channel>('email')
  const [templateType, setTemplateType] = useState<TemplateType>('fee_reminder')
  const [subject, setSubject] = useState('')
  const [customMessage, setCustomMessage] = useState('')
  const [studentFilter, setStudentFilter] = useState<StudentFilter>('all')
  const [selectedStudentId, setSelectedStudentId] = useState('')

  // Holiday fields
  const [holidayName, setHolidayName] = useState('')
  const [holidayDate, setHolidayDate] = useState('')
  const [holidayDescription, setHolidayDescription] = useState('')

  // UI state
  const [sending, setSending] = useState(false)
  const [history, setHistory] = useState<AnnouncementHistory[]>([])
  const [historyLoading, setHistoryLoading] = useState(true)
  const [students, setStudents] = useState<{ id: string; name: string; email: string; phone: string; feesStatus: string }[]>([])
  const [allStudents, setAllStudents] = useState<{ id: string; name: string; email: string; phone: string; feesStatus: string }[]>([])

  // Load announcement history
  useEffect(() => {
    async function loadHistory() {
      setHistoryLoading(true)
      try {
        const data = await api.get('/announcements') as { announcements: AnnouncementHistory[] }
        setHistory(data.announcements || [])
      } catch {
        // API may not exist yet - show empty state
        setHistory([])
      } finally {
        setHistoryLoading(false)
      }
    }
    loadHistory()
  }, [])

  // Load all students for recipient count
  useEffect(() => {
    async function loadAllStudents() {
      try {
        const data = await api.get('/students?isActive=true&limit=500') as { students: { id: string; name: string; email: string; phone: string; feesStatus: string }[] }
        setAllStudents(data.students || [])
      } catch {
        // Students API may not be available
      }
    }
    loadAllStudents()
  }, [])

  // Compute filtered recipient count
  const filteredRecipients = (() => {
    if (studentFilter === 'all') return allStudents
    if (studentFilter === 'specific') {
      if (!selectedStudentId) return []
      return allStudents.filter(s => s.id === selectedStudentId)
    }
    // Map filter value to database fee status
    const statusMap: Record<string, string> = { unpaid: 'Unpaid', partial: 'Partial', paid: 'Paid' }
    const dbStatus = statusMap[studentFilter]
    return allStudents.filter(s => s.feesStatus === dbStatus)
  })()

  const recipientCount = filteredRecipients.length

  // Auto-fill subject and message when template type changes
  useEffect(() => {
    if (templateType === 'custom') {
      // Don't auto-fill custom — let the user write freely
      return
    }
    if (templateType === 'holiday') {
      // For holiday, fill based on holiday fields
      const tmpl = getHolidayTemplate(holidayName, holidayDate, holidayDescription)
      setSubject(tmpl.subject)
      setCustomMessage(tmpl.message)
    } else {
      const defaults = templateDefaults[templateType]
      if (defaults) {
        setSubject(defaults.subject)
        setCustomMessage(defaults.message)
      }
    }
  }, [templateType])

  // Update holiday template fields dynamically as user types holiday details
  useEffect(() => {
    if (templateType === 'holiday') {
      const tmpl = getHolidayTemplate(holidayName, holidayDate, holidayDescription)
      setSubject(tmpl.subject)
      setCustomMessage(tmpl.message)
    }
  }, [holidayName, holidayDate, holidayDescription, templateType])

  // Load students for specific selection (reuse allStudents)
  useEffect(() => {
    if (studentFilter === 'specific' && allStudents.length > 0) {
      setStudents(allStudents)
    }
  }, [studentFilter, allStudents])

  const handleSend = async () => {
    // Validation
    if (channel === 'email' || channel === 'both') {
      if (!subject.trim()) {
        toast.error('Subject is required for email announcements')
        return
      }
    }

    if (templateType === 'holiday') {
      if (!holidayName.trim() || !holidayDate) {
        toast.error('Holiday name and date are required')
        return
      }
    }

    if (templateType === 'custom' && !customMessage.trim()) {
      toast.error('Please write a custom message')
      return
    }

    if (templateType === 'general_notice' && !customMessage.trim()) {
      toast.error('Please add a notice message')
      return
    }

    setSending(true)
    try {
      await api.post('/announcements', {
        channel,
        templateType,
        subject: subject.trim(),
        message: customMessage.trim(),
        studentFilter,
        selectedStudentId: studentFilter === 'specific' ? selectedStudentId : undefined,
        holiday: templateType === 'holiday' ? {
          name: holidayName,
          date: holidayDate,
          description: holidayDescription,
        } : undefined,
      })
      toast.success('Announcement sent successfully!')

      // Reset form
      setSubject('')
      setCustomMessage('')
      setHolidayName('')
      setHolidayDate('')
      setHolidayDescription('')
      setSelectedStudentId('')

      // Refresh history
      try {
        const data = await api.get('/announcements') as { announcements: AnnouncementHistory[] }
        setHistory(data.announcements || [])
      } catch {
        // ignore
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to send announcement'
      toast.error(message)
    } finally {
      setSending(false)
    }
  }

  const getChannelIcon = (ch: string) => {
    switch (ch) {
      case 'email': return Mail
      case 'whatsapp': return MessageCircle
      case 'both': return Send
      default: return Mail
    }
  }

  const getChannelColor = (ch: string) => {
    switch (ch) {
      case 'email': return 'text-blue-500'
      case 'whatsapp': return 'text-green-500'
      case 'both': return 'text-purple-500'
      default: return 'text-muted-foreground'
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'sent':
        return <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border-0"><CheckCircle className="h-3 w-3 mr-1" />Sent</Badge>
      case 'pending':
        return <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border-0"><Clock className="h-3 w-3 mr-1" />Pending</Badge>
      case 'failed':
        return <Badge className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border-0"><AlertCircle className="h-3 w-3 mr-1" />Failed</Badge>
      default:
        return <Badge variant="secondary">{status}</Badge>
    }
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Page Header */}
      <motion.div variants={itemVariants}>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg shadow-emerald-500/25">
            <Megaphone className="h-5 w-5 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight">Announcements</h2>
            <p className="text-sm text-muted-foreground">Send notifications via Email & WhatsApp</p>
          </div>
        </div>
      </motion.div>

      {/* Compose Form */}
      <motion.div variants={itemVariants}>
        <Card className="border-border/50 shadow-sm overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-emerald-50/50 to-teal-50/50 dark:from-emerald-950/20 dark:to-teal-950/20">
            <CardTitle className="flex items-center gap-2">
              <Send className="h-5 w-5 text-emerald-500" />
              Compose Announcement
            </CardTitle>
            <CardDescription>Choose a channel and template to send your announcement</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
            {/* Channel Selector */}
            <div className="space-y-3">
              <Label className="text-sm font-medium">Channel</Label>
              <Tabs value={channel} onValueChange={(v) => setChannel(v as Channel)}>
                <TabsList className="grid w-full grid-cols-3 max-w-md">
                  <TabsTrigger value="email" className="gap-1.5 text-xs sm:text-sm">
                    <Mail className="h-3.5 w-3.5" />
                    Email
                  </TabsTrigger>
                  <TabsTrigger value="whatsapp" className="gap-1.5 text-xs sm:text-sm">
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
                  </TabsTrigger>
                  <TabsTrigger value="both" className="gap-1.5 text-xs sm:text-sm">
                    <Send className="h-3.5 w-3.5" />
                    Both
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            {/* Template Type */}
            <div className="space-y-3">
              <Label className="text-sm font-medium">Template Type</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
                {templateOptions.map((opt) => {
                  const Icon = opt.icon
                  const isActive = templateType === opt.value
                  return (
                    <motion.button
                      key={opt.value}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setTemplateType(opt.value)}
                      className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 transition-all text-center ${
                        isActive
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 shadow-md shadow-emerald-500/10'
                          : 'border-border/50 bg-card hover:border-emerald-300 dark:hover:border-emerald-700'
                      }`}
                    >
                      <Icon className={`h-6 w-6 ${isActive ? 'text-emerald-500' : 'text-muted-foreground'}`} />
                      <span className={`text-xs font-medium ${isActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-muted-foreground'}`}>
                        {opt.label}
                      </span>
                      <span className="text-[10px] text-muted-foreground/60 leading-tight">
                        {opt.description}
                      </span>
                      {opt.autoFill && (
                        <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-50 dark:bg-emerald-950/30 px-1.5 py-0.5 rounded-full">
                          ✨ Auto-fill
                        </span>
                      )}
                    </motion.button>
                  )
                })}
              </div>
            </div>

            {/* Subject */}
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-2"
            >
              <div className="flex items-center gap-2">
                <Label className="text-sm font-medium">
                  {channel === 'whatsapp' ? 'Title (reference only)' : 'Email Subject Line'}
                </Label>
                {templateType !== 'custom' && subject && (
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border-0">
                    Auto-filled
                  </Badge>
                )}
              </div>
              <Input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={channel === 'whatsapp' ? 'Reference title (not sent via WhatsApp)' : 'Enter email subject line...'}
                className="h-10"
              />
              {channel === 'whatsapp' && (
                <p className="text-[11px] text-muted-foreground/70">WhatsApp doesn't use subject lines, but this helps you identify the announcement</p>
              )}
            </motion.div>

            {/* Holiday Fields (conditional) */}
            {templateType === 'holiday' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-4 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/30 dark:bg-emerald-950/10 p-4"
              >
                <h4 className="text-sm font-semibold flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                  <CalendarDays className="h-4 w-4" />
                  Holiday Details
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Holiday Name</Label>
                    <Input
                      value={holidayName}
                      onChange={(e) => setHolidayName(e.target.value)}
                      placeholder="e.g., Diwali, Holi, Independence Day"
                      className="h-10"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Date</Label>
                    <Input
                      type="date"
                      value={holidayDate}
                      onChange={(e) => setHolidayDate(e.target.value)}
                      className="h-10"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Holiday Description</Label>
                  <Textarea
                    value={holidayDescription}
                    onChange={(e) => setHolidayDescription(e.target.value)}
                    placeholder="Optional description about the holiday..."
                    rows={2}
                  />
                </div>
              </motion.div>
            )}

            {/* Message */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Label className="text-sm font-medium">
                  {templateType === 'custom' ? 'Custom Message' : 'Message Content'}
                </Label>
                {templateType !== 'custom' && customMessage && (
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border-0">
                    Auto-filled from template
                  </Badge>
                )}
              </div>
              <Textarea
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                placeholder={
                  templateType === 'custom'
                    ? 'Write your announcement message here...'
                    : templateType === 'general_notice'
                    ? 'Write the notice content here...'
                    : 'Add any additional message or instructions...'
                }
                rows={6}
                className="resize-none"
              />
              {templateType !== 'custom' && customMessage && (
                <p className="text-[11px] text-muted-foreground/70">You can edit the auto-filled content before sending</p>
              )}
            </div>

            {/* Student Filter */}
            <div className="space-y-3">
              <Label className="text-sm font-medium flex items-center gap-2">
                <Users className="h-4 w-4 text-emerald-500" />
                Recipients
              </Label>
              <RadioGroup value={studentFilter} onValueChange={(v) => setStudentFilter(v as StudentFilter)} className="flex flex-wrap gap-3">
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="all" id="all" />
                  <Label htmlFor="all" className="text-sm cursor-pointer">
                    All Students <span className="text-muted-foreground">({allStudents.length})</span>
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="unpaid" id="unpaid" />
                  <Label htmlFor="unpaid" className="text-sm cursor-pointer">
                    Unpaid <span className="text-red-500">({allStudents.filter(s => s.feesStatus === 'Unpaid').length})</span>
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="partial" id="partial" />
                  <Label htmlFor="partial" className="text-sm cursor-pointer">
                    Partial <span className="text-amber-500">({allStudents.filter(s => s.feesStatus === 'Partial').length})</span>
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="paid" id="paid" />
                  <Label htmlFor="paid" className="text-sm cursor-pointer">
                    Paid <span className="text-emerald-500">({allStudents.filter(s => s.feesStatus === 'Paid').length})</span>
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="specific" id="specific" />
                  <Label htmlFor="specific" className="text-sm cursor-pointer">Specific Student</Label>
                </div>
              </RadioGroup>

              {/* Recipient count summary */}
              <div className={`flex items-center gap-2 rounded-lg border p-3 ${
                recipientCount > 0
                  ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-800 dark:bg-emerald-950/20'
                  : 'border-red-200 bg-red-50/50 dark:border-red-800 dark:bg-red-950/20'
              }`}>
                {recipientCount > 0 ? (
                  <>
                    <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span className="text-sm">
                      <strong>{recipientCount}</strong> student{recipientCount !== 1 ? 's' : ''} will receive this announcement
                      {studentFilter === 'paid' && <span className="text-emerald-600"> (only Paid students)</span>}
                      {studentFilter === 'unpaid' && <span className="text-red-600"> (only Unpaid students)</span>}
                      {studentFilter === 'partial' && <span className="text-amber-600"> (only Partial payment students)</span>}
                    </span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
                    <span className="text-sm text-red-600 dark:text-red-400">
                      No students match the selected filter
                    </span>
                  </>
                )}
              </div>

              {studentFilter === 'specific' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
                    <SelectTrigger className="w-full max-w-md h-10">
                      <SelectValue placeholder="Select a student..." />
                    </SelectTrigger>
                    <SelectContent>
                      {students.length === 0 ? (
                        <SelectItem value="_none" disabled>No students found</SelectItem>
                      ) : (
                        students.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.name} — {s.email || s.phone}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </motion.div>
              )}
            </div>

            {/* Send Button */}
            <div className="flex items-center justify-between pt-2">
              <div className="text-sm text-muted-foreground">
                {recipientCount > 0 && (
                  <span>Will be sent to <strong className="text-foreground">{recipientCount}</strong> student{recipientCount !== 1 ? 's' : ''}</span>
                )}
              </div>
              <Button
                onClick={handleSend}
                disabled={sending || recipientCount === 0}
                className="gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-lg shadow-emerald-500/25 px-8"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Send Announcement
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Announcement History */}
      <motion.div variants={itemVariants}>
        <Card className="border-border/50 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="h-5 w-5 text-emerald-500" />
              Announcement History
            </CardTitle>
            <CardDescription>Previously sent announcements</CardDescription>
          </CardHeader>
          <CardContent>
            {historyLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-emerald-500" />
                <span className="ml-3 text-sm text-muted-foreground">Loading history...</span>
              </div>
            ) : history.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted/50 mb-4">
                  <Megaphone className="h-8 w-8 text-muted-foreground/40" />
                </div>
                <p className="text-sm font-medium text-muted-foreground">No announcements yet</p>
                <p className="text-xs text-muted-foreground/60 mt-1">
                  Sent announcements will appear here
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {history.map((item) => {
                  const ChannelIcon = getChannelIcon(item.channel)
                  const channelColor = getChannelColor(item.channel)
                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-start gap-4 rounded-lg border border-border/50 p-4 hover:bg-accent/30 transition-colors"
                    >
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted/50 ${channelColor}`}>
                        <ChannelIcon className="h-5 w-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium truncate">
                            {item.subject || item.templateType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                          </span>
                          {getStatusBadge(item.status)}
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2 mb-1">
                          {item.message}
                        </p>
                        <div className="flex items-center gap-3 text-[11px] text-muted-foreground/70">
                          <span className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {item.recipientCount} recipient{item.recipientCount !== 1 ? 's' : ''}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {new Date(item.createdAt).toLocaleString()}
                          </span>
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                            {item.channel}
                          </Badge>
                        </div>
                      </div>
                    </motion.div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  )
}
