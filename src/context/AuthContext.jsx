import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)   // { role, last_name, first_name, phone }
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); if (!data.session) setLoading(false) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  const loadProfile = useCallback(async (uid) => {
    const { data } = await supabase.from('profiles').select('role, last_name, first_name, phone').eq('id', uid).single()
    setProfile(data ?? { role: 'user' })
    setLoading(false)
  }, [])

  // session солигдох бүрт profiles хүснэгтээс хэрэглэгчийн мэдээллийг уншина
  useEffect(() => {
    if (!session) { setProfile(null); return }
    loadProfile(session.user.id)
  }, [session, loadProfile])

  const value = {
    session, user: session?.user, loading, profile,
    isAdmin: profile?.role === 'admin',
    refreshProfile: () => (session ? loadProfile(session.user.id) : null),
    signIn: (email, password) => supabase.auth.signInWithPassword({ email, password }),
    // meta = { last_name, first_name, phone } -> trigger profiles руу хадгална
    signUp: (email, password, meta) => supabase.auth.signUp({ email, password, options: { data: meta } }),
    signOut: () => supabase.auth.signOut(),
    resetPassword: (email) => supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + '/update-password' }),
    updatePassword: (password) => supabase.auth.updateUser({ password }),
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}