from flask import Flask, request, jsonify
from flask_cors import CORS
from datetime import datetime

from memory import fifo
from paging import paging
from page_replacement import lru, optimal
from resource_management import ResourceManager
from deadlock import detect_deadlock, bankers_algorithm, resource_request

from io_management import (
    fcfs, sstf, scan, cscan, look, clook, DeviceManager
)
from io_management import (
    fcfs, sstf, scan, cscan, look, clook, DeviceManager
)
from interrupt_management import InterruptManager
app = Flask(__name__)
CORS(app)


# =====================================
# SIMUOS UNIFIED EVENT HISTORY
# =====================================

simulation_events = []
MAX_SIMULATION_EVENTS = 200


def explain_simulation_event(module, action, payload, request_data):
    """Build a WHY explanation from the actual API result."""

    message = payload.get("message") or payload.get("error")
    if payload.get("error"):
        return f"The operation failed: {payload['error']}"

    def show(value):
        return str(value) if value is not None else ""

    module_key = module.lower()
    action_key = action.lower()

    # RESOURCE MANAGEMENT
    if module_key == "resources":
        status = show(payload.get("status")).lower()

        if action_key == "allocate" and "wait" in status:
            return (
                "The resource request was placed in the FIFO waiting queue. "
                "It will be granted when it reaches the front of the queue "
                "and the requested resources are available."
            )

        if action_key == "allocate" and "allocat" in status:
            allocated = (
                payload.get("allocated_resources")
                or payload.get("allocation")
                or request_data.get("resources")
            )
            return (
                f"Resources were allocated successfully. "
                f"Allocation details: {show(allocated)}."
            )

        if action_key == "deallocate":
            granted = payload.get("granted_requests", [])
            released = (
                payload.get("released_resources")
                or payload.get("released")
            )
            if granted:
                return (
                    f"Resources were released: {show(released)}. "
                    f"The released resources allowed waiting request(s) "
                    f"to be granted: {show(granted)}."
                )
            return (
                f"Resources were released: {show(released)}. "
                "The system checked the FIFO waiting queue for requests "
                "that could now be granted."
            )

    # DEADLOCK MANAGEMENT
    if module_key == "deadlock":
        detected = payload.get("deadlock_detected")

        if action_key == "detect" and detected is not None:
            deadlocked = (
                payload.get("deadlocked_processes")
                or payload.get("deadlocked")
                or []
            )
            if detected:
                return (
                    "Deadlock was detected. These processes could not "
                    f"complete with the currently available resources: "
                    f"{show(deadlocked)}."
                )
            sequence = (
                payload.get("safe_sequence")
                or payload.get("completion_sequence")
                or payload.get("sequence")
            )
            return (
                "No deadlock was detected. The detection result indicates "
                f"that processes can complete. Completion order: {show(sequence)}."
            )

        safe = payload.get("safe_state")
        if safe is None:
            safe = payload.get("is_safe")

        if safe is not None:
            sequence = (
                payload.get("safe_sequence")
                or payload.get("sequence")
                or []
            )
            if safe:
                return (
                    "The system is in a safe state. The processes can "
                    f"finish in this safe sequence: {show(sequence)}."
                )
            return (
                "The system is in an unsafe state. A safe execution "
                "sequence could not be established for this request."
            )

        if action_key == "request":
            granted = payload.get("granted")
            if granted is True:
                return (
                    "The resource request was granted because the resulting "
                    "system state passed the safety check."
                )
            if granted is False:
                return (
                    "The resource request was not granted because it would "
                    "leave the system in an unsafe state."
                )

    # MEMORY MANAGEMENT
    if module_key == "memory":
        algorithm = show(payload.get("algorithm") or request_data.get("algorithm"))
        faults = payload.get("page_faults")
        hits = payload.get("page_hits")

        if faults is not None or hits is not None:
            replacements = sum(
                1 for step in payload.get("steps", [])
                if isinstance(step, dict) and step.get("replaced_page") is not None
            )
            return (
                f"{algorithm or 'Page replacement'} processed the page references. "
                f"Page faults: {show(faults)}; page hits: {show(hits)}; "
                f"pages replaced: {replacements}."
            )

        if action_key == "allocate":
            return (
                "The memory allocation request was processed. "
                f"Result: {show(message or payload)}."
            )

        if action_key == "deallocate":
            return (
                "The memory deallocation request was processed. "
                f"Result: {show(message or payload)}."
            )

        if action_key == "paging":
            return (
                "The paging operation was processed. "
                f"Result: {show(message or payload)}."
            )

    # DISK / I-O MANAGEMENT
    if module_key in ("io", "i/o"):
        sequence = (
            payload.get("seek_sequence")
            or payload.get("sequence")
            or payload.get("order")
        )
        movement = (
            payload.get("total_head_movement")
            or payload.get("total_seek")
            or payload.get("head_movement")
        )
        algorithm = payload.get("algorithm") or action.upper()

        if sequence is not None or movement is not None:
            return (
                f"{algorithm} processed the disk requests in the calculated "
                f"order: {show(sequence)}. Total head movement: "
                f"{show(movement)}."
            )

        return (
            "The I/O operation was processed by the I/O module. "
            f"Result: {show(message or payload)}."
        )

    # INTERRUPT MANAGEMENT
    if module_key == "interrupts":
        interrupt = (
            payload.get("handled_interrupt")
            or payload.get("interrupt")
            or {}
        )

        if action_key == "handle":
            if interrupt:
                return (
                    "The interrupt handler processed the selected pending "
                    f"interrupt: {show(interrupt)}."
                )
            return (
                "The interrupt handling operation was processed. "
                f"Result: {show(message or payload)}."
            )

        if action_key == "generate":
            return (
                "A new interrupt was generated and submitted to the "
                f"interrupt manager. Details: {show(interrupt or payload)}."
            )

    # GENERAL FALLBACK: use the real API response, not invented details.
    if message:
        return f"{action} completed. API response: {show(message)}"

    useful_data = {
        key: value for key, value in payload.items()
        if key not in ("message", "error")
    }
    if useful_data:
        return f"{action} completed. Result details: {show(useful_data)}"

    return f"{action} completed successfully in the {module} module."


def record_simulation_event(response):
    """Record API POST outcomes across all simulator modules."""

    path = request.path

    if (
        not path.startswith("/api/")
        or request.method != "POST"
      or path in ("/api/events/clear", "/api/events/record")
    ):
        return response

    try:
        payload = response.get_json(silent=True) or {}
    except Exception:
        payload = {}

    if not isinstance(payload, dict):
        payload = {}

    try:
        request_data = request.get_json(silent=True) or {}
    except Exception:
        request_data = {}

    if not isinstance(request_data, dict):
        request_data = {}

    parts = [part for part in path.strip("/").split("/") if part]
    module_name = parts[1] if len(parts) > 1 else "system"

    module_names = {
        "resource": "Resources",
        "deadlock": "Deadlock",
        "memory": "Memory",
        "io": "I/O",
        "interrupt": "Interrupts",
    }

    module = module_names.get(
        module_name.lower(),
        module_name.replace("_", " ").title()
    )

    action = (
        parts[-1].replace("_", " ").title()
        if parts else "Operation"
    )

    success = response.status_code < 400

    message = payload.get("message")
    if not message:
        message = payload.get(
            "error",
            "Operation completed" if success else "Operation failed"
        )

    reason = (
        explain_simulation_event(module, action, payload, request_data)
        if success
        else f"The operation failed: {message}"
    )

    event = {
        "id": len(simulation_events) + 1,
        "timestamp": datetime.now().astimezone().isoformat(timespec="seconds"),
        "module": module,
        "action": action,
        "status": "Success" if success else "Failed",
        "message": str(message),
        "reason": str(reason),
    }

    simulation_events.append(event)

    if len(simulation_events) > MAX_SIMULATION_EVENTS:
        del simulation_events[:-MAX_SIMULATION_EVENTS]

    return response

app.after_request(record_simulation_event)

@app.route('/api/events', methods=['GET'])
def get_simulation_events():
    return jsonify({
        "total_events": len(simulation_events),
        "events": list(reversed(simulation_events))
    })


@app.route('/api/events/record', methods=['POST'])
def record_frontend_event():
    data = request.get_json(silent=True) or {}

    module = data.get('module', 'System')
    action = data.get('action', 'Operation')
    message = data.get('message', 'Operation completed')

    event = {
        "id": len(simulation_events) + 1,
        "timestamp": datetime.now().astimezone().isoformat(timespec="seconds"),
        "module": module,
        "action": action,
        "status": "Success",
        "message": message,
        "reason": data.get('reason', message),
    }

    simulation_events.append(event)

    if len(simulation_events) > MAX_SIMULATION_EVENTS:
        del simulation_events[:-MAX_SIMULATION_EVENTS]

    return jsonify({"message": "Event recorded"}), 201


@app.route('/api/events/clear', methods=['POST'])
def clear_simulation_events():
    simulation_events.clear()
    return jsonify({
        "message": "Simulation event history cleared",
        "total_events": 0,
        "events": []
    })


# =====================================
# MEMORY MANAGEMENT STORAGE
# =====================================

total_memory = None
allocations = {}


# =====================================
# RESOURCE AND DEVICE STORAGE
# =====================================

resource_manager = ResourceManager()
device_manager = DeviceManager()
interrupt_manager = InterruptManager()

# =====================================
# HOME API
# =====================================

@app.route('/')
def home():
    return jsonify({
        "message": "SIMUOS Backend is running!"
    })


# =====================================
# COMMON PAGE REPLACEMENT FUNCTION
# =====================================

def run_replacement_algorithm(algorithm):

    try:
        data = request.get_json()

        if not isinstance(data, dict):
            return jsonify({"error": "Invalid JSON data"}), 400

        pages = data['pages']
        frames = int(data['frames'])

        if not isinstance(pages, list) or not pages:
            return jsonify({
                "error": "Please enter a valid page sequence"
            }), 400

        if frames <= 0:
            return jsonify({
                "error": "Frames must be greater than zero"
            }), 400

        result = algorithm(pages, frames)

        if "error" in result:
            return jsonify(result), 400

        return jsonify(result)

    except (KeyError, TypeError, ValueError) as error:
        return jsonify({"error": str(error)}), 400


# =====================================
# FIFO, LRU AND OPTIMAL APIs
# =====================================

@app.route('/api/memory/fifo', methods=['POST'])
def run_fifo():
    return run_replacement_algorithm(fifo)


@app.route('/api/memory/lru', methods=['POST'])
def run_lru():
    return run_replacement_algorithm(lru)


@app.route('/api/memory/optimal', methods=['POST'])
def run_optimal():
    return run_replacement_algorithm(optimal)


# =====================================
# MEMORY ALLOCATION API
# =====================================

@app.route('/api/memory/allocate', methods=['POST'])
def allocate():

    global total_memory

    try:
        data = request.get_json()

        if not isinstance(data, dict):
            return jsonify({"error": "Invalid JSON data"}), 400

        memory = int(data['total_memory'])
        process_id = str(data['process_id']).strip()
        size = int(data['size'])

        if memory <= 0 or size <= 0 or not process_id:
            return jsonify({
                "error": "Enter valid memory details"
            }), 400

        if total_memory is None:
            total_memory = memory

        elif total_memory != memory:
            return jsonify({
                "error": "Total memory cannot be changed during allocation"
            }), 400

        if process_id in allocations:
            return jsonify({
                "error": "Process already allocated memory"
            }), 400

        used = sum(allocations.values())
        free = total_memory - used

        if size > free:
            return jsonify({
                "error": "Not enough free memory"
            }), 400

        allocations[process_id] = size

        return jsonify({
            "message": "Memory allocated successfully",
            "process_id": process_id,
            "allocated_memory": size,
            "used_memory": sum(allocations.values()),
            "free_memory": total_memory - sum(allocations.values())
        })

    except (KeyError, TypeError, ValueError):
        return jsonify({
            "error": "Please enter valid input"
        }), 400


# =====================================
# MEMORY DEALLOCATION API
# =====================================

@app.route('/api/memory/deallocate', methods=['POST'])
def deallocate():

    try:
        data = request.get_json()

        if not isinstance(data, dict):
            return jsonify({"error": "Invalid JSON data"}), 400

        process_id = str(data['process_id']).strip()

        if process_id not in allocations:
            return jsonify({
                "error": "Process not found"
            }), 404

        released = allocations.pop(process_id)

        return jsonify({
            "message": "Memory deallocated successfully",
            "process_id": process_id,
            "released_memory": released,
            "used_memory": sum(allocations.values()),
            "free_memory": total_memory - sum(allocations.values())
        })

    except (KeyError, TypeError, ValueError):
        return jsonify({
            "error": "Please enter valid input"
        }), 400


# =====================================
# MEMORY STATUS API
# =====================================

@app.route('/api/memory/status', methods=['GET'])
def memory_status():

    if total_memory is None:
        return jsonify({
            "error": "Memory has not been initialized yet"
        }), 400

    used = sum(allocations.values())

    return jsonify({
        "total_memory": total_memory,
        "used_memory": used,
        "free_memory": total_memory - used,
        "allocations": allocations
    })


# =====================================
# PAGING API
# =====================================

@app.route('/api/memory/paging', methods=['POST'])
def run_paging():

    try:
        data = request.get_json()

        if not isinstance(data, dict):
            return jsonify({"error": "Invalid JSON data"}), 400

        process_id = str(data['process_id']).strip()
        process_size = int(data['process_size'])
        page_size = int(data['page_size'])
        available_frames = int(data['available_frames'])

        if not process_id:
            return jsonify({
                "error": "Process ID cannot be empty"
            }), 400

        if not isinstance(data['frame_numbers'], list):
            return jsonify({
                "error": "Frame numbers must be a list"
            }), 400

        frame_numbers = [
            int(frame) for frame in data['frame_numbers']
        ]

        result = paging(
            process_id,
            process_size,
            page_size,
            available_frames,
            frame_numbers
        )

        if "error" in result:
            return jsonify(result), 400

        return jsonify(result)

    except (KeyError, TypeError, ValueError):
        return jsonify({
            "error": "Please enter valid paging input"
        }), 400


# =====================================
# RESOURCE INITIALIZATION API
# =====================================

@app.route('/api/resource/initialize', methods=['POST'])
def initialize_resources():

    data = request.get_json()

    if not isinstance(data, dict):
        return jsonify({"error": "Invalid JSON data"}), 400

    result = resource_manager.initialize(data.get('resources'))

    if "error" in result:
        return jsonify(result), 400

    return jsonify(result)


# =====================================
# RESOURCE ALLOCATION API
# =====================================

@app.route('/api/resource/allocate', methods=['POST'])
def allocate_resources():

    data = request.get_json()

    if not isinstance(data, dict):
        return jsonify({"error": "Invalid JSON data"}), 400

    result = resource_manager.allocate(
        data.get('process_id'),
        data.get('request')
    )

    if "error" in result:
        return jsonify(result), 400

    return jsonify(result)


# =====================================
# RESOURCE DEALLOCATION API
# =====================================

@app.route('/api/resource/deallocate', methods=['POST'])
def deallocate_resources():

    data = request.get_json()

    if not isinstance(data, dict):
        return jsonify({"error": "Invalid JSON data"}), 400

    result = resource_manager.deallocate(
        data.get('process_id'),
        data.get('release')
    )

    if "error" in result:
        return jsonify(result), 400

    return jsonify(result)


# =====================================
# RESOURCE STATUS API
# =====================================

@app.route('/api/resource/status', methods=['GET'])
def resource_status():

    result = resource_manager.status()

    if "error" in result:
        return jsonify(result), 400

    return jsonify(result)


# =====================================
# DEADLOCK DETECTION API
# =====================================

@app.route('/api/deadlock/detect', methods=['POST'])
def run_deadlock_detection():

    try:
        data = request.get_json()

        if not isinstance(data, dict):
            return jsonify({"error": "Invalid JSON data"}), 400

        result = detect_deadlock(
            data['available'],
            data['allocation'],
            data['request']
        )

        if "error" in result:
            return jsonify(result), 400

        return jsonify(result)

    except (KeyError, TypeError, ValueError) as error:
        return jsonify({"error": str(error)}), 400


# =====================================
# BANKER'S ALGORITHM API
# =====================================

@app.route('/api/deadlock/banker', methods=['POST'])
def run_bankers_algorithm():

    try:
        data = request.get_json()

        if not isinstance(data, dict):
            return jsonify({"error": "Invalid JSON data"}), 400

        result = bankers_algorithm(
            data['available'],
            data['allocation'],
            data['max_need']
        )

        if "error" in result:
            return jsonify(result), 400

        return jsonify(result)

    except (KeyError, TypeError, ValueError) as error:
        return jsonify({"error": str(error)}), 400


# =====================================
# DEADLOCK AVOIDANCE API
# =====================================

@app.route('/api/deadlock/request', methods=['POST'])
def run_resource_request():

    try:
        data = request.get_json()

        if not isinstance(data, dict):
            return jsonify({"error": "Invalid JSON data"}), 400

        result = resource_request(
            data['available'],
            data['allocation'],
            data['max_need'],
            data['process_index'],
            data['request']
        )

        if "error" in result:
            return jsonify(result), 400

        return jsonify(result)

    except (KeyError, TypeError, ValueError) as error:
        return jsonify({"error": str(error)}), 400


# =====================================
# COMMON DISK SCHEDULING API FUNCTION
# =====================================

def run_disk_algorithm(algorithm, needs_direction=False):

    try:
        data = request.get_json()

        if not isinstance(data, dict):
            return jsonify({"error": "Invalid JSON data"}), 400

        requests = data['requests']
        head = data['head']
        disk_size = data['disk_size']

        if needs_direction:
            result = algorithm(
                requests, head, disk_size, data['direction']
            )
        else:
            result = algorithm(
                requests, head, disk_size
            )

        if "error" in result:
            return jsonify(result), 400

        return jsonify(result)

    except (KeyError, TypeError, ValueError) as error:
        return jsonify({"error": str(error)}), 400


# =====================================
# FCFS DISK SCHEDULING API
# =====================================

@app.route('/api/io/fcfs', methods=['POST'])
def run_fcfs():
    return run_disk_algorithm(fcfs)


# =====================================
# SSTF DISK SCHEDULING API
# =====================================

@app.route('/api/io/sstf', methods=['POST'])
def run_sstf():
    return run_disk_algorithm(sstf)


# =====================================
# SCAN DISK SCHEDULING API
# =====================================

@app.route('/api/io/scan', methods=['POST'])
def run_scan():
    return run_disk_algorithm(scan, True)


# =====================================
# C-SCAN DISK SCHEDULING API
# =====================================

@app.route('/api/io/cscan', methods=['POST'])
def run_cscan():
    return run_disk_algorithm(cscan, True)


# =====================================
# LOOK DISK SCHEDULING API
# =====================================

@app.route('/api/io/look', methods=['POST'])
def run_look():
    return run_disk_algorithm(look, True)


# =====================================
# C-LOOK DISK SCHEDULING API
# =====================================

@app.route('/api/io/clook', methods=['POST'])
def run_clook():
    return run_disk_algorithm(clook, True)


# =====================================
# DEVICE INITIALIZATION API
# =====================================

@app.route('/api/io/device/initialize', methods=['POST'])
def initialize_devices():

    data = request.get_json()

    if not isinstance(data, dict):
        return jsonify({"error": "Invalid JSON data"}), 400

    result = device_manager.initialize(data.get('devices'))

    if "error" in result:
        return jsonify(result), 400

    return jsonify(result)


# =====================================
# DEVICE ALLOCATION API
# =====================================

@app.route('/api/io/device/allocate', methods=['POST'])
def allocate_device():

    data = request.get_json()

    if not isinstance(data, dict):
        return jsonify({"error": "Invalid JSON data"}), 400

    result = device_manager.allocate(
        data.get('process_id'),
        data.get('device_name'),
        data.get('quantity', 1)
    )

    if "error" in result:
        return jsonify(result), 400

    return jsonify(result)


# =====================================
# DEVICE DEALLOCATION API
# =====================================

@app.route('/api/io/device/deallocate', methods=['POST'])
def deallocate_device():

    data = request.get_json()

    if not isinstance(data, dict):
        return jsonify({"error": "Invalid JSON data"}), 400

    result = device_manager.deallocate(
        data.get('process_id'),
        data.get('device_name'),
        data.get('quantity')
    )

    if "error" in result:
        return jsonify(result), 400

    return jsonify(result)


# =====================================
# DEVICE STATUS API
# =====================================

@app.route('/api/io/device/status', methods=['GET'])
def device_status():

    result = device_manager.status()

    if "error" in result:
        return jsonify(result), 400

    return jsonify(result)




# =====================================
# INTERRUPT MANAGEMENT APIs
# =====================================

@app.route('/api/interrupt/generate', methods=['POST'])
def generate_interrupt():

    try:
        data = request.get_json()

        if not isinstance(data, dict):
            return jsonify({"error": "Invalid JSON data"}), 400

        result = interrupt_manager.generate(
            data.get('source'),
            data.get('interrupt_type'),
            data.get('priority'),
            data.get('details')
        )

        if "error" in result:
            return jsonify(result), 400

        return jsonify(result), 201

    except (KeyError, TypeError, ValueError) as error:
        return jsonify({"error": str(error)}), 400


@app.route('/api/interrupt/handle', methods=['POST'])
def handle_interrupt():

    result = interrupt_manager.handle()

    if "error" in result:
        return jsonify(result), 400

    return jsonify(result)


@app.route('/api/interrupt/status', methods=['GET'])
def interrupt_status():

    return jsonify(interrupt_manager.status())


# =====================================
# START FLASK SERVER
# =====================================

if __name__ == '__main__':
    app.run(debug=True, port=5000)
