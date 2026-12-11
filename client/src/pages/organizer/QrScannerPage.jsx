import { useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { attendanceApi, eventApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';
import { Spinner, formatDateTime } from '../../components/UI';
import toast from 'react-hot-toast';
import { CheckCircle2, QrCode, XCircle } from 'lucide-react';

export default function QrScannerPage() {
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [attendance, setAttendance] = useState({ records: [], totalRegistered: 0, totalAttended: 0 });
  const [manualToken, setManualToken] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [scannerEnabled, setScannerEnabled] = useState(false);

  const selectedEventRef = useRef(selectedEventId);
  selectedEventRef.current = selectedEventId;
  const lastScanRef = useRef({ token: '', time: 0 });

  useEffect(() => {
    (async () => {
      try {
        const res = await eventApi.list({ mine: true, status: 'Approved', limit: 50 });
        const list = res.data?.data || [];
        setEvents(list);
        if (list.length > 0) {
          setSelectedEventId(list[0]._id);
        }
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load approved events'));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const loadAttendance = async (evId) => {
    if (!evId) return;
    try {
      const res = await attendanceApi.eventAttendance(evId);
      setAttendance(res.data?.data || { records: [], totalRegistered: 0, totalAttended: 0 });
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAttendance(selectedEventId);
  }, [selectedEventId]);

  const submitQrToken = async (token) => {
    const clean = token.trim();
    if (!clean) return;

    // Debounce identical consecutive camera reads within 2.5 seconds
    const now = Date.now();
    if (lastScanRef.current.token === clean && now - lastScanRef.current.time < 2500) {
      return;
    }
    lastScanRef.current = { token: clean, time: now };

    try {
      const res = await attendanceApi.scan({
        qrToken: clean,
        ...(selectedEventRef.current ? { eventId: selectedEventRef.current } : {}),
      });
      const data = res.data?.data;
      setScanResult({
        success: true,
        message: res.data?.message || 'Attendance marked!',
        student: data?.student,
      });
      toast.success(res.data?.message || 'Checked in!');
      await loadAttendance(selectedEventRef.current);
    } catch (err) {
      const msg = getErrorMessage(err, 'Invalid or duplicate QR ticket');
      setScanResult({ success: false, message: msg });
      toast.error(msg);
    }
  };

  useEffect(() => {
    if (!scannerEnabled) return undefined;

    const scanner = new Html5QrcodeScanner(
      'qr-reader-container',
      { fps: 10, qrbox: { width: 240, height: 240 } },
      false
    );

    scanner.render(
      (decodedText) => {
        submitQrToken(decodedText);
      },
      () => {
        // Ignore routine frame decode misses
      }
    );

    return () => {
      scanner.clear().catch(() => {});
    };
  }, [scannerEnabled]);

  if (loading) return <Spinner label="Loading QR attendance scanner..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">QR Attendance Scanner</h2>
          <p className="text-sm text-slate-500">
            Scan student QR passes using your webcam or paste a ticket token directly
          </p>
        </div>

        <div className="w-full sm:w-72">
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="input-field"
          >
            <option value="">All My Approved Events</option>
            {events.map((ev) => (
              <option key={ev._id} value={ev._id}>
                {ev.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Scanner Panel */}
        <div className="card space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <QrCode className="h-5 w-5 text-indigo-600" /> Camera Scanner
            </h3>
            <button
              type="button"
              onClick={() => setScannerEnabled((s) => !s)}
              className={scannerEnabled ? 'btn-danger text-xs' : 'btn-primary text-xs'}
            >
              {scannerEnabled ? 'Stop Camera' : 'Start Camera Scanner'}
            </button>
          </div>

          {scannerEnabled ? (
            <div id="qr-reader-container" className="overflow-hidden rounded-xl border border-slate-200" />
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">
              Click <strong>Start Camera Scanner</strong> to scan student QR codes with your device camera.
            </div>
          )}

          {/* Manual fallback */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitQrToken(manualToken);
              setManualToken('');
            }}
            className="border-t border-slate-100 pt-4"
          >
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Manual QR Token Verification
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={manualToken}
                onChange={(e) => setManualToken(e.target.value)}
                placeholder="Paste signed QR token (<id>.<signature>)"
                className="input-field"
              />
              <button type="submit" className="btn-primary shrink-0">
                Verify & Check In
              </button>
            </div>
          </form>

          {scanResult && (
            <div
              className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
                scanResult.success
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-rose-200 bg-rose-50 text-rose-800'
              }`}
            >
              {scanResult.success ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              ) : (
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              )}
              <div>
                <p className="font-semibold">{scanResult.message}</p>
                {scanResult.student && (
                  <p className="mt-0.5 text-xs">
                    {scanResult.student.email} · {scanResult.student.studentId || 'Student'}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Attendance List */}
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">Checked-In Roster</h3>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              {attendance.totalAttended} / {attendance.totalRegistered} attended
            </span>
          </div>

          {!selectedEventId ? (
            <p className="text-sm text-slate-500">Select an event to view its attendance roster.</p>
          ) : attendance.records.length === 0 ? (
            <p className="text-sm text-slate-500">No students checked in yet for this event.</p>
          ) : (
            <div className="max-h-96 overflow-y-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-3">Student</th>
                    <th className="py-2 pr-3">ID</th>
                    <th className="py-2">Checked In</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attendance.records.map((rec) => (
                    <tr key={rec._id}>
                      <td className="py-2.5 pr-3">
                        <p className="font-medium text-slate-900">{rec.student?.name}</p>
                        <p className="text-xs text-slate-400">{rec.student?.department}</p>
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-slate-600">
                        {rec.student?.studentId || '—'}
                      </td>
                      <td className="py-2.5 text-xs text-slate-500">
                        {formatDateTime(rec.markedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
