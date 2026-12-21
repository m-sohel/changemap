import { Schema, model, Types } from 'mongoose'
import {
  CRITICALITY_LEVELS,
  SERVICE_TYPES,
  type AffectedService,
  type ImpactReport,
  type PathService,
  type ServiceSnapshot,
} from '../domain/graph/types.js'

export const CHANGE_TYPES = [
  'feature-update',
  'bug-fix',
  'breaking-change',
  'configuration-change',
  'dependency-upgrade',
  'service-failure',
  'other',
] as const
export type ChangeType = (typeof CHANGE_TYPES)[number]

export interface AnalysisRecord {
  _id: Types.ObjectId
  mapId: Types.ObjectId
  mapName: string
  mapRevision: number
  changeType: ChangeType
  description: string
  report: ImpactReport
  createdAt: Date
}

const pathSchema = new Schema<PathService>(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
  },
  { _id: false },
)

const snapshotFields = {
  id: { type: String, required: true },
  name: { type: String, required: true },
  type: { type: String, enum: SERVICE_TYPES, required: true },
  criticality: { type: String, enum: CRITICALITY_LEVELS, required: true },
}

const snapshotSchema = new Schema<ServiceSnapshot>(snapshotFields, {
  _id: false,
})

const affectedSchema = new Schema<AffectedService>(
  {
    ...snapshotFields,
    distance: { type: Number, required: true },
    dependencyPath: { type: [pathSchema], required: true },
  },
  { _id: false },
)

const reportSchema = new Schema<ImpactReport>(
  {
    targetService: { type: snapshotSchema, required: true },
    directlyAffected: { type: [affectedSchema], required: true },
    indirectlyAffected: { type: [affectedSchema], required: true },
    unaffected: { type: [snapshotSchema], required: true },
    riskLevel: { type: String, enum: CRITICALITY_LEVELS, required: true },
    riskReasons: { type: [String], required: true },
  },
  { _id: false },
)

const analysisSchema = new Schema<AnalysisRecord>(
  {
    mapId: { type: Schema.Types.ObjectId, required: true, immutable: true },
    mapName: { type: String, required: true, immutable: true },
    mapRevision: { type: Number, required: true, immutable: true },
    changeType: {
      type: String,
      enum: CHANGE_TYPES,
      required: true,
      immutable: true,
    },
    description: { type: String, default: '', immutable: true },
    report: { type: reportSchema, required: true, immutable: true },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
    bufferCommands: false,
    collection: 'analyses',
  },
)

analysisSchema.index({ mapId: 1, createdAt: -1, _id: -1 })

export const Analysis = model<AnalysisRecord>('Analysis', analysisSchema)
