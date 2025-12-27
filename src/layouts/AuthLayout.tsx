import { ReactNode } from 'react'

interface AuthLayoutProps {
  children: ReactNode
}

const AuthLayout = ({ children }: AuthLayoutProps) => {
  return (
    <div 
      className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 px-4 py-12"
      style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '3rem 1rem', backgroundColor: '#f9fafb' }}
    >
      <div className="w-full max-w-md" style={{ width: '100%', maxWidth: '28rem' }}>
        <div className="text-center mb-8" style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h1 
            className="text-3xl font-bold text-gray-900 dark:text-white mb-2"
            style={{ fontSize: '1.875rem', fontWeight: '700', color: '#111827', marginBottom: '0.5rem' }}
          >
            HR Portal
          </h1>
          <p 
            className="text-gray-600 dark:text-gray-400"
            style={{ color: '#4b5563' }}
          >
            Sign in to your account
          </p>
        </div>
        {children}
      </div>
    </div>
  )
}

export default AuthLayout
