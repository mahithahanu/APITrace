import { useMemo, useState } from 'react'
import { DashboardProjectContext } from './DashboardProjectContext'

export default function DashboardProjectProvider({ children }) {
  const [selectedProjectId, setSelectedProjectId] = useState('')

  const value = useMemo(
    () => ({ selectedProjectId, setSelectedProjectId }),
    [selectedProjectId],
  )

  return (
    <DashboardProjectContext.Provider value={value}>
      {children}
    </DashboardProjectContext.Provider>
  )
}
