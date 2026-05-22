'use client'

import { useState } from 'react'
import { StudentList } from './StudentList'
import { StudentForm } from './StudentForm'
import { StudentDetail } from './StudentDetail'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { api } from '@/lib/api'
import { toast } from 'sonner'

interface Shift {
  id: string
  shiftName: string
  startTime: string
  endTime: string
  totalSeats: number
  availableSeats: number
  isActive: boolean
}

interface Student {
  id: string
  name: string
  mobile: string
  seatNumber: number | null
  shiftId: string | null
  joiningDate: string
  paidMonth: string | null
  expiryDate: string | null
  address: string | null
  gender: string | null
  email: string | null
  profilePhoto: string | null
  aadhaarNumber: string | null
  feesStatus: string
  amountPaid: number
  remainingAmount: number
  totalFees: number
  notes: string | null
  isActive: boolean
  qrCode: string | null
  createdAt: string
  updatedAt: string
  shift: Shift | null
}

export function StudentsPage() {
  const [formOpen, setFormOpen] = useState(false)
  const [detailOpen, setDetailOpen] = useState(false)
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<Student | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  const handleAdd = () => {
    setSelectedStudent(null)
    setFormOpen(true)
  }

  const handleEdit = (student: Student) => {
    setSelectedStudent(student)
    setFormOpen(true)
    setDetailOpen(false)
  }

  const handleView = (student: Student) => {
    setSelectedStudent(student)
    setDetailOpen(true)
  }

  const handleDelete = (student: Student) => {
    setDeleteConfirm(student)
  }

  const confirmDelete = async () => {
    if (!deleteConfirm) return
    try {
      await api.delete(`/students/${deleteConfirm.id}`)
      toast.success('Student deleted successfully')
      setRefreshKey((k) => k + 1)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to delete student'
      toast.error(message)
    } finally {
      setDeleteConfirm(null)
    }
  }

  const handleSaved = () => {
    setFormOpen(false)
    setSelectedStudent(null)
    setRefreshKey((k) => k + 1)
  }

  const handleFormClose = () => {
    setFormOpen(false)
    setSelectedStudent(null)
  }

  const handleDetailClose = () => {
    setDetailOpen(false)
    setSelectedStudent(null)
  }

  return (
    <>
      <StudentList
        onEdit={handleEdit}
        onView={handleView}
        onDelete={handleDelete}
        onAdd={handleAdd}
        refreshKey={refreshKey}
      />

      <StudentForm
        open={formOpen}
        onClose={handleFormClose}
        student={selectedStudent}
        onSaved={handleSaved}
      />

      <StudentDetail
        open={detailOpen}
        onClose={handleDetailClose}
        student={selectedStudent}
        onEdit={handleEdit}
        onDelete={(student) => {
          setDetailOpen(false)
          handleDelete(student)
        }}
      />

      <AlertDialog open={!!deleteConfirm} onOpenChange={(open) => !open && setDeleteConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Student</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete <strong>{deleteConfirm?.name}</strong>?
              This will remove the student record along with all their payment and attendance
              history. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
