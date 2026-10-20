import { createClient } from '@supabase/supabase-js'
import { randomBytes, createHash } from 'node:crypto'
import nodemailer from 'nodemailer'

const allowedRoles = ['admin', 'project_manager', 'member', 'viewer']

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed.' })
  }

  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  if (!token) {
    return res.status(401).json({ error: 'Please sign in first.' })
  }

  const url = process.env.SUPABASE_URL
  const anonKey = process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const gmailUser = process.env.GMAIL_USER
  const gmailPassword = process.env.GMAIL_APP_PASSWORD
  const appBaseUrl = process.env.APP_BASE_URL

  if (!url || !anonKey || !serviceKey) {
    return res.status(500).json({ error: 'Supabase server configuration is incomplete.' })
  }

  if (!gmailUser || !gmailPassword || !appBaseUrl) {
    return res.status(500).json({ error: 'Invitation email configuration is incomplete.' })
  }

  const authClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const adminClient = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data: authData, error: authError } =
    await authClient.auth.getUser(token)

  if (authError || !authData.user) {
    return res.status(401).json({ error: 'Invalid session.' })
  }

  const user = authData.user
  const workspaceId = req.body?.workspace_id
  const email = String(req.body?.email || '').trim().toLowerCase()
  const role = req.body?.role || 'member'

  if (
    typeof workspaceId !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(workspaceId) ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !allowedRoles.includes(role)
  ) {
    return res.status(400).json({ error: 'Enter a valid email, workspace and role.' })
  }

  if (user.email?.toLowerCase() === email) {
    return res.status(400).json({ error: 'You cannot invite yourself.' })
  }

  try {
    const { data: membership, error: membershipError } = await adminClient
      .from('team_members')
      .select('role')
      .eq('workspace_id', workspaceId)
      .eq('user_id', user.id)
      .maybeSingle()

    if (membershipError) throw membershipError

    if (!membership || !['owner', 'admin'].includes(membership.role)) {
      return res.status(403).json({
        error: 'Only workspace owners and admins can invite members.',
      })
    }

    const { data: workspace, error: workspaceError } = await adminClient
      .from('team_workspaces')
      .select('id, name')
      .eq('id', workspaceId)
      .single()

    if (workspaceError || !workspace) {
      return res.status(404).json({ error: 'Workspace not found.' })
    }

    const { data: existingMembers, error: membersError } = await adminClient
      .from('team_members')
      .select('user_id')
      .eq('workspace_id', workspaceId)

    if (membersError) throw membersError

    const { data: usersPage, error: usersError } =
      await adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 })

    if (usersError) throw usersError

    const targetUser = usersPage.users.find(
      (candidate) => candidate.email?.toLowerCase() === email,
    )

    if (targetUser && existingMembers?.some((member) => member.user_id === targetUser.id)) {
      return res.status(409).json({ error: 'That person is already a team member.' })
    }

    const { data: pending, error: pendingError } = await adminClient
      .from('team_invitations')
      .select('id')
      .eq('workspace_id', workspaceId)
      .eq('email', email)
      .is('accepted_at', null)
      .gt('expires_at', new Date().toISOString())
      .limit(1)

    if (pendingError) throw pendingError
    if (pending?.length) {
      return res.status(409).json({ error: 'A valid invitation already exists for this email.' })
    }

    const rawToken = randomBytes(32).toString('hex')
    const tokenHash = createHash('sha256').update(rawToken).digest('hex')
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    const baseUrl = appBaseUrl.replace(/\/+$/, '')
    const invitationUrl = `${baseUrl}/?teamInvite=${rawToken}`

    const { data: invitation, error: insertError } = await adminClient
      .from('team_invitations')
      .insert({
        workspace_id: workspaceId,
        email,
        role,
        invited_by: user.id,
        token_hash: tokenHash,
        expires_at: expiresAt,
      })
      .select('id, email, role, expires_at, created_at')
      .single()

    if (insertError) throw insertError

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: gmailUser,
        pass: gmailPassword.replace(/\s/g, ''),
      },
    })

    try {
      await transporter.sendMail({
        from: `"SkillBiz Team" <${gmailUser}>`,
        to: email,
        subject: `You're invited to join ${workspace.name} on SkillBiz`,
        text: [
          `You've been invited to join ${workspace.name} on SkillBiz as ${role.replace('_', ' ')}.`,
          '',
          `Accept your invitation within 7 days: ${invitationUrl}`,
          '',
          'If you were not expecting this invitation, you can ignore this email.',
        ].join('\n'),
        html: `
          <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:28px;color:#17243b">
            <h1 style="color:#2563eb">You're invited to SkillBiz</h1>
            <p>You've been invited to join <strong>${escapeHtml(workspace.name)}</strong> as <strong>${escapeHtml(role.replace('_', ' '))}</strong>.</p>
            <p>Work together on projects, tasks and team activity.</p>
            <p style="margin:28px 0">
              <a href="${escapeHtml(invitationUrl)}" style="background:#2563eb;color:white;padding:13px 22px;border-radius:8px;text-decoration:none;font-weight:bold">Accept invitation</a>
            </p>
            <p>This invitation expires in 7 days. If you weren't expecting it, you can ignore this email.</p>
          </div>
        `,
      })
    } catch (mailError) {
      await adminClient
        .from('team_invitations')
        .delete()
        .eq('id', invitation.id)

      console.error('Team invitation email failed:', mailError.message)
      return res.status(502).json({
        error: 'Could not send the invitation email. Check the Gmail configuration in Vercel.',
      })
    }

    return res.status(201).json({
      invitation,
      message: 'Invitation email sent successfully.',
    })
  } catch (error) {
    console.error('Team invitation creation failed:', error.message)
    return res.status(500).json({ error: 'Could not create the invitation.' })
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character])
}
