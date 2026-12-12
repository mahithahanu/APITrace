import { useContext } from 'react'
import { DashboardProjectContext } from './DashboardProjectContext'

export function useDashboardProject() {
  const context = useContext(DashboardProjectContext)
  if (!context) {
    throw new Error('useDashboardProject must be used within a DashboardProjectProvider')
  }
  return context
}
