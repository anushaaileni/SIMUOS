import { useState } from 'react';
import './IOManagement.css';
import DiskVisualization from './DiskVisualization';

const API_URL = 'http://127.0.0.1:5000';

function IOManagement() {
  const [requests, setRequests] = useState('[98,183,37,122,14,124,65,67]');
  const [head, setHead] = useState('53');
  const [diskSize, setDiskSize] = useState('200');
  const [direction, setDirection] = useState('right');

  const [diskResult, setDiskResult] = useState(null);
  const [deviceResult, setDeviceResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [devices, setDevices] = useState(
    '{"Printer":2,"Scanner":1,"Keyboard":3}'
  );
  const [processId, setProcessId] = useState('P1');
  const [deviceName, setDeviceName] = useState('Printer');
  const [quantity, setQuantity] = useState('1');

  async function callApi(endpoint, method = 'POST', body = null) {
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    if (body !== null) {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(`${API_URL}${endpoint}`, options);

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

  // Disk scheduling algorithms
  async function runDiskAlgorithm(algorithm, needsDirection = false) {
    setLoading(true);
    setError('');
    setDiskResult(null);

    try {
      const requestList = JSON.parse(requests);

      if (!Array.isArray(requestList)) {
        throw new Error('Disk requests must be a JSON array.');
      }

      const diskHead = Number(head);
      const size = Number(diskSize);

      if (!Number.isInteger(diskHead) || !Number.isInteger(size)) {
        throw new Error('Head position and disk size must be whole numbers.');
      }

      const data = {
        requests: requestList,
        head: diskHead,
        disk_size: size
      };

      if (needsDirection) {
        data.direction = direction;
      }

      const result = await callApi(`/api/io/${algorithm}`, 'POST', data);
      setDiskResult(result);

    } catch (err) {
      setError(err.message || 'Unable to run disk scheduling.');
    } finally {
      setLoading(false);
    }
  }

  // Initialize devices
  async function initializeDevices() {
    setLoading(true);
    setError('');
    setDeviceResult(null);

    try {
      const deviceData = JSON.parse(devices);

      if (
        typeof deviceData !== 'object' ||
        deviceData === null ||
        Array.isArray(deviceData)
      ) {
        throw new Error('Devices must be entered as a JSON object.');
      }

      const result = await callApi(
        '/api/io/device/initialize',
        'POST',
        { devices: deviceData }
      );

      setDeviceResult(result);

    } catch (err) {
      setError(err.message || 'Unable to initialize devices.');
    } finally {
      setLoading(false);
    }
  }

  // Allocate a device
  async function allocateDevice() {
    setLoading(true);
    setError('');
    setDeviceResult(null);

    try {
      const amount = Number(quantity);

      if (!Number.isInteger(amount) || amount <= 0) {
        throw new Error('Quantity must be a positive whole number.');
      }

      const result = await callApi(
        '/api/io/device/allocate',
        'POST',
        {
          process_id: processId,
          device_name: deviceName,
          quantity: amount
        }
      );

      setDeviceResult(result);

    } catch (err) {
      setError(err.message || 'Unable to allocate device.');
    } finally {
      setLoading(false);
    }
  }

  // Deallocate a device
  async function deallocateDevice() {
    setLoading(true);
    setError('');
    setDeviceResult(null);

    try {
      const amount = Number(quantity);

      if (!Number.isInteger(amount) || amount <= 0) {
        throw new Error('Quantity must be a positive whole number.');
      }

      const result = await callApi(
        '/api/io/device/deallocate',
        'POST',
        {
          process_id: processId,
          device_name: deviceName,
          quantity: amount
        }
      );

      setDeviceResult(result);

    } catch (err) {
      setError(err.message || 'Unable to deallocate device.');
    } finally {
      setLoading(false);
    }
  }

  // View device status
  async function getDeviceStatus() {
    setLoading(true);
    setError('');
    setDeviceResult(null);

    try {
      const result = await callApi(
        '/api/io/device/status',
        'GET'
      );

      setDeviceResult(result);

    } catch (err) {
      setError(err.message || 'Unable to retrieve device status.');
    } finally {
      setLoading(false);
    }
  }

  // Restore original inputs and reload device status
  async function refreshStatus() {
    setRequests('[98,183,37,122,14,124,65,67]');
    setHead('53');
    setDiskSize('200');
    setDirection('right');
    setDevices('{"Printer":2,"Scanner":1,"Keyboard":3}');
    setProcessId('P1');
    setDeviceName('Printer');
    setQuantity('1');
    setDiskResult(null);
    setDeviceResult(null);
    setError('');
    await getDeviceStatus();
  }

  // Clear all inputs and previous results
  function resetInputs() {
    setRequests('');
    setHead('');
    setDiskSize('');
    setDirection('right');
    setDevices('');
    setProcessId('');
    setDeviceName('');
    setQuantity('');
    setDiskResult(null);
    setDeviceResult(null);
    setError('');
  }

  const algorithms = [
    { label: 'FCFS', endpoint: 'fcfs', direction: false },
    { label: 'SSTF', endpoint: 'sstf', direction: false },
    { label: 'SCAN', endpoint: 'scan', direction: true },
    { label: 'C-SCAN', endpoint: 'cscan', direction: true },
    { label: 'LOOK', endpoint: 'look', direction: true },
    { label: 'C-LOOK', endpoint: 'clook', direction: true }
  ];

  return (
    <section className="io-workspace">

      <div className="io-heading">
        <div>
          <h2>I/O Management</h2>
          <p>Disk scheduling and input/output device management.</p>
        </div>
        <div className="io-actions">
          <button
            type="button"
            className="io-secondary-button"
            onClick={refreshStatus}
            disabled={loading}
          >
            Refresh Status
          </button>
          <button
            type="button"
            className="io-secondary-button"
            onClick={resetInputs}
            disabled={loading}
          >
            Reset Inputs
          </button>
        </div>
      </div>

      {/* Disk Scheduling */}
      <div className="io-panel">
        <h3>1. Disk Scheduling</h3>
        <p>Enter disk requests and select a scheduling algorithm.</p>

        <label>Disk Request Queue (JSON Array)</label>
        <textarea
          value={requests}
          onChange={(e) => setRequests(e.target.value)}
          rows="3"
          spellCheck="false"
        />

        <div className="io-input-grid">
          <div>
            <label>Initial Head Position</label>
            <input
              type="number"
              min="0"
              value={head}
              onChange={(e) => setHead(e.target.value)}
            />
          </div>

          <div>
            <label>Disk Size</label>
            <input
              type="number"
              min="1"
              value={diskSize}
              onChange={(e) => setDiskSize(e.target.value)}
            />
          </div>

          <div>
            <label>Initial Direction</label>
            <select
              value={direction}
              onChange={(e) => setDirection(e.target.value)}
            >
              <option value="right">Right</option>
              <option value="left">Left</option>
            </select>
          </div>
        </div>

        <h4 className="io-subheading">Choose Scheduling Algorithm</h4>

        <div className="io-algorithm-buttons">
          {algorithms.map((algorithm) => (
            <button
              key={algorithm.endpoint}
              type="button"
              disabled={loading}
              onClick={() =>
                runDiskAlgorithm(
                  algorithm.endpoint,
                  algorithm.direction
                )
              }
            >
              {loading ? 'Processing...' : `Run ${algorithm.label}`}
            </button>
          ))}
        </div>
      </div>

      {/* Live Disk Scheduling Visualization */}
      {diskResult && (
        <DiskVisualization
          result={diskResult}
          requestText={requests}
          initialHead={head}
          diskSize={diskSize}
          direction={direction}
        />
      )}

      {/* Device Management */}
      <div className="io-panel">
        <h3>2. Device Management</h3>
        <p>Initialize devices and manage their allocation to processes.</p>

        <label>Device Configuration (JSON Object)</label>
        <textarea
          value={devices}
          onChange={(e) => setDevices(e.target.value)}
          rows="3"
          spellCheck="false"
        />

        <button
          type="button"
          disabled={loading}
          onClick={initializeDevices}
        >
          Initialize Devices
        </button>

        <div className="io-divider" />

        <h4 className="io-subheading">Device Allocation</h4>

        <div className="io-input-grid">
          <div>
            <label>Process ID</label>
            <input
              type="text"
              value={processId}
              onChange={(e) => setProcessId(e.target.value)}
              placeholder="Example: P1"
            />
          </div>

          <div>
            <label>Device Name</label>
            <input
              type="text"
              value={deviceName}
              onChange={(e) => setDeviceName(e.target.value)}
              placeholder="Example: Printer"
            />
          </div>

          <div>
            <label>Quantity</label>
            <input
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </div>
        </div>

        <div className="io-device-buttons">
          <button
            type="button"
            disabled={loading}
            onClick={allocateDevice}
          >
            Allocate Device
          </button>

          <button
            type="button"
            className="io-secondary-button"
            disabled={loading}
            onClick={deallocateDevice}
          >
            Deallocate Device
          </button>

          <button
            type="button"
            className="io-secondary-button"
            disabled={loading}
            onClick={getDeviceStatus}
          >
            Refresh Device Status
          </button>
        </div>
      </div>

      {/* Device Result */}
      {deviceResult && (
        <div className="io-panel io-result">
          <h3>Device Management Result</h3>

          {deviceResult.message && (
            <p className="io-success-message">
              {deviceResult.message}
            </p>
          )}

          {deviceResult.total_devices && (
            <>
              <h4>Total Devices</h4>
              <div className="io-device-list">
                {Object.entries(deviceResult.total_devices).map(
                  ([name, amount]) => (
                    <div className="io-device-item" key={name}>
                      <span>{name}</span>
                      <strong>{amount}</strong>
                    </div>
                  )
                )}
              </div>
            </>
          )}

          {deviceResult.available_devices && (
            <>
              <h4>Available Devices</h4>
              <div className="io-device-list">
                {Object.entries(deviceResult.available_devices).map(
                  ([name, amount]) => (
                    <div className="io-device-item" key={name}>
                      <span>{name}</span>
                      <strong>{amount}</strong>
                    </div>
                  )
                )}
              </div>
            </>
          )}

          {deviceResult.allocations && (
            <>
              <h4>Process Allocations</h4>
              {Object.keys(deviceResult.allocations).length === 0 ? (
                <p>No devices are currently allocated.</p>
              ) : (
                Object.entries(deviceResult.allocations).map(
                  ([process, assigned]) => (
                    <div className="io-allocation-item" key={process}>
                      <strong>{process}</strong>
                      <span>
                        {Object.entries(assigned)
                          .map(([name, amount]) => `${name}: ${amount}`)
                          .join(', ')}
                      </span>
                    </div>
                  )
                )
              )}
            </>
          )}

          {deviceResult.process_id && (
            <p>
              Process: <strong>{deviceResult.process_id}</strong>
              {' | '}
              Device: <strong>{deviceResult.device || deviceName}</strong>
            </p>
          )}
        </div>
      )}

      {loading && (
        <div className="io-loading">
          Processing your request...
        </div>
      )}

      {error && (
        <div className="io-error">
          <strong>Simulation Error</strong>
          <p>{error}</p>
        </div>
      )}

    </section>
  );
}

export default IOManagement;
