import { z } from 'zod'
import { CRITICALITY_LEVELS, SERVICE_TYPES } from '../domain/graph/types.js'
import { CHANGE_TYPES } from '../models/Analysis.js'

export const objectId = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, 'Invalid resource ID')
  .toLowerCase()
const name = z.string().trim().min(1).max(100)
const description = z.string().trim().max(2000)
const revision = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER)
const position = z
  .object({ x: z.number().finite(), y: z.number().finite() })
  .strict()

export const revisionSchema = z.object({ revision }).strict()

export const createMapSchema = z
  .object({ name, description: description.default('') })
  .strict()
export const updateMapSchema = z
  .object({
    revision,
    name: name.optional(),
    description: description.optional(),
  })
  .strict()
  .refine(
    (body) => body.name !== undefined || body.description !== undefined,
    'Provide a map field to update',
  )

const serviceFields = z
  .object({
    name,
    identifier: z
      .string()
      .trim()
      .toLowerCase()
      .min(1)
      .max(100)
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        'Use a lowercase hyphenated identifier',
      ),
    type: z.enum(SERVICE_TYPES),
    criticality: z.enum(CRITICALITY_LEVELS),
    description,
    position: position.optional(),
  })
  .strict()

export const createServiceSchema = serviceFields.extend({
  revision,
  description: description.default(''),
})
export const updateServiceSchema = serviceFields
  .partial()
  .extend({ revision })
  .refine(
    (body) => Object.keys(body).some((key) => key !== 'revision'),
    'Provide a service field to update',
  )

export const createDependencySchema = z
  .object({ revision, sourceServiceId: objectId, targetServiceId: objectId })
  .strict()

export const createAnalysisSchema = z
  .object({
    revision,
    targetServiceId: objectId,
    changeType: z.enum(CHANGE_TYPES),
    description: description.default(''),
  })
  .strict()

export const historyQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().nonnegative().max(100000).default(0),
  })
  .strict()

export type CreateMapInput = z.infer<typeof createMapSchema>
export type UpdateMapInput = z.infer<typeof updateMapSchema>
export type CreateServiceInput = z.infer<typeof createServiceSchema>
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>
export type CreateDependencyInput = z.infer<typeof createDependencySchema>
export type CreateAnalysisInput = z.infer<typeof createAnalysisSchema>
