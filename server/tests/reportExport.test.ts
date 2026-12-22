import { describe, expect, it } from 'vitest'
import { createAnalysisMarkdown } from '../../client/src/features/analysis/exportReport'
import type { AnalysisReport } from '../../client/src/api/types'

const report: AnalysisReport = {
  id: 'analysis-1',
  mapId: 'map-1',
  mapName: 'E-commerce',
  mapRevision: 3,
  createdAt: '2026-12-22T09:00:00.000Z',
  changeType: 'breaking-change',
  description: 'Update authentication token handling.',
  targetService: {
    id: 'auth',
    name: 'Authentication',
    type: 'backend',
    criticality: 'critical',
  },
  directlyAffected: [
    {
      id: 'payment',
      name: 'Payment',
      type: 'backend',
      criticality: 'high',
      distance: 1,
      dependencyPath: [
        { id: 'payment', name: 'Payment' },
        { id: 'auth', name: 'Authentication' },
      ],
    },
  ],
  indirectlyAffected: [
    {
      id: 'orders',
      name: 'Orders',
      type: 'backend',
      criticality: 'high',
      distance: 2,
      dependencyPath: [
        { id: 'orders', name: 'Orders' },
        { id: 'payment', name: 'Payment' },
        { id: 'auth', name: 'Authentication' },
      ],
    },
  ],
  unaffected: [
    {
      id: 'inventory',
      name: 'Inventory',
      type: 'backend',
      criticality: 'medium',
    },
  ],
  riskLevel: 'critical',
  riskReasons: ['Critical target service', '1 directly affected service'],
  verificationChecklist: [
    {
      serviceId: 'auth',
      serviceName: 'Authentication',
      relationship: 'target',
      action: 'Run authentication tests.',
    },
    {
      serviceId: 'payment',
      serviceName: 'Payment',
      relationship: 'direct',
      action: 'Verify payment integration.',
    },
  ],
}

describe('createAnalysisMarkdown', () => {
  it('exports report metadata, impact paths, risk, unaffected services and verification', () => {
    const markdown = createAnalysisMarkdown(report)

    expect(markdown).toContain('# Analysis: E-commerce')
    expect(markdown).toContain('- Revision: 3')
    expect(markdown).toContain('- Change type: Breaking change')
    expect(markdown).toContain('- Level: **Critical**')
    expect(markdown).toContain('- Critical target service')
    expect(markdown).toContain(
      '- **Payment** (Backend, High) — dependency path: Payment → Authentication',
    )
    expect(markdown).toContain(
      '- **Orders** (Backend, High) — dependency path: Orders → Payment → Authentication',
    )
    expect(markdown).toContain('- **Inventory** (Backend, Medium)')
    expect(markdown).toContain(
      '- **Authentication** (Target): Run authentication tests.',
    )
    expect(markdown).toContain(
      '- **Payment** (Direct): Verify payment integration.',
    )
  })

  it('renders empty impact groups, risk reasons, and verification steps explicitly', () => {
    const markdown = createAnalysisMarkdown({
      ...report,
      directlyAffected: [],
      indirectlyAffected: [],
      unaffected: [],
      riskReasons: [],
      verificationChecklist: [],
    })

    expect(markdown).toContain('## Directly affected services\n- None')
    expect(markdown).toContain('## Indirectly affected services\n- None')
    expect(markdown).toContain('## Unaffected services\n- None')
    expect(markdown).toContain('### Risk reasons\n- None')
    expect(markdown).toContain('## Verification checklist\n- None')
  })
})
