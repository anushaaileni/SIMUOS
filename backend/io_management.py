
# =============================================
# SIMUOS - I/O MANAGEMENT
# DISK SCHEDULING AND DEVICE MANAGEMENT
# =============================================


# =============================================
# COMMON DISK INPUT VALIDATION
# =============================================

def validate_disk_input(requests, head, disk_size):

    if not isinstance(requests, list):
        return "Requests must be a list"

    if (not isinstance(disk_size, int)
            or isinstance(disk_size, bool)
            or disk_size <= 0):
        return "Disk size must be greater than zero"

    if (not isinstance(head, int)
            or isinstance(head, bool)
            or head < 0 or head >= disk_size):
        return "Invalid initial head position"

    if any(
        not isinstance(x, int)
        or isinstance(x, bool)
        or x < 0 or x >= disk_size
        for x in requests
    ):
        return "Invalid disk request position"

    return None


# =============================================
# VALIDATE DISK DIRECTION
# =============================================

def validate_direction(direction):

    if not isinstance(direction, str):
        return "Direction must be left or right"

    if direction.lower() not in ["left", "right"]:
        return "Direction must be left or right"

    return None


# =============================================
# COMMON DISK RESULT
# =============================================

def disk_result(algorithm, sequence):

    movement = 0

    for i in range(1, len(sequence)):
        movement += abs(sequence[i] - sequence[i - 1])

    return {
        "algorithm": algorithm,
        "seek_sequence": sequence,
        "total_head_movement": movement
    }


# =============================================
# 1. FCFS DISK SCHEDULING
# =============================================

def fcfs(requests, head, disk_size):

    error = validate_disk_input(requests, head, disk_size)

    if error:
        return {"error": error}

    sequence = [head] + requests

    return disk_result("FCFS", sequence)


# =============================================
# 2. SSTF DISK SCHEDULING
# =============================================

def sstf(requests, head, disk_size):

    error = validate_disk_input(requests, head, disk_size)

    if error:
        return {"error": error}

    pending = requests.copy()
    sequence = [head]
    current = head

    while pending:

        index = min(
            range(len(pending)),
            key=lambda i: (abs(pending[i] - current), pending[i])
        )

        next_request = pending.pop(index)

        sequence.append(next_request)
        current = next_request

    return disk_result("SSTF", sequence)


# =============================================
# 3. SCAN DISK SCHEDULING
# =============================================

def scan(requests, head, disk_size, direction):

    error = validate_disk_input(requests, head, disk_size)

    if error:
        return {"error": error}

    error = validate_direction(direction)

    if error:
        return {"error": error}

    direction = direction.lower()

    left = sorted(
        [x for x in requests if x < head],
        reverse=True
    )

    right = sorted(
        [x for x in requests if x > head]
    )

    at_head = [x for x in requests if x == head]

    sequence = [head] + at_head

    if direction == "left":

        sequence += left

        if sequence[-1] != 0:
            sequence.append(0)

        sequence += right

    else:

        sequence += right

        last_track = disk_size - 1

        if sequence[-1] != last_track:
            sequence.append(last_track)

        sequence += left

    return disk_result("SCAN", sequence)


# =============================================
# 4. C-SCAN DISK SCHEDULING
# =============================================

def cscan(requests, head, disk_size, direction):

    error = validate_disk_input(requests, head, disk_size)

    if error:
        return {"error": error}

    error = validate_direction(direction)

    if error:
        return {"error": error}

    direction = direction.lower()

    left = sorted(
        [x for x in requests if x < head],
        reverse=True
    )

    right = sorted(
        [x for x in requests if x > head]
    )

    at_head = [x for x in requests if x == head]

    sequence = [head] + at_head
    last_track = disk_size - 1

    if direction == "right":

        sequence += right

        if sequence[-1] != last_track:
            sequence.append(last_track)

        if sequence[-1] != 0:
            sequence.append(0)

        sequence += sorted(left)

    else:

        sequence += left

        if sequence[-1] != 0:
            sequence.append(0)

        if sequence[-1] != last_track:
            sequence.append(last_track)

        sequence += sorted(right, reverse=True)

    return disk_result("C-SCAN", sequence)


# =============================================
# 5. LOOK DISK SCHEDULING
# =============================================

def look(requests, head, disk_size, direction):

    error = validate_disk_input(requests, head, disk_size)

    if error:
        return {"error": error}

    error = validate_direction(direction)

    if error:
        return {"error": error}

    direction = direction.lower()

    left = sorted(
        [x for x in requests if x < head],
        reverse=True
    )

    right = sorted(
        [x for x in requests if x > head]
    )

    at_head = [x for x in requests if x == head]

    sequence = [head] + at_head

    if direction == "right":

        sequence += right
        sequence += left

    else:

        sequence += left
        sequence += right

    return disk_result("LOOK", sequence)


# =============================================
# 6. C-LOOK DISK SCHEDULING
# =============================================

def clook(requests, head, disk_size, direction):

    error = validate_disk_input(requests, head, disk_size)

    if error:
        return {"error": error}

    error = validate_direction(direction)

    if error:
        return {"error": error}

    direction = direction.lower()

    left = sorted(
        [x for x in requests if x < head]
    )

    right = sorted(
        [x for x in requests if x > head]
    )

    at_head = [x for x in requests if x == head]

    sequence = [head] + at_head

    if direction == "right":

        sequence += right
        sequence += left

    else:

        sequence += list(reversed(left))
        sequence += list(reversed(right))

    return disk_result("C-LOOK", sequence)


# =============================================
# DEVICE MANAGEMENT
# =============================================

class DeviceManager:

    def __init__(self):

        self.total_devices = {}
        self.available_devices = {}
        self.allocations = {}
        self.initialized = False

    # =========================================
    # DEVICE INITIALIZATION
    # =========================================

    def initialize(self, devices):

        if self.initialized:
            return {"error": "Devices are already initialized"}

        if not isinstance(devices, dict) or not devices:
            return {"error": "Please enter valid devices"}

        for name, quantity in devices.items():

            if not isinstance(name, str) or not name.strip():
                return {"error": "Invalid device name"}

            if (not isinstance(quantity, int)
                    or isinstance(quantity, bool)
                    or quantity < 0):
                return {
                    "error": "Device quantity must be a non-negative integer"
                }

        self.total_devices = dict(devices)
        self.available_devices = dict(devices)
        self.allocations = {}
        self.initialized = True

        return {
            "message": "Devices initialized successfully",
            "total_devices": self.total_devices,
            "available_devices": self.available_devices
        }

    # =========================================
    # DEVICE ALLOCATION
    # =========================================

    def allocate(self, process_id, device_name, quantity=1):

        if not self.initialized:
            return {"error": "Devices have not been initialized"}

        if not isinstance(process_id, str) or not process_id.strip():
            return {"error": "Invalid process ID"}

        if not isinstance(device_name, str):
            return {"error": "Invalid device name"}

        if device_name not in self.total_devices:
            return {"error": f"Unknown device: {device_name}"}

        if (not isinstance(quantity, int)
                or isinstance(quantity, bool)
                or quantity <= 0):
            return {"error": "Quantity must be greater than zero"}

        if quantity > self.available_devices[device_name]:
            return {
                "error": f"Not enough {device_name} devices available"
            }

        if process_id not in self.allocations:
            self.allocations[process_id] = {}

        self.available_devices[device_name] -= quantity

        self.allocations[process_id][device_name] = (
            self.allocations[process_id].get(device_name, 0) + quantity
        )

        return {
            "message": "Device allocated successfully",
            "process_id": process_id,
            "device": device_name,
            "allocated_quantity": quantity,
            "available_devices": self.available_devices,
            "allocations": self.allocations
        }

    # =========================================
    # DEVICE DEALLOCATION
    # =========================================

    def deallocate(self, process_id, device_name=None, quantity=None):

        if not self.initialized:
            return {"error": "Devices have not been initialized"}

        if not isinstance(process_id, str) or process_id not in self.allocations:
            return {"error": "Process not found"}

        current = self.allocations[process_id]

        if device_name is None:

            release = current.copy()

        else:

            if not isinstance(device_name, str):
                return {"error": "Invalid device name"}

            if device_name not in current:
                return {
                    "error": "Process has not allocated this device"
                }

            if quantity is None:
                quantity = current[device_name]

            if (not isinstance(quantity, int)
                    or isinstance(quantity, bool)
                    or quantity <= 0):
                return {
                    "error": "Release quantity must be greater than zero"
                }

            if quantity > current[device_name]:
                return {
                    "error": "Process does not hold enough devices"
                }

            release = {device_name: quantity}

        for name, amount in release.items():

            current[name] -= amount
            self.available_devices[name] += amount

            if current[name] == 0:
                del current[name]

        if not current:
            del self.allocations[process_id]

        return {
            "message": "Device deallocated successfully",
            "process_id": process_id,
            "released_devices": release,
            "available_devices": self.available_devices,
            "allocations": self.allocations
        }

    # =========================================
    # DEVICE STATUS
    # =========================================

    def status(self):

        if not self.initialized:
            return {"error": "Devices have not been initialized"}

        return {
            "total_devices": self.total_devices,
            "available_devices": self.available_devices,
            "allocations": self.allocations
        }
