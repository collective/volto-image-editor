/**
 * Pre-bundles the editor's core in development, so that opening the editor
 * the first time doesn't make Vite reload the page.
 */
export default function extendViteConfig(config: any) {
  return {
    ...config,
    optimizeDeps: {
      ...config.optimizeDeps,
      include: [
        ...(config.optimizeDeps?.include ?? []),
        '@plone-collective/aurora-image-editor > @plone-collective/image-editor-core',
      ],
    },
  };
}
