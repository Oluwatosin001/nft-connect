import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from './supabase'
import './App.css'

type Role =
  | 'Collaboration Manager'
  | 'Community Manager'
  | 'Project Advisor'
  | 'Promotional Manager'
  | 'Marketer'
  | 'Social Media Manager'
  | 'Alpha Caller'
type Page = 'dashboard' | 'apply' | 'hire' | 'admin'
type ContactMethod = 'none' | 'email' | 'discord' | 'both'

type Pricing = {
  profile_id: string
  weekly_price: number | null
  monthly_price: number | null
  currency: string
  upfront_payment: string | null
  negotiable: boolean
}

type Professional = {
  id: string
  full_name: string
  x_username: string
  role: Role[]
  introduction: string
  responsibilities: string | null
  years_experience: number | null
  previous_projects: unknown[]
  portfolio_url: string | null
  availability: string
  public_email: string | null
  public_discord: string | null
  contact_method: ContactMethod
  verification_status: string
  pricing?: Pricing | null
}

type Application = {
  id: string
  full_name: string
  x_username: string
  discord_username: string | null
  email: string
  contact_method: ContactMethod
  role: Role[]
  introduction: string
  responsibilities: string | null
  years_experience: number | null
  portfolio_url: string | null
  previous_projects: unknown[]
  weekly_price: number
  monthly_price: number
  currency: string
  upfront_payment: string
  negotiable: boolean
  availability: string
  pricing_visibility: string
  x_verification_reply_url: string
  status: string
  created_at: string
}

type UpdateRequest = {
  id: string
  profile_id: string
  email: string | null
  requested_changes: string
  status: string
  created_at: string
  profiles?: {
    full_name: string
    x_username: string
  } | null
}

type HiringRequest = {
  id: string
  project_name: string
  project_website: string | null
  project_x_username: string | null
  contact_person: string
  contact_email: string
  public_contact_method: 'email' | 'x' | 'telegram' | null
  public_contact_value: string | null
  roles_needed: string[]
  other_role: string | null
  project_description: string
  budget_min: number | null
  budget_max: number | null
  currency: string
  engagement_type: 'One-time' | 'Part-time' | 'Full-time' | 'Ongoing'
  start_timing: string | null
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
}

const hiringRoles: Role[] = [
  'Collaboration Manager',
  'Community Manager',
  'Project Advisor',
  'Promotional Manager',
  'Marketer',
  'Social Media Manager',
  'Alpha Caller',
]

const emptyHiringForm = {
  project_name: '',
  project_website: '',
  project_x_username: '',
  contact_person: '',
  contact_email: '',
  public_contact_method: 'email' as 'email' | 'x' | 'telegram',
  public_contact_value: '',
  roles_needed: [] as Role[],
  other_role: '',
  project_description: '',
  budget_min: '',
  budget_max: '',
  currency: 'USD',
  engagement_type: 'Ongoing' as HiringRequest['engagement_type'],
  start_timing: '',
}

type ProfileReport = {
  id: string
  profile_id: string
  reason: string
  details: string | null
  status: string
  created_at: string
  profiles?: {
    full_name: string
    x_username: string
  } | null
}

const emptyForm = {
  full_name: '',
  x_username: '',
  discord_username: '',
  email: '',
  contact_method: 'none' as ContactMethod,
  role: ['Collaboration Manager'] as Role[],
  introduction: '',
  previous_projects: '',
  years_experience: '',
  portfolio_url: '',
  weekly_price: '',
  monthly_price: '',
  currency: 'USD',
  upfront_payment: '',
  negotiable: false,
  availability: '',
  pricing_visibility: 'private',
  x_verification_reply_url: '',
}

function App() {
  const [user, setUser] = useState<User | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [authLoading, setAuthLoading] = useState(true)

  const [activePage, setActivePage] = useState<Page>(() => {
  const params = new URLSearchParams(window.location.search)
  return params.get('admin') === 'login' ? 'admin' : 'dashboard'
})
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('All')

  const [professionals, setProfessionals] = useState<Professional[]>([])
  const [adminProfiles, setAdminProfiles] = useState<Professional[]>([])
  const [professionalsLoading, setProfessionalsLoading] = useState(true)
  const [selectedProfile, setSelectedProfile] = useState<Professional | null>(null)

  const [applications, setApplications] = useState<Application[]>([])
  const [updateRequests, setUpdateRequests] = useState<UpdateRequest[]>([])
  const [reports, setReports] = useState<ProfileReport[]>([])
  const [hiringRequests, setHiringRequests] = useState<HiringRequest[]>([])
  const [publicHiringRequests, setPublicHiringRequests] = useState<HiringRequest[]>([])
  const [hiringForm, setHiringForm] = useState(emptyHiringForm)
  const [hiringSubmitting, setHiringSubmitting] = useState(false)
  const [hiringMessage, setHiringMessage] = useState('')
  const [hiringDecisionLoading, setHiringDecisionLoading] = useState<string | null>(null)
  const [editingHiringRequest, setEditingHiringRequest] = useState<HiringRequest | null>(null)
  const [hiringEditMessage, setHiringEditMessage] = useState('')
  const [adminLoading, setAdminLoading] = useState(false)

  const [adminEmail, setAdminEmail] = useState('')
  const [adminPassword, setAdminPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loginLoading, setLoginLoading] = useState(false)
  const [decisionLoading, setDecisionLoading] = useState<string | null>(null)

  const [formData, setFormData] = useState(emptyForm)
  const [submitting, setSubmitting] = useState(false)
  const [submitMessage, setSubmitMessage] = useState('')

  const [updateUsername, setUpdateUsername] = useState('')
const [updateEmail, setUpdateEmail] = useState('')
const [updateText, setUpdateText] = useState('')
  const [updateMessage, setUpdateMessage] = useState('')
  const [updateLoading, setUpdateLoading] = useState(false)

  const [reportReason, setReportReason] = useState('Incorrect information')
  const [reportDetails, setReportDetails] = useState('')
  const [reportMessage, setReportMessage] = useState('')
  const [reportLoading, setReportLoading] = useState(false)
  const [reportSubmitted, setReportSubmitted] = useState(false)

  const [showUpdateForm, setShowUpdateForm] = useState(false)
  const [showReportForm, setShowReportForm] = useState(false)

  const [editingProfile, setEditingProfile] = useState<Professional | null>(null)
  const [profileSaveLoading, setProfileSaveLoading] = useState(false)
  const [profileSaveMessage, setProfileSaveMessage] = useState('')

  const loadProfessionals = async () => {
    setProfessionalsLoading(true)

    const { data, error } = await supabase
      .from('profiles')
      .select(
        'id, full_name, x_username, role, introduction, responsibilities, years_experience, previous_projects, portfolio_url, availability, public_email, public_discord, contact_method, verification_status',
      )
      .eq('verification_status', 'verified')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Could not load public profiles:', error.message)
      setProfessionalsLoading(false)
      return
    }

    const rows = data ?? []
    const profileIds = rows.map((profile) => profile.id)

    let pricingRows: Pricing[] = []

    if (profileIds.length) {
      const { data: prices, error: pricingError } = await supabase
        .from('profile_pricing')
        .select(
          'profile_id, weekly_price, monthly_price, currency, upfront_payment, negotiable',
        )
        .eq('pricing_visibility', 'public')
        .in('profile_id', profileIds)

      if (pricingError) {
        console.error('Could not load public pricing:', pricingError.message)
      } else {
        pricingRows = (prices ?? []) as typeof pricingRows
      }
    }

    const formatted = rows.map((profile) => {
      const price = pricingRows.find(
        (item) => item.profile_id === profile.id,
      )

      return {
        ...profile,
        previous_projects: Array.isArray(profile.previous_projects)
          ? profile.previous_projects
          : [],
        pricing: price
          ? {
              weekly_price: price.weekly_price,
              monthly_price: price.monthly_price,
              currency: price.currency,
              upfront_payment: price.upfront_payment,
              negotiable: price.negotiable,
            }
          : null,
      } as Professional
    })

    setProfessionals(formatted)
    setProfessionalsLoading(false)
  }

  const loadPublicHiringRequests = async () => {
    const { data, error } = await supabase
      .from('public_hiring_opportunities')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) {
      console.error('Could not load hiring opportunities:', error.message)
      return
    }
    setPublicHiringRequests((data ?? []) as HiringRequest[])
  }

  const loadAdminProfiles = async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select(
        'id, full_name, x_username, role, introduction, responsibilities, years_experience, previous_projects, portfolio_url, availability, public_email, public_discord, contact_method, verification_status',
      )
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Could not load admin profiles:', error.message)
      return
    }

    setAdminProfiles(
      (data ?? []).map((profile) => ({
        ...profile,
        previous_projects: Array.isArray(profile.previous_projects)
          ? profile.previous_projects
          : [],
      })) as Professional[],
    )
  }

  const loadAdminData = async () => {
    if (!isAdmin) return

    setAdminLoading(true)

    const [
      applicationResult,
      updateResult,
      reportResult,
      hiringResult,
    ] = await Promise.all([
      supabase
        .from('applications')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: false }),

      supabase
        .from('profile_update_requests')
        .select('*, profiles(full_name, x_username)')
        .eq('status', 'pending')
        .order('created_at', { ascending: false }),

      supabase
        .from('profile_reports')
        .select('*, profiles(full_name, x_username)')
        .eq('status', 'pending')
        .order('created_at', { ascending: false }),

      supabase
        .from('hiring_requests')
        .select('*')
        .order('created_at', { ascending: false }),
    ])

    if (applicationResult.error) {
      console.error(applicationResult.error.message)
    } else {
      setApplications((applicationResult.data ?? []) as Application[])
    }

    if (updateResult.error) {
      console.error(updateResult.error.message)
    } else {
      setUpdateRequests((updateResult.data ?? []) as UpdateRequest[])
    }

    if (reportResult.error) {
      console.error(reportResult.error.message)
    } else {
      setReports((reportResult.data ?? []) as ProfileReport[])
    }

    if (hiringResult.error) {
      console.error('Could not load hiring requests:', hiringResult.error.message)
    } else {
      setHiringRequests((hiringResult.data ?? []) as HiringRequest[])
    }

    await loadAdminProfiles()
    setAdminLoading(false)
  }

  useEffect(() => {
    loadProfessionals()
    loadPublicHiringRequests()
  }, [])

  useEffect(() => {
    let mounted = true

    const checkUser = async (currentUser: User | null) => {
      if (!mounted) return

      setUser(currentUser)

      if (!currentUser) {
        setIsAdmin(false)
        setAuthLoading(false)
        return
      }

      const { data, error } = await supabase
        .from('admin_users')
        .select('user_id')
        .eq('user_id', currentUser.id)
        .maybeSingle()

      if (!mounted) return

      setIsAdmin(!error && !!data)
      setAuthLoading(false)
    }

    supabase.auth.getSession().then(({ data }) => {
      checkUser(data.session?.user ?? null)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      checkUser(session?.user ?? null)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (isAdmin) loadAdminData()
  }, [isAdmin])

  const filteredProfessionals = useMemo(() => {
    const term = search.trim().toLowerCase()

    return professionals
  .filter((person) => {
      const matchesSearch =
        person.full_name.toLowerCase().includes(term) ||
        person.x_username.toLowerCase().includes(term)

      const matchesRole =
  activeFilter === 'All' ||
  person.role.includes(activeFilter as Role)

      return matchesSearch && matchesRole
  })
  .sort((a, b) =>
    a.full_name.localeCompare(b.full_name, undefined, {
      sensitivity: 'base',
    })
  )
  }, [professionals, search, activeFilter])

  const handleApplicationSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    if (submitting) return

    setSubmitting(true)
    setSubmitMessage('')

    const payload = {
      ...formData,
      x_username: formData.x_username.replace(/^@/, '').trim(),
      previous_projects: formData.previous_projects
        .split('\n')
        .map((item) => item.trim())
        .filter(Boolean),
      discord_username: formData.discord_username.trim() || null,
      years_experience: formData.years_experience
        ? Number(formData.years_experience)
        : null,
      weekly_price: Number(formData.weekly_price),
      monthly_price: Number(formData.monthly_price),
      portfolio_url: formData.portfolio_url.trim() || null,
      x_verification_reply_url:
        formData.x_verification_reply_url.trim(),
      status: 'pending',
    }

    const { error } = await supabase
      .from('applications')
      .insert(payload)

    if (error) {
      setSubmitMessage(`Could not submit application: ${error.message}`)
    } else {
      setSubmitMessage(
        'Application submitted successfully! It is now pending review.',
      )
      setFormData(emptyForm)
    }

    setSubmitting(false)
  }

  const submitHiringRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (hiringSubmitting) return
    if (!hiringForm.roles_needed.length && !hiringForm.other_role.trim()) {
      setHiringMessage('Please select at least one role or enter a custom role.')
      return
    }
    if (hiringForm.budget_min && hiringForm.budget_max && Number(hiringForm.budget_max) < Number(hiringForm.budget_min)) {
      setHiringMessage('Maximum budget cannot be lower than minimum budget.')
      return
    }
    setHiringSubmitting(true)
    setHiringMessage('')
    const { error } = await supabase.from('hiring_requests').insert({
      project_name: hiringForm.project_name.trim(),
      project_website: hiringForm.project_website.trim() || null,
      project_x_username: hiringForm.project_x_username.replace(/^@/, '').trim() || null,
      contact_person: hiringForm.contact_person.trim(),
      contact_email: hiringForm.contact_email.trim(),
      public_contact_method: hiringForm.public_contact_method,
      public_contact_value: hiringForm.public_contact_value.trim().replace(/^@/, ''),
      roles_needed: hiringForm.roles_needed,
      other_role: hiringForm.other_role.trim() || null,
      project_description: hiringForm.project_description.trim(),
      budget_min: hiringForm.budget_min === '' ? null : Number(hiringForm.budget_min),
      budget_max: hiringForm.budget_max === '' ? null : Number(hiringForm.budget_max),
      currency: hiringForm.currency,
      engagement_type: hiringForm.engagement_type,
      start_timing: hiringForm.start_timing.trim() || null,
      status: 'pending',
    })
    if (error) setHiringMessage(`Could not submit request: ${error.message}`)
    else {
      setHiringMessage('Your hiring request has been submitted and is pending admin review. Once approved, it will appear in Hiring Opportunities.')
      setHiringForm(emptyHiringForm)
    }
    setHiringSubmitting(false)
  }

  const reviewHiringRequest = async (request: HiringRequest, status: 'approved' | 'rejected') => {
    setHiringDecisionLoading(request.id)
    const { error } = await supabase.from('hiring_requests').update({ status }).eq('id', request.id)
    if (error) alert(`Could not update hiring request: ${error.message}`)
    else {
      await Promise.all([loadAdminData(), loadPublicHiringRequests()])
      alert(`Hiring request ${status}.`)
    }
    setHiringDecisionLoading(null)
  }

  const deleteHiringRequest = async (request: HiringRequest) => {
    if (!window.confirm(`Delete the hiring request from ${request.project_name}? This cannot be undone.`)) return
    const { error } = await supabase.from('hiring_requests').delete().eq('id', request.id)
    if (error) alert(`Could not delete hiring request: ${error.message}`)
    else {
      setHiringRequests((items) => items.filter((item) => item.id !== request.id))
      await loadPublicHiringRequests()
      if (editingHiringRequest?.id === request.id) setEditingHiringRequest(null)
    }
  }

  const saveHiringEdits = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!editingHiringRequest) return
    setHiringEditMessage('')
    const { error } = await supabase.from('hiring_requests').update({
      project_name: editingHiringRequest.project_name.trim(),
      project_website: editingHiringRequest.project_website?.trim() || null,
      project_x_username: editingHiringRequest.project_x_username?.replace(/^@/, '').trim() || null,
      roles_needed: editingHiringRequest.roles_needed,
      other_role: editingHiringRequest.other_role?.trim() || null,
      project_description: editingHiringRequest.project_description.trim(),
      budget_min: editingHiringRequest.budget_min,
      budget_max: editingHiringRequest.budget_max,
      currency: editingHiringRequest.currency,
      engagement_type: editingHiringRequest.engagement_type,
      start_timing: editingHiringRequest.start_timing?.trim() || null,
      public_contact_method: editingHiringRequest.public_contact_value?.trim() ? editingHiringRequest.public_contact_method : null,
      public_contact_value: editingHiringRequest.public_contact_value?.trim().replace(/^@/, '') || null,
    }).eq('id', editingHiringRequest.id)
    if (error) setHiringEditMessage(`Could not save changes: ${error.message}`)
    else {
      setHiringEditMessage('Hiring opportunity updated successfully.')
      setEditingHiringRequest(null)
      await Promise.all([loadAdminData(), loadPublicHiringRequests()])
    }
  }

  const handleAdminLogin = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()
    setLoginError('')
    setLoginLoading(true)

    const { error } = await supabase.auth.signInWithPassword({
      email: adminEmail,
      password: adminPassword,
    })

    if (error) setLoginError(error.message)

    setLoginLoading(false)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setIsAdmin(false)
    setUser(null)
    setActivePage('dashboard')
  }

  // The database function creates the profile, saves pricing and updates
  // the application status in one transaction.
  const handleApplicationDecision = async (
    application: Application,
    status: 'approved' | 'rejected',
  ) => {
    if (decisionLoading) return

    setDecisionLoading(application.id)

    if (status === 'approved') {
      const { error } = await supabase.rpc(
        'approve_nft_connect_application',
        {
          p_application_id: application.id,
        },
      )

      if (error) {
        alert(
          `Approval failed. No partial profile should have been created: ${error.message}`,
        )
        setDecisionLoading(null)
        return
      }
    } else {
      const { error } = await supabase
        .from('applications')
        .update({ status: 'rejected' })
        .eq('id', application.id)
        .eq('status', 'pending')

      if (error) {
        alert(`Could not reject application: ${error.message}`)
        setDecisionLoading(null)
        return
      }
    }

    setApplications((items) =>
      items.filter((item) => item.id !== application.id),
    )

    await loadProfessionals()
    await loadAdminProfiles()

    alert(`Application ${status} successfully`)
    setDecisionLoading(null)
  }

  const submitUpdateRequest = async (
  event: FormEvent<HTMLFormElement>,
) => {
  event.preventDefault()

  if (updateLoading) return

  const username = updateUsername.replace(/^@/, '').trim()
  const requestedChanges = updateText.trim()

  if (!username || !updateEmail.trim() || !requestedChanges) {
  setUpdateMessage('Please enter your X username, email address and requested changes')
  return
}

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updateEmail.trim())) {
  setUpdateMessage('Please enter a valid email address')
  return
}

  setUpdateLoading(true)
  setUpdateMessage('')

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id')
    .ilike('x_username', username)
    .eq('verification_status', 'verified')
    .maybeSingle()

  if (profileError || !profile) {
    setUpdateMessage(
      profileError
        ? `Could not find profile: ${profileError.message}`
        : 'We could not find a verified profile with that X username.',
    )
    setUpdateLoading(false)
    return
  }

  const { error } = await supabase
    .from('profile_update_requests')
    .insert({
      profile_id: profile.id,
      email: updateEmail.trim(),
      requested_changes: requestedChanges,
      status: 'pending',
    })

  if (error) {
    setUpdateMessage(`Could not submit request: ${error.message}`)
  } else {
    setUpdateMessage(
      'Your update request has been submitted for admin review.',
    )
    setUpdateUsername('')
    setUpdateText('')
  }

  setUpdateLoading(false)
}

  const submitReport = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    if (!selectedProfile || reportLoading || reportSubmitted) return

    setReportLoading(true)
    setReportMessage('')

    const { error } = await supabase
      .from('profile_reports')
      .insert({
        profile_id: selectedProfile.id,
        reason: reportReason,
        details: reportDetails.trim() || null,
        status: 'pending',
      })

    if (error) {
      setReportMessage(`Could not submit report: ${error.message}`)
    } else {
      setReportMessage(
        'Thank you. Your report has been submitted for review.',
      )
      setReportSubmitted(true)
      setReportDetails('')
    }

    setReportLoading(false)
  }

  const reviewUpdateRequest = async (
    request: UpdateRequest,
    status: 'approved' | 'rejected',
  ) => {
    const { error } = await supabase
      .from('profile_update_requests')
      .update({ status })
      .eq('id', request.id)
      .eq('status', 'pending')

    if (error) {
      alert(error.message)
      return
    }

    setUpdateRequests((items) =>
      items.filter((item) => item.id !== request.id),
    )

    if (status === 'approved') {
      alert(
        'Request approved for manual processing. Open the matching profile in Profile Management, make the requested edits, and save them.',
      )
    } else {
      alert('Update request rejected.')
    }
  }

  const reviewReport = async (
  report: ProfileReport,
  status: 'resolved' | 'dismissed',
) => {
  const { data, error } = await supabase
    .from('profile_reports')
    .update({ status })
    .eq('id', report.id)
    .eq('status', 'pending')
    .select('id, status')
    .maybeSingle()

  if (error) {
    alert(`Could not update report: ${error.message}`)
    return
  }

  if (!data) {
    alert('The report was not updated. Please refresh and try again.')
    await loadAdminData()
    return
  }

  setReports((items) =>
    items.filter((item) => item.id !== report.id),
  )

  alert(
    status === 'resolved'
      ? 'Report successfully resolved.'
      : 'Report successfully dismissed.',
  )
}

  const changeVerification = async (
  profile: Professional,
  status: 'verified' | 'unverified',
) => {
  const { data, error } = await supabase
    .from('profiles')
    .update({ verification_status: status })
    .eq('id', profile.id)
    .select('id, verification_status')
    .maybeSingle()

  if (error) {
    alert(`Could not update verification: ${error.message}`)
    return
  }

  if (!data) {
    alert('Verification was not changed. Check your admin permissions.')
    await loadAdminProfiles()
    return
  }

  await Promise.all([
    loadProfessionals(),
    loadAdminProfiles(),
  ])

  if (
    selectedProfile?.id === profile.id &&
    status === 'unverified'
  ) {
    setSelectedProfile(null)
  }

  alert(`Profile successfully marked ${status}.`)
}

  const saveProfileEdits = async (
  event: FormEvent<HTMLFormElement>,
) => {
  event.preventDefault()

  if (!editingProfile || profileSaveLoading) return

  setProfileSaveLoading(true)
  setProfileSaveMessage('')

  const contactMethod = editingProfile.contact_method || 'none'

  const { data, error } = await supabase
    .from('profiles')
    .update({
      full_name: editingProfile.full_name.trim(),
      x_username: editingProfile.x_username
        .replace(/^@/, '')
        .trim(),
      role: editingProfile.role,
      introduction: editingProfile.introduction,
      responsibilities: editingProfile.responsibilities,
      years_experience: editingProfile.years_experience,
      portfolio_url: editingProfile.portfolio_url,
      availability: editingProfile.availability,
      public_email:
        contactMethod === 'email' || contactMethod === 'both'
          ? editingProfile.public_email
          : null,
      public_discord:
        contactMethod === 'discord' || contactMethod === 'both'
          ? editingProfile.public_discord
          : null,
      contact_method: contactMethod,
    })
    .eq('id', editingProfile.id)
    .select('*')
    .maybeSingle()

  if (error) {
    setProfileSaveMessage(`Could not save profile: ${error.message}`)
    setProfileSaveLoading(false)
    return
  }

  if (!data) {
    setProfileSaveMessage(
      'No profile was updated. Please check your admin permissions.',
    )
    setProfileSaveLoading(false)
    return
  }

  await Promise.all([
    loadProfessionals(),
    loadAdminProfiles(),
  ])

  setProfileSaveMessage('Profile updated successfully.')
  setEditingProfile(null)

  setProfileSaveLoading(false)
}

  const formatPrice = (
    value: number | null | undefined,
    currency: string,
  ) => {
    if (value === null || value === undefined) {
      return 'Not specified'
    }

    return `${currency} ${Number(value).toLocaleString()}`
  }

  const closeProfile = () => {
    setSelectedProfile(null)
    setShowReportForm(false)
    setReportSubmitted(false)
    setReportMessage('')
    setReportDetails('')
    setReportReason('Incorrect information')
  }

  return (
    <div className="app">
      <header className="navbar">
        <button
          className="brand"
          onClick={() => setActivePage('dashboard')}
        >
          <span className="brand-mark">N</span>
          <span>
            NFT <strong>CONNECT</strong>
          </span>
        </button>

        <nav className="nav-links">
          <button
            className={
              activePage === 'dashboard'
                ? 'nav-link active'
                : 'nav-link'
            }
            onClick={() => setActivePage('dashboard')}
          >
            Dashboard
          </button>

          <button
            className={
              activePage === 'apply' ? 'nav-link active' : 'nav-link'
            }
            onClick={() => setActivePage('apply')}
          >
            Apply
          </button>
          <button
            className={activePage === 'hire' ? 'nav-link active' : 'nav-link'}
            onClick={() => setActivePage('hire')}
          >
            Hire a Professional
          </button>


        </nav>

        <button
          className="nav-cta"
          onClick={() => setActivePage('apply')}
        >
          Join the Hub ↗
        </button>
      </header>

      <main>
        {activePage === 'dashboard' && (
          <>
            <section className="hero">
              <div className="eyebrow">
                <span className="gold-dot" /> THE WEB3 PROFESSIONAL DIRECTORY
              </div>

              <h1>
                <span>Find the people behind</span>
                <br />
                <span>great NFT communities</span>
              </h1>

              <p className="hero-description">
                Discover experienced Web3 professionals ready to help your NFT project grow, from community building and collaborations to marketing, promotion, and project strategy.
              </p>

              <button
                className="hero-cta"
                onClick={() => setActivePage('apply')}
              >
                Get listed on NFT Connect →
              </button>

              <button className="filter hero-secondary-cta" onClick={() => setActivePage('hire')}>
                Hire a Web3 professional →
              </button>

              <div className="hero-note">
                A curated network of Web3 professionals
              </div>
            </section>

            <section className="directory">
              <div className="section-heading">
                <div>
                  <div className="eyebrow">DISCOVER TALENT</div>
                  <h2>Explore professionals</h2>
                  <p>
                    Find the right people to move your project forward.
                  </p>
                </div>

                <div className="directory-count">
                  <strong>{filteredProfessionals.length}</strong>
                  <span>VERIFIED PROFILES</span>
                </div>
              </div>

              <div className="search-bar">
                <span>⌕</span>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by name or X username..."
                />
              </div>

              <div className="filters">
                {[
  'All',
  'Collaboration Manager',
  'Community Manager',
  'Project Advisor',
  'Promotional Manager',
  'Marketer',
  'Social Media Manager',
  'Alpha Caller',
].map((filter) => (
                  <button
                    key={filter}
                    className={
                      activeFilter === filter
                        ? 'filter active'
                        : 'filter'
                    }
                    onClick={() => setActiveFilter(filter)}
                  >
                    {filter}
                  </button>
                ))}
              </div>

              <div className="professional-grid">
                {professionalsLoading ? (
                  <p className="empty-state">Loading professionals...</p>
                ) : (
                  filteredProfessionals.map((person) => (
                    <article
                      className="professional-card"
                      key={person.id}
                    >
                      <div className="card-top">
                        <div className="avatar">
                          {person.full_name.charAt(0)}
                        </div>
                        <span className="verified">
                          ✓ HUB VERIFIED
                        </span>
                      </div>

                      <h3>{person.full_name}</h3>

                      <a
                        className="username"
                        href={`https://x.com/${person.x_username.replace(/^@/, '')}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        @{person.x_username.replace(/^@/, '')} ↗
                      </a>

                      <span className="role-tag">
  {person.role.join(', ')}
</span>

                      <p>{person.introduction}</p>

                      <button
                        className="profile-button"
                        onClick={() => {
                          setSelectedProfile(person)
                          setShowReportForm(false)
                          setReportSubmitted(false)
                          setReportMessage('')
                          setReportDetails('')
                          setReportReason('Incorrect information')
                        }}
                      >
                        View profile →
                      </button>
                    </article>
                  ))
                )}

                {!professionalsLoading &&
                  filteredProfessionals.length === 0 && (
                    <p className="empty-state">
                      No professionals match your search. Try another name
                      or role.
                    </p>
                  )}
              </div>
            </section>

            <section className="directory hiring-opportunities" style={{ paddingTop: 0 }}>
              <div className="section-heading">
                <div>
                  <div className="eyebrow">OPEN CALLS</div>
                  <h2>Hiring Opportunities</h2>
                  <p>Projects looking for experienced Web3 professionals.</p>
                </div>
                <button className="hero-cta" onClick={() => setActivePage('hire')}>Post a hiring request →</button>
              </div>
              <div className="hiring-grid">
                {publicHiringRequests.length === 0 ? (
                  <p className="empty-state">There are no approved hiring opportunities at the moment. Check back soon.</p>
                ) : publicHiringRequests.map((request) => (
                  <article className="hiring-card" key={request.id}>
                    <div className="hiring-card-top"><span className="verified">HIRING</span><span className="hiring-engagement">{request.engagement_type}</span></div>
                    <h3>{request.project_name}</h3>
                    <div className="hiring-roles">{[...request.roles_needed, ...(request.other_role ? [request.other_role] : [])].join(' · ')}</div>
                    <p>{request.project_description}</p>
                    {(request.budget_min !== null || request.budget_max !== null) && <p className="hiring-budget">Budget: {request.budget_min !== null ? `${request.currency} ${request.budget_min.toLocaleString()}` : 'Open'} – {request.budget_max !== null ? `${request.currency} ${request.budget_max.toLocaleString()}` : 'Open'}</p>}
                    {request.start_timing && <small>Start: {request.start_timing}</small>}
                    <div className="hiring-links">
                      {request.project_website && <a href={/^https?:\/\//i.test(request.project_website) ? request.project_website : `https://${request.project_website}`} target="_blank" rel="noreferrer">Website ↗</a>}
                      {request.project_x_username && <a href={`https://x.com/${request.project_x_username.replace(/^@/, '')}`} target="_blank" rel="noreferrer">X profile ↗</a>}
                      {request.public_contact_method && request.public_contact_value && (
                        <a className="contact-project-button" href={
                          request.public_contact_method === 'email'
                            ? `mailto:${request.public_contact_value}`
                            : request.public_contact_method === 'x'
                              ? `https://x.com/${request.public_contact_value.replace(/^@/, '')}`
                              : `https://t.me/${request.public_contact_value.replace(/^@/, '')}`
                        } target={request.public_contact_method === 'email' ? undefined : '_blank'} rel="noreferrer">Contact Project ↗</a>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section
              className="directory"
              style={{ paddingTop: 0 }}
            >
              <div className="apply-placeholder">
                <h2>Already listed on NFT Connect?</h2>

                <p>
                  Request an update to your professional profile. Our team
                  will review your request before changing your public
                  information.
                </p>

                <button
                  className="filter"
                  onClick={() => {
                    setShowUpdateForm(!showUpdateForm)
                    setUpdateMessage('')
                  }}
                >
                  Request profile update
                </button>

                {showUpdateForm && (
                  <form
                    className="application-form"
                    onSubmit={submitUpdateRequest}
                  >
                    <div className="form-group">
                      <label>Your X username</label>
                      <input
                        required
                        value={updateUsername}
                        onChange={(event) =>
                          setUpdateUsername(event.target.value)
                        }
                        placeholder="@username"
                      />
                    </div>

<div className="form-group">
  <label>Your email address</label>
  <input
    type="email"
    required
    value={updateEmail}
    onChange={(event) => setUpdateEmail(event.target.value)}
    placeholder="you@example.com"
  />
</div>

                    <div className="form-group full-width">
                      <label>What would you like to update?</label>
                      <textarea
                        required
                        value={updateText}
                        onChange={(event) =>
                          setUpdateText(event.target.value)
                        }
                        placeholder="Describe the changes requested"
                      />
                    </div>

                    {updateMessage && (
                      <p role="status">{updateMessage}</p>
                    )}

                    <button
                      className="hero-cta"
                      disabled={updateLoading}
                    >
                      {updateLoading
                        ? 'Submitting...'
                        : 'Submit update request'}
                    </button>
                  </form>
                )}
              </div>
            </section>
          </>
        )}

        {activePage === 'apply' && (
          <section className="apply-section">
            <div className="eyebrow">JOIN THE NETWORK</div>

            <h1>
              Apply to <span>NFT Connect</span>
            </h1>

            <p>
              Tell us about your experience and get discovered by NFT
              projects.
            </p>

            <form
              className="application-form"
              onSubmit={handleApplicationSubmit}
            >
              <h2>Professional Application</h2>

              <div className="form-group">
                <label>Full name *</label>
                <input
                  required
                  value={formData.full_name}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      full_name: event.target.value,
                    })
                  }
                />
              </div>

              <div className="form-group">
                <label>X username *</label>
                <input
                  required
                  value={formData.x_username}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      x_username: event.target.value,
                    })
                  }
                  placeholder="@username"
                />
              </div>

              <div className="form-group">
                <label>Email *</label>
                <input
                  required
                  type="email"
                  value={formData.email}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      email: event.target.value,
                    })
                  }
                />
              </div>

              <div className="form-group">
                <label>Discord username</label>
                <input
                  value={formData.discord_username}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      discord_username: event.target.value,
                    })
                  }
                />
              </div>

              <div className="form-group full-width">
                <label>Public contact preference</label>
                <select
                  value={formData.contact_method}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      contact_method: event.target.value as ContactMethod,
                    })
                  }
                >
                  <option value="none">
                    Keep my contact details private
                  </option>
                  <option value="email">Make my email public</option>
                  <option value="discord">Make my Discord public</option>
                  <option value="both">
                    Make both email and Discord public
                  </option>
                </select>

                <small>
                  Your contact details stay private unless you explicitly
                  choose to publish them.
                </small>
              </div>

              <div className="form-group">
  <label>Professional Roles</label>
  <p>Select all that apply</p>

  <div className="role-checkboxes">
    {([
      'Collaboration Manager',
      'Community Manager',
      'Project Advisor',
      'Promotional Manager',
      'Marketer',
      'Social Media Manager',
      'Alpha Caller',
    ] as Role[]).map((role) => (
      <label key={role} className="role-checkbox">
        <input
          type="checkbox"
          checked={formData.role.includes(role)}
          onChange={(event) =>
            setFormData({
              ...formData,
              role: event.target.checked
                ? [...formData.role, role]
                : formData.role.filter((item) => item !== role),
            })
          }
        />
        {role}
      </label>
    ))}
  </div>
</div>

              <div className="form-group">
                <label>Years of experience</label>
                <input
                  type="number"
                  min="0"
                  value={formData.years_experience}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      years_experience: event.target.value,
                    })
                  }
                />
              </div>

              <div className="form-group full-width">
                <label>Introduction *</label>
                <textarea
                  required
                  value={formData.introduction}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      introduction: event.target.value,
                    })
                  }
                />
              </div>

              <div className="form-group full-width">
                <label>Previous projects and experience</label>
                <textarea
                  value={formData.previous_projects}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      previous_projects: event.target.value,
                    })
                  }
                  placeholder="One project per line"
                />
              </div>

              <div className="form-group full-width">
                <label>Portfolio URL</label>
                <input
                  type="url"
                  value={formData.portfolio_url}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      portfolio_url: event.target.value,
                    })
                  }
                />
              </div>

              <div className="form-group">
                <label>Weekly rate *</label>
                <input
                  required
                  type="number"
                  min="0"
                  value={formData.weekly_price}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      weekly_price: event.target.value,
                    })
                  }
                />
              </div>

              <div className="form-group">
                <label>Monthly rate *</label>
                <input
                  required
                  type="number"
                  min="0"
                  value={formData.monthly_price}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      monthly_price: event.target.value,
                    })
                  }
                />
              </div>

              <div className="form-group">
                <label>Currency</label>
                <select
                  value={formData.currency}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      currency: event.target.value,
                    })
                  }
                >
                  <option>USD</option>
                  <option>NGN</option>
                  <option>EUR</option>
                  <option>GBP</option>
                </select>
              </div>

              <div className="form-group">
                <label>Upfront payment requirement</label>
                <input
                  value={formData.upfront_payment}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      upfront_payment: event.target.value,
                    })
                  }
                  placeholder="e.g. 50% upfront"
                />
              </div>

              <div className="form-group">
                <label>Pricing visibility</label>
                <select
                  value={formData.pricing_visibility}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      pricing_visibility: event.target.value,
                    })
                  }
                >
                  <option value="private">
                    Private, contact me for rates
                  </option>
                  <option value="public">
                    Display my rates publicly
                  </option>
                </select>
              </div>

              <div className="form-group">
                <label>Availability *</label>
                <select
                  required
                  value={formData.availability}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      availability: event.target.value,
                    })
                  }
                >
                  <option value="">Select availability</option>
                  <option>Available</option>
                  <option>Partially available</option>
                  <option>Unavailable</option>
                </select>
              </div>

              <div className="form-group">
                <label>
                  <input
                    type="checkbox"
                    checked={formData.negotiable}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        negotiable: event.target.checked,
                      })
                    }
                  />
                  {' '}My rates are negotiable
                </label>
              </div>

              <div className="form-group full-width">
                <label>Verification instructions</label>
                <a
                  href="https://x.com/stormfrens/status/2137443624698917362"
                  target="_blank"
                  rel="noreferrer"
                  className="verification-post-link"
                >
                  View NFT Connect verification post ↗
                </a>
              </div>

              <div className="form-group full-width">
                <label>Link to your reply on X *</label>
                <input
                  type="url"
                  required
                  value={formData.x_verification_reply_url}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      x_verification_reply_url: event.target.value,
                    })
                  }
                  placeholder="Paste the link to your reply on X"
                />
              </div>

              {submitMessage && (
                <p role="status">{submitMessage}</p>
              )}

              <div className="form-submit">
                <button
                  className="hero-cta"
                  type="submit"
                  disabled={submitting}
                >
                  {submitting
                    ? 'Submitting...'
                    : 'Submit application →'}
                </button>
              </div>
            </form>
          </section>
        )}

        {activePage === 'hire' && (
          <section className="apply-section hire-section">
            <div className="eyebrow">FOR WEB3 PROJECTS</div>
            <h1>Hire a <span>Professional</span></h1>
            <p>Tell us who your project needs. Your request will be reviewed by the NFT Connect team before it is published as a hiring opportunity.</p>
            <form className="application-form hiring-form" onSubmit={submitHiringRequest}>
              <h2>Project information</h2>
              <div className="form-group"><label>Project name *</label><input required value={hiringForm.project_name} onChange={e => setHiringForm({...hiringForm, project_name:e.target.value})} placeholder="Your project or company name" /></div>
              <div className="form-group"><label>Project website</label><input type="url" value={hiringForm.project_website} onChange={e => setHiringForm({...hiringForm, project_website:e.target.value})} placeholder="https://yourproject.com" /></div>
              <div className="form-group"><label>Project X username</label><input value={hiringForm.project_x_username} onChange={e => setHiringForm({...hiringForm, project_x_username:e.target.value})} placeholder="@yourproject" /></div>
              <div className="form-group"><label>Contact person *</label><input required value={hiringForm.contact_person} onChange={e => setHiringForm({...hiringForm, contact_person:e.target.value})} placeholder="Your name" /></div>
              <div className="form-group full-width"><label>Contact email for NFT Connect admins *</label><input required type="email" value={hiringForm.contact_email} onChange={e => setHiringForm({...hiringForm, contact_email:e.target.value})} placeholder="you@project.com" /><small>Private. Only NFT Connect admins can see this address.</small></div>
              <div className="form-group"><label>Public contact method *</label><select required value={hiringForm.public_contact_method} onChange={e => setHiringForm({...hiringForm,public_contact_method:e.target.value as 'email' | 'x' | 'telegram'})}><option value="email">Email</option><option value="x">X username</option><option value="telegram">Telegram username</option></select></div>
              <div className="form-group"><label>{hiringForm.public_contact_method === 'email' ? 'Public contact email *' : hiringForm.public_contact_method === 'x' ? 'Public X username *' : 'Public Telegram username *'}</label><input required type={hiringForm.public_contact_method === 'email' ? 'email' : 'text'} value={hiringForm.public_contact_value} onChange={e => setHiringForm({...hiringForm,public_contact_value:e.target.value})} placeholder={hiringForm.public_contact_method === 'email' ? 'team@project.com' : '@username'} /><small>This contact method will be used by professionals through the public Contact Project button.</small></div>
              <div className="form-group full-width"><label>Roles needed *</label><small>Select all that apply.</small><div className="role-checkboxes">{hiringRoles.map(role => <label className="role-checkbox" key={role}><input type="checkbox" checked={hiringForm.roles_needed.includes(role)} onChange={e => setHiringForm({...hiringForm, roles_needed:e.target.checked ? [...hiringForm.roles_needed, role] : hiringForm.roles_needed.filter(r => r !== role)})} />{role}</label>)}</div></div>
              <div className="form-group full-width"><label>Other role (optional)</label><input value={hiringForm.other_role} onChange={e => setHiringForm({...hiringForm, other_role:e.target.value})} placeholder="Enter another role not listed above" /></div>
              <div className="form-group full-width"><label>Project description and requirements *</label><textarea required value={hiringForm.project_description} onChange={e => setHiringForm({...hiringForm, project_description:e.target.value})} placeholder="Describe your project, responsibilities, expectations and required experience" /></div>
              <h2>Engagement details</h2>
              <div className="form-group"><label>Minimum budget</label><input type="number" min="0" value={hiringForm.budget_min} onChange={e => setHiringForm({...hiringForm,budget_min:e.target.value})} placeholder="Optional" /></div>
              <div className="form-group"><label>Maximum budget</label><input type="number" min="0" value={hiringForm.budget_max} onChange={e => setHiringForm({...hiringForm,budget_max:e.target.value})} placeholder="Optional" /></div>
              <div className="form-group"><label>Currency</label><select value={hiringForm.currency} onChange={e => setHiringForm({...hiringForm,currency:e.target.value})}><option>USD</option><option>NGN</option><option>EUR</option><option>GBP</option><option>USDC</option></select></div>
              <div className="form-group"><label>Engagement type *</label><select value={hiringForm.engagement_type} onChange={e => setHiringForm({...hiringForm,engagement_type:e.target.value as HiringRequest['engagement_type']})}><option>One-time</option><option>Part-time</option><option>Full-time</option><option>Ongoing</option></select></div>
              <div className="form-group full-width"><label>When do you want the professional to start?</label><input value={hiringForm.start_timing} onChange={e => setHiringForm({...hiringForm,start_timing:e.target.value})} placeholder="Immediately, January 2027, flexible, etc." /></div>
              {hiringMessage && <p role="status" className="hiring-form-message">{hiringMessage}</p>}
              <button className="hero-cta form-submit" disabled={hiringSubmitting}>{hiringSubmitting ? 'Submitting...' : 'Submit hiring request →'}</button>
            </form>
          </section>
        )}

        {activePage === 'admin' && (
          <section className="apply-section">
            {authLoading ? (
              <p>Checking admin access...</p>
            ) : !user ? (
              <>
                <h1>
                  Admin <span>Login</span>
                </h1>

                <form
                  className="application-form"
                  onSubmit={handleAdminLogin}
                >
                  <div className="form-group">
                    <label>Email</label>
                    <input
                      type="email"
                      required
                      value={adminEmail}
                      onChange={(event) =>
                        setAdminEmail(event.target.value)
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label>Password</label>
                    <input
                      type="password"
                      required
                      value={adminPassword}
                      onChange={(event) =>
                        setAdminPassword(event.target.value)
                      }
                    />
                  </div>

                  {loginError && (
                    <p role="alert">{loginError}</p>
                  )}

                  <button
                    className="hero-cta"
                    disabled={loginLoading}
                  >
                    {loginLoading ? 'Signing in...' : 'Sign in'}
                  </button>
                </form>
              </>
            ) : !isAdmin ? (
              <p>This account does not have admin access.</p>
            ) : (
              <>
                <h1>
                  Admin <span>Dashboard</span>
                </h1>

                <p>
                  Manage applications, profiles, reports and update
                  requests.
                </p>

                <button className="filter" onClick={handleLogout}>
                  Sign out
                </button>

                <button
                  className="filter"
                  onClick={loadAdminData}
                >
                  Refresh dashboard
                </button>

                {adminLoading ? (
                  <p>Loading admin data...</p>
                ) : (
                  <div className="admin-applications">
                    <h2>Hiring Requests ({hiringRequests.length})</h2>
                    <p>Review new project requests, publish approved opportunities, edit listings or remove them.</p>
                    {hiringRequests.map(request => (
                      <div className="admin-application-card" key={request.id}>
                        <h3>{request.project_name}</h3>
                        <p><strong>Status:</strong> {request.status}</p>
                        <p><strong>Contact:</strong> {request.contact_person} · {request.contact_email}</p>
                        <p><strong>Website:</strong> {request.project_website || 'Not provided'} · <strong>X:</strong> {request.project_x_username || 'Not provided'}</p>
                        <p><strong>Roles:</strong> {[...request.roles_needed, ...(request.other_role ? [request.other_role] : [])].join(', ') || 'Not specified'}</p>
                        <p>{request.project_description}</p>
                        <p><strong>Budget:</strong> {request.budget_min ?? 'Open'} – {request.budget_max ?? 'Open'} {request.currency} · <strong>Engagement:</strong> {request.engagement_type}</p>
                        <p><strong>Start:</strong> {request.start_timing || 'Flexible / not specified'}</p>
                        <div className="admin-actions">
                          {request.status !== 'approved' && <button disabled={hiringDecisionLoading === request.id} onClick={() => reviewHiringRequest(request, 'approved')}>Approve & publish</button>}
                          {request.status !== 'rejected' && <button disabled={hiringDecisionLoading === request.id} onClick={() => reviewHiringRequest(request, 'rejected')}>Reject / unpublish</button>}
                          <button onClick={() => { setEditingHiringRequest({...request}); setHiringEditMessage('') }}>Edit listing</button>
                          <button onClick={() => deleteHiringRequest(request)}>Delete</button>
                        </div>
                      </div>
                    ))}
                    {editingHiringRequest && (
                      <form className="application-form hiring-edit-form" onSubmit={saveHiringEdits}>
                        <h2>Edit hiring opportunity: {editingHiringRequest.project_name}</h2>
                        <div className="form-group"><label>Project name</label><input required value={editingHiringRequest.project_name} onChange={e => setEditingHiringRequest({...editingHiringRequest,project_name:e.target.value})} /></div>
                        <div className="form-group"><label>Website</label><input value={editingHiringRequest.project_website || ''} onChange={e => setEditingHiringRequest({...editingHiringRequest,project_website:e.target.value || null})} /></div>
                        <div className="form-group"><label>X username</label><input value={editingHiringRequest.project_x_username || ''} onChange={e => setEditingHiringRequest({...editingHiringRequest,project_x_username:e.target.value || null})} /></div>
                        <div className="form-group"><label>Public contact method</label><select value={editingHiringRequest.public_contact_method || 'email'} onChange={e => setEditingHiringRequest({...editingHiringRequest,public_contact_method:e.target.value as 'email' | 'x' | 'telegram'})}><option value="email">Email</option><option value="x">X username</option><option value="telegram">Telegram username</option></select></div>
                        <div className="form-group"><label>Public contact value</label><input value={editingHiringRequest.public_contact_value || ''} onChange={e => setEditingHiringRequest({...editingHiringRequest,public_contact_value:e.target.value || null})} placeholder="Email address or username" /></div>
                        <div className="form-group"><label>Other role</label><input value={editingHiringRequest.other_role || ''} onChange={e => setEditingHiringRequest({...editingHiringRequest,other_role:e.target.value || null})} /></div>
                        <div className="form-group full-width"><label>Roles needed</label><div className="role-checkboxes">{hiringRoles.map(role => <label className="role-checkbox" key={role}><input type="checkbox" checked={editingHiringRequest.roles_needed.includes(role)} onChange={e => setEditingHiringRequest({...editingHiringRequest,roles_needed:e.target.checked ? [...editingHiringRequest.roles_needed,role] : editingHiringRequest.roles_needed.filter(r => r !== role)})} />{role}</label>)}</div></div>
                        <div className="form-group full-width"><label>Description</label><textarea required value={editingHiringRequest.project_description} onChange={e => setEditingHiringRequest({...editingHiringRequest,project_description:e.target.value})} /></div>
                        <div className="form-group"><label>Minimum budget</label><input type="number" min="0" value={editingHiringRequest.budget_min ?? ''} onChange={e => setEditingHiringRequest({...editingHiringRequest,budget_min:e.target.value === '' ? null : Number(e.target.value)})} /></div>
                        <div className="form-group"><label>Maximum budget</label><input type="number" min="0" value={editingHiringRequest.budget_max ?? ''} onChange={e => setEditingHiringRequest({...editingHiringRequest,budget_max:e.target.value === '' ? null : Number(e.target.value)})} /></div>
                        <div className="form-group"><label>Currency</label><input value={editingHiringRequest.currency} onChange={e => setEditingHiringRequest({...editingHiringRequest,currency:e.target.value})} /></div>
                        <div className="form-group"><label>Engagement</label><select value={editingHiringRequest.engagement_type} onChange={e => setEditingHiringRequest({...editingHiringRequest,engagement_type:e.target.value as HiringRequest['engagement_type']})}><option>One-time</option><option>Part-time</option><option>Full-time</option><option>Ongoing</option></select></div>
                        <div className="form-group full-width"><label>Start timing</label><input value={editingHiringRequest.start_timing || ''} onChange={e => setEditingHiringRequest({...editingHiringRequest,start_timing:e.target.value || null})} /></div>
                        {hiringEditMessage && <p role="status">{hiringEditMessage}</p>}
                        <div className="admin-actions"><button type="submit">Save changes</button><button type="button" onClick={() => setEditingHiringRequest(null)}>Cancel editing</button></div>
                      </form>
                    )}

                    <h2>
                      Pending Applications ({applications.length})
                    </h2>

                    {applications.map((application) => (
                      <div
                        className="admin-application-card"
                        key={application.id}
                      >
                        <h3>{application.full_name}</h3>

                        <p>X: {application.x_username}</p>
                        <p>Role: {application.role}</p>

                        <p>
                          Email: {application.email}{' '}
                          <small>
                            (private unless applicant opted in)
                          </small>
                        </p>

                        <p>
                          Discord: {application.discord_username || 'Not provided'}
                        </p>

                        <p>
                          Public contact choice:{' '}
                          {application.contact_method || 'none'}
                        </p>

                        <p>
                          Experience:{' '}
                          {application.years_experience ?? 'Not specified'} years
                        </p>

                        <p>{application.introduction}</p>

                        <h4>Previous Projects</h4>

                        <ul>
                          {(application.previous_projects ?? []).map(
                            (item, index) => (
                              <li key={index}>{String(item)}</li>
                            ),
                          )}
                        </ul>

                        <p>
                          Weekly:{' '}
                          {formatPrice(
                            application.weekly_price,
                            application.currency,
                          )}
                        </p>

                        <p>
                          Monthly:{' '}
                          {formatPrice(
                            application.monthly_price,
                            application.currency,
                          )}
                        </p>

                        <p>
                          Pricing visibility:{' '}
                          {application.pricing_visibility}
                        </p>

                        <p>
                          Verification reply:{' '}
                          <a
                            href={application.x_verification_reply_url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            View X reply ↗
                          </a>
                        </p>

                        <div className="admin-actions">
                          <button
                            disabled={decisionLoading === application.id}
                            onClick={() =>
                              handleApplicationDecision(
                                application,
                                'approved',
                              )
                            }
                          >
                            {decisionLoading === application.id
                              ? 'Working...'
                              : 'Approve'}
                          </button>

                          <button
                            disabled={decisionLoading === application.id}
                            onClick={() =>
                              handleApplicationDecision(
                                application,
                                'rejected',
                              )
                            }
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}

                    <h2>
                      Profile Update Requests ({updateRequests.length})
                    </h2>

                    {updateRequests.map((request) => (
                      <div
                        className="admin-application-card"
                        key={request.id}
                      >
                        <h3>
                          {request.profiles?.full_name ??
                            'Unknown profile'}
                        </h3>

                        <p>
                          X: @{request.profiles?.x_username ?? 'Unknown'}
                        </p>

                        <p>
                          Contact email: {request.email || 'Not provided'}
                        </p>

                        <p>{request.requested_changes}</p>

                        <p>
                          <small>
                            Review the request, then edit the matching
                            profile in Profile Management after approving.
                          </small>
                        </p>

                        <div className="admin-actions">
                          <button
                            onClick={() =>
                              reviewUpdateRequest(request, 'approved')
                            }
                          >
                            Approve for manual editing
                          </button>

                          <button
                            onClick={() =>
                              reviewUpdateRequest(request, 'rejected')
                            }
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}

                    <h2>Profile Reports ({reports.length})</h2>

                    {reports.map((report) => (
                      <div
                        className="admin-application-card"
                        key={report.id}
                      >
                        <h3>
                          {report.profiles?.full_name ??
                            'Reported profile'}
                        </h3>

                        <p>
                          X: {report.profiles?.x_username ?? 'Unknown'}
                        </p>

                        <p>Reason: {report.reason}</p>

                        <p>
                          Details: {report.details || 'No additional details'}
                        </p>

                        <div className="admin-actions">
                          <button
                            onClick={() =>
                              reviewReport(report, 'resolved')
                            }
                          >
                            Resolve
                          </button>

                          <button
                            onClick={() =>
                              reviewReport(report, 'dismissed')
                            }
                          >
                            Dismiss
                          </button>
                        </div>
                      </div>
                    ))}

                    <h2>
                      Profile Management ({adminProfiles.length})
                    </h2>

                    <p>
                      All profiles are shown here, including unverified
                      profiles.
                    </p>

                    {adminProfiles.map((person) => (
                      <div
                        className="admin-application-card"
                        key={person.id}
                      >
                        <h3>{person.full_name}</h3>

                        <p>
                          @{person.x_username.replace(/^@/, '')}
                        </p>

                        <p>{person.role}</p>

                        <p>
                          Verification: {person.verification_status}
                        </p>

                        <div className="admin-actions">
                          <button
                            onClick={() => {
                              setEditingProfile({ ...person })
                              setProfileSaveMessage('')
                            }}
                          >
                            Edit profile
                          </button>

                          {person.verification_status === 'verified' ? (
                            <button
                              onClick={() =>
                                changeVerification(person, 'unverified')
                              }
                            >
                              Unverify
                            </button>
                          ) : (
                            <button
                              onClick={() =>
                                changeVerification(person, 'verified')
                              }
                            >
                              Verify / Restore
                            </button>
                          )}
                        </div>
                      </div>
                    ))}

                    {editingProfile && (
                      <form
                        className="application-form"
                        onSubmit={saveProfileEdits}
                      >
                        <h2>Edit: {editingProfile.full_name}</h2>

                        <div className="form-group">
                          <label>Full name</label>
                          <input
                            required
                            value={editingProfile.full_name}
                            onChange={(event) =>
                              setEditingProfile({
                                ...editingProfile,
                                full_name: event.target.value,
                              })
                            }
                          />
                        </div>

                        <div className="form-group">
                          <label>X username</label>
                          <input
                            required
                            value={editingProfile.x_username}
                            onChange={(event) =>
                              setEditingProfile({
                                ...editingProfile,
                                x_username: event.target.value,
                              })
                            }
                          />
                        </div>

                        <div className="form-group">
                          <label>Role</label>
                          <div className="form-group">
  <label>Professional Roles</label>
  <p>Select all that apply</p>

  <div className="role-checkboxes">
    {([
      'Collaboration Manager',
      'Community Manager',
      'Project Advisor',
      'Promotional Manager',
      'Marketer',
      'Social Media Manager',
      'Alpha Caller',
    ] as Role[]).map((role) => (
      <label key={role} className="role-checkbox">
        <input
          type="checkbox"
          checked={editingProfile.role.includes(role)}
          onChange={(event) =>
            setEditingProfile({
              ...editingProfile,
              role: event.target.checked
                ? [...editingProfile.role, role]
                : editingProfile.role.filter((item) => item !== role),
            })
          }
        />
        {role}
      </label>
    ))}
  </div>
</div>
                        </div>

                        <div className="form-group">
                          <label>Years of experience</label>
                          <input
                            type="number"
                            min="0"
                            value={editingProfile.years_experience ?? ''}
                            onChange={(event) =>
                              setEditingProfile({
                                ...editingProfile,
                                years_experience:
                                  event.target.value === ''
                                    ? null
                                    : Number(event.target.value),
                              })
                            }
                          />
                        </div>

                        <div className="form-group full-width">
                          <label>Introduction</label>
                          <textarea
                            value={editingProfile.introduction}
                            onChange={(event) =>
                              setEditingProfile({
                                ...editingProfile,
                                introduction: event.target.value,
                              })
                            }
                          />
                        </div>

                        <div className="form-group full-width">
                          <label>Responsibilities</label>
                          <textarea
                            value={editingProfile.responsibilities ?? ''}
                            onChange={(event) =>
                              setEditingProfile({
                                ...editingProfile,
                                responsibilities: event.target.value,
                              })
                            }
                          />
                        </div>

                        <div className="form-group">
                          <label>Availability</label>
                          <input
                            value={editingProfile.availability}
                            onChange={(event) =>
                              setEditingProfile({
                                ...editingProfile,
                                availability: event.target.value,
                              })
                            }
                          />
                        </div>

                        <div className="form-group">
                          <label>Portfolio URL</label>
                          <input
                            value={editingProfile.portfolio_url ?? ''}
                            onChange={(event) =>
                              setEditingProfile({
                                ...editingProfile,
                                portfolio_url: event.target.value || null,
                              })
                            }
                          />
                        </div>

                        <div className="form-group">
                          <label>Public contact preference</label>
                          <select
                            value={editingProfile.contact_method || 'none'}
                            onChange={(event) =>
                              setEditingProfile({
                                ...editingProfile,
                                contact_method: event.target.value as ContactMethod,
                              })
                            }
                          >
                            <option value="none">Private</option>
                            <option value="email">Email</option>
                            <option value="discord">Discord</option>
                            <option value="both">Both</option>
                          </select>
                        </div>

                        <div className="form-group">
                          <label>Public email</label>
                          <input
                            type="email"
                            value={editingProfile.public_email ?? ''}
                            onChange={(event) =>
                              setEditingProfile({
                                ...editingProfile,
                                public_email: event.target.value || null,
                              })
                            }
                          />
                        </div>

                        <div className="form-group">
                          <label>Public Discord</label>
                          <input
                            value={editingProfile.public_discord ?? ''}
                            onChange={(event) =>
                              setEditingProfile({
                                ...editingProfile,
                                public_discord: event.target.value || null,
                              })
                            }
                          />
                        </div>

                        {profileSaveMessage && (
                          <p role="status">{profileSaveMessage}</p>
                        )}

                        <div className="admin-actions">
                          <button disabled={profileSaveLoading}>
                            {profileSaveLoading
                              ? 'Saving...'
                              : 'Save profile changes'}
                          </button>

                          <button
                            type="button"
                            onClick={() => setEditingProfile(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {selectedProfile && (
          <div
            className="profile-modal-overlay"
            onClick={closeProfile}
          >
            <div
              className="profile-modal"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                className="profile-modal-close"
                onClick={closeProfile}
                aria-label="Close profile"
              >
                ×
              </button>

              <div className="profile-modal-header">
                <div className="avatar">
                  {selectedProfile.full_name.charAt(0)}
                </div>

                <span className="verified">✓ HUB VERIFIED</span>
              </div>

              <h2>{selectedProfile.full_name}</h2>

              <a
                className="username"
                href={`https://x.com/${selectedProfile.x_username.replace(/^@/, '')}`}
                target="_blank"
                rel="noreferrer"
              >
                @{selectedProfile.x_username.replace(/^@/, '')} ↗
              </a>

              <p>
                <span className="role-tag">
                  {selectedProfile.role.join(', ')}
                </span>
              </p>

              <div className="profile-modal-section">
                <h3>About</h3>
                <p>
                  {selectedProfile.introduction ||
                    'No introduction provided.'}
                </p>
              </div>

              <div className="profile-modal-section">
                <h3>Responsibilities</h3>
                <p>
                  {selectedProfile.responsibilities || 'Not specified.'}
                </p>
              </div>

              <div className="profile-modal-section">
                <h3>Experience</h3>
                <p>
                  {selectedProfile.years_experience ?? 'Not specified'}
                  {selectedProfile.years_experience !== null
                    ? ' years'
                    : ''}
                </p>
              </div>

              <div className="profile-modal-section">
                <h3>Previous Projects</h3>

                {selectedProfile.previous_projects.length ? (
                  <ul>
                    {selectedProfile.previous_projects.map(
                      (item, index) => (
                        <li key={index}>
                          {typeof item === 'string'
                            ? item
                            : JSON.stringify(item)}
                        </li>
                      ),
                    )}
                  </ul>
                ) : (
                  <p>No previous projects listed.</p>
                )}
              </div>

              <div className="profile-modal-section">
                <h3>Availability</h3>
                <p>
                  {selectedProfile.availability || 'Not specified'}
                </p>
              </div>

              <div className="profile-modal-section">
                <h3>Pricing</h3>

                {selectedProfile.pricing ? (
                  <>
                    <p>
                      Weekly:{' '}
                      {formatPrice(
                        selectedProfile.pricing.weekly_price,
                        selectedProfile.pricing.currency,
                      )}
                    </p>

                    <p>
                      Monthly:{' '}
                      {formatPrice(
                        selectedProfile.pricing.monthly_price,
                        selectedProfile.pricing.currency,
                      )}
                    </p>

                    <p>
  Upfront payment:{' '}
  {selectedProfile.pricing.upfront_payment
    ? `${selectedProfile.pricing.upfront_payment}%`
    : 'Not specified'}
</p>

                    <p>
                      {selectedProfile.pricing.negotiable
                        ? 'Rates are negotiable'
                        : 'Rates are fixed'}
                    </p>
                  </>
                ) : (
                  <p>Contact for rates</p>
                )}
              </div>

              <div className="profile-modal-section">
                <h3>Contact</h3>

                {selectedProfile.contact_method === 'email' &&
                  selectedProfile.public_email && (
                    <p>
                      <a
                        href={`mailto:${selectedProfile.public_email}`}
                      >
                        Email: {selectedProfile.public_email}
                      </a>
                    </p>
                  )}

                {selectedProfile.contact_method === 'discord' &&
                  selectedProfile.public_discord && (
                    <p>
                      Discord: {selectedProfile.public_discord}
                    </p>
                  )}

                {selectedProfile.contact_method === 'both' && (
                  <>
                    {selectedProfile.public_email && (
                      <p>
                        <a
                          href={`mailto:${selectedProfile.public_email}`}
                        >
                          Email: {selectedProfile.public_email}
                        </a>
                      </p>
                    )}

                    {selectedProfile.public_discord && (
                      <p>
                        Discord: {selectedProfile.public_discord}
                      </p>
                    )}
                  </>
                )}

                {(!selectedProfile.contact_method ||
                  selectedProfile.contact_method === 'none' ||
                  (!selectedProfile.public_email &&
                    !selectedProfile.public_discord)) && (
                  <p>
                    Contact details have not been made public.
                  </p>
                )}
              </div>

              {selectedProfile.portfolio_url && (
                <a
                  className="profile-button"
                  href={selectedProfile.portfolio_url}
                  target="_blank"
                  rel="noreferrer"
                >
                  View Portfolio ↗
                </a>
              )}

              <div className="profile-modal-section">
                <button
  type="button"
  className="filter"
  onClick={() => {
  setShowReportForm(true)
  setReportMessage('')
  setReportSubmitted(false)
}}
>
  Report this profile
</button>

                {showReportForm && (
                  <form
  className="application-form report-form"
  onSubmit={submitReport}
>
                    <h3>Report profile</h3>

                    <label>Reason</label>
                    <select
                      value={reportReason}
                      onChange={(event) =>
                        setReportReason(event.target.value)
                      }
                    >
                      <option>Incorrect information</option>
                      <option>Impersonation</option>
                      <option>Suspicious activity</option>
                      <option>Inappropriate content</option>
                      <option>Other</option>
                    </select>

                    <label>Details</label>
                    <textarea
                      value={reportDetails}
                      onChange={(event) =>
                        setReportDetails(event.target.value)
                      }
                      placeholder="Explain the issue"
                    />

                    {reportMessage && (
                      <p role="status">{reportMessage}</p>
                    )}

                    <button
                      className="hero-cta"
                      disabled={reportLoading || reportSubmitted}
                    >
                      {reportSubmitted
                        ? 'Report submitted'
                        : reportLoading
                          ? 'Sending...'
                          : 'Submit report'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="footer">
  <span>© 2026 NFT CONNECT</span>
  <span>BUILT FOR THE WEB3 COMMUNITY</span>
  <span>
    Made with care by{' '}
    <a
      href="https://x.com/Stormfrens"
      target="_blank"
      rel="noopener noreferrer"
      style={{
        color: '#D6B46A',
        fontWeight: 700,
        textDecoration: 'none',
      }}
    >
      @Stormfrens
    </a>
  </span>
</footer>
    </div>
  )
}

export default App