import { supabase } from './supabase'

const PENDING_SURVEY_KEY = 'skillbiz_pending_survey_claim_v1'

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
}

async function hashToken(token) {
  const data = new TextEncoder().encode(token)
  const digest = await crypto.subtle.digest('SHA-256', data)

  return Array.from(new Uint8Array(digest))
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('')
}

// Prevent accidental collection of direct contact details.
function removeContactFields(value) {
  if (Array.isArray(value)) {
    return value.map(removeContactFields)
  }

  if (!value || typeof value !== 'object') {
    return value
  }

  const blocked = new Set([
    'name',
    'fullname',
    'firstname',
    'lastname',
    'email',
    'phone',
    'phonenumber',
    'address',
    'streetaddress'
  ])

  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !blocked.has(key.toLowerCase().replace(/[^a-z]/g, '')))
      .map(([key, item]) => [key, removeContactFields(item)])
  )
}

export async function savePreSignupSurvey(survey) {
  if (!survey || survey.consent_given !== true) {
    throw new Error('Research consent is required before saving this survey.')
  }

  if (!crypto?.subtle || !crypto?.getRandomValues) {
    throw new Error('Secure browser cryptography is unavailable.')
  }

  const surveyId = crypto.randomUUID()
  const claimToken = randomToken()
  const claimHash = await hashToken(claimToken)

  const pendingClaim = {
    surveyId,
    claimToken
  }

  // Save the claim information before submitting the survey.
  localStorage.setItem(PENDING_SURVEY_KEY, JSON.stringify(pendingClaim))

  const payload = {
    id: surveyId,
    answers: removeContactFields(survey.answers || {}),
    business_type: survey.business_type || null,
    work_type: survey.work_type || null,
    location_city: survey.location_city || null,
    experience_level: survey.experience_level || null,
    challenges: survey.challenges || [],
    goals: survey.goals || [],
    discovery_source: survey.discovery_source || null,
    consent_given: true,
    consent_version: 'v1',
    consented_at: new Date().toISOString(),
    claim_token_hash: `\\x${claimHash}`
  }

  const { error } = await supabase
    .from('pre_signup_surveys')
    .insert(payload)

  if (error) {
    localStorage.removeItem(PENDING_SURVEY_KEY)
    throw error
  }

  return {
    success: true,
    surveyId
  }
}

export async function claimPendingPreSignupSurvey() {
  const stored = localStorage.getItem(PENDING_SURVEY_KEY)

  if (!stored) {
    return { success: true, claimed: false }
  }

  let pending

  try {
    pending = JSON.parse(stored)
  } catch {
    localStorage.removeItem(PENDING_SURVEY_KEY)
    throw new Error('The saved survey claim information is invalid.')
  }

  if (!pending?.surveyId || !pending?.claimToken) {
    localStorage.removeItem(PENDING_SURVEY_KEY)
    throw new Error('The saved survey claim information is incomplete.')
  }

  const { data, error } = await supabase.rpc(
    'claim_pre_signup_survey',
    {
      p_survey_id: pending.surveyId,
      p_claim_token: pending.claimToken
    }
  )

  if (error) throw error

  if (data === true) {
    localStorage.removeItem(PENDING_SURVEY_KEY)

    return {
      success: true,
      claimed: true
    }
  }

  return {
    success: true,
    claimed: false
  }
}
