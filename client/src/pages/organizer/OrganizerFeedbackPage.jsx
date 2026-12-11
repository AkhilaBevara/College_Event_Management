import { useEffect, useState } from 'react';
import { feedbackApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';
import { EmptyState, Spinner, formatDateTime } from '../../components/UI';
import toast from 'react-hot-toast';
import { MessageSquare, Star } from 'lucide-react';

export default function OrganizerFeedbackPage() {
  const [data, setData] = useState({ reviews: [], perEventStats: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await feedbackApi.myOrganizerFeedback();
        setData(res.data?.data || { reviews: [], perEventStats: [] });
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load feedback'));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <Spinner label="Loading student feedback..." />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Event Feedback & Ratings</h2>
        <p className="text-sm text-slate-500">
          Verified reviews submitted by students who attended your events
        </p>
      </div>

      {data.perEventStats.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.perEventStats.map((item) => (
            <div key={item.eventId} className="card p-5">
              <p className="text-xs font-semibold uppercase text-indigo-600">{item.category}</p>
              <h3 className="mt-1 font-bold text-slate-900">{item.title}</h3>
              <div className="mt-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-lg font-bold text-amber-600">
                  <Star className="h-5 w-5 fill-amber-400 text-amber-500" />
                  {item.averageRating} / 5
                </span>
                <span className="text-xs text-slate-500">{item.totalReviews} review(s)</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {data.reviews.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No student feedback yet"
          description="Feedback appears here after attended students rate your events."
        />
      ) : (
        <div className="card divide-y divide-slate-100">
          {data.reviews.map((rev) => (
            <div key={rev._id} className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {rev.event?.title}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      · by {rev.student?.name}
                    </span>
                  </p>
                  <p className="text-xs text-slate-400">{formatDateTime(rev.createdAt)}</p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                  {rev.rating}/5
                </span>
              </div>
              <p className="mt-2 text-sm text-slate-600">{rev.comment}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
