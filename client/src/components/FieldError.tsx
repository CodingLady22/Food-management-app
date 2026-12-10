export const FieldError = ({ id, message }: { id: string; message?: string | undefined }): JSX.Element | null =>
  message ? (
    <p id={id} className="mt-1 text-xs text-danger">
      {message}
    </p>
  ) : null;
