// import { db } from './db'

// export interface EmailConfig {
//   host: string
//   port: number
//   secure: boolean
//   user: string
//   pass: string
//   fromName: string
//   fromEmail: string
// }

// // Transport caching
// let cachedTransport: any = null
// let cachedConfigKey: string = ''

// export async function getEmailConfig(): Promise<EmailConfig | null> {
//   const settings = await db.setting.findMany({
//     where: {
//       key: {
//         in: ['smtpHost', 'smtpPort', 'smtpSecure', 'smtpUser', 'smtpPass', 'emailFromName', 'emailFromAddress'],
//       },
//     },
//   })

//   const getSetting = (key: string) => settings.find((s) => s.key === key)?.value

//   const host = getSetting('smtpHost')
//   const port = getSetting('smtpPort')
//   const secure = getSetting('smtpSecure')
//   const user = getSetting('smtpUser')
//   const pass = getSetting('smtpPass')
//   const fromName = getSetting('emailFromName')
//   const fromEmail = getSetting('emailFromAddress')

//   if (!host || !port || !user || !pass) return null

//   return {
//     host,
//     port: parseInt(port, 10),
//     secure: secure === 'true' || secure === '1',
//     user,
//     pass,
//     fromName: fromName || 'Ishika Digital Library',
//     fromEmail: fromEmail || user,
//   }
// }

// function getTransportConfigKey(config: EmailConfig): string {
//   return `${config.host}:${config.port}:${config.user}:${config.pass}`
// }

// export async function createTransport(config: EmailConfig) {
//   const nodemailer = await import('nodemailer')

//   // For port 587, use STARTTLS (secure: false + requireTLS)
//   // For port 465, use direct SSL (secure: true)
//   // Also force IPv4 to avoid IPv6 connection issues in sandboxed environments
//   const useStartTLS = config.port === 587

//   return nodemailer.default.createTransport({
//     host: config.host,
//     port: config.port,
//     secure: !useStartTLS && config.secure, // Only true for port 465
//     requireTLS: useStartTLS,               // Upgrade to TLS after connection (STARTTLS)
//     auth: {
//       user: config.user,
//       pass: config.pass,
//     },
//     tls: {
//       // Force IPv4 by resolving hostname to IPv4 address
//       family: 4,
//       rejectUnauthorized: false,
//     },
//     connectionTimeout: 15000,
//     greetingTimeout: 10000,
//     socketTimeout: 30000,
//   })
// }

// export async function getTransport(config: EmailConfig) {
//   const configKey = getTransportConfigKey(config)
//   if (cachedTransport && cachedConfigKey === configKey) {
//     return cachedTransport
//   }
//   const transport = await createTransport(config)
//   cachedTransport = transport
//   cachedConfigKey = configKey
//   return transport
// }

// export async function sendEmail({
//   to,
//   subject,
//   html,
// }: {
//   to: string
//   subject: string
//   html: string
// }) {
//   const config = await getEmailConfig()
//   if (!config) {
//     throw new Error('Email configuration not found. Please configure SMTP settings.')
//   }

//   const transport = await getTransport(config)

//   const result = await transport.sendMail({
//     from: `"${config.fromName}" <${config.fromEmail}>`,
//     to,
//     subject,
//     html,
//   })

//   return result
// }

// export async function getLibraryName(): Promise<string> {
//   const setting = await db.setting.findUnique({ where: { key: 'libraryName' } })
//   return setting?.value || 'Ishika Digital Library'
// }

// function formatDate(date: Date | string): string {
//   return new Date(date).toLocaleDateString('en-IN', {
//     year: 'numeric',
//     month: 'long',
//     day: 'numeric',
//   })
// }

// function formatCurrency(amount: number): string {
//   return new Intl.NumberFormat('en-IN', {
//     style: 'currency',
//     currency: 'INR',
//   }).format(amount)
// }

// function emailHeader(libraryName: string): string {
//   return `
//     <div style="background: linear-gradient(135deg, #059669, #10b981, #34d399); padding: 32px 24px; text-align: center; border-radius: 12px 12px 0 0;">
//       <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700; letter-spacing: 0.5px;">${libraryName}</h1>
//     </div>
//   `
// }

// function emailFooter(libraryName: string): string {
//   return `
//     <div style="background: #f0fdf4; padding: 20px 24px; text-align: center; border-radius: 0 0 12px 12px; border-top: 1px solid #d1fae5;">
//       <p style="margin: 0; color: #065f46; font-size: 13px;">&copy; ${new Date().getFullYear()} ${libraryName}. All rights reserved.</p>
//       <p style="margin: 4px 0 0; color: #047857; font-size: 12px;">This is an automated message, please do not reply.</p>
//     </div>
//   `
// }

// function emailWrapper(content: string, libraryName: string): string {
//   return `
//     <!DOCTYPE html>
//     <html>
//     <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
//     <body style="margin: 0; padding: 0; background-color: #f5f5f5; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
//       <div style="max-width: 600px; margin: 24px auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08);">
//         ${emailHeader(libraryName)}
//         <div style="padding: 28px 24px;">
//           ${content}
//         </div>
//         ${emailFooter(libraryName)}
//       </div>
//     </body>
//     </html>
//   `
// }

// function detailsTable(rows: { label: string; value: string }[]): string {
//   return `
//     <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
//       ${rows
//         .map(
//           (row, i) => `
//         <tr style="background: ${i % 2 === 0 ? '#f0fdf4' : '#ffffff'};">
//           <td style="padding: 10px 14px; font-weight: 600; color: #374151; border-bottom: 1px solid #e5e7eb; width: 40%;">${row.label}</td>
//           <td style="padding: 10px 14px; color: #1f2937; border-bottom: 1px solid #e5e7eb;">${row.value}</td>
//         </tr>
//       `
//         )
//         .join('')}
//     </table>
//   `
// }

// export async function sendWelcomeEmail(student: {
//   name: string
//   email?: string | null
//   mobile: string
//   seatNumber?: number | null
//   shift?: { shiftName: string; startTime: string; endTime: string } | null
//   totalFees: number
//   remainingAmount: number
//   joiningDate: Date | string
// }) {
//   if (!student.email) return

//   const libraryName = await getLibraryName()
//   const shiftInfo = student.shift
//     ? `${student.shift.shiftName} (${student.shift.startTime} - ${student.shift.endTime})`
//     : 'Not Assigned'

//   const content = `
//     <p style="margin: 0 0 16px; font-size: 18px; color: #1f2937;">Dear <strong>${student.name}</strong>,</p>
//     <p style="margin: 0 0 20px; color: #4b5563; line-height: 1.6;">
//       Welcome to <strong style="color: #059669;">${libraryName}</strong>! We are thrilled to have you as a member. Below are your enrollment details:
//     </p>
//     ${detailsTable([
//       { label: 'Student Name', value: student.name },
//       { label: 'Mobile Number', value: student.mobile },
//       { label: 'Seat Number', value: student.seatNumber?.toString() || 'Not Assigned' },
//       { label: 'Shift', value: shiftInfo },
//       { label: 'Joining Date', value: formatDate(student.joiningDate) },
//       { label: 'Total Fees', value: formatCurrency(student.totalFees) },
//       { label: 'Remaining Amount', value: formatCurrency(student.remainingAmount) },
//     ])}
//     <div style="background: #ecfdf5; border-left: 4px solid #059669; padding: 14px 18px; margin: 20px 0; border-radius: 0 8px 8px 0;">
//       <p style="margin: 0; color: #065f46; font-size: 14px;">
//         <strong>Important:</strong> Please ensure your fees are paid on time to avoid any interruption in library services.
//       </p>
//     </div>
//     <p style="margin: 0; color: #4b5563; line-height: 1.6;">
//       If you have any questions or need assistance, feel free to contact us. Happy studying! 📚
//     </p>
//   `

//   return sendEmail({
//     to: student.email,
//     subject: `Welcome to ${libraryName}! 🎉`,
//     html: emailWrapper(content, libraryName),
//   })
// }

// export async function sendPaymentConfirmationEmail(
//   student: {
//     name: string
//     email?: string | null
//     mobile: string
//   },
//   payment: {
//     amount: number
//     paymentDate: Date | string
//     paymentMonth: string
//     paymentMethod: string
//     receiptNumber?: string | null
//     remarks?: string | null
//   },
//   feesInfo: {
//     totalFees: number
//     amountPaid: number
//     remainingAmount: number
//   }
// ) {
//   if (!student.email) return

//   const libraryName = await getLibraryName()

//   const content = `
//     <p style="margin: 0 0 16px; font-size: 18px; color: #1f2937;">Dear <strong>${student.name}</strong>,</p>
//     <p style="margin: 0 0 20px; color: #4b5563; line-height: 1.6;">
//       Your payment has been received successfully. Here are the payment details:
//     </p>
//     <div style="background: #ecfdf5; border-radius: 10px; padding: 18px; margin: 16px 0; text-align: center;">
//       <p style="margin: 0; font-size: 14px; color: #065f46;">Amount Paid</p>
//       <p style="margin: 4px 0 0; font-size: 32px; font-weight: 700; color: #059669;">${formatCurrency(payment.amount)}</p>
//     </div>
//     ${detailsTable([
//       { label: 'Student Name', value: student.name },
//       { label: 'Mobile Number', value: student.mobile },
//       { label: 'Payment Month', value: payment.paymentMonth },
//       { label: 'Payment Date', value: formatDate(payment.paymentDate) },
//       { label: 'Payment Method', value: payment.paymentMethod },
//       ...(payment.receiptNumber ? [{ label: 'Receipt Number', value: payment.receiptNumber }] : []),
//       ...(payment.remarks ? [{ label: 'Remarks', value: payment.remarks }] : []),
//       { label: 'Total Fees', value: formatCurrency(feesInfo.totalFees) },
//       { label: 'Total Paid', value: formatCurrency(feesInfo.amountPaid) },
//       { label: 'Remaining Balance', value: formatCurrency(feesInfo.remainingAmount) },
//     ])}
//     <div style="background: #ecfdf5; border-left: 4px solid #059669; padding: 14px 18px; margin: 20px 0; border-radius: 0 8px 8px 0;">
//       <p style="margin: 0; color: #065f46; font-size: 14px;">
//         <strong>Thank you!</strong> Your payment has been recorded. Keep this email for your records.
//       </p>
//     </div>
//   `

//   return sendEmail({
//     to: student.email,
//     subject: `Payment Confirmation - ${libraryName} 💰`,
//     html: emailWrapper(content, libraryName),
//   })
// }

// export async function sendFeeStatusChangeEmail(
//   student: {
//     name: string
//     email?: string | null
//     mobile: string
//   },
//   oldStatus: string,
//   newStatus: string,
//   feesInfo: {
//     totalFees: number
//     amountPaid: number
//     remainingAmount: number
//   }
// ) {
//   if (!student.email) return

//   const libraryName = await getLibraryName()

//   const isNowPaid = newStatus === 'Paid' || newStatus === 'paid'
//   const statusColor = isNowPaid ? '#059669' : '#dc2626'
//   const statusBg = isNowPaid ? '#ecfdf5' : '#fef2f2'

//   const content = `
//     <p style="margin: 0 0 16px; font-size: 18px; color: #1f2937;">Dear <strong>${student.name}</strong>,</p>
//     <p style="margin: 0 0 20px; color: #4b5563; line-height: 1.6;">
//       This is to inform you that your fee status has been updated:
//     </p>
//     <div style="background: ${statusBg}; border-radius: 10px; padding: 18px; margin: 16px 0; text-align: center;">
//       <p style="margin: 0; font-size: 14px; color: #6b7280;">Fee Status Changed</p>
//       <p style="margin: 8px 0 0; font-size: 18px;">
//         <span style="color: #9ca3af; text-decoration: line-through;">${oldStatus}</span>
//         &rarr;
//         <span style="color: ${statusColor}; font-weight: 700;">${newStatus}</span>
//       </p>
//     </div>
//     ${detailsTable([
//       { label: 'Student Name', value: student.name },
//       { label: 'Mobile Number', value: student.mobile },
//       { label: 'Total Fees', value: formatCurrency(feesInfo.totalFees) },
//       { label: 'Amount Paid', value: formatCurrency(feesInfo.amountPaid) },
//       { label: 'Remaining Balance', value: formatCurrency(feesInfo.remainingAmount) },
//       { label: 'New Status', value: newStatus },
//     ])}
//     ${
//       !isNowPaid
//         ? `
//     <div style="background: #fef2f2; border-left: 4px solid #dc2626; padding: 14px 18px; margin: 20px 0; border-radius: 0 8px 8px 0;">
//       <p style="margin: 0; color: #991b1b; font-size: 14px;">
//         <strong>Notice:</strong> Your fees are outstanding. Please make the payment at the earliest to continue accessing library services.
//       </p>
//     </div>
//     `
//         : `
//     <div style="background: #ecfdf5; border-left: 4px solid #059669; padding: 14px 18px; margin: 20px 0; border-radius: 0 8px 8px 0;">
//       <p style="margin: 0; color: #065f46; font-size: 14px;">
//         <strong>Great!</strong> Your fees are now paid. Thank you for your timely payment!
//       </p>
//     </div>
//     `
//     }
//   `

//   return sendEmail({
//     to: student.email,
//     subject: `Fee Status Update - ${libraryName}`,
//     html: emailWrapper(content, libraryName),
//   })
// }

// export async function testEmailConfig(testEmail: string): Promise<{ success: boolean; message: string }> {
//   try {
//     const config = await getEmailConfig()
//     if (!config) {
//       return { success: false, message: 'Email configuration not found. Please configure SMTP settings first.' }
//     }

//     const libraryName = await getLibraryName()

//     const html = emailWrapper(
//       `
//         <p style="margin: 0 0 16px; font-size: 18px; color: #1f2937;">Hello! 👋</p>
//         <p style="margin: 0 0 20px; color: #4b5563; line-height: 1.6;">
//           This is a test email from <strong style="color: #059669;">${libraryName}</strong>. If you're seeing this, your email configuration is working correctly!
//         </p>
//         <div style="background: #ecfdf5; border-radius: 10px; padding: 18px; margin: 16px 0; text-align: center;">
//           <p style="margin: 0; font-size: 16px; color: #059669; font-weight: 600;">✅ Email Configuration Successful</p>
//           <p style="margin: 6px 0 0; font-size: 13px; color: #065f46;">Sent via ${config.host}:${config.port}</p>
//         </div>
//       `,
//       libraryName
//     )

//     await sendEmail({
//       to: testEmail,
//       subject: `Test Email - ${libraryName} ✅`,
//       html,
//     })

//     return { success: true, message: `Test email sent successfully to ${testEmail}` }
//   } catch (error: any) {
//     return { success: false, message: error.message || 'Failed to send test email' }
//   }
// }

// // Student details section for email templates
// function studentDetailsSection(student: {
//   name: string
//   email?: string | null
//   mobile: string
//   seatNumber?: number | null
//   shift?: { shiftName: string; startTime: string; endTime: string } | null
//   totalFees?: number
//   amountPaid?: number
//   remainingAmount?: number
//   feesStatus?: string
//   joiningDate?: Date | string
//   paidMonth?: string | null
//   address?: string | null
//   gender?: string | null
//   expiryDate?: Date | string | null
// }): string {
//   const shiftInfo = student.shift
//     ? `${student.shift.shiftName} (${student.shift.startTime} - ${student.shift.endTime})`
//     : 'Not Assigned'

//   const rows: { label: string; value: string }[] = [
//     { label: 'Student Name', value: student.name },
//     { label: 'Email', value: student.email || 'N/A' },
//     { label: 'Mobile', value: student.mobile },
//     { label: 'Seat Number', value: student.seatNumber?.toString() || 'Not Assigned' },
//     { label: 'Shift', value: shiftInfo },
//   ]

//   if (student.gender) {
//     rows.push({ label: 'Gender', value: student.gender })
//   }
//   if (student.address) {
//     rows.push({ label: 'Address', value: student.address })
//   }
//   if (student.totalFees !== undefined) {
//     rows.push({ label: 'Total Fees', value: formatCurrency(student.totalFees) })
//   }
//   if (student.amountPaid !== undefined) {
//     rows.push({ label: 'Amount Paid', value: formatCurrency(student.amountPaid) })
//   }
//   if (student.remainingAmount !== undefined) {
//     rows.push({ label: 'Due Amount', value: formatCurrency(student.remainingAmount) })
//   }
//   if (student.feesStatus) {
//     const statusColor = student.feesStatus === 'Paid' ? '#059669' : student.feesStatus === 'Unpaid' ? '#dc2626' : '#f59e0b'
//     rows.push({ label: 'Payment Status', value: `<span style="color:${statusColor};font-weight:700;">${student.feesStatus}</span>` })
//   }
//   if (student.paidMonth) {
//     rows.push({ label: 'Paid Month', value: student.paidMonth })
//   }
//   if (student.joiningDate) {
//     rows.push({ label: 'Joining Date', value: formatDate(student.joiningDate) })
//   }
//   if (student.expiryDate) {
//     rows.push({ label: 'Expiry Date', value: formatDate(student.expiryDate) })
//   }

//   return `
//     <div style="margin: 16px 0;">
//       <p style="margin: 0 0 8px; font-size: 14px; font-weight: 600; color: #374151;">📋 Your Details</p>
//       ${detailsTable(rows)}
//     </div>
//   `
// }

// function getTemplateSubject(templateType: string, libraryName: string, options: any): string {
//   switch (templateType) {
//     case 'fee_reminder':
//       return `Fee Reminder - ${libraryName} ⚠️`
//     case 'holiday':
//       return `Holiday Notice: ${options.holidayName || 'Holiday'} - ${libraryName} 🏖️`
//     case 'payment_due':
//       return `Payment Due Notice - ${libraryName} 💳`
//     case 'general_notice':
//       return `Important Notice - ${libraryName} 📢`
//     case 'custom':
//     default:
//       return options.subject || `Announcement - ${libraryName}`
//   }
// }

// function getTemplateContent(templateType: string, libraryName: string, options: any): string {
//   switch (templateType) {
//     case 'fee_reminder':
//       return `
//         <p style="margin: 0 0 16px; font-size: 18px; color: #1f2937;">Dear Student,</p>
//         <p style="margin: 0 0 20px; color: #4b5563; line-height: 1.6;">
//           This is a friendly reminder that your library fees are pending. Please clear your dues at the earliest to continue enjoying uninterrupted library services.
//         </p>
//         <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 14px 18px; margin: 20px 0; border-radius: 0 8px 8px 0;">
//           <p style="margin: 0; color: #92400e; font-size: 14px;">
//             <strong>⚠️ Action Required:</strong> Please visit the library or contact us to complete your payment.
//           </p>
//         </div>
//         ${options.customMessage ? `<p style="color: #4b5563; line-height: 1.6;">${options.customMessage}</p>` : ''}
//       `

//     case 'holiday':
//       return `
//         <p style="margin: 0 0 16px; font-size: 18px; color: #1f2937;">Dear Student,</p>
//         <p style="margin: 0 0 20px; color: #4b5563; line-height: 1.6;">
//           Please be informed that the library will remain closed on account of <strong style="color: #059669;">${options.holidayName || 'Holiday'}</strong>.
//         </p>
//         ${detailsTable([
//           ...(options.holidayName ? [{ label: 'Holiday', value: options.holidayName }] : []),
//           ...(options.holidayDate ? [{ label: 'Date', value: options.holidayDate }] : []),
//         ])}
//         ${options.holidayDescription ? `<p style="color: #4b5563; line-height: 1.6;">${options.holidayDescription}</p>` : ''}
//         <p style="color: #4b5563; line-height: 1.6;">We wish you a wonderful time! 🎉</p>
//       `

//     case 'payment_due':
//       return `
//         <p style="margin: 0 0 16px; font-size: 18px; color: #1f2937;">Dear Student,</p>
//         <p style="margin: 0 0 20px; color: #4b5563; line-height: 1.6;">
//           Your library fee payment is now due. Please arrange for the payment at your earliest convenience.
//         </p>
//         <div style="background: #fef2f2; border-left: 4px solid #dc2626; padding: 14px 18px; margin: 20px 0; border-radius: 0 8px 8px 0;">
//           <p style="margin: 0; color: #991b1b; font-size: 14px;">
//             <strong>⚠️ Payment Overdue:</strong> Kindly clear your dues to avoid disruption of library services.
//           </p>
//         </div>
//         ${options.customMessage ? `<p style="color: #4b5563; line-height: 1.6;">${options.customMessage}</p>` : ''}
//       `

//     case 'general_notice':
//       return `
//         <p style="margin: 0 0 16px; font-size: 18px; color: #1f2937;">Dear Student,</p>
//         <p style="margin: 0 0 20px; color: #4b5563; line-height: 1.6;">
//           This is an important notice from <strong style="color: #059669;">${libraryName}</strong>.
//         </p>
//         <div style="background: #eff6ff; border-left: 4px solid #3b82f6; padding: 14px 18px; margin: 20px 0; border-radius: 0 8px 8px 0;">
//           <p style="margin: 0; color: #1e40af; font-size: 14px;">
//             <strong>📢 Notice:</strong> ${options.customMessage || 'Please check with the library for more details.'}
//           </p>
//         </div>
//       `

//     case 'custom':
//     default:
//       return `
//         <p style="margin: 0 0 16px; font-size: 18px; color: #1f2937;">Dear Student,</p>
//         <p style="margin: 0 0 20px; color: #4b5563; line-height: 1.6;">
//           ${options.customMessage || 'This is a message from ' + libraryName + '.'}
//         </p>
//       `
//   }
// }

// export async function sendBulkAnnouncement(
//   students: {
//     name: string
//     email?: string | null
//     mobile: string
//     seatNumber?: number | null
//     shift?: { shiftName: string; startTime: string; endTime: string } | null
//     totalFees?: number
//     amountPaid?: number
//     remainingAmount?: number
//     feesStatus?: string
//     joiningDate?: Date | string
//     paidMonth?: string | null
//     address?: string | null
//     gender?: string | null
//     expiryDate?: Date | string | null
//   }[],
//   options: {
//     templateType: string
//     subject?: string
//     customMessage?: string
//     holidayName?: string
//     holidayDate?: string
//     holidayDescription?: string
//   }
// ): Promise<{ sent: number; failed: number }> {
//   const libraryName = await getLibraryName()
//   const subject = getTemplateSubject(options.templateType, libraryName, options)
//   const templateContent = getTemplateContent(options.templateType, libraryName, options)

//   let sent = 0
//   let failed = 0

//   for (const student of students) {
//     if (!student.email) {
//       failed++
//       continue
//     }

//     try {
//       // Build personalized content with student name
//       let personalizedContent = templateContent.replace('Dear Student', `Dear <strong>${student.name}</strong>`)

//       // Include student details section for ALL template types
//       const detailsHtml = studentDetailsSection(student)
//       if (['fee_reminder', 'payment_due'].includes(options.templateType)) {
//         // For fee-related templates, insert details before the action/warning box
//         const actionBoxIndex = personalizedContent.indexOf('<div style="background: #fef')
//         if (actionBoxIndex > -1) {
//           personalizedContent = personalizedContent.substring(0, actionBoxIndex) + detailsHtml + personalizedContent.substring(actionBoxIndex)
//         } else {
//           personalizedContent += detailsHtml
//         }
//       } else {
//         // For holiday, general, custom, and all other notices, append details
//         personalizedContent += detailsHtml
//       }

//       const html = emailWrapper(personalizedContent, libraryName)
//       await sendEmail({ to: student.email, subject, html })
//       sent++
//     } catch (error) {
//       console.error(`Failed to send email to ${student.email}:`, error)
//       failed++
//     }
//   }

//   return { sent, failed }
// }



import { db } from './db'

export interface EmailConfig {
  host: string
  port: number
  secure: boolean
  user: string
  pass: string
  fromName: string
  fromEmail: string
}

// Transport caching
let cachedTransport: any = null
let cachedConfigKey: string = ''

export async function getEmailConfig(): Promise<EmailConfig | null> {
  const settings = await db.setting.findMany({
    where: {
      key: {
        in: ['smtpHost', 'smtpPort', 'smtpSecure', 'smtpUser', 'smtpPass', 'emailFromName', 'emailFromAddress'],
      },
    },
  })

  const getSetting = (key: string) => settings.find((s) => s.key === key)?.value

  const host = getSetting('smtpHost')
  const port = getSetting('smtpPort')
  const secure = getSetting('smtpSecure')
  const user = getSetting('smtpUser')
  const pass = getSetting('smtpPass')
  const fromName = getSetting('emailFromName')
  const fromEmail = getSetting('emailFromAddress')

  if (!host || !port || !user || !pass) return null

  return {
    host,
    port: parseInt(port, 10),
    secure: secure === 'true' || secure === '1',
    user,
    pass,
    fromName: fromName || 'Ishika Digital Library',
    fromEmail: fromEmail || user,
  }
}

function getTransportConfigKey(config: EmailConfig): string {
  return `${config.host}:${config.port}:${config.user}:${config.pass}`
}

export async function createTransport(config: EmailConfig) {
  const nodemailer = await import('nodemailer')
  const useStartTLS = config.port === 587

  return nodemailer.default.createTransport({
    host: config.host,
    port: config.port,
    secure: !useStartTLS && config.secure,
    requireTLS: useStartTLS,
    auth: {
      user: config.user,
      pass: config.pass,
    },
    tls: {
      family: 4,
      rejectUnauthorized: false,
    },
    connectionTimeout: 15000,
    greetingTimeout: 10000,
    socketTimeout: 30000,
  })
}

export async function getTransport(config: EmailConfig) {
  const configKey = getTransportConfigKey(config)
  if (cachedTransport && cachedConfigKey === configKey) {
    return cachedTransport
  }
  const transport = await createTransport(config)
  cachedTransport = transport
  cachedConfigKey = configKey
  return transport
}

export async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string
  subject: string
  html: string
}) {
  const config = await getEmailConfig()
  if (!config) {
    throw new Error('Email configuration not found. Please configure SMTP settings.')
  }
  const transport = await getTransport(config)
  const result = await transport.sendMail({
    from: `"${config.fromName}" <${config.fromEmail}>`,
    to,
    subject,
    html,
  })
  return result
}

export async function getLibraryName(): Promise<string> {
  const setting = await db.setting.findUnique({ where: { key: 'libraryName' } })
  return setting?.value || 'Ishika Digital Library'
}

function formatDate(date: Date | string | null | undefined): string {
  if (!date) return 'N/A'
  return new Date(date).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(amount)
}

function emailHeader(libraryName: string): string {
  return `
    <div style="background: linear-gradient(135deg, #059669, #10b981, #34d399); padding: 32px 24px; text-align: center; border-radius: 12px 12px 0 0;">
      <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700; letter-spacing: 0.5px;">${libraryName}</h1>
    </div>
  `
}

function emailFooter(libraryName: string): string {
  return `
    <div style="background: #f0fdf4; padding: 20px 24px; text-align: center; border-radius: 0 0 12px 12px; border-top: 1px solid #d1fae5;">
      <p style="margin: 0; color: #065f46; font-size: 13px;">&copy; ${new Date().getFullYear()} ${libraryName}. All rights reserved.</p>
      <p style="margin: 4px 0 0; color: #047857; font-size: 12px;">This is an automated message, please do not reply.</p>
    </div>
  `
}

function emailWrapper(content: string, libraryName: string): string {
  return `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
    <body style="margin: 0; padding: 0; background-color: #f5f5f5; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
      <div style="max-width: 600px; margin: 24px auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08);">
        ${emailHeader(libraryName)}
        <div style="padding: 28px 24px;">
          ${content}
        </div>
        ${emailFooter(libraryName)}
      </div>
    </body>
    </html>
  `
}

function detailsTable(rows: { label: string; value: string }[]): string {
  return `
    <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
      ${rows
        .map(
          (row, i) => `
        <tr style="background: ${i % 2 === 0 ? '#f0fdf4' : '#ffffff'};">
          <td style="padding: 10px 14px; font-weight: 600; color: #374151; border-bottom: 1px solid #e5e7eb; width: 40%;">${row.label}</td>
          <td style="padding: 10px 14px; color: #1f2937; border-bottom: 1px solid #e5e7eb;">${row.value}</td>
        </tr>
      `
        )
        .join('')}
    </table>
  `
}

// Full student info interface used in ALL email templates
interface FullStudentInfo {
  name: string
  email?: string | null
  mobile: string
  seatNumber?: number | null
  shift?: { shiftName: string; startTime: string; endTime: string } | null
  totalFees?: number
  amountPaid?: number
  remainingAmount?: number
  feesStatus?: string
  joiningDate?: Date | string | null
  paidMonth?: string | null
  address?: string | null
  gender?: string | null
  expiryDate?: Date | string | null
  aadhaarNumber?: string | null
  isActive?: boolean
}

function fullStudentDetailsTable(student: FullStudentInfo): string {
  const shiftInfo = student.shift
    ? `${student.shift.shiftName} (${student.shift.startTime} - ${student.shift.endTime})`
    : 'Not Assigned'

  const rows: { label: string; value: string }[] = [
    { label: 'Student Name', value: student.name },
    { label: 'Email', value: student.email || 'N/A' },
    { label: 'Mobile Number', value: student.mobile },
    { label: 'Seat Number', value: student.seatNumber?.toString() || 'Not Assigned' },
    { label: 'Shift', value: shiftInfo },
  ]

  if (student.gender) {
    rows.push({ label: 'Gender', value: student.gender })
  }
  if (student.address) {
    rows.push({ label: 'Address', value: student.address })
  }
  if (student.aadhaarNumber) {
    rows.push({ label: 'Aadhaar Number', value: student.aadhaarNumber })
  }
  if (student.totalFees !== undefined) {
    rows.push({ label: 'Total Fees', value: formatCurrency(student.totalFees) })
  }
  if (student.amountPaid !== undefined) {
    rows.push({ label: 'Amount Paid', value: formatCurrency(student.amountPaid) })
  }
  if (student.remainingAmount !== undefined) {
    rows.push({ label: 'Due Amount', value: formatCurrency(student.remainingAmount) })
  }
  if (student.feesStatus) {
    const statusColor = student.feesStatus === 'Paid' ? '#059669' : student.feesStatus === 'Unpaid' ? '#dc2626' : '#f59e0b'
    rows.push({ label: 'Payment Status', value: `<span style="color:${statusColor};font-weight:700;">${student.feesStatus}</span>` })
  }
  if (student.paidMonth) {
    rows.push({ label: 'Paid Month', value: student.paidMonth })
  }
  if (student.joiningDate) {
    rows.push({ label: 'Joining Date', value: formatDate(student.joiningDate) })
  }
  if (student.expiryDate) {
    rows.push({ label: 'Expiry Date', value: formatDate(student.expiryDate) })
  }
  if (student.isActive !== undefined) {
    const activeColor = student.isActive ? '#059669' : '#dc2626'
    const activeText = student.isActive ? 'Active' : 'Inactive'
    rows.push({ label: 'Account Status', value: `<span style="color:${activeColor};font-weight:700;">${activeText}</span>` })
  }

  return `
    <div style="margin: 16px 0;">
      <p style="margin: 0 0 8px; font-size: 14px; font-weight: 600; color: #374151;">📋 Complete Student Details</p>
      ${detailsTable(rows)}
    </div>
  `
}

// 1. WELCOME EMAIL - sent when new student enrolls
export async function sendWelcomeEmail(student: FullStudentInfo) {
  if (!student.email) return
  const libraryName = await getLibraryName()

  const content = `
    <p style="margin: 0 0 16px; font-size: 18px; color: #1f2937;">Dear <strong>${student.name}</strong>,</p>
    <p style="margin: 0 0 20px; color: #4b5563; line-height: 1.6;">
      Welcome to <strong style="color: #059669;">${libraryName}</strong>! We are thrilled to have you as a member. Below are your complete enrollment details:
    </p>
    ${fullStudentDetailsTable(student)}
    <div style="background: #ecfdf5; border-left: 4px solid #059669; padding: 14px 18px; margin: 20px 0; border-radius: 0 8px 8px 0;">
      <p style="margin: 0; color: #065f46; font-size: 14px;">
        <strong>Important:</strong> Please ensure your fees are paid on time to avoid any interruption in library services.
      </p>
    </div>
    <p style="margin: 0; color: #4b5563; line-height: 1.6;">
      If you have any questions or need assistance, feel free to contact us. Happy studying! 📚
    </p>
  `

  return sendEmail({
    to: student.email,
    subject: `Welcome to ${libraryName}! - Enrollment Confirmed 🎉`,
    html: emailWrapper(content, libraryName),
  })
}

// 2. PAYMENT CONFIRMATION EMAIL - sent when payment is recorded
export async function sendPaymentConfirmationEmail(
  student: FullStudentInfo,
  payment: {
    amount: number
    paymentDate: Date | string
    paymentMonth: string
    paymentMethod: string
    receiptNumber?: string | null
    remarks?: string | null
  },
  feesInfo: {
    totalFees: number
    amountPaid: number
    remainingAmount: number
  }
) {
  if (!student.email) return
  const libraryName = await getLibraryName()

  const content = `
    <p style="margin: 0 0 16px; font-size: 18px; color: #1f2937;">Dear <strong>${student.name}</strong>,</p>
    <p style="margin: 0 0 20px; color: #4b5563; line-height: 1.6;">
      Your payment has been received successfully. Here are the payment details:
    </p>
    <div style="background: #ecfdf5; border-radius: 10px; padding: 18px; margin: 16px 0; text-align: center;">
      <p style="margin: 0; font-size: 14px; color: #065f46;">Amount Paid</p>
      <p style="margin: 4px 0 0; font-size: 32px; font-weight: 700; color: #059669;">${formatCurrency(payment.amount)}</p>
    </div>
    <div style="margin: 16px 0;">
      <p style="margin: 0 0 8px; font-size: 14px; font-weight: 600; color: #374151;">💳 Payment Details</p>
      ${detailsTable([
        { label: 'Payment Month', value: payment.paymentMonth },
        { label: 'Payment Date', value: formatDate(payment.paymentDate) },
        { label: 'Payment Method', value: payment.paymentMethod },
        ...(payment.receiptNumber ? [{ label: 'Receipt Number', value: payment.receiptNumber }] : []),
        ...(payment.remarks ? [{ label: 'Remarks', value: payment.remarks }] : []),
        { label: 'Total Fees', value: formatCurrency(feesInfo.totalFees) },
        { label: 'Total Paid', value: formatCurrency(feesInfo.amountPaid) },
        { label: 'Remaining Balance', value: formatCurrency(feesInfo.remainingAmount) },
      ])}
    </div>
    ${fullStudentDetailsTable(student)}
    <div style="background: #ecfdf5; border-left: 4px solid #059669; padding: 14px 18px; margin: 20px 0; border-radius: 0 8px 8px 0;">
      <p style="margin: 0; color: #065f46; font-size: 14px;">
        <strong>Thank you!</strong> Your payment has been recorded. Keep this email for your records.
      </p>
    </div>
  `

  return sendEmail({
    to: student.email,
    subject: `Payment Confirmation - ${libraryName} 💰`,
    html: emailWrapper(content, libraryName),
  })
}

// 3. FEE STATUS CHANGE EMAIL - sent when fee status changes
export async function sendFeeStatusChangeEmail(
  student: FullStudentInfo,
  oldStatus: string,
  newStatus: string,
  feesInfo: {
    totalFees: number
    amountPaid: number
    remainingAmount: number
  }
) {
  if (!student.email) return
  const libraryName = await getLibraryName()
  const isNowPaid = newStatus === 'Paid' || newStatus === 'paid'
  const statusColor = isNowPaid ? '#059669' : '#dc2626'
  const statusBg = isNowPaid ? '#ecfdf5' : '#fef2f2'

  const content = `
    <p style="margin: 0 0 16px; font-size: 18px; color: #1f2937;">Dear <strong>${student.name}</strong>,</p>
    <p style="margin: 0 0 20px; color: #4b5563; line-height: 1.6;">
      This is to inform you that your fee status has been updated:
    </p>
    <div style="background: ${statusBg}; border-radius: 10px; padding: 18px; margin: 16px 0; text-align: center;">
      <p style="margin: 0; font-size: 14px; color: #6b7280;">Fee Status Changed</p>
      <p style="margin: 8px 0 0; font-size: 18px;">
        <span style="color: #9ca3af; text-decoration: line-through;">${oldStatus}</span>
        &rarr;
        <span style="color: ${statusColor}; font-weight: 700;">${newStatus}</span>
      </p>
    </div>
    ${fullStudentDetailsTable(student)}
    ${
      !isNowPaid
        ? `
    <div style="background: #fef2f2; border-left: 4px solid #dc2626; padding: 14px 18px; margin: 20px 0; border-radius: 0 8px 8px 0;">
      <p style="margin: 0; color: #991b1b; font-size: 14px;">
        <strong>Notice:</strong> Your fees are outstanding. Please make the payment at the earliest to continue accessing library services.
      </p>
    </div>
    `
        : `
    <div style="background: #ecfdf5; border-left: 4px solid #059669; padding: 14px 18px; margin: 20px 0; border-radius: 0 8px 8px 0;">
      <p style="margin: 0; color: #065f46; font-size: 14px;">
        <strong>Great!</strong> Your fees are now paid. Thank you for your timely payment!
      </p>
    </div>
    `
    }
  `

  return sendEmail({
    to: student.email,
    subject: `Fee Status Update - ${libraryName}`,
    html: emailWrapper(content, libraryName),
  })
}

// 4. ACTIVATION STATUS CHANGE EMAIL - sent when account activated/deactivated
export async function sendActivationStatusChangeEmail(
  student: FullStudentInfo,
  oldStatus: boolean,
  newStatus: boolean
) {
  if (!student.email) return
  const libraryName = await getLibraryName()
  const isActivated = newStatus
  const statusColor = isActivated ? '#059669' : '#dc2626'
  const statusBg = isActivated ? '#ecfdf5' : '#fef2f2'
  const statusText = isActivated ? 'Activated' : 'Deactivated'
  const statusEmoji = isActivated ? '✅' : '⚠️'

  const content = `
    <p style="margin: 0 0 16px; font-size: 18px; color: #1f2937;">Dear <strong>${student.name}</strong>,</p>
    <p style="margin: 0 0 20px; color: #4b5563; line-height: 1.6;">
      This is to inform you that your library account status has been updated:
    </p>
    <div style="background: ${statusBg}; border-radius: 10px; padding: 18px; margin: 16px 0; text-align: center;">
      <p style="margin: 0; font-size: 14px; color: #6b7280;">Account Status Changed</p>
      <p style="margin: 8px 0 0; font-size: 18px;">
        <span style="color: #9ca3af; text-decoration: line-through;">${oldStatus ? 'Active' : 'Inactive'}</span>
        &rarr;
        <span style="color: ${statusColor}; font-weight: 700;">${statusText}</span>
      </p>
    </div>
    ${fullStudentDetailsTable(student)}
    ${
      isActivated
        ? `
    <div style="background: #ecfdf5; border-left: 4px solid #059669; padding: 14px 18px; margin: 20px 0; border-radius: 0 8px 8px 0;">
      <p style="margin: 0; color: #065f46; font-size: 14px;">
        <strong>✅ Welcome Back!</strong> Your library account has been activated. You can now access all library services including your seat and shift.
      </p>
    </div>
    `
        : `
    <div style="background: #fef2f2; border-left: 4px solid #dc2626; padding: 14px 18px; margin: 20px 0; border-radius: 0 8px 8px 0;">
      <p style="margin: 0; color: #991b1b; font-size: 14px;">
        <strong>⚠️ Account Deactivated:</strong> Your library account has been deactivated. You will no longer have access to library services. Please contact the library administration for more information.
      </p>
    </div>
    `
    }
    <p style="margin: 0; color: #4b5563; line-height: 1.6;">
      If you have any questions or believe this was done in error, please reach out to us at the library.
    </p>
  `

  return sendEmail({
    to: student.email,
    subject: `Account ${statusText} - ${libraryName} ${statusEmoji}`,
    html: emailWrapper(content, libraryName),
  })
}

// TEST EMAIL
export async function testEmailConfig(testEmail: string): Promise<{ success: boolean; message: string }> {
  try {
    const config = await getEmailConfig()
    if (!config) {
      return { success: false, message: 'Email configuration not found. Please configure SMTP settings first.' }
    }
    const libraryName = await getLibraryName()

    const html = emailWrapper(
      `
        <p style="margin: 0 0 16px; font-size: 18px; color: #1f2937;">Hello! 👋</p>
        <p style="margin: 0 0 20px; color: #4b5563; line-height: 1.6;">
          This is a test email from <strong style="color: #059669;">${libraryName}</strong>. If you're seeing this, your email configuration is working correctly!
        </p>
        <div style="background: #ecfdf5; border-radius: 10px; padding: 18px; margin: 16px 0; text-align: center;">
          <p style="margin: 0; font-size: 16px; color: #059669; font-weight: 600;">✅ Email Configuration Successful</p>
          <p style="margin: 6px 0 0; font-size: 13px; color: #065f46;">Sent via ${config.host}:${config.port}</p>
        </div>
      `,
      libraryName
    )

    await sendEmail({ to: testEmail, subject: `Test Email - ${libraryName} ✅`, html })
    return { success: true, message: `Test email sent successfully to ${testEmail}` }
  } catch (error: any) {
    return { success: false, message: error.message || 'Failed to send test email' }
  }
}

// BULK ANNOUNCEMENT
function studentDetailsSection(student: FullStudentInfo): string {
  return fullStudentDetailsTable(student)
}

function getTemplateSubject(templateType: string, libraryName: string, options: any): string {
  switch (templateType) {
    case 'fee_reminder':
      return `Fee Reminder - ${libraryName} ⚠️`
    case 'holiday':
      return `Holiday Notice: ${options.holidayName || 'Holiday'} - ${libraryName} 🏖️`
    case 'payment_due':
      return `Payment Due Notice - ${libraryName} 💳`
    case 'general_notice':
      return `Important Notice - ${libraryName} 📢`
    case 'custom':
    default:
      return options.subject || `Announcement - ${libraryName}`
  }
}

function getTemplateContent(templateType: string, libraryName: string, options: any): string {
  switch (templateType) {
    case 'fee_reminder':
      return `
        <p style="margin: 0 0 16px; font-size: 18px; color: #1f2937;">Dear Student,</p>
        <p style="margin: 0 0 20px; color: #4b5563; line-height: 1.6;">
          This is a friendly reminder that your library fees are pending. Please clear your dues at the earliest.
        </p>
        <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 14px 18px; margin: 20px 0; border-radius: 0 8px 8px 0;">
          <p style="margin: 0; color: #92400e; font-size: 14px;">
            <strong>⚠️ Action Required:</strong> Please visit the library or contact us to complete your payment.
          </p>
        </div>
        ${options.customMessage ? `<p style="color: #4b5563; line-height: 1.6;">${options.customMessage}</p>` : ''}
      `
    case 'holiday':
      return `
        <p style="margin: 0 0 16px; font-size: 18px; color: #1f2937;">Dear Student,</p>
        <p style="margin: 0 0 20px; color: #4b5563; line-height: 1.6;">
          The library will remain closed on account of <strong style="color: #059669;">${options.holidayName || 'Holiday'}</strong>.
        </p>
        ${detailsTable([
          ...(options.holidayName ? [{ label: 'Holiday', value: options.holidayName }] : []),
          ...(options.holidayDate ? [{ label: 'Date', value: options.holidayDate }] : []),
        ])}
        ${options.holidayDescription ? `<p style="color: #4b5563; line-height: 1.6;">${options.holidayDescription}</p>` : ''}
        <p style="color: #4b5563; line-height: 1.6;">We wish you a wonderful time! 🎉</p>
      `
    case 'payment_due':
      return `
        <p style="margin: 0 0 16px; font-size: 18px; color: #1f2937;">Dear Student,</p>
        <p style="margin: 0 0 20px; color: #4b5563; line-height: 1.6;">
          Your library fee payment is now due. Please arrange for the payment at your earliest convenience.
        </p>
        <div style="background: #fef2f2; border-left: 4px solid #dc2626; padding: 14px 18px; margin: 20px 0; border-radius: 0 8px 8px 0;">
          <p style="margin: 0; color: #991b1b; font-size: 14px;">
            <strong>⚠️ Payment Overdue:</strong> Kindly clear your dues to avoid disruption of library services.
          </p>
        </div>
        ${options.customMessage ? `<p style="color: #4b5563; line-height: 1.6;">${options.customMessage}</p>` : ''}
      `
    case 'general_notice':
      return `
        <p style="margin: 0 0 16px; font-size: 18px; color: #1f2937;">Dear Student,</p>
        <p style="margin: 0 0 20px; color: #4b5563; line-height: 1.6;">
          This is an important notice from <strong style="color: #059669;">${libraryName}</strong>.
        </p>
        <div style="background: #eff6ff; border-left: 4px solid #3b82f6; padding: 14px 18px; margin: 20px 0; border-radius: 0 8px 8px 0;">
          <p style="margin: 0; color: #1e40af; font-size: 14px;">
            <strong>📢 Notice:</strong> ${options.customMessage || 'Please check with the library for more details.'}
          </p>
        </div>
      `
    case 'custom':
    default:
      return `
        <p style="margin: 0 0 16px; font-size: 18px; color: #1f2937;">Dear Student,</p>
        <p style="margin: 0 0 20px; color: #4b5563; line-height: 1.6;">
          ${options.customMessage || 'This is a message from ' + libraryName + '.'}
        </p>
      `
  }
}

export async function sendBulkAnnouncement(
  students: FullStudentInfo[],
  options: {
    templateType: string
    subject?: string
    customMessage?: string
    holidayName?: string
    holidayDate?: string
    holidayDescription?: string
  }
): Promise<{ sent: number; failed: number }> {
  const libraryName = await getLibraryName()
  const subject = getTemplateSubject(options.templateType, libraryName, options)
  const templateContent = getTemplateContent(options.templateType, libraryName, options)
  let sent = 0
  let failed = 0

  for (const student of students) {
    if (!student.email) { failed++; continue }
    try {
      let personalizedContent = templateContent.replace('Dear Student', `Dear <strong>${student.name}</strong>`)
      const detailsHtml = studentDetailsSection(student)
      if (['fee_reminder', 'payment_due'].includes(options.templateType)) {
        const actionBoxIndex = personalizedContent.indexOf('<div style="background: #fef')
        if (actionBoxIndex > -1) {
          personalizedContent = personalizedContent.substring(0, actionBoxIndex) + detailsHtml + personalizedContent.substring(actionBoxIndex)
        } else {
          personalizedContent += detailsHtml
        }
      } else {
        personalizedContent += detailsHtml
      }
      const html = emailWrapper(personalizedContent, libraryName)
      await sendEmail({ to: student.email, subject, html })
      sent++
    } catch (error) {
      console.error(`Failed to send email to ${student.email}:`, error)
      failed++
    }
  }
  return { sent, failed }
}