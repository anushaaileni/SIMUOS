import { useState } from 'react';
import './DeadlockManagement.css';
import DeadlockVisualization from './DeadlockVisualization';

const API_URL = 'http://127.0.0.1:5000';

function DeadlockManagement() {
  const [available, setAvailable] = useState('[3,3,2]');

  const [allocation, setAllocation] = useState(
    '[[0,1,0],[2,0,0],[3,0,2],[2,1,1],[0,0,2]]'
  );

  const [requestMatrix, setRequestMatrix] = useState(
    '[[0,0,0],[2,0,2],[0,0,0],[1,0,0],[0,0,2]]'
  );

  const [maxNeed, setMaxNeed] = useState(
    '[[7,5,3],[3,2,2],[9,0,2],[2,2,2],[4,3,3]]'
  );

  const [processIndex, setProcessIndex] = useState('1');
  const [requestVector, setRequestVector] = useState('[1,0,2]');

  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Convert JSON input safely
  function parseInput(value, fieldName) {
    try {
      return JSON.parse(value);
    } catch {
      throw new Error(`${fieldName} contains invalid JSON. Please check the input.`);
    }
  }

  // Common API request function
  async function runAlgorithm(endpoint, extraData = {}) {
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const data = {
        available: parseInput(available, 'Available Resources'),
        allocation: parseInput(allocation, 'Allocation Matrix'),
        ...extraData
      };

      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });

      const responseData = await response.json();

      if (!response.ok) {
        throw new Error(
          responseData.error || `Server error: ${response.status}`
        );
      }

      if (responseData.error) {
        throw new Error(responseData.error);
      }

      setResult(responseData);

    } catch (err) {
      console.error('Deadlock API Error:', err);

      if (err instanceof TypeError) {
        setError(
          'Cannot connect to Flask backend. Make sure python app.py is running on port 5000.'
        );
      } else {
        setError(err.message || 'Something went wrong.');
      }

    } finally {
      setLoading(false);
    }
  }

  // 1. Deadlock Detection
  function detectDeadlock() {
    try {
      const request = parseInput(requestMatrix, 'Request Matrix');

      runAlgorithm('/api/deadlock/detect', {
        request: request
      });

    } catch (err) {
      setError(err.message);
      setResult(null);
    }
  }

  // 2. Banker's Algorithm
  function runBanker() {
    try {
      const max_need = parseInput(maxNeed, 'Maximum Need Matrix');

      runAlgorithm('/api/deadlock/banker', {
        max_need: max_need
      });

    } catch (err) {
      setError(err.message);
      setResult(null);
    }
  }

  // 3. Deadlock Avoidance
  function avoidDeadlock() {
    try {
      const max_need = parseInput(maxNeed, 'Maximum Need Matrix');
      const request = parseInput(requestVector, 'Request Vector');

      runAlgorithm('/api/deadlock/request', {
        max_need: max_need,
        process_index: Number(processIndex),
        request: request
      });

    } catch (err) {
      setError(err.message);
      setResult(null);
    }
  }

  function resetSimulation() {
    setAvailable('');
    setAllocation('');
    setRequestMatrix('');
    setMaxNeed('');
    setProcessIndex('');
    setRequestVector('');

    setResult(null);
    setError('');
    setLoading(false);
  }

  return (
    <section className="deadlock-workspace">

      <div className="deadlock-heading">
        <div>
          <h2>Deadlock Handling</h2>
          <p>Detect, prevent and avoid operating system deadlocks.</p>
        </div>

        <button
          type="button"
          className="deadlock-reset-button"
          onClick={resetSimulation}
          disabled={loading}
        >
          Reset Simulation
        </button>
      </div>

      {/* System Resource Configuration */}
      <div className="deadlock-panel">

        <h3>System Resource Configuration</h3>

        <p>
          Enter the available resources and current process allocations.
        </p>

        <label>Available Resources (JSON Array)</label>

        <textarea
          value={available}
          onChange={(e) => setAvailable(e.target.value)}
          rows="2"
          spellCheck="false"
        />

        <label>Allocation Matrix (JSON)</label>

        <textarea
          value={allocation}
          onChange={(e) => setAllocation(e.target.value)}
          rows="5"
          spellCheck="false"
        />

        <label>Maximum Need Matrix (JSON)</label>

        <textarea
          value={maxNeed}
          onChange={(e) => setMaxNeed(e.target.value)}
          rows="5"
          spellCheck="false"
        />

      </div>

      {/* Resource Allocation Graph */}
      <DeadlockVisualization
        available={available}
        allocation={allocation}
        requestMatrix={requestMatrix}
        maxNeed={maxNeed}
        processIndex={processIndex}
        requestVector={requestVector}
        result={result}
      />

      {/* Deadlock Detection */}
      <div className="deadlock-panel">

        <h3>1. Deadlock Detection</h3>

        <p>Check whether any process is deadlocked.</p>

        <label>Request Matrix (JSON)</label>

        <textarea
          value={requestMatrix}
          onChange={(e) => setRequestMatrix(e.target.value)}
          rows="5"
          spellCheck="false"
        />

        <button
          type="button"
          onClick={detectDeadlock}
          disabled={loading}
        >
          {loading ? 'Processing...' : 'Detect Deadlock'}
        </button>

      </div>

      {/* Banker's Algorithm */}
      <div className="deadlock-panel">

        <h3>2. Banker's Algorithm</h3>

        <p>Check whether the current system is in a safe state.</p>

        <button
          type="button"
          onClick={runBanker}
          disabled={loading}
        >
          {loading ? 'Processing...' : "Run Banker's Algorithm"}
        </button>

      </div>

      {/* Deadlock Avoidance */}
      <div className="deadlock-panel">

        <h3>3. Deadlock Avoidance</h3>

        <p>Check whether a resource request can be granted safely.</p>

        <label>Process Index (0, 1, 2...)</label>

        <input
          type="number"
          min="0"
          value={processIndex}
          onChange={(e) => setProcessIndex(e.target.value)}
        />

        <label>Resource Request Vector (JSON Array)</label>

        <textarea
          value={requestVector}
          onChange={(e) => setRequestVector(e.target.value)}
          rows="2"
          spellCheck="false"
        />

        <button
          type="button"
          onClick={avoidDeadlock}
          disabled={loading}
        >
          {loading ? 'Processing...' : 'Check Resource Request'}
        </button>

      </div>

      {/* Loading Message */}
      {loading && (
        <div className="deadlock-message">
          Processing simulation...
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="deadlock-error">
          <h3>Simulation Error</h3>
          <p>{error}</p>
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="deadlock-result">

          <h3>Simulation Result</h3>

          {result.deadlock_detected !== undefined && (
            <h4>
              Deadlock Detected:{' '}
              {result.deadlock_detected ? 'YES' : 'NO'}
            </h4>
          )}

          {result.safe_state !== undefined && (
            <h4>
              System State:{' '}
              {result.safe_state ? 'SAFE' : 'UNSAFE'}
            </h4>
          )}

          {result.granted !== undefined && (
            <h4>
              Resource Request:{' '}
              {result.granted ? 'GRANTED' : 'DENIED'}
            </h4>
          )}

          {result.message && (
            <p>{result.message}</p>
          )}

          {result.deadlocked_processes && (
            <p>
              Deadlocked Processes:{' '}
              {result.deadlocked_processes.join(', ') || 'None'}
            </p>
          )}

          {result.safe_sequence && (
            <p>
              Safe Sequence:{' '}
              {result.safe_sequence.join(' → ')}
            </p>
          )}


        </div>
      )}

    </section>
  );
}

export default DeadlockManagement;
