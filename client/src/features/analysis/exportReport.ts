import { formatLabel, type AnalysisReport } from '../../api/types'

function formatAffectedServices(
  services: AnalysisReport['directlyAffected'],
): string {
  if (services.length === 0) return '- None'

  return services
    .map(
      (service) =>
        `- **${service.name}** (${formatLabel(service.type)}, ${formatLabel(service.criticality)}) — dependency path: ${service.dependencyPath.map(({ name }) => name).join(' → ')}`,
    )
    .join('\n')
}

export function createAnalysisMarkdown(report: AnalysisReport): string {
  const unaffectedServices =
    report.unaffected.length === 0
      ? '- None'
      : report.unaffected
          .map(
            (service) =>
              `- **${service.name}** (${formatLabel(service.type)}, ${formatLabel(service.criticality)})`,
          )
          .join('\n')
  const riskReasons =
    report.riskReasons.length === 0
      ? '- None'
      : report.riskReasons.map((reason) => `- ${reason}`).join('\n')
  const verificationSteps =
    report.verificationChecklist.length === 0
      ? '- None'
      : report.verificationChecklist
          .map(
            (step) =>
              `- **${step.serviceName}** (${formatLabel(step.relationship)}): ${step.action}`,
          )
          .join('\n')

  return [
    `# Analysis: ${report.mapName}`,
    '',
    '## Map metadata',
    `- Map: ${report.mapName}`,
    `- Revision: ${report.mapRevision}`,
    `- Analysis ID: ${report.id}`,
    `- Created: ${report.createdAt}`,
    `- Change type: ${formatLabel(report.changeType)}`,
    `- Description: ${report.description}`,
    '',
    '## Target service',
    `- **${report.targetService.name}** (${formatLabel(report.targetService.type)}, ${formatLabel(report.targetService.criticality)})`,
    '',
    '## Risk',
    `- Level: **${formatLabel(report.riskLevel)}**`,
    '',
    '### Risk reasons',
    riskReasons,
    '',
    '## Directly affected services',
    formatAffectedServices(report.directlyAffected),
    '',
    '## Indirectly affected services',
    formatAffectedServices(report.indirectlyAffected),
    '',
    '## Unaffected services',
    unaffectedServices,
    '',
    '## Verification checklist',
    verificationSteps,
  ].join('\n')
}
