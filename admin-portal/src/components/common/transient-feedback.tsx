import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

type TransientFeedbackProps = {
  title: string;
  message: string | null;
  tone?: "error" | "success";
  durationMs?: number;
};

export function TransientFeedback({
  ...props
}: TransientFeedbackProps) {
  if (!props.message) return null;
  const feedbackKey = `${props.tone ?? "error"}:${props.title}:${props.message}`;
  return <TimedFeedback key={feedbackKey} {...props} />;
}

function TimedFeedback({
  title,
  message,
  tone = "error",
  durationMs = 5000,
}: TransientFeedbackProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (!message || durationMs <= 0) return;
    const timer = setTimeout(() => setVisible(false), durationMs);
    return () => clearTimeout(timer);
  }, [durationMs, message]);

  if (!message || !visible) return null;

  return (
    <Alert
      variant={tone === "error" ? "destructive" : "default"}
      role={tone === "error" ? "alert" : "status"}
      aria-live={tone === "error" ? "assertive" : "polite"}
    >
      {tone === "error" ? (
        <AlertCircle className="size-4" />
      ) : (
        <CheckCircle2 className="size-4" />
      )}
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}
