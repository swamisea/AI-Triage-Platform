import { Request, Response } from 'express'
import fs from 'fs'
import path from 'path'

interface User {
  id: string
  fullName: string
  email: string
  team: string
  manager: string | null
  title: string
}

const usersDir = path.join(__dirname, '..', 'users')

function loadUsers(): User[] {
  try {
    const files = fs.readdirSync(usersDir).filter(f => f.endsWith('.json'))
    const users: User[] = []

    files.forEach(file => {
      const filePath = path.join(usersDir, file)
      const content = fs.readFileSync(filePath, 'utf-8')
      users.push(JSON.parse(content))
    })

    return users
  } catch (error) {
    console.error('Error loading users:', error)
    return []
  }
}

function getPasswordForUser(user: User): string {
  const managerPassword = process.env.MANAGER_PASSWORD
  const specialistPassword = process.env.SPECIALIST_PASSWORD

  if (user.title === 'Operations Manager') {
    return managerPassword || ''
  }
  return specialistPassword || ''
}

export async function POST(req: Request, res: Response) {
  const { email, password } = req.body

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' })
  }

  const users = loadUsers()
  const user = users.find(u => u.email === email)

  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password' })
  }

  const correctPassword = getPasswordForUser(user)
  if (password !== correctPassword) {
    return res.status(401).json({ error: 'Invalid email or password' })
  }

  return res.json({ user })
}
