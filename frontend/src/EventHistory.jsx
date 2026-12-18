import { useCallback, useEffect, useState } from 'react';
import './EventHistory.css';

const API_URL = 'http://127.0.0.1:5000';

function EventHistory() {
  const [events, setEvents] = useState([]);
  const [error, setError] = useState('');
  const [clearing, setClearing] = useState(false);

  const refreshEvents = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/events`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Could not load event history');
      }

      setEvents(data.events || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Backend connection failed');
    }
  }, []);

  useEffect(() => {
    refreshEvents();
    const timer = window.setInterval(refreshEvents, 3000);
    return () => window.clearInterval(timer);
  }, [refreshEvents]);

  async function clearHistory() {
    if (!window.confirm('Clear the complete simulation event history?')) {
      return;
    }

    setClearing(true);
    setError('');

    try {
      const response = await fetch(`${API_URL}/api/events/clear`, {
        method: 'POST'
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Could not clear history');
      }

      setEvents([]);
    } catch (err) {
      setError(err.message || 'Could not clear event history');
    } finally {
      setClearing(false);
    }
  }

  return (
    <section className="event-history-panel">
      <div className="event-history-heading">
        <div>
          <h2>Unified Event History</h2>
          <p>Track simulation actions, outcomes and explanations across modules.</p>
        </div>

        <div className="event-history-actions">
          <span className="event-count">{events.length} events</span>
          <button onClick={refreshEvents}>Refresh</button>
          <button
            className="event-clear-button"
            onClick={clearHistory}
            disabled={clearing || events.length === 0}
          >
            {clearing ? 'Clearing...' : 'Clear History'}
          </button>
        </div>
      </div>

      {error && <p className="event-error">{error}</p>}

      {events.length === 0 ? (
        <p className="event-empty">No simulation events yet. Run an operation to see its history here.</p>
      ) : (
        <div className="event-list">
          {events.map((event) => (
            <article className="event-item" key={event.id}>
              <div className="event-item-top">
                <strong>{event.module} · {event.action}</strong>
                <span className={`event-status ${event.status === 'Success' ? 'success' : 'failed'}`}>
                  {event.status}
                </span>
              </div>
              <p>{event.message}</p>
              <small>{event.reason}</small>
              <time>{new Date(event.timestamp).toLocaleString()}</time>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default EventHistory;
