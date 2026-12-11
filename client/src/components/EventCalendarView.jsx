import { useEffect, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { useNavigate } from 'react-router-dom';
import { eventApi } from '../api/services';
import { CategoryBadge, Modal, Spinner, formatDateTime } from './UI';
import { CalendarDays, MapPin, Users } from 'lucide-react';

const LEGEND = [
  { name: 'Technical', color: '#2563eb' },
  { name: 'Cultural', color: '#db2777' },
  { name: 'Sports', color: '#16a34a' },
  { name: 'Workshop', color: '#d97706' },
  { name: 'Seminar', color: '#7c3aed' },
  { name: 'Hackathon', color: '#0891b2' },
];

export default function EventCalendarView({ detailBasePath = '' }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const res = await eventApi.calendar();
        setEvents(res.data?.data || []);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <Spinner label="Loading campus calendar..." />;

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center gap-3 p-4">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Categories:
        </span>
        {LEGEND.map((item) => (
          <span key={item.name} className="inline-flex items-center gap-1.5 text-xs text-slate-700">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            {item.name}
          </span>
        ))}
      </div>

      <div className="card p-4">
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,timeGridDay',
          }}
          events={events}
          height="auto"
          eventClick={(info) => {
            setSelected({
              id: info.event.id,
              title: info.event.title,
              start: info.event.start,
              end: info.event.end,
              ...info.event.extendedProps,
            });
          }}
        />
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title || 'Event Details'}
      >
        {selected && (
          <div className="space-y-4 text-sm text-slate-700">
            <div className="flex items-center gap-2">
              <CategoryBadge category={selected.category} />
              <span className="text-xs font-medium text-slate-500">
                {selected.organizer}
              </span>
            </div>
            <div className="space-y-2 rounded-lg bg-slate-50 p-3">
              <p className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-indigo-600" />
                <span>
                  {formatDateTime(selected.start)} — {formatDateTime(selected.end)}
                </span>
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-indigo-600" />
                <span>
                  {selected.venue} {selected.building ? `(${selected.building})` : ''}
                </span>
              </p>
              <p className="flex items-center gap-2">
                <Users className="h-4 w-4 text-indigo-600" />
                <span>
                  {selected.registeredCount} / {selected.capacity} registered
                </span>
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="btn-secondary"
              >
                Close
              </button>
              {detailBasePath && (
                <button
                  type="button"
                  onClick={() => {
                    const id = selected.id;
                    setSelected(null);
                    navigate(`${detailBasePath}/${id}`);
                  }}
                  className="btn-primary"
                >
                  View Full Event
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
