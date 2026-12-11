import { useEffect, useState } from 'react';
import { certificateApi } from '../../api/services';
import apiClient, { getErrorMessage } from '../../api/client';
import { CategoryBadge, EmptyState, Spinner, formatDate } from '../../components/UI';
import toast from 'react-hot-toast';
import { Award, Download } from 'lucide-react';

export default function MyCertificatesPage() {
  const [certs, setCerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await certificateApi.myCertificates();
        setCerts(res.data?.data || []);
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load certificates'));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleDownload = async (cert) => {
    setDownloadingId(cert._id);
    try {
      const res = await apiClient.get(`/certificates/${cert._id}/download`, {
        responseType: 'blob',
      });
      const blobUrl = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${cert.certificateNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
      toast.success('Certificate downloaded!');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to download PDF certificate'));
    } finally {
      setDownloadingId(null);
    }
  };

  if (loading) return <Spinner label="Loading your certificates..." />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">My Certificates</h2>
        <p className="text-sm text-slate-500">
          Official participation PDF certificates issued after attended events are marked Completed
        </p>
      </div>

      {certs.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No certificates earned yet"
          description="Attend an approved event and once the organizer marks it Completed, your certificate will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {certs.map((c) => (
            <div key={c._id} className="card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between">
                  <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
                    <Award className="h-5 w-5" />
                  </div>
                  {c.event?.category && <CategoryBadge category={c.event.category} />}
                </div>
                <h3 className="mt-3 text-lg font-bold text-slate-900">
                  {c.event?.title || 'Campus Event'}
                </h3>
                <p className="mt-1 text-xs font-mono text-slate-500">
                  ID: {c.certificateNumber}
                </p>
                <p className="mt-2 text-xs text-slate-600">
                  Issued: {formatDate(c.issuedAt)} · Venue: {c.event?.venue?.name || 'Campus'}
                </p>
              </div>

              <button
                type="button"
                disabled={downloadingId === c._id}
                onClick={() => handleDownload(c)}
                className="btn-primary mt-5 w-full"
              >
                <Download className="h-4 w-4" />
                {downloadingId === c._id ? 'Preparing PDF...' : 'Download PDF Certificate'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
