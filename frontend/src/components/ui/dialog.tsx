"use client";
import { Dialog as D } from "radix-ui";
import { X } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
export function Dialog({
  title,
  trigger,
  children,
  open,
  change,
  drawer = false,
}: {
  title: string;
  trigger?: React.ReactElement;
  children: React.ReactNode;
  open?: boolean;
  change?: (v: boolean) => void;
  drawer?: boolean;
}) {
  return (
    <D.Root open={open} onOpenChange={change}>
      {trigger && <D.Trigger asChild>{trigger}</D.Trigger>}
      <D.Portal>
        <D.Overlay className="overlay" />
        <D.Content
          aria-describedby={undefined}
          className={"dialog " + (drawer ? "drawer" : "")}
        >
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="row justify-between">
              <D.Title>{title}</D.Title>
              <D.Close aria-label="Đóng">
                <X />
              </D.Close>
            </div>
            {children}
          </motion.div>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
export function Confirm({
  action,
  label = "Xóa",
}: {
  action: () => void;
  label?: string;
}) {
  const [open, set] = useState(false);
  return (
    <Dialog
      title={label + "?"}
      open={open}
      change={set}
      trigger={<button>{label}</button>}
    >
      <button
        className="btn"
        onClick={() => {
          action();
          set(false);
        }}
      >
        Xác nhận
      </button>
    </Dialog>
  );
}
