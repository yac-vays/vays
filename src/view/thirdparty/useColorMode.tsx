/**
 * Parts of this file is based on the works of TailAdmin.
 * ------------------------------------------------------
 *
 * MIT License
 *
 * Copyright (c) 2023 TailAdmin
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 **/
import { useEffect, useState } from 'react';
import { disableDarkMode, enableDarkMode } from '../../session/color';

type ColorMode = 'light' | 'dark';

// Written only on an explicit switch; without it the OS/browser preference applies.
const STORAGE_KEY = 'colorMode';
// Its value was stored even without a choice, so only 'dark' is known to be one.
const LEGACY_KEY = 'color-theme';

// Missing in jsdom.
const systemQuery = window.matchMedia?.('(prefers-color-scheme: dark)');

function systemMode(): ColorMode {
  return systemQuery?.matches ? 'dark' : 'light';
}

function storedMode(): ColorMode | null {
  try {
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy !== null) {
      localStorage.removeItem(LEGACY_KEY);
      if (JSON.parse(legacy) === 'dark') localStorage.setItem(STORAGE_KEY, 'dark');
    }
    const v = localStorage.getItem(STORAGE_KEY);
    return v === 'light' || v === 'dark' ? v : null;
  } catch {
    return null;
  }
}

const useColorMode = (): [ColorMode, (mode: ColorMode) => void] => {
  const [chosen, setChosen] = useState<ColorMode | null>(storedMode);
  const [system, setSystem] = useState<ColorMode>(systemMode);
  const colorMode = chosen ?? system;

  useEffect(() => {
    const onChange = () => setSystem(systemMode());
    systemQuery?.addEventListener('change', onChange);
    return () => systemQuery?.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    document.body.classList.toggle('dark', colorMode === 'dark');
    // TODO: Do better than this.
    window.dispatchEvent(new Event('theme-switch'));
    if (colorMode === 'dark') {
      enableDarkMode();
    } else {
      disableDarkMode();
    }
  }, [colorMode]);

  const setColorMode = (mode: ColorMode) => {
    localStorage.setItem(STORAGE_KEY, mode);
    setChosen(mode);
  };

  return [colorMode, setColorMode];
};

export default useColorMode;
