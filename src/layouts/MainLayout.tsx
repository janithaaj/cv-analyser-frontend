import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { 
  FiHome, 
  FiBriefcase, 
  FiFileText, 
  FiUsers, 
  FiCalendar, 
  FiBarChart2,
  FiLogOut
} from 'react-icons/fi'
import { authService } from '../services/auth.service'

const MainLayout = () => {
  const location = useLocation()
  const navigate = useNavigate()

  const navigation = [
    { name: 'Dashboard', href: '/', icon: FiHome },
    { name: 'Jobs', href: '/jobs', icon: FiBriefcase },
    { name: 'CVs', href: '/cvs', icon: FiFileText },
    { name: 'Candidates', href: '/candidates', icon: FiUsers },
    { name: 'Interviews', href: '/interviews', icon: FiCalendar },
    { name: 'Reports', href: '/reports', icon: FiBarChart2 },
  ]

  const isActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/'
    }
    return location.pathname.startsWith(path)
  }

  const handleLogout = async () => {
    try {
      await authService.logout()
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      // Dispatch custom event to notify App.tsx of auth change
      window.dispatchEvent(new Event('auth-change'))
      navigate('/login', { replace: true })
    }
  }

  const sidebarStyle: React.CSSProperties = {
    position: 'fixed',
    top: 0,
    left: 0,
    bottom: 0,
    width: '16rem',
    backgroundColor: '#ffffff',
    borderRight: '1px solid #e5e7eb',
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
  }

  const navItemStyle = (active: boolean): React.CSSProperties => ({
    display: 'flex',
    alignItems: 'center',
    padding: '0.75rem 1rem',
    fontSize: '0.875rem',
    fontWeight: 500,
    borderRadius: '0.5rem',
    textDecoration: 'none',
    color: active ? '#2563eb' : '#374151',
    backgroundColor: active ? '#eff6ff' : 'transparent',
    transition: 'all 0.2s',
    marginBottom: '0.5rem',
  })

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f9fafb', display: 'flex' }}>
      {/* Sidebar */}
      <aside style={sidebarStyle}>
        {/* Logo */}
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          height: '4rem', 
          padding: '0 1.5rem',
          borderBottom: '1px solid #e5e7eb'
        }}>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#111827' }}>
            HR Portal
          </h1>
        </div>

        {/* Navigation */}
        <nav style={{ flex: 1, padding: '1.5rem 1rem', overflowY: 'auto' }}>
          {navigation.map((item) => {
            const Icon = item.icon
            const active = isActive(item.href)
            return (
              <Link
                key={item.name}
                to={item.href}
                style={navItemStyle(active)}
                onMouseEnter={(e) => {
                  if (!active) {
                    e.currentTarget.style.backgroundColor = '#f3f4f6'
                  }
                }}
                onMouseLeave={(e) => {
                  if (!active) {
                    e.currentTarget.style.backgroundColor = 'transparent'
                  }
                }}
              >
                <Icon style={{ marginRight: '0.75rem', width: '1.25rem', height: '1.25rem' }} />
                {item.name}
              </Link>
            )
          })}
        </nav>

        {/* Logout */}
        <div style={{ padding: '1rem', borderTop: '1px solid #e5e7eb' }}>
          <button
            onClick={handleLogout}
            style={{
              display: 'flex',
              alignItems: 'center',
              width: '100%',
              padding: '0.75rem 1rem',
              fontSize: '0.875rem',
              fontWeight: 500,
              color: '#374151',
              borderRadius: '0.5rem',
              border: 'none',
              backgroundColor: 'transparent',
              cursor: 'pointer',
              transition: 'background-color 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#f3f4f6'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent'
            }}
          >
            <FiLogOut style={{ marginRight: '0.75rem', width: '1.25rem', height: '1.25rem' }} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div style={{ marginLeft: '16rem', flex: 1, minHeight: '100vh' }}>
        <main style={{ padding: '2rem' }}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default MainLayout
