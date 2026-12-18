
# SIMUOS - PAGING MEMORY MANAGEMENT

print("===== SIMUOS PAGING MANAGEMENT =====")

# Get user input
process_id = input("Enter Process ID: ")

process_size = int(input("Enter Process Size (KB): "))

page_size = int(input("Enter Page Size (KB): "))

if process_size <= 0 or page_size <= 0:
    print("Error: Sizes must be greater than zero!")

else:

    # Calculate number of pages
    pages = (process_size + page_size - 1) // page_size

    print("\nTotal Pages Required:", pages)

    # Calculate internal fragmentation
    fragmentation = (pages * page_size) - process_size

    # Get available frames
    available_frames = int(input("Enter Number of Available Frames: "))

    if available_frames <= 0:
        print("Error: Frames must be greater than zero!")

    elif pages > available_frames:
        print("Error: Not enough frames available!")

    else:

        frame_numbers = []

        # Get frame numbers from user
        for i in range(pages):

            frame = int(input(f"Enter Frame Number for Page {i}: "))
            frame_numbers.append(frame)

        # Check duplicate frame numbers
        if len(set(frame_numbers)) != len(frame_numbers):

            print("Error: Duplicate frame numbers are not allowed!")

        else:

            # Display page table
            print("\n===== PAGE TABLE =====")
            print("Page Number\tFrame Number")

            for i in range(pages):

                print(f"{i}\t\t{frame_numbers[i]}")

            # Display memory details
            print("\n===== PAGING RESULTS =====")

            print("Process ID:", process_id)
            print("Process Size:", process_size, "KB")
            print("Page Size:", page_size, "KB")
            print("Total Pages:", pages)
            print("Allocated Frames:", pages)
            print("Internal Fragmentation:", fragmentation, "KB")

            print("\nPaging completed successfully!")
