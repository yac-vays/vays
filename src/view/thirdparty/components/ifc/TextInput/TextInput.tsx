import { useEffect, useRef } from 'react';
import { setIsCurrentlyEditingString } from '../../../../../controller/local/EditController/formPane/access';

interface InputProps {
  data?: string;
  placeholder?: string;
  placeholderEditable?: boolean;
  enabled: boolean;
  defaultv?: string;
  password?: boolean;
  onChange: React.ChangeEventHandler<Element>;
}

const TextInput = ({
  data,
  enabled,
  defaultv,
  placeholder,
  placeholderEditable,
  password,
  onChange,
}: InputProps) => {
  const inputRef = useRef<HTMLInputElement>(null);

  let inp = defaultv;
  if (placeholderEditable && !password) {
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
   * caching fix — but never overwrite while the user is typing in this input:
   * a stale async validation response must not clobber in-progress edits.
   */
  useEffect(() => {
    if (!inputRef.current) return;
    if (document.activeElement === inputRef.current) return;
    inputRef.current.value = defValue;
  }, [defValue]);

  return (
    <>
      <div>
        <input
          ref={inputRef}
          type={password ? 'password' : 'text'}
          disabled={!enabled}
          defaultValue={defValue}
          className="w-full rounded-md border border-stroke bg-transparent px-5 py-2.5 outline-hidden focus:border-primary-accent  dark:bg-meta-4 dark:focus:border-primary-accent"
          placeholder={ph}
          onChange={(e) => {
            setIsCurrentlyEditingString(true);
            onChange(e);
          }}
        />
      </div>
    </>
  );
};

export default TextInput;
