import { redirect } from 'next/navigation'
import { validateRequest } from '@/lib/auth'
import { ProfileForm } from './profile-form'
import { PasswordForm } from './password-form'

export default async function ProfilePage() {
  const { user } = await validateRequest()

  if (!user) {
    redirect('/login')
  }

  return (
    <div className="max-w-2xl mx-auto px-8 py-12">
      <h1 className="text-3xl font-bold mb-8">Profile</h1>
      <ProfileForm user={user} />

      <h2 className="text-xl font-semibold mt-12 mb-6 pt-8 border-t border-border">Password</h2>
      <PasswordForm />
    </div>
  )
}
