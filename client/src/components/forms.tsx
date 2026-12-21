import { useState, type FormEvent } from 'react'
import { ArrowRight, Plus, ScanLine } from 'lucide-react'
import {
  CHANGE_TYPES,
  CRITICALITIES,
  SERVICE_LABELS,
  SERVICE_TYPES,
  formatLabel,
  type AnalysisInput,
  type ChangeType,
  type Criticality,
  type MapInput,
  type Service,
  type ServiceInput,
  type ServiceType,
} from '../api/types'
import { Button, Field } from './ui'

export function MapForm({
  initial,
  busy,
  onSubmit,
  onCancel,
}: {
  initial?: MapInput
  busy: boolean
  onSubmit: (input: MapInput) => void
  onCancel: () => void
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  return (
    <form
      className="form"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit({ name, description })
      }}
    >
      <Field label="Map name">
        <input
          autoFocus
          required
          maxLength={100}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="E-commerce platform"
        />
      </Field>
      <Field label="Description">
        <textarea
          maxLength={2000}
          rows={3}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Describe the system you are mapping"
        />
      </Field>
      <div className="form-actions">
        <Button onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? 'Saving…' : initial ? 'Save changes' : 'Create map'}
          <ArrowRight size={16} />
        </Button>
      </div>
    </form>
  )
}

function slug(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export function ServiceForm({
  initial,
  busy,
  onSubmit,
  onCancel,
}: {
  initial?: Service
  busy: boolean
  onSubmit: (input: ServiceInput) => void
  onCancel: () => void
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [identifier, setIdentifier] = useState(initial?.identifier ?? '')
  const [customIdentifier, setCustomIdentifier] = useState(Boolean(initial))
  const [type, setType] = useState<ServiceType>(initial?.type ?? 'backend')
  const [criticality, setCriticality] = useState<Criticality>(
    initial?.criticality ?? 'medium',
  )
  const [description, setDescription] = useState(initial?.description ?? '')
  function submit(event: FormEvent) {
    event.preventDefault()
    onSubmit({ name, identifier, type, criticality, description })
  }
  return (
    <form className="form" onSubmit={submit}>
      <Field label="Service name">
        <input
          autoFocus
          required
          maxLength={100}
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            if (!customIdentifier) setIdentifier(slug(event.target.value))
          }}
          placeholder="Payment service"
        />
      </Field>
      <Field
        label="Identifier"
        hint="Unique lowercase, hyphen-separated identifier."
      >
        <input
          required
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          maxLength={100}
          value={identifier}
          onChange={(event) => {
            setCustomIdentifier(true)
            setIdentifier(event.target.value.toLowerCase())
          }}
          placeholder="payment-service"
        />
      </Field>
      <div className="form-grid">
        <Field label="Service type">
          <select
            value={type}
            onChange={(event) => setType(event.target.value as ServiceType)}
          >
            {SERVICE_TYPES.map((item) => (
              <option key={item} value={item}>
                {SERVICE_LABELS[item]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Criticality">
          <select
            value={criticality}
            onChange={(event) =>
              setCriticality(event.target.value as Criticality)
            }
          >
            {CRITICALITIES.map((item) => (
              <option key={item} value={item}>
                {formatLabel(item)}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Description">
        <textarea
          rows={3}
          maxLength={2000}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="What does this service do?"
        />
      </Field>
      <div className="form-actions">
        <Button onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? 'Saving…' : initial ? 'Save changes' : 'Add service'}
          <Plus size={16} />
        </Button>
      </div>
    </form>
  )
}

export function DependencyForm({
  services,
  selectedId,
  busy,
  onSubmit,
  onCancel,
}: {
  services: Service[]
  selectedId?: string
  busy: boolean
  onSubmit: (source: string, target: string) => void
  onCancel: () => void
}) {
  const [source, setSource] = useState(selectedId ?? services[0]?.id ?? '')
  const [target, setTarget] = useState(
    services.find((service) => service.id !== source)?.id ?? '',
  )
  return (
    <form
      className="form"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit(source, target)
      }}
    >
      <p className="muted small">
        The source service depends on the target service. Impact travels in the
        reverse direction.
      </p>
      <Field label="Source service">
        <select
          autoFocus
          required
          value={source}
          onChange={(event) => {
            setSource(event.target.value)
            if (target === event.target.value)
              setTarget(
                services.find((service) => service.id !== event.target.value)
                  ?.id ?? '',
              )
          }}
        >
          {services.map((service) => (
            <option key={service.id} value={service.id}>
              {service.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Depends on">
        <select
          required
          value={target}
          onChange={(event) => setTarget(event.target.value)}
        >
          {services
            .filter((service) => service.id !== source)
            .map((service) => (
              <option key={service.id} value={service.id}>
                {service.name}
              </option>
            ))}
        </select>
      </Field>
      <div className="form-actions">
        <Button onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          disabled={busy || !source || !target || source === target}
        >
          {busy ? 'Connecting…' : 'Add dependency'}
          <ArrowRight size={16} />
        </Button>
      </div>
    </form>
  )
}

export function AnalysisForm({
  services,
  selectedId,
  busy,
  onSubmit,
  onCancel,
}: {
  services: Service[]
  selectedId?: string
  busy: boolean
  onSubmit: (input: AnalysisInput) => void
  onCancel: () => void
}) {
  const [targetServiceId, setTarget] = useState(
    selectedId ?? services[0]?.id ?? '',
  )
  const [changeType, setChangeType] = useState<ChangeType>('breaking-change')
  const [description, setDescription] = useState('')
  return (
    <form
      className="form"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit({ targetServiceId, changeType, description })
      }}
    >
      <p className="muted small">
        Find services that depend on your selected component, including indirect
        dependencies.
      </p>
      <Field label="Target service">
        <select
          autoFocus
          required
          value={targetServiceId}
          onChange={(event) => setTarget(event.target.value)}
        >
          {services.map((service) => (
            <option key={service.id} value={service.id}>
              {service.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Change type">
        <select
          value={changeType}
          onChange={(event) => setChangeType(event.target.value as ChangeType)}
        >
          {CHANGE_TYPES.map((type) => (
            <option key={type} value={type}>
              {formatLabel(type)}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Change description">
        <textarea
          rows={3}
          maxLength={2000}
          placeholder="What are you planning to change?"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </Field>
      <div className="form-actions">
        <Button onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          disabled={busy || !targetServiceId}
        >
          <ScanLine size={16} />
          {busy ? 'Analyzing…' : 'Run analysis'}
        </Button>
      </div>
    </form>
  )
}
