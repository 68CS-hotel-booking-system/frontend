import { http } from '@/shared/api/http'
import type { CreateUserFormValues } from '../model/create-user-form-schema'

export function createAdminUser(values: CreateUserFormValues, signal?: AbortSignal) {
  return http.request('/admin/users', {
    method: 'POST', signal, schema: adminUserSchema,
    body: { fullName: values.fullName, email: values.email, phone: values.phone, roles: [values.role] },
  })
}
import {
  adminUserPageSchema, adminUserSchema, rolesSchema, userRolesSchema,
  verificationRequestSchema, type AdminUsersQuery, type UpdateUserStatusRequest,
} from './user-contracts'

export function listAdminUsers(query: AdminUsersQuery, signal?: AbortSignal) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') params.set(key, String(value))
  }
  return http.request('/admin/users?' + params.toString(), {
    schema: adminUserPageSchema, signal,
  })
}

/** Load every owner page so hotel selectors do not silently omit owners after the first 100. */
export async function listHotelOwners(signal?: AbortSignal) {
  const query = { role: 'HOTEL_OWNER', page: 0, size: 100 } as const
  const first = await listAdminUsers(query, signal)
  const owners = [...first.content]
  for (let page = 1; page < first.totalPages; page++) {
    const next = await listAdminUsers({ ...query, page }, signal)
    owners.push(...next.content)
  }
  return owners
}

export function updateUserStatus(
  userId: string, payload: UpdateUserStatusRequest, signal?: AbortSignal,
) {
  return http.request('/admin/users/' + encodeURIComponent(userId) + '/status', {
    method: 'PUT', body: payload, schema: adminUserSchema, signal,
  })
}

export function resendUserVerificationEmail(userId: string, signal?: AbortSignal) {
  return http.request('/admin/users/' + encodeURIComponent(userId) + '/email-verification-requests', {
    method: 'POST', schema: verificationRequestSchema, signal,
  })
}

export function listAdminRoles(signal?: AbortSignal) {
  return http.request('/admin/roles', { schema: rolesSchema, signal })
}

export function getUserRoles(userId: string, signal?: AbortSignal) {
  return http.request('/admin/users/' + encodeURIComponent(userId) + '/roles', {
    schema: userRolesSchema, signal,
  })
}

export function grantUserRole(userId: string, roleId: number, signal?: AbortSignal) {
  return http.request('/admin/users/' + encodeURIComponent(userId) + '/roles/' + roleId, {
    method: 'PUT', schema: userRolesSchema, signal,
  })
}

export function revokeUserRole(userId: string, roleId: number, signal?: AbortSignal) {
  return http.request('/admin/users/' + encodeURIComponent(userId) + '/roles/' + roleId, {
    method: 'DELETE', schema: userRolesSchema, signal,
  })
}
