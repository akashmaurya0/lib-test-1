// import { NextRequest, NextResponse } from 'next/server'
// import { db } from '@/lib/db'
// import { getAuthUser } from '@/lib/auth'
// import { shiftsConflict } from '../route'

// export async function GET(
//   request: NextRequest,
//   { params }: { params: Promise<{ id: string }> }
// ) {
//   try {
//     const admin = await getAuthUser(request)
//     if (!admin) {
//       return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
//     }

//     const { id } = await params
//     const student = await db.student.findUnique({
//       where: { id },
//       include: {
//         shift: true,
//         payments: { orderBy: { paymentDate: 'desc' } },
//         attendances: {
//           orderBy: { date: 'desc' },
//           take: 30,
//         },
//       },
//     })

//     if (!student) {
//       return NextResponse.json({ error: 'Student not found' }, { status: 404 })
//     }

//     return NextResponse.json({ student })
//   } catch (error) {
//     console.error('Get student error:', error)
//     return NextResponse.json({ error: 'Failed to get student' }, { status: 500 })
//   }
// }

// export async function PUT(
//   request: NextRequest,
//   { params }: { params: Promise<{ id: string }> }
// ) {
//   try {
//     const admin = await getAuthUser(request)
//     if (!admin) {
//       return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
//     }

//     const { id } = await params
//     const body = await request.json()

//     // Get current student
//     const currentStudent = await db.student.findUnique({
//       where: { id },
//       include: { shift: true },
//     })

//     if (!currentStudent) {
//       return NextResponse.json({ error: 'Student not found' }, { status: 404 })
//     }

//     const {
//       name,
//       mobile,
//       shiftId,
//       seatNumber,
//       totalFees,
//       amountPaid,
//       gender,
//       email,
//       address,
//       aadhaarNumber,
//       joiningDate,
//       notes,
//       profilePhoto,
//     } = body

//     const newShiftId = shiftId !== undefined ? shiftId : currentStudent.shiftId
//     const newSeatNumber = seatNumber !== undefined ? seatNumber : currentStudent.seatNumber
//     const shiftChanged = shiftId !== undefined && shiftId !== currentStudent.shiftId

//     // If shiftId changed, update shift seat counts
//     if (shiftChanged) {
//       // Increment old shift availableSeats
//       if (currentStudent.shiftId) {
//         await db.shift.update({
//           where: { id: currentStudent.shiftId },
//           data: { availableSeats: { increment: 1 } },
//         })
//       }

//       // Decrement new shift availableSeats
//       if (newShiftId) {
//         const newShift = await db.shift.findUnique({ where: { id: newShiftId } })
//         if (!newShift) {
//           // Rollback old shift increment
//           if (currentStudent.shiftId) {
//             await db.shift.update({
//               where: { id: currentStudent.shiftId },
//               data: { availableSeats: { decrement: 1 } },
//             })
//           }
//           return NextResponse.json({ error: 'New shift not found' }, { status: 404 })
//         }
//         if (newShift.availableSeats <= 0) {
//           // Rollback old shift increment
//           if (currentStudent.shiftId) {
//             await db.shift.update({
//               where: { id: currentStudent.shiftId },
//               data: { availableSeats: { decrement: 1 } },
//             })
//           }
//           return NextResponse.json({ error: 'No seats available in new shift' }, { status: 400 })
//         }
//         await db.shift.update({
//           where: { id: newShiftId },
//           data: { availableSeats: { decrement: 1 } },
//         })
//       }
//     }

//     // Check for seat conflicts if seatNumber or shift changed (exclude self)
//     if (newSeatNumber && newShiftId) {
//       const newShift = await db.shift.findUnique({ where: { id: newShiftId } })
//       if (newShift) {
//         const studentsOnSeat = await db.student.findMany({
//           where: {
//             seatNumber: newSeatNumber,
//             isActive: true,
//             id: { not: id },
//           },
//           include: { shift: true },
//         })

//         const conflictingStudents = studentsOnSeat.filter((s) =>
//           shiftsConflict(newShift.shiftName, s.shift?.shiftName || '')
//         )

//         if (conflictingStudents.length > 0) {
//           // Rollback shift changes
//           if (shiftChanged) {
//             if (currentStudent.shiftId) {
//               await db.shift.update({
//                 where: { id: currentStudent.shiftId },
//                 data: { availableSeats: { decrement: 1 } },
//               })
//             }
//             if (newShiftId) {
//               await db.shift.update({
//                 where: { id: newShiftId },
//                 data: { availableSeats: { increment: 1 } },
//               })
//             }
//           }

//           return NextResponse.json(
//             {
//               error: `Seat conflict: ${conflictingStudents.map((s) => s.name).join(', ')} already assigned to this seat in a conflicting shift`,
//             },
//             { status: 409 }
//           )
//         }
//       }
//     }

//     // Calculate feesStatus and remainingAmount
//     const paidAmount = amountPaid !== undefined ? amountPaid : currentStudent.amountPaid
//     const totalAmount = totalFees !== undefined ? totalFees : currentStudent.totalFees
//     let feesStatus = 'Unpaid'
//     if (paidAmount >= totalAmount && totalAmount > 0) {
//       feesStatus = 'Paid'
//     } else if (paidAmount > 0 && paidAmount < totalAmount) {
//       feesStatus = 'Partial'
//     }
//     const remainingAmount = Math.max(0, totalAmount - paidAmount)

//     // Build update data
//     const updateData: Record<string, unknown> = {
//       feesStatus,
//       remainingAmount,
//     }

//     if (name !== undefined) updateData.name = name
//     if (mobile !== undefined) updateData.mobile = mobile
//     if (shiftId !== undefined) updateData.shiftId = shiftId || null
//     if (seatNumber !== undefined) updateData.seatNumber = seatNumber || null
//     if (totalFees !== undefined) updateData.totalFees = totalFees
//     if (amountPaid !== undefined) updateData.amountPaid = amountPaid
//     if (gender !== undefined) updateData.gender = gender || null
//     if (email !== undefined) updateData.email = email || null
//     if (address !== undefined) updateData.address = address || null
//     if (aadhaarNumber !== undefined) updateData.aadhaarNumber = aadhaarNumber || null
//     if (joiningDate !== undefined) updateData.joiningDate = new Date(joiningDate)
//     if (notes !== undefined) updateData.notes = notes || null
//     if (profilePhoto !== undefined) updateData.profilePhoto = profilePhoto || null

//     // Update QR code if name, mobile, shift, or seat changed
//     if (name !== undefined || mobile !== undefined || shiftId !== undefined || seatNumber !== undefined) {
//       const updatedShift = newShiftId
//         ? await db.shift.findUnique({ where: { id: newShiftId } })
//         : currentStudent.shift
//       updateData.qrCode = JSON.stringify({
//         name: name || currentStudent.name,
//         mobile: mobile || currentStudent.mobile,
//         shift: updatedShift?.shiftName || '',
//         seatNumber: newSeatNumber || null,
//       })
//     }

//     // Update student
//     const student = await db.student.update({
//       where: { id },
//       data: updateData,
//       include: { shift: true },
//     })

//     // Create ActivityLog
//     await db.activityLog.create({
//       data: {
//         adminId: admin.id,
//         studentId: student.id,
//         action: 'UPDATE',
//         module: 'Student',
//         details: `Student ${student.name} updated`,
//       },
//     })

//     return NextResponse.json({
//       message: 'Student updated successfully',
//       student,
//     })
//   } catch (error) {
//     console.error('Update student error:', error)
//     return NextResponse.json({ error: 'Failed to update student' }, { status: 500 })
//   }
// }

// export async function DELETE(
//   request: NextRequest,
//   { params }: { params: Promise<{ id: string }> }
// ) {
//   try {
//     const admin = await getAuthUser(request)
//     if (!admin) {
//       return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
//     }

//     const { id } = await params

//     const student = await db.student.findUnique({
//       where: { id },
//     })

//     if (!student) {
//       return NextResponse.json({ error: 'Student not found' }, { status: 404 })
//     }

//     // Soft delete
//     await db.student.update({
//       where: { id },
//       data: { isActive: false },
//     })

//     // Increment shift.availableSeats
//     if (student.shiftId) {
//       await db.shift.update({
//         where: { id: student.shiftId },
//         data: { availableSeats: { increment: 1 } },
//       })
//     }

//     // Create ActivityLog
//     await db.activityLog.create({
//       data: {
//         adminId: admin.id,
//         studentId: student.id,
//         action: 'DELETE',
//         module: 'Student',
//         details: `Student ${student.name} deactivated`,
//       },
//     })

//     return NextResponse.json({ message: 'Student deactivated successfully' })
//   } catch (error) {
//     console.error('Delete student error:', error)
//     return NextResponse.json({ error: 'Failed to delete student' }, { status: 500 })
//   }
// }
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { shiftsConflict } from '../route'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAuthUser(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const student = await db.student.findUnique({
      where: { id },
      include: {
        shift: true,
        payments: { orderBy: { paymentDate: 'desc' } },
        attendances: {
          orderBy: { date: 'desc' },
          take: 30,
        },
      },
    })

    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 })
    }

    return NextResponse.json({ student })
  } catch (error) {
    console.error('Get student error:', error)
    return NextResponse.json({ error: 'Failed to get student' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAuthUser(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()

    const currentStudent = await db.student.findUnique({
      where: { id },
      include: { shift: true },
    })

    if (!currentStudent) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 })
    }

    const {
      name, mobile, shiftId, seatNumber, totalFees, amountPaid,
      gender, email, address, aadhaarNumber, joiningDate, notes,
      profilePhoto, isActive, feesStatus: bodyFeesStatus, paidMonth, expiryDate,
    } = body

    const newShiftId = shiftId !== undefined ? shiftId : currentStudent.shiftId
    const newSeatNumber = seatNumber !== undefined ? seatNumber : currentStudent.seatNumber
    const shiftChanged = shiftId !== undefined && shiftId !== currentStudent.shiftId

    if (shiftChanged) {
      if (currentStudent.shiftId) {
        await db.shift.update({
          where: { id: currentStudent.shiftId },
          data: { availableSeats: { increment: 1 } },
        })
      }
      if (newShiftId) {
        const newShift = await db.shift.findUnique({ where: { id: newShiftId } })
        if (!newShift) {
          if (currentStudent.shiftId) {
            await db.shift.update({
              where: { id: currentStudent.shiftId },
              data: { availableSeats: { decrement: 1 } },
            })
          }
          return NextResponse.json({ error: 'New shift not found' }, { status: 404 })
        }
        if (newShift.availableSeats <= 0) {
          if (currentStudent.shiftId) {
            await db.shift.update({
              where: { id: currentStudent.shiftId },
              data: { availableSeats: { decrement: 1 } },
            })
          }
          return NextResponse.json({ error: 'No seats available in new shift' }, { status: 400 })
        }
        await db.shift.update({
          where: { id: newShiftId },
          data: { availableSeats: { decrement: 1 } },
        })
      }
    }

    if (newSeatNumber && newShiftId) {
      const newShift = await db.shift.findUnique({ where: { id: newShiftId } })
      if (newShift) {
        const studentsOnSeat = await db.student.findMany({
          where: { seatNumber: newSeatNumber, isActive: true, id: { not: id } },
          include: { shift: true },
        })
        const conflictingStudents = studentsOnSeat.filter((s) =>
          shiftsConflict(newShift.shiftName, s.shift?.shiftName || '')
        )
        if (conflictingStudents.length > 0) {
          if (shiftChanged) {
            if (currentStudent.shiftId) {
              await db.shift.update({ where: { id: currentStudent.shiftId }, data: { availableSeats: { decrement: 1 } } })
            }
            if (newShiftId) {
              await db.shift.update({ where: { id: newShiftId }, data: { availableSeats: { increment: 1 } } })
            }
          }
          return NextResponse.json(
            { error: `Seat conflict: ${conflictingStudents.map((s) => s.name).join(', ')} already assigned to this seat in a conflicting shift` },
            { status: 409 }
          )
        }
      }
    }

    const paidAmount = amountPaid !== undefined ? amountPaid : currentStudent.amountPaid
    const totalAmount = totalFees !== undefined ? totalFees : currentStudent.totalFees
    let feesStatus = 'Unpaid'
    if (paidAmount >= totalAmount && totalAmount > 0) {
      feesStatus = 'Paid'
    } else if (paidAmount > 0 && paidAmount < totalAmount) {
      feesStatus = 'Partial'
    }
    const remainingAmount = Math.max(0, totalAmount - paidAmount)

    const updateData: Record<string, unknown> = { feesStatus, remainingAmount }
    if (name !== undefined) updateData.name = name
    if (mobile !== undefined) updateData.mobile = mobile
    if (shiftId !== undefined) updateData.shiftId = shiftId || null
    if (seatNumber !== undefined) updateData.seatNumber = seatNumber || null
    if (totalFees !== undefined) updateData.totalFees = totalFees
    if (amountPaid !== undefined) updateData.amountPaid = amountPaid
    if (gender !== undefined) updateData.gender = gender || null
    if (email !== undefined) updateData.email = email || null
    if (address !== undefined) updateData.address = address || null
    if (aadhaarNumber !== undefined) updateData.aadhaarNumber = aadhaarNumber || null
    if (joiningDate !== undefined) updateData.joiningDate = new Date(joiningDate)
    if (notes !== undefined) updateData.notes = notes || null
    if (profilePhoto !== undefined) updateData.profilePhoto = profilePhoto || null
    if (isActive !== undefined) updateData.isActive = isActive
    if (paidMonth !== undefined) updateData.paidMonth = paidMonth || null
    if (expiryDate !== undefined) updateData.expiryDate = expiryDate ? new Date(expiryDate) : null

    if (name !== undefined || mobile !== undefined || shiftId !== undefined || seatNumber !== undefined) {
      const updatedShift = newShiftId
        ? await db.shift.findUnique({ where: { id: newShiftId } })
        : currentStudent.shift
      updateData.qrCode = JSON.stringify({
        name: name || currentStudent.name,
        mobile: mobile || currentStudent.mobile,
        shift: updatedShift?.shiftName || '',
        seatNumber: newSeatNumber || null,
      })
    }

    const student = await db.student.update({
      where: { id },
      data: updateData,
      include: { shift: true },
    })

    await db.activityLog.create({
      data: {
        adminId: admin.id,
        studentId: student.id,
        action: 'UPDATE',
        module: 'Student',
        details: `Student ${student.name} updated`,
      },
    })

    // AUTO-SEND EMAIL on FEE STATUS CHANGE with ALL student info
    const oldFeesStatus = currentStudent.feesStatus
    if (feesStatus !== oldFeesStatus) {
      ;(await import("@/lib/email")).sendFeeStatusChangeEmail(
        {
          name: student.name, email: student.email, mobile: student.mobile,
          seatNumber: student.seatNumber, shift: student.shift,
          totalFees: student.totalFees, amountPaid: student.amountPaid,
          remainingAmount: student.remainingAmount, feesStatus: student.feesStatus,
          joiningDate: student.joiningDate, paidMonth: student.paidMonth,
          address: student.address, gender: student.gender,
          expiryDate: student.expiryDate, aadhaarNumber: student.aadhaarNumber,
          isActive: student.isActive,
        },
        oldFeesStatus,
        feesStatus,
        { totalFees: student.totalFees, amountPaid: student.amountPaid, remainingAmount: student.remainingAmount }
      ).catch((err) => console.error('Failed to send fee status change email:', err))
      ;(await import("@/lib/whatsapp")).sendFeeStatusChangeWhatsApp(
        { name: student.name, mobile: student.mobile },
        oldFeesStatus, feesStatus,
        { totalFees: student.totalFees, amountPaid: student.amountPaid, remainingAmount: student.remainingAmount }
      ).catch((err) => console.error('Failed to send fee status change WhatsApp:', err))
    }

    // AUTO-SEND EMAIL on ACTIVATION STATUS CHANGE with ALL student info
    if (isActive !== undefined && isActive !== currentStudent.isActive) {
      ;(await import("@/lib/email")).sendActivationStatusChangeEmail(
        {
          name: student.name, email: student.email, mobile: student.mobile,
          seatNumber: student.seatNumber, shift: student.shift,
          totalFees: student.totalFees, amountPaid: student.amountPaid,
          remainingAmount: student.remainingAmount, feesStatus: student.feesStatus,
          joiningDate: student.joiningDate, paidMonth: student.paidMonth,
          address: student.address, gender: student.gender,
          expiryDate: student.expiryDate, aadhaarNumber: student.aadhaarNumber,
          isActive: student.isActive,
        },
        currentStudent.isActive,
        isActive
      ).catch((err) => console.error('Failed to send activation status change email:', err))
      ;(await import("@/lib/whatsapp")).sendActivationStatusChangeWhatsApp(
        {
          name: student.name, email: student.email, mobile: student.mobile,
          seatNumber: student.seatNumber, shift: student.shift,
          totalFees: student.totalFees, amountPaid: student.amountPaid,
          remainingAmount: student.remainingAmount, feesStatus: student.feesStatus,
          paidMonth: student.paidMonth, joiningDate: student.joiningDate,
          address: student.address, gender: student.gender,
          expiryDate: student.expiryDate, aadhaarNumber: student.aadhaarNumber,
          isActive: student.isActive,
        },
        currentStudent.isActive,
        isActive
      ).catch((err) => console.error('Failed to send activation status change WhatsApp:', err))
    }

    return NextResponse.json({ message: 'Student updated successfully', student })
  } catch (error) {
    console.error('Update student error:', error)
    return NextResponse.json({ error: 'Failed to update student' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAuthUser(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const student = await db.student.findUnique({ where: { id } })
    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 })
    }

    await db.activityLog.deleteMany({ where: { studentId: id } })
    await db.attendance.deleteMany({ where: { studentId: id } })
    await db.payment.deleteMany({ where: { studentId: id } })
    await db.student.delete({ where: { id } })

    if (student.shiftId) {
      await db.shift.update({
        where: { id: student.shiftId },
        data: { availableSeats: { increment: 1 } },
      })
    }

    await db.activityLog.create({
      data: {
        adminId: admin.id,
        action: 'DELETE',
        module: 'Student',
        details: `Student ${student.name} permanently deleted with all records`,
      },
    })

    return NextResponse.json({ message: 'Student deleted permanently with all records' })
  } catch (error) {
    console.error('Delete student error:', error)
    return NextResponse.json({ error: 'Failed to delete student' }, { status: 500 })
  }
}