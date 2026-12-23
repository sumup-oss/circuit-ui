/**
 * Copyright 2023, SumUp Ltd.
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

import { ESLintUtils, type TSESLint, TSESTree } from '@typescript-eslint/utils';

import type { RuleDocs } from '../utils/meta.js';

const createRule = ESLintUtils.RuleCreator<RuleDocs>(
  (name) =>
    `https://github.com/sumup-oss/circuit-ui/tree/main/packages/eslint-plugin-circuit-ui/${name}`,
);

type RenamedComponent = {
  name: string;
  alternative: string;
};

const components: RenamedComponent[] = [
  {
    name: 'Badge',
    alternative: 'Status',
  },
  {
    name: 'BadgeProps',
    alternative: 'StatusProps',
  },
];

type TrackedImport = {
  specifier: TSESTree.ImportSpecifier;
  component: RenamedComponent;
};

type TrackedReexport = {
  specifier: TSESTree.ExportSpecifier;
  component: RenamedComponent;
};

function isJSXElementName(node: TSESTree.JSXIdentifier): boolean {
  const { parent } = node;
  return (
    ((parent.type === TSESTree.AST_NODE_TYPES.JSXOpeningElement ||
      parent.type === TSESTree.AST_NODE_TYPES.JSXClosingElement) &&
      parent.name === node) ||
    (parent.type === TSESTree.AST_NODE_TYPES.JSXMemberExpression &&
      parent.object === node)
  );
}

/**
 * Some parsers (e.g. espree) do not record JSX element names as references
 * to the import binding, so resolve the name through the scope chain to
 * tell a use of the imported component apart from a shadowed local.
 */
function resolvesToBinding(
  node: TSESTree.JSXIdentifier,
  binding: TSESLint.Scope.Variable,
  sourceCode: Readonly<TSESLint.SourceCode>,
): boolean {
  let scope: TSESLint.Scope.Scope | null = sourceCode.getScope(node);
  while (scope) {
    const variable = scope.set.get(node.name);
    if (variable) {
      return variable === binding;
    }
    scope = scope.upper;
  }
  return false;
}

export const noRenamedComponents = createRule({
  name: 'no-renamed-components',
  meta: {
    type: 'problem',
    fixable: 'code',
    schema: [],
    docs: {
      description:
        'Renamed components should be renamed to suggested alternatives',
      recommended: 'off',
    },
    messages: {
      renamed: 'The {{name}} component has been renamed to {{alternative}}',
    },
  },
  defaultOptions: [],
  create(context) {
    const { sourceCode } = context;
    const trackedImports: TrackedImport[] = [];
    const trackedReexports: TrackedReexport[] = [];
    const jsxElementNames: TSESTree.JSXIdentifier[] = [];

    function reportRename(
      node: TSESTree.Node,
      fixNode: TSESTree.Node,
      component: RenamedComponent,
    ) {
      context.report({
        node,
        messageId: 'renamed',
        data: {
          name: component.name,
          alternative: component.alternative,
        },
        fix(fixer) {
          return fixer.replaceText(fixNode, component.alternative);
        },
      });
    }

    return {
      ImportDeclaration(node) {
        if (node.source.value !== '@sumup-oss/circuit-ui') {
          return;
        }
        node.specifiers.forEach((specifier) => {
          if (specifier.type !== TSESTree.AST_NODE_TYPES.ImportSpecifier) {
            return;
          }
          const importedName =
            specifier.imported.type === TSESTree.AST_NODE_TYPES.Identifier
              ? specifier.imported.name
              : specifier.imported.value;
          const component = components.find(
            (comp) => comp.name === importedName,
          );
          if (component) {
            trackedImports.push({ specifier, component });
          }
        });
      },
      ExportNamedDeclaration(node) {
        if (node.source?.value !== '@sumup-oss/circuit-ui') {
          return;
        }
        node.specifiers.forEach((specifier) => {
          const localName =
            specifier.local.type === TSESTree.AST_NODE_TYPES.Identifier
              ? specifier.local.name
              : specifier.local.value;
          const component = components.find((comp) => comp.name === localName);
          if (component) {
            trackedReexports.push({ specifier, component });
          }
        });
      },
      JSXIdentifier(node) {
        if (isJSXElementName(node)) {
          jsxElementNames.push(node);
        }
      },
      'Program:exit': () => {
        trackedImports.forEach(({ specifier, component }) => {
          const isAliased = specifier.local.name !== component.name;
          // Without an alias, the imported and local names share one token,
          // so replacing the local name renames the import as well. With an
          // alias, only the imported name changes and references to the
          // local name stay valid.
          reportRename(
            specifier,
            isAliased ? specifier.imported : specifier.local,
            component,
          );
          if (isAliased) {
            return;
          }

          const binding = sourceCode
            .getDeclaredVariables(specifier)
            .find((variable) => variable.name === component.name);
          // Every reference to the import binding needs the new name, not
          // just JSX element names: values (`const C = Badge`), types
          // (`let props: BadgeProps`), re-exports (`export { Badge }`) and
          // member expressions (`Badge.displayName`) included. References
          // to a shadowed local of the same name are not included.
          const usages = new Set<TSESTree.Node>(
            binding?.references.map((reference) => reference.identifier),
          );
          jsxElementNames
            .filter((node) => node.name === component.name)
            .forEach((node) => {
              if (!binding || resolvesToBinding(node, binding, sourceCode)) {
                usages.add(node);
              }
            });
          Array.from(usages)
            .sort((a, b) => a.range[0] - b.range[0])
            .forEach((node) => {
              reportRename(node, node, component);
            });
        });

        trackedReexports.forEach(({ specifier, component }) => {
          reportRename(specifier, specifier.local, component);
        });
      },
    };
  },
});
