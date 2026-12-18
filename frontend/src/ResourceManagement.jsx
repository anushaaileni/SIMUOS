
import { useEffect, useState } from 'react';
import './ResourceManagement.css';
import ResourceVisualization from './ResourceVisualization';

const API_URL = 'http://127.0.0.1:5000';

function ResourceManagement() {
  const [resources, setResources] = useState('{"Printer":5,"Scanner":3,"USB":10}');
  const [processId, setProcessId] = useState('P1');
  const [request, setRequest] = useState('{"Printer":1,"Scanner":1}');
  const [release, setRelease] = useState('');
  const [status, setStatus] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function apiRequest(endpoint, method = 'GET', body = null) {
    const options = { method };

    if (body !== null) {
      options.headers = { 'Content-Type': 'application/json' };
      options.body = JSON.stringify(body);
    }

    const response = await fetch(`${API_URL}${endpoint}`, options);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || data.message || 'Request failed');
    }

    return data;
  }

  async function fetchStatus() {
    try {
      const data = await apiRequest('/api/resource/status');
      setStatus(data);
    } catch (err) {
      setStatus(null);
      setError(err.message || 'Unable to refresh status');
    }
  }

  async function refreshStatus() {
    setResources('{"Printer":5,"Scanner":3,"USB":10}');
    setProcessId('P1');
    setRequest('{"Printer":1,"Scanner":1}');
    setRelease('');
    setResult(null);
    setError('');
    await fetchStatus();
  }

  function resetInputs() {
    setResources('');
    setProcessId('');
    setRequest('');
    setRelease('');
    setResult(null);
    setError('');
  }

  useEffect(() => {
    fetchStatus();
  }, []);

  async function runAction(action) {
    setLoading(true);
    setError('');
    setResult(null);

    try {
      let data;

      if (action === 'initialize') {
        const parsedResources = JSON.parse(resources);

        data = await apiRequest('/api/resource/initialize', 'POST', {
          resources: parsedResources,
        });
      }

      if (action === 'allocate') {
        data = await apiRequest('/api/resource/allocate', 'POST', {
          process_id: processId,
          request: JSON.parse(request),
        });
      }

      if (action === 'deallocate') {
        const body = { process_id: processId };

        if (release.trim()) {
          body.release = JSON.parse(release);
        }

        data = await apiRequest('/api/resource/deallocate', 'POST', body);
      }

      setResult(data);
      await fetchStatus();
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="resource-workspace" id="resources">
      <div className="resource-heading">
        <div>
          <h2>Resource Management</h2>
          <p>Initialize, allocate, release and monitor system resources.</p>
        </div>
        <div className="resource-actions">
          <button type="button" className="resource-secondary-button"
            onClick={refreshStatus} disabled={loading}>
            Refresh Status
          </button>
          <button type="button" className="resource-secondary-button"
            onClick={resetInputs} disabled={loading}>
            Reset Inputs
          </button>
        </div>
      </div>

      <div className="resource-panel">
        <h3>Initialize Resources</h3>
        <p className="resource-help">
          Enter the total quantity of each resource in JSON format.
        </p>
        <textarea
          value={resources}
          onChange={(e) => setResources(e.target.value)}
          rows="3"
          placeholder='{"Printer":5,"Scanner":3,"USB":10}'
          spellCheck="false"
        />
        <button onClick={() => runAction('initialize')} disabled={loading}>
          Initialize
        </button>
      </div>

      <div className="resource-panel">
        <h3>Allocate Resources</h3>
        <label>Process ID</label>
        <input
          value={processId}
          onChange={(e) => setProcessId(e.target.value)}
          placeholder="Example: P1"
        />

        <label>Resource Request (JSON)</label>
        <textarea
          value={request}
          onChange={(e) => setRequest(e.target.value)}
          rows="3"
          placeholder='{"Printer":1,"Scanner":1}'
          spellCheck="false"
        />
        <button onClick={() => runAction('allocate')} disabled={loading}>
          Allocate Resources
        </button>
      </div>

      <div className="resource-panel">
        <h3>Deallocate Resources</h3>
        <label>Process ID</label>
        <input
          value={processId}
          onChange={(e) => setProcessId(e.target.value)}
          placeholder="Example: P1"
        />

        <label>Resources to Release (JSON, optional)</label>
        <textarea
          value={release}
          onChange={(e) => setRelease(e.target.value)}
          rows="3"
          placeholder='Leave blank to release all resources, or enter {"Printer":1}'
          spellCheck="false"
        />
        <button
          className="resource-danger-button"
          onClick={() => runAction('deallocate')}
          disabled={loading}
        >
          Deallocate Resources
        </button>
      </div>

      {loading && <p className="resource-help">Processing request...</p>}

      {error && <div className="resource-error">{error}</div>}

      <ResourceVisualization
        status={status}
        result={result}
      />

      <div className="resource-panel">
        <h3>FIFO Waiting Queue</h3>
        <p className="resource-help">
          Requests are processed in arrival order when resources become available.
        </p>

        {status?.waiting_queue?.length > 0 ? (
          status.waiting_queue.map((item, index) => (
            <div className="resource-queue-item" key={`${item.process_id}-${index}`}>
              <strong>{index + 1}. {item.process_id}</strong>
              <span>Waiting</span>
              <code>{JSON.stringify(item.request)}</code>
            </div>
          ))
        ) : (
          <p className="resource-help">No processes are waiting.</p>
        )}

        {result?.granted_requests?.length > 0 && (
          <div className="resource-success">
            Automatically allocated to:{" "}
            {result.granted_requests.map(item => item.process_id).join(", ")}
          </div>
        )}

        {result?.status === "Waiting" && (
          <div className="resource-help">
            {result.message}
          </div>
        )}
      </div>

    </section>
  );
}

export default ResourceManagement;
