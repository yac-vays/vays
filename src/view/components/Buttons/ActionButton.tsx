import { useState } from 'react';
import { logError } from '../../../utils/logger';
import { GUIActionButtonArg } from '../../../utils/types/internal/actions';
import { isModifiedClick } from '../../../utils/navClick';
import IconButtonImage, { ICON_BUTTON_STYLE, iconButtonClassName } from './IconButtonImage';

interface ActionButtonProps {
  actArgs: GUIActionButtonArg;
  isLeft: boolean;
  /** Whether the button is the last of the action row (no dropdown after it). */
  isRight?: boolean;
}

/**
 * @param actArgs the arguments for this specific action
 * @param isLeft whether this action is to the very left of the action row.
 * @param isRight whether this action is to the very right of the action row.
 * @returns
 */
const ActionButton = ({ actArgs, isLeft, isRight = false }: ActionButtonProps) => {
  const [isSending, setSending] = useState<boolean>(false);
  const action = actArgs.action;

  const activate = () => {
    // A second click while the action runs must not run it again.
    if (!actArgs.isAllowed || isSending) return;
    if (action.dangerous) {
      actArgs.performAction();
    } else {
      setSending(true);
      actArgs
        .performAction()
        .catch((e: unknown) => logError(`Action ${action.name} failed: ${e}`, 'ActionButton'))
        .finally(() => setSending(false));
    }
  };

  // Navigating actions (edit/read) render as real links so they can be opened in
  // a new tab; a plain left-click is intercepted for in-app navigation, while
  // modified/middle clicks keep their native "open in new tab" behaviour.
  const asLink = actArgs.href != null && actArgs.isAllowed;

  const className = iconButtonClassName(isLeft, isRight);
  const style = ICON_BUTTON_STYLE;

  const content = isSending ? (
    <div
      style={{ borderWidth: 3 }}
      className="absolute h-4 w-4 animate-spin rounded-full border-2 border-solid border-reducedfont border-t-transparent ml-1 mt-0 pt-0"
    ></div>
  ) : (
    <IconButtonImage icon={action.icon} title={action.title} enabled={actArgs.isAllowed} />
  );

  return (
    <>
      {asLink ? (
        <a
          href={actArgs.href}
          onClick={(e) => {
            if (isModifiedClick(e)) return;
            e.preventDefault();
            activate();
          }}
          className={className}
          style={{ ...style, textDecoration: 'none' }}
        >
          {content}
        </a>
      ) : (
        <div onClick={activate} className={className} style={style}>
          {content}
        </div>
      )}
    </>
  );
};

export default ActionButton;
