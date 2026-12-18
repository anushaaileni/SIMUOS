import { useEffect, useState } from 'react';
import './InterruptManagement.css';
import InterruptVisualization from './InterruptVisualization';

const API_URL = 'http://127.0.0.1:5000';

function InterruptManagement() {
  const [source, setSource] = useState('Keyboard');
  const [interruptType, setInterruptType] = useState('Hardware');
  const [priority, setPriority] = useState('5');
  const [details, setDetails] = useState('Keyboard key pressed');

  const [status, setStatus] = useState(null);
  const [actionResult, setActionResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function callApi(endpoint, method = 'GET', body = null) {
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    if (body !== null) {
      options.body = JSON.stringify(body);
    }

    let response;

    try {
      response = await fetch(`${API_URL}${endpoint}`, options);
    } catch {
      throw new Error(
        'Cannot connect to Flask backend. Make sure python app.py is running on port 5000.'
      );
    }

    let data;

    try {
      data = await response.json();
    } catch {
      throw new Error('The server returned an invalid response.');
    }

    if (!response.ok) {
      throw new Error(data.error || `Request failed (${response.status})`);
    }

    if (data.error) {
      throw new Error(data.error);
    }

    return data;
  }

  // Get pending and handled interrupt information
  async function refreshStatus(showError = true) {
    try {
      const data = await callApi('/api/interrupt/status');
      setStatus(data);
      return data;
    } catch (err) {
      if (showError) {
        setError(err.message);
      }
      return null;
    }
  }

  useEffect(() => {
    refreshStatus(false);
  }, []);

  // Reset input fields and previous results
  function resetInputs() {
    setSource('');
    setInterruptType('Hardware');
    setPriority('');
    setDetails('');
    setActionResult(null);
    setError('');
  }

  async function handleRefreshStatus() {
    setLoading(true);
    setError('');
    setActionResult(null);

    try {
      await refreshStatus();
    } finally {
      setLoading(false);
    }
  }

  // Generate a new interrupt
  async function generateInterrupt() {
    setLoading(true);
    setError('');
    setActionResult(null);

    try {
      const priorityValue = Number(priority);

      if (!source.trim()) {
        throw new Error('Please enter an interrupt source.');
      }

      if (!interruptType.trim()) {
        throw new Error('Please enter an interrupt type.');
      }

      if (
        !Number.isInteger(priorityValue) ||
        priorityValue < 1 ||
        priorityValue > 10
      ) {
        throw new Error('Priority must be a whole number between 1 and 10.');
      }

      const data = await callApi(
        '/api/interrupt/generate',
        'POST',
        {
          source: source.trim(),
          interrupt_type: interruptType.trim(),
          priority: priorityValue,
          details: details.trim() || null
        }
      );

      setActionResult(data);
      await refreshStatus(false);

    } catch (err) {
      setError(err.message || 'Unable to generate interrupt.');
    } finally {
      setLoading(false);
    }
  }

  // Handle the highest-priority pending interrupt
  async function handleInterrupt() {
    setLoading(true);
    setError('');
    setActionResult(null);

    try {
      const data = await callApi(
        '/api/interrupt/handle',
        'POST'
      );

      setActionResult(data);
      await refreshStatus(false);

    } catch (err) {
      setError(err.message || 'Unable to handle interrupt.');
    } finally {
      setLoading(false);
    }
  }

  // Display one interrupt
  function InterruptCard({ interrupt }) {
    return (
      <div className="interrupt-card">
        <div className="interrupt-card-top">
          <strong>{interrupt.interrupt_id}</strong>
          <span className={`interrupt-status ${
            interrupt.status === 'Handled' ? 'handled' : 'pending'
          }`}>
            {interrupt.status}
          </span>
        </div>

        <div className="interrupt-card-details">
          <p>
            <span>Source</span>
            <strong>{interrupt.source}</strong>
          </p>

          <p>
            <span>Type</span>
            <strong>{interrupt.interrupt_type}</strong>
          </p>

          <p>
            <span>Priority</span>
            <strong>{interrupt.priority} / 10</strong>
          </p>

          {interrupt.details && (
            <p>
              <span>Details</span>
              <strong>{String(interrupt.details)}</strong>
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <section className="interrupt-workspace">

      <div className="interrupt-heading">
        <div>
          <h2>Interrupt Management</h2>
          <p>
            Generate, prioritize and handle operating system interrupts.
          </p>
        </div>

        <div className="interrupt-actions">
          <button
            type="button"
            className="interrupt-refresh-button"
            disabled={loading}
            onClick={handleRefreshStatus}
          >
            Refresh Status
          </button>

          <button
            type="button"
            className="interrupt-refresh-button"
            disabled={loading}
            onClick={resetInputs}
          >
            Reset Inputs
          </button>
        </div>
      </div>

      {/* Generate Interrupt */}
      <div className="interrupt-panel">
        <h3>1. Generate Interrupt</h3>
        <p>Create a new hardware or software interrupt.</p>

        <label>Interrupt Source</label>
        <input
          type="text"
          value={source}
          onChange={(e) => setSource(e.target.value)}
          placeholder="Example: Keyboard"
        />

        <label>Interrupt Type</label>
        <select
          value={interruptType}
          onChange={(e) => setInterruptType(e.target.value)}
        >
          <option value="Hardware">Hardware</option>
          <option value="Software">Software</option>
          <option value="Timer">Timer</option>
          <option value="I/O">I/O</option>
          <option value="Keyboard">Keyboard</option>
          <option value="Mouse">Mouse</option>
          <option value="Network">Network</option>
        </select>

        <label>Priority (1–10)</label>
        <input
          type="number"
          min="1"
          max="10"
          step="1"
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
        />

        <label>Details (Optional)</label>
        <textarea
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          rows="3"
          placeholder="Enter interrupt details"
        />

        <button
          type="button"
          disabled={loading}
          onClick={generateInterrupt}
        >
          {loading ? 'Processing...' : 'Generate Interrupt'}
        </button>
      </div>

      {/* Handle Interrupt */}
      <div className="interrupt-panel">
        <h3>2. Interrupt Handling</h3>
        <p>
          The system handles the pending interrupt with the highest priority.
          If priorities are equal, the oldest interrupt is handled first.
        </p>

        <button
          type="button"
          disabled={loading}
          onClick={handleInterrupt}
        >
          {loading ? 'Processing...' : 'Handle Highest Priority Interrupt'}
        </button>
      </div>

      {/* Action Result */}
      {actionResult && (
        <div className="interrupt-panel interrupt-result">
          <h3>Simulation Result</h3>

          <p className="interrupt-success">
            {actionResult.message}
          </p>

          {actionResult.interrupt && (
            <>
              <h4>Generated Interrupt</h4>
              <InterruptCard interrupt={actionResult.interrupt} />
            </>
          )}

          {actionResult.handled_interrupt && (
            <>
              <h4>Handled Interrupt</h4>
              <InterruptCard interrupt={actionResult.handled_interrupt} />
            </>
          )}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="interrupt-error">
          <strong>Simulation Error</strong>
          <p>{error}</p>
        </div>
      )}

      {/* Interrupt Statistics */}
      {status && (
        <>
          <div className="interrupt-panel">
            <h3>3. Interrupt Statistics</h3>

            <div className="interrupt-stat-grid">
              <div className="interrupt-stat">
                <span>Total Generated</span>
                <strong>{status.total_generated}</strong>
              </div>

              <div className="interrupt-stat">
                <span>Pending Interrupts</span>
                <strong>{status.pending_count}</strong>
              </div>

              <div className="interrupt-stat">
                <span>Handled Interrupts</span>
                <strong>{status.handled_count}</strong>
              </div>
            </div>
          </div>

          <InterruptVisualization
            status={status}
            actionResult={actionResult}
          />

          {/* Pending Interrupts */}
          <div className="interrupt-panel">
            <h3>Pending Interrupts</h3>
            <p>Ordered by priority, highest first.</p>

            {status.pending_interrupts.length === 0 ? (
              <p className="interrupt-empty">
                No pending interrupts.
              </p>
            ) : (
              <div className="interrupt-list">
                {status.pending_interrupts.map((interrupt) => (
                  <InterruptCard
                    key={interrupt.interrupt_id}
                    interrupt={interrupt}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Handled Interrupts */}
          <div className="interrupt-panel">
            <h3>Handled Interrupts</h3>

            {status.handled_interrupts.length === 0 ? (
              <p className="interrupt-empty">
                No interrupts have been handled yet.
              </p>
            ) : (
              <div className="interrupt-list">
                {status.handled_interrupts.map((interrupt) => (
                  <InterruptCard
                    key={interrupt.interrupt_id}
                    interrupt={interrupt}
                  />
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {!status && !error && (
        <div className="interrupt-loading">
          Loading interrupt status...
        </div>
      )}

    </section>
  );
}

export default InterruptManagement;
