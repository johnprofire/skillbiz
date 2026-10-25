import { useCallback, useEffect, useState } from 'react'
import {
  Users, FolderKanban, ListTodo, Plus, RefreshCw,
  CalendarDays, CircleAlert, CheckCircle2, Clock3, Mail
} from 'lucide-react'
import { supabase } from './lib/supabase'
import './TeamWorkspace.css'

const STATUSES = [
  { value: 'todo', label: 'To Do' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'in_review', label: 'In Review' },
  { value: 'completed', label: 'Completed' },
]

const PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
]

const ROLES = {
  owner: 'Owner',
  admin: 'Admin',
  project_manager: 'Project Manager',
  member: 'Member',
  viewer: 'Viewer',
}

export default function TeamWorkspace({ user }) {
  const [workspace, setWorkspace] = useState(null)
  const [memberships, setMemberships] = useState([])
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState(
    () => localStorage.getItem(`skillbiz_team_workspace_${user?.id}`) || '',
  )
  const [joinCode, setJoinCode] = useState('')
  const [membership, setMembership] = useState(null)
  const [members, setMembers] = useState([])
  const [memberNames, setMemberNames] = useState({})
  const [projects, setProjects] = useState([])
  const [tasks, setTasks] = useState([])
  const [view, setView] = useState('overview')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [inviteForm, setInviteForm] = useState({ email: '', role: 'member' })
  const [teamInviteToken, setTeamInviteToken] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    const token = params.get('teamInvite') || params.get('token')
    if (token) sessionStorage.setItem('skillbizTeamInvite', token)
    return token || sessionStorage.getItem('skillbizTeamInvite') || ''
  })
  const [workspaceForm, setWorkspaceForm] = useState({
    name: '',
    description: '',
  })
  const [projectForm, setProjectForm] = useState({
    name: '',
    description: '',
  })
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    project_id: '',
    assignee_id: '',
    priority: 'medium',
    due_date: '',
  })

  const canManage = ['owner', 'admin', 'project_manager'].includes(
    membership?.role,
  )

  const loadWorkspace = useCallback(async (preferredWorkspaceId = selectedWorkspaceId) => {
    if (!user?.id) return

    setLoading(true)
    setError('')

    try {
      const { data: ownMemberships, error: memberError } = await supabase
        .from('team_members')
        .select('id, workspace_id, user_id, role, joined_at')
        .eq('user_id', user.id)
        .order('joined_at', { ascending: true })

      if (memberError) throw memberError

      const availableMemberships = ownMemberships || []

      let membershipsWithNames = availableMemberships

      if (availableMemberships.length > 0) {
        const workspaceIds = availableMemberships.map(
          (item) => item.workspace_id,
        )

        const { data: workspaceOptions, error: optionsError } = await supabase
          .from('team_workspaces')
          .select('id, name')
          .in('id', workspaceIds)

        if (optionsError) throw optionsError

        membershipsWithNames = availableMemberships.map((item) => ({
          ...item,
          workspace_name:
            workspaceOptions?.find(
              (option) => option.id === item.workspace_id,
            )?.name || 'Team workspace',
        }))
      }

      setMemberships(membershipsWithNames)

      if (!availableMemberships.length) {
        setWorkspace(null)
        setMembership(null)
        setMembers([])
        setProjects([])
        setTasks([])
        setSelectedWorkspaceId('')
        localStorage.removeItem(`skillbiz_team_workspace_${user.id}`)
        return
      }

      const chosenMembership =
        availableMemberships.find((item) => item.workspace_id === preferredWorkspaceId)
        || availableMemberships[0]

      const { data: currentWorkspace, error: workspaceError } = await supabase
        .from('team_workspaces')
        .select('id, name, description, owner_id, created_at, team_code')
        .eq('id', chosenMembership.workspace_id)
        .single()

      if (workspaceError) throw workspaceError

      const [membersResult, projectsResult, tasksResult] = await Promise.all([
        supabase
          .from('team_members')
          .select('id, workspace_id, user_id, role, joined_at')
          .eq('workspace_id', currentWorkspace.id)
          .order('joined_at', { ascending: true }),
        supabase
          .from('team_projects')
          .select('id, workspace_id, name, description, status, created_at')
          .eq('workspace_id', currentWorkspace.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('team_tasks')
          .select('id, workspace_id, project_id, title, description, status, priority, assignee_id, created_by, due_date, created_at')
          .eq('workspace_id', currentWorkspace.id)
          .order('created_at', { ascending: false }),
      ])

      if (membersResult.error) throw membersResult.error

      const workspaceMemberIds = (membersResult.data || [])
        .map((member) => member.user_id)
        .filter(Boolean)

      let loadedMemberNames = {}
      if (workspaceMemberIds.length) {
        const profileNamesResult = await supabase
          .from('worker_profiles')
          .select('user_id, full_name')
          .in('user_id', workspaceMemberIds)

        if (profileNamesResult.error) {
          console.warn('Could not load team profile names:', profileNamesResult.error.message)
        } else {
          loadedMemberNames = Object.fromEntries(
            (profileNamesResult.data || [])
              .filter((profile) => profile.full_name?.trim())
              .map((profile) => [profile.user_id, profile.full_name.trim()])
          )
        }
      }

      if (projectsResult.error) throw projectsResult.error
      if (projectsResult.error) throw projectsResult.error
      if (tasksResult.error) throw tasksResult.error

      setMembership(chosenMembership)
      setWorkspace(currentWorkspace)
      setSelectedWorkspaceId(currentWorkspace.id)
      localStorage.setItem(`skillbiz_team_workspace_${user.id}`, currentWorkspace.id)
      setMembers(membersResult.data || [])
      setMemberNames(loadedMemberNames)
      setProjects(projectsResult.data || [])
      setTasks(tasksResult.data || [])
    } catch (err) {
      setError(err.message || 'Could not load your team workspace.')
    } finally {
      setLoading(false)
    }
  }, [user?.id, selectedWorkspaceId])

  useEffect(() => {
    loadWorkspace()
  }, [loadWorkspace])

  async function sendInvitation(event) {
    event.preventDefault()
    if (!workspace || !['owner', 'admin'].includes(membership?.role)) return

    setSaving(true)
    setError('')
    setNotice('')

    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession()
      if (sessionError) throw sessionError

      const accessToken = sessionData.session?.access_token
      if (!accessToken) throw new Error('Please sign in again.')

      const response = await fetch('/api/team-invitations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          workspace_id: workspace.id,
          email: inviteForm.email.trim(),
          role: inviteForm.role,
        }),
      })

      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.error || 'Could not send invitation.')

      setInviteForm({ email: '', role: 'member' })
      setNotice('Invitation email sent successfully.')
    } catch (err) {
      setError(err.message || 'Could not send invitation.')
    } finally {
      setSaving(false)
    }
  }

  async function acceptInvitation(event) {
    event.preventDefault()
    if (!teamInviteToken) return

    setSaving(true)
    setError('')
    setNotice('')

    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession()
      if (sessionError) throw sessionError

      const accessToken = sessionData.session?.access_token
      if (!accessToken) throw new Error('Please sign in before accepting the invitation.')

      const response = await fetch('/api/team-invitations-accept', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ token: teamInviteToken }),
      })

      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.error || 'Could not accept invitation.')

      window.history.replaceState({}, '', window.location.pathname)
      setTeamInviteToken('')
      sessionStorage.removeItem('skillbizTeamInvite')
      setNotice('You joined the team successfully.')
      await loadWorkspace()
    } catch (err) {
      setError(err.message || 'Could not accept invitation.')
    } finally {
      setSaving(false)
    }
  }

  async function joinWorkspace(event) {
    event.preventDefault()
    const code = joinCode.trim().toUpperCase()

    if (!/^[A-Z0-9]{9}$/.test(code)) {
      setError('Enter the 9-character team code.')
      return
    }

    setSaving(true)
    setError('')
    setNotice('')

    try {
      const { data, error: joinError } = await supabase.rpc(
        'join_team_by_code',
        { p_team_code: code },
      )

      if (joinError) throw joinError
      if (!data?.success || !data?.workspace_id) {
        throw new Error('Could not join this workspace. Check the code and try again.')
      }

      setJoinCode('')
      setSelectedWorkspaceId(data.workspace_id)
      localStorage.setItem(
        `skillbiz_team_workspace_${user.id}`,
        data.workspace_id,
      )
      setNotice(
        data.already_member
          ? `You're already a member of ${data.workspace_name}.`
          : `You joined ${data.workspace_name} successfully.`,
      )
      await loadWorkspace(data.workspace_id)
    } catch (err) {
      setError(err.message || 'Could not join the workspace.')
    } finally {
      setSaving(false)
    }
  }

  async function createWorkspace(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')

    try {
      const { data: newWorkspaceId, error: createError } = await supabase.rpc(
        'create_team_workspace',
        {
          p_name: workspaceForm.name.trim(),
          p_description: workspaceForm.description.trim(),
        },
      )

      if (createError) throw createError

      if (newWorkspaceId) {
        setSelectedWorkspaceId(newWorkspaceId)
        localStorage.setItem(
          `skillbiz_team_workspace_${user.id}`,
          newWorkspaceId,
        )
      }

      setWorkspaceForm({ name: '', description: '' })
      setNotice('Workspace created successfully.')
      await loadWorkspace()
    } catch (err) {
      setError(err.message || 'Could not create workspace.')
    } finally {
      setSaving(false)
    }
  }

  async function createProject(event) {
    event.preventDefault()
    if (!workspace || !canManage) return

    setSaving(true)
    setError('')
    setNotice('')

    try {
      const { error: insertError } = await supabase
        .from('team_projects')
        .insert({
          workspace_id: workspace.id,
          name: projectForm.name.trim(),
          description: projectForm.description.trim(),
          created_by: user.id,
        })

      if (insertError) throw insertError

      setProjectForm({ name: '', description: '' })
      setNotice('Project created.')
      await loadWorkspace()
    } catch (err) {
      setError(err.message || 'Could not create project.')
    } finally {
      setSaving(false)
    }
  }

  async function createTask(event) {
    event.preventDefault()
    if (!workspace || !membership) return

    setSaving(true)
    setError('')
    setNotice('')

    try {
      const payload = {
        workspace_id: workspace.id,
        title: taskForm.title.trim(),
        description: taskForm.description.trim(),
        project_id: taskForm.project_id || null,
        assignee_id: taskForm.assignee_id || null,
        priority: taskForm.priority,
        due_date: taskForm.due_date || null,
        created_by: user.id,
      }

      const { error: insertError } = await supabase
        .from('team_tasks')
        .insert(payload)

      if (insertError) throw insertError

      setTaskForm({
        title: '',
        description: '',
        project_id: '',
        assignee_id: '',
        priority: 'medium',
        due_date: '',
      })
      setNotice('Task created.')
      setView('tasks')
      await loadWorkspace()
    } catch (err) {
      setError(err.message || 'Could not create task.')
    } finally {
      setSaving(false)
    }
  }

  async function updateTaskStatus(task, status) {
    setError('')
    setNotice('')

    const { error: updateError } = await supabase
      .from('team_tasks')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', task.id)
      .eq('workspace_id', workspace.id)

    if (updateError) {
      setError(updateError.message || 'Could not update task.')
      return
    }

    setTasks((current) =>
      current.map((item) => item.id === task.id ? { ...item, status } : item),
    )
    setNotice('Task status updated.')
  }

  function displayName(userId) {
    if (!userId) return 'Unassigned'
    if (memberNames[userId]) return memberNames[userId]
    if (userId === user.id) {
      return user.user_metadata?.full_name || user.email || 'You'
    }
    const member = members.find((item) => item.user_id === userId)
    return member?.user_id === user.id
      ? (user.user_metadata?.full_name || user.email || 'You')
      : `Team member · ${String(userId).slice(0, 8)}`
  }

  const completedTasks = tasks.filter((task) => task.status === 'completed').length
  const overdueTasks = tasks.filter(
    (task) =>
      task.due_date &&
      task.due_date < new Date().toISOString().slice(0, 10) &&
      task.status !== 'completed',
  ).length

  if (loading) {
    return (
      <section className="team-page">
        <div className="team-empty">
          <RefreshCw className="team-spin" size={24} />
          <p>Loading Team Workspace…</p>
        </div>
      </section>
    )
  }

  if (!workspace) {
    return (
      <section className="team-page">
        <header className="team-heading">
          <div>
            <span className="section-label">COLLABORATION</span>
            <h2>Team Workspace</h2>
            <p>Bring your people, projects and daily work together.</p>
          </div>
        </header>

        {error && <div className="team-alert team-alert-error"><CircleAlert size={17} />{error}</div>}
        {notice && <div className="team-alert team-alert-success"><CheckCircle2 size={17} />{notice}</div>}

        {teamInviteToken && (
          <section className="team-card team-invitation-card">
            <h3>You've been invited to a team</h3>
            <p>Sign in with the email address that received the invitation, then accept to join the workspace.</p>
            <form onSubmit={acceptInvitation}>
              <button className="team-primary" type="submit" disabled={saving}>
                <CheckCircle2 size={17} />
                {saving ? 'Accepting…' : 'Accept invitation'}
              </button>
              <button
                className="team-secondary"
                type="button"
                disabled={saving}
                onClick={() => {
                  window.history.replaceState({}, '', window.location.pathname)
                  setTeamInviteToken('')
                }}
              >
                Dismiss
              </button>
            </form>
          </section>
        )}

        <section className="team-card team-join-card">
          <h3>Join an existing team</h3>
          <p>Enter the 9-character code shared by your team owner.</p>
          <form className="team-inline-form" onSubmit={joinWorkspace}>
            <label>
              Team code
              <input
                required
                minLength={9}
                maxLength={9}
                autoCapitalize="characters"
                autoComplete="off"
                value={joinCode}
                onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
                placeholder="ABC234XYZ"
              />
            </label>
            <button className="team-primary" type="submit" disabled={saving}>
              {saving ? 'Joining…' : 'Join team'}
            </button>
          </form>
        </section>

        <div className="team-welcome">
          <div className="team-welcome-icon"><Users size={28} /></div>
          <h3>Create your first workspace</h3>
          <p>Set up a shared space for your staff and projects.</p>

          <form className="team-form" onSubmit={createWorkspace}>
            <label>
              Workspace name
              <input
                required
                minLength={2}
                maxLength={100}
                value={workspaceForm.name}
                onChange={(event) => setWorkspaceForm({
                  ...workspaceForm,
                  name: event.target.value,
                })}
                placeholder="e.g. My Business Team"
              />
            </label>
            <label>
              Description <span className="team-optional">(optional)</span>
              <textarea
                maxLength={1000}
                value={workspaceForm.description}
                onChange={(event) => setWorkspaceForm({
                  ...workspaceForm,
                  description: event.target.value,
                })}
                placeholder="What will your team work on?"
                rows={3}
              />
            </label>
            <button className="team-primary" disabled={saving} type="submit">
              <Plus size={17} /> {saving ? 'Creating…' : 'Create workspace'}
            </button>
          </form>
        </div>
      </section>
    )
  }

  return (
    <section className="team-page">
      <header className="team-heading">
        <div>
          <span className="section-label">COLLABORATION</span>
          <h2>{workspace.name}</h2>
          <p>{workspace.description || 'Manage projects, tasks and your team in one place.'}</p>
        </div>
        <button className="team-secondary" type="button" onClick={loadWorkspace}>
          <RefreshCw size={16} /> Refresh
        </button>
      </header>

      {error && <div className="team-alert team-alert-error"><CircleAlert size={17} />{error}</div>}
      {notice && <div className="team-alert team-alert-success"><CheckCircle2 size={17} />{notice}</div>}

      <section className="team-card team-workspace-tools">
        <div className="team-card-heading">
          <div>
            <h3>Your workspaces</h3>
            <p>Switch between teams or join another workspace.</p>
          </div>
        </div>

        {memberships.length > 1 && (
          <label className="team-workspace-select">
            Current workspace
            <select
              value={workspace.id}
              onChange={async (event) => {
                const nextId = event.target.value
                setSelectedWorkspaceId(nextId)
                localStorage.setItem(
                  `skillbiz_team_workspace_${user.id}`,
                  nextId,
                )
                await loadWorkspace(nextId)
              }}
              disabled={loading || saving}
            >
              {memberships.map((item) => (
                <option key={item.workspace_id} value={item.workspace_id}>
                  {`${item.workspace_name || (item.workspace_id === workspace.id ? workspace.name : 'Team workspace')} (${ROLES[item.role] || item.role})`}
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="team-code-box">
          <div>
            <strong>Team join code</strong>
            <p>Share this code with people you want to invite.</p>
            <code>{workspace.team_code || 'Code unavailable'}</code>
          </div>
          <button
            className="team-secondary"
            type="button"
            disabled={!workspace.team_code}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(workspace.team_code)
                setNotice('Team code copied.')
                setError('')
              } catch {
                setError('Could not copy automatically. Select and copy the code instead.')
              }
            }}
          >
            Copy code
          </button>
        </div>

        <form className="team-inline-form" onSubmit={joinWorkspace}>
          <label>
            Join another team
            <input
              required
              minLength={9}
              maxLength={9}
              autoCapitalize="characters"
              autoComplete="off"
              value={joinCode}
              onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
              placeholder="Enter 9-character code"
            />
          </label>
          <button className="team-primary" type="submit" disabled={saving}>
            {saving ? 'Joining…' : 'Join team'}
          </button>
        </form>
      </section>

      {teamInviteToken && (
        <section className="team-card team-invitation-card">
          <h3>Team invitation</h3>
          <p>Accept this invitation using the account registered with the invited email address.</p>
          <form onSubmit={acceptInvitation}>
            <button className="team-primary" type="submit" disabled={saving}>
              <CheckCircle2 size={17} />
              {saving ? 'Accepting…' : 'Accept invitation'}
            </button>
            <button
              className="team-secondary"
              type="button"
              disabled={saving}
              onClick={() => {
                window.history.replaceState({}, '', window.location.pathname)
                setTeamInviteToken('')
              }}
            >
              Dismiss
            </button>
          </form>
        </section>
      )}

      <div className="team-stats">
        <article className="team-stat">
          <span><Users size={19} /></span>
          <small>Team members</small>
          <strong>{members.length}</strong>
        </article>
        <article className="team-stat">
          <span><FolderKanban size={19} /></span>
          <small>Projects</small>
          <strong>{projects.length}</strong>
        </article>
        <article className="team-stat">
          <span><ListTodo size={19} /></span>
          <small>Open tasks</small>
          <strong>{tasks.filter((task) => task.status !== 'completed').length}</strong>
        </article>
        <article className="team-stat">
          <span><Clock3 size={19} /></span>
          <small>Completed</small>
          <strong>{completedTasks}</strong>
        </article>
      </div>

      <nav className="team-tabs" aria-label="Team workspace pages">
        {[
          ['overview', 'Overview'],
          ['projects', 'Projects'],
          ['tasks', 'Tasks'],
          ['members', 'Members'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={view === id ? 'active' : ''}
            onClick={() => setView(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {view === 'overview' && (
        <div className="team-content-grid">
          <section className="team-card">
            <div className="team-card-heading">
              <div><h3>Recent tasks</h3><p>Your team's latest work</p></div>
              <button className="team-text-button" onClick={() => setView('tasks')} type="button">View all</button>
            </div>
            {tasks.length === 0 ? (
              <p className="team-muted">Your team's tasks will appear here.</p>
            ) : tasks.slice(0, 5).map((task) => (
              <article className="team-task-row" key={task.id}>
                <div className="team-task-info">
                  <strong>{task.title}</strong>
                  <small>{displayName(task.assignee_id)}</small>
                </div>
                <span className={`team-status status-${task.status}`}>{STATUSES.find((item) => item.value === task.status)?.label || task.status}</span>
              </article>
            ))}
          </section>

          <section className="team-card">
            <div className="team-card-heading"><div><h3>Workspace snapshot</h3><p>How things are going</p></div></div>
            <div className="team-snapshot-line"><span>Active projects</span><strong>{projects.filter((project) => project.status === 'active').length}</strong></div>
            <div className="team-snapshot-line"><span>Tasks needing attention</span><strong>{tasks.filter((task) => task.status !== 'completed').length}</strong></div>
            <div className="team-snapshot-line"><span>Overdue tasks</span><strong className={overdueTasks ? 'team-danger' : ''}>{overdueTasks}</strong></div>
            <div className="team-snapshot-line"><span>Your role</span><strong>{ROLES[membership?.role] || 'Member'}</strong></div>
            <button className="team-primary team-full-button" type="button" onClick={() => setView('tasks')}>
              <ListTodo size={17} /> Open tasks
            </button>
          </section>
        </div>
      )}

      {view === 'projects' && (
        <div className="team-card">
          <div className="team-card-heading">
            <div><h3>Projects</h3><p>Organise work into shared projects.</p></div>
          </div>
          {canManage && (
            <form className="team-inline-form" onSubmit={createProject}>
              <label>Project name<input required minLength={2} maxLength={120} value={projectForm.name} onChange={(event) => setProjectForm({ ...projectForm, name: event.target.value })} placeholder="New project" /></label>
              <label>Description<input value={projectForm.description} maxLength={1000} onChange={(event) => setProjectForm({ ...projectForm, description: event.target.value })} placeholder="What needs to be done?" /></label>
              <button className="team-primary" disabled={saving} type="submit"><Plus size={16} /> Add project</button>
            </form>
          )}
          <div className="team-project-grid">
            {projects.length === 0 ? <p className="team-muted">No projects yet.</p> : projects.map((project) => (
              <article className="team-project-card" key={project.id}>
                <span className="team-project-icon"><FolderKanban size={20} /></span>
                <h4>{project.name}</h4>
                <p>{project.description || 'No description provided.'}</p>
                <div className="team-project-footer">
                  <span>{tasks.filter((task) => task.project_id === project.id).length} tasks</span>
                  <span className={`team-status status-${project.status}`}>{project.status}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {view === 'tasks' && (
        <div className="team-card">
          <div className="team-card-heading"><div><h3>Team tasks</h3><p>Create tasks and track progress.</p></div></div>
          <form className="team-task-form" onSubmit={createTask}>
            <label>Task title<input required minLength={2} maxLength={200} value={taskForm.title} onChange={(event) => setTaskForm({ ...taskForm, title: event.target.value })} placeholder="What needs to get done?" /></label>
            <label>Description<textarea rows={2} maxLength={3000} value={taskForm.description} onChange={(event) => setTaskForm({ ...taskForm, description: event.target.value })} placeholder="Add details…" /></label>
            <div className="team-form-grid">
              <label>Project<select value={taskForm.project_id} onChange={(event) => setTaskForm({ ...taskForm, project_id: event.target.value })}><option value="">No project</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>
              <label>Assign to<select value={taskForm.assignee_id} onChange={(event) => setTaskForm({ ...taskForm, assignee_id: event.target.value })}><option value="">Unassigned</option>{members.map((member) => <option key={member.user_id} value={member.user_id}>{displayName(member.user_id)} {member.user_id === user.id ? '(you)' : ''}</option>)}</select></label>
              <label>Priority<select value={taskForm.priority} onChange={(event) => setTaskForm({ ...taskForm, priority: event.target.value })}>{PRIORITIES.map((priority) => <option key={priority.value} value={priority.value}>{priority.label}</option>)}</select></label>
              <label>Due date<input type="date" value={taskForm.due_date} onChange={(event) => setTaskForm({ ...taskForm, due_date: event.target.value })} /></label>
            </div>
            <button className="team-primary" disabled={saving} type="submit"><Plus size={16} /> {saving ? 'Saving…' : 'Create task'}</button>
          </form>

          <div className="team-task-list">
            {tasks.length === 0 ? <p className="team-muted">No tasks yet. Create your first task above.</p> : tasks.map((task) => (
              <article className="team-task-card" key={task.id}>
                <div className="team-task-info">
                  <strong>{task.title}</strong>
                  {task.description && <p>{task.description}</p>}
                  <small>
                    {task.project_id ? projects.find((project) => project.id === task.project_id)?.name || 'Project' : 'No project'}
                    {' · '}{displayName(task.assignee_id)}
                    {task.due_date && <> · <CalendarDays size={13} /> {task.due_date}</>}
                  </small>
                </div>
                <div className="team-task-controls">
                  <span className={`team-priority priority-${task.priority}`}>{task.priority}</span>
                  <select aria-label={`Status for ${task.title}`} value={task.status} onChange={(event) => updateTaskStatus(task, event.target.value)}>
                    {STATUSES.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
                  </select>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {view === 'members' && (
        <div className="team-card">
          <div className="team-card-heading">
            <div><h3>Team members</h3><p>People who belong to this workspace.</p></div>
          </div>
          {['owner', 'admin'].includes(membership?.role) && (
            <form className="team-invite-form" onSubmit={sendInvitation}>
              <label>
                Email address
                <input
                  type="email"
                  required
                  maxLength={254}
                  value={inviteForm.email}
                  onChange={(event) => setInviteForm({ ...inviteForm, email: event.target.value })}
                  placeholder="colleague@example.com"
                />
              </label>
              <label>
                Team role
                <select
                  value={inviteForm.role}
                  onChange={(event) => setInviteForm({ ...inviteForm, role: event.target.value })}
                >
                  <option value="member">Member</option>
                  <option value="project_manager">Project Manager</option>
                  <option value="admin">Admin</option>
                  <option value="viewer">Viewer</option>
                </select>
              </label>
              <button className="team-primary" type="submit" disabled={saving}>
                <Mail size={16} /> {saving ? 'Sending…' : 'Invite member'}
              </button>
            </form>
          )}
          <div className="team-member-list">
            {members.map((member) => (
              <article className="team-member-row" key={member.id}>
                <span className="team-member-avatar">{displayName(member.user_id).charAt(0).toUpperCase()}</span>
                <div className="team-member-info">
                  <strong>{displayName(member.user_id)}</strong>
                  <small>Joined {new Date(member.joined_at).toLocaleDateString()}</small>
                </div>
                <span className="team-role">{ROLES[member.role] || member.role}</span>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
