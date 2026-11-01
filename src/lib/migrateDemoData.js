import { supabase as defaultSupabase } from './supabase'

const DEMO_KEYS = {
  skills: 'skillbiz_skills',
  workRecords: 'skillbiz_work_records',
  userName: 'skillbiz_user_name',
  theme: 'skillbiz_theme',
}

function readArray(key) {
  const saved = localStorage.getItem(key)

  if (!saved) return []

  const parsed = JSON.parse(saved)

  if (!Array.isArray(parsed)) {
    throw new Error(`Invalid demo data format: ${key}`)
  }

  return parsed
}

function validDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value || '')
    ? value
    : null
}

function validAmount(value) {
  const amount = Number(String(value ?? 0).replace(/,/g, ''))

  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error('A demo record contains an invalid amount.')
  }

  return amount
}

export async function migrateDemoDataToSupabase(
  userId,
  supabaseClient = defaultSupabase
) {
  if (!userId || !supabaseClient) {
    return {
      success: false,
      error: new Error('A valid user and Supabase client are required.'),
    }
  }

  try {
    // Read all anonymous demo data before making changes.
    const skills = readArray(DEMO_KEYS.skills)
    const workRecords = readArray(DEMO_KEYS.workRecords)

    const userName = (
      localStorage.getItem(DEMO_KEYS.userName) || ''
    ).trim()

    const theme = localStorage.getItem(DEMO_KEYS.theme) || 'dark'

    if (!['light', 'dark', 'street'].includes(theme)) {
      throw new Error('Invalid saved theme preference.')
    }

    // 1. Migrate skills.
    const skillRows = skills.map((skill, index) => {
      if (!skill || typeof skill !== 'object') {
        throw new Error(`Invalid skill record at position ${index + 1}.`)
      }

      const skillName = String(
        skill.name || skill.skill_name || ''
      ).trim()

      if (!skillName) {
        throw new Error(`Skill ${index + 1} has no name.`)
      }

      const experience = Number(skill.years_experience || 0)

      return {
        user_id: userId,
        skill_name: skillName,
        years_experience:
          Number.isInteger(experience) && experience >= 0
            ? experience
            : 0,
        description: [
          skill.category,
          skill.level,
          skill.description,
        ].filter(Boolean).join(' · '),
        is_demo_data: true,
        demo_migration_key: `demo-skill-${index}`,
      }
    })

    if (skillRows.length > 0) {
      const { error } = await supabaseClient
        .from('skills')
        .upsert(skillRows, {
          onConflict: 'user_id,demo_migration_key',
          ignoreDuplicates: true,
        })

      if (error) throw error
    }

    // 2. Migrate work and business records.
    const workRows = workRecords.map((record, index) => {
      if (!record || typeof record !== 'object') {
        throw new Error(`Invalid work record at position ${index + 1}.`)
      }

      const service = String(
        record.service || record.description || 'Demo transaction'
      ).trim()

      const customer = String(
        record.customer || 'Demo customer'
      ).trim()

      const recordDate = validDate(
        record.workDate || record.work_date || record.date
      )

      const amount = validAmount(record.amount)

      const status = [
        'Completed',
        'Pending',
        'Cancelled',
      ].includes(record.status)
        ? record.status
        : 'Completed'

      return {
        user_id: userId,
        service,
        customer,
        amount,
        status,
        work_date: recordDate,
        type: String(record.type || 'work'),
        description: String(
          record.description || service
        ),
        date: recordDate,
        is_demo_data: true,
        demo_migration_key: `demo-work-${index}`,
      }
    })

    if (workRows.length > 0) {
      const { error } = await supabaseClient
        .from('work_records')
        .upsert(workRows, {
          onConflict: 'user_id,demo_migration_key',
          ignoreDuplicates: true,
        })

      if (error) throw error
    }

    // 3. Preserve skills in the existing worker_profiles structure.
    const { data: existingProfile, error: profileReadError } =
      await supabaseClient
        .from('worker_profiles')
        .select('skills, full_name')
        .eq('user_id', userId)
        .maybeSingle()

    if (profileReadError) throw profileReadError

    const existingSkills = Array.isArray(existingProfile?.skills)
      ? existingProfile.skills
      : []

    const mergedSkills = [...existingSkills]

    skills.forEach((skill) => {
      const skillName = String(
        skill.name || skill.skill_name || ''
      ).trim().toLowerCase()

      const alreadyAdded = mergedSkills.some((existing) =>
        existing?.is_demo_data === true &&
        String(existing.name || existing.skill_name || '')
          .trim()
          .toLowerCase() === skillName
      )

      if (!alreadyAdded) {
        mergedSkills.push({
          ...skill,
          is_demo_data: true,
        })
      }
    })

    const profileUpdate = {
      user_id: userId,
      skills: mergedSkills,
      updated_at: new Date().toISOString(),
    }

    if (!existingProfile?.full_name && userName) {
      profileUpdate.full_name = userName
    }

    if (skills.length > 0 || userName) {
      const { error } = await supabaseClient
        .from('worker_profiles')
        .upsert(profileUpdate, {
          onConflict: 'user_id',
        })

      if (error) throw error
    }

    // 4. Save the new account's profile and theme.
    const { error: profileError } = await supabaseClient
      .from('profiles')
      .upsert({
        user_id: userId,
        display_name: userName || existingProfile?.full_name || null,
        theme,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id',
      })

    if (profileError) throw profileError

    // 5. Clear demo data ONLY after every database operation succeeds.
    localStorage.removeItem(DEMO_KEYS.skills)
    localStorage.removeItem(DEMO_KEYS.workRecords)
    localStorage.removeItem(DEMO_KEYS.userName)

    // Keep skillbiz_theme: it remains the user's active preference.

    return { success: true }

  } catch (error) {
    console.error('SkillBiz demo migration failed:', error)

    return {
      success: false,
      error,
    }
  }
}
