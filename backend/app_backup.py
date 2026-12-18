


from flask import Flask, request, jsonify
from flask_cors import CORS
from memory import fifo

app = Flask(__name__)
CORS(app)


# =====================================
# MEMORY MANAGEMENT STORAGE
# =====================================

total_memory = None
allocations = {}


# =====================================
# HOME API
# =====================================

@app.route('/')
def home():
    return jsonify({
        "message": "SIMUOS Backend is running!"
    })


# =====================================
# FIFO PAGE REPLACEMENT API
# =====================================

@app.route('/api/memory/fifo', methods=['POST'])
def run_fifo():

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

        result = fifo(pages, frames)

        return jsonify(result)

    except (KeyError, TypeError, ValueError) as error:
        return jsonify({
            "error": str(error)
        }), 400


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
# START FLASK SERVER
# =====================================

if __name__ == '__main__':
    app.run(debug=True, port=5000)
