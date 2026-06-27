export function Notice({
  success,
  error
}: {
  success?: string | string[];
  error?: string | string[];
}) {
  const successText = Array.isArray(success) ? success[0] : success;
  const errorText = Array.isArray(error) ? error[0] : error;
  if (!successText && !errorText) return null;

  return (
    <div
      className={`mb-5 rounded-lg border px-4 py-3 text-sm font-semibold ${
        errorText
          ? "border-coral/40 bg-coral/12 text-coral"
          : "border-mint/40 bg-mint/10 text-mint"
      }`}
    >
      {errorText || successText}
    </div>
  );
}
