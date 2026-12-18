
# =====================================
# SIMUOS - INTERRUPT MANAGEMENT
# =====================================

class InterruptManager:

    def __init__(self):

        self.pending_interrupts = []
        self.handled_interrupts = []
        self.interrupt_count = 0

    # =================================
    # GENERATE INTERRUPT
    # =================================

    def generate(self, source, interrupt_type, priority, details=None):

        if not isinstance(source, str) or not source.strip():
            return {"error": "Please enter a valid interrupt source"}

        if not isinstance(interrupt_type, str) or not interrupt_type.strip():
            return {"error": "Please enter a valid interrupt type"}

        if (not isinstance(priority, int)
                or isinstance(priority, bool)
                or priority < 1 or priority > 10):
            return {"error": "Priority must be between 1 and 10"}

        if details is not None and not isinstance(details, (dict, list, str)):
            return {"error": "Invalid interrupt details"}

        self.interrupt_count += 1

        interrupt = {
            "interrupt_id": f"INT{self.interrupt_count}",
            "source": source.strip(),
            "interrupt_type": interrupt_type.strip(),
            "priority": priority,
            "details": details,
            "status": "Pending",
            "_sequence": self.interrupt_count
        }

        self.pending_interrupts.append(interrupt)

        return {
            "message": "Interrupt generated successfully",
            "interrupt": self._public_interrupt(interrupt)
        }

    # =================================
    # GET PUBLIC INTERRUPT DETAILS
    # =================================

    def _public_interrupt(self, interrupt):

        return {
            key: value
            for key, value in interrupt.items()
            if key != "_sequence"
        }

    # =================================
    # HANDLE HIGHEST PRIORITY INTERRUPT
    # =================================

    def handle(self):

        if not self.pending_interrupts:
            return {"error": "No pending interrupts available"}

        # Higher priority number is handled first.
        # For equal priority, the earliest interrupt is selected.
        interrupt = max(
            self.pending_interrupts,
            key=lambda item: (
                item["priority"],
                -item["_sequence"]
            )
        )

        self.pending_interrupts.remove(interrupt)

        interrupt["status"] = "Handled"

        self.handled_interrupts.append(interrupt)

        return {
            "message": "Interrupt handled successfully",
            "handled_interrupt": self._public_interrupt(interrupt)
        }

    # =================================
    # INTERRUPT STATUS
    # =================================

    def status(self):

        pending = sorted(
            self.pending_interrupts,
            key=lambda item: (
                -item["priority"],
                item["_sequence"]
            )
        )

        return {
            "total_generated": self.interrupt_count,
            "pending_count": len(self.pending_interrupts),
            "handled_count": len(self.handled_interrupts),

            "pending_interrupts": [
                self._public_interrupt(item)
                for item in pending
            ],

            "handled_interrupts": [
                self._public_interrupt(item)
                for item in self.handled_interrupts
            ]
        }
