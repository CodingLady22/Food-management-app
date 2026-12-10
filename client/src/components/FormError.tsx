// Form-level error (401 wrong credentials, 409 conflicts, 429 lockouts, network). Field errors sit under inputs.
export const FormError = ({ message }: { message: string | null }): JSX.Element | null =>
  message ? (
    <p role="alert" className="rounded-md border-l-4 border-danger bg-danger-light px-3 py-2 text-sm font-semibold text-danger">
      {message}
    </p>
  ) : null;
