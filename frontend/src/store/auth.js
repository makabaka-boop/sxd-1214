import { create } from 'zustand'
import api from '../api'

const useAuthStore = create((set) => ({
  token: localStorage.getItem('token') || null,
  user: JSON.parse(localStorage.getItem('user') || 'null'),
  isLoggedIn: !!localStorage.getItem('token'),

  login: async (username, password) => {
    const formData = new FormData()
    formData.append('username', username)
    formData.append('password', password)
    
    const response = await api.post('/auth/login', formData)
    const { access_token, user } = response.data
    
    localStorage.setItem('token', access_token)
    localStorage.setItem('user', JSON.stringify(user))
    
    set({ token: access_token, user, isLoggedIn: true })
    return user
  },

  logout: () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    set({ token: null, user: null, isLoggedIn: false })
  },

  fetchCurrentUser: async () => {
    const response = await api.get('/auth/me')
    const user = response.data
    localStorage.setItem('user', JSON.stringify(user))
    set({ user })
    return user
  }
}))

export default useAuthStore
