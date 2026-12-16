/**
 * The shared look of the icon buttons in the overview table (the 'Actions' and
 * 'Links' columns).
 */

/** An SVG string drawn in the current text colour (the SVG is only a mask). */
export const MaskIcon = ({ icon, size, title }: { icon: string; size: number; title?: string }) => {
  const mask = `url("data:image/svg+xml;utf8,${encodeURIComponent(icon)}") center / contain no-repeat`;
  return (
    <span
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      title={title}
      className="inline-block shrink-0 bg-current"
      style={{ width: size, height: size, mask, WebkitMask: mask }}
    />
  );
};

/**
 * The look of an icon button (actions, links, the "other actions" dropdown).
 * Buttons next to each other form a group: only its outer corners are rounded.
 *
 * @param isLeft whether the button is the first of its group
 * @param isRight whether the button is the last of its group
 */
export function iconButtonClassName(isLeft: boolean, isRight: boolean = false): string {
  return `p-1 inline-flex items-center justify-center text-center gap-2.5 font-medium bg-[#f5f5f5] dark:bg-meta-4  border-transparent
             ${isLeft ? 'rounded-l' : ''} ${isRight ? 'rounded-r' : ''}`;
}

export const ICON_BUTTON_STYLE = {
  position: 'relative' as const,
  left: -1,
  zIndex: 1,
  height: 36,
  width: 36,
  cursor: 'pointer',
};

/**
 * @param icon an SVG image (as string)
 * @param enabled whether the button can be used (otherwise it is faded out)
 */
const IconButtonImage = ({
  icon,
  title,
  enabled,
}: {
  icon: string;
  title: string;
  enabled: boolean;
}) => (
  <div
    className={`rounded duration-300 hover:border-black hover:bg-transparent ${
      enabled ? 'hover:scale-150' : ''
    }`}
    style={{ width: '100%' }}
  >
    <span className="flex text-reducedfont" style={{ opacity: enabled ? 1 : 0.2 }}>
      <MaskIcon icon={icon} size={30} title={title} />
    </span>
  </div>
);

export default IconButtonImage;
