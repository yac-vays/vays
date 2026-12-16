interface NoDataIndicatorProps {
  /** When set, a "Retry" button is offered below the indicator. */
  onRetry?: () => void;
}

const NoDataIndicator = ({ onRetry }: NoDataIndicatorProps = {}) => {
  return (
    // <div className="flex flex-col items-center h-full align-middle">
    <div id="Loader" className="relative flex h-full items-center justify-center bg-transparent">
      <div className="flex flex-col items-center justify-center">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          height="96px"
          viewBox="0 -960 960 960"
          width="96px"
          className="fill-plainfont opacity-40"
        >
          <path d="M446-446Zm106-95Zm-106 95Zm106-95Zm-106 95Zm106-95ZM791-56 56-791l56-57 736 736-57 56Zm-311-64q-151 0-255.5-46.5T120-280v-400q0-26 17.5-49.5T187-773l252 252q-72-3-133-18t-106-40v120q51 29 123 44t157 15q20 0 39-.5t38-2.5l70 70q-34 7-71 10t-76 3q-85 0-157-15t-123-44v99q9 29 97.5 54.5T480-200q64 0 128.5-13T715-245l58 58q-49 31-125.5 49T480-120Zm350-123-70-70v-66q-11 6-22 11t-23 10l-61-61q30-8 56.5-17.5T760-459v-120q-41 23-94 37t-116 19l-76-76q44 0 92-7t89.5-18.5q41.5-11.5 70-26T760-679q-11-29-100.5-55T480-760q-37 0-75.5 5T331-742l-66-66q45-15 100-23.5t115-8.5q149 0 254.5 47T840-680v400q0 10-2.5 19t-7.5 18Z" />
        </svg>
        <p
          className="pl-2 text-plainfont opacity-40"
          style={{ textAlign: 'center', verticalAlign: 'center' }}
        >
          No data
        </p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 rounded-sm border border-stroke px-4 py-1.5 text-sm font-medium text-plainfont hover:border-primary hover:bg-primary/90 hover:text-primary-font dark:border-meta-4"
          >
            Retry
          </button>
        )}
      </div>
    </div>
  );
};

export default NoDataIndicator;
