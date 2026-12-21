import { analyzeImpact } from '../domain/graph/impactAnalyzer.js'
import { generateVerificationChecklist } from '../domain/graph/verificationChecklist.js'
import { ApiError } from '../middleware/errors.js'
import { Analysis, type AnalysisRecord } from '../models/Analysis.js'
import { ArchitectureMap } from '../models/ArchitectureMap.js'
import type { CreateAnalysisInput } from '../schemas/requests.js'
import { checkRevision, getMap } from './maps.js'

function analysisResponse(analysis: AnalysisRecord) {
  const { _id, mapId, report, ...metadata } = analysis
  return {
    id: _id.toString(),
    mapId: mapId.toString(),
    ...metadata,
    ...report,
    verificationChecklist: generateVerificationChecklist(report),
  }
}

export async function createAnalysis(
  mapId: string,
  input: CreateAnalysisInput,
) {
  const map = await getMap(mapId)
  checkRevision(map, input.revision)
  const report = analyzeImpact(map, input.targetServiceId)

  // The report and revision describe the same graph read, even if an edit
  // succeeds concurrently while the report is being saved.
  const analysis = await Analysis.create({
    mapId: map._id,
    mapName: map.name,
    mapRevision: map.revision,
    changeType: input.changeType,
    description: input.description,
    report,
  })
  return analysisResponse(analysis.toObject())
}

export async function listAnalyses(
  mapId: string,
  limit: number,
  offset: number,
) {
  const [analyses, total] = await Promise.all([
    Analysis.find({ mapId })
      .sort({ createdAt: -1, _id: -1 })
      .skip(offset)
      .limit(limit)
      .lean(),
    Analysis.countDocuments({ mapId }),
  ])

  // Historical reports remain accessible after their map is deleted.
  if (total === 0 && !(await ArchitectureMap.exists({ _id: mapId }))) {
    throw new ApiError(404, 'MAP_NOT_FOUND', 'Architecture map not found.')
  }

  return { items: analyses.map(analysisResponse), total, limit, offset }
}

export async function getAnalysis(id: string) {
  const analysis = await Analysis.findById(id).lean()
  if (!analysis)
    throw new ApiError(404, 'ANALYSIS_NOT_FOUND', 'Analysis report not found.')
  return analysisResponse(analysis)
}
