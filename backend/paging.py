
# =====================================
# SIMUOS - PAGING MEMORY MANAGEMENT
# =====================================

def paging(process_id, process_size, page_size, available_frames, frame_numbers):

    # Validate process ID
    if not isinstance(process_id, str) or not process_id.strip():
        return {"error": "Please enter a valid Process ID"}

    # Validate process size and page size
    if (not isinstance(process_size, int) or isinstance(process_size, bool)
            or not isinstance(page_size, int) or isinstance(page_size, bool)
            or process_size <= 0 or page_size <= 0):
        return {"error": "Process size and page size must be greater than zero"}

    # Validate available frames
    if (not isinstance(available_frames, int)
            or isinstance(available_frames, bool)
            or available_frames <= 0):
        return {"error": "Available frames must be greater than zero"}

    # Validate frame numbers
    if not isinstance(frame_numbers, list):
        return {"error": "Frame numbers must be a list"}

    if any(not isinstance(frame, int) or isinstance(frame, bool)
           for frame in frame_numbers):
        return {"error": "Frame numbers must be integers"}

    # Calculate total pages
    total_pages = (process_size + page_size - 1) // page_size

    if total_pages > available_frames:
        return {"error": "Not enough frames available"}

    if len(frame_numbers) != total_pages:
        return {"error": "Incorrect number of frame numbers"}

    # Check duplicate frames
    if len(set(frame_numbers)) != len(frame_numbers):
        return {"error": "Duplicate frame numbers are not allowed"}

    # Check frame range
    if any(frame < 0 or frame >= available_frames
           for frame in frame_numbers):
        return {"error": "Invalid frame number"}

    # Calculate internal fragmentation
    internal_fragmentation = (total_pages * page_size) - process_size

    # Generate Page Table
    page_table = []

    for page in range(total_pages):
        page_table.append({
            "page_number": page,
            "frame_number": frame_numbers[page]
        })

    # Return results
    return {
        "message": "Paging completed successfully",
        "process_id": process_id,
        "process_size": process_size,
        "page_size": page_size,
        "total_pages": total_pages,
        "allocated_frames": total_pages,
        "internal_fragmentation": internal_fragmentation,
        "page_table": page_table
    }


# =====================================
# STANDALONE USER INPUT PROGRAM
# =====================================

if __name__ == "__main__":

    import json

    print("===== SIMUOS PAGING MANAGEMENT =====")

    try:
        process_id = input("Enter Process ID: ").strip()
        process_size = int(input("Enter Process Size (KB): "))
        page_size = int(input("Enter Page Size (KB): "))
        available_frames = int(input("Enter Number of Available Frames: "))

        if process_size <= 0 or page_size <= 0 or available_frames <= 0:

            result = paging(
                process_id, process_size, page_size,
                available_frames, []
            )

        else:

            total_pages = (process_size + page_size - 1) // page_size

            if total_pages > available_frames:

                result = paging(
                    process_id, process_size, page_size,
                    available_frames, []
                )

            else:

                frame_numbers = []

                for i in range(total_pages):
                    frame = int(input(f"Enter Frame Number for Page {i}: "))
                    frame_numbers.append(frame)

                result = paging(
                    process_id,
                    process_size,
                    page_size,
                    available_frames,
                    frame_numbers
                )

        print(json.dumps(result, indent=4))

    except ValueError:
        print("Error: Please enter valid whole numbers.")
