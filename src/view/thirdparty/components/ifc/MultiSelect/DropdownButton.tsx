const DropdownButton = ({ open, showExpand }: { open: () => void; showExpand: boolean }) => {
  return (
    <div className="flex w-8 items-center py-1 pl-1 pr-1">
      <button
        type="button"
        onClick={open}
        className={`h-6 w-6 cursor-pointer outline-hidden focus:outline-hidden ${
          showExpand ? 'rotate-180' : ''
        }`}
      >
        <svg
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
              className="fill-reducedfont"
            ></path>
          </g>
        </svg>
      </button>
    </div>
  );
};

export default DropdownButton;
