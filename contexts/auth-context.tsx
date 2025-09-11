"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect } from "react"

interface User {
  id: string
  name: string
  email: string
  phone?: string
  userType: "user" | "admin"
  adminId?: string
  department?: string
  governmentId?: string
  location?: {
    latitude: number
    longitude: number
    address: string
  }
  joinedAt: string
}

interface AuthContextType {
  user: User | null
  login: (email: string, password: string, userType?: "user" | "admin") => Promise<boolean>
  signup: (
    name: string,
    email: string,
    password: string,
    userType: "user" | "admin",
    phone?: string,
    adminId?: string,
    department?: string,
    governmentId?: string,
    location?: { latitude: number; longitude: number; address: string },
  ) => Promise<{ success: boolean; error?: string }>
  logout: () => void
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const VALID_ADMIN_IDS = [
  "JH0001",
  "JH0002",
  "JH0003",
  "JH0004",
  "JH0005", // Municipal Corporation
  "JH1001",
  "JH1002",
  "JH1003", // Public Works Department
  "JH2001",
  "JH2002", // Health Department
  "JH3001",
  "JH3002", // Environment Department
  "JH4001",
  "JH4002", // Transportation Department
]

const ADMIN_DEPARTMENTS = {
  JH00: "Municipal Corporation",
  JH10: "Public Works Department",
  JH20: "Health Department",
  JH30: "Environment Department",
  JH40: "Transportation Department",
}

const getRegisteredUsers = (): User[] => {
  const users = localStorage.getItem("civic-registered-users")
  return users ? JSON.parse(users) : []
}

const saveRegisteredUser = (user: User) => {
  const users = getRegisteredUsers()
  users.push(user)
  localStorage.setItem("civic-registered-users", JSON.stringify(users))
}

const isEmailTaken = (email: string): boolean => {
  const users = getRegisteredUsers()
  return users.some((user) => user.email.toLowerCase() === email.toLowerCase())
}

const isGovernmentIdTaken = (govId: string): boolean => {
  const users = getRegisteredUsers()
  return users.some((user) => user.governmentId === govId)
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Check if user is logged in from localStorage
    const savedUser = localStorage.getItem("civic-user")
    if (savedUser) {
      setUser(JSON.parse(savedUser))
    }
    setIsLoading(false)
  }, [])

  const login = async (email: string, password: string, userType: "user" | "admin" = "user"): Promise<boolean> => {
    setIsLoading(true)

    // Mock authentication - in real app, this would call an API
    await new Promise((resolve) => setTimeout(resolve, 1000)) // Simulate API call

    if (userType === "admin") {
      // For admin login, check if email contains valid admin ID pattern
      const adminIdMatch = email.match(/JH\d{4}/)
      const adminId = adminIdMatch ? adminIdMatch[0] : null

      if (!adminId || !VALID_ADMIN_IDS.includes(adminId)) {
        setIsLoading(false)
        return false // Invalid admin ID
      }

      // Additional security: password must be at least 8 characters for admin
      if (password.length < 8) {
        setIsLoading(false)
        return false
      }
    }

    if (email && password.length >= 6) {
      const mockUser: User = {
        id: email,
        name: email.split("@")[0],
        email: email,
        phone: "+91 98765 43210",
        userType: userType,
        // Mock admin data for government employees
        ...(userType === "admin" && {
          adminId:
            email.match(/JH\d{4}/)?.[0] ||
            `JH${Math.floor(Math.random() * 10000)
              .toString()
              .padStart(4, "0")}`,
          department: getDepartmentFromAdminId(email.match(/JH\d{4}/)?.[0] || ""),
        }),
      }

      setUser(mockUser)
      localStorage.setItem("civic-user", JSON.stringify(mockUser))
      setIsLoading(false)
      return true
    }

    setIsLoading(false)
    return false
  }

  const signup = async (
    name: string,
    email: string,
    password: string,
    userType: "user" | "admin",
    phone?: string,
    adminId?: string,
    department?: string,
    governmentId?: string,
    location?: { latitude: number; longitude: number; address: string },
  ): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true)

    if (isEmailTaken(email)) {
      setIsLoading(false)
      return { success: false, error: "Email already registered" }
    }

    if (governmentId && isGovernmentIdTaken(governmentId)) {
      setIsLoading(false)
      return { success: false, error: "Government ID already registered" }
    }

    // Mock signup - in real app, this would call an API
    await new Promise((resolve) => setTimeout(resolve, 1000))

    if (userType === "admin") {
      if (!adminId || !VALID_ADMIN_IDS.includes(adminId)) {
        setIsLoading(false)
        return { success: false, error: "Invalid admin ID" }
      }

      if (password.length < 8) {
        setIsLoading(false)
        return { success: false, error: "Admin password must be at least 8 characters" }
      }
    }

    if (name && email && password.length >= 6) {
      const mockUser: User = {
        id: `user_${Date.now()}`,
        name: name,
        email: email,
        phone: phone,
        userType: userType,
        governmentId: governmentId,
        location: location,
        joinedAt: new Date().toISOString(),
        ...(userType === "admin" && {
          adminId: adminId,
          department: department || getDepartmentFromAdminId(adminId || ""),
        }),
      }

      saveRegisteredUser(mockUser)
      setUser(mockUser)
      localStorage.setItem("civic-user", JSON.stringify(mockUser))
      setIsLoading(false)
      return { success: true }
    }

    setIsLoading(false)
    return { success: false, error: "Invalid input data" }
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem("civic-user")
  }

  return <AuthContext.Provider value={{ user, login, signup, logout, isLoading }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}

function getDepartmentFromAdminId(adminId: string): string {
  const prefix = adminId.substring(0, 4)
  return ADMIN_DEPARTMENTS[prefix as keyof typeof ADMIN_DEPARTMENTS] || "Municipal Corporation"
}
