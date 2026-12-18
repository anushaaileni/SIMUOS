def fifo(pages, frame_count):

    if frame_count <= 0:
        raise ValueError("Frames must be greater than zero")

    memory = []
    page_faults = 0
    page_hits = 0
    steps = []

    for page in pages:

        replaced_page = None

        if page in memory:
            page_hits += 1
            status = "Hit"

        else:
            page_faults += 1
            status = "Page Fault"

            if len(memory) < frame_count:
                memory.append(page)
            else:
                replaced_page = memory.pop(0)
                memory.append(page)

        steps.append({
            "page": page,
            "frames": memory.copy(),
            "status": status,
            "replaced_page": replaced_page
        })

    return {
        "algorithm": "FIFO",
        "page_faults": page_faults,
        "page_hits": page_hits,
        "steps": steps
    }


if __name__ == "__main__":

    print("SIMUOS - Memory Management")

    frames = int(input("Enter number of frames: "))

    pages = list(map(
        int,
        input("Enter page reference sequence (space separated): ").split()
    ))

    result = fifo(pages, frames)

    print("\nPage Replacement Results")
    print("------------------------")

    for step in result["steps"]:
        print(
            f"Page: {step['page']} | "
            f"Frames: {step['frames']} | "
            f"Status: {step['status']} | "
            f"Replaced: {step['replaced_page']}"
        )

    print("\nTotal Page Faults:", result["page_faults"])
    print("Total Page Hits:", result["page_hits"])
