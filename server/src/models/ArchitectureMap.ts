import { Schema, model, Types } from 'mongoose'
import {
  CRITICALITY_LEVELS,
  SERVICE_TYPES,
  type Dependency,
  type Service,
} from '../domain/graph/types.js'

export interface Position {
  x: number
  y: number
}

export interface StoredService extends Service {
  description: string
  position?: Position
}

export interface StoredDependency extends Dependency {
  id: string
}

export interface MapRecord {
  _id: Types.ObjectId
  name: string
  description: string
  revision: number
  services: StoredService[]
  dependencies: StoredDependency[]
  createdAt: Date
  updatedAt: Date
}

const positionSchema = new Schema<Position>(
  { x: { type: Number, required: true }, y: { type: Number, required: true } },
  { _id: false },
)

const serviceSchema = new Schema<StoredService>(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    identifier: { type: String, required: true },
    description: { type: String, default: '' },
    type: { type: String, enum: SERVICE_TYPES, required: true },
    criticality: { type: String, enum: CRITICALITY_LEVELS, required: true },
    position: positionSchema,
  },
  { _id: false },
)

const dependencySchema = new Schema<StoredDependency>(
  {
    id: { type: String, required: true },
    sourceServiceId: { type: String, required: true },
    targetServiceId: { type: String, required: true },
  },
  { _id: false },
)

const architectureMapSchema = new Schema<MapRecord>(
  {
    name: { type: String, required: true },
    description: { type: String, default: '' },
    revision: { type: Number, default: 0, required: true },
    services: { type: [serviceSchema], default: [] },
    dependencies: { type: [dependencySchema], default: [] },
  },
  {
    timestamps: true,
    versionKey: false,
    bufferCommands: false,
    collection: 'maps',
  },
)

export const ArchitectureMap = model<MapRecord>(
  'ArchitectureMap',
  architectureMapSchema,
)
