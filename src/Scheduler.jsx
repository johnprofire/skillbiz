import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from './lib/supabase'

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function dateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function toLocalDateTimeValue(date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 16)
}

function displayDateTime(value) {
  if (!value) return ''

  return new Date(value).toLocaleString('en-NG', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

export default function Scheduler({
  calendarDate,
  setCalendarDate,
  calendarView,
  setCalendarView,
  workRecords = [],
}) {
  const [selectedDate, setSelectedDate] = useState(
    () => new Date(),
  )
  const [appointments, setAppointments] = useState([])
  const [appointmentsLoading, setAppointmentsLoading] = useState(true)
  const [appointmentError, setAppointmentError] = useState('')
  const [appointmentMessage, setAppointmentMessage] = useState('')
  const [savingAppointment, setSavingAppointment] = useState(false)
  const [showAppointmentForm, setShowAppointmentForm] = useState(false)
  const [editingAppointment, setEditingAppointment] = useState(null)

  const [newAppointment, setNewAppointment] = useState(() => {
    const start = new Date()
    start.setMinutes(0, 0, 0)
    start.setHours(start.getHours() + 1)

    const end = new Date(start)
    end.setHours(end.getHours() + 1)

    return {
      title: '',
      customer: '',
      customer_email: '',
      description: '',
      location: '',
      start_time: toLocalDateTimeValue(start),
      end_time: toLocalDateTimeValue(end),
    }
  })

  const requestAppointments = useCallback(async (method = 'GET', body, id) => {
    const { data, error } = await supabase.auth.getSession()

    if (error || !data.session?.access_token) {
      throw new Error('Your session has expired. Please sign in again.')
    }

    const url = id
      ? `/api/appointments?id=${encodeURIComponent(id)}`
      : '/api/appointments'

    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${data.session.access_token}`,
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })

    const text = await response.text()
    let result = {}

    try {
      result = text ? JSON.parse(text) : {}
    } catch {
      throw new Error(`Appointments API returned an invalid response (${response.status}).`)
    }

    if (!response.ok) {
      throw new Error(result.error || 'Could not complete the appointment request.')
    }

    return result
  }, [])

  const loadAppointments = useCallback(async () => {
    setAppointmentsLoading(true)
    setAppointmentError('')

    try {
      const result = await requestAppointments()
      setAppointments(Array.isArray(result.appointments) ? result.appointments : [])
    } catch (error) {
      setAppointmentError(error.message || 'Could not load appointments.')
    } finally {
      setAppointmentsLoading(false)
    }
  }, [requestAppointments])

  useEffect(() => {
    loadAppointments()
  }, [loadAppointments])

  const days = useMemo(() => {
    const year = calendarDate.getFullYear()
    const month = calendarDate.getMonth()
    let start

    if (calendarView === 'month') {
      start = new Date(year, month, 1)
      start.setDate(start.getDate() - ((start.getDay() + 6) % 7))

      return Array.from({ length: 42 }, (_, index) => {
        const date = new Date(start)
        date.setDate(start.getDate() + index)
        return date
      })
    }

    start = new Date(calendarDate)
    start.setHours(0, 0, 0, 0)

    if (calendarView === 'week') {
      start.setDate(start.getDate() - ((start.getDay() + 6) % 7))

      return Array.from({ length: 7 }, (_, index) => {
        const date = new Date(start)
        date.setDate(start.getDate() + index)
        return date
      })
    }

    return [start]
  }, [calendarDate, calendarView])

  const moveCalendar = (amount) => {
    const next = new Date(calendarDate)

    if (calendarView === 'month') {
      next.setMonth(next.getMonth() + amount)
    } else {
      next.setDate(
        next.getDate() + amount * (calendarView === 'week' ? 7 : 1),
      )
    }

    setCalendarDate(next)
    setSelectedDate(next)
  }

  const sameDay = (first, second) =>
    first.toDateString() === second.toDateString()

  const selectedWork = workRecords.filter((record) => {
    const date = record.workDate || record.work_date
    return date && date === dateKey(selectedDate)
  })

  const selectedAppointments = appointments.filter((appointment) => {
    if (!appointment.start_time) return false

    return dateKey(new Date(appointment.start_time)) === dateKey(selectedDate)
  }).sort((a, b) => new Date(a.start_time) - new Date(b.start_time))

  const heading = calendarView === 'month'
    ? calendarDate.toLocaleDateString('en', {
        month: 'long',
        year: 'numeric',
      })
    : calendarView === 'week'
      ? `${days[0].toLocaleDateString('en', {
          day: 'numeric',
          month: 'short',
        })} – ${days[6].toLocaleDateString('en', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })}`
      : calendarDate.toLocaleDateString('en', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })

  const openAppointmentForm = () => {
    setEditingAppointment(null)
    const start = new Date(selectedDate)
    start.setHours(9, 0, 0, 0)

    const end = new Date(start)
    end.setHours(end.getHours() + 1)

    setNewAppointment({
      title: '',
      customer: '',
      customer_email: '',
      description: '',
      location: '',
      start_time: toLocalDateTimeValue(start),
      end_time: toLocalDateTimeValue(end),
    })
    setAppointmentMessage('')
    setAppointmentError('')
    setShowAppointmentForm(true)
  }

  const editAppointment = (appointment) => {
    setEditingAppointment(appointment)
    setNewAppointment({
      title: appointment.title || '',
      customer: appointment.customer || '',
      customer_email: appointment.customer_email || '',
      description: appointment.description || '',
      location: appointment.location || '',
      start_time: toLocalDateTimeValue(new Date(appointment.start_time)),
      end_time: toLocalDateTimeValue(new Date(appointment.end_time)),
    })
    setAppointmentError('')
    setAppointmentMessage('')
    setShowAppointmentForm(true)
  }

  const deleteAppointment = async (appointment) => {
    if (!window.confirm(`Delete "${appointment.title}"? This cannot be undone.`)) {
      return
    }

    setAppointmentError('')
    setAppointmentMessage('')

    try {
      await requestAppointments('DELETE', undefined, appointment.id)
      setAppointments((current) =>
        current.filter((item) => item.id !== appointment.id)
      )
      setAppointmentMessage('Appointment deleted successfully.')
    } catch (error) {
      setAppointmentError(error.message || 'Could not delete the appointment.')
    }
  }

  const saveAppointment = async (event) => {
    event.preventDefault()
    setSavingAppointment(true)
    setAppointmentError('')
    setAppointmentMessage('')

    if (
      !newAppointment.title.trim() ||
      !newAppointment.start_time ||
      !newAppointment.end_time ||
      new Date(newAppointment.end_time) <= new Date(newAppointment.start_time)
    ) {
      setAppointmentError('Enter a title and make sure the end time is after the start time.')
      setSavingAppointment(false)
      return
    }

    try {
      const result = await requestAppointments(
        editingAppointment ? 'PATCH' : 'POST',
        {
        ...newAppointment,
        start_time: new Date(newAppointment.start_time).toISOString(),
        end_time: new Date(newAppointment.end_time).toISOString(),
        },
        editingAppointment?.id,
      )

      if (result.appointment) {
        setAppointments((current) => editingAppointment
          ? current.map((item) => item.id === result.appointment.id
            ? result.appointment
            : item)
          : [...current, result.appointment]
        )
      } else {
        await loadAppointments()
      }

      setShowAppointmentForm(false)
      setEditingAppointment(null)
      setAppointmentMessage(editingAppointment
        ? 'Appointment updated successfully.'
        : 'Appointment saved successfully.'
      )

      if (result.appointment?.start_time) {
        const appointmentDate = new Date(result.appointment.start_time)
        setSelectedDate(appointmentDate)
        setCalendarDate(appointmentDate)
      }
    } catch (error) {
      setAppointmentError(error.message || 'Could not save the appointment.')
    } finally {
      setSavingAppointment(false)
    }
  }

  return (
    <section className="scheduler-page">
      <div className="scheduler-heading">
        <div>
          <span className="scheduler-eyebrow">WORKSPACE</span>
          <h2>Scheduler</h2>
          <p>Organise appointments and keep track of your customers.</p>
        </div>

        <button
          type="button"
          className="scheduler-add-button"
          onClick={openAppointmentForm}
        >
          + New appointment
        </button>
      </div>

      {appointmentError && (
        <div className="scheduler-notice scheduler-error" role="alert">
          {appointmentError}
        </div>
      )}

      {appointmentMessage && (
        <div className="scheduler-notice scheduler-success" role="status">
          {appointmentMessage}
        </div>
      )}

      {showAppointmentForm && (
        <form className="scheduler-appointment-form" onSubmit={saveAppointment}>
          <h3>{editingAppointment ? 'Edit appointment' : 'New appointment'}</h3>

          <label>
            Appointment title *
            <input
              required
              maxLength={160}
              value={newAppointment.title}
              onChange={(event) => setNewAppointment({
                ...newAppointment,
                title: event.target.value,
              })}
              placeholder="e.g. Plumbing repair"
            />
          </label>

          <label>
            Customer name
            <input
              maxLength={160}
              value={newAppointment.customer}
              onChange={(event) => setNewAppointment({
                ...newAppointment,
                customer: event.target.value,
              })}
              placeholder="Customer name"
            />
          </label>

          <label>
            Customer email
            <input
              type="email"
              maxLength={254}
              value={newAppointment.customer_email || ''}
              onChange={(event) => setNewAppointment({
                ...newAppointment,
                customer_email: event.target.value,
              })}
              placeholder="customer@example.com"
            />
          </label>

          <label>
            Location
            <input
              maxLength={300}
              value={newAppointment.location}
              onChange={(event) => setNewAppointment({
                ...newAppointment,
                location: event.target.value,
              })}
              placeholder="Appointment location"
            />
          </label>

          <label>
            Description
            <textarea
              maxLength={2000}
              value={newAppointment.description}
              onChange={(event) => setNewAppointment({
                ...newAppointment,
                description: event.target.value,
              })}
              placeholder="Additional details"
              rows={3}
            />
          </label>

          <div className="scheduler-form-times">
            <label>
              Starts *
              <input
                required
                type="datetime-local"
                value={newAppointment.start_time}
                onChange={(event) => setNewAppointment({
                  ...newAppointment,
                  start_time: event.target.value,
                })}
              />
            </label>

            <label>
              Ends *
              <input
                required
                type="datetime-local"
                value={newAppointment.end_time}
                onChange={(event) => setNewAppointment({
                  ...newAppointment,
                  end_time: event.target.value,
                })}
              />
            </label>
          </div>

          <div className="scheduler-form-actions">
            <button type="submit" disabled={savingAppointment}>
              {savingAppointment
                ? 'Saving...'
                : editingAppointment ? 'Save changes' : 'Save appointment'}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowAppointmentForm(false)
                setEditingAppointment(null)
              }}
              disabled={savingAppointment}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="scheduler-toolbar">
        <div className="scheduler-navigation">
          <button onClick={() => moveCalendar(-1)} aria-label="Previous">
            ‹
          </button>
          <button
            onClick={() => {
              const today = new Date()
              setCalendarDate(today)
              setSelectedDate(today)
            }}
          >
            Today
          </button>
          <button onClick={() => moveCalendar(1)} aria-label="Next">
            ›
          </button>
        </div>

        <h3>{heading}</h3>

        <div className="scheduler-views">
          {['month', 'week', 'day'].map((view) => (
            <button
              key={view}
              className={calendarView === view ? 'selected' : ''}
              onClick={() => setCalendarView(view)}
            >
              {view.charAt(0).toUpperCase() + view.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className={`scheduler-calendar ${calendarView}`}>
        {weekdays.map((day) => (
          <div className="scheduler-weekday" key={day}>
            {day}
          </div>
        ))}

        {days.map((date) => {
          const appointmentCount = appointments.filter((appointment) =>
            appointment.start_time &&
            dateKey(new Date(appointment.start_time)) === dateKey(date)
          ).length

          return (
            <button
              key={date.toISOString()}
              className={[
                'scheduler-date',
                calendarView === 'month' &&
                  date.getMonth() !== calendarDate.getMonth()
                  ? 'outside-month' : '',
                sameDay(date, new Date()) ? 'today' : '',
                sameDay(date, selectedDate) ? 'chosen' : '',
              ].filter(Boolean).join(' ')}
              onClick={() => {
                setSelectedDate(date)
                setCalendarDate(date)
              }}
            >
              <span>{date.getDate()}</span>

              {sameDay(date, new Date()) && <small>Today</small>}

              {appointmentCount > 0 && (
                <small>
                  {appointmentCount} appointment{appointmentCount === 1 ? '' : 's'}
                </small>
              )}
            </button>
          )
        })}
      </div>

      <div className="scheduler-empty">
        <h3>
          Schedule for {selectedDate.toLocaleDateString('en', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </h3>

        <h4>Appointments</h4>

        {appointmentsLoading ? (
          <p>Loading appointments...</p>
        ) : selectedAppointments.length === 0 ? (
          <p>No appointments scheduled for this day.</p>
        ) : (
          <div className="scheduler-work-list">
            {selectedAppointments.map((appointment) => (
              <article
                className="scheduler-work-item"
                key={appointment.id}
              >
                <strong>{appointment.title}</strong>
                <span>
                  {displayDateTime(appointment.start_time)}
                  {' – '}
                  {displayDateTime(appointment.end_time)}
                </span>
                {appointment.customer && <span>Customer: {appointment.customer}</span>}
                {appointment.location && <span>Location: {appointment.location}</span>}
                {appointment.description && <p>{appointment.description}</p>}
                <small>Status: {appointment.status || 'scheduled'}</small>
                <div className="scheduler-form-actions">
                  <button type="button" onClick={() => editAppointment(appointment)}>
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteAppointment(appointment)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        <h4>Work records</h4>

        {selectedWork.length === 0 ? (
          <p>No dated work records for this day yet.</p>
        ) : (
          <div className="scheduler-work-list">
            {selectedWork.map((record, index) => (
              <article
                className="scheduler-work-item"
                key={record.id || `${record.service}-${index}`}
              >
                <strong>{record.service || 'Work record'}</strong>
                <span>{record.customer || 'Customer not specified'}</span>
                <span>₦{Number(record.amount || 0).toLocaleString()}</span>
                <small>{record.status || 'Completed'}</small>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
