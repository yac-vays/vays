import _ from 'lodash';
import React, { useEffect, useRef, useState } from 'react';
import InformationButton from '../../../../components/Buttons/InformationButton';

// Option values are whatever the schema's enum holds (strings, numbers, null).
type OptionValue = string | number | boolean | null;
type DropDownOptions = { label: string; value: OptionValue; description?: string }[];

interface DropdownProps {
  // Expects the first one to be the title, the second one the label.
  options: DropDownOptions;
  onChange: (value: OptionValue | undefined) => void;
  initValue?: OptionValue;
  disabled?: boolean;
  canResetToUndefined?: boolean;
  /**
   * The option an unset field counts as (`vays_options.initial`). With
   * `canResetToUndefined`, the empty option is named after it ("Default: X")
   * instead of "Not set", so unset (follows the default) and explicitly
   * picked are distinguishable.
   */
  defaultOption?: string;
  /**
   * Show `initValue` as a greyed-out placeholder value (`vays_options.initial`
   * with `initial_editable: false`): the shown selection is not real data yet.
   * The caller drops the flag once the user has picked an option.
   */
  placeholder?: boolean;
  /** `initValue` is only shown (`vays_options.initial`), not stored yet. */
  uncommitted?: boolean;
}

function isValidOption(optValue: OptionValue | undefined, options: DropDownOptions) {
  for (const opt of options) {
    if (_.isEqual(optValue, opt.value)) {
      return true;
    }
  }
  return false;
}

const SelectStatic: React.FC<DropdownProps> = ({
  options,
  onChange,
  initValue,
  disabled,
  canResetToUndefined,
  defaultOption,
  placeholder,
  uncommitted,
}: DropdownProps) => {
  if (!isValidOption(initValue, options)) {
    initValue = undefined;
  }
  // The <select> matches by string, so the selection is kept as one.
  const initSelection = initValue === undefined ? '' : String(initValue);
  const [selectedOption, setSelectedOption] = useState<string>(initSelection);

  const defaultOpt =
    canResetToUndefined && defaultOption !== undefined
      ? options.find((opt) => String(opt.value) === defaultOption)
      : undefined;

  // A native <select> cannot show per-option tooltips inside its popup list,
  // so the description of the currently selected option (oneOf consts) is
  // shown in an (i)-panel anchored at the right border of the box, next to
  // the chevron — all boxes of a form thus line their icons up in one column.
  // String coercion mirrors how the <select> itself matches its value.
  // The empty option stands for the default one, so it shows its description.
  const selectedOpt =
    selectedOption === ''
      ? defaultOpt
      : options.find((opt) => String(opt.value) === selectedOption);
  const selectedWithDescription = selectedOpt?.description ? selectedOpt : undefined;
  const [isOptionSelected, setIsOptionSelected] = useState<boolean>(initValue !== undefined);

  // A <select> fires no change event when the shown option is picked again,
  // so a shown initial the user opened and left as it is gets committed on blur.
  const touched = useRef(false);
  const commitShownInitial = () => {
    const option = options.find((opt) => String(opt.value) === selectedOption);
    if (uncommitted && touched.current && option) onChange(option.value);
    touched.current = false;
  };

  const changeTextColor = () => {
    setIsOptionSelected(true);
  };

  useEffect(() => {
    setSelectedOption(initSelection);
  }, [initSelection]);

  return (
    <div className="relative z-20 bg-transparent dark:bg-form-input">
      <select
        value={selectedOption}
        disabled={disabled}
        onMouseDown={() => (touched.current = true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') touched.current = true;
        }}
        onBlur={commitShownInitial}
        onChange={(e) => {
          touched.current = false;
          /*********************
           * String vs Number problem:
           *
           * In the select element, note that a number value seems to be converted into a string
           * when requesting the value.
           *
           * https://stackoverflow.com/questions/36531525/value-of-selectoption-coming-back-as-string
           * https://stackoverflow.com/questions/44460102/form-input-select-returned-as-number-not-string-with-javascript
           */
          onChange(
            e.target.selectedIndex == 0 && canResetToUndefined
              ? undefined
              : options[e.target.selectedIndex - 1].value,
          );
          setSelectedOption(e.target.value);
          changeTextColor();
        }}
        className={`relative z-20 w-full appearance-none rounded-md border border-stroke bg-transparent py-2.5 px-5 outline-hidden focus:border-primary-accent active:border-primary-accent dark:border-form-strokedark dark:bg-form-input dark:focus:border-primary-accent ${
          selectedWithDescription ? 'pr-20' : ''
        } ${placeholder ? 'text-reducedfont' : isOptionSelected ? 'text-plainfont' : ''}`}
      >
        <option
          value=""
          disabled={!canResetToUndefined}
          className="text-plainfont dark:text-reducedfont"
        >
          {canResetToUndefined
            ? defaultOpt
              ? `Default: ${defaultOpt.label}`
              : 'Not set'
            : 'Choose one'}
        </option>
        {(function enterOptions() {
          const jsx = [];
          for (const item of options) {
            jsx.push(
              <option
                key={String(item.value)}
                value={String(item.value)}
                className="text-plainfont dark:text-reducedfont"
              >
                {item.label}
              </option>,
            );
          }

          return jsx;
        })()}
      </select>

      {selectedWithDescription && (
        <span className="absolute top-1/2 right-12 z-30 -translate-y-1/2">
          <InformationButton
            title={selectedWithDescription.label}
            description={selectedWithDescription.description}
            isMarkdown
          />
        </span>
      )}

      {/* pointer-events-none: the icon overlays the select, so without it a
          click exactly on the chevron is swallowed and never opens the list. */}
      <span className="pointer-events-none absolute top-1/2 right-4 z-30 -translate-y-1/2">
        <svg
          className="fill-current"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <g opacity="0.8">
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M5.29289 8.29289C5.68342 7.90237 6.31658 7.90237 6.70711 8.29289L12 13.5858L17.2929 8.29289C17.6834 7.90237 18.3166 7.90237 18.7071 8.29289C19.0976 8.68342 19.0976 9.31658 18.7071 9.70711L12.7071 15.7071C12.3166 16.0976 11.6834 16.0976 11.2929 15.7071L5.29289 9.70711C4.90237 9.31658 4.90237 8.68342 5.29289 8.29289Z"
              fill=""
            ></path>
          </g>
        </svg>
      </span>
    </div>
  );
};

export default SelectStatic;
