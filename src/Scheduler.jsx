import { useMemo, useState } from 'react'

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export default function Scheduler({
  calendarDate,
  setCalendarDate,
  calendarView,
  setCalendarView,
}) {
  const [selectedDate, setSelectedDate] = useState(
    () => new Date()
  )

  const days = useMemo(() => {
    const year = calendarDate.getFullYear()
    const month = calendarDate.getMonth()
    let start

    if (calendarView === 'month') {
      start = new Date(year, month, 1)
      start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
      return Array.from({ length: 42 }, (_, i) => {
        const date = new Date(start)
        date.setDate(start.getDate() + i)
        return date
      })
    }

    start = new Date(calendarDate)
    start.setHours(0, 0, 0, 0)

    if (calendarView === 'week') {
      start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
      return Array.from({ length: 7 }, (_, i) => {
        const date = new Date(start)
        date.setDate(start.getDate() + i)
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
        next.getDate() + amount * (calendarView === 'week' ? 7 : 1)
      )
    }

    setCalendarDate(next)
    setSelectedDate(next)
  }

  const sameDay = (a, b) =>
    a.toDateString() === b.toDateString()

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

  return (
    <section className="scheduler-page">
      <div className="scheduler-heading">
        <div>
          <span className="scheduler-eyebrow">WORKSPACE</span>
          <h2>Scheduler</h2>
          <p>Organise appointments and keep track of your customers.</p>
        </div>
      </div>

      <div className="scheduler-toolbar">
        <div className="scheduler-navigation">
          <button onClick={() => moveCalendar(-1)} aria-label="Previous">
            ‹
          </button>
          <button onClick={() => setCalendarDate(new Date())}>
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

        {days.map((date) => (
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
            {sameDay(date, new Date()) && (
              <small>Today</small>
            )}
          </button>
        ))}
      </div>

      <div className="scheduler-empty">
        <div className="scheduler-empty-icon">▦</div>
        <h3>No appointments displayed yet</h3>
        <p>
          Your appointment calendar will appear here once we connect
          it to your SkillBiz database.
        </p>
        <span>
          Selected date: {selectedDate.toLocaleDateString('en', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </span>
      </div>
    </section>
  )
}
