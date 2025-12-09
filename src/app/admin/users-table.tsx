'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { formatDateTime, ROLE_LABELS, type UserRole } from '@/lib/utils'
import { User } from '@/types/database'
import { Save, X } from 'lucide-react'

interface UsersTableProps {
  initialUsers: User[]
}

export function UsersTable({ initialUsers }: UsersTableProps) {
  const router = useRouter()
  const [users, setUsers] = useState<User[]>(initialUsers)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingRole, setEditingRole] = useState<UserRole>('marketing')
  const [isUpdating, setIsUpdating] = useState(false)
  const supabase = createClient()

  const handleEdit = (user: User) => {
    setEditingId(user.id)
    setEditingRole(user.role)
  }

  const handleCancel = () => {
    setEditingId(null)
  }

  const handleSave = async (userId: string) => {
    setIsUpdating(true)

    const { error } = await (supabase as any)
      .from('users')
      .update({ role: editingRole, updated_at: new Date().toISOString() })
      .eq('id', userId)

    if (!error) {
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: editingRole } : u))
      )
      setEditingId(null)
      router.refresh()
    }

    setIsUpdating(false)
  }

  const getRoleBadgeColor = (role: UserRole) => {
    switch (role) {
      case 'admin':
        return 'bg-red-100 text-red-800'
      case 'sampling':
        return 'bg-blue-100 text-blue-800'
      default:
        return 'bg-green-100 text-green-800'
    }
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Role</TableHead>
          <TableHead>Created</TableHead>
          <TableHead>Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user) => (
          <TableRow key={user.id}>
            <TableCell className="font-medium">{user.full_name}</TableCell>
            <TableCell>{user.email}</TableCell>
            <TableCell>
              {editingId === user.id ? (
                <Select
                  value={editingRole}
                  onChange={(e) => setEditingRole(e.target.value as UserRole)}
                  className="w-32"
                >
                  <option value="marketing">Marketing</option>
                  <option value="sampling">Sampling</option>
                  <option value="admin">Admin</option>
                </Select>
              ) : (
                <Badge className={getRoleBadgeColor(user.role)}>
                  {ROLE_LABELS[user.role]}
                </Badge>
              )}
            </TableCell>
            <TableCell className="text-sm text-muted-foreground">
              {formatDateTime(user.created_at)}
            </TableCell>
            <TableCell>
              {editingId === user.id ? (
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSave(user.id)}
                    disabled={isUpdating}
                  >
                    <Save className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleCancel}
                    disabled={isUpdating}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleEdit(user)}
                >
                  Edit Role
                </Button>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
