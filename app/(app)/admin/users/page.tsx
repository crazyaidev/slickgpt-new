import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { UserList } from "@/components/admin/user-list"
import { getAdmin } from "@/lib/admin"
import { createAdminClient } from "@/lib/supabase/admin"

export const metadata: Metadata = { title: "Users" }

const PER_PAGE = 50

interface UsersPageProps {
  searchParams: Promise<{ search?: string | string[]; page?: string | string[] }>
}

export default async function UsersPage({ searchParams }: UsersPageProps) {
  const me = await getAdmin()
  if (!me) notFound()

  const query = await searchParams
  const search = String(query.search ?? "").trim()
  const page = Math.max(1, Math.trunc(Number(query.page)) || 1)

  const { data, error } = await createAdminClient().rpc("admin_list_users", {
    p_search: search,
    p_limit: PER_PAGE,
    p_offset: (page - 1) * PER_PAGE,
  })

  if (error) throw new Error("The database doesn't answer.", { cause: error })

  return (
    <UserList
      users={data}
      ownId={me.id}
      search={search}
      page={page}
      pages={Math.ceil((data[0]?.total ?? 0) / PER_PAGE)}
      total={data[0]?.total ?? 0}
    />
  )
}
