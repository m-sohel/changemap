import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  CircleDot,
  Download,
  GitBranch,
  ListChecks,
  ScanLine,
  ShieldAlert,
} from 'lucide-react'
import {
  formatLabel,
  type AffectedService,
  type AnalysisReport,
  type Criticality,
} from '../../api/types'
import { Button } from '../../components/ui'
import { createAnalysisMarkdown } from './exportReport'
import { RiskBadge } from './RiskBadge'

function downloadReport(report: AnalysisReport) {
  const content = createAnalysisMarkdown(report)
  const url = URL.createObjectURL(
    new Blob([content], { type: 'text/markdown;charset=utf-8' }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = `changemap-${report.id}.md`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function CriticalityBadge({ level }: { level: Criticality }) {
  return (
    <span className={`status-badge badge-${level}`}>
      <span className={`critical-dot critical-${level}`} />
      {formatLabel(level)}
    </span>
  )
}

function AffectedRows({
  services,
  label,
  impact,
}: {
  services: AffectedService[]
  label: string
  impact: 'direct' | 'indirect'
}) {
  return (
    <section className="report-group">
      <h4>
        <span className={`impact-dot ${impact}`} />
        {label}
        <span className="count">{services.length}</span>
      </h4>
      {services.length === 0 ? (
        <p className="muted small">No services in this category.</p>
      ) : (
        services.map((service) => (
          <details key={service.id} className="affected-row" open>
            <summary>
              <strong>{service.name}</strong>
              <ChevronDown size={15} />
            </summary>
            <div className="affected-meta">
              <CriticalityBadge level={service.criticality} />
              <span>
                {service.distance} {service.distance === 1 ? 'hop' : 'hops'}
              </span>
            </div>
            <div className="path">
              <GitBranch size={14} />
              {service.dependencyPath.map((item, index) => (
                <span key={item.id}>
                  {index > 0 && <ArrowRight size={12} />}
                  <span>{item.name}</span>
                </span>
              ))}
            </div>
          </details>
        ))
      )}
    </section>
  )
}

export function ReportView({
  report,
  compact = false,
}: {
  report: AnalysisReport
  compact?: boolean
}) {
  return (
    <div className={`report-view ${compact ? 'report-compact' : ''}`}>
      <div className="report-heading">
        <div className="eyebrow">
          <ScanLine size={15} /> Impact report
        </div>
        <h3>{report.targetService.name}</h3>
        <p>
          {formatLabel(report.changeType)} · Revision {report.mapRevision}
        </p>
        {report.description && (
          <p className="report-description">{report.description}</p>
        )}
        <Button className="mt-3" onClick={() => downloadReport(report)}>
          <Download size={15} /> Download report
        </Button>
      </div>
      <div className={`risk-card risk-${report.riskLevel}`}>
        <div>
          <ShieldAlert size={20} />
          <div>
            <span>Estimated risk</span>
            <strong>{formatLabel(report.riskLevel)}</strong>
          </div>
        </div>
        <RiskBadge level={report.riskLevel} />
        <ul>
          {report.riskReasons.map((reason, index) => (
            <li key={index}>{reason}</li>
          ))}
        </ul>
      </div>
      <div className="impact-metrics">
        <div>
          <span className="metric-direct">
            {report.directlyAffected.length}
          </span>
          <small>Direct</small>
        </div>
        <div>
          <span className="metric-indirect">
            {report.indirectlyAffected.length}
          </span>
          <small>Indirect</small>
        </div>
        <div>
          <span>{report.unaffected.length}</span>
          <small>Unaffected</small>
        </div>
      </div>
      <AffectedRows
        services={report.directlyAffected}
        label="Directly affected"
        impact="direct"
      />
      <AffectedRows
        services={report.indirectlyAffected}
        label="Indirectly affected"
        impact="indirect"
      />
      <section className="report-group">
        <h4>
          <span className="impact-dot unaffected" />
          Unaffected<span className="count">{report.unaffected.length}</span>
        </h4>
        {report.unaffected.length === 0 ? (
          <p className="muted small">No unaffected services.</p>
        ) : (
          <div className="unaffected-list">
            {report.unaffected.map((service) => (
              <span key={service.id}>
                <CircleDot size={13} />
                {service.name}
              </span>
            ))}
          </div>
        )}
      </section>
      <section className="report-group">
        <h4>
          <ListChecks size={16} /> Verification checklist
          <span className="count">{report.verificationChecklist.length}</span>
        </h4>
        <ol className="verification-list">
          {report.verificationChecklist.map((step, index) => (
            <li key={step.serviceId}>
              <span className="verification-index">{index + 1}</span>
              <div>
                <strong>{step.serviceName}</strong>
                <p>{step.action}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <div className="report-saved">
        <CheckCircle2 size={15} /> Saved to analysis history
      </div>
    </div>
  )
}
