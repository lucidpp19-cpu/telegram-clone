import { auth } from '@/lib/auth'
import { ChildProps } from '@/types'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { FC } from 'react'

const Layout: FC<ChildProps> = async ({ children }) => {
	const session = await auth.api.getSession({ headers: await headers() })
	if (!session?.user) return redirect('/auth')

	return <div>{children}</div>
}

export default Layout
