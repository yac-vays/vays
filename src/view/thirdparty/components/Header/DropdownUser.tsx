import { useEffect, useState } from 'react';
import { navigateToURL } from '../../../../controller/global/url';
import { logOut } from '../../../../session/login/loginProcess';
import {
  getUserEmail,
  getUserLogin,
  getUserName,
  userIsLoggedIn,
} from '../../../../session/login/tokenHandling';
import { useIdentity } from '../../../hooks/useIdentity';
import ClickOutside from '../../ClickOutside';

const DropdownUser = () => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [loggedIn, setLoggedIn] = useState<boolean>(!!userIsLoggedIn());
  useIdentity();

  useEffect(() => {
    const onSignIn = () => setLoggedIn(true);
    const onSignOut = () => setLoggedIn(false);
    window.addEventListener('sign-in', onSignIn);
    window.addEventListener('sign-out', onSignOut);
    return () => {
      window.removeEventListener('sign-in', onSignIn);
      window.removeEventListener('sign-out', onSignOut);
    };
  }, []);

  const userName = loggedIn ? getUserName() : 'Not Logged In';
  const login = loggedIn ? getUserLogin() : '';
  const email = loggedIn ? getUserEmail() : '';

  return (
    <ClickOutside onClick={() => setDropdownOpen(false)} className="relative">
      {/* Trigger: a circular icon button matching the other top-bar controls. */}
      <button
        title={loggedIn ? userName : 'Log in'}
        onClick={() => {
          if (!loggedIn) {
            navigateToURL('/');
          } else {
            setDropdownOpen(!dropdownOpen);
          }
        }}
        className="flex h-10 w-10 items-center justify-center rounded-full border-[0.5px] border-stroke bg-primary-5 duration-300 hover:scale-110 hover:text-primary-accent dark:bg-meta-4 dark:text-white"
      >
        <svg
          className="fill-current"
          xmlns="http://www.w3.org/2000/svg"
          height="24px"
          viewBox="0 -960 960 960"
          width="24px"
        >
          <path d="M480-480q-66 0-113-47t-47-113q0-66 47-113t113-47q66 0 113 47t47 113q0 66-47 113t-113 47ZM160-160v-112q0-34 17.5-62.5T224-378q62-31 126-46.5T480-440q66 0 130 15.5T736-378q29 15 46.5 43.5T800-272v112H160Z" />
        </svg>
      </button>

      {/* <!-- Dropdown Start --> */}
      {dropdownOpen && loggedIn && (
        <div className="absolute right-0 mt-2.5 flex w-64 flex-col rounded-xs border border-stroke bg-white shadow-default dark:bg-boxdark">
          <div className="flex flex-col gap-0.5 border-b border-stroke px-4 py-3">
            <span className="text-sm font-medium text-plainfont">{userName}</span>
            {login && <span className="text-xs text-reducedfont">{login}</span>}
            {email && <span className="break-all text-xs text-reducedfont">{email}</span>}
          </div>
          <button
            className="flex items-center gap-3.5 px-6 py-4 text-sm font-medium duration-300 ease-in-out hover:text-primary-accent lg:text-base"
            onClick={() => {
              void logOut();
              setDropdownOpen(false);
            }}
          >
            <svg
              className="fill-current"
              width="22"
              height="22"
              viewBox="0 0 22 22"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M15.5375 0.618744H11.6531C10.7594 0.618744 10.0031 1.37499 10.0031 2.26874V4.64062C10.0031 5.05312 10.3469 5.39687 10.7594 5.39687C11.1719 5.39687 11.55 5.05312 11.55 4.64062V2.23437C11.55 2.16562 11.5844 2.13124 11.6531 2.13124H15.5375C16.3625 2.13124 17.0156 2.78437 17.0156 3.60937V18.3562C17.0156 19.1812 16.3625 19.8344 15.5375 19.8344H11.6531C11.5844 19.8344 11.55 19.8 11.55 19.7312V17.3594C11.55 16.9469 11.2062 16.6031 10.7594 16.6031C10.3125 16.6031 10.0031 16.9469 10.0031 17.3594V19.7312C10.0031 20.625 10.7594 21.3812 11.6531 21.3812H15.5375C17.2219 21.3812 18.5625 20.0062 18.5625 18.3562V3.64374C18.5625 1.95937 17.1875 0.618744 15.5375 0.618744Z"
                fill=""
              />
              <path
                d="M6.05001 11.7563H12.2031C12.6156 11.7563 12.9594 11.4125 12.9594 11C12.9594 10.5875 12.6156 10.2438 12.2031 10.2438H6.08439L8.21564 8.07813C8.52501 7.76875 8.52501 7.2875 8.21564 6.97812C7.90626 6.66875 7.42501 6.66875 7.11564 6.97812L3.67814 10.4844C3.36876 10.7938 3.36876 11.275 3.67814 11.5844L7.11564 15.0906C7.25314 15.2281 7.45939 15.3312 7.66564 15.3312C7.87189 15.3312 8.04376 15.2625 8.21564 15.125C8.52501 14.8156 8.52501 14.3344 8.21564 14.025L6.05001 11.7563Z"
                fill=""
              />
            </svg>
            Log Out
          </button>
        </div>
      )}
      {/* <!-- Dropdown End --> */}
    </ClickOutside>
  );
};

export default DropdownUser;
