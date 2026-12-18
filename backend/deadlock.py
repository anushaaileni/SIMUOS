
# =====================================
# SIMUOS - DEADLOCK MANAGEMENT
# DETECTION, BANKER'S ALGORITHM
# AND DEADLOCK AVOIDANCE
# =====================================


# =====================================
# COMMON INPUT VALIDATION
# =====================================

def validate_inputs(available, allocation, second_matrix, matrix_name):

    if not isinstance(available, list) or not available:
        return "Available resources must be a non-empty list"

    if any(
        not isinstance(x, int) or isinstance(x, bool) or x < 0
        for x in available
    ):
        return "Available resources must contain non-negative integers"

    if not isinstance(allocation, list) or not allocation:
        return "Allocation must be a non-empty matrix"

    if not isinstance(second_matrix, list):
        return f"{matrix_name} must be a matrix"

    if len(allocation) != len(second_matrix):
        return "The number of processes must match in both matrices"

    if not second_matrix:
        return f"{matrix_name} cannot be empty"

    columns = len(available)

    for row in allocation:
        if not isinstance(row, list) or len(row) != columns:
            return "Invalid allocation matrix"

        if any(
            not isinstance(x, int) or isinstance(x, bool) or x < 0
            for x in row
        ):
            return "Allocation values must be non-negative integers"

    for row in second_matrix:
        if not isinstance(row, list) or len(row) != columns:
            return f"Invalid {matrix_name} matrix"

        if any(
            not isinstance(x, int) or isinstance(x, bool) or x < 0
            for x in row
        ):
            return f"{matrix_name} values must be non-negative integers"

    return None


# =====================================
# DEADLOCK DETECTION
# =====================================

def detect_deadlock(available, allocation, request):

    error = validate_inputs(
        available, allocation, request, "Request"
    )

    if error:
        return {"error": error}

    work = available.copy()

    # Processes with no allocated resources are marked finished
    finish = [not any(row) for row in allocation]

    completed_processes = []

    while True:

        progress = False

        for i in range(len(allocation)):

            if finish[i]:
                continue

            # Check whether the process request can be satisfied
            if all(request[i][j] <= work[j]
                   for j in range(len(available))):

                # Release its allocated resources
                for j in range(len(available)):
                    work[j] += allocation[i][j]

                finish[i] = True
                completed_processes.append(f"P{i}")
                progress = True

        if not progress:
            break

    deadlocked_processes = [
        f"P{i}"
        for i in range(len(finish))
        if not finish[i]
    ]

    return {
        "algorithm": "Deadlock Detection",
        "deadlock_detected": bool(deadlocked_processes),
        "deadlocked_processes": deadlocked_processes,
        "completed_processes": completed_processes
    }


# =====================================
# BANKER'S ALGORITHM
# =====================================

def bankers_algorithm(available, allocation, max_need):

    error = validate_inputs(
        available, allocation, max_need, "Maximum"
    )

    if error:
        return {"error": error}

    # Calculate Need = Maximum - Allocation
    need = []

    for i in range(len(allocation)):

        row = []

        for j in range(len(available)):

            if allocation[i][j] > max_need[i][j]:
                return {
                    "error": "Allocation cannot exceed maximum requirement"
                }

            row.append(max_need[i][j] - allocation[i][j])

        need.append(row)

    work = available.copy()

    finish = [False] * len(allocation)

    safe_sequence = []

    # Find a safe execution sequence
    while True:

        progress = False

        for i in range(len(allocation)):

            if finish[i]:
                continue

            # Check whether remaining need can be satisfied
            if all(need[i][j] <= work[j]
                   for j in range(len(available))):

                # Process completes and releases its resources
                for j in range(len(available)):
                    work[j] += allocation[i][j]

                finish[i] = True
                safe_sequence.append(f"P{i}")
                progress = True

        if not progress:
            break

    safe = all(finish)

    return {
        "algorithm": "Banker's Algorithm",
        "safe_state": safe,
        "message": (
            "System is in a safe state"
            if safe else
            "System is in an unsafe state"
        ),
        "safe_sequence": safe_sequence if safe else [],
        "need_matrix": need
    }


# =====================================
# DEADLOCK AVOIDANCE
# BANKER'S RESOURCE REQUEST ALGORITHM
# =====================================

def resource_request(
    available,
    allocation,
    max_need,
    process_index,
    request
):

    # Validate process index
    if (not isinstance(process_index, int)
            or isinstance(process_index, bool)
            or process_index < 0
            or process_index >= len(allocation)
            if isinstance(allocation, list)
            else True):

        return {"error": "Invalid process index"}

    error = validate_inputs(
        available, allocation, max_need, "Maximum"
    )

    if error:
        return {"error": error}

    if (not isinstance(request, list)
            or len(request) != len(available)):

        return {"error": "Invalid resource request vector"}

    if any(
        not isinstance(x, int) or isinstance(x, bool) or x < 0
        for x in request
    ):
        return {
            "error": "Request values must be non-negative integers"
        }

    need = [
        [
            max_need[i][j] - allocation[i][j]
            for j in range(len(available))
        ]
        for i in range(len(allocation))
    ]

    # Request must not exceed the remaining need
    if any(
        request[j] > need[process_index][j]
        for j in range(len(available))
    ):
        return {"error": "Request exceeds process maximum need"}

    # Request must not exceed available resources
    if any(
        request[j] > available[j]
        for j in range(len(available))
    ):
        return {"error": "Resources are not currently available"}

    # Temporarily allocate the requested resources
    new_available = available.copy()

    new_allocation = [
        row.copy() for row in allocation
    ]

    for j in range(len(available)):

        new_available[j] -= request[j]
        new_allocation[process_index][j] += request[j]

    # Check whether the temporary allocation is safe
    result = bankers_algorithm(
        new_available,
        new_allocation,
        max_need
    )

    if "error" in result:
        return result

    if not result["safe_state"]:

        return {
            "algorithm": "Deadlock Avoidance",
            "granted": False,
            "message": "Request denied because it leads to an unsafe state",
            "safe_sequence": []
        }

    # Grant request only if the state is safe
    return {
        "algorithm": "Deadlock Avoidance",
        "granted": True,
        "message": "Request granted safely",
        "available_resources": new_available,
        "allocation_matrix": new_allocation,
        "need_matrix": [
            [
                max_need[i][j] - new_allocation[i][j]
                for j in range(len(available))
            ]
            for i in range(len(allocation))
        ],
        "safe_sequence": result["safe_sequence"]
    }
