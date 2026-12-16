import { useEffect, useRef } from 'react';
import { setIsCurrentlyEditingString } from '../../../../../controller/local/EditController/formPane/access';

interface TextAreaProps {
  data?: string;
  placeholder?: string;
  placeholderEditable?: boolean;
  enabled: boolean;
  defaultv?: string;
  onChange: React.ChangeEventHandler<HTMLTextAreaElement>;
  rows?: number;
}

const TextAreaInput = ({
  data,
  enabled,
  defaultv,
  placeholder,
  placeholderEditable,
  rows = 6,
  onChange,
}: TextAreaProps) => {
  const textAreaRef = useRef<HTMLTextAreaElement>(null);

  let inp = defaultv;
  if (placeholderEditable) {
    inp = placeholder ?? '';
  }
  if (data != undefined) inp = data;
  let defValue = '';
  if (inp != undefined) defValue = inp.toString();

  let ph = '';
  if (!placeholderEditable) {
    ph = placeholder ?? ph;
  }

  /**
   * Fix caching issues to ensure correct rendering — but never overwrite while
   * the user is typing in this textarea: a stale async validation response must
   * not clobber in-progress edits.
   */
  useEffect(() => {
    if (!textAreaRef.current) return;
    if (document.activeElement === textAreaRef.current) return;
    textAreaRef.current.value = defValue;
  }, [defValue]);

  return (
    <>
      <div>
        <textarea
          ref={textAreaRef}
          disabled={!enabled}
          defaultValue={defValue}
          className="w-full rounded-md border border-stroke bg-transparent py-3 px-5 text-plainfont outline-hidden transition focus:border-primary-accent active:border-primary-accent disabled:cursor-default disabled:bg-whiter dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary-accent"
          placeholder={ph}
          rows={rows}
          onChange={(e) => {
            setIsCurrentlyEditingString(true);
            onChange(e);
          }}
        />
      </div>
    </>
  );
};

export default TextAreaInput;
