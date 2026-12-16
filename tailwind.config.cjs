const defaultTheme = require('tailwindcss/defaultTheme');

/**
 * Some shadows and colours are adapted from the Tailadmin FOSS template
 * (see src/view/thirdparty).
 *
 * @type {import('tailwindcss').Config}
 **/
module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  // SchemaWarningMessage builds these class names at runtime.
  safelist: ['border-lime-300', 'border-red-500', 'border-orange-500', 'border-yellow-300'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        satoshi: ['Satoshi', 'sans-serif'],
      },
      colors: {
        /**
         * Commonly used colors, which will be changed by darkmode.
         */
        plainfont:    'var(--color-plainfont)',
        reducedfont:  'var(--color-reducedfont)',
        stroke:       'var(--color-stroke)',
        'bg': 'var(--color-dyn-bg)',

        /**
         * Primary colors and different opacities.
         * Dynamically configured using the config.
         */
        primary:      'var(--color-primary)',
        'primary-2':  'var(--color-primary-2)',
        'primary-5':  'var(--color-primary-5)',
        'primary-10': 'var(--color-primary-10)',
        'primary-20': 'var(--color-primary-20)',
        'primary-30': 'var(--color-primary-30)',
        'primary-highlighted': 'var(--color-primary-highlighted)',
        'primary-font': 'var(--color-primary-font)',
        'primary-accent': 'var(--color-primary-accent)',
        background:   'var(--color-background)',

        /** Component background for dark mode. */
        boxdark:      'var(--color-box)',

        /** Rear background, dark mode. (Only used there) */
        'boxdark-2':  'var(--color-box-2)',

        'form-strokedark': 'var(--color-box-stroke)',
        'form-input': 'var(--color-box-input)',
        'meta-4':     'var(--color-box-input)', /** for thirdparty components */
        danger:       'var(--color-danger)',
        'danger-10':  'var(--color-danger-10)',
      },
      fontSize: {
        'title-md2': ['26px', '30px'],
        'title-sm': ['20px', '26px'],
        'title-xsm': ['18px', '24px'],
      },
      screens: {
        '2xsm': '375px',
        ...defaultTheme.screens,
      },
      boxShadow: {
        default: '0px 8px 13px -3px rgba(0, 0, 0, 0.07)',
        2: '0px 1px 4px rgba(0, 0, 0, 0.12)',
        8: '0 0 0 1px var(--color-box-stroke), 0 3px 13px rgb(0 0 0 / 8%)',
      },
    },
  },
};
