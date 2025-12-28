export const Badge = ({ children, variant = 'default', className = '' }) => {
  const variants = {
    default: 'badge-info',
    success: 'badge-success',
    error: 'badge-error',
    warning: 'badge-warning',
    info: 'badge-info',
  };

  return (
    <span className={`badge ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
};
