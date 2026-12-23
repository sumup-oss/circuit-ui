/**
 * Copyright 2025, SumUp Ltd.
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

import { RuleTester } from '@typescript-eslint/rule-tester';

import { noRenamedComponents } from './index.js';

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: {
      ecmaFeatures: {
        jsx: true,
      },
    },
  },
});

ruleTester.run('no-renamed-components', noRenamedComponents, {
  valid: [
    {
      name: 'different component from Circuit UI',
      code: `
          import {Button} from '@sumup-oss/circuit-ui';
   function Component() {
          return <Button />
        }`,
    },
    {
      name: 'different component imported under the old name',
      code: `
          import {Button as Badge} from '@sumup-oss/circuit-ui';
          const Component = Badge;
   function Wrapper() {
          return <Badge />
        }`,
    },
    {
      name: 'renamed component from another package',
      code: `
          import {Badge} from 'another-package';
          const Component = Badge;
   function Wrapper() {
          return <Badge />
        }`,
    },
    {
      name: 'shadowed local, property key and JSX attribute with the old name',
      code: `
          import {Button} from '@sumup-oss/circuit-ui';
          const components = {Badge: Button};
   function Wrapper(Badge) {
          return <Badge />
        }
   function Component() {
          return <div Badge={1} />
        }`,
    },
  ],
  invalid: [
    {
      name: 'matched Badge component from Circuit UI',
      code: `
          import {Badge} from '@sumup-oss/circuit-ui';
   function Component() {
          return <Badge>1</Badge>
        }`,
      output: `
          import {Status} from '@sumup-oss/circuit-ui';
   function Component() {
          return <Status>1</Status>
        }`,
      errors: [
        { messageId: 'renamed' },
        { messageId: 'renamed' },
        { messageId: 'renamed' },
      ],
    },
    {
      name: 'matched BadgeProps from Circuit UI',
      code: `import {BadgeProps} from '@sumup-oss/circuit-ui';`,
      output: `import {StatusProps} from '@sumup-oss/circuit-ui';`,
      errors: [{ messageId: 'renamed' }],
    },
    {
      name: 'non-JSX references to Badge',
      code: `
          import {Badge} from '@sumup-oss/circuit-ui';
          const Component = Badge;
          const components = [Badge];
          const element = Badge({});
          const displayName = Badge.displayName;
          const registry = {Badge};
          export {Badge};`,
      output: `
          import {Status} from '@sumup-oss/circuit-ui';
          const Component = Status;
          const components = [Status];
          const element = Status({});
          const displayName = Status.displayName;
          const registry = {Status};
          export {Status};`,
      errors: [
        { messageId: 'renamed' },
        { messageId: 'renamed' },
        { messageId: 'renamed' },
        { messageId: 'renamed' },
        { messageId: 'renamed' },
        { messageId: 'renamed' },
        { messageId: 'renamed' },
      ],
    },
    {
      name: 'type references to BadgeProps',
      code: `
          import {BadgeProps} from '@sumup-oss/circuit-ui';
          type Props = BadgeProps;
          let props: BadgeProps | null = null;
          function Component(props: BadgeProps): BadgeProps {
            return props;
          }
          const list: Array<BadgeProps> = [];`,
      output: `
          import {StatusProps} from '@sumup-oss/circuit-ui';
          type Props = StatusProps;
          let props: StatusProps | null = null;
          function Component(props: StatusProps): StatusProps {
            return props;
          }
          const list: Array<StatusProps> = [];`,
      errors: [
        { messageId: 'renamed' },
        { messageId: 'renamed' },
        { messageId: 'renamed' },
        { messageId: 'renamed' },
        { messageId: 'renamed' },
        { messageId: 'renamed' },
      ],
    },
    {
      name: 'type-only import of BadgeProps',
      code: `
          import type {BadgeProps} from '@sumup-oss/circuit-ui';
          let props: BadgeProps;`,
      output: `
          import type {StatusProps} from '@sumup-oss/circuit-ui';
          let props: StatusProps;`,
      errors: [{ messageId: 'renamed' }, { messageId: 'renamed' }],
    },
    {
      name: 'Badge and BadgeProps imported together',
      code: `
          import {Badge, BadgeProps} from '@sumup-oss/circuit-ui';
          const Component = Badge;
          type Props = BadgeProps;
   function Wrapper() {
          return <Badge>1</Badge>
        }`,
      output: `
          import {Status, StatusProps} from '@sumup-oss/circuit-ui';
          const Component = Status;
          type Props = StatusProps;
   function Wrapper() {
          return <Status>1</Status>
        }`,
      errors: [
        { messageId: 'renamed' },
        { messageId: 'renamed' },
        { messageId: 'renamed' },
        { messageId: 'renamed' },
        { messageId: 'renamed' },
        { messageId: 'renamed' },
      ],
    },
    {
      name: 'aliased imports keep the local name and its references',
      code: `
          import {Badge as MyBadge, BadgeProps as MyProps} from '@sumup-oss/circuit-ui';
          const Component = MyBadge;
          type Props = MyProps;
   function Wrapper() {
          return <MyBadge>1</MyBadge>
        }`,
      output: `
          import {Status as MyBadge, StatusProps as MyProps} from '@sumup-oss/circuit-ui';
          const Component = MyBadge;
          type Props = MyProps;
   function Wrapper() {
          return <MyBadge>1</MyBadge>
        }`,
      errors: [{ messageId: 'renamed' }, { messageId: 'renamed' }],
    },
    {
      name: 'shadowed local is not renamed',
      code: `
          import {Badge} from '@sumup-oss/circuit-ui';
          const Component = Badge;
   function Wrapper(Badge) {
          return <Badge />
        }
   function Component() {
          return <Badge>1</Badge>
        }`,
      output: `
          import {Status} from '@sumup-oss/circuit-ui';
          const Component = Status;
   function Wrapper(Badge) {
          return <Badge />
        }
   function Component() {
          return <Status>1</Status>
        }`,
      errors: [
        { messageId: 'renamed' },
        { messageId: 'renamed' },
        { messageId: 'renamed' },
        { messageId: 'renamed' },
      ],
    },
    {
      name: 'JSX member expression, attribute and property key are not renamed',
      code: `
          import {Badge, Button} from '@sumup-oss/circuit-ui';
          const components = {Badge: Button};
   function Component() {
          return (
            <>
              <Badge.Icon />
              <Button.Badge />
              <div Badge={1} />
            </>
          );
        }`,
      output: `
          import {Status, Button} from '@sumup-oss/circuit-ui';
          const components = {Badge: Button};
   function Component() {
          return (
            <>
              <Status.Icon />
              <Button.Badge />
              <div Badge={1} />
            </>
          );
        }`,
      errors: [{ messageId: 'renamed' }, { messageId: 'renamed' }],
    },
    {
      name: 'aliased re-export of the imported component',
      code: `
          import {Badge} from '@sumup-oss/circuit-ui';
          export {Badge as MyBadge};`,
      output: `
          import {Status} from '@sumup-oss/circuit-ui';
          export {Status as MyBadge};`,
      errors: [{ messageId: 'renamed' }, { messageId: 'renamed' }],
    },
    {
      name: 're-export from Circuit UI',
      code: `export {Badge, BadgeProps as Props} from '@sumup-oss/circuit-ui';`,
      output: `export {Status, StatusProps as Props} from '@sumup-oss/circuit-ui';`,
      errors: [{ messageId: 'renamed' }, { messageId: 'renamed' }],
    },
    {
      name: 'reference before the import declaration',
      code: `
          const Component = Badge;
          import {Badge} from '@sumup-oss/circuit-ui';`,
      output: `
          const Component = Status;
          import {Status} from '@sumup-oss/circuit-ui';`,
      errors: [{ messageId: 'renamed' }, { messageId: 'renamed' }],
    },
  ],
});
