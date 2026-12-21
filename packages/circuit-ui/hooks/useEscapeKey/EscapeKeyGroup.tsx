/**
 * Copyright 2026, SumUp Ltd.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

'use client';

import { useState, type ReactNode } from 'react';

import { EscapeKeyGroupContext } from './useEscapeKey.js';

/**
 * Stacks the components that use the `useEscapeKey` hook inside it, even when
 * they aren't nested in the DOM, so that they are dismissed one at a time,
 * topmost first.
 */
export function EscapeKeyGroup({ children }: { children: ReactNode }) {
  const [group] = useState(() => ({}));
  return (
    <EscapeKeyGroupContext.Provider value={group}>
      {children}
    </EscapeKeyGroupContext.Provider>
  );
}
