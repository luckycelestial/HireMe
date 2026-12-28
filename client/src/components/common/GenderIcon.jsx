const GenderIcon = ({ gender = 'any', className = 'h-4 w-4' }) => {
  if (gender === 'female') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        className={className}
      >
        <circle cx="12" cy="4.2" r="2.2" />
        <path d="M9.5 8h5c.8 0 1.4.5 1.7 1.2l1.6 4.5a.85.85 0 0 1-1.6.58L14.9 11l1.2 5.5h-2.3V21a.85.85 0 0 1-1.7 0v-4.5h-.2V21a.85.85 0 0 1-1.7 0v-4.5H7.9L9.1 11l-1.3 3.28a.85.85 0 0 1-1.6-.58l1.6-4.5C8.1 8.5 8.7 8 9.5 8Z" />
      </svg>
    );
  }

  if (gender === 'male') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        className={className}
      >
        <circle cx="12" cy="4.2" r="2.2" />
        <path d="M8.5 8h7c.85 0 1.5.65 1.5 1.5V14a.85.85 0 0 1-1.7 0v-3.5h-.6V21a.9.9 0 0 1-1.8 0v-5.5h-.8V21a.9.9 0 0 1-1.8 0V10.5h-.6V14a.85.85 0 0 1-1.7 0V9.5C7 8.65 7.65 8 8.5 8Z" />
      </svg>
    );
  }

  // Both Male & Female silhouettes side by side
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      {/* Female silhouette (left) */}
      <circle cx="7.2" cy="5.2" r="1.8" />
      <path d="M5.2 8.2h4c.65 0 1.15.4 1.4 1l1.1 3.4a.7.7 0 0 1-1.32.45l-.88-2.4.95 4.85H8.8V19.5a.7.7 0 0 1-1.4 0v-4H7v4a.7.7 0 0 1-1.4 0v-4H3.95l.95-4.85-.88 2.4a.7.7 0 0 1-1.32-.45L3.8 9.2c.25-.6.75-1 1.4-1Z" />
      {/* Male silhouette (right) */}
      <circle cx="17" cy="5.2" r="1.8" />
      <path d="M14.3 8.2h5.4c.7 0 1.25.55 1.25 1.25v3.8a.7.7 0 0 1-1.4 0v-2.75h-.5v9a.75.75 0 0 1-1.5 0V15h-.6v4.5a.75.75 0 0 1-1.5 0v-9h-.5v2.75a.7.7 0 0 1-1.4 0v-3.8c0-.7.55-1.25 1.25-1.25Z" />
    </svg>
  );
};

export default GenderIcon;
