
def allocate_memory(total_memory, allocations, process_id, size):

    if process_id in allocations:
        print("Error: Process already allocated memory!")
        return

    if size <= 0:
        print("Error: Memory size must be greater than zero!")
        return

    used_memory = sum(allocations.values())
    free_memory = total_memory - used_memory

    if size > free_memory:
        print("Error: Not enough free memory!")
        return

    allocations[process_id] = size

    print(f"\nMemory allocated successfully to {process_id}!")
    print(f"Allocated Memory: {size} KB")


def deallocate_memory(total_memory, allocations, process_id):

    if process_id not in allocations:
        print("Error: Process not found!")
        return

    released = allocations.pop(process_id)

    print(f"\nMemory deallocated successfully from {process_id}!")
    print(f"Released Memory: {released} KB")


def memory_status(total_memory, allocations):

    used = sum(allocations.values())
    free = total_memory - used

    print("\n------ MEMORY STATUS ------")
    print("Total Memory:", total_memory, "KB")
    print("Used Memory:", used, "KB")
    print("Free Memory:", free, "KB")

    print("\nAllocated Processes:")

    if not allocations:
        print("No processes allocated.")
    else:
        for process, size in allocations.items():
            print(process, ":", size, "KB")


# MAIN PROGRAM

print("===== SIMUOS MEMORY MANAGEMENT =====")

total_memory = int(input("Enter total memory size (KB): "))

while total_memory <= 0:
    print("Memory must be greater than zero!")
    total_memory = int(input("Enter total memory size (KB): "))

allocations = {}

while True:

    print("\n1. Allocate Memory")
    print("2. Deallocate Memory")
    print("3. Display Memory Status")
    print("4. Exit")

    choice = input("\nEnter your choice: ")

    if choice == "1":

        process_id = input("Enter Process ID: ")
        size = int(input("Enter memory required (KB): "))

        allocate_memory(total_memory, allocations, process_id, size)

    elif choice == "2":

        process_id = input("Enter Process ID to deallocate: ")

        deallocate_memory(total_memory, allocations, process_id)

    elif choice == "3":

        memory_status(total_memory, allocations)

    elif choice == "4":

        print("Exiting SIMUOS Memory Management...")
        break

    else:
        print("Invalid choice! Try again.")
