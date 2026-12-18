
from flask import Flask, request, jsonify
from flask_cors import CORS

from memory import fifo
from paging import paging
from page_replacement import lru, optimal
from resource_management import ResourceManager
from deadlock import detect_deadlock, bankers_algorithm, resource_request

app = Flask(__name__)
CORS(app)


# =====================================
# MEMORY MANAGEMENT STORAGE
# =====================================

total_memory = None
allocations = {}


# =====================================
# RESOURCE MANAGEMENT STORAGE
# =====================================

resource_manager = ResourceManager()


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
# FIFO PAGE REPLACEMENT API
# =====================================

@app.route('/api/memory/fifo', methods=['POST'])
def run_fifo():
    return run_replacement_algorithm(fifo)


# =====================================
# LRU PAGE REPLACEMENT API
# =====================================

@app.route('/api/memory/lru', methods=['POST'])
def run_lru():
    return run_replacement_algorithm(lru)


# =====================================
# OPTIMAL PAGE REPLACEMENT API
# =====================================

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
# START FLASK SERVER
# =====================================

if __name__ == '__main__':
    app.run(debug=True, port=5000)
