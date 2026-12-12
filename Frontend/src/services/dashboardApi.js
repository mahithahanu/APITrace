import { api } from '../lib/api'

export async function fetchProjects() {
  const { data } = await api.get('/api/projects')
  return data.projects
}

export async function fetchProjectOverview(projectId) {
  const { data } = await api.get(`/api/analytics/${projectId}/overview`)
  return data
}

export async function fetchProjectTimeline(projectId, period) {
  const { data } = await api.get(`/api/analytics/${projectId}/timeline`, {
    params: { period },
  })
  return data
}

export async function fetchProjectEndpointStats(projectId) {
  const { data } = await api.get(`/api/analytics/${encodeURIComponent(projectId)}/endpoints`)
  return data
}

export async function fetchProjectErrors(projectId, page, limit) {
  const { data } = await api.get(`/api/analytics/${encodeURIComponent(projectId)}/errors`, {
    params: { page, limit },
  })
  return data
}

export async function fetchRecentProjectActivity(projectId) {
  const { data } = await api.get(`/api/analytics/${encodeURIComponent(projectId)}/recent`)
  return data
}

export async function fetchProject(projectId) {
  const { data } = await api.get(`/api/projects/${encodeURIComponent(projectId)}`)
  return data.project
}

export async function createProject(name) {
  const { data } = await api.post('/api/projects', { name })
  return data
}

export async function deleteProject(projectId) {
  const { data } = await api.delete(`/api/projects/${encodeURIComponent(projectId)}`)
  return data
}

export async function regenerateProjectApiKey(projectId) {
  const { data } = await api.post(
    `/api/projects/${encodeURIComponent(projectId)}/regenerate-key`,
  )
  return data
}
