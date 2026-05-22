'use client'

import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { useAppStore } from '@/lib/store'
import { api, apiFetch } from '@/lib/api'
import { toast } from 'sonner'
import {
  Save, Download, Upload, AlertTriangle, CheckCircle, Loader2,
  Eye, EyeOff, User, Lock, Building, Database,
  Mail, Send, MessageCircle, Info,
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

export function SettingsPage() {
  const { authUser, setAuthUser } = useAppStore()

  // Profile state
  const [profileName, setProfileName] = useState('')
  const [profileEmail, setProfileEmail] = useState('')
  const [profilePhone, setProfilePhone] = useState('')
  const [profileRole, setProfileRole] = useState('')
  const [profileSaving, setProfileSaving] = useState(false)

  // Password state
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [passwordSaving, setPasswordSaving] = useState(false)

  // Library settings state
  const [libraryName, setLibraryName] = useState('')
  const [libraryPhone, setLibraryPhone] = useState('')
  const [libraryEmail, setLibraryEmail] = useState('')
  const [defaultMonthlyFee, setDefaultMonthlyFee] = useState('')
  const [libraryAddress, setLibraryAddress] = useState('')
  const [librarySaving, setLibrarySaving] = useState(false)

  // Backup state
  const [exporting, setExporting] = useState(false)
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importing, setImporting] = useState(false)
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false)
  const [confirmStep, setConfirmStep] = useState(0) // 0=initial, 1=warning shown, 2=confirmed
  const [successDialogOpen, setSuccessDialogOpen] = useState(false)
  const [importCounts, setImportCounts] = useState<Record<string, number> | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Email settings state
  const [smtpHost, setSmtpHost] = useState('')
  const [smtpPort, setSmtpPort] = useState('587')
  const [smtpSecure, setSmtpSecure] = useState(true)
  const [smtpUser, setSmtpUser] = useState('')
  const [smtpPass, setSmtpPass] = useState('')
  const [emailFromName, setEmailFromName] = useState('')
  const [emailFromAddress, setEmailFromAddress] = useState('')
  const [showSmtpPass, setShowSmtpPass] = useState(false)
  const [emailSaving, setEmailSaving] = useState(false)
  const [emailTesting, setEmailTesting] = useState(false)
  const [testEmailAddress, setTestEmailAddress] = useState('')
  const [emailConfigured, setEmailConfigured] = useState(false)

  // WhatsApp settings state
  const [whatsappAccessToken, setWhatsappAccessToken] = useState('')
  const [whatsappPhoneNumberId, setWhatsappPhoneNumberId] = useState('')
  const [whatsappBusinessAccountId, setWhatsappBusinessAccountId] = useState('')
  const [whatsappNumber, setWhatsappNumber] = useState('')
  const [showWhatsappToken, setShowWhatsappToken] = useState(false)
  const [whatsappSaving, setWhatsappSaving] = useState(false)
  const [whatsappTesting, setWhatsappTesting] = useState(false)
  const [testWhatsappPhone, setTestWhatsappPhone] = useState('')
  const [whatsappConfigured, setWhatsappConfigured] = useState(false)
  const [whatsappTokenMasked, setWhatsappTokenMasked] = useState('')

  // Load profile data
  useEffect(() => {
    async function loadProfile() {
      try {
        const data = await api.get('/auth/me') as {
          admin: { name: string; email: string; phone?: string; role: string }
        }
        setProfileName(data.admin.name)
        setProfileEmail(data.admin.email)
        setProfilePhone(data.admin.phone || '')
        setProfileRole(data.admin.role)
      } catch {
        // Fallback to store data
        if (authUser) {
          setProfileName(authUser.name)
          setProfileEmail(authUser.email)
          setProfileRole(authUser.role)
        }
      }
    }
    loadProfile()
  }, [authUser])

  // Load library settings
  useEffect(() => {
    async function loadSettings() {
      try {
        const data = await api.get('/settings') as {
          settings: Record<string, string>
        }
        setLibraryName(data.settings.libraryName || '')
        setLibraryPhone(data.settings.libraryPhone || '')
        setLibraryEmail(data.settings.libraryEmail || '')
        setDefaultMonthlyFee(data.settings.defaultMonthlyFee || '')
        setLibraryAddress(data.settings.libraryAddress || '')
      } catch {
        // Settings may not exist yet
      }
    }
    loadSettings()
  }, [])

  // Load email settings
  useEffect(() => {
    async function loadEmailSettings() {
      try {
        const data = await api.get('/settings/email') as {
          settings: {
            smtpHost: string
            smtpPort: string
            smtpSecure: boolean
            smtpUser: string
            smtpPass?: string
            emailFromName: string
            emailFromAddress: string
            configured: boolean
          }
        }
        setSmtpHost(data.settings.smtpHost || '')
        setSmtpPort(data.settings.smtpPort || '587')
        setSmtpSecure(data.settings.smtpSecure ?? true)
        setSmtpUser(data.settings.smtpUser || '')
        setEmailFromName(data.settings.emailFromName || '')
        setEmailFromAddress(data.settings.emailFromAddress || '')
        setEmailConfigured(data.settings.configured || false)
        // Don't set password from server (it's masked)
      } catch {
        // Email settings may not exist yet
        setEmailConfigured(false)
      }
    }
    loadEmailSettings()
  }, [])

  // Load WhatsApp settings
  useEffect(() => {
    async function loadWhatsappSettings() {
      try {
        const data = await api.get('/settings/whatsapp') as {
          settings: {
            whatsappPhoneNumberId: string
            whatsappBusinessAccountId: string
            whatsappNumber: string
            configured: boolean
            tokenMasked: string
          }
        }
        setWhatsappPhoneNumberId(data.settings.whatsappPhoneNumberId || '')
        setWhatsappBusinessAccountId(data.settings.whatsappBusinessAccountId || '')
        setWhatsappNumber(data.settings.whatsappNumber || '')
        setWhatsappConfigured(data.settings.configured || false)
        setWhatsappTokenMasked(data.settings.tokenMasked || '')
      } catch {
        // WhatsApp settings may not exist yet
        setWhatsappConfigured(false)
      }
    }
    loadWhatsappSettings()
  }, [])

  // Save profile
  const handleSaveProfile = async () => {
    if (!profileName.trim() || !profileEmail.trim()) {
      toast.error('Name and email are required')
      return
    }
    setProfileSaving(true)
    try {
      const data = await api.put('/auth/profile', {
        name: profileName,
        email: profileEmail,
        phone: profilePhone,
      }) as { admin: { id: string; name: string; email: string; role: string; phone?: string } }
      setAuthUser(data.admin)
      toast.success('Profile updated successfully')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update profile'
      toast.error(message)
    } finally {
      setProfileSaving(false)
    }
  }

  // Save password
  const handleSavePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error('All password fields are required')
      return
    }
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirm password do not match')
      return
    }
    setPasswordSaving(true)
    try {
      await api.put('/auth/password', {
        currentPassword,
        newPassword,
      })
      toast.success('Password updated successfully')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update password'
      toast.error(message)
    } finally {
      setPasswordSaving(false)
    }
  }

  // Save library settings
  const handleSaveLibrary = async () => {
    setLibrarySaving(true)
    try {
      await api.post('/settings', {
        settings: [
          { key: 'libraryName', value: libraryName },
          { key: 'libraryPhone', value: libraryPhone },
          { key: 'libraryEmail', value: libraryEmail },
          { key: 'defaultMonthlyFee', value: defaultMonthlyFee },
          { key: 'libraryAddress', value: libraryAddress },
        ],
      })
      toast.success('Library settings saved successfully')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to save settings'
      toast.error(message)
    } finally {
      setLibrarySaving(false)
    }
  }

  // Save email settings
  const handleSaveEmail = async () => {
    if (!smtpHost.trim() || !smtpUser.trim()) {
      toast.error('SMTP Host and Username are required')
      return
    }
    setEmailSaving(true)
    try {
      await api.post('/settings/email', {
        smtpHost,
        smtpPort,
        smtpSecure,
        smtpUser,
        smtpPass,
        emailFromName,
        emailFromAddress,
      })
      setEmailConfigured(true)
      toast.success('Email settings saved successfully')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to save email settings'
      toast.error(message)
    } finally {
      setEmailSaving(false)
    }
  }

  // Test email
  const handleTestEmail = async () => {
    if (!testEmailAddress.trim()) {
      toast.error('Please enter a test email address')
      return
    }
    setEmailTesting(true)
    try {
      await api.post('/settings/email-test', { testEmail: testEmailAddress })
      toast.success('Test email sent successfully! Check your inbox.')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to send test email'
      toast.error(message)
    } finally {
      setEmailTesting(false)
    }
  }

  // Save WhatsApp settings
  const handleSaveWhatsapp = async () => {
    if (!whatsappAccessToken.trim() || !whatsappPhoneNumberId.trim()) {
      toast.error('Access Token and Phone Number ID are required')
      return
    }
    setWhatsappSaving(true)
    try {
      await api.post('/settings/whatsapp', {
        whatsappAccessToken,
        whatsappPhoneNumberId,
        whatsappBusinessAccountId,
        whatsappNumber,
      })
      setWhatsappConfigured(true)
      toast.success('WhatsApp settings saved successfully')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to save WhatsApp settings'
      toast.error(message)
    } finally {
      setWhatsappSaving(false)
    }
  }

  // Test WhatsApp
  const handleTestWhatsapp = async () => {
    if (!testWhatsappPhone.trim()) {
      toast.error('Please enter a test phone number')
      return
    }
    setWhatsappTesting(true)
    try {
      await api.post('/settings/whatsapp-test', { testPhone: testWhatsappPhone })
      toast.success('Test WhatsApp message sent successfully!')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to send test WhatsApp message'
      toast.error(message)
    } finally {
      setWhatsappTesting(false)
    }
  }

  // Export backup
  const handleExport = async () => {
    setExporting(true)
    try {
      const res = await apiFetch('/backup/excel')
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Export failed')
      }
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `library_backup_${new Date().toISOString().split('T')[0]}.xlsx`
      a.style.display = 'none'
      document.body.appendChild(a)
      a.click()
      setTimeout(() => {
        document.body.removeChild(a)
        window.URL.revokeObjectURL(url)
      }, 200)
      toast.success('Backup exported successfully')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to export backup'
      toast.error(message)
    } finally {
      setExporting(false)
    }
  }

  // Import backup
  const handleImportClick = () => {
    if (!importFile) {
      toast.error('Please select a file first')
      return
    }
    setConfirmStep(0)
    setConfirmDialogOpen(true)
  }

  const handleConfirmImport = () => {
    if (confirmStep === 0) {
      setConfirmStep(1)
      return
    }
    // Step 1 → proceed with import
    setConfirmDialogOpen(false)
    executeImport()
  }

  const executeImport = async () => {
    if (!importFile) return
    setImporting(true)
    try {
      const formData = new FormData()
      formData.append('file', importFile)

      const token = useAppStore.getState().authToken
      const res = await fetch('/api/backup/import', {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Import failed')
      }

      setImportCounts(data.counts || null)
      setSuccessDialogOpen(true)
      setImportFile(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to import backup'
      toast.error(message)
    } finally {
      setImporting(false)
      setConfirmStep(0)
    }
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      <motion.div variants={itemVariants}>
        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className="grid w-full grid-cols-6 h-11">
            <TabsTrigger value="profile" className="gap-1.5 text-xs sm:text-sm">
              <User className="h-3.5 w-3.5 hidden sm:inline" />
              Profile
            </TabsTrigger>
            <TabsTrigger value="password" className="gap-1.5 text-xs sm:text-sm">
              <Lock className="h-3.5 w-3.5 hidden sm:inline" />
              Password
            </TabsTrigger>
            <TabsTrigger value="library" className="gap-1.5 text-xs sm:text-sm">
              <Building className="h-3.5 w-3.5 hidden sm:inline" />
              Library
            </TabsTrigger>
            <TabsTrigger value="email" className="gap-1.5 text-xs sm:text-sm">
              <Mail className="h-3.5 w-3.5 hidden sm:inline" />
              Email
            </TabsTrigger>
            <TabsTrigger value="whatsapp" className="gap-1.5 text-xs sm:text-sm">
              <MessageCircle className="h-3.5 w-3.5 hidden sm:inline" />
              WhatsApp
            </TabsTrigger>
            <TabsTrigger value="backup" className="gap-1.5 text-xs sm:text-sm">
              <Database className="h-3.5 w-3.5 hidden sm:inline" />
              Backup
            </TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile">
            <Card className="border-border/50 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5 text-emerald-500" />
                  Profile Settings
                </CardTitle>
                <CardDescription>Manage your personal information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Avatar + Role */}
                <div className="flex items-center gap-4">
                  <Avatar className="h-16 w-16">
                    <AvatarFallback className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white text-xl font-bold">
                      {profileName ? profileName.charAt(0).toUpperCase() : 'A'}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="text-lg font-semibold">{profileName || 'Admin'}</h3>
                    <Badge variant="secondary" className="mt-1">
                      {profileRole || 'admin'}
                    </Badge>
                  </div>
                </div>

                <Separator />

                {/* Form fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Full Name</label>
                    <Input
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      placeholder="Enter your full name"
                      className="h-10"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Email</label>
                    <Input
                      type="email"
                      value={profileEmail}
                      onChange={(e) => setProfileEmail(e.target.value)}
                      placeholder="Enter your email"
                      className="h-10"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Phone</label>
                    <Input
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      placeholder="Enter your phone number"
                      className="h-10"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Role</label>
                    <Input
                      value={profileRole}
                      disabled
                      className="h-10 bg-muted/50"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    onClick={handleSaveProfile}
                    disabled={profileSaving}
                    className="gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-lg shadow-emerald-500/25"
                  >
                    {profileSaving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    Save Profile
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Password Tab */}
          <TabsContent value="password">
            <Card className="border-border/50 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lock className="h-5 w-5 text-emerald-500" />
                  Change Password
                </CardTitle>
                <CardDescription>Update your account password</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 max-w-md">
                {/* Current Password */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">Current Password</label>
                  <div className="relative">
                    <Input
                      type={showCurrentPassword ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter current password"
                      className="h-10 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* New Password */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">New Password</label>
                  <div className="relative">
                    <Input
                      type={showNewPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password (min 6 chars)"
                      className="h-10 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">Confirm New Password</label>
                  <div className="relative">
                    <Input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                      className="h-10 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {confirmPassword && newPassword && confirmPassword !== newPassword && (
                    <p className="text-xs text-destructive">Passwords do not match</p>
                  )}
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    onClick={handleSavePassword}
                    disabled={passwordSaving}
                    className="gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-lg shadow-emerald-500/25"
                  >
                    {passwordSaving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    Update Password
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Library Tab */}
          <TabsContent value="library">
            <Card className="border-border/50 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building className="h-5 w-5 text-emerald-500" />
                  Library Settings
                </CardTitle>
                <CardDescription>Configure your library details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Library Name</label>
                    <Input
                      value={libraryName}
                      onChange={(e) => setLibraryName(e.target.value)}
                      placeholder="Enter library name"
                      className="h-10"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Phone</label>
                    <Input
                      value={libraryPhone}
                      onChange={(e) => setLibraryPhone(e.target.value)}
                      placeholder="Enter library phone"
                      className="h-10"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Email</label>
                    <Input
                      type="email"
                      value={libraryEmail}
                      onChange={(e) => setLibraryEmail(e.target.value)}
                      placeholder="Enter library email"
                      className="h-10"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Default Monthly Fee (₹)</label>
                    <Input
                      type="number"
                      value={defaultMonthlyFee}
                      onChange={(e) => setDefaultMonthlyFee(e.target.value)}
                      placeholder="Enter default fee"
                      className="h-10"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Address</label>
                  <Textarea
                    value={libraryAddress}
                    onChange={(e) => setLibraryAddress(e.target.value)}
                    placeholder="Enter library address"
                    rows={3}
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    onClick={handleSaveLibrary}
                    disabled={librarySaving}
                    className="gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-lg shadow-emerald-500/25"
                  >
                    {librarySaving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    Save Settings
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Email Tab */}
          <TabsContent value="email">
            <div className="space-y-6">
              {/* Status Banner */}
              <Card className="border-border/50 shadow-sm">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    {emailConfigured ? (
                      <>
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900/30">
                          <CheckCircle className="h-5 w-5 text-emerald-500" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">Email is Configured</p>
                          <p className="text-xs text-muted-foreground">SMTP settings are active and ready to send emails</p>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/30">
                          <AlertTriangle className="h-5 w-5 text-amber-500" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">Email Not Configured</p>
                          <p className="text-xs text-muted-foreground">Set up SMTP to enable email announcements</p>
                        </div>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* SMTP Configuration */}
              <Card className="border-border/50 shadow-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Mail className="h-5 w-5 text-emerald-500" />
                    SMTP Configuration
                  </CardTitle>
                  <CardDescription>Configure your email server settings</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">SMTP Host</label>
                      <Input
                        value={smtpHost}
                        onChange={(e) => setSmtpHost(e.target.value)}
                        placeholder="e.g., smtp.gmail.com"
                        className="h-10"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">SMTP Port</label>
                      <Input
                        value={smtpPort}
                        onChange={(e) => setSmtpPort(e.target.value)}
                        placeholder="e.g., 587"
                        className="h-10"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Username</label>
                      <Input
                        value={smtpUser}
                        onChange={(e) => setSmtpUser(e.target.value)}
                        placeholder="e.g., your@gmail.com"
                        className="h-10"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Password</label>
                      <div className="relative">
                        <Input
                          type={showSmtpPass ? 'text' : 'password'}
                          value={smtpPass}
                          onChange={(e) => setSmtpPass(e.target.value)}
                          placeholder="Enter SMTP password"
                          className="h-10 pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowSmtpPass(!showSmtpPass)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                        >
                          {showSmtpPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">From Name</label>
                      <Input
                        value={emailFromName}
                        onChange={(e) => setEmailFromName(e.target.value)}
                        placeholder="e.g., Ishika Digital Library"
                        className="h-10"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">From Email</label>
                      <Input
                        type="email"
                        value={emailFromAddress}
                        onChange={(e) => setEmailFromAddress(e.target.value)}
                        placeholder="e.g., noreply@library.com"
                        className="h-10"
                      />
                    </div>
                  </div>

                  {/* Secure Connection Toggle */}
                  <div className="flex items-center justify-between rounded-lg border border-border/50 p-4">
                    <div className="space-y-0.5">
                      <label className="text-sm font-medium">Secure Connection (TLS/SSL)</label>
                      <p className="text-xs text-muted-foreground">Enable encrypted connection to the SMTP server</p>
                    </div>
                    <Switch
                      checked={smtpSecure}
                      onCheckedChange={setSmtpSecure}
                    />
                  </div>

                  <div className="flex justify-end pt-2">
                    <Button
                      onClick={handleSaveEmail}
                      disabled={emailSaving}
                      className="gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-lg shadow-emerald-500/25"
                    >
                      {emailSaving ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}
                      Save Email Settings
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Gmail Tip */}
              <div className="flex items-start gap-3 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20 p-4">
                <Info className="h-5 w-5 text-blue-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-blue-700 dark:text-blue-400">Gmail Setup Tip</p>
                  <p className="text-xs text-blue-600/70 dark:text-blue-400/70 mt-1">
                    For Gmail, use &quot;smtp.gmail.com&quot; as host, port 587, and enable TLS.
                    You&apos;ll need to create an App Password from your Google Account settings
                    (Security → 2-Step Verification → App passwords). Regular passwords won&apos;t work.
                  </p>
                </div>
              </div>

              {/* Test Email */}
              <Card className="border-border/50 shadow-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Send className="h-5 w-5 text-emerald-500" />
                    Test Email Configuration
                  </CardTitle>
                  <CardDescription>Send a test email to verify your SMTP settings</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="flex-1 space-y-2">
                      <label className="text-sm font-medium">Test Email Address</label>
                      <Input
                        type="email"
                        value={testEmailAddress}
                        onChange={(e) => setTestEmailAddress(e.target.value)}
                        placeholder="Enter email to send test to..."
                        className="h-10"
                      />
                    </div>
                    <div className="flex items-end">
                      <Button
                        onClick={handleTestEmail}
                        disabled={emailTesting || !emailConfigured}
                        variant="outline"
                        className="gap-2 border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-900/20"
                      >
                        {emailTesting ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                        Send Test
                      </Button>
                    </div>
                  </div>
                  {!emailConfigured && (
                    <p className="text-xs text-muted-foreground">Save your email settings first before testing</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* WhatsApp Tab */}
          <TabsContent value="whatsapp">
            <div className="space-y-6">
              {/* Status Banner */}
              <Card className="border-border/50 shadow-sm">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    {whatsappConfigured ? (
                      <>
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900/30">
                          <CheckCircle className="h-5 w-5 text-emerald-500" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">WhatsApp is Configured</p>
                          <p className="text-xs text-muted-foreground">WhatsApp Business API is ready to send messages</p>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/30">
                          <AlertTriangle className="h-5 w-5 text-amber-500" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">WhatsApp Not Configured</p>
                          <p className="text-xs text-muted-foreground">Set up WhatsApp Business API to enable WhatsApp announcements</p>
                        </div>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* WhatsApp Business API Configuration */}
              <Card className="border-border/50 shadow-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageCircle className="h-5 w-5 text-emerald-500" />
                    WhatsApp Business API Configuration
                  </CardTitle>
                  <CardDescription>Configure your WhatsApp Business API credentials</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2 md:col-span-2">
                      <label className="text-sm font-medium">Access Token</label>
                      <div className="relative">
                        <Input
                          type={showWhatsappToken ? 'text' : 'password'}
                          value={whatsappAccessToken}
                          onChange={(e) => setWhatsappAccessToken(e.target.value)}
                          placeholder={whatsappTokenMasked || 'Enter your WhatsApp Business API access token'}
                          className="h-10 pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowWhatsappToken(!showWhatsappToken)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                        >
                          {showWhatsappToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Phone Number ID</label>
                      <Input
                        value={whatsappPhoneNumberId}
                        onChange={(e) => setWhatsappPhoneNumberId(e.target.value)}
                        placeholder="Enter Phone Number ID"
                        className="h-10"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Business Account ID</label>
                      <Input
                        value={whatsappBusinessAccountId}
                        onChange={(e) => setWhatsappBusinessAccountId(e.target.value)}
                        placeholder="Enter Business Account ID"
                        className="h-10"
                      />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <label className="text-sm font-medium">WhatsApp Number</label>
                      <Input
                        value={whatsappNumber}
                        onChange={(e) => setWhatsappNumber(e.target.value)}
                        placeholder="e.g., +919876543210"
                        className="h-10"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <Button
                      onClick={handleSaveWhatsapp}
                      disabled={whatsappSaving}
                      className="gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-lg shadow-emerald-500/25"
                    >
                      {whatsappSaving ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}
                      Save WhatsApp Settings
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* WhatsApp Info Box */}
              <div className="flex items-start gap-3 rounded-xl border border-green-200 dark:border-green-800 bg-green-50/50 dark:bg-green-950/20 p-4">
                <Info className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-green-700 dark:text-green-400">WhatsApp Business API Setup</p>
                  <p className="text-xs text-green-600/70 dark:text-green-400/70 mt-1">
                    To use WhatsApp messaging, you need a WhatsApp Business API account.
                    Go to Meta Business Suite → WhatsApp Manager to get your Access Token,
                    Phone Number ID, and Business Account ID. Make sure your phone number
                    is verified and approved for sending messages.
                  </p>
                </div>
              </div>

              {/* Test WhatsApp */}
              <Card className="border-border/50 shadow-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Send className="h-5 w-5 text-emerald-500" />
                    Test WhatsApp Configuration
                  </CardTitle>
                  <CardDescription>Send a test message to verify your WhatsApp settings</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="flex-1 space-y-2">
                      <label className="text-sm font-medium">Test Phone Number</label>
                      <Input
                        type="tel"
                        value={testWhatsappPhone}
                        onChange={(e) => setTestWhatsappPhone(e.target.value)}
                        placeholder="e.g., +919876543210"
                        className="h-10"
                      />
                    </div>
                    <div className="flex items-end">
                      <Button
                        onClick={handleTestWhatsapp}
                        disabled={whatsappTesting || !whatsappConfigured}
                        variant="outline"
                        className="gap-2 border-emerald-300 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-900/20"
                      >
                        {whatsappTesting ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                        Send Test
                      </Button>
                    </div>
                  </div>
                  {!whatsappConfigured && (
                    <p className="text-xs text-muted-foreground">Save your WhatsApp settings first before testing</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Backup Tab */}
          <TabsContent value="backup">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Export Section */}
              <Card className="border-border/50 shadow-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Download className="h-5 w-5 text-emerald-500" />
                    Export Data
                  </CardTitle>
                  <CardDescription>
                    Download a complete backup of your library data as an Excel file
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-lg border border-dashed border-border p-8 flex flex-col items-center justify-center text-center bg-muted/20">
                    <Download className="h-10 w-10 text-emerald-500 mb-3" />
                    <p className="text-sm font-medium">Excel Backup</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      All students, shifts, payments, and attendance data
                    </p>
                  </div>
                  <Button
                    onClick={handleExport}
                    disabled={exporting}
                    className="w-full gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-lg shadow-emerald-500/25"
                  >
                    {exporting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    Export as Excel
                  </Button>
                </CardContent>
              </Card>

              {/* Import Section */}
              <Card className="border-border/50 shadow-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Upload className="h-5 w-5 text-amber-500" />
                    Import Data
                  </CardTitle>
                  <CardDescription>
                    Restore data from a backup file (.json, .xlsx, .xls)
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-lg border border-dashed border-border p-6 flex flex-col items-center justify-center text-center bg-muted/20">
                    <Upload className="h-10 w-10 text-amber-500 mb-3" />
                    <p className="text-sm font-medium">Select Backup File</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Supports .json, .xlsx, .xls formats
                    </p>
                  </div>

                  <div className="space-y-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,.xlsx,.xls"
                      onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    />
                    {importFile && (
                      <p className="text-xs text-muted-foreground">
                        Selected: {importFile.name} ({(importFile.size / 1024).toFixed(1)} KB)
                      </p>
                    )}
                  </div>

                  <Button
                    onClick={handleImportClick}
                    disabled={!importFile || importing}
                    variant="outline"
                    className="w-full gap-2 border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-400 dark:hover:bg-amber-900/20"
                  >
                    {importing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    Import Backup
                  </Button>

                  <div className="flex items-start gap-2 rounded-lg bg-destructive/5 border border-destructive/20 p-3">
                    <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                    <p className="text-xs text-destructive/80">
                      Importing will replace ALL existing data. This action cannot be undone.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </motion.div>

      {/* Import Confirmation Dialog (two-step) */}
      <AlertDialog open={confirmDialogOpen} onOpenChange={(open) => {
        if (!open) setConfirmStep(0)
        setConfirmDialogOpen(open)
      }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              {confirmStep === 0 ? 'Confirm Import' : '⚠️ This Will Replace All Data'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmStep === 0 ? (
                <>
                  You are about to import data from <strong>{importFile?.name}</strong>.
                  This will replace all existing data in the system.
                </>
              ) : (
                <>
                  <span className="text-destructive font-semibold">
                    This will replace ALL existing data. This action cannot be undone.
                  </span>
                  <br /><br />
                  All current students, shifts, payments, attendance records, and settings will be
                  permanently replaced with the data from the backup file. Are you absolutely sure?
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setConfirmStep(0)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmImport}
              className={confirmStep === 1 ? 'bg-destructive text-white hover:bg-destructive/90' : ''}
            >
              {confirmStep === 0 ? 'I Understand, Continue' : 'Yes, Replace All Data'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Import Success Dialog */}
      <Dialog open={successDialogOpen} onOpenChange={setSuccessDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-emerald-500" />
              Import Successful
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <p className="text-sm text-muted-foreground">
              Your backup has been imported successfully. Here are the record counts:
            </p>
            {importCounts && (
              <div className="grid grid-cols-2 gap-3">
                {Object.entries(importCounts).map(([key, value]) => (
                  <div key={key} className="flex items-center justify-between rounded-lg border border-border/50 p-3">
                    <span className="text-sm capitalize">{key}</span>
                    <Badge variant="secondary">{value}</Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              onClick={() => {
                setSuccessDialogOpen(false)
                window.location.reload()
              }}
              className="gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white"
            >
              Refresh Page
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  )
}
