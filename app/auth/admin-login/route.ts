import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

type AdminLoginPayload = {
  email?: string
  password?: string
}

export async function POST(request: NextRequest) {
  const payload = await readPayload(request)
  const adminEmail = process.env.ADMIN_EMAIL?.trim()
  const adminPassword = process.env.ADMIN_PASSWORD

  if (
    !adminEmail ||
    !adminPassword ||
    payload.email?.trim() !== adminEmail ||
    payload.password !== adminPassword
  ) {
    return NextResponse.json({ admin: false })
  }

  const response = NextResponse.json({ admin: true })
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options)
          })
        },
      },
    },
  )

  const { error } = await supabase.auth.signInWithPassword({
    email: adminEmail,
    password: adminPassword,
  })

  if (error) {
    return NextResponse.json(
      { admin: true, error: '管理员账号未在 Supabase Auth 中创建，或密码不一致。' },
      { status: 500 },
    )
  }

  return response
}

async function readPayload(request: NextRequest): Promise<AdminLoginPayload> {
  try {
    return await request.json()
  } catch {
    return {}
  }
}
