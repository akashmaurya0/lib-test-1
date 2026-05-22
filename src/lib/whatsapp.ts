import { db } from './db'

export interface WhatsAppConfig {
  accessToken: string
  phoneNumberId: string
  businessAccountId: string
  whatsappNumber: string
}

export async function getWhatsAppConfig(): Promise<WhatsAppConfig | null> {
  const settings = await db.setting.findMany({
    where: {
      key: {
        in: ['whatsappAccessToken', 'whatsappPhoneNumberId', 'whatsappBusinessAccountId', 'whatsappNumber'],
      },
    },
  })

  const getSetting = (key: string) => settings.find((s) => s.key === key)?.value

  const accessToken = getSetting('whatsappAccessToken')
  const phoneNumberId = getSetting('whatsappPhoneNumberId')
  const businessAccountId = getSetting('whatsappBusinessAccountId')
  const whatsappNumber = getSetting('whatsappNumber')

  if (!accessToken || !phoneNumberId) return null

  return {
    accessToken,
    phoneNumberId,
    businessAccountId: businessAccountId || '',
    whatsappNumber: whatsappNumber || '',
  }
}

function formatPhoneNumber(phone: string): string {
  // Remove any non-digit characters (including +)
  let cleaned = phone.replace(/\D/g, '')

  // If it's a 10-digit Indian number, add 91 prefix
  if (cleaned.length === 10) {
    cleaned = '91' + cleaned
  }

  // WhatsApp API expects numbers WITHOUT the + prefix
  // e.g., "919876543210" not "+919876543210"
  return cleaned
}

export async function sendWhatsAppMessage({
  to,
  message,
}: {
  to: string
  message: string
}) {
  const config = await getWhatsAppConfig()
  if (!config) {
    throw new Error('WhatsApp configuration not found. Please configure WhatsApp settings.')
  }

  const formattedPhone = formatPhoneNumber(to)

  const response = await fetch(
    `https://graph.facebook.com/v21.0/${config.phoneNumberId}/messages`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${config.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: formattedPhone,
        type: 'text',
        text: {
          preview_url: false,
          body: message,
        },
      }),
    }
  )

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    throw new Error(
      errorData?.error?.message || `WhatsApp API error: ${response.status} ${response.statusText}`
    )
  }

  return response.json()
}

export async function getLibraryName(): Promise<string> {
  const setting = await db.setting.findUnique({ where: { key: 'libraryName' } })
  return setting?.value || 'Ishika Digital Library'
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(amount)
}

function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export async function sendWelcomeWhatsApp(student: {
  name: string
  mobile: string
  seatNumber?: number | null
  shift?: { shiftName: string; startTime: string; endTime: string } | null
  totalFees: number
  remainingAmount: number
  joiningDate: Date | string
}) {
  const libraryName = await getLibraryName()
  const shiftInfo = student.shift
    ? `${student.shift.shiftName} (${student.shift.startTime} - ${student.shift.endTime})`
    : 'Not Assigned'

  const message = `📚 *Welcome to ${libraryName}!* 🎉

Hello *${student.name}*,

We are thrilled to have you as a member! Here are your enrollment details:

📋 *Student Details*
━━━━━━━━━━━━━━━━━
👤 Name: *${student.name}*
📱 Mobile: ${student.mobile}
💺 Seat: ${student.seatNumber || 'Not Assigned'}
🕐 Shift: *${shiftInfo}*
📅 Joining: ${formatDate(student.joiningDate)}

💰 *Fee Details*
━━━━━━━━━━━━━━━━━
💵 Total Fees: ${formatCurrency(student.totalFees)}
🔔 Remaining: ${formatCurrency(student.remainingAmount)}

⚠️ _Please ensure your fees are paid on time to avoid any interruption in library services._

Happy Studying! 📖✨`

  return sendWhatsAppMessage({ to: student.mobile, message })
}

export async function sendPaymentConfirmationWhatsApp(
  student: {
    name: string
    mobile: string
  },
  payment: {
    amount: number
    paymentDate: Date | string
    paymentMonth: string
    paymentMethod: string
    receiptNumber?: string | null
  },
  feesInfo: {
    totalFees: number
    amountPaid: number
    remainingAmount: number
  }
) {
  const libraryName = await getLibraryName()

  const message = `💰 *Payment Confirmation* ✅
_${libraryName}_

Hello *${student.name}*,

Your payment has been received successfully!

💵 *Amount Paid:* ${formatCurrency(payment.amount)}

📋 *Payment Details*
━━━━━━━━━━━━━━━━━
📅 Date: ${formatDate(payment.paymentDate)}
📆 Month: *${payment.paymentMonth}*
💳 Method: ${payment.paymentMethod}
${payment.receiptNumber ? `🧾 Receipt: ${payment.receiptNumber}` : ''}

📊 *Fee Summary*
━━━━━━━━━━━━━━━━━
💵 Total Fees: ${formatCurrency(feesInfo.totalFees)}
✅ Total Paid: ${formatCurrency(feesInfo.amountPaid)}
🔔 Remaining: ${formatCurrency(feesInfo.remainingAmount)}

Thank you for your payment! 🙏`

  return sendWhatsAppMessage({ to: student.mobile, message })
}

export async function sendFeeStatusChangeWhatsApp(
  student: {
    name: string
    mobile: string
  },
  oldStatus: string,
  newStatus: string,
  feesInfo: {
    totalFees: number
    amountPaid: number
    remainingAmount: number
  }
) {
  const libraryName = await getLibraryName()
  const isNowPaid = newStatus === 'Paid' || newStatus === 'paid'

  const statusEmoji = isNowPaid ? '✅' : '⚠️'
  const statusMessage = isNowPaid
    ? 'Great! Your fees are now paid. Thank you for your timely payment!'
    : 'Your fees are outstanding. Please make the payment at the earliest to continue accessing library services.'

  const message = `${statusEmoji} *Fee Status Update*
_${libraryName}_

Hello *${student.name}*,

Your fee status has been updated:

~~${oldStatus}~~ ➡️ *${newStatus}*

📊 *Fee Summary*
━━━━━━━━━━━━━━━━━
💵 Total Fees: ${formatCurrency(feesInfo.totalFees)}
✅ Amount Paid: ${formatCurrency(feesInfo.amountPaid)}
🔔 Remaining: ${formatCurrency(feesInfo.remainingAmount)}

${isNowPaid ? '✅' : '⚠️'} _${statusMessage}_`

  return sendWhatsAppMessage({ to: student.mobile, message })
}

function getStudentDetailsWhatsApp(student: {
  name: string
  email?: string | null
  mobile: string
  seatNumber?: number | null
  shift?: { shiftName: string; startTime: string; endTime: string } | null
  totalFees?: number
  amountPaid?: number
  remainingAmount?: number
  feesStatus?: string
  paidMonth?: string | null
  joiningDate?: Date | string | null
  address?: string | null
  gender?: string | null
  expiryDate?: Date | string | null
}): string {
  const shiftInfo = student.shift
    ? `${student.shift.shiftName} (${student.shift.startTime} - ${student.shift.endTime})`
    : 'Not Assigned'

  let details = `
📋 *Your Details*
━━━━━━━━━━━━━━━━━
👤 Name: *${student.name}*`

  if (student.email) {
    details += `\n📧 Email: ${student.email}`
  }
  details += `\n📱 Mobile: ${student.mobile}`
  details += `\n💺 Seat: ${student.seatNumber || 'Not Assigned'}`
  details += `\n🕐 Shift: *${shiftInfo}*`

  if (student.gender) {
    details += `\n🧑 Gender: ${student.gender}`
  }
  if (student.address) {
    details += `\n🏠 Address: ${student.address}`
  }
  if (student.totalFees !== undefined) {
    details += `\n💵 Total Fees: ${formatCurrency(student.totalFees)}`
  }
  if (student.amountPaid !== undefined) {
    details += `\n✅ Amount Paid: ${formatCurrency(student.amountPaid)}`
  }
  if (student.remainingAmount !== undefined) {
    details += `\n🔔 Due Amount: ${formatCurrency(student.remainingAmount)}`
  }
  if (student.feesStatus) {
    const statusEmoji = student.feesStatus === 'Paid' ? '✅' : student.feesStatus === 'Unpaid' ? '❌' : '⚠️'
    details += `\n${statusEmoji} Payment Status: *${student.feesStatus}*`
  }
  if (student.paidMonth) {
    details += `\n📆 Paid Month: ${student.paidMonth}`
  }
  if (student.joiningDate) {
    details += `\n📅 Joining Date: ${formatDate(student.joiningDate)}`
  }
  if (student.expiryDate) {
    details += `\n⏳ Expiry Date: ${formatDate(student.expiryDate)}`
  }

  return details
}

function getTemplateMessage(
  templateType: string,
  libraryName: string,
  options: {
    customMessage?: string
    holidayName?: string
    holidayDate?: string
    holidayDescription?: string
  }
): string {
  switch (templateType) {
    case 'fee_reminder':
      return `⚠️ *Fee Reminder*
_${libraryName}_

Dear Student,

This is a friendly reminder that your library fees are pending. Please clear your dues at the earliest to continue enjoying uninterrupted library services.

⚠️ _Action Required: Please visit the library or contact us to complete your payment._

${options.customMessage ? `📝 _${options.customMessage}_` : ''}

{{STUDENT_DETAILS}}`

    case 'holiday':
      return `🏖️ *Holiday Notice*
_${libraryName}_

Dear Student,

The library will remain closed on account of *${options.holidayName || 'Holiday'}*.

${options.holidayDate ? `📅 Date: *${options.holidayDate}*` : ''}
${options.holidayDescription ? `\n📝 ${options.holidayDescription}` : ''}

We wish you a wonderful time! 🎉

{{STUDENT_DETAILS}}`

    case 'payment_due':
      return `💳 *Payment Due Notice*
_${libraryName}_

Dear Student,

Your library fee payment is now due. Please arrange for the payment at your earliest convenience.

⚠️ _Kindly clear your dues to avoid disruption of library services._

${options.customMessage ? `📝 _${options.customMessage}_` : ''}

{{STUDENT_DETAILS}}`

    case 'general_notice':
      return `📢 *Important Notice*
_${libraryName}_

Dear Students,

${options.customMessage || 'Please check with the library for more details.'}

{{STUDENT_DETAILS}}

Thank you for your attention! 🙏`

    case 'custom':
    default:
      return `📧 *Message from ${libraryName}*

Dear Student,

${options.customMessage || `This is a message from ${libraryName}.`}

{{STUDENT_DETAILS}}`

  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export async function sendBulkWhatsAppAnnouncement(
  students: {
    name: string
    email?: string | null
    mobile: string
    seatNumber?: number | null
    shift?: { shiftName: string; startTime: string; endTime: string } | null
    totalFees?: number
    amountPaid?: number
    remainingAmount?: number
    feesStatus?: string
    paidMonth?: string | null
    joiningDate?: Date | string | null
    address?: string | null
    gender?: string | null
    expiryDate?: Date | string | null
  }[],
  options: {
    templateType: string
    customMessage?: string
    holidayName?: string
    holidayDate?: string
    holidayDescription?: string
  }
): Promise<{ sent: number; failed: number }> {
  const libraryName = await getLibraryName()
  const templateMessage = getTemplateMessage(options.templateType, libraryName, options)

  let sent = 0
  let failed = 0

  for (let i = 0; i < students.length; i++) {
    const student = students[i]

    try {
      let personalizedMessage = templateMessage
        .replace('Dear Student', `Dear *${student.name}*`)
        .replace('Dear Students', `Dear *${student.name}*`)

      // Replace student details placeholder with actual data
      if (personalizedMessage.includes('{{STUDENT_DETAILS}}')) {
        personalizedMessage = personalizedMessage.replace('{{STUDENT_DETAILS}}', getStudentDetailsWhatsApp(student))
      } else {
        // If template doesn't have placeholder, append student details anyway
        personalizedMessage += '\n\n' + getStudentDetailsWhatsApp(student)
      }

      await sendWhatsAppMessage({ to: student.mobile, message: personalizedMessage })
      sent++

      // Rate limit: 200ms between messages
      if (i < students.length - 1) {
        await sleep(200)
      }
    } catch (error) {
      console.error(`Failed to send WhatsApp to ${student.mobile}:`, error)
      failed++
    }
  }

  return { sent, failed }
}
// ACTIVATION STATUS CHANGE WHATSAPP
export async function sendActivationStatusChangeWhatsApp(
  student: {
    name: string
    email?: string | null
    mobile: string
    seatNumber?: number | null
    shift?: { shiftName: string; startTime: string; endTime: string } | null
    totalFees?: number
    amountPaid?: number
    remainingAmount?: number
    feesStatus?: string
    paidMonth?: string | null
    joiningDate?: Date | string | null
    address?: string | null
    gender?: string | null
    expiryDate?: Date | string | null
    aadhaarNumber?: string | null
    isActive?: boolean
  },
  oldStatus: boolean,
  newStatus: boolean
) {
  const libraryName = await getLibraryName()
  const isActivated = newStatus
  const statusEmoji = isActivated ? '✅' : '⚠️'
  const statusText = isActivated ? 'Activated' : 'Deactivated'
  const statusMessage = isActivated
    ? '✅ Welcome Back! Your library account has been activated. You can now access all library services.'
    : '⚠️ Your library account has been deactivated. Please contact the library administration for more information.'
  const shiftInfo = student.shift
    ? `${student.shift.shiftName} (${student.shift.startTime} - ${student.shift.endTime})`
    : 'Not Assigned'

  let details = `
 ${statusEmoji} *Account ${statusText}*
_${libraryName}_

Hello *${student.name}*,

Your library account status has been updated:

~~${oldStatus ? 'Active' : 'Inactive'}~~ ➡️ *${statusText}*

📋 *Complete Student Details*
━━━━━━━━━━━━━━━━━
👤 Name: *${student.name}*`

  if (student.email) details += `\n📧 Email: ${student.email}`
  details += `\n📱 Mobile: ${student.mobile}`
  details += `\n💺 Seat: ${student.seatNumber || 'Not Assigned'}`
  details += `\n🕐 Shift: *${shiftInfo}*`
  if (student.gender) details += `\n🧑 Gender: ${student.gender}`
  if (student.address) details += `\n🏠 Address: ${student.address}`
  if (student.aadhaarNumber) details += `\n🪪 Aadhaar: ${student.aadhaarNumber}`
  if (student.totalFees !== undefined) details += `\n💵 Total Fees: ${formatCurrency(student.totalFees)}`
  if (student.amountPaid !== undefined) details += `\n✅ Amount Paid: ${formatCurrency(student.amountPaid)}`
  if (student.remainingAmount !== undefined) details += `\n🔔 Due Amount: ${formatCurrency(student.remainingAmount)}`
  if (student.feesStatus) {
    const payEmoji = student.feesStatus === 'Paid' ? '✅' : student.feesStatus === 'Unpaid' ? '❌' : '⚠️'
    details += `\n${payEmoji} Payment Status: *${student.feesStatus}*`
  }
  if (student.paidMonth) details += `\n📆 Paid Month: ${student.paidMonth}`
  if (student.joiningDate) details += `\n📅 Joining Date: ${formatDate(student.joiningDate)}`
  if (student.expiryDate) details += `\n⏳ Expiry Date: ${formatDate(student.expiryDate)}`

  details += `

 ${statusMessage}

If you have any questions, please contact us at the library. 📞`

  return sendWhatsAppMessage({ to: student.mobile, message: details })
}

export async function testWhatsAppConfig(testPhone: string): Promise<{ success: boolean; message: string }> {
  try {
    const config = await getWhatsAppConfig()
    if (!config) {
      return { success: false, message: 'WhatsApp configuration not found. Please configure WhatsApp settings first.' }
    }

    const libraryName = await getLibraryName()

    const message = `✅ *Test Message*
_${libraryName}_

This is a test message from *${libraryName}*. If you're seeing this, your WhatsApp configuration is working correctly!

📱 Sent via: ${config.whatsappNumber || 'N/A'}`

    await sendWhatsAppMessage({ to: testPhone, message })

    return { success: true, message: `Test WhatsApp message sent successfully to ${testPhone}` }
  } catch (error: any) {
    return { success: false, message: error.message || 'Failed to send test WhatsApp message' }
  }
}

export async function isWhatsAppConfigured(): Promise<boolean> {
  const config = await getWhatsAppConfig()
  return config !== null
}
