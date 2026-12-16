import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { Check } from 'reicon-react'
import { ApiProblem } from '@orbit/api/problem'
import { ColorSwatch } from '@/components/common/ColorSwatch'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { LoadingText } from '@/components/ui/spinner'
import chizzgyLogo from '@/features/auth/assets/chizzgy-logo.png'
import { AuthCard } from '@/features/auth/components/AuthForm'
import { AuthMascots } from '@/features/auth/components/AuthMascots'
import type { Project } from '@/features/tasks/api/models'
import { useProjects, useUpdateProject } from '@/features/tasks/api/projects'
import { PROJECT_COLORS } from '@/features/tasks/taskMeta'
import { useCreateWorkspace, useWorkspaces } from '@/features/workspaces/api'
import { newWorkspaceTrialNote, useAccountTrial } from '@/features/workspaces/billing'
import { useIsInstallationAdmin } from '@/features/workspaces/permissions'

/** The tag a project name suggests: its first three letters or digits, upper case. */
function suggestedProjectKey(name: string) {
  return name.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3)
}

function problemText(error: unknown, fallback: string) {
  return error instanceof ApiProblem ? error.detail : fallback
}

const PREVIEW_PROJECT: Project = {
  id: 'preview-project',
  name: 'General',
  key: 'GEN',
  color: '#5e6ad2',
  version: 0,
  auto_close_parent: true,
  auto_close_sub_issues: true,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
}

/**
 * What a person without a workspace sees after sign-in (the root user right after setup, too): first the workspace,
 * then the workspace's first project. Every new workspace starts with a "General" project and its workflow, so the
 * second step names and colours that project instead of making another one.
 */
export function OnboardingPage() {
  const [params] = useSearchParams()
  const workspaces = useWorkspaces()
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const preview = import.meta.env.DEV ? params.get('preview') : null
  if (preview === '2') return <ProjectForm workspaceId="preview-ws" project={PREVIEW_PROJECT} />
  if (workspaceId) return <ProjectStep workspaceId={workspaceId} />
  // Someone who already has a workspace has nothing to set up here.
  if (preview !== '1' && workspaces.data && workspaces.data.length > 0) return <Navigate to="/tasks" replace />
  return <WorkspaceStep onCreated={setWorkspaceId} />
}

/** Matches `AuthForm`: Chizzgy logo + `chizzgy` brand header with mascots on the right, inset panel, and optional footer. */
function OnboardingShell({
  step,
  title,
  description,
  children,
  footer,
  onSubmit,
}: {
  step: number
  title: string
  description: React.ReactNode
  children: React.ReactNode
  footer?: React.ReactNode
  onSubmit?: (event: React.FormEvent<HTMLFormElement>) => void
}) {
  const body = (
    <>
      <header className="relative grid gap-1 px-6 pt-6 pb-5">
        <div className="relative z-10 grid max-w-[52%] gap-1.5">
          <div className="flex items-center gap-1">
            <img src={chizzgyLogo} alt="" decoding="async" draggable={false} className="size-7 shrink-0 object-contain invert dark:invert-0" />
            <span className="auth-brand-title">chizzgy</span>
          </div>
          <h1 className="text-[0.8125rem] font-normal text-muted-foreground">{title}</h1>
        </div>
        <AuthMascots />
      </header>
      <div className={footer ? 'relative z-10 -mx-px grid gap-4 rounded-xl border bg-background/40 p-6' : 'relative z-10 -mx-px -mb-px grid gap-4 rounded-xl border bg-background/40 p-6'}>
        <div className="grid gap-1.5">
          <p className="text-xs font-medium text-muted-foreground">Step {step} of 2</p>
          <div className="grid gap-1.5 text-[0.8125rem] leading-[1.55] text-muted-foreground">{description}</div>
        </div>
        {children}
      </div>
      {footer ? <div className="px-6 py-4 text-center text-[0.8125rem] text-muted-foreground">{footer}</div> : null}
    </>
  )
  return (
    <AuthCard className="p-0">
      {onSubmit ? <form onSubmit={onSubmit}>{body}</form> : body}
    </AuthCard>
  )
}

function WorkspaceStep({ onCreated }: { onCreated: (workspaceId: string) => void }) {
  const createWorkspace = useCreateWorkspace()
  const isOperator = useIsInstallationAdmin()
  const [name, setName] = useState('')
  const trialNote = newWorkspaceTrialNote(useAccountTrial().data)
  return (
    <OnboardingShell
      step={1}
      title="Create your workspace"
      description={
        <>
          <p>A workspace is where your team works together. It holds your projects, tasks, documents and chat.</p>
          <p>You can invite people and add more workspaces later.</p>
        </>
      }
      onSubmit={(event) => {
        event.preventDefault()
        if (!name.trim() || createWorkspace.isPending) return
        createWorkspace.mutate(name.trim(), { onSuccess: (workspace) => onCreated(workspace.id) })
      }}
      footer={
        /* Admin and the account settings work without a workspace: there, a person can also delete their account. */
        isOperator
          ? <Link to="/admin" className="font-medium text-foreground hover:underline">Back to Admin</Link>
          : <Link to="/profile" className="font-medium text-foreground hover:underline">Account settings</Link>
      }
    >
      <Field>
        <FieldLabel htmlFor="onboarding-workspace">Workspace name</FieldLabel>
        <Input id="onboarding-workspace" required autoFocus placeholder="Acme Inc." value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      {trialNote ? <p className="-mt-2 text-[0.8125rem] text-muted-foreground">{trialNote}</p> : null}
      {createWorkspace.isError ? <p role="alert" className="text-[0.8125rem] text-destructive">{problemText(createWorkspace.error, 'The workspace could not be created.')}</p> : null}
      <Button type="submit" size="lg" disabled={createWorkspace.isPending || !name.trim()}>{createWorkspace.isPending ? 'Please wait…' : 'Create workspace'}</Button>
    </OnboardingShell>
  )
}

function ProjectStep({ workspaceId }: { workspaceId: string }) {
  const projects = useProjects(workspaceId)
  const project = projects.data?.[0]
  if (projects.isError) {
    return (
      <OnboardingShell step={2} title="Set up your first project" description={<p role="alert">The project could not be loaded.</p>}>
        <Button size="lg" className="w-full" onClick={() => void projects.refetch()}>Retry</Button>
      </OnboardingShell>
    )
  }
  if (!project) return <AuthCard><p className="text-[0.8125rem] text-muted-foreground"><LoadingText>Loading…</LoadingText></p></AuthCard>
  return <ProjectForm workspaceId={workspaceId} project={project} />
}

function ProjectForm({ workspaceId, project }: { workspaceId: string; project: Project }) {
  const navigate = useNavigate()
  const updateProject = useUpdateProject(workspaceId, project.id)
  const [draft, setDraft] = useState({ name: '', key: '', color: project.color })
  // The tag follows the name until the person edits it.
  const [keyEdited, setKeyEdited] = useState(false)
  const name = draft.name.trim()
  const key = draft.key
  const finish = () => navigate(`/tasks?workspace=${encodeURIComponent(workspaceId)}&project=${encodeURIComponent(project.id)}`, { replace: true })
  return (
    <OnboardingShell
      step={2}
      title="Set up your first project"
      description={
        <>
          <p>Projects group your tasks. Each project has a tag that starts its task IDs, such as <span className="font-mono text-foreground">{key || 'WEB'}-1</span>.</p>
          <p>Every project starts with a workflow: Backlog, Todo, In Progress, Done, Cancelled and Duplicate. You can change it and add more projects later.</p>
        </>
      }
      onSubmit={(event) => {
        event.preventDefault()
        if (!name || !key || updateProject.isPending) return
        updateProject.mutate({ name, key, color: draft.color, expected_version: project.version }, { onSuccess: finish })
      }}
      footer={<button type="button" onClick={finish} className="cursor-pointer font-medium text-foreground hover:underline">Skip, keep “{project.name}”</button>}
    >
      <Field>
        <FieldLabel htmlFor="onboarding-project">Project name</FieldLabel>
        <Input id="onboarding-project" required autoFocus placeholder="Website" value={draft.name} onChange={(event) => {
          const value = event.target.value
          setDraft((current) => ({ ...current, name: value, key: keyEdited ? current.key : suggestedProjectKey(value) }))
        }} />
      </Field>
      <Field>
        <FieldLabel htmlFor="onboarding-project-key">Tag</FieldLabel>
        <Input id="onboarding-project-key" required maxLength={5} placeholder="WEB" value={draft.key} onChange={(event) => {
          setKeyEdited(true)
          setDraft((current) => ({ ...current, key: event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') }))
        }} />
      </Field>
      <div className="grid gap-2">
        <span className="text-sm font-medium">Color</span>
        <div className="flex flex-wrap gap-2">
          {PROJECT_COLORS.map((color) => (
            <ColorSwatch
              key={color}
              color={color}
              size="sm"
              title={color}
              aria-label={`Color ${color}`}
              aria-pressed={draft.color.toLowerCase() === color}
              onClick={() => setDraft((current) => ({ ...current, color }))}
            >
              {draft.color.toLowerCase() === color ? <Check className="size-3" /> : null}
            </ColorSwatch>
          ))}
        </div>
      </div>
      {updateProject.isError ? <p role="alert" className="text-[0.8125rem] text-destructive">{problemText(updateProject.error, 'The project could not be saved.')}</p> : null}
      <Button type="submit" size="lg" disabled={updateProject.isPending || !name || !key}>{updateProject.isPending ? 'Please wait…' : 'Create project'}</Button>
    </OnboardingShell>
  )
}
