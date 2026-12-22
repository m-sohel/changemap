import type {
  AnalysisInput,
  AnalysisReport,
  ArchitectureMap,
  HistoryPage,
  MapInput,
  MapSummary,
  ServiceInput,
} from './types'

export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

async function request<T>(
  path: string,
  method = 'GET',
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    signal,
    ...(body === undefined
      ? {}
      : {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok || !payload?.success) {
    const detail = payload?.error?.details
      ?.map(
        (issue: { path?: string[]; message: string }) =>
          `${issue.path?.join('.') || 'Request'} — ${issue.message}`,
      )
      .join('; ')
    throw new ApiError(
      response.status,
      payload?.error?.code ?? 'REQUEST_FAILED',
      detail ||
        payload?.error?.message ||
        'The request could not be completed.',
    )
  }
  return payload.data as T
}

export const api = {
  listMaps: (signal?: AbortSignal) =>
    request<MapSummary[]>('/maps', 'GET', undefined, signal),
  getMap: (id: string, signal?: AbortSignal) =>
    request<ArchitectureMap>(`/maps/${id}`, 'GET', undefined, signal),
  createMap: (input: MapInput) =>
    request<ArchitectureMap>('/maps', 'POST', input),
  createDemoMap: () => request<ArchitectureMap>('/maps/demo', 'POST'),
  updateMap: (id: string, revision: number, input: MapInput) =>
    request<ArchitectureMap>(`/maps/${id}`, 'PATCH', { revision, ...input }),
  deleteMap: (id: string, revision: number) =>
    request<{ id: string }>(`/maps/${id}`, 'DELETE', { revision }),
  createService: (id: string, revision: number, input: ServiceInput) =>
    request<ArchitectureMap>(`/maps/${id}/services`, 'POST', {
      revision,
      ...input,
    }),
  updateService: (
    id: string,
    serviceId: string,
    revision: number,
    input: Partial<ServiceInput>,
  ) =>
    request<ArchitectureMap>(`/maps/${id}/services/${serviceId}`, 'PATCH', {
      revision,
      ...input,
    }),
  deleteService: (id: string, serviceId: string, revision: number) =>
    request<ArchitectureMap>(`/maps/${id}/services/${serviceId}`, 'DELETE', {
      revision,
    }),
  createDependency: (
    id: string,
    revision: number,
    sourceServiceId: string,
    targetServiceId: string,
  ) =>
    request<ArchitectureMap>(`/maps/${id}/dependencies`, 'POST', {
      revision,
      sourceServiceId,
      targetServiceId,
    }),
  deleteDependency: (id: string, dependencyId: string, revision: number) =>
    request<ArchitectureMap>(
      `/maps/${id}/dependencies/${dependencyId}`,
      'DELETE',
      { revision },
    ),
  runAnalysis: (id: string, revision: number, input: AnalysisInput) =>
    request<AnalysisReport>(`/maps/${id}/analyses`, 'POST', {
      revision,
      ...input,
    }),
  history: (id: string, offset = 0, signal?: AbortSignal) =>
    request<HistoryPage>(
      `/maps/${id}/analyses?limit=20&offset=${offset}`,
      'GET',
      undefined,
      signal,
    ),
  getAnalysis: (id: string, signal?: AbortSignal) =>
    request<AnalysisReport>(`/analyses/${id}`, 'GET', undefined, signal),
}

export function errorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message
  if (error instanceof TypeError)
    return 'Could not reach the API. Check that the server is running.'
  return error instanceof Error
    ? error.message
    : 'An unexpected error occurred.'
}
