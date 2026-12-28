import type { StorybookConfig } from '@storybook/react-vite';
import svgr from 'vite-plugin-svgr';
import path from 'node:path';
import remarkGfm from 'remark-gfm';
import { fileURLToPath } from 'node:url';

const config: StorybookConfig = {
  staticDirs: [path.join(process.cwd(), '.storybook/public')],
  stories: [
    '../packages/**/*.@(mdx|stories.@(js|jsx|ts|tsx))',
    '../docs/**/*.@(mdx|stories.@(js|jsx|ts|tsx))',
  ],
  tags: {
    hidden: { hideFromSidebar: true },
  },
  storySorts: [
    {
      order: [
        'Introduction',
        'Features',
        [
          'Theme',
          'Base Components',
          'Illustrations',
          'Utility Classes',
          'Style Mixins',
        ],
        'Icons',
        ['Overview', 'CardScheme', 'Flag', 'PaymentMethod'],
        'Typography',
      ],
    },
  ],
  addons: [
    {
      name: getAbsolutePath('@storybook/addon-docs'),
      options: {
        mdxPluginOptions: {
          mdxCompileOptions: {
            remarkPlugins: [remarkGfm],
          },
        },
      },
    },
    getAbsolutePath('@storybook/addon-a11y'),
    getAbsolutePath('@storybook/addon-links'),
    getAbsolutePath('@storybook/addon-vitest'),
    getAbsolutePath('@storybook/addon-mcp'),
  ],
  core: {
    disableTelemetry: true,
  },
  framework: {
    name: getAbsolutePath('@storybook/react-vite'),
    options: {},
  },
  viteFinal(viteConfig) {
    viteConfig.plugins = [
      ...(viteConfig.plugins || []),
      svgr({ include: '**/*.svg' }),
    ];

    return viteConfig;
  },
};

export default config;

/**
 * This function is used to resolve the absolute path of a package.
 * It is needed in projects that are set up within a monorepo.
 */
function getAbsolutePath(value: string) {
  return path.dirname(
    fileURLToPath(import.meta.resolve(`${value}/package.json`)),
  );
}
