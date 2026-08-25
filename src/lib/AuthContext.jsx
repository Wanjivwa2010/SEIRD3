import React, { createContext, useContext, useEffect, useState } from 'react'
import {
  auth,
  db,
  googleProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
  onAuthStateChanged,
  doc,
  getDoc,
  setDoc,
  updateDoc,
} from './firebase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  async function fetchProfile(uid, userEmail, displayName) {
    try {
      const profileRef = doc(db, 'profiles', uid)
      const snap = await getDoc(profileRef)
      if (snap.exists()) {
        const data = snap.data()
        setProfile(data)
      } else {
        const username = displayName || (userEmail ? userEmail.split('@')[0] : 'User')
        const isAdmin = userEmail === 'wanjivwasiwale@gmail.com' || userEmail === 'admin@sentinel.org'
        const newProfile = {
          id: uid,
          username,
          email: userEmail || '',
          is_admin: isAdmin,
          subscription_expiry: new Date(Date.now() + 365 * 86400000).toISOString(),
          created_at: new Date().toISOString(),
        }
        await setDoc(profileRef, newProfile)
        setProfile(newProfile)
      }
    } catch (err) {
      console.warn('Profile fetch note:', err)
      setProfile({
        id: uid,
        username: displayName || (userEmail ? userEmail.split('@')[0] : 'User'),
        email: userEmail || '',
        is_admin: userEmail === 'wanjivwasiwale@gmail.com',
        subscription_expiry: new Date(Date.now() + 365 * 86400000).toISOString(),
      })
    }
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        setUser(fbUser)
        await fetchProfile(fbUser.uid, fbUser.email, fbUser.displayName)
      } else {
        setUser(null)
        setProfile(null)
      }
      setLoading(false)
    })

    return () => unsubscribe()
  }, [])

  async function signInWithGoogle() {
    try {
      const result = await signInWithPopup(auth, googleProvider)
      await fetchProfile(result.user.uid, result.user.email, result.user.displayName)
      return { data: result.user, error: null }
    } catch (err) {
      console.error('Google sign in error:', err)
      return { data: null, error: err }
    }
  }

  async function signInWithEmail(email, password) {
    try {
      const result = await signInWithEmailAndPassword(auth, email, password)
      await fetchProfile(result.user.uid, result.user.email, result.user.displayName)
      return { data: result.user, error: null }
    } catch (err) {
      return { data: null, error: err }
    }
  }

  async function signUpWithEmail(email, password, username) {
    try {
      const result = await createUserWithEmailAndPassword(auth, email, password)
      const profileRef = doc(db, 'profiles', result.user.uid)
      const isAdmin = email === 'wanjivwasiwale@gmail.com' || email === 'admin@sentinel.org'
      const newProfile = {
        id: result.user.uid,
        username: username || email.split('@')[0],
        email,
        is_admin: isAdmin,
        subscription_expiry: new Date(Date.now() + 365 * 86400000).toISOString(),
        created_at: new Date().toISOString(),
      }
      await setDoc(profileRef, newProfile)
      setProfile(newProfile)
      return { data: result.user, error: null }
    } catch (err) {
      return { data: null, error: err }
    }
  }

  async function signOutUser() {
    try {
      await fbSignOut(auth)
      setUser(null)
      setProfile(null)
    } catch (err) {
      console.error('Sign out error:', err)
    }
  }

  async function refreshProfile() {
    if (user) {
      await fetchProfile(user.uid, user.email, user.displayName)
    }
  }

  const value = {
    user,
    profile,
    loading,
    isAdmin: !!profile?.is_admin,
    isSubscribed: !!(
      profile?.subscription_expiry &&
      new Date(profile.subscription_expiry) > new Date()
    ),
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    signOut: signOutUser,
    refreshProfile,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
