# =====================================
# SIMUOS - RESOURCE MANAGEMENT
# WITH FIFO WAITING QUEUE
# =====================================

class ResourceManager:

    def __init__(self):
        self.total_resources = {}
        self.available_resources = {}
        self.allocations = {}
        self.waiting_queue = []
        self.initialized = False

    def initialize(self, resources):

        if self.initialized:
            return {"error": "Resources are already initialized"}

        if not isinstance(resources, dict) or not resources:
            return {"error": "Please enter valid resources"}

        for name, quantity in resources.items():
            if not isinstance(name, str) or not name.strip():
                return {"error": "Invalid resource name"}

            if (not isinstance(quantity, int)
                    or isinstance(quantity, bool)
                    or quantity < 0):
                return {
                    "error": "Resource quantity must be a non-negative integer"
                }

        self.total_resources = dict(resources)
        self.available_resources = dict(resources)
        self.allocations = {}
        self.waiting_queue = []
        self.initialized = True

        return {
            "message": "Resources initialized successfully",
            "total_resources": self.total_resources,
            "available_resources": self.available_resources,
            "waiting_queue": self.waiting_queue
        }

    def _can_allocate(self, request):
        return all(
            request[name] <= self.available_resources[name]
            for name in request
        )

    def _allocate_now(self, process_id, request):

        if process_id not in self.allocations:
            self.allocations[process_id] = {
                name: 0 for name in self.total_resources
            }

        for name, quantity in request.items():
            self.available_resources[name] -= quantity
            self.allocations[process_id][name] += quantity

    def _process_waiting_queue(self):
        granted = []

        # Strict FIFO: a blocked first request holds up later requests.
        while self.waiting_queue:
            first = self.waiting_queue[0]
            request = first["request"]

            if not self._can_allocate(request):
                break

            self.waiting_queue.pop(0)
            self._allocate_now(first["process_id"], request)

            granted.append({
                "process_id": first["process_id"],
                "allocated_resources": dict(request),
                "message": "Waiting request automatically granted"
            })

        return granted

    def allocate(self, process_id, request):

        if not self.initialized:
            return {"error": "Resources have not been initialized"}

        if not isinstance(process_id, str) or not process_id.strip():
            return {"error": "Invalid process ID"}

        process_id = process_id.strip()

        if not isinstance(request, dict) or not request:
            return {"error": "Please enter valid resource requests"}

        if any(item["process_id"] == process_id
               for item in self.waiting_queue):
            return {"error": "This process already has a waiting request"}

        for name, quantity in request.items():

            if name not in self.total_resources:
                return {"error": f"Unknown resource: {name}"}

            if (not isinstance(quantity, int)
                    or isinstance(quantity, bool)
                    or quantity <= 0):
                return {
                    "error": "Resource quantity must be greater than zero"
                }

            if quantity > self.total_resources[name]:
                return {
                    "error": f"Request exceeds total {name} resources"
                }

        # Preserve FIFO order if another request is already waiting.
        if self.waiting_queue or not self._can_allocate(request):

            self.waiting_queue.append({
                "process_id": process_id,
                "request": dict(request)
            })

            return {
                "message": (
                    f"Process {process_id} added to the FIFO waiting queue"
                ),
                "status": "Waiting",
                "process_id": process_id,
                "requested_resources": dict(request),
                "available_resources": dict(self.available_resources),
                "allocations": self.allocations,
                "waiting_queue": list(self.waiting_queue)
            }

        self._allocate_now(process_id, request)

        return {
            "message": "Resources allocated successfully",
            "status": "Allocated",
            "process_id": process_id,
            "allocated_resources": dict(request),
            "available_resources": dict(self.available_resources),
            "allocations": self.allocations,
            "waiting_queue": list(self.waiting_queue)
        }

    def deallocate(self, process_id, release=None):

        if not self.initialized:
            return {"error": "Resources have not been initialized"}

        if process_id not in self.allocations:
            return {"error": "Process not found"}

        if release is None:
            release = {
                name: quantity
                for name, quantity in self.allocations[process_id].items()
                if quantity > 0
            }

        if not isinstance(release, dict) or not release:
            return {"error": "Please enter valid release details"}

        for name, quantity in release.items():

            if name not in self.total_resources:
                return {"error": f"Unknown resource: {name}"}

            if (not isinstance(quantity, int)
                    or isinstance(quantity, bool)
                    or quantity <= 0):
                return {
                    "error": "Release quantity must be greater than zero"
                }

            if quantity > self.allocations[process_id][name]:
                return {
                    "error": f"Process does not hold enough {name} resources"
                }

        for name, quantity in release.items():
            self.allocations[process_id][name] -= quantity
            self.available_resources[name] += quantity

        if all(value == 0 for value in self.allocations[process_id].values()):
            del self.allocations[process_id]

        # Retry queued requests immediately after resources are released.
        granted_requests = self._process_waiting_queue()

        return {
            "message": "Resources deallocated successfully",
            "process_id": process_id,
            "released_resources": release,
            "granted_requests": granted_requests,
            "available_resources": dict(self.available_resources),
            "allocations": self.allocations,
            "waiting_queue": list(self.waiting_queue)
        }

    def status(self):

        if not self.initialized:
            return {"error": "Resources have not been initialized"}

        return {
            "total_resources": dict(self.total_resources),
            "available_resources": dict(self.available_resources),
            "allocations": self.allocations,
            "waiting_queue": list(self.waiting_queue)
        }
