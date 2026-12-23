import { avatarGradient, initials } from '../../lib/format';

interface AvatarProps {
  name: string;
  size?: number;
  className?: string;
  square?: boolean;
  ring?: boolean;
}

export function Avatar({ name, size = 44, className = '', square = false, ring = false }: AvatarProps) {
  return (
    <span
      className={`avatar ${square ? 'avatar-square' : ''} ${ring ? 'avatar-ring' : ''} ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(11, Math.round(size * 0.36)),
        background: avatarGradient(name || '?'),
      }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
