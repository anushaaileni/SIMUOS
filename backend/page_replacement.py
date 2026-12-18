# =====================================
# SIMUOS - PAGE REPLACEMENT ALGORITHMS
# LRU AND OPTIMAL
# WITH LIVE SIMULATION STEPS
# =====================================


# =====================================
# 1. LRU PAGE REPLACEMENT
# =====================================

def lru(pages, frames):

    if not isinstance(pages, list) or not pages:
        return {"error": "Please enter a valid page sequence"}

    if not isinstance(frames, int) or isinstance(frames, bool) or frames <= 0:
        return {"error": "Frames must be greater than zero"}

    memory = []
    last_used = {}

    page_faults = 0
    page_hits = 0
    steps = []

    for index, page in enumerate(pages):

        replaced_page = None

        # Check whether page is already in memory
        if page in memory:
            page_hits += 1
            status = "Hit"

        else:
            page_faults += 1
            status = "Fault"

            # If empty space is available
            if len(memory) < frames:
                memory.append(page)

            else:
                # Find the least recently used page
                least_recently_used = min(
                    memory,
                    key=lambda item: last_used[item]
                )

                # Replace that page
                replaced_page = least_recently_used
                position = memory.index(least_recently_used)
                memory[position] = page

                del last_used[least_recently_used]

        # Update last used time
        last_used[page] = index

        # Save the memory state after every page reference
        steps.append({
            "step": index + 1,
            "page": page,
            "frames": memory.copy(),
            "status": status,
            "replaced_page": replaced_page
        })

    return {
        "algorithm": "LRU",
        "page_faults": page_faults,
        "page_hits": page_hits,
        "steps": steps
    }


# =====================================
# 2. OPTIMAL PAGE REPLACEMENT
# =====================================

def optimal(pages, frames):

    if not isinstance(pages, list) or not pages:
        return {"error": "Please enter a valid page sequence"}

    if not isinstance(frames, int) or isinstance(frames, bool) or frames <= 0:
        return {"error": "Frames must be greater than zero"}

    memory = []

    page_faults = 0
    page_hits = 0
    steps = []

    for index, page in enumerate(pages):

        replaced_page = None

        # Check whether page is already in memory
        if page in memory:
            page_hits += 1
            status = "Hit"

        else:
            page_faults += 1
            status = "Fault"

            # If empty space is available
            if len(memory) < frames:
                memory.append(page)

            else:
                future_pages = pages[index + 1:]

                # Find when each stored page will be used next
                next_use = {}

                for stored_page in memory:

                    if stored_page in future_pages:
                        next_use[stored_page] = future_pages.index(stored_page)
                    else:
                        # Page will not be used again
                        next_use[stored_page] = float('inf')

                # Replace the page needed farthest in the future
                page_to_replace = max(
                    memory,
                    key=lambda item: next_use[item]
                )

                replaced_page = page_to_replace
                position = memory.index(page_to_replace)
                memory[position] = page

        # Save the memory state after every page reference
        steps.append({
            "step": index + 1,
            "page": page,
            "frames": memory.copy(),
            "status": status,
            "replaced_page": replaced_page
        })

    return {
        "algorithm": "Optimal",
        "page_faults": page_faults,
        "page_hits": page_hits,
        "steps": steps
    }
